import type { Metadata } from 'next';
import Link from 'next/link';
import { IconAlert, IconDownload, IconInfo, IconMac, IconWindows } from '@/components/Icons';
import { fmtDate, getRelease, mb, pick } from '@/lib/release';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Download grátis para Windows e macOS',
  description: 'Baixe o NexoDesk gratuitamente para Windows 10 e 11 ou macOS com chip Apple. Instalador, versão portátil e somas SHA-256.',
  alternates: { canonical: '/download' },
};

async function sums(url?: string): Promise<[string, string][]> {
  if (!url) return [];
  try {
    const r = await fetch(url, { next: { revalidate: 3600 } });
    if (!r.ok) return [];
    return (await r.text()).trim().split('\n').map((l) => l.trim().split(/\s+/)).filter((p) => p.length === 2).map(([h, n]) => [n, h]);
  } catch { return []; }
}

export default async function Download() {
  const release = await getRelease();
  const a = pick(release);
  const hashes = await sums(a.sums?.url);

  return (
    <>
      <section className="page-hero center" style={{ paddingBottom: 96 }}>
        <div className="container">
          <span className="eyebrow">Versão {release.version} · {fmtDate(release.date)}</span>
          <h1>Baixe o NexoDesk grátis</h1>
          <p>Instale nos dois computadores, digite o ID de um no outro e pronto. Sem cadastro, sem limite de tempo.</p>
        </div>
      </section>

      <div className="container">
        <div className="dl-grid">
          <article className="dl-card" id="windows">
            <header>
              <IconWindows />
              <div><h2>Windows</h2><small>Windows 10 e 11, 64 bits</small></div>
            </header>
            {a.winSetup && (
              <a className="btn-primary" href={a.winSetup.url}><IconDownload width={20} height={20} />Baixar instalador ({mb(a.winSetup.size)})</a>
            )}
            {a.winPortable && (
              <a className="btn-ghost" href={a.winPortable.url}>Versão portátil, sem instalar ({mb(a.winPortable.size)})</a>
            )}
            <h3>Primeira abertura</h3>
            <ol>
              <li>Abra o arquivo baixado.</li>
              <li>Se aparecer &quot;O Windows protegeu o computador&quot;, clique em <strong>Mais informações</strong> e depois em <strong>Executar assim mesmo</strong>. O aviso aparece porque o instalador ainda não tem certificado de assinatura pago.</li>
              <li>Escolha a pasta e conclua a instalação. O NexoDesk abre com o seu ID na tela.</li>
            </ol>
            <p className="meta">Para controlar janelas abertas como administrador, clique com o botão direito no NexoDesk e escolha &quot;Executar como administrador&quot;.</p>
          </article>

          <article className="dl-card" id="mac">
            <header>
              <IconMac />
              <div><h2>macOS</h2><small>macOS 12 ou mais novo, chip Apple ou Intel</small></div>
            </header>
            {a.macArm && (
              <a className="btn-primary" href={a.macArm.url}><IconDownload width={20} height={20} />Mac com chip Apple ({mb(a.macArm.size)})</a>
            )}
            {a.macIntel
              ? <a className="btn-ghost" href={a.macIntel.url}>Mac com processador Intel ({mb(a.macIntel.size)})</a>
              : <p className="meta">Mac com processador Intel: em breve. Enquanto isso, é possível gerar a versão a partir do código-fonte.</p>}
            <h3>Primeira abertura</h3>
            <ol>
              <li>Abra o arquivo .zip e arraste o NexoDesk para a pasta Aplicativos.</li>
              <li>Abra o NexoDesk. Se o macOS bloquear, vá em <strong>Ajustes do Sistema, Privacidade e Segurança</strong> e clique em <strong>Abrir mesmo assim</strong>.</li>
              <li>Para ser acessado, ative o NexoDesk em <strong>Gravação de Tela</strong> e em <strong>Acessibilidade</strong>, na mesma tela de Privacidade e Segurança. Depois feche e abra o app.</li>
            </ol>
          </article>
        </div>

        <div className="prose" style={{ paddingTop: 56 }}>
          <div className="callout"><IconInfo /><div>O NexoDesk já vem conectado ao servidor público: é só instalar nos dois computadores. Se você instalou a versão 1.0.0 e aparece &quot;Sem conexão com o servidor de IDs&quot;, instale esta versão por cima. Para usar um servidor seu, veja <Link href="/servidor-proprio">Servidor próprio</Link>.</div></div>

          <h2>Como conectar</h2>
          <div className="steps">
            <div className="step"><div><h3>Instale nos dois computadores</h3><p>Cada um recebe um ID de 9 dígitos, mostrado em destaque na tela inicial.</p></div></div>
            <div className="step"><div><h3>Digite o ID do outro computador</h3><p>Na barra do topo, digite o ID e clique na seta. Você também pode salvar o computador nos favoritos com um apelido.</p></div></div>
            <div className="step"><div><h3>O outro lado aceita e escolhe as permissões</h3><p>Aparece um painel com uma chave para cada permissão. Ao clicar em Aceitar, a sessão começa. Com acesso não supervisionado, basta digitar a senha.</p></div></div>
          </div>

          <h2>Verifique a integridade</h2>
          <p>Compare a soma SHA-256 do arquivo baixado com a tabela abaixo. No Mac, use <code>shasum -a 256 arquivo</code>. No Windows, <code>certutil -hashfile arquivo SHA256</code>.</p>
          {hashes.length > 0 ? (
            <div className="table-wrap" style={{ marginTop: 18 }}>
              <table className="table">
                <thead><tr><th>Arquivo</th><th>SHA-256</th></tr></thead>
                <tbody>{hashes.map(([n, h]) => <tr key={n}><td>{n}</td><td><code>{h}</code></td></tr>)}</tbody>
              </table>
            </div>
          ) : (
            <div className="callout warn" style={{ marginTop: 18 }}><IconAlert /><div>Não foi possível carregar as somas agora. Elas estão no arquivo SHA256SUMS.txt da <a href={release.url}>página da versão</a>.</div></div>
          )}

          <h2>Outras versões</h2>
          <p>Todas as versões anteriores, com notas de alteração, ficam na <a href={`${SITE.repoUrl}/releases`} target="_blank" rel="noopener noreferrer">página de releases do GitHub</a>. O que mudou em cada uma está no <Link href="/changelog">registro de alterações</Link>.</p>
        </div>
      </div>
    </>
  );
}
