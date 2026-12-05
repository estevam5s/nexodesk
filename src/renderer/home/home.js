import { icon, logo, osIcon, osLabel } from '../shared/icons.js';
import { $, $$, esc, fmtId, timeAgo, toast, PERMS, switchHtml, nexo } from '../shared/util.js';

const state = {
  info: null,
  me: null,
  status: 'connecting',
  statusError: null,
  presence: {},
  discovered: [],
  tab: 'home',
  section: 'general',
  osPerms: null,
  suggestIdx: -1,
};

if (nexo.platform === 'darwin') document.body.classList.add('mac');

// ------------------------------------------------------------------ montagem
$('#brand').innerHTML = `${logo(20)}<span>NexoDesk</span>`;
$('#tabNewIcon').innerHTML = icon('monitor', 15);
$('#btnFiles').innerHTML = icon('fileTransfer', 18);
$('#btnGo').innerHTML = icon('arrowRight', 18);
$('#btnMenu').innerHTML = icon('menu', 20);
$('#btnInfo').innerHTML = icon('info', 18);
$('#btnInvite').innerHTML = `${icon('share', 15)}Convidar`;
for (const b of $$('#viewSwitch button')) b.innerHTML = icon(b.dataset.view, 18);

async function boot() {
  state.info = await nexo.invoke('app:info');
  state.me = state.info.me;
  state.status = state.info.status;
  state.statusError = state.info.statusError;
  state.discovered = state.info.discovered || [];
  state.osPerms = await nexo.invoke('perm:status');
  renderAll();
  queryPresence();
}

function renderAll() {
  $('#myId').textContent = fmtId(state.me.id);
  renderStatus();
  renderTabs();
  renderContent();
}

// ------------------------------------------------------------------ status e faixa
function renderStatus() {
  const dot = $('#statusDot');
  dot.className = `dot ${state.status}`;
  dot.title = state.status === 'online' ? 'Pronto. Conectado ao servidor de IDs.'
    : state.status === 'connecting' ? 'Conectando ao servidor de IDs...' : 'Sem conexão com o servidor de IDs';

  const banner = $('#banner');
  const missing = (state.osPerms?.items || []).filter((p) => !p.granted && !p.optional);
  if (state.status === 'offline') {
    banner.className = 'banner';
    banner.innerHTML = `${icon('alert', 16)}<span>Sem conexão com o servidor de IDs <code class="k" style="background:rgba(255,255,255,.18);color:#fff">${esc(state.me.server)}</code>. Tentando reconectar.</span><button data-go="server">Configurar servidor</button>`;
    banner.hidden = false;
  } else if (missing.length) {
    banner.className = 'banner warn';
    banner.innerHTML = `${icon('shield', 16)}<span>Para este computador ser acessado, conceda: ${missing.map((m) => esc(m.title)).join(' e ')}.</span><button data-go="system">Revisar permissões</button>`;
    banner.hidden = false;
  } else {
    banner.hidden = true;
  }
}

$('#banner').addEventListener('click', (e) => {
  const go = e.target.closest('button')?.dataset.go;
  if (go === 'server') openSettings('general');
  if (go === 'system') openSettings('system');
});

// ------------------------------------------------------------------ conectar
function resolveTarget(raw) {
  const v = String(raw || '').trim();
  if (!v) return null;
  const digits = v.replace(/\D/g, '');
  if (/^\d{9}$/.test(digits) && /^[\d\s.-]+$/.test(v)) return digits;
  const lower = v.toLowerCase();
  const fav = state.me.favorites.find((f) => f.alias && f.alias.toLowerCase() === lower);
  if (fav) return fav.id;
  const rec = state.me.recents.find((r) => r.name && r.name.toLowerCase() === lower);
  if (rec) return rec.id;
  const found = state.discovered.find((d) => d.name.toLowerCase() === lower);
  if (found) return found.id;
  return digits || null;
}

async function connect(target, files = false) {
  const id = resolveTarget(target);
  if (!id) { toast('Digite o ID de 9 dígitos ou um alias salvo.', 'error'); $('#target').focus(); return; }
  if (state.status !== 'online') toast('Sem conexão com o servidor de IDs. A sessão vai aguardar a reconexão.', 'error');
  const r = await nexo.invoke('app:connect', id, { files });
  if (!r.ok) toast(r.error, 'error');
  else { $('#target').value = ''; hideSuggest(); }
}

