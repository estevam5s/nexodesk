// Computador que ACESSA: vê a tela remota, controla e troca arquivos.
import { icon, osIcon, osLabel } from '../shared/icons.js';
import { $, $$, esc, fmtId, fmtBytes, toast, PERMS, nexo } from '../shared/util.js';
import { createPeer, signaling, wireIce, FileChannel, pathSource, blobSource, QUALITY, lowLatency, vigiar, folga } from '../shared/rtc.js';
import { NOMES } from '../shared/adapta.js';

const q = new URLSearchParams(location.search);
const sid = q.get('sid');
const peer = q.get('peer');
const openFiles = q.get('files') === '1';
const myOs = q.get('os');

if (nexo.platform === 'darwin') document.body.classList.add('mac');

const st = {
  phase: 'server',        // server | requesting | connecting | active | ended
  perms: {},
  host: { name: '', os: '' },
  displays: [], current: null,
  quality: 'balanced',
  fit: true,
  clipSync: true,
  swapMods: false,
  hasAudio: false,
  challenge: null, authError: null, triedSaved: false,
  side: null,
  unread: 0,
  fsPath: null,
  showStats: false,
};
let info = null;
let vigia = null; const pedirFolga = folga(); let folgaAtual = 0;
let pc = null; let wire = null; let remoteStream = null;
let chInput = null; let chPointer = null; let chMeta = null; let files = null;
let relayWarned = false;
let recorder = null; let recChunks = [];
let statsInt = null; let lastBytes = 0; let lastTs = 0; let lastFrames = 0;
let reqSeq = 0;
const pending = new Map();
const pressed = new Set();

const video = $('#screen');
const stage = $('#stage');
const sig = signaling(sid, onSig);

// ------------------------------------------------------------------ barra de ferramentas
const TB = {
  bMon: 'monitor', bQual: 'gauge', bFit: 'fit', bFull: 'maximize', bKeys: 'keyboard', bClip: 'clipboard',
  bShot: 'camera', bRec: 'record', bChat: 'chat', bFiles: 'folder', bStats: 'activity', bEnd: 'power',
};
for (const [id, ic] of Object.entries(TB)) $(`#${id}`).insertAdjacentHTML('afterbegin', icon(ic, 17));
$('#sideClose').innerHTML = icon('x', 16);
$('#chatSend').innerHTML = icon('send', 16);
$('#fsUp').innerHTML = icon('arrowUp', 16);
$('#fsHome').innerHTML = icon('hardDrive', 16);
$('#fsRefresh').innerHTML = icon('refresh', 16);
$('#fsUpload').innerHTML = `${icon('upload', 15)}Enviar arquivos`;
$('#fsOpenLocal').innerHTML = `${icon('download', 15)}Baixados`;

function renderPeerTab() {
  const name = st.host.name || 'Conectando';
  $('#peerTab').innerHTML = `${osIcon(st.host.os, 15)}<span class="nm">${esc(name)}</span><span class="id">${fmtId(peer)}</span>`;
  nexo.send('win:title', `NexoDesk - ${st.host.name ? `${st.host.name} (${fmtId(peer)})` : fmtId(peer)}`);
}

function renderChips() {
  if (st.phase !== 'active' && st.phase !== 'connecting') { $('#chips').innerHTML = ''; return; }
  const all = [{ key: 'view', icon: 'eye', title: 'Ver a tela' }, ...PERMS];
  $('#chips').innerHTML = all.map((p) => {
    const on = p.key === 'view' ? true : (p.key === 'audio' ? st.perms.audio && st.hasAudio : !!st.perms[p.key]);
    const t = `${p.title}: ${on ? 'liberado' : p.key === 'audio' && st.perms.audio && !st.hasAudio ? 'sem áudio no sistema remoto' : 'não liberado'}`;
    return `<span class="chip ${on ? 'on' : 'off'}" title="${esc(t)}">${icon(p.icon, 14)}</span>`;
  }).join('');
}

function renderTools() {
  const active = st.phase === 'active';
  for (const id of Object.keys(TB)) if (id !== 'bEnd') $(`#${id}`).disabled = !active;
  $('#bEnd').disabled = st.phase === 'ended';
  $('#bMon').disabled = !active || st.displays.length < 2;
  $('#bChat').disabled = !active || !st.perms.chat;
  $('#bFiles').disabled = !active || !st.perms.files;
  $('#bClip').disabled = !active || !st.perms.clipboard;
  $('#bRec').disabled = !active || (!st.perms.record && !recorder);
  $('#bClip').classList.toggle('on', st.clipSync && !!st.perms.clipboard);
  $('#bClip').title = st.clipSync ? 'Área de transferência sincronizada (clique para pausar)' : 'Área de transferência pausada (clique para sincronizar)';
  $('#bFit').innerHTML = icon(st.fit ? 'fit' : 'image', 17);
  $('#bFit').title = st.fit ? 'Ajustado à janela. Clique para tamanho original.' : 'Tamanho original. Clique para ajustar à janela.';
  $('#bStats').classList.toggle('on', st.showStats);
  $('#bChat').classList.toggle('on', st.side === 'chat');
  $('#bFiles').classList.toggle('on', st.side === 'files');
  $('#bRec').classList.toggle('rec', !!recorder);
  stage.classList.toggle('control', !!st.perms.control);
  stage.classList.toggle('nocontrol', active && !st.perms.control);
  stage.classList.toggle('original', !st.fit);
}

