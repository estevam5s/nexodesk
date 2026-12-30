'use strict';
/*
 * NexoDesk - servidor de IDs e sinalização.
 *
 * Função: cada computador se registra com um ID de 9 dígitos e uma chave secreta.
 * Quando alguém quer conectar, o servidor só repassa mensagens de controle
 * (pedido, aceite, desafio de senha, SDP/ICE do WebRTC). A tela, o áudio, o
 * mouse/teclado e os arquivos trafegam direto entre os computadores, cifrados
 * pelo WebRTC (DTLS-SRTP). O servidor nunca vê esse conteúdo.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT || 8787);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const ID_FILE = path.join(DATA_DIR, 'ids.json');
const { version: VERSION } = require('./package.json');

// ICE: STUN público por padrão. Para redes difíceis (4G, CGNAT, firewall
// corporativo) configure um TURN (coturn) com TURN_URLS + TURN_SECRET.
const STUN_URLS = (process.env.STUN_URLS || 'stun:stun.l.google.com:19302,stun:stun.cloudflare.com:3478')
  .split(',').map((s) => s.trim()).filter(Boolean);
const TURN_URLS = (process.env.TURN_URLS || '').split(',').map((s) => s.trim()).filter(Boolean);
const TURN_SECRET = process.env.TURN_SECRET || '';
const TURN_TTL = Number(process.env.TURN_TTL || 12 * 3600);

fs.mkdirSync(DATA_DIR, { recursive: true });

/** id -> sha256(chave). Garante que só o dono da chave usa aquele ID. */
let idOwners = {};
try { idOwners = JSON.parse(fs.readFileSync(ID_FILE, 'utf8')); } catch { idOwners = {}; }
let saveTimer = null;
function persistIds() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFile(ID_FILE + '.tmp', JSON.stringify(idOwners), (err) => {
      if (!err) fs.rename(ID_FILE + '.tmp', ID_FILE, () => {});
    });
  }, 500);
}

/** id -> { ws, name, os, version } */
const online = new Map();
/** sid -> { viewer, host, created, accepted } */
const sessions = new Map();
/** Quem cai do servidor no meio de uma sessão aceita tem este tempo para voltar antes de o outro ser avisado. */
const VOLTA_MS = Number(process.env.VOLTA_MS || 90000);
/** sid -> { viewer, host, at }: cada lado diz com quem estava; a sessão só volta quando os dois concordam. */
const retomadas = new Map();

const RELAY_TYPES = new Set(['accept', 'reject', 'challenge', 'auth', 'signal', 'bye', 'cancel']);
const SID_RE = /^[a-f0-9]{16,64}$/;
const ID_RE = /^\d{9}$/;

function sha256(s) { return crypto.createHash('sha256').update(String(s)).digest('hex'); }
function safeEqual(a, b) {
  const ba = Buffer.from(a); const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function iceServersFor(id) {
  const list = [];
  if (STUN_URLS.length) list.push({ urls: STUN_URLS });
  if (TURN_URLS.length && TURN_SECRET) {
    // Credencial temporária no padrão "use-auth-secret" do coturn.
    const username = `${Math.floor(Date.now() / 1000) + TURN_TTL}:${id}`;
    const credential = crypto.createHmac('sha1', TURN_SECRET).update(username).digest('base64');
    list.push({ urls: TURN_URLS, username, credential });
  }
  return list;
}

function send(ws, msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function log(...args) { console.log(new Date().toISOString(), ...args); }

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, version: VERSION, online: online.size, sessions: sessions.size }));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('NexoDesk signaling server ' + VERSION + '\n');
});

const wss = new WebSocketServer({ server, maxPayload: 512 * 1024 });

wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws.id = null;
  ws.ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  // Limite de mensagens: balde de 60 tokens, recarrega 40/s.
  ws.tokens = 60; ws.last = Date.now();
  // Limite de pedidos de conexão: 12 por minuto por socket.
  ws.connects = [];

  ws.on('pong', () => { ws.isAlive = true; });

  // Sem este ouvinte, um erro de protocolo (mensagem acima de maxPayload, quadro inválido) vira
  // exceção não tratada e derruba o servidor inteiro. O ws já fecha a conexão com defeito.
  ws.on('error', (e) => log('conexão com erro', ws.id || '-', e.code || e.message));

  ws.on('message', (raw) => {
    const now = Date.now();
    ws.tokens = Math.min(60, ws.tokens + ((now - ws.last) / 1000) * 40);
    ws.last = now;
    if (ws.tokens < 1) return send(ws, { t: 'error', code: 'rate_limited' });
    ws.tokens -= 1;

    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg.t !== 'string') return;

    try { handle(ws, msg); } catch (e) { log('erro', e.message); }
  });

  ws.on('close', () => {
    if (ws.id && online.get(ws.id)?.ws === ws) {
      online.delete(ws.id);
      for (const [sid, s] of sessions) {
        if (s.viewer === ws.id || s.host === ws.id) {
          const quem = ws.id;
          const other = s.viewer === quem ? s.host : s.viewer;
          const avisar = () => {
            if (sessions.get(sid) !== s || online.has(quem)) return;
            send(online.get(other)?.ws, { t: 'bye', from: quem, sid, reason: 'peer_offline' });
            sessions.delete(sid);
          };
          if (s.accepted) setTimeout(avisar, VOLTA_MS).unref(); else avisar();
        }
      }
    }
  });
});

