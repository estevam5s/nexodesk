'use strict';
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const {
  app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, clipboard, screen,
  desktopCapturer, shell, safeStorage, session: electronSession, Notification, powerSaveBlocker, powerMonitor,
} = require('electron');

// Perfil separado (útil para rodar duas instâncias no mesmo computador em testes):
//   npm start -- --profile=b
const profileArg = process.argv.find((a) => a.startsWith('--profile='));
const PROFILE = (profileArg ? profileArg.split('=')[1] : process.env.NEXODESK_PROFILE || '').replace(/[^\w-]/g, '');
app.setName('NexoDesk');
if (PROFILE) app.setPath('userData', path.join(app.getPath('appData'), `NexoDesk-${PROFILE}`));

const { Store, PERMISSION_KEYS } = require('./store');
const { Signaling } = require('./signaling');
const { Discovery } = require('./discovery');
const auth = require('./auth');
const osPerms = require('./os-permissions');
const files = require('./files');
const input = require('./input');

const VERSION = require('../../package.json').version;
const OS = process.platform === 'darwin' ? 'mac' : process.platform === 'win32' ? 'windows' : 'linux';
const RENDERER = path.join(__dirname, '..', 'renderer');
const PRELOAD = path.join(__dirname, '..', 'preload', 'preload.js');
const ICON = path.join(__dirname, '..', '..', 'build', 'icon.png');

// A transmissão não pode ficar mais lenta porque a janela está atrás de outra.
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
// Na mesma rede, os dois computadores se acham pelo endereço local mesmo onde o mDNS é bloqueado (redes de empresa).
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
if (process.platform === 'win32') app.setAppUserModelId('br.com.estevamsouza.nexodesk');
if (!PROFILE) app.setAsDefaultProtocolClient('nexodesk');

let store; let signaling; let discovery; let tray = null;
let homeWin = null;
let quitting = false;
const lockout = new auth.Lockout();

/**
 * Sessões em andamento.
 * sid -> { role: 'viewer'|'host', peer, win, perms, nonce, state, name, os }
 */
const sessions = new Map();

// ---------------------------------------------------------------- utilidades
const newSid = () => crypto.randomBytes(16).toString('hex');
const isId = (s) => /^\d{9}$/.test(String(s));
const fmtId = (id) => String(id).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');

function broadcast(channel, payload) {
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(channel, payload);
}

function sendTo(win, channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function identity() {
  return { id: store.get('id'), key: store.get('key'), name: store.get('name'), os: OS, version: VERSION };
}

function webPrefs(extra = {}) {
  return {
    preload: PRELOAD,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    spellcheck: false,
    ...extra,
  };
}

function chrome(winOpts) {
  // Barra de título própria (abas no topo), com os botões nativos do sistema.
  if (process.platform === 'darwin') return { ...winOpts, titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 12 } };
  return { ...winOpts, titleBarStyle: 'hidden', titleBarOverlay: winOpts.overlay || { color: '#f3f4f2', symbolColor: '#1d2321', height: 40 } };
}

// ---------------------------------------------------------------- janelas
function createHome() {
  homeWin = new BrowserWindow(chrome({
    width: 1180, height: 760, minWidth: 860, minHeight: 560,
    title: 'NexoDesk', show: false, backgroundColor: '#f7f7f5', icon: ICON,
    webPreferences: webPrefs(),
  }));
  homeWin.loadFile(path.join(RENDERER, 'home', 'index.html'));
  homeWin.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) homeWin.show(); });
  homeWin.on('close', (e) => {
    if (!quitting && store.get('closeToTray') && tray) { e.preventDefault(); homeWin.hide(); }
  });
  homeWin.on('closed', () => { homeWin = null; });
}

function showHome() {
  if (!homeWin) createHome();
  if (homeWin.isMinimized()) homeWin.restore();
  homeWin.show();
  homeWin.focus();
}

