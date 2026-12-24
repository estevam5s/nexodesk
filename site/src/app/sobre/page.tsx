import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Sobre',
  description: 'Por que o NexoDesk existe e como ele é feito.',
  alternates: { canonical: '/sobre' },
};

export default function Sobre() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Sobre</span>
          <h1>Acesso remoto sem pegadinha</h1>
          <p>O NexoDesk nasceu de uma ideia simples: ajudar alguém no outro computador não deveria exigir assinatura, cadastro nem aviso de &quot;uso comercial detectado&quot;.</p>
        </div>
      </section>
      <article className="prose">
        <h2>O que nos guia</h2>
        <ul>
          <li><strong>Quem é acessado manda.</strong> Cada permissão é uma escolha explícita e pode ser revogada na hora.</li>
          <li><strong>Privacidade por padrão.</strong> A sessão vai direto entre os computadores, cifrada, e você pode usar o seu próprio servidor.</li>
          <li><strong>Gratuito e aberto.</strong> O código está no GitHub sob a licença MIT. Qualquer pessoa pode ler, auditar e melhorar.</li>
        </ul>
        <h2>Como é feito</h2>
        <p>O aplicativo usa Electron e WebRTC, o mesmo padrão de vídeo em tempo real dos navegadores. O controle de mouse e teclado usa as interfaces nativas de cada sistema: SendInput no Windows e CoreGraphics no macOS. O servidor de IDs é escrito em Node.js e roda com Docker.</p>
        <h2>Participe</h2>
        <p>Relate problemas, sugira recursos ou envie código pelo <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer">repositório no GitHub</a>. Para começar a usar, <Link href="/download">baixe o NexoDesk</Link>.</p>
      </article>
    </>
  );
}
