'use strict';
/*
 * Tradução de KeyboardEvent.code (posição física da tecla, igual em Windows e
 * macOS) para os códigos nativos de cada sistema. Por ser posição física, o
 * layout do teclado (ABNT2, US...) é aplicado pelo computador acessado.
 */

// macOS: kVK_* (HIToolbox/Events.h)
const MAC = {
  KeyA: 0x00, KeyS: 0x01, KeyD: 0x02, KeyF: 0x03, KeyH: 0x04, KeyG: 0x05, KeyZ: 0x06, KeyX: 0x07,
  KeyC: 0x08, KeyV: 0x09, IntlBackslash: 0x0a, KeyB: 0x0b, KeyQ: 0x0c, KeyW: 0x0d, KeyE: 0x0e,
  KeyR: 0x0f, KeyY: 0x10, KeyT: 0x11, Digit1: 0x12, Digit2: 0x13, Digit3: 0x14, Digit4: 0x15,
  Digit6: 0x16, Digit5: 0x17, Equal: 0x18, Digit9: 0x19, Digit7: 0x1a, Minus: 0x1b, Digit8: 0x1c,
  Digit0: 0x1d, BracketRight: 0x1e, KeyO: 0x1f, KeyU: 0x20, BracketLeft: 0x21, KeyI: 0x22,
  KeyP: 0x23, Enter: 0x24, KeyL: 0x25, KeyJ: 0x26, Quote: 0x27, KeyK: 0x28, Semicolon: 0x29,
  Backslash: 0x2a, Comma: 0x2b, Slash: 0x2c, KeyN: 0x2d, KeyM: 0x2e, Period: 0x2f, Tab: 0x30,
  Space: 0x31, Backquote: 0x32, Backspace: 0x33, Escape: 0x35, MetaRight: 0x36, MetaLeft: 0x37,
  ShiftLeft: 0x38, CapsLock: 0x39, AltLeft: 0x3a, ControlLeft: 0x3b, ShiftRight: 0x3c,
  AltRight: 0x3d, ControlRight: 0x3e, F17: 0x40, NumpadDecimal: 0x41, NumpadMultiply: 0x43,
  NumpadAdd: 0x45, NumLock: 0x47, NumpadDivide: 0x4b, NumpadEnter: 0x4c, NumpadSubtract: 0x4e,
  F18: 0x4f, F19: 0x50, NumpadEqual: 0x51, Numpad0: 0x52, Numpad1: 0x53, Numpad2: 0x54,
  Numpad3: 0x55, Numpad4: 0x56, Numpad5: 0x57, Numpad6: 0x58, Numpad7: 0x59, F20: 0x5a,
  Numpad8: 0x5b, Numpad9: 0x5c, IntlYen: 0x5d, IntlRo: 0x5e, NumpadComma: 0x5f, F5: 0x60,
  F6: 0x61, F7: 0x62, F3: 0x63, F8: 0x64, F9: 0x65, F11: 0x67, F13: 0x69, F16: 0x6a, F14: 0x6b,
  F10: 0x6d, ContextMenu: 0x6e, F12: 0x6f, F15: 0x71, Insert: 0x72, Help: 0x72, Home: 0x73,
  PageUp: 0x74, Delete: 0x75, F4: 0x76, End: 0x77, F2: 0x78, PageDown: 0x79, F1: 0x7a,
  ArrowLeft: 0x7b, ArrowRight: 0x7c, ArrowDown: 0x7d, ArrowUp: 0x7e,
  AudioVolumeUp: 0x48, AudioVolumeDown: 0x49, AudioVolumeMute: 0x4a,
};

// Flags de modificador do macOS (CGEventFlags)
const MAC_FLAGS = {
  ShiftLeft: 0x20000, ShiftRight: 0x20000,
  ControlLeft: 0x40000, ControlRight: 0x40000,
  AltLeft: 0x80000, AltRight: 0x80000,
  MetaLeft: 0x100000, MetaRight: 0x100000,
};

// Windows: Virtual-Key codes. ext = tecla estendida (KEYEVENTF_EXTENDEDKEY)
const WIN = {};
for (let i = 0; i < 26; i++) WIN['Key' + String.fromCharCode(65 + i)] = { vk: 0x41 + i };
for (let i = 0; i < 10; i++) WIN['Digit' + i] = { vk: 0x30 + i };
for (let i = 1; i <= 24; i++) WIN['F' + i] = { vk: 0x6f + i };
for (let i = 0; i < 10; i++) WIN['Numpad' + i] = { vk: 0x60 + i };
Object.assign(WIN, {
  Backspace: { vk: 0x08 }, Tab: { vk: 0x09 }, Enter: { vk: 0x0d }, NumpadEnter: { vk: 0x0d, ext: true },
  ShiftLeft: { vk: 0xa0 }, ShiftRight: { vk: 0xa1 }, ControlLeft: { vk: 0xa2 }, ControlRight: { vk: 0xa3, ext: true },
  AltLeft: { vk: 0xa4 }, AltRight: { vk: 0xa5, ext: true }, Pause: { vk: 0x13 }, CapsLock: { vk: 0x14 },
  Escape: { vk: 0x1b }, Space: { vk: 0x20 }, PageUp: { vk: 0x21, ext: true }, PageDown: { vk: 0x22, ext: true },
  End: { vk: 0x23, ext: true }, Home: { vk: 0x24, ext: true }, ArrowLeft: { vk: 0x25, ext: true },
  ArrowUp: { vk: 0x26, ext: true }, ArrowRight: { vk: 0x27, ext: true }, ArrowDown: { vk: 0x28, ext: true },
  PrintScreen: { vk: 0x2c, ext: true }, Insert: { vk: 0x2d, ext: true }, Help: { vk: 0x2d, ext: true },
  Delete: { vk: 0x2e, ext: true }, MetaLeft: { vk: 0x5b, ext: true }, MetaRight: { vk: 0x5c, ext: true },
  ContextMenu: { vk: 0x5d, ext: true }, NumpadMultiply: { vk: 0x6a }, NumpadAdd: { vk: 0x6b },
  NumpadSubtract: { vk: 0x6d }, NumpadDecimal: { vk: 0x6e }, NumpadDivide: { vk: 0x6f, ext: true },
  NumpadEqual: { vk: 0xbb }, NumLock: { vk: 0x90, ext: true }, ScrollLock: { vk: 0x91 },
  Semicolon: { vk: 0xba }, Equal: { vk: 0xbb }, Comma: { vk: 0xbc }, Minus: { vk: 0xbd },
  Period: { vk: 0xbe }, Slash: { vk: 0xbf }, Backquote: { vk: 0xc0 }, BracketLeft: { vk: 0xdb },
  Backslash: { vk: 0xdc }, BracketRight: { vk: 0xdd }, Quote: { vk: 0xde }, IntlBackslash: { vk: 0xe2 },
  // ABNT2: tecla "/ ?" ao lado do Shift direito e "." do teclado numérico
  IntlRo: { vk: 0xc1 }, NumpadComma: { vk: 0xc2 }, IntlYen: { vk: 0xdc },
  AudioVolumeMute: { vk: 0xad, ext: true }, AudioVolumeDown: { vk: 0xae, ext: true }, AudioVolumeUp: { vk: 0xaf, ext: true },
  MediaTrackNext: { vk: 0xb0, ext: true }, MediaTrackPrevious: { vk: 0xb1, ext: true },
  MediaStop: { vk: 0xb2, ext: true }, MediaPlayPause: { vk: 0xb3, ext: true },
});

module.exports = { MAC, MAC_FLAGS, WIN };
