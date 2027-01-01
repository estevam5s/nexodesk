import { nexo } from './util.js';

export const CHUNK = 64 * 1024;
const HIGH_WATER = 4 * 1024 * 1024;

export async function createPeer() {
  const iceServers = await nexo.invoke('sig:ice');
  return new RTCPeerConnection({ iceServers, bundlePolicy: 'max-bundle' });
}

/** Tempo para a rede voltar antes de encerrar a sessão, e intervalo entre as tentativas. */
export const PRAZO_VOLTAR = 90_000;
const TENTATIVA = 5_000;

/**
 * Vigia a conexão e tenta religar quando ela cai (troca de Wi-Fi, 4G, VPN, roteador reiniciado).
 * A sessão, os canais e a criptografia continuam os mesmos: só o caminho pela rede é refeito.
 *  - religar(): uma tentativa. Quem é acessado refaz a oferta; quem acessa pede que o outro refaça.
 *  - onCaiu / onVoltou: avisos para a tela.  - onDesistiu: passou do prazo.
 */
export function vigiar(pc, { religar, onCaiu, onVoltou, onDesistiu, prazo = PRAZO_VOLTAR }) {
  let desde = 0; let laco = null; let espera = null; let ligou = false;
  const parar = () => { clearInterval(laco); clearTimeout(espera); laco = null; espera = null; };
  const caiu = () => {
    if (laco) return;
    desde = Date.now();
    onCaiu();
    const tenta = () => {
      if (pc.connectionState === 'closed') return parar();
      if (Date.now() - desde > prazo) { parar(); onDesistiu(); return; }
      Promise.resolve(religar()).catch((e) => console.warn('religar', e));
    };
    laco = setInterval(tenta, TENTATIVA);
    tenta();
  };
  const ver = () => {
    const s = pc.connectionState;
    if (s === 'connected') {
      const voltou = !!laco;
      parar(); ligou = true;
      if (voltou) onVoltou();
    } else if (s === 'failed') { clearTimeout(espera); espera = null; caiu(); } // também na primeira ligação: vale tentar outro caminho
    else if (s === 'disconnected' && ligou && !laco && !espera) espera = setTimeout(() => { espera = null; if (pc.connectionState !== 'connected') caiu(); }, 1500);
    else if (s === 'closed') parar();
  };
  pc.addEventListener('connectionstatechange', ver);
  return { parar, caido: () => !!laco };
}

/**
 * Ordem de codecs para tela de computador. O AV1 tem ferramentas próprias para texto e janelas: na medição de 01/01/2027
 * ele empatou com o H.265 em rede boa e ganhou de todos em rede fraca (28,6 dB contra 22,7 a 1 Mbit/s). Depois vêm os que
 * costumam ter aceleração da placa. Se o processador não der conta, o envio troca sozinho (ver codecMaisLeve).
 */
export function preferCodecs(transceiver) {
  try {
    const caps = RTCRtpSender.getCapabilities('video');
    if (!caps) return;
    const rank = (c) => {
      const m = c.mimeType.toLowerCase();
      const f = c.sdpFmtpLine || '';
      const pm1 = !f.includes('packetization-mode=0');
      if (m === 'video/av1') return 0;
      if (m === 'video/h265') return 1;
      if (m === 'video/h264') {
        if (!pm1) return 20;
        if (/profile-level-id=64/i.test(f)) return 2;
        if (/profile-level-id=4d/i.test(f)) return 3;
        if (/profile-level-id=42e0/i.test(f)) return 4;
        return 5;
      }
      if (m === 'video/vp9') return 6;
      if (m === 'video/vp8') return 7;
      return 30; // rtx, red, ulpfec
    };
    transceiver.setCodecPreferences([...caps.codecs].sort((a, b) => rank(a) - rank(b)));
  } catch { /* sem suporte: usa o padrão */ }
}

/** Canal de sinalização da sessão (via servidor de IDs). */
export function signaling(sid, onMessage) {
  const off = nexo.on('sig', (msg) => { if (msg.sid === sid) onMessage(msg); });
  return {
    send: (msg) => nexo.send('sig:send', { ...msg, sid }),
    close: off,
  };
}

/** Liga um RTCPeerConnection à sinalização (SDP + ICE), com fila de candidatos. */
export function wireIce(pc, sig, { mungeRemote } = {}) {
  const pending = [];
  pc.onicecandidate = (e) => { if (e.candidate) sig.send({ t: 'signal', data: { candidate: e.candidate.toJSON() } }); };
  return {
    async handle(data) {
      if (data.sdp) {
        const desc = mungeRemote ? { type: data.sdp.type, sdp: mungeRemote(data.sdp.sdp) } : data.sdp;
        await pc.setRemoteDescription(desc);
        while (pending.length) await pc.addIceCandidate(pending.shift()).catch(() => {});
        if (data.sdp.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sig.send({ t: 'signal', data: { sdp: pc.localDescription.toJSON() } });
        }
      } else if (data.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(data.candidate).catch(() => {});
        else pending.push(data.candidate);
      }
    },
  };
}

