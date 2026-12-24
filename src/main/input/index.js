'use strict';
const { screen } = require('electron');

let impl = null;
let loadError = null;

function load() {
  if (impl || loadError) return impl;
  try {
    if (process.platform === 'darwin') impl = require('./mac');
    else if (process.platform === 'win32') impl = require('./win');
    else loadError = new Error('Sistema sem suporte a controle remoto: ' + process.platform);
  } catch (e) {
    loadError = e;
  }
  return impl;
}

/** Converte coordenada normalizada (0..1) do monitor transmitido para pixels do sistema. */
function toScreen(nx, ny, displayId) {
  const displays = screen.getAllDisplays();
  const d = displays.find((x) => String(x.id) === String(displayId)) || screen.getPrimaryDisplay();
  const b = d.bounds;
  const cx = Math.min(1, Math.max(0, Number(nx) || 0));
  const cy = Math.min(1, Math.max(0, Number(ny) || 0));
  let p = { x: b.x + cx * (b.width - 1), y: b.y + cy * (b.height - 1) };
  if (impl && impl.physicalPixels && process.platform === 'win32') {
    p = screen.dipToScreenPoint({ x: Math.round(p.x), y: Math.round(p.y) });
  }
  return p;
}

/** Executa um evento de entrada vindo de quem está controlando. */
function handle(evt) {
  const m = load();
  if (!m || !evt || typeof evt.k !== 'string') return;
  switch (evt.k) {
    case 'move': {
      const p = toScreen(evt.x, evt.y, evt.d);
      m.move(p.x, p.y);
      break;
    }
    case 'down':
    case 'up': {
      const p = toScreen(evt.x, evt.y, evt.d);
      m.button(Number(evt.b) || 0, evt.k === 'down', p.x, p.y, Number(evt.c) || 1);
      break;
    }
    case 'wheel':
      m.scroll(Number(evt.dx) || 0, Number(evt.dy) || 0);
      break;
    case 'key':
      if (typeof evt.code === 'string') m.key(evt.code, !!evt.down);
      break;
    case 'release':
      m.releaseAll();
      break;
    default:
  }
}

function available() {
  load();
  return { ok: !!impl, error: loadError ? loadError.message : null };
}

module.exports = { handle, available };
