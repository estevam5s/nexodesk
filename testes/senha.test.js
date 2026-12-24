'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { derive, makePassword, newNonce, proofFromKey, verifyProof, Lockout } = require('../src/main/auth');

test('a prova certa entra e a errada não', () => {
  const g = makePassword('uma senha'); const nonce = newNonce();
  assert.equal(verifyProof(g.hash, nonce, proofFromKey(derive('uma senha', g.salt), nonce)), true);
  assert.equal(verifyProof(g.hash, nonce, proofFromKey(derive('outra', g.salt), nonce)), false);
  assert.equal(verifyProof(g.hash, nonce, undefined), false);
});

test('a prova de uma tentativa não serve para a próxima', () => {
  const g = makePassword('uma senha');
  const usada = proofFromKey(g.hash, newNonce());
  assert.equal(verifyProof(g.hash, newNonce(), usada), false);
});

test('cinco erros bloqueiam; acertar zera a conta', () => {
  const l = new Lockout();
  for (let i = 0; i < 4; i++) l.fail();
  assert.equal(l.locked(), false);
  l.ok(); for (let i = 0; i < 4; i++) l.fail();
  assert.equal(l.locked(), false);
  l.fail(); assert.equal(l.locked(), true); assert.ok(l.remainingSec() > 590);
});
