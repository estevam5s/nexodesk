// Computador ACESSADO: pedido de acesso, permissões ao vivo e transmissão da tela.
import { icon, logo, osIcon, osLabel } from '../shared/icons.js';
import { $, $$, esc, fmtId, fmtBytes, fmtDuration, PERMS, switchHtml, nexo } from '../shared/util.js';
import { createPeer, preferCodecs, signaling, wireIce, FileChannel, pathSource, QUALITY, scaleFor, tuneSdp, vigiar } from '../shared/rtc.js';
import { nivelInicial, proximo, limites, codecMaisLeve, processadorNoLimite, NOMES } from '../shared/adapta.js';

const q = new URLSearchParams(location.search);
const sid = q.get('sid');
const peer = q.get('peer');
const peerName = q.get('name') || 'Computador';
const peerOs = q.get('os') || '';
const myOs = q.get('myOs');
const audioSupported = myOs === 'windows';

if (nexo.platform === 'darwin') document.body.classList.add('mac');

let info = null;
let perms = {};
let phase = 'request';
let pc = null; let wire = null; let stream = null; let videoSender = null; let audioTrack = null;
let chInput = null; let chPointer = null; let chMeta = null; let files = null;
let sources = []; let current = null;
let quality = 'quality';
let rede = nivelInicial(); let vigia = null;
let startedAt = 0; let timerInt = null; let statsInt = null;
let unread = 0;
let lastBytes = 0; let lastTs = 0;
let lastEnc = 0; let lastFrames = 0; let pesado = 0;

const sig = signaling(sid, onSig);

// ------------------------------------------------------------------ interface
$('#brand').innerHTML = logo(16);
$('#avatar').innerHTML = osIcon(peerOs, 22);
$('#whoName').textContent = peerName;
$('#whoId').innerHTML = `${fmtId(peer)} · ${osLabel(peerOs)}`;
$('#ltChat').innerHTML = `${icon('chat', 14)}Chat<span class="badge" id="unread" hidden>0</span>`;
$('#ltFiles').innerHTML = `${icon('folder', 14)}Arquivos`;
$('#ltInfo').innerHTML = `${icon('activity', 14)}Conexão`;
$('#chatSend').innerHTML = icon('send', 16);

function renderPerms() {
  const rows = PERMS.map((p) => {
    const na = p.key === 'audio' && !audioSupported;
    return `<div class="perm-row ${perms[p.key] && !na ? 'on' : ''} ${na ? 'na' : ''}">${icon(p.icon, 18)}<div><strong>${p.title}</strong><small>${na ? 'Indisponível neste sistema.' : p.desc}</small></div>${switchHtml(p.key, perms[p.key] && !na, na || phase === 'ended')}</div>`;
  }).join('');
  $('#perms').innerHTML = `<h4>${phase === 'request' ? 'O que liberar' : 'Permissões desta sessão'}</h4>
    <div class="perm-list">
      <div class="perm-row on">${icon('eye', 18)}<div><strong>Ver a tela</strong><small>Necessário para a sessão.</small></div>${switchHtml('', true, true)}</div>
      ${rows}
    </div>`;
  for (const inp of $$('#perms input[name]')) {
    inp.addEventListener('change', () => {
      perms[inp.name] = inp.checked;
      inp.closest('.perm-row').classList.toggle('on', inp.checked);
      if (phase !== 'request') pushPerms();
    });
  }
}