// Menus suspensos
function closeMenus() { for (const m of $$('.dd-menu')) m.hidden = true; }
function toggleMenu(id, build) {
  const m = $(`#${id}`);
  const open = m.hidden;
  closeMenus();
  if (open) { m.innerHTML = build(); m.hidden = false; }
}
document.addEventListener('mousedown', (e) => { if (!e.target.closest('.dd')) closeMenus(); });

$('#bMon').onclick = () => toggleMenu('mMon', () => `<div class="lbl">Monitor transmitido</div>${st.displays.map((d, i) => `<button data-disp="${esc(d.displayId)}" class="${d.displayId === st.current ? 'sel' : ''}">${icon(d.displayId === st.current ? 'check' : 'monitor', 15)}Monitor ${i + 1}${d.primary ? ' (principal)' : ''}<kbd>${d.width}x${d.height}</kbd></button>`).join('')}`);
$('#mMon').onclick = (e) => {
  const b = e.target.closest('[data-disp]');
  if (!b) return;
  sendMeta({ type: 'selectDisplay', displayId: b.dataset.disp });
  closeMenus();
};

$('#bQual').onclick = () => toggleMenu('mQual', () => `<div class="lbl">Qualidade da imagem</div>${Object.entries(QUALITY).map(([k, v]) => `<button data-q="${k}" class="${k === st.quality ? 'sel' : ''}">${icon(k === st.quality ? 'check' : k === 'speed' ? 'zap' : k === 'quality' ? 'image' : 'gauge', 15)}${v.label}<kbd>${(v.maxBitrate / 1e6).toFixed(1).replace('.', ',')} Mb · ${v.maxFramerate} q/s</kbd></button>`).join('')}`);
$('#mQual').onclick = (e) => {
  const b = e.target.closest('[data-q]');
  if (!b) return;
  st.quality = b.dataset.q;
  sendMeta({ type: 'quality', mode: st.quality });
  nexo.invoke('settings:set', { quality: st.quality });
  closeMenus();
  toast(`Qualidade: ${QUALITY[st.quality].label}`, 'ok');
};

const COMBOS = [
  ['Alt + Tab', ['AltLeft', 'Tab']],
  ['Tecla Windows / Command', ['MetaLeft']],
  ['Ctrl + Shift + Esc (Gerenciador de Tarefas)', ['ControlLeft', 'ShiftLeft', 'Escape']],
  ['Windows + L (bloquear)', ['MetaLeft', 'KeyL']],
  ['Windows + D (área de trabalho)', ['MetaLeft', 'KeyD']],
  ['Alt + F4', ['AltLeft', 'F4']],
  ['Command + Espaço (Spotlight)', ['MetaLeft', 'Space']],
  ['Command + Tab', ['MetaLeft', 'Tab']],
  ['Command + Q', ['MetaLeft', 'KeyQ']],
  ['Print Screen', ['PrintScreen']],
];
$('#bKeys').onclick = () => toggleMenu('mKeys', () => `
  <button data-swap="1">${icon(st.swapMods ? 'check' : 'swap', 15)}Trocar Ctrl e Command<kbd>${st.swapMods ? 'ligado' : 'desligado'}</kbd></button>
  <hr><div class="lbl">Enviar atalho</div>
  ${COMBOS.map((c, i) => `<button data-combo="${i}">${icon('keyboard', 15)}${esc(c[0])}</button>`).join('')}
  <hr><div class="lbl" style="text-transform:none;letter-spacing:0">Ctrl+Alt+Del exige um serviço do sistema e não pode ser enviado.</div>`);
$('#mKeys').onclick = (e) => {
  if (e.target.closest('[data-swap]')) {
    st.swapMods = !st.swapMods;
    toast(st.swapMods ? 'Ctrl e Command trocados' : 'Teclas sem troca', 'ok');
    closeMenus();
    return;
  }
  const b = e.target.closest('[data-combo]');
  if (!b) return;
  sendCombo(COMBOS[Number(b.dataset.combo)][1]);
  closeMenus();
  stage.focus();
};

