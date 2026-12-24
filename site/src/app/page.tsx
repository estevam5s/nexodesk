import Link from 'next/link';
import { DownloadButton } from '@/components/DownloadButton';
import { Faq } from '@/components/Faq';
import { ContactForm } from '@/components/ContactForm';
import { AppMockup, PermissionMockup, SessionMockup } from '@/components/Mockups';
import {
  IconCheck, IconChevron, IconCode, IconDocker, IconLock, IconMac, IconMonitor, IconShield, IconTag, IconWindows,
} from '@/components/Icons';
import { FAQ } from '@/lib/faq';
import { getRelease, mb, pick } from '@/lib/release';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export default async function Home() {
  const release = await getRelease();
  const a = pick(release);
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a.join(' ') } })),
  };

  return (
    <>
      {/* Hero */}
      <section className="hero" id="home">
        <div className="container">
          <div className="hero-grid">
            <div>
              <h1>Acesso remoto gratuito</h1>
              <p className="hero-sub">
                Conecte um Windows e um Mac pelo ID em segundos. Quem está do outro lado escolhe o que você pode fazer, e pode mudar isso a qualquer momento.
              </p>
              <div className="hero-ctas">
                <DownloadButton
                  win={{ href: a.winSetup?.url || '/download', label: 'Windows', size: mb(a.winSetup?.size) }}
                  mac={{ href: a.macArm?.url || '/download', label: 'Mac', size: mb(a.macArm?.size) }}
                />
                <Link href="/servidor-proprio" className="btn-ghost">Use o seu servidor</Link>
              </div>
              <ul className="hero-facts">
                <li><IconShield />Todo o tráfego com criptografia de ponta a ponta</li>
                <li><IconTag />Gratuito para uso pessoal e empresarial</li>
                <li><IconCode />Código-fonte aberto (MIT)</li>
              </ul>
            </div>
            <div className="hero-art">
              <div className="hero-stack">
                <SessionMockup />
                <PermissionMockup />
              </div>
            </div>
          </div>

          <div className="platforms" aria-label="Sistemas disponíveis">
            <Link className="platform" href="/download#windows"><IconWindows />Windows<small>10 e 11, 64 bits</small></Link>
            <Link className="platform" href="/download#mac"><IconMac />macOS<small>chip Apple e Intel</small></Link>
            <Link className="platform" href="/servidor-proprio"><IconDocker />Servidor<small>Linux com Docker</small></Link>
          </div>
        </div>
      </section>

      {/* Recursos */}
      <section className="section" id="features">
        <div className="container">
          <div className="features-grid">
            <div className="feature reveal">
              <IconMonitor />
              <h3>Windows e macOS, nos dois sentidos</h3>
              <p>Um Windows controla um Mac e um Mac controla um Windows. O NexoDesk troca Ctrl e Command sozinho quando os sistemas são diferentes.</p>
            </div>
            <div className="feature reveal">
              <IconLock />
              <h3>Seguro e privado</h3>
              <p>Conexão direta e cifrada entre os computadores, incluindo tela, chat e transferência de arquivos. O servidor não vê a sessão.</p>
            </div>
            <div className="feature reveal">
              <IconCode />
              <h3>Gratuito e código aberto</h3>
              <p>Sem limite de tempo, sem conta e sem anúncios. O código está no GitHub sob a licença MIT, e contribuições são bem-vindas.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Permissões */}
      <section className="section tint" id="permissoes">
        <div className="container">
          <div className="section-head reveal">
            <span className="eyebrow">Controle de verdade</span>
            <h2>Quem é acessado decide o que liberar</h2>
            <p>
              Cada pedido de acesso abre um painel com uma chave por permissão. Dá para aceitar só a visualização da tela, liberar o mouse depois e cortar a transferência de arquivos no meio da sessão. Quem acessa vê na hora o que mudou.
            </p>
          </div>
          <ul className="checks reveal">
            <li><IconCheck />Controlar mouse e teclado</li>
            <li><IconCheck />Ouvir o som do computador (Windows)</li>
            <li><IconCheck />Área de transferência sincronizada nos dois sentidos</li>
            <li><IconCheck />Enviar, navegar e baixar arquivos</li>
            <li><IconCheck />Chat durante a sessão</li>
            <li><IconCheck />Gravar a sessão em vídeo</li>
            <li><IconCheck />Acesso não supervisionado com senha e bloqueio após 5 erros</li>
            <li><IconCheck />Lista de IDs autorizados a pedir acesso</li>
          </ul>
          <div className="section-cta">
            <Link href="/seguranca" className="btn-primary">Como a segurança funciona</Link>
            <Link href="/download" className="btn-ghost">Baixar grátis</Link>
          </div>
        </div>
      </section>

      {/* Servidor próprio */}
      <section className="section darker" id="servidor">
        <div className="container">
          <div className="section-head reveal">
            <span className="eyebrow">Servidor próprio</span>
            <h2>Rode o NexoDesk no seu servidor</h2>
            <p>
              O servidor de IDs é pequeno e roda em qualquer VPS com Docker. Coloque o endereço dele no aplicativo e os seus computadores se encontram sem passar por servidores de terceiros.
            </p>
          </div>
          <ul className="checks reveal">
            <li><IconCheck />Um comando para subir com Docker Compose</li>
            <li><IconCheck />TURN (coturn) incluso para redes que bloqueiam conexão direta</li>
            <li><IconCheck />Credenciais TURN temporárias, geradas por computador</li>
            <li><IconCheck />Controle de quem pode usar cada ID</li>
          </ul>
          <div className="showcase reveal"><AppMockup /></div>
          <div className="section-cta">
            <Link href="/servidor-proprio" className="btn-primary">Ver o passo a passo</Link>
            <a href={SITE.repoUrl} className="btn-ghost" target="_blank" rel="noopener noreferrer">Código no GitHub</a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section" id="faq">
        <div className="container">
          <div className="section-head reveal">
            <h2>Perguntas frequentes</h2>
          </div>
          <Faq items={FAQ} />
        </div>
      </section>

      {/* Contato */}
      <section className="section tint" id="contato">
        <div className="container">
          <div className="contact-card reveal">
            <div className="contact-side">
              <h2>Fale com a gente</h2>
              <p>As dúvidas, os erros e as sugestões ficam no GitHub, onde qualquer pessoa pode acompanhar a resposta.</p>
              <div className="contact-links">
                <a href={`${SITE.repoUrl}#readme`} target="_blank" rel="noopener noreferrer"><span><strong>Documentação</strong><small>Instalação, servidor e solução de problemas</small></span><IconChevron /></a>
                <a href={`${SITE.repoUrl}/issues`} target="_blank" rel="noopener noreferrer"><span><strong>Issues no GitHub</strong><small>Veja e acompanhe o que já foi relatado</small></span><IconChevron /></a>
                <a href={`${SITE.repoUrl}/security/advisories/new`} target="_blank" rel="noopener noreferrer"><span><strong>Reportar vulnerabilidade</strong><small>Canal privado para falhas de segurança</small></span><IconChevron /></a>
              </div>
            </div>
            <ContactForm />
          </div>
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    </>
  );
}