function waitDrain(dc) {
  if (dc.bufferedAmount < HIGH_WATER) return Promise.resolve();
  return new Promise((resolve) => {
    dc.bufferedAmountLowThreshold = HIGH_WATER / 2;
    const fn = () => { dc.removeEventListener('bufferedamountlow', fn); resolve(); };
    dc.addEventListener('bufferedamountlow', fn);
  });
}

/**
 * Transferência de arquivos por um DataChannel confiável e ordenado.
 * Cada lado envia um arquivo por vez; o outro grava na pasta Downloads/NexoDesk.
 */
export class FileChannel {
  constructor(dc, { onProgress, onDone, onError, onIncoming, allowIncoming }) {
    this.dc = dc;
    dc.binaryType = 'arraybuffer';
    this.queue = [];
    this.sending = false;
    this.cb = { onProgress, onDone, onError, onIncoming };
    this.allowIncoming = allowIncoming || (() => true);
    this.rx = null;
    this.rxChain = Promise.resolve();
    this.cancelled = new Set();
    dc.addEventListener('message', (e) => this.onMessage(e.data));
  }

  /** source: { name, size, read(offset, len) => Promise<Uint8Array|ArrayBuffer> } */
  send(source) {
    const fid = Math.random().toString(36).slice(2, 10);
    this.queue.push({ fid, source });
    this.cb.onProgress?.({ fid, dir: 'out', name: source.name, size: source.size, done: 0, state: 'queued' });
    this.pump();
    return fid;
  }

  cancel(fid) { this.cancelled.add(fid); }

  async pump() {
    if (this.sending) return;
    this.sending = true;
    while (this.queue.length) {
      const { fid, source } = this.queue.shift();
      try {
        this.dc.send(JSON.stringify({ type: 'start', fid, name: source.name, size: source.size }));
        let off = 0; let lastReport = 0;
        while (off < source.size) {
          if (this.cancelled.has(fid)) throw new Error('cancelado');
          if (this.dc.readyState !== 'open') throw new Error('conexão encerrada');
          const buf = await source.read(off, Math.min(CHUNK, source.size - off));
          const len = buf.byteLength;
          if (!len) break;
          await waitDrain(this.dc);
          this.dc.send(buf);
          off += len;
          if (performance.now() - lastReport > 150) {
            lastReport = performance.now();
            this.cb.onProgress?.({ fid, dir: 'out', name: source.name, size: source.size, done: off, state: 'sending' });
          }
        }
        this.dc.send(JSON.stringify({ type: 'end', fid }));
        this.cb.onProgress?.({ fid, dir: 'out', name: source.name, size: source.size, done: source.size, state: 'done' });
        this.cb.onDone?.({ fid, dir: 'out', name: source.name });
      } catch (e) {
        try { this.dc.send(JSON.stringify({ type: 'abort', fid })); } catch { /* ignore */ }
        this.cb.onError?.({ fid, dir: 'out', name: source.name, error: e.message });
      }
    }
    this.sending = false;
  }

  onMessage(data) {
    if (typeof data === 'string') {
      let m; try { m = JSON.parse(data); } catch { return; }
      if (m.type === 'start') {
        if (!this.allowIncoming()) { this.rx = { fid: m.fid, rejected: true }; return; }
        const rx = { fid: m.fid, name: m.name, size: m.size, done: 0, handle: null, last: 0 };
        this.rx = rx;
        this.cb.onIncoming?.(rx);
        this.rxChain = this.rxChain.then(async () => {
          const r = await nexo.invoke('fs:open', rx.name);
          rx.handle = r.handle; rx.path = r.path;
        }).catch((e) => { rx.error = e.message; });
        this.cb.onProgress?.({ fid: rx.fid, dir: 'in', name: rx.name, size: rx.size, done: 0, state: 'receiving' });
      } else if (m.type === 'end' || m.type === 'abort') {
        const rx = this.rx;
        if (!rx || rx.fid !== m.fid || rx.rejected) { this.rx = null; return; }
        this.rx = null;
        this.rxChain = this.rxChain.then(async () => {
          if (m.type === 'abort' || rx.error) {
            if (rx.handle) await nexo.invoke('fs:abort', rx.handle);
            this.cb.onError?.({ fid: rx.fid, dir: 'in', name: rx.name, error: rx.error || 'cancelado pelo outro lado' });
            return;
          }
          const p = await nexo.invoke('fs:close', rx.handle);
          this.cb.onProgress?.({ fid: rx.fid, dir: 'in', name: rx.name, size: rx.size, done: rx.size, state: 'done' });
          this.cb.onDone?.({ fid: rx.fid, dir: 'in', name: rx.name, path: p });
        });
      }
      return;
    }
    const rx = this.rx;
    if (!rx || rx.rejected) return;
    const chunk = new Uint8Array(data);
    rx.done += chunk.byteLength;
    const done = rx.done;
    this.rxChain = this.rxChain.then(async () => {
      if (rx.error || !rx.handle) return;
      await nexo.invoke('fs:write', rx.handle, chunk);
    }).catch((e) => { rx.error = e.message; });
    if (performance.now() - rx.last > 150) {
      rx.last = performance.now();
      this.cb.onProgress?.({ fid: rx.fid, dir: 'in', name: rx.name, size: rx.size, done, state: 'receiving' });
    }
  }
}