$('#btnGo').addEventListener('click', () => connect($('#target').value));
$('#btnFiles').addEventListener('click', () => connect($('#target').value, true));

// Sugestões enquanto digita
function suggestions(q) {
  const ql = q.toLowerCase().replace(/\s/g, '');
  const seen = new Set();
  const out = [];
  const push = (id, label, sub, kind) => {
    if (seen.has(id)) return;
    seen.add(id); out.push({ id, label, sub, kind });
  };
  for (const f of state.me.favorites) push(f.id, f.alias || nameOf(f.id), f.id, 'star');
  for (const r of state.me.recents) push(r.id, r.name || fmtId(r.id), r.id, 'clock');
  for (const d of state.discovered) push(d.id, d.name, d.id, 'wifi');
  return out.filter((x) => !ql || x.id.includes(ql) || String(x.label).toLowerCase().replace(/\s/g, '').includes(ql)).slice(0, 8);
}

function showSuggest() {
  const q = $('#target').value;
  const list = suggestions(q);
  const box = $('#suggest');
  if (!list.length) return hideSuggest();
  state.suggestIdx = -1;
  box.innerHTML = list.map((x, i) => `<button data-id="${x.id}" data-i="${i}">${icon(x.kind, 16)}<span>${esc(x.label)}</span><span class="sid">${fmtId(x.sub)}</span></button>`).join('');
  box.hidden = false;
}
function hideSuggest() { $('#suggest').hidden = true; state.suggestIdx = -1; }

$('#target').addEventListener('focus', showSuggest);
$('#target').addEventListener('input', showSuggest);
$('#target').addEventListener('blur', () => setTimeout(hideSuggest, 150));
$('#target').addEventListener('keydown', (e) => {
  const items = $$('#suggest button');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!items.length) return;
    e.preventDefault();
    state.suggestIdx = (state.suggestIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items.forEach((b, i) => b.classList.toggle('sel', i === state.suggestIdx));
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const sel = items[state.suggestIdx];
    connect(sel && !$('#suggest').hidden ? sel.dataset.id : $('#target').value);
  } else if (e.key === 'Escape') hideSuggest();
});
$('#suggest').addEventListener('mousedown', (e) => {
  const b = e.target.closest('button');
  if (b) { e.preventDefault(); connect(b.dataset.id); }
});

// ------------------------------------------------------------------ menu
const MENU = [
  ['monitor', 'Nova conexão', () => $('#target').focus()],
  ['fileTransfer', 'Transferência de arquivos', () => connect($('#target').value, true)],
  ['download', 'Abrir arquivos recebidos', () => nexo.invoke('fs:downloads')],
  null,
  ['sliders', 'Configurações', () => openSettings('general')],
  ['key', 'Acesso não supervisionado', () => openSettings('security')],
  ['shield', 'Permissões do sistema', () => openSettings('system')],
  ['copy', 'Copiar meu ID', () => copyId()],
  null,
  ['info', 'Novidades e sobre', () => showNews()],
  ['power', 'Sair do NexoDesk', () => nexo.send('app:quit')],
];
$('#menu').innerHTML = MENU.map((m, i) => (m ? `<button data-i="${i}">${icon(m[0], 16)}${esc(m[1])}</button>` : '<hr>')).join('');
$('#btnMenu').addEventListener('click', (e) => { e.stopPropagation(); $('#menu').hidden = !$('#menu').hidden; $('#infoPop').hidden = true; });
$('#menu').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $('#menu').hidden = true;
  MENU[Number(b.dataset.i)][2]();
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#menu')) $('#menu').hidden = true;
  if (!e.target.closest('#infoPop') && !e.target.closest('#btnInfo')) $('#infoPop').hidden = true;
});

// ------------------------------------------------------------------ este dispositivo
function copyId() {
  nexo.invoke('app:copy', state.me.id);
  toast('ID copiado.', 'ok');
}

$('#btnInvite').addEventListener('click', () => {
  const text = `Acesse meu computador pelo NexoDesk.\nID: ${fmtId(state.me.id)}\nLink: nexodesk://${state.me.id}`;
  nexo.invoke('app:copy', text);
  toast('Convite copiado. Cole e envie para quem vai acessar.', 'ok', 4000);
});