$('#bFit').onclick = () => { st.fit = !st.fit; applyFit(); renderTools(); };
$('#bFull').onclick = toggleFull;
$('#bClip').onclick = () => { st.clipSync = !st.clipSync; renderTools(); toast(st.clipSync ? 'Área de transferência sincronizada.' : 'Sincronização pausada.', 'ok'); };
$('#bShot').onclick = screenshot;
$('#bRec').onclick = () => (recorder ? stopRecording() : startRecording());
$('#bChat').onclick = () => openSide(st.side === 'chat' ? null : 'chat');
$('#bFiles').onclick = () => openSide(st.side === 'files' ? null : 'files');
$('#bStats').onclick = () => { st.showStats = !st.showStats; $('#statsOv').hidden = !st.showStats; renderTools(); };
$('#bEnd').onclick = () => disconnect();
$('#sideClose').onclick = () => openSide(null);

async function toggleFull() {
  const fs = await nexo.invoke('win:fullscreen');
  document.body.classList.toggle('fullscreen', fs);
  $('#bFull').innerHTML = icon(fs ? 'minimize' : 'maximize', 17);
}

function applyFit() {
  if (st.fit) { video.style.width = ''; video.style.height = ''; return; }
  const dpr = window.devicePixelRatio || 1;
  if (video.videoWidth) {
    video.style.width = `${video.videoWidth / dpr}px`;
    video.style.height = `${video.videoHeight / dpr}px`;
  }
}
video.addEventListener('resize', applyFit);

// ------------------------------------------------------------------ sobreposição de estado
function overlay(html) {
  const ov = $('#overlay');
  if (!html) { ov.hidden = true; ov.innerHTML = ''; return; }
  ov.hidden = false;
  ov.innerHTML = `<div class="ov-card">${html}</div>`;
}

function renderOverlay() {
  if (st.phase === 'server') {
    overlay('<div class="spinner"></div><h2>Conectando ao servidor de IDs</h2><p>A sessão começa assim que a conexão for estabelecida.</p><div class="row-btns"><button class="btn" data-ov="close">Cancelar</button></div>');
  } else if (st.phase === 'requesting') {
    const ch = st.challenge;
    const err = st.authError === 'bad_password' ? '<div class="err">Senha incorreta.</div>'
      : st.authError === 'locked' ? `<div class="err">Muitas tentativas erradas. Tente de novo em ${Math.ceil((ch?.wait || 600) / 60)} min.</div>` : '';
    overlay(`<div class="spinner"></div>
      <h2>Aguardando aceite</h2>
      <div class="big-id">${fmtId(peer)}</div>
      <p>Quem estiver no outro computador precisa clicar em Aceitar.</p>
      ${ch ? `<form id="pwForm">
        <span style="font-weight:600;font-size:13px">Ou entre com a senha de acesso não supervisionado</span>
        <input class="input" type="password" id="pwIn" placeholder="Senha" autocomplete="off" ${st.authError === 'locked' ? 'disabled' : ''}>
        <label class="chk"><input type="checkbox" id="pwRemember"> Lembrar senha neste computador</label>
        ${err}
        <button class="btn btn-primary" ${st.authError === 'locked' ? 'disabled' : ''}>${icon('key', 15)}Entrar com senha</button>
      </form>` : ''}
      <div class="row-btns"><button class="btn" data-ov="cancel">Cancelar</button></div>`);
    const f = $('#pwForm');
    if (f) {
      f.onsubmit = async (e) => {
        e.preventDefault();
        const pw = $('#pwIn').value;
        if (!pw) return;
        f.querySelector('button').disabled = true;
        const proof = await nexo.invoke('auth:proof', { sid, password: pw, salt: ch.salt, nonce: ch.nonce, remember: $('#pwRemember').checked });
        if (proof) sig.send({ t: 'auth', proof });
      };
      setTimeout(() => $('#pwIn')?.focus(), 30);
    }
  } else if (st.phase === 'connecting') {
    overlay(`<div class="spinner"></div><h2>Pedido aceito</h2><p>Estabelecendo a conexão direta com ${esc(st.host.name || fmtId(peer))}.</p><div class="row-btns"><button class="btn" data-ov="close">Cancelar</button></div>`);
  } else if (st.phase === 'active') {
    overlay(null);
  }
}

function ended(title, text, canRetry = true) {
  st.phase = 'ended';
  cleanup();
  overlay(`${icon('power', 34)}<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
    <div class="row-btns">${canRetry ? `<button class="btn btn-primary" data-ov="retry">${icon('refresh', 15)}Conectar de novo</button>` : ''}<button class="btn" data-ov="close">Fechar</button></div>`);
  renderTools(); renderChips();
}

$('#overlay').addEventListener('click', (e) => {
  const act = e.target.closest('[data-ov]')?.dataset.ov;
  if (act === 'close') nexo.send('win:close');
  if (act === 'cancel') { sig.send({ t: 'cancel' }); nexo.send('win:close'); }
  if (act === 'retry') { nexo.invoke('app:connect', peer, {}); nexo.send('win:close'); }
});

