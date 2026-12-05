'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const INVOKE = new Set([
  'app:info', 'app:connect', 'app:copy', 'app:open-external',
  'sig:ice', 'sig:status', 'auth:proof', 'auth:saved', 'auth:forget',
  'settings:set', 'settings:password', 'settings:newId',
  'fav:set', 'recent:remove', 'session:recent', 'presence:query',
  'perm:status', 'perm:open', 'capture:sources',
  'clip:read', 'clip:write',
  'fs:list', 'fs:stat', 'fs:read', 'fs:open', 'fs:write', 'fs:close', 'fs:abort', 'fs:reveal', 'fs:downloads', 'fs:pick',
  'media:save', 'win:fullscreen',
]);
const SEND = new Set(['sig:send', 'input', 'panel:perms', 'session:state', 'win:close', 'win:minimize', 'win:title', 'win:home', 'app:quit']);
const ON = new Set(['status', 'settings', 'presence', 'discovery', 'sig', 'clip:changed', 'panel:autoAccept', 'panel:timeout']);

contextBridge.exposeInMainWorld('nexo', {
  platform: process.platform,
  invoke: (ch, ...args) => {
    if (!INVOKE.has(ch)) return Promise.reject(new Error('canal não permitido: ' + ch));
    return ipcRenderer.invoke(ch, ...args);
  },
  send: (ch, ...args) => { if (SEND.has(ch)) ipcRenderer.send(ch, ...args); },
  on: (ch, cb) => {
    if (!ON.has(ch)) return () => {};
    const fn = (_e, payload) => cb(payload);
    ipcRenderer.on(ch, fn);
    return () => ipcRenderer.removeListener(ch, fn);
  },
});