$('#btnInfo').addEventListener('click', (e) => {
  e.stopPropagation();
  const pop = $('#infoPop');
  if (!pop.hidden) { pop.hidden = true; return; }
  const st = state.status === 'online' ? 'Conectado' : state.status === 'connecting' ? 'Conectando' : 'Desconectado';
  pop.innerHTML = `<dl>
    <dt>Nome</dt><dd>${esc(state.me.name)}</dd>
    <dt>ID</dt><dd>${fmtId(state.me.id)}</dd>
    <dt>Sistema</dt><dd>${osLabel(state.info.os)}</dd>
    <dt>Servidor</dt><dd>${esc(state.me.server)}</dd>
    <dt>Status</dt><dd>${st}</dd>
    <dt>Versão</dt><dd>${esc(state.info.version)}${state.info.profile ? ` (perfil ${esc(state.info.profile)})` : ''}</dd>
    <dt>Acesso com senha</dt><dd>${state.me.unattended.enabled ? 'Ativado' : 'Desativado'}</dd>
  </dl>
  <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="popCopy">${icon('copy', 14)}Copiar ID</button><button class="btn" id="popEdit">${icon('pencil', 14)}Renomear</button></div>`;
  pop.hidden = false;
  $('#popCopy').onclick = copyId;
  $('#popEdit').onclick = () => { pop.hidden = true; openSettings('general'); setTimeout(() => $('#setName')?.focus(), 50); };
});

$('#myId').addEventListener('dblclick', copyId);

// ------------------------------------------------------------------ abas
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  state.tab = b.dataset.tab;
  renderTabs();
  renderContent();
  if (state.tab === 'favorites' || state.tab === 'recents') queryPresence();
});

$('#viewSwitch').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-view]');
  if (!b) return;
  state.me = await nexo.invoke('settings:set', { view: b.dataset.view });
  renderTabs();
  renderContent();
});

function renderTabs() {
  for (const b of $$('#tabs > button')) b.classList.toggle('active', b.dataset.tab === state.tab);
  for (const b of $$('#viewSwitch button')) b.classList.toggle('active', b.dataset.view === state.me.view);
  $('#viewSwitch').style.visibility = ['favorites', 'recents', 'found'].includes(state.tab) ? 'visible' : 'hidden';
}

function openSettings(section) {
  state.tab = 'settings';
  state.section = section;
  renderTabs();
  renderContent();
}

function renderContent() {
  const c = $('#content');
  if (state.tab === 'home') c.innerHTML = homeHtml();
  else if (state.tab === 'favorites') c.innerHTML = peersHtml('favorites');
  else if (state.tab === 'recents') c.innerHTML = peersHtml('recents');
  else if (state.tab === 'found') c.innerHTML = peersHtml('found');
  else if (state.tab === 'settings') { c.innerHTML = settingsHtml(); bindSettings(); }
}

// ------------------------------------------------------------------ início
function homeHtml() {
  const dismissed = new Set(state.me.dismissedCards || []);
  const items = state.osPerms?.items || [];
  const permsCard = items.length ? `
    <div class="card card-paper">
      <button class="card-x" data-dismiss="perms" title="Ocultar">${icon('x', 14)}</button>
      <h3>Permissões do sistema</h3>
      <div class="perm-mini">${items.map((p) => `<div>${p.granted ? `<span class="ok">${icon('check', 14)}</span>` : `<span class="no">${icon('x', 14)}</span>`}${esc(p.title)}${p.optional && !p.granted ? ' <span style="color:var(--faint)">(opcional)</span>' : ''}</div>`).join('')}</div>
      <button class="card-link" data-act="system">Revisar permissões</button>
    </div>` : '';
  const disc = state.me.discovery;
  return `
    <div class="section-title">Início</div>
    <div class="cards">
      <div class="card card-brand">
        <h3>Novidades do NexoDesk ${esc(state.info.version)}</h3>
        <p>Veja o que esta versão faz entre Windows e macOS.</p>
        <span class="watermark">${icon('zap', 64)}</span>
        <button class="card-link" data-act="news">Saiba mais</button>
      </div>
      <div class="card card-amber">
        <h3>Acesso não supervisionado</h3>
        <p>${state.me.unattended.enabled ? 'Ativado. Quem tiver a senha entra sem ninguém precisar aceitar aqui.' : 'Defina uma senha para entrar neste computador sem ninguém precisar aceitar.'}</p>
        <span class="watermark">${icon('key', 64)}</span>
        <button class="card-link" data-act="security">${state.me.unattended.enabled ? 'Gerenciar senha' : 'Configurar senha'}</button>
      </div>
      <div class="card card-slate">
        <h3>Detectar</h3>
        <p>${disc ? `Procurando na rede local. ${state.discovered.length} computador(es) encontrado(s).` : 'Encontre outros computadores com NexoDesk na sua rede local.'}</p>
        <span class="watermark">${icon('wifi', 64)}</span>
        <button class="card-link" data-act="discovery">${disc ? 'Ver encontrados' : 'Ativar agora'}</button>
      </div>
      ${dismissed.has('perms') ? '' : permsCard}
    </div>`;
}