// ------------------------------------------------------------------ fluxo de conexão
async function boot() {
  info = await nexo.invoke('app:info');
  st.quality = info.me.quality || 'balanced';
  renderPeerTab(); renderTools(); renderOverlay();
  const status = await nexo.invoke('sig:status');
  if (status === 'online') request();
  else {
    const off = nexo.on('status', ({ status: s }) => { if (s === 'online' && st.phase === 'server') { off(); request(); } });
  }
}

function request() {
  st.phase = 'requesting';
  renderOverlay();
  sig.send({ t: 'connect', mode: 'request' });
}

const REJECT = {
  denied: ['Pedido recusado', 'A pessoa no outro computador recusou o acesso.'],
  timeout: ['Sem resposta', 'Ninguém respondeu ao pedido no outro computador.'],
  not_allowed: ['Acesso não autorizado', 'Esse computador só aceita pedidos de IDs autorizados.'],
  busy: ['Computador ocupado', 'Esse computador já está com o máximo de sessões.'],
  closed: ['Pedido fechado', 'A janela de pedido foi fechada no outro computador.'],
};
const ERRORS = {
  offline: ['Computador indisponível', `O ID ${fmtId(peer)} está offline ou não existe.`],
  self: ['ID deste computador', 'Não é possível conectar ao próprio computador.'],
  rate_limited: ['Muitas tentativas', 'Aguarde um minuto e tente de novo.'],
  bad_request: ['ID inválido', 'Confira o ID de 9 dígitos.'],
};

async function onSig(msg) {
  switch (msg.t) {
    case 'challenge': {
      st.challenge = { salt: msg.salt, nonce: msg.nonce, wait: msg.wait };
      st.authError = msg.error;
      if (msg.error === 'bad_password' && st.triedSaved === 'pending') { nexo.invoke('auth:forget', peer); st.triedSaved = true; st.authError = null; }
      if (!msg.error && !st.triedSaved) {
        st.triedSaved = 'pending';
        const proof = await nexo.invoke('auth:saved', { sid, salt: msg.salt, nonce: msg.nonce });
        if (proof) { sig.send({ t: 'auth', proof }); return; }
        st.triedSaved = true;
      }
      if (st.phase === 'requesting') renderOverlay();
      break;
    }
    case 'accept':
      st.perms = msg.perms || {};
      st.host = { name: msg.info?.name || '', os: msg.info?.os || '' };
      st.phase = 'connecting';
      st.swapMods = (myOs === 'mac') !== (st.host.os === 'mac');
      renderPeerTab(); renderOverlay(); renderChips();
      nexo.invoke('session:recent', { sid, name: st.host.name, os: st.host.os });
      await startViewer();
      break;
    case 'signal':
      if (wire) wire.handle(msg.data).catch((e) => console.error(e));
      break;
    case 'reject': {
      const r = REJECT[msg.reason] || ['Pedido recusado', ''];
      ended(r[0], r[1]);
      break;
    }
    case 'error': {
      if (st.phase === 'active') break; // a tela vai direto entre os computadores; o aviso do servidor de IDs não a derruba
      const r = ERRORS[msg.code] || ['Erro', msg.code];
      ended(r[0], r[1], msg.code !== 'self');
      break;
    }
    case 'bye':
      if (st.phase === 'active' && msg.reason === 'peer_offline') break; // quem decide é a conexão direta
      if (st.phase !== 'ended') ended('Sessão encerrada', msg.reason === 'peer_offline' ? 'O outro computador ficou offline.' : 'O outro computador encerrou a sessão.');
      break;
    default:
  }
}

async function startViewer() {
  pc = await createPeer();
  globalThis.__nexoPc = pc; // diagnóstico (DevTools)
  wire = wireIce(pc, sig);
  pc.ontrack = (e) => {
    lowLatency(e.receiver);
    remoteStream = e.streams[0] || new MediaStream([e.track]);
    if (video.srcObject !== remoteStream) video.srcObject = remoteStream;
    if (e.track.kind === 'audio') { st.hasAudio = true; renderChips(); }
    video.play().catch(() => {});
  };
  pc.ondatachannel = (e) => {
    const ch = e.channel;
    if (ch.label === 'input') chInput = ch;
    if (ch.label === 'pointer') chPointer = ch;
    if (ch.label === 'meta') { chMeta = ch; ch.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch { return; } onMeta(m); }; }
    if (ch.label === 'file') {
      files = new FileChannel(ch, {
        allowIncoming: () => true,
        onProgress: renderXfer,
        onDone: (x) => { if (x.dir === 'in') { toast(`Baixado: ${x.name}`, 'ok'); renderXfer({ fid: x.fid, dir: x.dir, state: 'done', path: x.path }); } },
        onError: (x) => renderXfer({ ...x, state: 'error' }),
      });
    }
  };
  pc.onconnectionstatechange = () => {
    const s = pc?.connectionState;
    if (s === 'connected' && st.phase !== 'active') {
      st.phase = 'active';
      renderOverlay(); renderTools(); renderChips();
      stage.focus();
      statsInt = setInterval(updateStats, 1000);
      if (openFiles && st.perms.files) openSide('files');
    }
  };
  vigia = vigiar(pc, {
    religar: async () => {
      try { pc.setConfiguration({ ...pc.getConfiguration(), iceServers: await nexo.invoke('sig:ice') }); } catch { /* segue com os de antes */ }
      sig.send({ t: 'signal', data: { religar: true } });
    },
    onCaiu: () => { if (st.phase === 'active') { releaseAll(); $('#voltaOv').hidden = false; } },
    onVoltou: () => { $('#voltaOv').hidden = true; lastTs = 0; toast('Conexão de volta', 'ok'); },
    onDesistiu: () => (st.phase === 'active' ? ended('Conexão perdida', 'A rede entre os computadores caiu e não voltou.') : ended('A conexão falhou', 'Não foi possível ligar os dois computadores. Confira a internet dos dois lados.')),
  });
}