/** Abre uma sessão para acessar outro computador. */
function openViewer(peer, opts = {}) {
  const sid = newSid();
  const win = new BrowserWindow(chrome({
    width: 1280, height: 820, minWidth: 720, minHeight: 480,
    title: `NexoDesk - ${fmtId(peer)}`, backgroundColor: '#16191a', icon: ICON,
    overlay: { color: '#1f2426', symbolColor: '#e8ecea', height: 40 },
    webPreferences: webPrefs({ backgroundThrottling: false }),
  }));
  sessions.set(sid, { role: 'viewer', peer, win, perms: {}, state: 'connecting' });
  win.loadFile(path.join(RENDERER, 'session', 'session.html'), {
    query: { sid, peer, files: opts.files ? '1' : '0', os: OS },
  });
  win.on('closed', () => {
    const s = sessions.get(sid);
    if (s) { signaling.send({ t: 'bye', sid, reason: 'closed' }); sessions.delete(sid); }
    updateTray();
  });
  return sid;
}

/** Abre o painel do computador acessado (pedido de acesso e controle da sessão). */
function openPanel(sid, info) {
  const wa = screen.getPrimaryDisplay().workArea;
  const W = 400; const H = 640;
  const offset = [...sessions.values()].filter((s) => s.role === 'host').length * 24;
  const win = new BrowserWindow({
    width: W, height: H, x: wa.x + wa.width - W - 16 - offset, y: wa.y + wa.height - H - 16 - offset,
    resizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true,
    title: 'NexoDesk - Pedido de acesso', backgroundColor: '#ffffff', icon: ICON, show: false,
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 12, y: 12 } } : { titleBarStyle: 'hidden', titleBarOverlay: { color: '#ffffff', symbolColor: '#1d2321', height: 36 } }),
    webPreferences: webPrefs({ backgroundThrottling: false }),
  });
  const s = { role: 'host', peer: info.from, win, perms: { ...store.get('defaultPerms') }, state: 'request', name: info.name, os: info.os, nonce: null };
  sessions.set(sid, s);
  win.loadFile(path.join(RENDERER, 'incoming', 'incoming.html'), {
    query: { sid, peer: info.from, name: info.name || '', os: info.os || '', myOs: OS },
  });
  win.once('ready-to-show', () => { win.show(); win.focus(); });
  win.on('closed', () => {
    const cur = sessions.get(sid);
    if (cur) {
      signaling.send({ t: cur.state === 'request' ? 'reject' : 'bye', sid, reason: 'closed' });
      sessions.delete(sid);
      input.handle({ k: 'release' });
    }
    updateTray();
  });
  // Pedido sem resposta expira em 60 s.
  setTimeout(() => {
    const cur = sessions.get(sid);
    if (cur && cur.state === 'request' && !cur.win.isDestroyed()) sendTo(cur.win, 'panel:timeout', {});
  }, 60000);
  if (Notification.isSupported() && (!homeWin || !homeWin.isFocused())) {
    new Notification({ title: 'Pedido de acesso', body: `${info.name || 'Computador'} (${fmtId(info.from)}) quer acessar este computador.` }).show();
  }
}

// ---------------------------------------------------------------- sinalização
function sendChallenge(sid, error) {
  const s = sessions.get(sid);
  const u = store.get('unattended');
  if (!s || !u.enabled || !u.hash) return;
  s.nonce = auth.newNonce();
  signaling.send({ t: 'challenge', sid, salt: u.salt, nonce: s.nonce, error: error || null, wait: lockout.locked() ? lockout.remainingSec() : 0 });
}

function onSignal(msg) {
  const sid = msg.sid;

  if (msg.t === 'presence') return sendTo(homeWin, 'presence', msg.result);

  if (msg.t === 'connect') {
    if (!isId(msg.from) || !sid) return;
    const wl = store.get('whitelist') || [];
    if (wl.length && !wl.includes(msg.from)) {
      return signaling.send({ t: 'reject', sid, reason: 'not_allowed' });
    }
    const active = [...sessions.values()].filter((x) => x.role === 'host').length;
    if (active >= 4) return signaling.send({ t: 'reject', sid, reason: 'busy' });
    openPanel(sid, msg);
    sendChallenge(sid);
    updateTray();
    return;
  }

  const s = sessions.get(sid);
  if (!s) return;

  if (msg.t === 'auth' && s.role === 'host') {
    const u = store.get('unattended');
    if (!u.enabled || !u.hash || !s.nonce) return;
    if (lockout.locked()) return sendChallenge(sid, 'locked');
    if (auth.verifyProof(u.hash, s.nonce, msg.proof)) {
      lockout.ok();
      s.nonce = null;
      sendTo(s.win, 'panel:autoAccept', { perms: { ...store.get('defaultPerms'), ...u.perms } });
    } else {
      lockout.fail();
      sendChallenge(sid, lockout.locked() ? 'locked' : 'bad_password');
    }
    return;
  }

  if (msg.t === 'bye' || msg.t === 'cancel' || msg.t === 'reject') {
    if (s.role === 'host') input.handle({ k: 'release' });
  }
  sendTo(s.win, 'sig', msg);
}

