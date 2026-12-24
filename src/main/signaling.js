'use strict';
const { EventEmitter } = require('events');
const WebSocket = require('ws');

/**
 * Cliente do servidor de IDs. Reconecta sozinho com espera crescente.
 * Eventos: 'status' (connecting|online|offline), 'message' (msg), 'registered'.
 */
class Signaling extends EventEmitter {
  constructor({ getIdentity, onIdTaken }) {
    super();
    this.getIdentity = getIdentity;
    this.onIdTaken = onIdTaken;
    this.ws = null;
    this.status = 'offline';
    this.retry = 0;
    this.timer = null;
    this.url = null;
    this.ice = [{ urls: ['stun:stun.l.google.com:19302'] }];
    this.lastError = null;
  }

  setStatus(s) {
    if (this.status !== s) { this.status = s; this.emit('status', s); }
  }

  connect(url) {
    this.url = url;
    this.retry = 0;
    this.open();
  }

  open() {
    clearTimeout(this.timer);
    if (this.ws) { try { this.ws.removeAllListeners(); this.ws.terminate(); } catch { /* ignore */ } }
    this.setStatus('connecting');
    let ws;
    try {
      ws = new WebSocket(this.url, { handshakeTimeout: 8000 });
    } catch (e) {
      this.lastError = e.message;
      return this.schedule();
    }
    this.ws = ws;
    ws.on('open', () => {
      const me = this.getIdentity();
      this.send({ t: 'register', id: me.id, key: me.key, name: me.name, os: me.os, version: me.version });
    });
    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch { return; }
      if (msg.t === 'registered') {
        this.retry = 0;
        this.lastError = null;
        if (Array.isArray(msg.ice) && msg.ice.length) this.ice = msg.ice;
        this.setStatus('online');
        this.emit('registered', msg);
        return;
      }
      if (msg.t === 'error' && msg.code === 'id_taken') {
        this.onIdTaken();
        const me = this.getIdentity();
        this.send({ t: 'register', id: me.id, key: me.key, name: me.name, os: me.os, version: me.version });
        return;
      }
      if (msg.t === 'error' && msg.code === 'replaced') {
        this.lastError = 'Este ID foi aberto em outro lugar.';
      }
      this.emit('message', msg);
    });
    ws.on('close', () => { this.setStatus('offline'); this.schedule(); });
    ws.on('error', (e) => { this.lastError = e.message; });
  }

  schedule() {
    clearTimeout(this.timer);
    const delay = Math.min(30000, 1000 * 2 ** Math.min(this.retry, 5));
    this.retry += 1;
    this.timer = setTimeout(() => this.open(), delay);
  }

  send(msg) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  close() {
    clearTimeout(this.timer);
    if (this.ws) { this.ws.removeAllListeners(); try { this.ws.close(); } catch { /* ignore */ } }
    this.setStatus('offline');
  }
}

module.exports = { Signaling };
