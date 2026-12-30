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
    this.iceAt = 0;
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
    // O servidor manda um sinal a cada 25 s. Um minuto de silêncio é conexão morta (troca de rede, suspensão):
    // sem isto o sistema leva vários minutos para perceber, e ninguém consegue chamar este computador.
    let vida = null;
    const vivo = () => { clearTimeout(vida); vida = setTimeout(() => ws.terminate(), 60000); };
    ws.on('ping', vivo); ws.on('close', () => clearTimeout(vida));
    ws.on('open', () => vivo());
    ws.on('open', () => {
      const me = this.getIdentity();
      this.send({ t: 'register', id: me.id, key: me.key, name: me.name, os: me.os, version: me.version });
    });
    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch { return; }
      vivo();
      if (msg.t === 'registered') {
        this.retry = 0;
        this.lastError = null;
        this.setIce(msg.ice);
        this.setStatus('online');
        this.emit('registered', msg);
        return;
      }
      if (msg.t === 'ice') { this.setIce(msg.ice); this.emit('ice'); return; }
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

  setIce(ice) {
    if (Array.isArray(ice) && ice.length) { this.ice = ice; this.iceAt = Date.now(); }
  }

  /** A credencial do servidor intermediário vence em 12 h. Com mais de uma hora, pede outra antes de usar. */
  freshIce() {
    if (Date.now() - this.iceAt < 3600_000 || !this.send({ t: 'ice' })) return Promise.resolve(this.ice);
    return new Promise((resolve) => {
      const pronto = () => { clearTimeout(t); this.removeListener('ice', pronto); resolve(this.ice); };
      const t = setTimeout(pronto, 2500);
      this.once('ice', pronto);
    });
  }

  /** Recomeça já, sem esperar o tempo da próxima tentativa (o computador acordou, a rede voltou). */
  wake() { if (this.url) { this.retry = 0; this.open(); } }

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