// ---------------------------------------------------------------- bandeja
function trayImage() {
  const img = nativeImage.createFromPath(path.join(__dirname, '..', '..', 'build', process.platform === 'darwin' ? 'trayTemplate.png' : 'tray.png'));
  if (process.platform === 'darwin') img.setTemplateImage(true);
  return img;
}

/** Com sessão ativa, a tela não apaga: um monitor apagado para a captura e parece travamento. */
let acordado = null;
function manterAcordado() {
  const ativa = [...sessions.values()].some((s) => s.state === 'active');
  if (ativa && acordado === null) acordado = powerSaveBlocker.start('prevent-display-sleep');
  else if (!ativa && acordado !== null) { powerSaveBlocker.stop(acordado); acordado = null; }
}

function updateTray() {
  manterAcordado();
  if (!tray) return;
  const hosted = [...sessions.values()].filter((s) => s.role === 'host' && s.state === 'active');
  const status = signaling ? signaling.status : 'offline';
  tray.setToolTip(`NexoDesk ${fmtId(store.get('id'))}${hosted.length ? ` - ${hosted.length} sessão(ões) ativa(s)` : ''}`);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: `Este dispositivo: ${fmtId(store.get('id'))}`, enabled: false },
    { label: status === 'online' ? 'Conectado ao servidor' : status === 'connecting' ? 'Conectando ao servidor...' : 'Sem conexão com o servidor', enabled: false },
    { type: 'separator' },
    { label: 'Abrir NexoDesk', click: showHome },
    { label: 'Copiar ID', click: () => clipboard.writeText(store.get('id')) },
    ...(hosted.length ? [{ type: 'separator' }, ...hosted.map((h) => ({ label: `Encerrar acesso de ${fmtId(h.peer)}`, click: () => h.win.close() }))] : []),
    { type: 'separator' },
    { label: 'Sair', click: () => { quitting = true; app.quit(); } },
  ]));
}

// ---------------------------------------------------------------- área de transferência
let lastClip = '';
function watchClipboard() {
  lastClip = clipboard.readText();
  setInterval(() => {
    const anySync = [...sessions.values()].some((s) => s.state === 'active');
    if (!anySync) return;
    const t = clipboard.readText();
    if (t !== lastClip) {
      lastClip = t;
      for (const s of sessions.values()) if (s.state === 'active') sendTo(s.win, 'clip:changed', t);
    }
  }, 700);
}

// ---------------------------------------------------------------- IPC
function sessionOf(event, sid) {
  const s = sessions.get(sid);
  if (!s || s.win.isDestroyed() || s.win.webContents.id !== event.sender.id) return null;
  return s;
}

