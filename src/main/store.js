'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { app } = require('electron');

const DEFAULT_SERVER = process.env.NEXODESK_SERVER || 'wss://nexodesk.77-216-203-35.sslip.io';
/** Endereços padrão de versões antigas: quem ainda usa um deles passa para o servidor público. */
const LEGACY_SERVERS = ['ws://127.0.0.1:8787', 'ws://localhost:8787'];

/** Permissões que o computador acessado pode conceder a quem conecta. */
const PERMISSION_KEYS = ['control', 'audio', 'clipboard', 'files', 'chat', 'record'];

const DEFAULT_PERMS = {
  control: true,
  audio: true,
  clipboard: true,
  files: true,
  chat: true,
  record: false,
};

function newId() { return String(crypto.randomInt(100000000, 1000000000)); }
function newKey() { return crypto.randomBytes(32).toString('hex'); }

function defaults() {
  return {
    id: newId(),
    key: newKey(),
    name: os.hostname().replace(/\.local$/, ''),
    server: DEFAULT_SERVER,
    unattended: { enabled: false, salt: null, hash: null, perms: { ...DEFAULT_PERMS, record: true } },
    defaultPerms: { ...DEFAULT_PERMS },
    whitelist: [],
    discovery: false,
    closeToTray: true,
    launchAtLogin: false,
    favorites: [],       // [{ id, alias }]
    recents: [],         // [{ id, name, os, at }]
    savedKeys: {},       // id -> { salt, key(cifrada) } senha lembrada (derivada, nunca o texto)
    dismissedCards: [],
    view: 'grid',
    quality: 'quality',
    qualidadeNova: true,
  };
}

class Store {
  constructor() {
    this.file = path.join(app.getPath('userData'), 'config.json');
    this.data = defaults();
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this.data = { ...this.data, ...raw };
      // Até a 1.1 o padrão era "equilibrado", que borrava o texto. Passa uma vez para alta qualidade; o que for escolhido depois fica.
      if (!raw.qualidadeNova && raw.quality === 'balanced') this.data.quality = 'quality';
      this.data.unattended = { ...defaults().unattended, ...(raw.unattended || {}) };
      this.data.defaultPerms = { ...DEFAULT_PERMS, ...(raw.defaultPerms || {}) };
    } catch { /* primeira execução */ }
    if (!process.env.NEXODESK_SERVER && LEGACY_SERVERS.includes(this.data.server)) this.data.server = DEFAULT_SERVER;
    this.save();
  }

  get(k) { return this.data[k]; }

  set(k, v) { this.data[k] = v; this.save(); }

  patch(obj) { Object.assign(this.data, obj); this.save(); }

  save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
  }

  regenerateId() { this.data.id = newId(); this.save(); return this.data.id; }

  /** Dados seguros para a interface (sem chave e sem hash). */
  publicView() {
    const d = this.data;
    return {
      id: d.id,
      name: d.name,
      server: d.server,
      unattended: { enabled: d.unattended.enabled, hasPassword: !!d.unattended.hash, perms: d.unattended.perms },
      defaultPerms: d.defaultPerms,
      whitelist: d.whitelist,
      discovery: d.discovery,
      closeToTray: d.closeToTray,
      launchAtLogin: d.launchAtLogin,
      favorites: d.favorites,
      recents: d.recents,
      savedIds: Object.keys(d.savedKeys || {}),
      dismissedCards: d.dismissedCards,
      view: d.view,
      quality: d.quality,
    };
  }
}

module.exports = { Store, PERMISSION_KEYS, DEFAULT_PERMS, DEFAULT_SERVER };
