import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Termos de Uso',
  description: 'Regras de uso do NexoDesk.',
  alternates: { canonical: '/termos' },
};

export default function Termos() {
  return (
    <>
      <section className="page-hero"><div className="container"><h1>Termos de Uso</h1><p>O NexoDesk é gratuito. Estas regras existem para proteger quem é acessado.</p></div></section>
      <article className="prose">
        <p className="updated">Atualizados em 5 de dezembro de 2026.</p>
        <h2>1. Licença</h2>
        <p>O software é distribuído sob a <Link href="/licenca">licença MIT</Link>. Você pode usar, copiar, modificar e distribuir, inclusive para fins comerciais.</p>
        <h2>2. Uso permitido</h2>
        <p>Use o NexoDesk apenas para acessar computadores seus ou de pessoas que autorizaram o acesso. É proibido usá-lo para:</p>
        <ul>
          <li>golpes, como fingir ser do banco ou do suporte técnico para conseguir acesso;</li>
          <li>acessar, copiar ou monitorar dados de alguém sem consentimento;</li>
          <li>instalar programas maliciosos ou contornar a segurança de terceiros.</li>
        </ul>
        <h2>3. Sem garantia</h2>
        <p>O software é fornecido &quot;no estado em que se encontra&quot;, sem garantia de qualquer tipo, conforme a licença MIT. Faça cópias de segurança dos seus dados antes de sessões que envolvam alterações importantes.</p>
        <h2>4. Servidor oficial</h2>
        <p>O servidor público do NexoDesk é oferecido gratuitamente, sem garantia de disponibilidade, e pode bloquear IDs usados para abuso. Para não depender dele, hospede o seu próprio servidor.</p>
        <h2>5. Denúncias</h2>
        <p>Se alguém usou o NexoDesk para enganar você, encerre a sessão pelo botão Desconectar, procure o seu banco e registre um boletim de ocorrência.</p>
      </article>
    </>
  );
}
