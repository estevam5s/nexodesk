import { icon } from './icons.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function fmtId(id) { return String(id || '').replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3'); }

export function fmtBytes(n) {
  if (!Number.isFinite(n)) return '';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0; let v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1).replace('.', ',')} ${u[i]}`;
}

export function fmtDuration(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
  return [h, m, sec].map((x) => String(x).padStart(2, '0')).join(':');
}

export function timeAgo(t) {
  const d = (Date.now() - t) / 1000;
  if (d < 60) return 'agora';
  if (d < 3600) return `há ${Math.floor(d / 60)} min`;
  if (d < 86400) return `há ${Math.floor(d / 3600)} h`;
  const days = Math.floor(d / 86400);
  if (days < 30) return `há ${days} dia${days > 1 ? 's' : ''}`;
  return new Date(t).toLocaleDateString('pt-BR');
}

export function toast(text, kind = 'info', ms = 3200) {
  let host = $('#toasts');
  if (!host) { host = document.createElement('div'); host.id = 'toasts'; document.body.appendChild(host); }
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.innerHTML = `${icon(kind === 'error' ? 'alert' : kind === 'ok' ? 'check' : 'info', 16)}<span>${esc(text)}</span>`;
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); }, ms);
}

/** Metadados das permissões que podem ser concedidas a quem conecta. */
export const PERMS = [
  { key: 'control', icon: 'pointer', title: 'Controlar mouse e teclado', desc: 'Mover o mouse, clicar e digitar neste computador.' },
  { key: 'audio', icon: 'volume', title: 'Ouvir o som do computador', desc: 'Transmite o áudio deste computador (Windows).' },
  { key: 'clipboard', icon: 'clipboard', title: 'Área de transferência', desc: 'Sincroniza o texto copiado nos dois sentidos.' },
  { key: 'files', icon: 'folder', title: 'Transferir arquivos', desc: 'Enviar arquivos para cá, navegar nas pastas e baixar arquivos daqui.' },
  { key: 'chat', icon: 'chat', title: 'Chat', desc: 'Trocar mensagens durante a sessão.' },
  { key: 'record', icon: 'record', title: 'Gravar a sessão', desc: 'Quem conecta pode gravar um vídeo desta tela.' },
];

export function switchHtml(name, checked, disabled = false) {
  return `<label class="switch"><input type="checkbox" name="${esc(name)}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span></span></label>`;
}

export const nexo = window.nexo;