$('#content').addEventListener('click', async (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  const dismiss = e.target.closest('[data-dismiss]')?.dataset.dismiss;
  if (dismiss) {
    state.me = await nexo.invoke('settings:set', { dismissedCards: [...(state.me.dismissedCards || []), dismiss] });
    renderContent();
    return;
  }
  if (!act) return;
  if (act === 'news') showNews();
  if (act === 'security') openSettings('security');
  if (act === 'system') openSettings('system');
  if (act === 'discovery') {
    if (!state.me.discovery) {
      state.me = await nexo.invoke('settings:set', { discovery: true });
      toast('Detecção na rede local ativada.', 'ok');
    }
    state.tab = 'found';
    renderTabs();
    renderContent();
  }
});

function showNews() {
  modal(`
    <h2>NexoDesk ${esc(state.info.version)}</h2>
    <p>Acesso remoto entre Windows e macOS, com servidor próprio.</p>
    <ul class="news-list">
      <li>${icon('monitor')}<div><strong>Tela e controle em tempo real</strong><span>Vídeo por WebRTC com ajuste de qualidade, troca de monitor e tela cheia.</span></div></li>
      <li>${icon('shieldCheck')}<div><strong>Você decide o que liberar</strong><span>Controle, áudio, área de transferência, arquivos, chat e gravação, um a um, e dá para mudar durante a sessão.</span></div></li>
      <li>${icon('lock')}<div><strong>Cifrado de ponta a ponta</strong><span>A tela e os arquivos vão direto entre os computadores (DTLS-SRTP). O servidor só apresenta um ao outro.</span></div></li>
      <li>${icon('key')}<div><strong>Acesso não supervisionado</strong><span>Senha protegida por scrypt, sem trafegar pela rede, com bloqueio após 5 tentativas erradas.</span></div></li>
      <li>${icon('folder')}<div><strong>Arquivos nos dois sentidos</strong><span>Arraste para enviar, navegue nas pastas do outro computador e baixe o que precisar.</span></div></li>
      <li>${icon('wifi')}<div><strong>Detecção na rede local</strong><span>Encontre os computadores do escritório sem digitar ID.</span></div></li>
    </ul>
    <div class="actions"><button class="btn btn-primary" data-close>Fechar</button></div>`);
}

// ------------------------------------------------------------------ computadores
function nameOf(id) {
  return state.me.recents.find((r) => r.id === id)?.name || state.discovered.find((d) => d.id === id)?.name || state.presence[id]?.name || '';
}
function osOf(id) {
  return state.me.recents.find((r) => r.id === id)?.os || state.discovered.find((d) => d.id === id)?.os || state.presence[id]?.os || '';
}
const isFav = (id) => state.me.favorites.some((f) => f.id === id);

