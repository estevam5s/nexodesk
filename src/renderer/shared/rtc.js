import { nexo } from './util.js';

export const CHUNK = 64 * 1024;
const HIGH_WATER = 4 * 1024 * 1024;

export async function createPeer() {
  const iceServers = await nexo.invoke('sig:ice');
  return new RTCPeerConnection({ iceServers, bundlePolicy: 'max-bundle' });
}

/** Prefere H.264 (aceleração por hardware na maioria das máquinas), depois VP9 e VP8. */
export function preferCodecs(transceiver) {
  try {
    const caps = RTCRtpSender.getCapabilities('video');
    if (!caps) return;
    const rank = (c) => {
      const m = c.mimeType.toLowerCase();
      if (m === 'video/h264') return c.sdpFmtpLine?.includes('packetization-mode=1') ? 0 : 1;
      if (m === 'video/vp9') return 2;
      if (m === 'video/vp8') return 3;
      if (m === 'video/av1') return 4;
      return 9;
    };
    const sorted = [...caps.codecs].sort((a, b) => rank(a) - rank(b));
    transceiver.setCodecPreferences(sorted);
  } catch { /* navegador sem suporte: usa o padrão */ }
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
export function wireIce(pc, sig) {
  const pending = [];
  pc.onicecandidate = (e) => { if (e.candidate) sig.send({ t: 'signal', data: { candidate: e.candidate.toJSON() } }); };
  return {
    async handle(data) {
      if (data.sdp) {
        await pc.setRemoteDescription(data.sdp);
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

/** Parâmetros de envio para cada modo de qualidade. */
export const QUALITY = {
  quality: { label: 'Melhor qualidade', maxBitrate: 9_000_000, maxFramerate: 30, scale: 1, hint: 'detail', degradation: 'maintain-resolution' },
  balanced: { label: 'Equilibrado', maxBitrate: 4_500_000, maxFramerate: 30, scale: 1, hint: 'detail', degradation: 'balanced' },
  speed: { label: 'Melhor velocidade', maxBitrate: 2_500_000, maxFramerate: 60, scale: 1.5, hint: 'motion', degradation: 'maintain-framerate' },
};