function sendMeta(m) { if (chMeta && chMeta.readyState === 'open') chMeta.send(JSON.stringify(m)); }

function onMeta(m) {
  switch (m.type) {
    case 'hello':
      st.perms = m.perms || st.perms;
      st.displays = m.displays || [];
      st.current = m.current;
      st.hasAudio = !!m.audio;
      if (m.name) st.host.name = m.name;
      if (m.quality && m.quality !== st.quality) sendMeta({ type: 'quality', mode: st.quality });
      renderPeerTab(); renderChips(); renderTools();
      break;
    case 'perms': {
      const before = st.perms;
      st.perms = m.perms || {};
      const changed = PERMS.filter((p) => !!before[p.key] !== !!st.perms[p.key]).map((p) => `${p.title}: ${st.perms[p.key] ? 'liberado' : 'bloqueado'}`);
      if (changed.length) toast(`O outro computador alterou: ${changed.join(', ')}`, 'info', 5000);
      if (!st.perms.control) releaseAll();
      if (!st.perms.record && recorder) stopRecording();
      if (!st.perms.chat && st.side === 'chat') openSide(null);
      if (!st.perms.files && st.side === 'files') openSide(null);
      renderChips(); renderTools();
      break;
    }
    case 'display':
      st.current = m.current;
      st.displays = m.displays || st.displays;
      break;
    case 'rede':
      st.rede = Math.max(0, Math.min(NOMES.length - 1, Number(m.nivel) || 0));
      break;
    case 'chat':
      addMsg(String(m.text || ''), 'them');
      break;
    case 'clipboard':
      if (st.clipSync && st.perms.clipboard && typeof m.text === 'string') nexo.invoke('clip:write', m.text);
      break;
    case 'fs:list:res': {
      const p = pending.get(m.reqId);
      if (p) { pending.delete(m.reqId); p(m); }
      break;
    }
    case 'fs:error':
      toast(m.error, 'error', 5000);
      break;
    case 'file:saved':
      toast(`Arquivo entregue no outro computador (Downloads/NexoDesk): ${m.name}`, 'ok', 4500);
      break;
    case 'bye':
      ended('Sessão encerrada', 'O outro computador encerrou a sessão.');
      break;
    default:
  }
}

nexo.on('clip:changed', (text) => {
  if (st.phase === 'active' && st.clipSync && st.perms.clipboard) sendMeta({ type: 'clipboard', text });
});

// ------------------------------------------------------------------ mouse e teclado
function contentRect() {
  const r = video.getBoundingClientRect();
  const vw = video.videoWidth; const vh = video.videoHeight;
  if (!vw || !vh) return null;
  if (!st.fit) return r;
  const s = Math.min(r.width / vw, r.height / vh);
  const w = vw * s; const h = vh * s;
  return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
}

function norm(e) {
  const r = contentRect();
  if (!r) return null;
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  return { x, y, inside: x >= 0 && x <= 1 && y >= 0 && y <= 1 };
}

const canControl = () => st.phase === 'active' && st.perms.control && chInput && chInput.readyState === 'open';
const sendInput = (evt) => { if (canControl()) chInput.send(JSON.stringify(evt)); };
/** Movimentos vão pelo canal sem reenvio; com o computador acessado em versão antiga, pelo canal normal. */
const sendMove = (evt) => {
  if (!canControl()) return;
  if (chPointer && chPointer.readyState === 'open') {
    if (chPointer.bufferedAmount > 64 * 1024) return; // rede congestionada: descarta este movimento
    chPointer.send(JSON.stringify(evt));
  } else chInput.send(JSON.stringify(evt));
};