function renderPhase() {
  document.body.classList.toggle('active', phase === 'active' || phase === 'connecting');
  const lead = $('#lead');
  const actions = $('#actions');
  lead.classList.remove('alert');
  if (phase === 'request') {
    $('#phase').textContent = 'Pedido de acesso';
    lead.innerHTML = `quer acessar este computador. Escolha o que liberar e clique em Aceitar.`;
    actions.innerHTML = `<button class="btn" id="btnReject">${icon('x', 15)}Recusar</button><button class="btn btn-primary" id="btnAccept">${icon('check', 15)}Aceitar</button>`;
    $('#btnAccept').onclick = () => accept(false);
    $('#btnReject').onclick = reject;
    $('#btnAccept').focus();
  } else if (phase === 'connecting') {
    $('#phase').textContent = 'Conectando';
    lead.textContent = 'Preparando a transmissão da tela.';
    actions.innerHTML = `<button class="btn btn-danger" id="btnEnd">${icon('power', 15)}Cancelar</button>`;
    $('#btnEnd').onclick = () => end('Você encerrou a sessão.', true);
  } else if (phase === 'active') {
    $('#phase').textContent = 'Sessão ativa';
    lead.innerHTML = 'está vendo esta tela. Você pode mudar as permissões a qualquer momento.';
    actions.innerHTML = `<button class="btn btn-danger" id="btnEnd">${icon('power', 15)}Desconectar</button>`;
    $('#btnEnd').onclick = () => end('Você encerrou a sessão.', true);
    $('#live').hidden = false;
  } else {
    $('#phase').textContent = 'Sessão encerrada';
    actions.innerHTML = `<button class="btn" id="btnClose">Fechar</button>`;
    $('#btnClose').onclick = () => nexo.send('win:close');
  }
  renderPerms();
}

for (const b of $$('.live-tabs button')) {
  b.addEventListener('click', () => {
    for (const x of $$('.live-tabs button')) x.classList.toggle('active', x === b);
    $('#liveChat').hidden = b.dataset.ltab !== 'chat';
    $('#liveFiles').hidden = b.dataset.ltab !== 'files';
    $('#liveInfo').hidden = b.dataset.ltab !== 'info';
    if (b.dataset.ltab === 'chat') { unread = 0; $('#unread').hidden = true; }
  });
}

// ------------------------------------------------------------------ fluxo
let ready;
async function boot() {
  info = await nexo.invoke('app:info');
  perms = { ...info.me.defaultPerms };
  if (!audioSupported) perms.audio = false;
  renderPhase();
}

nexo.on('panel:autoAccept', async ({ perms: p }) => {
  await ready;
  if (phase !== 'request') return;
  perms = { ...p };
  if (!audioSupported) perms.audio = false;
  accept(true);
});

nexo.on('panel:timeout', () => {
  if (phase !== 'request') return;
  sig.send({ t: 'reject', reason: 'timeout' });
  end('O pedido expirou sem resposta.', false);
});

function onSig(msg) {
  if (msg.t === 'signal' && msg.data?.religar) { if (phase === 'active' || phase === 'connecting') refazerOferta().catch((e) => console.warn(e)); }
  // O servidor de IDs perdeu o outro lado, mas a tela vai direto de um computador ao outro: quem decide é a conexão.
  else if (msg.t === 'bye' && msg.reason === 'peer_offline' && phase === 'active') { /* segue */ }
  else if (msg.t === 'signal' && wire) wire.handle(msg.data).catch((e) => console.error(e));
  else if (msg.t === 'bye' || msg.t === 'cancel') end(msg.t === 'cancel' ? 'Quem pediu acesso desistiu.' : 'O outro computador encerrou a sessão.', false);
}

function reject() {
  sig.send({ t: 'reject', reason: 'denied' });
  end('Você recusou o pedido.', false);
  setTimeout(() => nexo.send('win:close'), 600);
}

async function accept(unattended) {
  phase = 'connecting';
  renderPhase();
  if (unattended) addSys('Entrou com a senha de acesso não supervisionado.');
  sig.send({ t: 'accept', perms, info: { name: info.me.name, os: myOs } });
  nexo.send('panel:perms', sid, perms);
  try {
    await startHost();
  } catch (e) {
    console.error(e);
    const hint = myOs === 'mac' ? ' Verifique a permissão de Gravação de Tela em Ajustes do Sistema.' : '';
    end(`Não foi possível capturar a tela: ${e.message}.${hint}`, true);
  }
}

async function capture(src, withAudio) {
  const video = {
    mandatory: {
      chromeMediaSource: 'desktop', chromeMediaSourceId: src.sourceId,
      maxWidth: Math.min(src.width, 5120), maxHeight: Math.min(src.height, 2880), maxFrameRate: 60,
    },
  };
  if (withAudio) {
    try { return await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: 'desktop' } }, video }); } catch { /* sem áudio */ }
  }
  return navigator.mediaDevices.getUserMedia({ audio: false, video });
}

