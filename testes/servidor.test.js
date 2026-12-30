'use strict';
// Sobe o servidor de IDs de verdade, numa porta livre, e conversa com ele como dois aplicativos.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const WebSocket = require('ws');

let proc; let porta; let dados;
const chave = (l) => l.repeat(40);
const sid = 'ab'.repeat(16);

function portaLivre() {
  return new Promise((ok) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
}
async function saude() { return (await fetch(`http://127.0.0.1:${porta}/health`)).json(); }

class App {
  constructor() { this.fila = []; this.espera = []; }
  async abrir() {
    this.ws = new WebSocket(`ws://127.0.0.1:${porta}`);
    this.ws.on('message', (m) => { const d = JSON.parse(m); const e = this.espera.shift(); if (e) e(d); else this.fila.push(d); });
    this.ws.on('error', () => {});
    await new Promise((ok, erro) => { this.ws.once('open', ok); this.ws.once('error', erro); });
    return this;
  }
  diz(m) { this.ws.send(JSON.stringify(m)); }
  ouve(ms = 3000) {
    if (this.fila.length) return Promise.resolve(this.fila.shift());
    return new Promise((ok, erro) => { const t = setTimeout(() => erro(new Error('sem resposta')), ms); this.espera.push((d) => { clearTimeout(t); ok(d); }); });
  }
  async registrar(id, k) { this.diz({ t: 'register', id, key: k, name: 'pc', os: 'mac', version: '1' }); return this.ouve(); }
  fechar() { this.ws.terminate(); }
}

before(async () => {
  porta = await portaLivre();
  dados = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo-'));
  proc = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'server.js')], {
    env: { ...process.env, PORT: String(porta), DATA_DIR: dados, TURN_URLS: 'turn:exemplo:3478', TURN_SECRET: 'segredo-de-teste', VOLTA_MS: '500' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) { try { await saude(); return; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  throw new Error('o servidor não subiu');
});
after(() => { proc.kill(); fs.rmSync(dados, { recursive: true, force: true }); });

test('pedido, aceite e encerramento chegam ao outro lado', async () => {
  const a = await new App().abrir(); const b = await new App().abrir();
  const r = await a.registrar('111111111', chave('a'));
  assert.equal(r.t, 'registered');
  assert.ok(r.ice.some((i) => i.credential), 'entrega credencial TURN temporária');
  await b.registrar('222222222', chave('b'));
  a.diz({ t: 'connect', to: '222222222', sid });
  const pedido = await b.ouve();
  assert.equal(pedido.t, 'connect'); assert.equal(pedido.from, '111111111'); assert.equal(pedido.mode, 'request');
  b.diz({ t: 'accept', sid, perms: { input: true } });
  assert.deepEqual((await a.ouve()).perms, { input: true });
  b.fechar();
  assert.equal((await a.ouve()).reason, 'peer_offline');
  a.fechar();
});

test('ninguém toma o ID de outro computador', async () => {
  const a = await new App().abrir(); await a.registrar('333333333', chave('c')); a.fechar();
  const b = await new App().abrir();
  assert.equal((await b.registrar('333333333', chave('d'))).code, 'id_taken');
  b.fechar();
});

test('sem registro não conecta, e ID desligado é avisado', async () => {
  const a = await new App().abrir();
  a.diz({ t: 'connect', to: '222222222', sid }); assert.equal((await a.ouve()).code, 'not_registered');
  await a.registrar('444444444', chave('e'));
  a.diz({ t: 'connect', to: '999999999', sid }); assert.equal((await a.ouve()).code, 'offline');
  a.fechar();
});

test('quem não é da sessão não consegue falar nela', async () => {
  const [a, b, c] = await Promise.all([new App().abrir(), new App().abrir(), new App().abrir()]);
  await a.registrar('555555551', chave('f')); await b.registrar('555555552', chave('g')); await c.registrar('555555553', chave('h'));
  const s = 'cd'.repeat(16);
  a.diz({ t: 'connect', to: '555555552', sid: s }); await b.ouve();
  c.diz({ t: 'accept', sid: s });
  await assert.rejects(a.ouve(400), /sem resposta/);
  [a, b, c].forEach((x) => x.fechar());
});

test('pedidos demais são recusados', async () => {
  const a = await new App().abrir(); await a.registrar('666666666', chave('i'));
  let ultimo;
  for (let i = 0; i < 13; i++) { a.diz({ t: 'connect', to: '999999999', sid }); ultimo = await a.ouve(); }
  assert.equal(ultimo.code, 'rate_limited');
  a.fechar();
});

test('mensagem grande demais fecha aquela conexão, e não o servidor', async () => {
  const a = await new App().abrir();
  const fechou = new Promise((ok) => a.ws.once('close', ok));
  a.ws.send('x'.repeat(600 * 1024));
  await fechou;
  await new Promise((r) => setTimeout(r, 200));
  assert.equal((await saude()).ok, true);
  assert.equal(proc.exitCode, null);
});

test('queda curta de um lado não encerra a sessão aceita', async () => {
  const a = await new App().abrir(); let b = await new App().abrir(); const s = 'ef'.repeat(16);
  await a.registrar('666666661', chave('i')); await b.registrar('666666662', chave('j'));
  a.diz({ t: 'connect', to: '666666662', sid: s }); await b.ouve();
  b.diz({ t: 'accept', sid: s }); await a.ouve();
  b.fechar(); b = await new App().abrir(); await b.registrar('666666662', chave('j'));
  await assert.rejects(a.ouve(800), /sem resposta/); a.espera = [];
  a.diz({ t: 'signal', sid: s, data: { religar: true } });
  assert.equal((await b.ouve()).data.religar, true);
  a.fechar(); b.fechar();
});

test('pedido ainda não aceito é encerrado na hora', async () => {
  const a = await new App().abrir(); const b = await new App().abrir(); const s = '12'.repeat(16);
  await a.registrar('777777771', chave('k')); await b.registrar('777777772', chave('l'));
  a.diz({ t: 'connect', to: '777777772', sid: s }); await b.ouve();
  b.fechar(); assert.equal((await a.ouve(300)).reason, 'peer_offline'); a.fechar();
});

test('servidor reiniciado: a sessão volta quando os dois lados concordam, e só com eles', async () => {
  const [a, b, c] = await Promise.all([new App().abrir(), new App().abrir(), new App().abrir()]); const s = '34'.repeat(16);
  await a.registrar('888888881', chave('m')); await b.registrar('888888882', chave('n')); await c.registrar('888888883', chave('o'));
  a.diz({ t: 'resume', sid: s, role: 'viewer', peer: '888888882' });
  c.diz({ t: 'resume', sid: s, role: 'host', peer: '888888881' });
  a.diz({ t: 'signal', sid: s, data: {} }); assert.equal((await a.ouve()).code, 'no_session');
  b.diz({ t: 'resume', sid: s, role: 'host', peer: '888888881' });
  await new Promise((r) => setTimeout(r, 100));
  a.diz({ t: 'signal', sid: s, data: { religar: true } });
  assert.equal((await b.ouve()).data.religar, true);
  [a, b, c].forEach((x) => x.fechar());
});

test('credencial nova do servidor intermediário sob pedido', async () => {
  const a = await new App().abrir(); await a.registrar('999999991', chave('p'));
  a.diz({ t: 'ice' }); const r = await a.ouve();
  assert.equal(r.t, 'ice'); assert.ok(r.ice.some((i) => i.credential)); a.fechar();
});