let movePending = null;
video.addEventListener('mousemove', (e) => {
  const p = norm(e);
  if (!p || !p.inside) return;
  if (!movePending) requestAnimationFrame(() => { if (movePending) sendMove({ k: 'move', x: movePending.x, y: movePending.y }); movePending = null; });
  movePending = p;
});
video.addEventListener('mousedown', (e) => {
  stage.focus();
  const p = norm(e);
  if (!p || !p.inside) return;
  e.preventDefault();
  sendInput({ k: 'down', b: e.button, x: p.x, y: p.y, c: e.detail || 1 });
});
window.addEventListener('mouseup', (e) => {
  if (st.phase !== 'active') return;
  const p = norm(e);
  if (!p) return;
  sendInput({ k: 'up', b: e.button, x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)), c: e.detail || 1 });
});
video.addEventListener('contextmenu', (e) => e.preventDefault());
video.addEventListener('wheel', (e) => {
  if (!canControl()) return;
  e.preventDefault();
  const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 800 : 1;
  sendInput({ k: 'wheel', dx: e.deltaX * k, dy: e.deltaY * k });
}, { passive: false });

const SWAP = { ControlLeft: 'MetaLeft', MetaLeft: 'ControlLeft', ControlRight: 'MetaRight', MetaRight: 'ControlRight' };
const typingTarget = (e) => e.target.closest && e.target.closest('input, textarea, .side, .dd-menu');

function onKey(e, down) {
  if (st.phase !== 'active' || typingTarget(e)) return;
  if (e.code === 'F11' && down) { e.preventDefault(); toggleFull(); return; }
  if (e.code === 'F11') return;
  if (!st.perms.control) return;
  e.preventDefault();
  let code = e.code;
  if (!code) return;
  if (st.swapMods && SWAP[code]) code = SWAP[code];
  if (down) pressed.add(code); else pressed.delete(code);
  sendInput({ k: 'key', code, down });
}
window.addEventListener('keydown', (e) => onKey(e, true), true);
window.addEventListener('keyup', (e) => onKey(e, false), true);
window.addEventListener('blur', releaseAll);

function releaseAll() {
  for (const c of pressed) sendInput({ k: 'key', code: c, down: false });
  pressed.clear();
  sendInput({ k: 'release' });
}

function sendCombo(codes) {
  if (!canControl()) return toast('Controle de mouse e teclado não liberado.', 'error');
  for (const c of codes) sendInput({ k: 'key', code: c, down: true });
  for (const c of [...codes].reverse()) sendInput({ k: 'key', code: c, down: false });
}

// ------------------------------------------------------------------ imagem e gravação
async function screenshot() {
  if (!video.videoWidth) return;
  const c = document.createElement('canvas');
  c.width = video.videoWidth; c.height = video.videoHeight;
  c.getContext('2d').drawImage(video, 0, 0);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const p = await nexo.invoke('media:save', 'screenshot', new Uint8Array(await blob.arrayBuffer()), 'png');
  toastPath('Imagem salva', p);
}

function startRecording() {
  if (!st.perms.record) return toast('Gravação não liberada pelo outro computador.', 'error');
  if (!remoteStream) return;
  const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  recChunks = [];
  recorder = new MediaRecorder(remoteStream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  recorder.ondataavailable = (e) => { if (e.data.size) recChunks.push(e.data); };
  recorder.onstop = async () => {
    const blob = new Blob(recChunks, { type: 'video/webm' });
    recChunks = [];
    const p = await nexo.invoke('media:save', 'recording', new Uint8Array(await blob.arrayBuffer()), 'webm');
    toastPath('Gravação salva', p);
  };
  recorder.start(1000);
  $('#recOv').hidden = false;
  $('#recOv').textContent = 'Gravando';
  sendMeta({ type: 'chat', text: '[NexoDesk] A sessão começou a ser gravada.' });
  renderTools();
}

function stopRecording() {
  if (!recorder) return;
  recorder.stop();
  recorder = null;
  $('#recOv').hidden = true;
  renderTools();
}

function toastPath(label, p) {
  toast(`${label}: ${p}`, 'ok', 5000);
  nexo.invoke('fs:reveal', p);
}

// ------------------------------------------------------------------ painel lateral
function openSide(which) {
  st.side = which;
  $('#side').hidden = !which;
  $('#sideChat').hidden = which !== 'chat';
  $('#sideFiles').hidden = which !== 'files';
  $('#sideTitle').textContent = which === 'chat' ? 'Chat' : which === 'files' ? `Arquivos de ${st.host.name || fmtId(peer)}` : '';
  if (which === 'chat') { st.unread = 0; $('#chatBadge').hidden = true; setTimeout(() => $('#chatIn').focus(), 20); }
  if (which === 'files' && !$('#fsList').childElementCount) listDir(st.fsPath);
  renderTools();
}

function addMsg(text, who) {
  const log = $('#chatLog');
  log.querySelector('.empty-s')?.remove();
  const el = document.createElement('div');
  el.className = `msg ${who}`;
  el.textContent = text;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  if (who === 'them' && st.side !== 'chat') {
    st.unread += 1;
    $('#chatBadge').textContent = st.unread;
    $('#chatBadge').hidden = false;
    toast(`Mensagem: ${text.slice(0, 80)}`, 'info');
  }
}

$('#chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const t = $('#chatIn').value.trim();
  if (!t || !st.perms.chat) return;
  sendMeta({ type: 'chat', text: t });
  addMsg(t, 'me');
  $('#chatIn').value = '';
});