function peersHtml(kind) {
  let items = [];
  if (kind === 'favorites') items = state.me.favorites.map((f) => ({ id: f.id, title: f.alias || nameOf(f.id) || fmtId(f.id), os: osOf(f.id), at: state.me.recents.find((r) => r.id === f.id)?.at }));
  if (kind === 'recents') items = state.me.recents.map((r) => ({ id: r.id, title: (state.me.favorites.find((f) => f.id === r.id)?.alias) || r.name || fmtId(r.id), os: r.os, at: r.at }));
  if (kind === 'found') items = state.discovered.map((d) => ({ id: d.id, title: d.name, os: d.os, ip: d.ip, online: true }));

  const titles = { favorites: 'Favoritos', recents: 'Sessões recentes', found: 'Encontrados na rede local' };
  let head = `<div class="section-title" style="display:flex;align-items:center;gap:10px">${titles[kind]}`;
  if (kind === 'recents' && items.length) head += '<button class="btn btn-ghost" data-peer-act="clear" style="margin-left:auto;height:26px">Limpar histórico</button>';
  head += '</div>';

  if (!items.length) {
    const empty = {
      favorites: ['star', 'Nenhum favorito ainda', 'Clique na estrela de uma sessão recente ou de um computador encontrado para guardá-lo aqui, com um apelido.'],
      recents: ['clock', 'Nenhuma sessão ainda', 'Digite o ID do outro computador na barra acima e clique na seta para conectar.'],
      found: state.me.discovery
        ? ['wifi', 'Procurando na rede local', 'Outros computadores aparecem aqui quando estiverem com o NexoDesk aberto e com a detecção ativada.']
        : ['wifi', 'Detecção desativada', 'Ative para encontrar outros computadores com NexoDesk na mesma rede.'],
    }[kind];
    return `${head}<div class="empty">${icon(empty[0], 36)}<h3>${empty[1]}</h3><p>${empty[2]}</p>${kind === 'found' && !state.me.discovery ? '<button class="btn btn-primary" data-act="discovery">Ativar detecção</button>' : ''}</div>`;
  }

  return `${head}<div class="peers ${state.me.view}">${items.map((p) => {
    const pr = p.online ?? state.presence[p.id]?.online;
    const dotCls = pr === undefined ? '' : pr ? 'online' : 'offline';
    return `<div class="peer" data-id="${p.id}" title="Conectar a ${fmtId(p.id)}">
      <div class="thumb">${osIcon(p.os, state.me.view === 'grid' ? 34 : 20)}<span class="os">${p.os ? osLabel(p.os) : ''}${p.ip ? ` · ${esc(p.ip)}` : ''}</span></div>
      <div class="meta">
        <span class="name">${esc(p.title)}</span>
        <span class="acts">
          <button class="icon-btn ${isFav(p.id) ? 'fav-on' : ''}" data-peer-act="fav" title="${isFav(p.id) ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}">${icon('star', 16)}</button>
          <button class="icon-btn" data-peer-act="files" title="Transferir arquivos">${icon('fileTransfer', 16)}</button>
          ${kind !== 'found' ? `<button class="icon-btn" data-peer-act="${kind === 'favorites' ? 'alias' : 'remove'}" title="${kind === 'favorites' ? 'Renomear apelido' : 'Remover do histórico'}">${icon(kind === 'favorites' ? 'pencil' : 'trash', 16)}</button>` : ''}
        </span>
        <span class="pid"><span class="dot ${dotCls}"></span>${fmtId(p.id)}</span>
        ${p.at ? `<span class="when">${timeAgo(p.at)}</span>` : ''}
      </div>
    </div>`;
  }).join('')}</div>`;
}

$('#content').addEventListener('click', async (e) => {
  const actBtn = e.target.closest('[data-peer-act]');
  const peer = e.target.closest('.peer');
  if (actBtn) {
    e.stopPropagation();
    const act = actBtn.dataset.peerAct;
    const id = peer?.dataset.id;
    if (act === 'clear') { state.me = await nexo.invoke('recent:remove', null); renderContent(); return; }
    if (act === 'fav') {
      if (isFav(id)) state.me = await nexo.invoke('fav:set', { id, remove: true });
      else state.me = await nexo.invoke('fav:set', { id, alias: nameOf(id) });
      renderContent();
    }
    if (act === 'files') connect(id, true);
    if (act === 'remove') { state.me = await nexo.invoke('recent:remove', id); renderContent(); }
    if (act === 'alias') editAlias(id);
    return;
  }
  if (peer) connect(peer.dataset.id);
});