async function startHost() {
  sources = await nexo.invoke('capture:sources');
  if (!sources.length) throw new Error('nenhum monitor disponível');
  current = sources.find((s) => s.primary) || sources[0];
  stream = await capture(current, audioSupported);

  pc = await createPeer();
  globalThis.__nexoPc = pc; // diagnóstico (DevTools)
  wire = wireIce(pc, sig, { mungeRemote: (sdp) => tuneSdp(sdp, quality) });

  const vTrack = stream.getVideoTracks()[0];
  vTrack.contentHint = QUALITY[quality].hint;
  cuidarDaCaptura(vTrack);
  const vt = pc.addTransceiver(vTrack, { direction: 'sendonly', streams: [stream] });
  videoSender = vt.sender;
  preferCodecs(vt);
  audioTrack = stream.getAudioTracks()[0] || null;
  if (audioTrack) {
    audioTrack.enabled = !!perms.audio;
    pc.addTransceiver(audioTrack, { direction: 'sendonly', streams: [stream] });
  }

  chInput = pc.createDataChannel('input', { ordered: true });
  // Movimento do mouse: sem reenvio e sem ordem. Um movimento perdido é substituído pelo próximo,
  // em vez de travar os seguintes esperando o reenvio.
  chPointer = pc.createDataChannel('pointer', { ordered: false, maxRetransmits: 0 });
  chMeta = pc.createDataChannel('meta', { ordered: true });
  const chFile = pc.createDataChannel('file', { ordered: true });

  const onInput = (e) => {
    if (!perms.control) return;
    let evt; try { evt = JSON.parse(e.data); } catch { return; }
    evt.d = current.displayId;
    nexo.send('input', sid, evt);
  };
  chInput.onmessage = onInput;
  chPointer.onmessage = onInput;
  chMeta.onopen = () => sendMeta({ type: 'hello', perms, displays: sources.map(pubSource), current: current.displayId, name: info.me.name, os: myOs, audio: !!audioTrack, quality });
  chMeta.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } onMeta(m); };

  files = new FileChannel(chFile, {
    allowIncoming: () => !!perms.files,
    onProgress: renderXfer,
    onDone: (x) => { if (x.dir === 'in') { addSys(`Arquivo recebido: ${x.name}`); sendMeta({ type: 'file:saved', name: x.name }); } },
    onError: (x) => renderXfer({ ...x, state: 'error' }),
  });

  pc.onconnectionstatechange = () => {
    const s = pc.connectionState;
    if (s === 'connected' && phase !== 'active') {
      phase = 'active';
      startedAt = Date.now();
      $('#timer').hidden = false;
      timerInt = setInterval(() => { $('#timer').textContent = fmtDuration(Date.now() - startedAt); }, 1000);
      statsInt = setInterval(updateStats, 2000);
      nexo.send('session:state', sid, 'active');
      nexo.send('win:title', `NexoDesk - ${peerName} está acessando`);
      renderPhase();
      applyQuality(quality);
    }
  };
  vigia = vigiar(pc, {
    religar: refazerOferta,
    onCaiu: () => {
      nexo.send('input', sid, { k: 'release' }); // nenhuma tecla fica presa enquanto a rede não volta
      if (phase === 'active') { $('#phase').textContent = 'Reconectando'; addSys('A conexão caiu. Tentando religar.'); }
    },
    onVoltou: () => { if (phase === 'active') { rede = nivelInicial(); applyQuality(quality); $('#phase').textContent = 'Sessão ativa'; addSys('Conexão de volta.'); lastTs = 0; } },
    onDesistiu: () => end(phase === 'active' ? 'A conexão caiu e não voltou.' : 'Não foi possível ligar os dois computadores. Confira a internet dos dois lados.', true),
  });

  await enviarOferta();
}