function remote(type, payload) {
  const reqId = ++reqSeq;
  return new Promise((resolve) => {
    pending.set(reqId, resolve);
    sendMeta({ type, reqId, ...payload });
    setTimeout(() => { if (pending.has(reqId)) { pending.delete(reqId); resolve({ ok: false, error: 'Sem resposta do outro computador.' }); } }, 15000);
  });
}

async function listDir(path) {
  $('#fsList').innerHTML = '<div class="empty-s">Carregando...</div>';
  const r = await remote('fs:list', { path });
  if (!r.ok) { $('#fsList').innerHTML = `<div class="empty-s">${esc(r.error)}</div>`; return; }
  const d = r.data;
  st.fsPath = d.path;
  st.fsParent = d.parent;
  st.fsSep = d.sep;
  $('#fsPath').value = d.path;
  $('#fsRoots').innerHTML = d.roots.map((x) => `<button data-root="${esc(x.path)}">${icon(x.name === 'Pasta pessoal' ? 'home' : 'hardDrive', 13)}${esc(x.name)}</button>`).join('');
  const entries = d.entries.filter((x) => !x.hidden);
  $('#fsList').innerHTML = entries.length ? entries.map((x) => `
    <div class="fs-item ${x.dir ? 'dir' : ''}" data-name="${esc(x.name)}" data-dir="${x.dir ? 1 : 0}" title="${esc(x.name)}">
      ${icon(x.dir ? 'folder' : 'file', 16)}<span class="nm">${esc(x.name)}</span><span class="sz">${x.dir ? '' : fmtBytes(x.size)}</span>
      ${x.dir ? '<span></span>' : `<button data-get="1" title="Baixar">${icon('download', 15)}</button>`}
    </div>`).join('') : '<div class="empty-s">Pasta vazia.</div>';
}

const joinPath = (base, name) => (base.endsWith(st.fsSep) ? base + name : base + st.fsSep + name);

$('#fsList').addEventListener('dblclick', (e) => {
  const it = e.target.closest('.fs-item');
  if (!it) return;
  const p = joinPath(st.fsPath, it.dataset.name);
  if (it.dataset.dir === '1') listDir(p);
  else sendMeta({ type: 'fs:get', path: p });
});
$('#fsList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-get]');
  if (!b) return;
  const it = b.closest('.fs-item');
  sendMeta({ type: 'fs:get', path: joinPath(st.fsPath, it.dataset.name) });
});
$('#fsUp').onclick = () => { if (st.fsParent) listDir(st.fsParent); };
$('#fsRefresh').onclick = () => listDir(st.fsPath);
$('#fsHome').onclick = () => { $('#fsRoots').hidden = !$('#fsRoots').hidden; };
$('#fsRoots').onclick = (e) => { const b = e.target.closest('[data-root]'); if (b) { listDir(b.dataset.root); $('#fsRoots').hidden = true; } };
$('#fsPath').addEventListener('keydown', (e) => { if (e.key === 'Enter') listDir($('#fsPath').value.trim()); });
$('#fsOpenLocal').onclick = () => nexo.invoke('fs:downloads');
$('#fsUpload').onclick = async () => {
  if (!files || !st.perms.files) return;
  const picked = await nexo.invoke('fs:pick');
  for (const f of picked) if (!f.dir) files.send(pathSource(f.path, f.name, f.size));
};

// Arrastar e soltar arquivos na tela remota = enviar
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  if (st.phase !== 'active' || !st.perms.files || !e.dataTransfer?.types.includes('Files')) return;
  dragDepth += 1;
  $('#dropOv').hidden = false;
  $('#dropOv').textContent = `Solte para enviar para ${st.host.name || fmtId(peer)}`;
});
window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('#dropOv').hidden = true; });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  $('#dropOv').hidden = true;
  if (st.phase !== 'active' || !st.perms.files || !files) return;
  for (const f of e.dataTransfer.files) if (f.size || f.type) files.send(blobSource(f));
  if (st.side !== 'files') openSide('files');
});

