import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Corpo } from '@/components/Legal';
import { LEGAL, LEGAL_DATA, docLegal, enderecoLegal } from '@/lib/legal';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => LEGAL.filter((d) => d.secoes).map((d) => ({ slug: d.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, d = docLegal(slug);
  return d ? { title: d.titulo, description: `${d.resumo} Documento do NexoDesk, atualizado em ${LEGAL_DATA}.`, alternates: { canonical: `/legal/${slug}` } } : {};
}

export default async function Documento({ params }: Props) {
  const d = docLegal((await params).slug);
  if (!d) notFound();
  return (
    <>
      <section className="page-hero"><div className="container"><h1>{d.titulo}</h1><p>{d.resumo}</p></div></section>
      <article className="prose">
        <p className="updated">Atualizado em {LEGAL_DATA}.</p>
        {d.secoes!.map((s) => <section key={s.h}><h2>{s.h}</h2><Corpo s={s} /></section>)}
        <h2>Outros documentos</h2>
        <ul>{LEGAL.filter((x) => x !== d).map((x) => <li key={x.slug}><Link href={enderecoLegal(x)}>{x.titulo}</Link></li>)}</ul>
      </article>
    </>
  );
}
