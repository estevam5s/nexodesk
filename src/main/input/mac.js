'use strict';
/* Injeção de mouse e teclado no macOS via CoreGraphics (CGEventPost). */
const koffi = require('koffi');
const { MAC, MAC_FLAGS } = require('./keymap');

const cg = koffi.load('/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics');
const cf = koffi.load('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation');

const CGPoint = koffi.struct('CGPoint', { x: 'double', y: 'double' });

const CGEventCreateMouseEvent = cg.func('void *CGEventCreateMouseEvent(void *source, uint32_t type, CGPoint pos, uint32_t button)');
const CGEventCreateKeyboardEvent = cg.func('void *CGEventCreateKeyboardEvent(void *source, uint16_t key, bool down)');
const CGEventCreateScrollWheelEvent2 = cg.func('void *CGEventCreateScrollWheelEvent2(void *source, uint32_t units, uint32_t count, int32_t w1, int32_t w2, int32_t w3)');
const CGEventPost = cg.func('void CGEventPost(uint32_t tap, void *event)');
const CGEventSetFlags = cg.func('void CGEventSetFlags(void *event, uint64_t flags)');
const CGEventSetIntegerValueField = cg.func('void CGEventSetIntegerValueField(void *event, uint32_t field, int64_t value)');
const CGEventSourceCreate = cg.func('void *CGEventSourceCreate(int32_t state)');
const CFRelease = cf.func('void CFRelease(void *cf)');
const CGEventSourceSetLocalEventsSuppressionInterval = cg.func('void CGEventSourceSetLocalEventsSuppressionInterval(void *source, double seconds)');

const kCGHIDEventTap = 0;
const kCGEventSourceStateHIDSystemState = 1;
const kCGMouseEventClickState = 1;
const kCGScrollEventUnitPixel = 0;
const T = {
  move: 5, leftDown: 1, leftUp: 2, rightDown: 3, rightUp: 4, otherDown: 25, otherUp: 26,
  leftDrag: 6, rightDrag: 7, otherDrag: 27,
};

const source = CGEventSourceCreate(kCGEventSourceStateHIDSystemState);
// Padrão do macOS: ignora o mouse físico por 0,25 s depois de cada evento sintético. Zera isso.
if (source) CGEventSourceSetLocalEventsSuppressionInterval(source, 0);
const held = new Set();      // botões pressionados: 0 esq, 1 dir, 2 meio
const mods = new Set();      // modificadores pressionados
let last = { x: 0, y: 0 };

function flags() {
  let f = 0;
  for (const m of mods) f |= MAC_FLAGS[m] || 0;
  return f;
}

function post(ev) {
  if (!ev) return;
  CGEventSetFlags(ev, flags());
  CGEventPost(kCGHIDEventTap, ev);
  CFRelease(ev);
}

function move(x, y) {
  last = { x, y };
  let type = T.move; let btn = 0;
  if (held.has(0)) { type = T.leftDrag; btn = 0; } else if (held.has(1)) { type = T.rightDrag; btn = 1; } else if (held.has(2)) { type = T.otherDrag; btn = 2; }
  post(CGEventCreateMouseEvent(source, type, { x, y }, btn));
}

function button(btn, down, x, y, clicks = 1) {
  if (typeof x === 'number') last = { x, y };
  const b = btn === 2 ? 1 : btn === 1 ? 2 : 0; // DOM: 0 esq, 1 meio, 2 dir
  let type;
  if (b === 0) type = down ? T.leftDown : T.leftUp;
  else if (b === 1) type = down ? T.rightDown : T.rightUp;
  else type = down ? T.otherDown : T.otherUp;
  if (down) held.add(b); else held.delete(b);
  const ev = CGEventCreateMouseEvent(source, type, last, b);
  if (ev) CGEventSetIntegerValueField(ev, kCGMouseEventClickState, Math.max(1, Math.min(3, clicks | 0)));
  post(ev);
}

function scroll(dx, dy) {
  // dx/dy em pixels no sentido do navegador; o macOS usa sinal invertido.
  post(CGEventCreateScrollWheelEvent2(source, kCGScrollEventUnitPixel, 2, Math.round(-dy), Math.round(-dx), 0));
}

function key(code, down) {
  const kc = MAC[code];
  if (kc === undefined) return;
  if (MAC_FLAGS[code]) { if (down) mods.add(code); else mods.delete(code); }
  post(CGEventCreateKeyboardEvent(source, kc, down));
}

function releaseAll() {
  for (const b of [...held]) button(b === 1 ? 2 : b === 2 ? 1 : 0, false);
  for (const m of [...mods]) key(m, false);
}

module.exports = { move, button, scroll, key, releaseAll, physicalPixels: false };