function editAlias(id) {
  const cur = state.me.favorites.find((f) => f.id === id)?.alias || '';
  const close = modal(`
    <h2>Apelido do favorito</h2>
    <p>Use o apelido para conectar digitando o nome na barra de endereço.</p>
    <label class="field"><span>Apelido para ${fmtId(id)}</span><input class="input" id="aliasIn" maxlength="48" value="${esc(cur)}"></label>
    <div class="actions"><button class="btn" data-close>Cancelar</button><button class="btn btn-primary" id="aliasSave">Salvar</button></div>`);
  const inp = $('#aliasIn');
  inp.focus(); inp.select();
  const save = async () => { state.me = await nexo.invoke('fav:set', { id, alias: inp.value.trim() }); close(); renderContent(); };
  $('#aliasSave').onclick = save;
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') save(); };
}

function queryPresence() {
  const ids = [...new Set([...state.me.favorites.map((f) => f.id), ...state.me.recents.map((r) => r.id)])];
  if (ids.length && state.status === 'online') nexo.invoke('presence:query', ids);
}
setInterval(() => { if (state.tab === 'favorites' || state.tab === 'recents') queryPresence(); }, 15000);

// ------------------------------------------------------------------ configurações
const SECTIONS = [
  ['general', 'sliders', 'Geral'],
  ['security', 'key', 'Segurança'],
  ['perms', 'shieldCheck', 'Permissões padrão'],
  ['system', 'shield', 'Permissões do sistema'],
  ['about', 'info', 'Sobre'],
];

function permRows(prefix, perms) {
  return `<div class="perm-list">
    <div class="perm-row on">${icon('eye', 18)}<div><strong>Ver a tela</strong><small>Sempre liberado em uma sessão aceita.</small></div>${switchHtml('', true, true)}</div>
    ${PERMS.map((p) => `<div class="perm-row ${perms[p.key] ? 'on' : ''}">${icon(p.icon, 18)}<div><strong>${p.title}</strong><small>${p.desc}</small></div>${switchHtml(`${prefix}.${p.key}`, perms[p.key])}</div>`).join('')}
  </div>`;
}