function registerIpc() {
  ipcMain.handle('app:info', () => ({
    me: store.publicView(),
    status: signaling.status,
    statusError: signaling.lastError,
    version: VERSION,
    os: OS,
    profile: PROFILE || null,
    input: input.available(),
    discovered: discovery.list(),
  }));

  ipcMain.handle('app:connect', (_e, id, opts) => {
    const clean = String(id || '').replace(/\D/g, '');
    if (!isId(clean)) return { ok: false, error: 'ID inválido. O ID tem 9 dígitos.' };
    if (clean === store.get('id')) return { ok: false, error: 'Este é o ID deste computador.' };
    openViewer(clean, opts || {});
    return { ok: true };
  });

  ipcMain.on('sig:send', (e, msg) => {
    if (!msg || typeof msg.t !== 'string') return;
    const s = sessionOf(e, msg.sid);
    if (!s) return;
    if (msg.t === 'connect') msg.to = s.peer;
    if (msg.t === 'accept' && s.role === 'host') { s.state = 'active'; s.perms = sanitizePerms(msg.perms); updateTray(); }
    if (msg.t === 'reject' || msg.t === 'bye') s.state = 'ended';
    signaling.send(msg);
  });

  ipcMain.handle('sig:ice', () => signaling.freshIce());
  ipcMain.handle('sig:status', () => signaling.status);

  // Quem conecta: calcula a prova da senha (a senha não sai do computador).
  ipcMain.handle('auth:proof', (e, { sid, password, salt, nonce, remember }) => {
    const s = sessionOf(e, sid);
    if (!s) return null;
    const key = auth.derive(password, salt);
    if (remember) {
      const saved = { ...(store.get('savedKeys') || {}) };
      const enc = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(key).toString('base64') : null;
      if (enc) { saved[s.peer] = { salt, enc }; store.set('savedKeys', saved); }
    }
    return auth.proofFromKey(key, nonce);
  });

  ipcMain.handle('auth:saved', (e, { sid, salt, nonce }) => {
    const s = sessionOf(e, sid);
    if (!s) return null;
    const saved = (store.get('savedKeys') || {})[s.peer];
    if (!saved || saved.salt !== salt || !safeStorage.isEncryptionAvailable()) return null;
    try {
      const key = safeStorage.decryptString(Buffer.from(saved.enc, 'base64'));
      return auth.proofFromKey(key, nonce);
    } catch { return null; }
  });

  ipcMain.handle('auth:forget', (_e, id) => {
    const saved = { ...(store.get('savedKeys') || {}) };
    delete saved[id];
    store.set('savedKeys', saved);
    return true;
  });

  // Configurações
  ipcMain.handle('settings:set', (_e, patch) => {
    const p = patch || {};
    if (typeof p.name === 'string') store.set('name', p.name.trim().slice(0, 48) || os.hostname());
    if (typeof p.server === 'string' && /^wss?:\/\/.+/.test(p.server.trim())) {
      store.set('server', p.server.trim());
      signaling.connect(store.get('server'));
    }
    if (p.defaultPerms) store.set('defaultPerms', sanitizePerms(p.defaultPerms));
    if (p.unattended) {
      const u = { ...store.get('unattended') };
      if (typeof p.unattended.enabled === 'boolean') u.enabled = p.unattended.enabled && !!u.hash;
      if (p.unattended.perms) u.perms = sanitizePerms(p.unattended.perms);
      store.set('unattended', u);
    }
    if (Array.isArray(p.whitelist)) store.set('whitelist', p.whitelist.map((x) => String(x).replace(/\D/g, '')).filter(isId).slice(0, 100));
    if (typeof p.discovery === 'boolean') {
      store.set('discovery', p.discovery);
      if (p.discovery) discovery.start(); else discovery.stop();
    }
    if (typeof p.closeToTray === 'boolean') store.set('closeToTray', p.closeToTray);
    if (typeof p.launchAtLogin === 'boolean') {
      store.set('launchAtLogin', p.launchAtLogin);
      app.setLoginItemSettings({ openAtLogin: p.launchAtLogin, args: ['--hidden'] });
    }
    if (p.view === 'grid' || p.view === 'compact' || p.view === 'list') store.set('view', p.view);
    if (['quality', 'balanced', 'speed'].includes(p.quality)) store.set('quality', p.quality);
    if (Array.isArray(p.dismissedCards)) store.set('dismissedCards', p.dismissedCards.map(String).slice(0, 20));
    if (p.name !== undefined) { signaling.connect(store.get('server')); }
    updateTray();
    const view = store.publicView();
    broadcast('settings', view);
    return view;
  });

  ipcMain.handle('settings:password', (_e, password) => {
    const u = { ...store.get('unattended') };
    if (password === null || password === '') {
      u.enabled = false; u.salt = null; u.hash = null;
    } else {
      const pw = String(password);
      if (pw.length < 8) return { ok: false, error: 'Use pelo menos 8 caracteres.' };
      const { salt, hash } = auth.makePassword(pw);
      u.salt = salt; u.hash = hash; u.enabled = true;
    }
    store.set('unattended', u);
    broadcast('settings', store.publicView());
    return { ok: true };
  });

  ipcMain.handle('settings:newId', () => {
    store.regenerateId();
    signaling.connect(store.get('server'));
    broadcast('settings', store.publicView());
    updateTray();
    return store.get('id');
  });

  // Favoritos e recentes
  ipcMain.handle('fav:set', (_e, { id, alias, remove }) => {
    if (!isId(id)) return store.publicView();
    let favs = (store.get('favorites') || []).filter((f) => f.id !== id);
    if (!remove) favs = [{ id, alias: String(alias || '').slice(0, 48) }, ...favs];
    store.set('favorites', favs.slice(0, 200));
    const view = store.publicView();
    broadcast('settings', view);
    return view;
  });

  ipcMain.handle('recent:remove', (_e, id) => {
    store.set('recents', id ? (store.get('recents') || []).filter((r) => r.id !== id) : []);
    const view = store.publicView();
    broadcast('settings', view);
    return view;
  });

  ipcMain.handle('session:recent', (e, { sid, name, os: peerOs }) => {
    const s = sessionOf(e, sid);
    if (!s) return;
    const rec = (store.get('recents') || []).filter((r) => r.id !== s.peer);
    rec.unshift({ id: s.peer, name: String(name || '').slice(0, 64), os: peerOs, at: Date.now() });
    store.set('recents', rec.slice(0, 60));
    s.state = 'active';
    updateTray();
    broadcast('settings', store.publicView());
  });

  ipcMain.handle('presence:query', (_e, ids) => {
    signaling.send({ t: 'presence', ids: (ids || []).filter(isId).slice(0, 200) });
    return true;
  });

  ipcMain.handle('perm:status', () => osPerms.status());
  ipcMain.handle('perm:open', (_e, key) => osPerms.open(key));

  // Captura de tela (computador acessado)
  ipcMain.handle('capture:sources', async () => {
    const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
    const displays = screen.getAllDisplays();
    const primary = screen.getPrimaryDisplay();
    return sources.map((src, i) => {
      const d = displays.find((x) => String(x.id) === String(src.display_id)) || displays[i] || primary;
      return {
        sourceId: src.id,
        displayId: String(d.id),
        name: d.label || src.name || `Monitor ${i + 1}`,
        width: Math.round(d.size.width * d.scaleFactor),
        height: Math.round(d.size.height * d.scaleFactor),
        scale: d.scaleFactor,
        primary: d.id === primary.id,
      };
    });
  });

  // Mouse e teclado vindos de quem controla (só com permissão de controle).
  ipcMain.on('input', (e, sid, evt) => {
    const s = sessionOf(e, sid);
    if (!s || s.role !== 'host' || s.state !== 'active' || !s.perms.control) return;
    input.handle(evt);
  });

  ipcMain.on('panel:perms', (e, sid, perms) => {
    const s = sessionOf(e, sid);
    if (!s || s.role !== 'host') return;
    s.perms = sanitizePerms(perms);
    if (!s.perms.control) input.handle({ k: 'release' });
  });

  ipcMain.on('session:state', (e, sid, state) => {
    const s = sessionOf(e, sid);
    if (s) { s.state = state; updateTray(); }
  });

  // Área de transferência
  ipcMain.handle('clip:read', () => clipboard.readText());
  ipcMain.handle('clip:write', (_e, text) => {
    const t = String(text || '').slice(0, 2 * 1024 * 1024);
    lastClip = t;
    clipboard.writeText(t);
    return true;
  });

  // Arquivos
  ipcMain.handle('fs:list', (_e, dir) => files.list(dir));
  ipcMain.handle('fs:stat', (_e, p) => files.stat(p));
  ipcMain.handle('fs:read', (_e, p, offset, len) => files.read(p, offset, len));
  ipcMain.handle('fs:open', (_e, name) => files.openWrite(name));
  ipcMain.handle('fs:write', (_e, h, data) => files.write(h, data));
  ipcMain.handle('fs:close', (_e, h) => files.closeWrite(h));
  ipcMain.handle('fs:abort', (_e, h) => files.abortWrite(h));
  ipcMain.handle('fs:reveal', (_e, p) => { shell.showItemInFolder(String(p)); return true; });
  ipcMain.handle('fs:downloads', () => { shell.openPath(files.appDir('download')); return true; });
  ipcMain.handle('fs:pick', async (e) => {
    const { dialog } = require('electron');
    const win = BrowserWindow.fromWebContents(e.sender);
    const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'] });
    if (r.canceled) return [];
    return Promise.all(r.filePaths.map(async (p) => ({ path: p, ...(await files.stat(p)) })));
  });
  ipcMain.handle('media:save', (_e, kind, data, ext) => files.saveMedia(kind === 'recording' ? 'recording' : 'screenshot', data, ext === 'webm' ? 'webm' : 'png'));

  // Janelas
  ipcMain.on('win:close', (e) => BrowserWindow.fromWebContents(e.sender)?.close());
  ipcMain.on('win:minimize', (e) => BrowserWindow.fromWebContents(e.sender)?.minimize());
  ipcMain.handle('win:fullscreen', (e) => {
    const w = BrowserWindow.fromWebContents(e.sender);
    if (!w) return false;
    w.setFullScreen(!w.isFullScreen());
    return w.isFullScreen();
  });
  ipcMain.on('win:title', (e, title) => BrowserWindow.fromWebContents(e.sender)?.setTitle(String(title).slice(0, 120)));
  ipcMain.on('win:home', () => showHome());
  ipcMain.handle('app:copy', (_e, text) => { clipboard.writeText(String(text)); return true; });
  ipcMain.on('app:quit', () => { quitting = true; app.quit(); });
  ipcMain.handle('app:open-external', (_e, url) => {
    if (/^https:\/\//.test(String(url))) shell.openExternal(String(url));
  });
}

function sanitizePerms(p) {
  const out = {};
  for (const k of PERMISSION_KEYS) out[k] = !!(p && p[k]);
  return out;
}

// ---------------------------------------------------------------- deep link
function handleDeepLink(url) {
  const m = /^nexodesk:\/\/(?:connect\/)?(\d{9})/.exec(String(url || '').replace(/\s/g, ''));
  if (m && m[1] !== store.get('id')) openViewer(m[1]);
}

app.on('open-url', (e, url) => { e.preventDefault(); if (store) handleDeepLink(url); });
app.on('second-instance', (_e, argv) => {
  const link = argv.find((a) => a.startsWith('nexodesk://'));
  if (link) handleDeepLink(link); else showHome();
});

// ---------------------------------------------------------------- inicialização
app.whenReady().then(() => {
  store = new Store();

  electronSession.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => {
    cb(['media', 'clipboard-read', 'clipboard-sanitized-write', 'notifications', 'fullscreen', 'display-capture'].includes(permission));
  });

  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'NexoDesk', submenu: [{ role: 'about', label: 'Sobre o NexoDesk' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar outros' }, { type: 'separator' }, { label: 'Sair do NexoDesk', accelerator: 'Cmd+Q', click: () => { quitting = true; app.quit(); } }] },
      { label: 'Editar', submenu: [{ role: 'undo', label: 'Desfazer' }, { role: 'redo', label: 'Refazer' }, { type: 'separator' }, { role: 'cut', label: 'Recortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Colar' }, { role: 'selectAll', label: 'Selecionar tudo' }] },
      { label: 'Janela', submenu: [{ role: 'minimize', label: 'Minimizar' }, { role: 'zoom', label: 'Zoom' }, { label: 'Abrir NexoDesk', click: showHome }, ...(process.argv.includes('--dev') ? [{ role: 'toggleDevTools' }] : [])] },
    ]));
  } else {
    Menu.setApplicationMenu(null);
  }

  signaling = new Signaling({
    getIdentity: identity,
    onIdTaken: () => { store.regenerateId(); broadcast('settings', store.publicView()); },
  });
  signaling.on('status', (s) => { broadcast('status', { status: s, error: signaling.lastError }); updateTray(); });
  signaling.on('message', onSignal);
  // O servidor de IDs voltou: recoloca nele as sessões em andamento, para que possam se religar se a rede cair.
  signaling.on('registered', () => {
    for (const [sid, s] of sessions) if (s.state === 'active') signaling.send({ t: 'resume', sid, role: s.role, peer: s.peer });
  });
  powerMonitor.on('resume', () => signaling.wake());
  signaling.connect(store.get('server'));

  discovery = new Discovery(identity);
  discovery.on('change', (list) => sendTo(homeWin, 'discovery', list));
  if (store.get('discovery')) discovery.start();

  registerIpc();
  watchClipboard();

  try {
    tray = new Tray(trayImage());
    tray.on('click', () => { if (process.platform !== 'darwin') showHome(); });
    updateTray();
  } catch { tray = null; }

  createHome();

  const link = process.argv.find((a) => a.startsWith('nexodesk://'));
  if (link) handleDeepLink(link);

  app.on('activate', showHome);
});

app.on('before-quit', () => {
  quitting = true;
  for (const [sid, s] of sessions) { signaling?.send({ t: 'bye', sid, reason: 'quit' }); if (s.role === 'host') input.handle({ k: 'release' }); }
  sessions.clear();
});

app.on('window-all-closed', () => {
  if (!tray || quitting) app.quit();
});
