import type { Metadata } from 'next';
import Link from 'next/link';
import { IconKey, IconLock, IconServer, IconShield, IconUsers, IconZap } from '@/components/Icons';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Segurança',
  description: 'Como o NexoDesk protege as sessões: WebRTC com DTLS-SRTP, senha com scrypt e desafio, permissões por sessão e bloqueio contra tentativa e erro.',
  alternates: { canonical: '/seguranca' },
};

const ITEMS = [
  { icon: IconLock, t: 'Cifrado de ponta a ponta', d: 'Tela, áudio, mouse, teclado, chat e arquivos trafegam por WebRTC com DTLS-SRTP. As chaves são negociadas entre os dois computadores a cada sessão.' },
  { icon: IconServer, t: 'O servidor não vê a sessão', d: 'O servidor de IDs só repassa a sinalização (pedido, aceite e dados de rede). Quando a conexão passa pelo TURN, o conteúdo continua cifrado.' },
  { icon: IconKey, t: 'Senha que nunca trafega', d: 'A senha do acesso não supervisionado vira um scrypt no computador acessado. Quem conecta responde a um desafio novo a cada tentativa com um HMAC, sem enviar a senha.' },
  { icon: IconShield, t: 'Bloqueio após 5 erros', d: 'Cinco senhas erradas em 10 minutos bloqueiam o acesso com senha por 10 minutos. O servidor também limita pedidos de conexão por minuto.' },
  { icon: IconUsers, t: 'Permissões por sessão', d: 'Cada permissão pode ser ligada ou desligada antes de aceitar e durante a sessão. O bloqueio é aplicado no computador acessado, não só na tela de quem acessa.' },
  { icon: IconZap, t: 'ID protegido por chave', d: 'Cada computador registra o ID com uma chave secreta própria. Outro computador não consegue usar o mesmo ID para receber conexões no seu lugar.' },
];

export default function Seguranca() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Segurança</span>
          <h1>Feito para você confiar em quem acessa</h1>
          <p>O NexoDesk foi desenhado para que o computador acessado tenha a palavra final, e para que nem o servidor consiga ver o que acontece na sessão.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 64 }}>
        <div className="container">
          <div className="grid-3">
            {ITEMS.map(({ icon: Icon, t, d }) => (
              <div className="card reveal" key={t}>
                <Icon width={30} height={30} style={{ color: 'var(--blue-on-light)', marginBottom: 14 }} />
                <h3 style={{ fontSize: 'var(--fs-lg)', marginBottom: 8 }}>{t}</h3>
                <p style={{ color: 'var(--muted)', lineHeight: 1.7 }}>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <article className="prose" style={{ paddingTop: 0 }}>
        <h2>Boas práticas</h2>
        <ul>
          <li>Só aceite pedidos de quem você conhece. Golpistas costumam ligar dizendo ser do banco ou do suporte técnico e pedir o seu ID.</li>
          <li>Libere apenas o necessário. Para mostrar algo, a visualização da tela basta.</li>
          <li>Use senha forte no acesso não supervisionado e a lista de IDs autorizados em computadores sem ninguém por perto.</li>
          <li>Hospede o seu próprio servidor se a empresa exigir que nada passe por terceiros.</li>
        </ul>
        <h2>Encontrou uma falha?</h2>
        <p>Reporte de forma privada pelo <a href={`${SITE.repoUrl}/security/advisories/new`} target="_blank" rel="noopener noreferrer">canal de segurança do GitHub</a>. Não abra issue pública para vulnerabilidades. Para o restante, veja a <Link href="/privacidade">Política de Privacidade</Link>.</p>
      </article>
    </>
  );
}
