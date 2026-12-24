import type { Metadata } from 'next';
import { IconAlert, IconInfo } from '@/components/Icons';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Servidor próprio',
  description: 'Hospede o servidor de IDs do NexoDesk na sua VPS com Docker, com TURN incluso para redes que bloqueiam conexão direta.',
  alternates: { canonical: '/servidor-proprio' },
};

export default function ServidorProprio() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Servidor próprio</span>
          <h1>Hospede o NexoDesk no seu servidor</h1>
          <p>O servidor de IDs apresenta um computador ao outro e repassa a sinalização da conexão. Ele não recebe a tela nem os arquivos, então uma VPS pequena dá conta.</p>
        </div>
      </section>
      <article className="prose">
        <h2>O que você precisa</h2>
        <ul>
          <li>Uma VPS com Linux e Docker (1 vCPU e 1 GB de RAM são suficientes).</li>
          <li>Um domínio apontando para a VPS, para usar <code>wss://</code> com HTTPS.</li>
          <li>Portas liberadas: 443/tcp (ou 8787/tcp sem proxy), 3478/tcp e udp, e 49160 a 49200/udp para o TURN.</li>
        </ul>

        <div className="steps" style={{ marginTop: 36 }}>
          <div className="step"><div>
            <h3>Baixe o código</h3>
            <pre className="code">{`git clone ${SITE.repoUrl}.git
cd nexodesk/server`}</pre>
          </div></div>
          <div className="step"><div>
            <h3>Configure o segredo do TURN e o domínio</h3>
            <p>No arquivo <code>docker-compose.yml</code>, troque <code>TROQUE_POR_UM_SEGREDO_LONGO</code> (aparece duas vezes) por um valor aleatório e <code>SEU_DOMINIO</code> pelo seu domínio.</p>
            <pre className="code">{`# gera um segredo forte
openssl rand -hex 32`}</pre>
          </div></div>
          <div className="step"><div>
            <h3>Suba os serviços</h3>
            <pre className="code">{`docker compose up -d --build
curl http://localhost:8787/health
`}<span className="c">{`# {"ok":true,"version":"1.0.0","online":0,"sessions":0}`}</span></pre>
          </div></div>
          <div className="step"><div>
            <h3>Coloque HTTPS na frente</h3>
            <p>Use o proxy que você já tem (Traefik, Caddy, Nginx ou EasyPanel) para publicar a porta 8787 em <code>https://seu-dominio</code>. WebSocket precisa estar habilitado no proxy.</p>
          </div></div>
          <div className="step"><div>
            <h3>Aponte os aplicativos</h3>
            <p>Em cada computador, abra <strong>Configurações, Geral, Servidor de IDs</strong> e coloque <code>wss://seu-dominio</code>. O ponto verde ao lado da barra de ID indica que conectou.</p>
          </div></div>
        </div>

        <h2>Variáveis de ambiente</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Variável</th><th>Padrão</th><th>Para que serve</th></tr></thead>
            <tbody>
              <tr><td><code>PORT</code></td><td>8787</td><td>Porta HTTP e WebSocket.</td></tr>
              <tr><td><code>DATA_DIR</code></td><td>/data</td><td>Onde fica o registro de IDs (ids.json).</td></tr>
              <tr><td><code>STUN_URLS</code></td><td>STUN público</td><td>Servidores STUN, separados por vírgula.</td></tr>
              <tr><td><code>TURN_URLS</code></td><td>vazio</td><td>Endereços do TURN, separados por vírgula.</td></tr>
              <tr><td><code>TURN_SECRET</code></td><td>vazio</td><td>Segredo compartilhado com o coturn (use-auth-secret).</td></tr>
              <tr><td><code>TURN_TTL</code></td><td>43200</td><td>Validade, em segundos, das credenciais TURN geradas.</td></tr>
            </tbody>
          </table>
        </div>

        <h2>O que o servidor guarda</h2>
        <p>Apenas o ID de cada computador e o SHA-256 da chave secreta que prova que o ID pertence a ele. Assim, ninguém consegue se passar por outro computador usando o mesmo ID. Sessões em andamento ficam só na memória.</p>

        <div className="callout" style={{ marginTop: 24 }}><IconInfo /><div>O servidor limita mensagens por conexão e pedidos de acesso por minuto, e encerra conexões inativas a cada 25 segundos.</div></div>
        <div className="callout warn" style={{ marginTop: 12 }}><IconAlert /><div>Sem TURN, computadores em 4G, CGNAT ou atrás de firewall corporativo podem não conseguir se conectar. Mantenha o coturn ligado em produção.</div></div>
      </article>
    </>
  );
}
