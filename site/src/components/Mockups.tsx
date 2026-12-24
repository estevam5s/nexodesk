import { LogoMark } from './Logo';

const Dots = () => (
  <span className="mk-dots" aria-hidden><i /><i /><i /></span>
);

/** Janela principal do app (mesmo layout do NexoDesk 1.0). */
export function AppMockup({ id = '418 207 935' }: { id?: string }) {
  return (
    <div className="mk-window mk-app" role="img" aria-label="Janela principal do NexoDesk mostrando o ID deste dispositivo">
      <div className="mk-title">
        <Dots />
        <span className="mk-brand"><LogoMark size={14} tone="tile" />NexoDesk</span>
        <span className="mk-tab">Nova sessão</span>
      </div>
      <div className="mk-address">
        <span className="mk-online" />
        <span className="mk-input">Inserir ID NexoDesk ou alias de destino</span>
        <span className="mk-go">→</span>
      </div>
      <div className="mk-device">
        <span>Este dispositivo</span>
        <strong>{id}</strong>
        <span className="mk-invite">Convidar</span>
      </div>
      <div className="mk-tabs"><b>Início</b><span>Favoritos</span><span>Sessões recentes</span><span>Encontrados</span></div>
      <div className="mk-cards">
        <div className="mk-card c1"><b>Novidades do NexoDesk</b><small>Saiba mais</small></div>
        <div className="mk-card c2"><b>Acesso não supervisionado</b><small>Configurar senha</small></div>
        <div className="mk-card c3"><b>Detectar</b><small>Ativar agora</small></div>
      </div>
    </div>
  );
}

const PERMS: [string, boolean][] = [
  ['Ver a tela', true],
  ['Controlar mouse e teclado', true],
  ['Área de transferência', true],
  ['Transferir arquivos', false],
  ['Chat', true],
  ['Gravar a sessão', false],
];

/** Painel de pedido de acesso, com uma chave por permissão. */
export function PermissionMockup() {
  return (
    <div className="mk-window mk-panel" role="img" aria-label="Painel de pedido de acesso com as permissões que podem ser liberadas">
      <div className="mk-title"><Dots /><span className="mk-phase">Pedido de acesso</span></div>
      <div className="mk-who">
        <span className="mk-avatar" />
        <div><b>Notebook da Ana</b><small>731 004 582 · Windows</small></div>
      </div>
      <p className="mk-lead">quer acessar este computador. Escolha o que liberar:</p>
      <ul className="mk-perms">
        {PERMS.map(([t, on]) => (
          <li key={t}><span>{t}</span><span className={`mk-switch${on ? ' on' : ''}`} /></li>
        ))}
      </ul>
      <div className="mk-actions"><span className="mk-btn">Recusar</span><span className="mk-btn primary">Aceitar</span></div>
    </div>
  );
}

/** Janela de sessão remota (tema escuro) com barra de ferramentas. */
export function SessionMockup() {
  return (
    <div className="mk-window mk-session" role="img" aria-label="Sessão remota do NexoDesk mostrando a tela de outro computador">
      <div className="mk-stoolbar">
        <Dots />
        <span className="mk-peer">Escritório · 529 116 840</span>
        <span className="mk-chips">{Array.from({ length: 6 }).map((_, i) => <i key={i} className={i === 3 ? 'off' : ''} />)}</span>
        <span className="mk-tools">{Array.from({ length: 5 }).map((_, i) => <i key={i} />)}<i className="end" /></span>
      </div>
      <div className="mk-remote">
        <div className="mk-desk">
          <div className="mk-rwin w1"><span /><i /><i /><i /></div>
          <div className="mk-rwin w2"><span /><i /><i /></div>
          <div className="mk-taskbar"><i /><i /><i /><i /><i /></div>
          <div className="mk-cursor" />
        </div>
        <div className="mk-stats">
          <span>Resolução</span><span>2560x1440</span>
          <span>Quadros/s</span><span>60</span>
          <span>Latência</span><span>18 ms</span>
          <span>Rota</span><span>direta P2P</span>
        </div>
      </div>
    </div>
  );
}
