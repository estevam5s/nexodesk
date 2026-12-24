import Link from 'next/link';
import { LogoMark } from './Logo';
import { SITE } from '@/lib/site';

const COLS = [
  {
    title: 'Produto',
    links: [
      ['/download', 'Baixar'],
      ['/precos', 'Preços'],
      ['/servidor-proprio', 'Servidor próprio'],
      ['/changelog', 'Registro de alterações'],
      [SITE.repoUrl, 'Código-fonte'],
    ],
  },
  {
    title: 'Recursos',
    links: [
      ['/#faq', 'FAQ'],
      ['/seguranca', 'Segurança'],
      ['/#contato', 'Contato'],
      [`${SITE.repoUrl}/issues`, 'Reportar um problema'],
      ['/sobre', 'Sobre'],
    ],
  },
  {
    title: 'Jurídico',
    links: [
      ['/privacidade', 'Política de Privacidade'],
      ['/termos', 'Termos de Uso'],
      ['/licenca', 'Licença (MIT)'],
      [`${SITE.repoUrl}/security/advisories/new`, 'Reportar vulnerabilidade'],
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="brand" aria-label="NexoDesk"><LogoMark size={32} /><span>NexoDesk</span></Link>
            <p>Acesso remoto gratuito entre Windows e macOS, com código aberto e servidor que você pode hospedar.</p>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <h5>{c.title}</h5>
              <ul>
                {c.links.map(([href, label]) => (
                  <li key={label}>
                    {href.startsWith('http')
                      ? <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                      : <Link href={href}>{label}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>NexoDesk. Software gratuito sob a licença MIT.</span>
          <nav aria-label="Redes">
            <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href={`${SITE.repoUrl}/releases`} target="_blank" rel="noopener noreferrer">Releases</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