const xferEls = new Map();
function renderXfer(x) {
  let el = xferEls.get(x.fid);
  if (!el) {
    el = document.createElement('div');
    el.className = 'xfer';
    $('#xfers').prepend(el);
    xferEls.set(x.fid, el);
  }
  if (x.name) el.dataset.name = x.name;
  if (x.size) el.dataset.size = x.size;
  const size = Number(el.dataset.size) || x.size || 0;
  const pct = x.state === 'done' ? 100 : size ? Math.round((x.done / size) * 100) : 0;
  el.classList.toggle('err', x.state === 'error');
  const right = x.state === 'error' ? 'Falhou'
    : x.state === 'done' ? (x.path ? '<button data-reveal="1">Mostrar</button>' : 'Concluído')
      : x.state === 'queued' ? 'Na fila' : `${pct}%`;
  el.innerHTML = `${icon(x.dir === 'in' ? 'download' : 'upload', 14)}<span class="nm" title="${esc(el.dataset.name)}">${esc(el.dataset.name)} <span style="color:#6f7a77">${fmtBytes(size)}</span></span><span>${right}</span><span class="bar2"><i style="width:${x.state === 'error' ? 100 : pct}%"></i></span>`;
  if (x.path) el.querySelector('[data-reveal]').onclick = () => nexo.invoke('fs:reveal', x.path);
  if (x.state === 'error') el.title = x.error || '';
  if (st.side !== 'files' && x.dir === 'out' && x.state === 'queued') openSide('files');
}

// ------------------------------------------------------------------ estatísticas
async function updateStats() {
  if (!pc) return;
  const r = await pc.getStats();
  let inb = null; let pair = null; let audio = null;
  r.forEach((s) => {
    if (s.type === 'inbound-rtp' && s.kind === 'video') inb = s;
    if (s.type === 'inbound-rtp' && s.kind === 'audio') audio = s;
    if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s;
  });
  if (!inb) return;
  const codec = inb.codecId ? r.get(inb.codecId)?.mimeType?.split('/')[1] : '';
  const local = pair ? r.get(pair.localCandidateId) : null;
  const remoteC = pair ? r.get(pair.remoteCandidateId) : null;
  let kbps = 0; let fps = inb.framesPerSecond || 0;
  if (lastTs) {
    kbps = ((inb.bytesReceived - lastBytes) * 8) / (inb.timestamp - lastTs);
    if (!fps) fps = Math.round(((inb.framesDecoded - lastFrames) * 1000) / (inb.timestamp - lastTs));
  }
  lastBytes = inb.bytesReceived; lastTs = inb.timestamp; lastFrames = inb.framesDecoded;
  const ms = pedirFolga(inb.freezeCount || 0);
  if (ms !== folgaAtual) { folgaAtual = ms; pc?.getReceivers().forEach((x) => lowLatency(x, ms)); }
  const relay = local?.candidateType === 'relay' || remoteC?.candidateType === 'relay';
  if (relay && !relayWarned && pair) {
    relayWarned = true;
    toast('A rede bloqueou a conexão direta e a sessão está passando pelo servidor intermediário. O mouse pode ficar mais lento.', 'error', 9000);
  }
  const rows = [
    ['Resolução', inb.frameWidth ? `${inb.frameWidth}x${inb.frameHeight}` : '-'],
    ['Quadros/s', fps || '-'],
    ['Taxa', kbps ? `${(kbps / 1000).toFixed(1).replace('.', ',')} Mbit/s` : '-'],
    ['Latência', pair?.currentRoundTripTime ? `${Math.round(pair.currentRoundTripTime * 1000)} ms` : '-'],
    ['Perdidos', inb.packetsLost ?? 0],
    ['Codec', `${codec || '-'}${inb.decoderImplementation ? ` (${inb.decoderImplementation})` : ''}`],
    ['Rota', pair ? (relay ? 'via TURN' : 'direta P2P') : '-'],
    ['Áudio', audio ? 'recebendo' : 'sem áudio'],
    ['Qualidade', QUALITY[st.quality].label],
    ['Imagem agora', NOMES[st.rede || 0]],
    ['Congelou', `${inb.freezeCount || 0} vez(es)`],
  ];
  $('#statsOv').innerHTML = rows.map(([k, v]) => `<span>${k}</span><span>${esc(v)}</span>`).join('');
}

// ------------------------------------------------------------------ encerrar
function cleanup() {
  clearInterval(statsInt); vigia?.parar(); $('#voltaOv').hidden = true;
  if (recorder) stopRecording();
  releaseAll();
  try { pc?.close(); } catch { /* ignore */ }
  pc = null; chInput = null; chPointer = null; chMeta = null;
  video.srcObject = null;
}

function disconnect() {
  if (st.phase === 'requesting' || st.phase === 'server') sig.send({ t: 'cancel' });
  else { sendMeta({ type: 'bye' }); sig.send({ t: 'bye', reason: 'viewer' }); }
  cleanup();
  nexo.send('win:close');
}

window.addEventListener('beforeunload', () => { if (recorder) stopRecording(); });

boot();