async function enviarOferta(opcoes) {
  const offer = await pc.createOffer(opcoes);
  await pc.setLocalDescription({ type: 'offer', sdp: tuneSdp(offer.sdp, quality) });
  sig.send({ t: 'signal', data: { sdp: pc.localDescription.toJSON() } });
}

/** Procura outro caminho pela rede sem encerrar a sessão. Os dois lados podem pedir ao mesmo tempo: uma por vez. */
let refazendo = 0;
async function refazerOferta() {
  if (!pc || Date.now() - refazendo < 3000) return;
  refazendo = Date.now();
  try { pc.setConfiguration({ ...pc.getConfiguration(), iceServers: await nexo.invoke('sig:ice') }); } catch { /* segue com os de antes */ }
  if (pc) await enviarOferta({ iceRestart: true });
}

/** O sistema pode encerrar a captura (monitor desligado, tela bloqueada, resolução trocada): recomeça sozinho. */
function cuidarDaCaptura(track) {
  track.onended = async () => {
    for (let i = 0; i < 20 && pc && phase !== 'ended' && videoSender?.track === track; i++) {
      try {
        sources = await nexo.invoke('capture:sources');
        const src = sources.find((s) => s.displayId === current?.displayId) || sources.find((s) => s.primary) || sources[0];
        if (src && await switchDisplay(src, true)) return;
      } catch { /* tenta de novo */ }
      await new Promise((ok) => setTimeout(ok, 1500));
    }
  };
}

const pubSource = (s) => ({ displayId: s.displayId, name: s.name, width: s.width, height: s.height, primary: s.primary });

function sendMeta(m) {
  if (chMeta && chMeta.readyState === 'open') chMeta.send(JSON.stringify(m));
}

function pushPerms() {
  nexo.send('panel:perms', sid, perms);
  if (audioTrack) audioTrack.enabled = !!perms.audio;
  sendMeta({ type: 'perms', perms });
  addSys('Permissões atualizadas.');
}

async function onMeta(m) {
  switch (m.type) {
    case 'chat':
      if (!perms.chat) return;
      addMsg(String(m.text || '').slice(0, 2000), 'them');
      break;
    case 'clipboard':
      if (perms.clipboard && typeof m.text === 'string') nexo.invoke('clip:write', m.text);
      break;
    case 'selectDisplay': {
      const src = sources.find((s) => s.displayId === m.displayId);
      if (src) switchDisplay(src);
      break;
    }
    case 'quality':
      if (QUALITY[m.mode]) { quality = m.mode; rede = nivelInicial(); applyQuality(quality); }
      break;
    case 'fs:list':
      if (!perms.files) return sendMeta({ type: 'fs:list:res', reqId: m.reqId, ok: false, error: 'Sem permissão para arquivos.' });
      try {
        const data = await nexo.invoke('fs:list', m.path || null);
        sendMeta({ type: 'fs:list:res', reqId: m.reqId, ok: true, data });
      } catch (e) {
        sendMeta({ type: 'fs:list:res', reqId: m.reqId, ok: false, error: e.message });
      }
      break;
    case 'fs:get':
      if (!perms.files) return sendMeta({ type: 'fs:error', error: 'Sem permissão para arquivos.' });
      try {
        const st = await nexo.invoke('fs:stat', m.path);
        if (st.dir) return sendMeta({ type: 'fs:error', error: 'Para baixar uma pasta, compacte-a antes.' });
        files.send(pathSource(m.path, st.name, st.size));
        addSys(`Enviando ${st.name} para ${peerName}.`);
      } catch (e) {
        sendMeta({ type: 'fs:error', error: e.message });
      }
      break;
    case 'ping':
      sendMeta({ type: 'pong', t: m.t });
      break;
    default:
  }
}

nexo.on('clip:changed', (text) => {
  if (phase === 'active' && perms.clipboard) sendMeta({ type: 'clipboard', text });
});

