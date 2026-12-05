'use strict';
const dgram = require('dgram');
const os = require('os');
const { EventEmitter } = require('events');

const PORT = 47811;
const MAGIC = 'nexodesk/1';

/** Encontra outros NexoDesk na mesma rede local por broadcast UDP. */
class Discovery extends EventEmitter {
  constructor(getMe) {
    super();
    this.getMe = getMe;
    this.sock = null;
    this.peers = new Map();
    this.timer = null;
  }

  broadcastAddrs() {
    const out = new Set(['255.255.255.255']);
    for (const list of Object.values(os.networkInterfaces())) {
      for (const a of list || []) {
        if (a.family !== 'IPv4' || a.internal) continue;
        const ip = a.address.split('.').map(Number);
        const mask = a.netmask.split('.').map(Number);
        out.add(ip.map((b, i) => (b | (~mask[i] & 255))).join('.'));
      }
    }
    return [...out];
  }

  start() {
    if (this.sock) return;
    const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    this.sock = sock;
    sock.on('error', () => { this.stop(); });
    sock.on('message', (buf, rinfo) => {
      let m;
      try { m = JSON.parse(buf.toString()); } catch { return; }
      if (m.magic !== MAGIC || !/^\d{9}$/.test(m.id) || m.id === this.getMe().id) return;
      const known = this.peers.has(m.id);
      this.peers.set(m.id, { id: m.id, name: String(m.name || '').slice(0, 64), os: m.os, ip: rinfo.address, seen: Date.now() });
      if (!known) this.emit('change', this.list());
      if (m.ask) this.announce(rinfo.address);
    });
    sock.bind(PORT, () => {
      try { sock.setBroadcast(true); } catch { /* ignore */ }
      this.announce(null, true);
    });
    this.timer = setInterval(() => {
      this.announce();
      const now = Date.now();
      let changed = false;
      for (const [id, p] of this.peers) if (now - p.seen > 15000) { this.peers.delete(id); changed = true; }
      if (changed) this.emit('change', this.list());
    }, 5000);
  }

  announce(target, ask = false) {
    if (!this.sock) return;
    const me = this.getMe();
    const payload = Buffer.from(JSON.stringify({ magic: MAGIC, id: me.id, name: me.name, os: me.os, ask }));
    const addrs = target ? [target] : this.broadcastAddrs();
    for (const a of addrs) this.sock.send(payload, PORT, a, () => {});
  }

  stop() {
    clearInterval(this.timer);
    if (this.sock) { try { this.sock.close(); } catch { /* ignore */ } }
    this.sock = null;
    this.peers.clear();
    this.emit('change', []);
  }

  list() { return [...this.peers.values()].sort((a, b) => a.name.localeCompare(b.name)); }
}

module.exports = { Discovery };
