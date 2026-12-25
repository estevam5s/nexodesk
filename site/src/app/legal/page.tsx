import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL, LEGAL_DATA, enderecoLegal } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Documentos legais',
  description: 'Termos de uso, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança do NexoDesk.',
  alternates: { canonical: '/legal' },
};

export default function Legal() {
  return (
    <>
      <section className="page-hero"><div className="container"><h1>Documentos legais</h1><p>As regras do NexoDesk em linguagem simples. Atualizados em {LEGAL_DATA}.</p></div></section>
      <section className="section" style={{ paddingTop: 64 }}><div className="container"><div className="grid-3">
        {LEGAL.map((d) => (
          <Link href={enderecoLegal(d)} className="card" key={d.slug} style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
            <h2 style={{ fontSize: 'var(--fs-lg)', marginBottom: 8 }}>{d.titulo}</h2>
            <p style={{ color: 'var(--muted)', lineHeight: 1.7 }}>{d.resumo}</p>
          </Link>
        ))}
      </div></div></section>
    </>
  );
}