async function switchDisplay(src, quieto) {
  try {
    const s2 = await capture(src, false);
    const t = s2.getVideoTracks()[0];
    t.contentHint = QUALITY[quality].hint;
    const old = videoSender.track;
    cuidarDaCaptura(t);
    await videoSender.replaceTrack(t);
    if (old) { old.onended = null; old.stop(); }
    current = src;
    sendMeta({ type: 'display', current: src.displayId, displays: sources.map(pubSource) });
    applyQuality(quality);
    return true;
  } catch (e) {
    if (!quieto) sendMeta({ type: 'fs:error', error: 'Não foi possível trocar de monitor: ' + e.message });
    return false;
  }
}

async function applyQuality(mode) {
  if (!videoSender) return;
  const q2 = QUALITY[mode];
  const lim = limites(mode, rede.nivel, q2.maxWidth);
  // No modo de velocidade, seguir em movimento vale mais que a nitidez. Nos outros, a tela fica sempre no tamanho inteiro.
  const aperto = rede.nivel >= 2 && mode === 'speed';
  if (videoSender.track) videoSender.track.contentHint = aperto ? 'motion' : q2.hint;
  try {
    const p = videoSender.getParameters();
    if (!p.encodings || !p.encodings.length) p.encodings = [{}];
    p.encodings[0].maxBitrate = q2.maxBitrate;
    p.encodings[0].maxFramerate = Math.min(lim.fps, q2.maxFramerate);
    p.encodings[0].scaleResolutionDownBy = scaleFor(mode, current?.width, lim.largura);
    p.encodings[0].networkPriority = 'high';
    p.encodings[0].priority = 'high';
    p.degradationPreference = aperto ? 'balanced' : q2.degradation;
    await videoSender.setParameters(p);
  } catch (e) { console.warn('qualidade', e); }
}

/** Troca o codec no meio da sessão, sem renegociar. Os codecs possíveis são os que os dois lados já combinaram. */
async function trocarCodec(atual) {
  try {
    const p = videoSender.getParameters();
    const novo = codecMaisLeve(atual, p.codecs || []);
    if (!novo || !p.encodings?.length) return false;
    p.encodings[0].codec = novo;
    await videoSender.setParameters(p);
    return true;
  } catch (e) { console.warn('codec', e); return false; }
}

async function updateStats() {
  if (!pc) return;
  const r = await pc.getStats();
  let out = null; let pair = null; let codec = ''; let local = null;
  r.forEach((s) => {
    if (s.type === 'outbound-rtp' && s.kind === 'video') out = s;
    if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s;
  });
  if (out?.codecId) codec = r.get(out.codecId)?.mimeType?.split('/')[1] || '';
  if (pair) local = r.get(pair.localCandidateId);
  let kbps = 0;
  if (out) {
    if (lastTs) kbps = ((out.bytesSent - lastBytes) * 8) / (out.timestamp - lastTs);
    lastBytes = out.bytesSent; lastTs = out.timestamp;
    const quadros = out.framesEncoded - lastFrames;
    const ms = quadros > 0 ? ((out.totalEncodeTime - lastEnc) * 1000) / quadros : 0;
    lastEnc = out.totalEncodeTime; lastFrames = out.framesEncoded;
    const cpu = out.qualityLimitationReason === 'cpu' || (/av1|vp9/i.test(codec) && processadorNoLimite(ms, limites(quality, rede.nivel, 1920).fps)); // na placa o tempo por quadro inclui a fila
    pesado = cpu ? pesado + 1 : 0;
    // Antes de tirar quadros, tenta um codec que a placa de vídeo faça.
    if (pesado >= 2 && await trocarCodec(codec)) { pesado = 0; rede = nivelInicial(); } else if (!vigia?.caido()) {
      const antes = rede.nivel;
      rede = proximo(rede, { limite: cpu ? 'cpu' : out.qualityLimitationReason || 'none', kbps: Math.max(pair?.availableOutgoingBitrate || 0, out.targetBitrate || 0) / 1000 });
      if (rede.nivel !== antes) { applyQuality(quality); sendMeta({ type: 'rede', nivel: rede.nivel }); }
    }
  }
  const route = local?.candidateType === 'relay' ? 'Via servidor TURN' : local ? 'Direta (P2P)' : '-';
  $('#stats').innerHTML = `
    <dt>Monitor</dt><dd>${esc(current?.name || '-')}</dd>
    <dt>Resolução</dt><dd>${out?.frameWidth ? `${out.frameWidth}x${out.frameHeight}` : '-'}</dd>
    <dt>Quadros/s</dt><dd>${out?.framesPerSecond ?? '-'}</dd>
    <dt>Taxa</dt><dd>${kbps ? `${(kbps / 1000).toFixed(1).replace('.', ',')} Mbit/s` : '-'}</dd>
    <dt>Codec</dt><dd>${esc(codec || '-')}${out?.encoderImplementation ? ` (${esc(out.encoderImplementation)})` : ''}</dd>
    <dt>Latência</dt><dd>${pair?.currentRoundTripTime ? `${Math.round(pair.currentRoundTripTime * 1000)} ms` : '-'}</dd>
    <dt>Rota</dt><dd>${route}</dd>
    <dt>Limitação</dt><dd>${esc(out?.qualityLimitationReason || '-')}</dd>
    <dt>Qualidade</dt><dd>${QUALITY[quality].label}</dd>
    <dt>Imagem agora</dt><dd>${NOMES[rede.nivel]}</dd>
    <dt>Criptografia</dt><dd>DTLS-SRTP</dd>`;
}

