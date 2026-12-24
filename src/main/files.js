'use strict';
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const { app } = require('electron');

function appDir(kind) {
  const base = kind === 'screenshot' ? app.getPath('pictures')
    : kind === 'recording' ? app.getPath('videos')
      : app.getPath('downloads');
  const dir = path.join(base, 'NexoDesk');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function sanitize(name) {
  let n = path.basename(String(name || 'arquivo')).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim();
  if (!n || n === '.' || n === '..') n = 'arquivo';
  return n.slice(0, 200);
}

function uniquePath(dir, name) {
  const clean = sanitize(name);
  const ext = path.extname(clean);
  const stem = clean.slice(0, clean.length - ext.length);
  let p = path.join(dir, clean);
  let i = 1;
  while (fs.existsSync(p)) p = path.join(dir, `${stem} (${i++})${ext}`);
  return p;
}

async function roots() {
  if (process.platform === 'win32') {
    const out = [];
    for (let c = 65; c <= 90; c++) {
      const d = String.fromCharCode(c) + ':\\';
      try { await fsp.access(d); out.push({ name: d, path: d }); } catch { /* sem unidade */ }
    }
    out.unshift({ name: 'Pasta pessoal', path: os.homedir() });
    return out;
  }
  const out = [{ name: 'Pasta pessoal', path: os.homedir() }, { name: 'Disco', path: '/' }];
  try {
    for (const v of await fsp.readdir('/Volumes')) out.push({ name: v, path: path.join('/Volumes', v) });
  } catch { /* ignore */ }
  return out;
}

async function list(dir) {
  const target = dir ? path.resolve(String(dir)) : os.homedir();
  const dirents = await fsp.readdir(target, { withFileTypes: true });
  const entries = [];
  for (const d of dirents.slice(0, 3000)) {
    if (d.name.startsWith('._') || d.name === '.DS_Store') continue;
    const full = path.join(target, d.name);
    let size = 0; let mtime = 0; let isDir = d.isDirectory();
    try {
      const st = await fsp.stat(full);
      size = st.size; mtime = st.mtimeMs; isDir = st.isDirectory();
    } catch { /* sem acesso */ }
    entries.push({ name: d.name, dir: isDir, size, mtime, hidden: d.name.startsWith('.') });
  }
  entries.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name, 'pt-BR') : a.dir ? -1 : 1));
  const parent = path.dirname(target);
  return { path: target, parent: parent !== target ? parent : null, entries, sep: path.sep, roots: await roots() };
}

async function stat(p) {
  const st = await fsp.stat(String(p));
  return { size: st.size, dir: st.isDirectory(), name: path.basename(String(p)) };
}

async function read(p, offset, length) {
  const fh = await fsp.open(String(p), 'r');
  try {
    const buf = Buffer.alloc(Math.min(Number(length) || 0, 1024 * 1024));
    const { bytesRead } = await fh.read(buf, 0, buf.length, Number(offset) || 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
}

const writers = new Map();
let seq = 0;

async function openWrite(name, kind = 'download') {
  const p = uniquePath(appDir(kind), name);
  const fh = await fsp.open(p + '.part', 'w');
  const handle = ++seq;
  writers.set(handle, { fh, path: p });
  return { handle, path: p };
}

async function write(handle, data) {
  const w = writers.get(handle);
  if (!w) throw new Error('arquivo fechado');
  await w.fh.write(Buffer.from(data));
}

async function closeWrite(handle) {
  const w = writers.get(handle);
  if (!w) return null;
  writers.delete(handle);
  await w.fh.close();
  await fsp.rename(w.path + '.part', w.path);
  return w.path;
}

async function abortWrite(handle) {
  const w = writers.get(handle);
  if (!w) return;
  writers.delete(handle);
  try { await w.fh.close(); await fsp.unlink(w.path + '.part'); } catch { /* ignore */ }
}

async function saveMedia(kind, data, ext) {
  const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const p = uniquePath(appDir(kind), `NexoDesk ${stamp}.${ext}`);
  await fsp.writeFile(p, Buffer.from(data));
  return p;
}

module.exports = { list, stat, read, openWrite, write, closeWrite, abortWrite, saveMedia, appDir };
