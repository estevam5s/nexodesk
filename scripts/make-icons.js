'use strict';
// Gera build/icon.png, icon.icns (macOS), icon.ico (Windows) e ícones da bandeja.
// Uso: npx electron scripts/make-icons.js
const { app, BrowserWindow, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const OUT = path.join(__dirname, '..', 'build');

const APP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect x="100" y="100" width="824" height="824" rx="185" fill="#0f8a6c"/>
  <path d="M332 692V332l360 360V332" fill="none" stroke="#fff" stroke-width="78" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="512" cy="512" r="58" fill="#ffd166"/>
</svg>`;

const TRAY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <path d="M14 50V14l36 36V14" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const cache = new Map();
async function render(svg, size) {
  // Renderiza uma vez em alta resolução e reduz (janelas muito pequenas falham).
  if (!cache.has(svg)) cache.set(svg, await renderRaw(svg, 1024));
  return cache.get(svg).resize({ width: size, height: size, quality: 'best' });
}

async function renderRaw(svg, size) {
  const win = new BrowserWindow({ show: false, width: size, height: size, transparent: true, frame: false, webPreferences: { offscreen: true } });
  const html = `<html><body style="margin:0;background:transparent;overflow:hidden">${svg.replace(/width="\d+" height="\d+"/, `width="${size}" height="${size}"`)}</body></html>`;
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  await new Promise((r) => setTimeout(r, 250));
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: size, height: size });
  win.destroy();
  return img.resize({ width: size, height: size, quality: 'best' });
}

function writeIco(pngs, file) {
  // ICO com imagens PNG embutidas (aceito desde o Windows Vista).
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
  const dir = Buffer.alloc(16 * pngs.length);
  let offset = 6 + dir.length;
  pngs.forEach(({ size, buf }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o);
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt8(0, o + 2); dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4); dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(buf.length, o + 8); dir.writeUInt32LE(offset, o + 12);
    offset += buf.length;
  });
  fs.writeFileSync(file, Buffer.concat([header, dir, ...pngs.map((p) => p.buf)]));
}

app.on('window-all-closed', () => {}); // não sair ao fechar a janela temporária

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const big = await renderRaw(APP_SVG, 1024);
  cache.set(APP_SVG, big);
  fs.writeFileSync(path.join(OUT, 'icon.png'), big.toPNG());

  // Windows .ico
  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const icoPngs = [];
  for (const s of icoSizes) icoPngs.push({ size: s, buf: (await render(APP_SVG, s)).toPNG() });
  writeIco(icoPngs, path.join(OUT, 'icon.ico'));

  // macOS .icns
  if (process.platform === 'darwin') {
    const set = path.join(OUT, 'icon.iconset');
    fs.mkdirSync(set, { recursive: true });
    for (const s of [16, 32, 128, 256, 512]) {
      fs.writeFileSync(path.join(set, `icon_${s}x${s}.png`), (await render(APP_SVG, s)).toPNG());
      fs.writeFileSync(path.join(set, `icon_${s}x${s}@2x.png`), (await render(APP_SVG, s * 2)).toPNG());
    }
    execFileSync('iconutil', ['-c', 'icns', set, '-o', path.join(OUT, 'icon.icns')]);
    fs.rmSync(set, { recursive: true, force: true });
  }

  // Bandeja: modelo monocromático no macOS, colorido no Windows
  fs.writeFileSync(path.join(OUT, 'trayTemplate.png'), (await render(TRAY_SVG, 16)).toPNG());
  fs.writeFileSync(path.join(OUT, 'trayTemplate@2x.png'), (await render(TRAY_SVG, 32)).toPNG());
  fs.writeFileSync(path.join(OUT, 'tray.png'), (await render(APP_SVG, 32)).toPNG());

  console.log('Ícones gerados em', OUT);
  app.quit();
});