function settingsHtml() {
  const me = state.me;
  let body = '';
  if (state.section === 'general') {
    const st = state.status === 'online' ? '<span class="pill ok">Conectado</span>' : state.status === 'connecting' ? '<span class="pill opt">Conectando</span>' : '<span class="pill no">Desconectado</span>';
    body = `
      <h2>Geral</h2>
      <label class="field"><span>Nome deste computador</span>
        <div class="inline"><input class="input" id="setName" maxlength="48" value="${esc(me.name)}"><button class="btn" id="saveName">Salvar</button></div>
        <small>É o nome que aparece para quem conecta e na detecção da rede local.</small></label>
      <div class="row"><div><strong>ID deste computador</strong><small>${fmtId(me.id)}. Gerar outro ID impede que quem tem o atual continue conectando.</small></div><button class="btn" id="newId">${icon('refresh', 14)}Gerar novo ID</button></div>
      <label class="field"><span>Servidor de IDs ${st}</span>
        <div class="inline"><input class="input" id="setServer" value="${esc(me.server)}" placeholder="wss://seu-servidor"><button class="btn" id="saveServer">Salvar</button></div>
        <small>Os dois computadores precisam usar o mesmo servidor. Em produção use <code class="k">wss://</code>.${state.statusError && state.status !== 'online' ? ` Último erro: ${esc(state.statusError)}` : ''}</small></label>
      <div class="row"><div><strong>Iniciar com o sistema</strong><small>Abre minimizado na bandeja ao ligar o computador, pronto para receber acesso.</small></div>${switchHtml('launchAtLogin', me.launchAtLogin)}</div>
      <div class="row"><div><strong>Fechar para a bandeja</strong><small>Ao fechar a janela, o NexoDesk continua disponível para conexões.</small></div>${switchHtml('closeToTray', me.closeToTray)}</div>
      <div class="row"><div><strong>Detecção na rede local</strong><small>Anuncia este computador e encontra outros na mesma rede.</small></div>${switchHtml('discovery', me.discovery)}</div>`;
  }
  if (state.section === 'security') {
    const u = me.unattended;
    body = `
      <h2>Segurança</h2>
      <h3>Acesso não supervisionado</h3>
      <p class="hint">Com uma senha definida, quem a tiver entra sem ninguém precisar clicar em Aceitar aqui. A senha nunca trafega pela rede.</p>
      <div class="row"><div><strong>Permitir acesso com senha</strong><small>${u.hasPassword ? 'Senha definida.' : 'Defina uma senha abaixo para ativar.'}</small></div>${switchHtml('unattendedEnabled', u.enabled, !u.hasPassword)}</div>
      <div class="inline">
        <input class="input" type="password" id="pw1" placeholder="${u.hasPassword ? 'Nova senha' : 'Senha (mínimo 8 caracteres)'}" autocomplete="new-password">
        <input class="input" type="password" id="pw2" placeholder="Repita a senha" autocomplete="new-password">
        <button class="btn btn-primary" id="savePw">${u.hasPassword ? 'Trocar' : 'Definir'}</button>
        ${u.hasPassword ? '<button class="btn" id="clearPw">Remover</button>' : ''}
      </div>
      <h3>O que libera quem entra com a senha</h3>
      ${permRows('unattended', u.perms)}
      <h3>Lista de permitidos</h3>
      <label class="field"><textarea class="input" id="whitelist" rows="3" placeholder="Um ID por linha. Vazio = qualquer ID pode pedir acesso.">${esc((me.whitelist || []).map(fmtId).join('\n'))}</textarea>
      <small>Se preenchida, só esses IDs conseguem pedir acesso a este computador.</small></label>
      <div><button class="btn" id="saveWl">Salvar lista</button></div>`;
  }
  if (state.section === 'perms') {
    body = `
      <h2>Permissões padrão</h2>
      <p>Já vêm marcadas na janela de pedido de acesso. Você pode mudar antes de aceitar e durante a sessão.</p>
      ${permRows('default', me.defaultPerms)}`;
  }
  if (state.section === 'system') {
    const items = state.osPerms?.items || [];
    body = `
      <h2>Permissões do sistema</h2>
      <p>O que o ${state.info.os === 'mac' ? 'macOS' : 'Windows'} precisa liberar para este computador ser acessado.</p>
      <div>${items.map((p) => `
        <div class="os-perm"><div><strong>${esc(p.title)}</strong> ${p.granted ? '<span class="pill ok">Concedida</span>' : p.optional ? '<span class="pill opt">Opcional</span>' : '<span class="pill no">Pendente</span>'}<small>${esc(p.desc)}</small></div>
        ${!p.granted && state.info.os === 'mac' ? `<button class="btn" data-osperm="${p.key}">${icon('external', 14)}Abrir Ajustes</button>` : ''}</div>`).join('')}</div>
      ${state.info.os === 'mac' ? '<p class="hint" style="margin:0">Depois de ativar em Ajustes do Sistema, feche e abra o NexoDesk de novo para o macOS aplicar.</p>' : ''}
      ${!state.info.input.ok ? `<p class="hint" style="margin:0;color:var(--danger)">Controle de mouse e teclado indisponível: ${esc(state.info.input.error || '')}</p>` : ''}
      <div><button class="btn" id="recheck">${icon('refresh', 14)}Verificar de novo</button></div>`;
  }
  if (state.section === 'about') {
    body = `
      <h2>Sobre</h2>
      <div class="row"><div><strong>NexoDesk ${esc(state.info.version)}</strong><small>${osLabel(state.info.os)}${state.info.profile ? ` · perfil ${esc(state.info.profile)}` : ''}</small></div></div>
      <h3>Como a conexão funciona</h3>
      <p class="hint" style="margin:0">O servidor de IDs só apresenta um computador ao outro. Tela, áudio, mouse, teclado e arquivos vão direto entre os dois, cifrados por DTLS-SRTP. Quando a rede bloqueia a conexão direta, os dados passam por um servidor TURN, ainda cifrados.</p>
      <h3>Atalhos</h3>
      <p class="hint" style="margin:0"><code class="k">Enter</code> conecta ao ID digitado · clique duplo no ID copia · na sessão, <code class="k">F11</code> alterna tela cheia.</p>`;
  }
  return `<div class="settings">
    <nav>${SECTIONS.map(([k, ic, t]) => `<button data-sec="${k}" class="${state.section === k ? 'active' : ''}">${icon(ic, 16)}${t}</button>`).join('')}</nav>
    <div class="panel">${body}</div>
  </div>`;
}

