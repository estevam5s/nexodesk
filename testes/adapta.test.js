'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ler = (f) => fs.readFileSync(path.join(__dirname, '..', 'src/renderer/shared', f), 'utf8');
const carregar = () => import(`data:text/javascript;base64,${Buffer.from(ler('adapta.js')).toString('base64')}`);
const rodar = (A, est, m, n) => { for (let i = 0; i < n; i++) est = A.proximo(est, m); return est; };

test('rede boa fica na imagem completa', async () => {
  const A = await carregar();
  assert.equal(rodar(A, A.nivelInicial(), { limite: 'none', kbps: 20000 }, 50).nivel, 0);
  // limitada pela banda, mas com taxa de sobra para o nível: não reduz à toa
  assert.equal(rodar(A, A.nivelInicial(), { limite: 'bandwidth', kbps: 9000 }, 50).nivel, 0);
});

test('uma medida ruim sozinha não muda nada; duas seguidas, sim', async () => {
  const A = await carregar();
  const e = A.proximo(A.nivelInicial(), { limite: 'bandwidth', kbps: 1500 });
  assert.equal(e.nivel, 0);
  assert.equal(A.proximo(e, { limite: 'none', kbps: 2500 }).nivel, 0);
  assert.equal(A.proximo(e, { limite: 'bandwidth', kbps: 1500 }).nivel, 2);
});

test('rede fraca chega ao nível mínimo e volta ao completo quando melhora', async () => {
  const A = await carregar();
  let e = rodar(A, A.nivelInicial(), { limite: 'bandwidth', kbps: 400 }, 8);
  assert.equal(e.nivel, 4);
  e = rodar(A, e, { limite: 'none', kbps: 15000 }, 20);
  assert.equal(e.nivel, 0);
});

test('subida que não se sustenta passa a esperar mais', async () => {
  const A = await carregar();
  const rede = (n) => (n < 2 ? { limite: 'bandwidth', kbps: 2000 } : { limite: 'none', kbps: 2000 });
  let e = A.nivelInicial(); let trocas = 0;
  for (let i = 0; i < 300; i++) { const x = A.proximo(e, rede(e.nivel)); if (x.nivel !== e.nivel) trocas += 1; e = x; }
  assert.ok(e.espera >= 40, `espera ${e.espera}`);
  assert.ok(trocas < 24, `${trocas} trocas em 10 minutos`);
});

test('só o modo de velocidade encolhe a tela', async () => {
  const A = await carregar();
  for (const modo of ['quality', 'balanced']) for (let n = 0; n < 5; n++) assert.equal(A.limites(modo, n, 3024).largura, 3024);
  assert.deepEqual(A.limites('quality', 2, 3840), { largura: 3840, fps: 30 });
  assert.equal(A.limites('balanced', 4, 2560).fps, 10);
  assert.equal(A.limites('speed', 4, 1920).largura, 960);
});

test('processador no limite troca para um codec da placa, e só uma vez', async () => {
  const A = await carregar();
  const c = [{ mimeType: 'video/AV1' }, { mimeType: 'video/H264', sdpFmtpLine: 'packetization-mode=1;profile-level-id=42e01f' }, { mimeType: 'video/H264', sdpFmtpLine: 'packetization-mode=1;profile-level-id=640034' }];
  assert.equal(A.codecMaisLeve('AV1', c).sdpFmtpLine, c[2].sdpFmtpLine);
  assert.equal(A.codecMaisLeve('AV1', [{ mimeType: 'video/H265' }, ...c]).mimeType, 'video/H265');
  assert.equal(A.codecMaisLeve('H265', c), null);
  assert.equal(A.codecMaisLeve('AV1', [{ mimeType: 'video/AV1' }]), null);
  assert.ok(A.processadorNoLimite(15, 60)); assert.ok(!A.processadorNoLimite(8, 60)); assert.ok(!A.processadorNoLimite(0, 60));
});

test('a folga cresce quando a imagem congela e some quando fica lisa', () => {
  const codigo = ler('rtc.js');
  const f = new Function(`${codigo.slice(codigo.indexOf('export function folga')).replace('export ', '')}; return folga();`)();
  assert.equal(f(0, 0), 0); assert.equal(f(1, 1000), 0); assert.equal(f(2, 2000), 40);
  assert.equal(f(4, 5000), 80); assert.equal(f(9, 9000), 120); assert.equal(f(20, 12000), 120);
  assert.equal(f(20, 43000), 80); assert.equal(f(20, 74000), 40); assert.equal(f(20, 105000), 0);
});
