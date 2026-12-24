'use strict';
// Conferência rápida, sem abrir o aplicativo: sintaxe de todo o JavaScript, arquivos que as telas pedem
// e a mesma versão em todos os lugares onde ela aparece.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const erros = [];
const andar = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  if (e.name.startsWith('._') || e.name === 'node_modules' || e.name === 'data') return [];
  const c = path.join(d, e.name);
  return e.isDirectory() ? andar(c) : [c];
});

const arquivos = ['src', 'server', 'scripts', 'testes'].flatMap((d) => andar(path.join(raiz, d)));
const js = arquivos.filter((f) => f.endsWith('.js'));
for (const f of js) {
  const modulo = /^\s*(import|export)\s/m.test(fs.readFileSync(f, 'utf8'));
  try {
    if (modulo) execFileSync(process.execPath, ['--input-type=module', '--check'], { input: fs.readFileSync(f), stdio: ['pipe', 'ignore', 'pipe'] });
    else execFileSync(process.execPath, ['--check', f], { stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (e) { erros.push(`${path.relative(raiz, f)}: ${String(e.stderr).split('\n').find((l) => /Error/.test(l))}`); }
}

for (const f of arquivos.filter((x) => x.endsWith('.html'))) {
  for (const [, ref] of fs.readFileSync(f, 'utf8').matchAll(/(?:src|href)="([^"#:]+)"/g)) {
    if (!fs.existsSync(path.join(path.dirname(f), ref))) erros.push(`${path.relative(raiz, f)} pede ${ref}, que não existe`);
  }
}

const { version } = require('../package.json');
if (require('../package-lock.json').version !== version) erros.push('package-lock.json está com outra versão');
const novidades = fs.readFileSync(path.join(raiz, 'site/src/app/changelog/page.tsx'), 'utf8');
if (!novidades.includes(`v: '${version}'`)) erros.push(`a versão ${version} não está nas novidades do site`);

if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
console.log(`${js.length} arquivos JavaScript, telas e versão ${version}: tudo certo.`);