function bindSettings() {
  const c = $('#content');
  c.querySelector('.settings nav').onclick = (e) => {
    const b = e.target.closest('button[data-sec]');
    if (!b) return;
    state.section = b.dataset.sec;
    renderContent();
    if (state.section === 'system') refreshOsPerms();
  };
  const save = async (patch, msg) => {
    state.me = await nexo.invoke('settings:set', patch);
    if (msg) toast(msg, 'ok');
    renderContent();
  };
  const on = (sel, ev, fn) => { const el = c.querySelector(sel); if (el) el.addEventListener(ev, fn); };

  on('#saveName', 'click', () => save({ name: $('#setName').value }, 'Nome salvo.'));
  on('#saveServer', 'click', () => {
    const v = $('#setServer').value.trim();
    if (!/^wss?:\/\/.+/.test(v)) return toast('Use um endereço ws:// ou wss://', 'error');
    save({ server: v }, 'Servidor salvo. Reconectando.');
  });
  on('#newId', 'click', () => {
    const close = modal(`<h2>Gerar novo ID?</h2><p>O ID atual (${fmtId(state.me.id)}) deixa de funcionar. Quem salvou ele nos favoritos não vai mais conseguir conectar.</p>
      <div class="actions"><button class="btn" data-close>Cancelar</button><button class="btn btn-danger" id="okNewId">Gerar novo ID</button></div>`);
    $('#okNewId').onclick = async () => { await nexo.invoke('settings:newId'); close(); toast('Novo ID gerado.', 'ok'); };
  });
  on('#savePw', 'click', async () => {
    const a = $('#pw1').value; const b = $('#pw2').value;
    if (a !== b) return toast('As senhas não conferem.', 'error');
    const r = await nexo.invoke('settings:password', a);
    if (!r.ok) return toast(r.error, 'error');
    toast('Senha definida. Acesso não supervisionado ativado.', 'ok');
  });
  on('#clearPw', 'click', async () => { await nexo.invoke('settings:password', null); toast('Senha removida.', 'ok'); });
  on('#saveWl', 'click', () => save({ whitelist: $('#whitelist').value.split(/[\n,;]+/).map((s) => s.replace(/\D/g, '')).filter(Boolean) }, 'Lista salva.'));
  on('#recheck', 'click', refreshOsPerms);

  for (const b of c.querySelectorAll('[data-osperm]')) {
    b.onclick = () => { nexo.invoke('perm:open', b.dataset.osperm); toast('Ative o NexoDesk na lista e volte aqui.', 'info', 5000); };
  }

  for (const inp of c.querySelectorAll('.switch input[name]')) {
    inp.addEventListener('change', () => {
      const n = inp.name; const v = inp.checked;
      if (n === 'launchAtLogin' || n === 'closeToTray' || n === 'discovery') return save({ [n]: v });
      if (n === 'unattendedEnabled') return save({ unattended: { enabled: v } });
      const [group, key] = n.split('.');
      if (group === 'default') return save({ defaultPerms: { ...state.me.defaultPerms, [key]: v } });
      if (group === 'unattended') return save({ unattended: { perms: { ...state.me.unattended.perms, [key]: v } } });
      return undefined;
    });
  }
}

async function refreshOsPerms() {
  state.osPerms = await nexo.invoke('perm:status');
  renderStatus();
  if (state.tab === 'settings' || state.tab === 'home') renderContent();
}
window.addEventListener('focus', refreshOsPerms);

// ------------------------------------------------------------------ modal
function modal(html) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<div class="modal" role="dialog">${html}</div>`;
  document.body.appendChild(back);
  const close = () => back.remove();
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function esc2(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc2); } });
  return close;
}

// ------------------------------------------------------------------ eventos do processo principal
nexo.on('status', ({ status, error }) => {
  state.status = status;
  state.statusError = error;
  renderStatus();
  if (status === 'online') queryPresence();
  if (state.tab === 'settings' && state.section === 'general') renderContent();
});
nexo.on('settings', (me) => {
  state.me = me;
  $('#myId').textContent = fmtId(me.id);
  renderTabs();
  if (state.tab !== 'settings') renderContent();
});
nexo.on('presence', (result) => {
  state.presence = { ...state.presence, ...result };
  if (state.tab === 'favorites' || state.tab === 'recents') renderContent();
});
nexo.on('discovery', (list) => {
  state.discovered = list;
  if (state.tab === 'found' || state.tab === 'home') renderContent();
});

boot();
