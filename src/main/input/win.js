'use strict';
/* Injeção de mouse e teclado no Windows via user32!SendInput. */
const koffi = require('koffi');
const { WIN } = require('./keymap');

const user32 = koffi.load('user32.dll');

const MOUSEINPUT = koffi.struct('MOUSEINPUT', {
  dx: 'int32_t', dy: 'int32_t', mouseData: 'uint32_t', dwFlags: 'uint32_t', time: 'uint32_t', dwExtraInfo: 'uintptr_t',
});
const KEYBDINPUT = koffi.struct('KEYBDINPUT', {
  wVk: 'uint16_t', wScan: 'uint16_t', dwFlags: 'uint32_t', time: 'uint32_t', dwExtraInfo: 'uintptr_t',
});
const HARDWAREINPUT = koffi.struct('HARDWAREINPUT', { uMsg: 'uint32_t', wParamL: 'uint16_t', wParamH: 'uint16_t' });
const INPUT_UNION = koffi.union('INPUT_UNION', { mi: MOUSEINPUT, ki: KEYBDINPUT, hi: HARDWAREINPUT });
const INPUT = koffi.struct('INPUT', { type: 'uint32_t', u: INPUT_UNION });

const SendInput = user32.func('uint32_t __stdcall SendInput(uint32_t cInputs, INPUT *pInputs, int cbSize)');
const GetSystemMetrics = user32.func('int __stdcall GetSystemMetrics(int nIndex)');
const MapVirtualKeyW = user32.func('uint32_t __stdcall MapVirtualKeyW(uint32_t uCode, uint32_t uMapType)');

const SIZE = koffi.sizeof(INPUT);
const INPUT_MOUSE = 0; const INPUT_KEYBOARD = 1;
const M = {
  MOVE: 0x0001, LEFTDOWN: 0x0002, LEFTUP: 0x0004, RIGHTDOWN: 0x0008, RIGHTUP: 0x0010,
  MIDDLEDOWN: 0x0020, MIDDLEUP: 0x0040, WHEEL: 0x0800, HWHEEL: 0x1000, VIRTUALDESK: 0x4000, ABSOLUTE: 0x8000,
};
const K = { EXTENDEDKEY: 0x0001, KEYUP: 0x0002 };

const held = new Set();
const keysDown = new Set();

function mouse(dx, dy, flags, data = 0) {
  SendInput(1, { type: INPUT_MOUSE, u: { mi: { dx, dy, mouseData: data >>> 0, dwFlags: flags, time: 0, dwExtraInfo: 0 } } }, SIZE);
}

/** x, y em pixels físicos da área de trabalho virtual. */
function abs(x, y) {
  const vx = GetSystemMetrics(76); const vy = GetSystemMetrics(77);
  const vw = Math.max(1, GetSystemMetrics(78) - 1); const vh = Math.max(1, GetSystemMetrics(79) - 1);
  return { ax: Math.round(((x - vx) * 65535) / vw), ay: Math.round(((y - vy) * 65535) / vh) };
}

function move(x, y) {
  const { ax, ay } = abs(x, y);
  mouse(ax, ay, M.MOVE | M.ABSOLUTE | M.VIRTUALDESK);
}

function button(btn, down, x, y) {
  if (typeof x === 'number') move(x, y);
  let f;
  if (btn === 0) f = down ? M.LEFTDOWN : M.LEFTUP;
  else if (btn === 2) f = down ? M.RIGHTDOWN : M.RIGHTUP;
  else f = down ? M.MIDDLEDOWN : M.MIDDLEUP;
  if (down) held.add(btn); else held.delete(btn);
  mouse(0, 0, f);
}

let accY = 0; let accX = 0;
function scroll(dx, dy) {
  // Navegador: ~100 px por "dente" da roda. Windows: 120 por dente.
  accY += -dy * 1.2; accX += dx * 1.2;
  const y = Math.trunc(accY); const x = Math.trunc(accX);
  if (y) { mouse(0, 0, M.WHEEL, y); accY -= y; }
  if (x) { mouse(0, 0, M.HWHEEL, x); accX -= x; }
}

function key(code, down) {
  const k = WIN[code];
  if (!k) return;
  const scan = MapVirtualKeyW(k.vk, 0) & 0xffff;
  let flags = 0;
  if (k.ext) flags |= K.EXTENDEDKEY;
  if (!down) flags |= K.KEYUP;
  if (down) keysDown.add(code); else keysDown.delete(code);
  SendInput(1, { type: INPUT_KEYBOARD, u: { ki: { wVk: k.vk, wScan: scan, dwFlags: flags, time: 0, dwExtraInfo: 0 } } }, SIZE);
}

function releaseAll() {
  for (const b of [...held]) button(b, false);
  for (const c of [...keysDown]) key(c, false);
}

module.exports = { move, button, scroll, key, releaseAll, physicalPixels: true };
