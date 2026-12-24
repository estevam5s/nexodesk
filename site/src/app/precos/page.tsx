import type { Metadata } from 'next';
import Link from 'next/link';
import { IconCheck } from '@/components/Icons';
import { Faq } from '@/components/Faq';

export const metadata: Metadata = {
  title: 'Preços',
  description: 'O NexoDesk é gratuito para uso pessoal e comercial, sem limite de tempo de sessão. Licença MIT.',
  alternates: { canonical: '/precos' },
};

const INCLUDED = [
  'Computadores ilimitados',
  'Sessões sem limite de tempo',
  'Uso pessoal e comercial',
  'Controle de mouse e teclado entre Windows e macOS',
  'Transferência de arquivos, chat e gravação',
  'Acesso não supervisionado com senha',
  'Servidor próprio com Docker',
  'Atualizações e código-fonte aberto',
];

export default function Precos() {
  return (
    <>
      <section className="page-hero center" style={{ paddingBottom: 96 }}>
        <div className="container">
          <span className="eyebrow">Preços</span>
          <h1>Gratuito. Para todo mundo.</h1>
          <p>Não existe plano pago, período de teste nem recurso bloqueado. O NexoDesk é distribuído sob a licença MIT.</p>
        </div>
      </section>
      <div className="container">
        <div className="price-card">
          <span className="badge">Licença MIT</span>
          <h2>NexoDesk</h2>
          <div className="price"><strong>R$ 0</strong><span>para sempre</span></div>
          <p style={{ color: 'var(--muted)' }}>Tudo o que o aplicativo faz, sem cadastro.</p>
          <ul>{INCLUDED.map((t) => <li key={t}><IconCheck />{t}</li>)}</ul>
          <Link href="/download" className="btn-primary">Baixar grátis</Link>
        </div>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '72px 0 96px' }}>
          <div className="section-head"><h2>Perguntas sobre o preço</h2></div>
          <Faq items={[
            { q: 'Posso usar na minha empresa?', a: ['Sim. A licença MIT permite uso comercial, inclusive para atender clientes, sem pagar nada e sem pedir autorização.'] },
            { q: 'Tem algum custo escondido?', a: ['Não. O único custo possível é o de um servidor, se você quiser hospedar o seu próprio servidor de IDs. Uma VPS pequena já basta.'] },
            { q: 'Vai continuar gratuito?', a: ['O código é aberto e a licença MIT não pode ser revogada para as versões já publicadas. Qualquer pessoa pode continuar usando e mantendo o NexoDesk.'] },
            { q: 'Como posso ajudar o projeto?', a: ['Relatando problemas, sugerindo melhorias ou enviando código pelo GitHub. Uma estrela no repositório também ajuda outras pessoas a encontrar o NexoDesk.'] },
          ]} />
        </div>
      </div>
    </>
  );
}
