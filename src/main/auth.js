'use strict';
/*
 * Senha de acesso não supervisionado.
 *
 * A senha nunca trafega. O computador acessado guarda scrypt(senha, sal).
 * Quem conecta recebe { sal, nonce } e devolve HMAC(scrypt(senha, sal), nonce).
 * O servidor de sinalização só vê sal, nonce e a prova, que muda a cada tentativa.
 */
const crypto = require('crypto');

const SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 96 * 1024 * 1024 };

function derive(password, saltHex) {
  return crypto.scryptSync(String(password), Buffer.from(saltHex, 'hex'), 32, SCRYPT).toString('hex');
}

function makePassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { salt, hash: derive(password, salt) };
}

function newNonce() { return crypto.randomBytes(24).toString('hex'); }

function proofFromKey(keyHex, nonce) {
  return crypto.createHmac('sha256', Buffer.from(keyHex, 'hex')).update(nonce).digest('hex');
}

function verifyProof(storedHashHex, nonce, proof) {
  if (typeof proof !== 'string' || proof.length !== 64) return false;
  const expected = Buffer.from(proofFromKey(storedHashHex, nonce), 'hex');
  const got = Buffer.from(proof, 'hex');
  return got.length === expected.length && crypto.timingSafeEqual(expected, got);
}

/** Bloqueio contra tentativa e erro: 5 erros em 10 min bloqueiam por 10 min. */
class Lockout {
  constructor() { this.fails = []; this.until = 0; }
  locked() { return Date.now() < this.until; }
  remainingSec() { return Math.max(0, Math.ceil((this.until - Date.now()) / 1000)); }
  fail() {
    const now = Date.now();
    this.fails = this.fails.filter((t) => now - t < 10 * 60 * 1000);
    this.fails.push(now);
    if (this.fails.length >= 5) { this.until = now + 10 * 60 * 1000; this.fails = []; }
  }
  ok() { this.fails = []; }
}

module.exports = { derive, makePassword, newNonce, proofFromKey, verifyProof, Lockout };