/** Fonte de arquivo a partir de um caminho local (lido pelo processo principal). */
export function pathSource(path, name, size) {
  return { name, size, read: (off, len) => nexo.invoke('fs:read', path, off, len) };
}

/** Fonte de arquivo a partir de um File (arrastar e soltar). */
export function blobSource(file) {
  return { name: file.name, size: file.size, read: (off, len) => file.slice(off, off + len).arrayBuffer() };
}

/**
 * Modos de qualidade. maxWidth limita a largura transmitida (telas Retina/4K ficam enormes);
 * startKbps evita que a imagem comece borrada enquanto o WebRTC mede a rede. minKbps é baixo de propósito:
 * um mínimo alto entope a rede fraca, e o que entope trava.
 */
export const QUALITY = {
  quality: { label: 'Alta qualidade', maxBitrate: 40_000_000, startKbps: 10000, minKbps: 300, maxFramerate: 60, maxWidth: 5120, hint: 'detail', degradation: 'maintain-resolution' },
  balanced: { label: 'Equilibrado', maxBitrate: 15_000_000, startKbps: 6000, minKbps: 300, maxFramerate: 60, maxWidth: 3840, hint: 'detail', degradation: 'maintain-resolution' },
  speed: { label: 'Melhor velocidade', maxBitrate: 6_000_000, startKbps: 3000, minKbps: 200, maxFramerate: 60, maxWidth: 1920, hint: 'motion', degradation: 'maintain-framerate' },
};

/** Fator de redução para que a largura transmitida não passe do limite do modo. */
export function scaleFor(mode, width, maxWidth = (QUALITY[mode] || QUALITY.balanced).maxWidth) {
  return Math.max(1, (width || 0) / maxWidth);
}

/** Acrescenta taxas inicial/mínima/máxima aos codecs de vídeo do SDP (parâmetros do Chromium). */
export function tuneSdp(sdp, mode) {
  const q = QUALITY[mode] || QUALITY.balanced;
  const params = `x-google-start-bitrate=${q.startKbps};x-google-min-bitrate=${q.minKbps};x-google-max-bitrate=${Math.round(q.maxBitrate / 1000)}`;
  const lines = sdp.split('\r\n');
  let inVideo = false;
  const videoPts = new Set();
  for (const l of lines) {
    if (l.startsWith('m=')) inVideo = l.startsWith('m=video');
    const m = inVideo && /^a=rtpmap:(\d+) (H264|H265|VP8|VP9|AV1)\//i.exec(l);
    if (m) videoPts.add(m[1]);
  }
  const hasFmtp = new Set(lines.map((l) => /^a=fmtp:(\d+) /.exec(l)?.[1]).filter(Boolean));
  const out = [];
  for (const l of lines) {
    const f = /^a=fmtp:(\d+) (.*)$/.exec(l);
    if (f && videoPts.has(f[1]) && !f[2].includes('x-google-start-bitrate')) out.push(`a=fmtp:${f[1]} ${f[2]};${params}`);
    else out.push(l);
    const r = /^a=rtpmap:(\d+) /.exec(l);
    if (r && videoPts.has(r[1]) && !hasFmtp.has(r[1])) out.push(`a=fmtp:${r[1]} ${params}`);
  }
  return out.join('\r\n');
}

/** Recepção com o menor atraso possível (sem buffer extra de reprodução). */
export function lowLatency(receiver, ms = 0) {
  try { receiver.playoutDelayHint = ms / 1000; } catch { /* sem suporte */ }
  try { receiver.jitterBufferTarget = ms; } catch { /* sem suporte */ }
}

/**
 * Folga na recepção: começa em zero. Se a imagem congelar duas vezes em 10 s, guarda 40 ms a mais
 * (até 120), o bastante para o reenvio chegar a tempo. Depois de 30 s lisos, devolve a folga.
 */
export function folga() {
  let ms = 0; let ultimo = 0; let marcas = []; let liso = 0;
  return (congelou, agora = Date.now()) => {
    const novos = Math.max(0, congelou - ultimo); ultimo = congelou;
    for (let i = 0; i < novos; i++) marcas.push(agora);
    marcas = marcas.filter((t) => agora - t < 10_000);
    if (novos) liso = agora;
    if (marcas.length >= 2 && ms < 120) { ms += 40; marcas = []; } else if (ms && agora - liso > 30_000) { ms -= 40; liso = agora; }
    return ms;
  };
}
