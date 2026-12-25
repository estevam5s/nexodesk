import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Página não encontrada', robots: { index: false, follow: false }, alternates: { canonical: null } };

const CAMINHOS = [
  ['/servidor-proprio', 'Servidor próprio', 'Como hospedar o servidor de IDs da sua empresa.'],
  ['/seguranca', 'Segurança', 'Como a sessão é cifrada e quem decide o que liberar.'],
  ['/changelog', 'Novidades', 'O que mudou em cada versão.'],
  ['/#faq', 'Perguntas', 'Dúvidas sobre instalação, preço e uso.'],
  ['/#contato', 'Contato', 'Fale sobre um problema ou uma ideia.'],
  ['/legal', 'Documentos legais', 'Termos, privacidade, LGPD e licença.'],
];

export default function NotFound() {
  return (
    <>
      <section className="page-hero center">
        <div className="container">
          <span className="eyebrow">Erro 404</span>
          <h1>Página não encontrada</h1>
          <p>O endereço pode ter mudado ou ter sido digitado errado. Volte para o início ou vá direto para o download.</p>
          <div className="section-cta" style={{ marginTop: 32 }}>
            <Link href="/" className="btn-ghost">Página inicial</Link>
            <Link href="/download" className="btn-primary">Baixar o NexoDesk</Link>
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 64 }}><div className="container"><div className="grid-3">
        {CAMINHOS.map(([h, t, d]) => (
          <Link href={h} className="card" key={h} style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
            <h2 style={{ fontSize: 'var(--fs-lg)', marginBottom: 8 }}>{t}</h2>
            <p style={{ color: 'var(--muted)', lineHeight: 1.7 }}>{d}</p>
          </Link>
        ))}
      </div></div></section>
    </>
  );
}