// ------------------------------------------------------------------ chat e arquivos
function addMsg(text, who) {
  const log = $('#chatLog');
  log.querySelector('.chat-empty')?.remove();
  const el = document.createElement('div');
  el.className = `msg ${who}`;
  el.textContent = text;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  if (who === 'them' && $('#liveChat').hidden) {
    unread += 1;
    $('#unread').textContent = unread;
    $('#unread').hidden = false;
  }
}
function addSys(text) { addMsg(text, 'sys'); }

$('#chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const t = $('#chatIn').value.trim();
  if (!t) return;
  if (!perms.chat) { addSys('O chat está desligado nas permissões.'); return; }
  sendMeta({ type: 'chat', text: t });
  addMsg(t, 'me');
  $('#chatIn').value = '';
});

const xferEls = new Map();
function renderXfer(x) {
  const box = $('#xfers');
  box.querySelector('.chat-empty')?.remove();
  let el = xferEls.get(x.fid);
  if (!el) {
    el = document.createElement('div');
    el.className = 'xfer';
    box.prepend(el);
    xferEls.set(x.fid, el);
  }
  const pct = x.size ? Math.round((x.done / x.size) * 100) : 0;
  el.classList.toggle('err', x.state === 'error');
  const label = x.state === 'error' ? `Falhou: ${esc(x.error || '')}` : x.state === 'done' ? (x.dir === 'in' ? 'Recebido' : 'Enviado') : `${pct}%`;
  el.innerHTML = `${icon(x.dir === 'in' ? 'download' : 'upload', 16)}<span class="nm" title="${esc(x.name)}">${esc(x.name)} <span style="color:var(--faint)">${fmtBytes(x.size || 0)}</span></span><span>${label}</span><span class="bar2"><i style="width:${x.state === 'error' ? 100 : pct}%"></i></span>`;
}

// ------------------------------------------------------------------ encerramento
function end(reason, notify) {
  if (phase === 'ended') return;
  const wasActive = phase === 'active' || phase === 'connecting';
  phase = 'ended';
  if (notify) { sendMeta({ type: 'bye' }); sig.send({ t: 'bye', reason: 'host' }); }
  clearInterval(timerInt); clearInterval(statsInt); vigia?.parar();
  try { stream?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  try { pc?.close(); } catch { /* ignore */ }
  pc = null;
  nexo.send('session:state', sid, 'ended');
  nexo.send('win:title', 'NexoDesk - Sessão encerrada');
  renderPhase();
  $('#lead').textContent = reason;
  $('#lead').classList.add('alert');
  if (wasActive) addSys(reason);
  if (!wasActive) setTimeout(() => nexo.send('win:close'), 4000);
}

window.addEventListener('keydown', (e) => {
  if (phase === 'request' && e.key === 'Escape') reject();
});

ready = boot();
