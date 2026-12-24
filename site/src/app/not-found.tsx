import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="page-hero center" style={{ padding: '120px 0' }}>
      <div className="container">
        <span className="eyebrow">Erro 404</span>
        <h1>Página não encontrada</h1>
        <p>O endereço pode ter mudado. Volte para o início ou vá direto para o download.</p>
        <div className="section-cta" style={{ marginTop: 32 }}>
          <Link href="/" className="btn-ghost">Página inicial</Link>
          <Link href="/download" className="btn-primary">Baixar o NexoDesk</Link>
        </div>
      </div>
    </section>
  );
}