function handle(ws, msg) {
  if (msg.t === 'register') {
    const { id, key } = msg;
    if (!ID_RE.test(String(id)) || typeof key !== 'string' || key.length < 32 || key.length > 256) {
      return send(ws, { t: 'error', code: 'bad_register' });
    }
    const h = sha256(key);
    if (idOwners[id] && !safeEqual(idOwners[id], h)) {
      return send(ws, { t: 'error', code: 'id_taken' });
    }
    if (!idOwners[id]) { idOwners[id] = h; persistIds(); }
    const prev = online.get(id);
    if (prev && prev.ws !== ws) { send(prev.ws, { t: 'error', code: 'replaced' }); prev.ws.close(); }
    ws.id = id;
    online.set(id, {
      ws,
      name: String(msg.name || '').slice(0, 64),
      os: String(msg.os || '').slice(0, 16),
      version: String(msg.version || '').slice(0, 16),
    });
    log('online', id, msg.os, ws.ip);
    return send(ws, { t: 'registered', id, ice: iceServersFor(id), serverVersion: VERSION });
  }

  if (!ws.id) return send(ws, { t: 'error', code: 'not_registered' });

  if (msg.t === 'presence') {
    const ids = Array.isArray(msg.ids) ? msg.ids.slice(0, 200) : [];
    const result = {};
    for (const id of ids) {
      const o = online.get(String(id));
      result[id] = o ? { online: true, name: o.name, os: o.os } : { online: false };
    }
    return send(ws, { t: 'presence', result });
  }

  // Credencial nova do servidor intermediário para quem está aberto há horas.
  if (msg.t === 'ice') return send(ws, { t: 'ice', ice: iceServersFor(ws.id) });

  if (msg.t === 'resume') {
    const sid = String(msg.sid || ''); const peer = String(msg.peer || '');
    if (!SID_RE.test(sid) || !ID_RE.test(peer) || peer === ws.id || sessions.has(sid)) return;
    const meu = msg.role === 'host' ? { host: ws.id, viewer: peer } : { viewer: ws.id, host: peer };
    const r = retomadas.get(sid);
    if (r && r.quem !== ws.id && r.viewer === meu.viewer && r.host === meu.host) {
      retomadas.delete(sid);
      sessions.set(sid, { ...meu, created: Date.now(), accepted: true });
    } else if (r || retomadas.size < 5000) {
      if (!r || r.quem === ws.id) retomadas.set(sid, { ...meu, quem: ws.id, at: Date.now() });
    }
    return;
  }

  if (msg.t === 'connect') {
    const to = String(msg.to || '');
    const sid = String(msg.sid || '');
    if (!ID_RE.test(to) || !SID_RE.test(sid)) return send(ws, { t: 'error', code: 'bad_request', sid });
    if (to === ws.id) return send(ws, { t: 'error', code: 'self', sid });
    const now = Date.now();
    ws.connects = ws.connects.filter((x) => now - x < 60000);
    if (ws.connects.length >= 12) return send(ws, { t: 'error', code: 'rate_limited', sid });
    ws.connects.push(now);
    const target = online.get(to);
    if (!target) return send(ws, { t: 'error', code: 'offline', sid });
    sessions.set(sid, { viewer: ws.id, host: to, created: now });
    const me = online.get(ws.id);
    return send(target.ws, {
      t: 'connect', from: ws.id, sid,
      name: me?.name || '', os: me?.os || '',
      mode: msg.mode === 'password' ? 'password' : 'request',
    });
  }

  if (RELAY_TYPES.has(msg.t)) {
    const sid = String(msg.sid || '');
    const s = sessions.get(sid);
    if (!s) return send(ws, { t: 'error', code: 'no_session', sid });
    let to;
    if (ws.id === s.viewer) to = s.host;
    else if (ws.id === s.host) to = s.viewer;
    else return;
    if (msg.t === 'accept' && ws.id === s.host) s.accepted = true;
    const out = { ...msg, from: ws.id };
    delete out.to;
    send(online.get(to)?.ws, out);
    if (msg.t === 'bye' || msg.t === 'reject' || msg.t === 'cancel') sessions.delete(sid);
  }
}

// Heartbeat + limpeza de sessões órfãs.
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
  const now = Date.now();
  // Uma sessão longa fica em silêncio aqui (a tela vai direto): só sai a que perdeu alguém.
  for (const [sid, s] of sessions) if (now - s.created > 24 * 3600 * 1000 && !(online.has(s.viewer) && online.has(s.host))) sessions.delete(sid);
  for (const [sid, r] of retomadas) if (now - r.at > 10 * 60 * 1000) retomadas.delete(sid);
}, 25000);

server.listen(PORT, () => log(`NexoDesk signaling ouvindo na porta ${PORT}`));

process.on('SIGTERM', () => { server.close(); process.exit(0); });
