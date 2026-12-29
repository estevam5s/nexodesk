import type { Metadata } from 'next';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Política de Privacidade',
  description: 'Quais dados o site e o aplicativo NexoDesk tratam, e por quê.',
  alternates: { canonical: '/privacidade' },
};

export default function Privacidade() {
  return (
    <>
      <section className="page-hero"><div className="container"><h1>Política de Privacidade</h1><p>Escrita para ser lida. Em resumo: o site não usa cookies nem identifica quem visita, e o aplicativo guarda os seus dados no seu computador.</p></div></section>
      <article className="prose">
        <p className="updated">Atualizada em 29 de dezembro de 2026.</p>

        <h2>1. Este site</h2>
        <p>O site não usa cookies e não exibe anúncios. A medição de audiência é própria e conta páginas vistas, cliques, tempo de tela, aparelho, site de origem e país, estado e cidade aproximados. O IP é usado só na hora para achar a região e não é guardado. Esses números somem depois de 180 dias, e o sinal Global Privacy Control do navegador desliga a medição. A hospedagem (Vercel) registra dados técnicos de acesso, como endereço IP e navegador, para segurança e funcionamento, conforme a política da própria Vercel.</p>
        <p>O formulário de contato não envia nada para nós: ele abre uma issue pública no GitHub com o texto que você escreveu, e a publicação acontece na sua conta do GitHub, sob as regras do GitHub.</p>
        <p>Conversa do chat: o que você escrever, os arquivos que mandar e o e-mail, se você deixar. Serve para responder e retomar o assunto, e fica no servidor de atendimento do responsável (Chatwoot, na Contabo). Não mande senha nem documento. Se você mandar mensagem no chat, o navegador guarda o código da conversa, para você continuar de onde parou. Sem mensagem, nada é guardado pelo chat.</p>

        <h2>2. O aplicativo</h2>
        <ul>
          <li><strong>No seu computador:</strong> ID, nome do computador, configurações, favoritos, sessões recentes e, se você pedir, a senha lembrada (guardada cifrada pelo sistema operacional).</li>
          <li><strong>No servidor de IDs:</strong> o ID e o SHA-256 da chave secreta do computador, para impedir que outro computador use o mesmo ID. Nome e sistema operacional ficam só na memória enquanto o computador está conectado.</li>
          <li><strong>Durante a sessão:</strong> tela, áudio, mouse, teclado, chat e arquivos vão direto entre os dois computadores, cifrados. O servidor não recebe esse conteúdo.</li>
          <li><strong>Gravações e capturas:</strong> ficam apenas no computador de quem gravou.</li>
        </ul>

        <h2>3. Endereço IP</h2>
        <p>Para criar a conexão direta, os dois computadores trocam endereços de rede. Isso significa que o computador do outro lado pode ver o seu endereço IP, como acontece em qualquer chamada de vídeo. O servidor de IDs também vê o IP de quem se conecta a ele.</p>

        <h2>4. Servidor público e servidor próprio</h2>
        <p>Por padrão, o aplicativo usa o servidor público do NexoDesk, que guarda apenas o que está descrito no item 2 e mantém registros técnicos de conexão (data, ID e endereço IP) para segurança, em arquivos de tamanho limitado que são sobrescritos automaticamente. Se você usa um servidor de IDs hospedado por outra pessoa ou empresa, quem opera esse servidor é responsável pelos dados tratados nele.</p>

        <h2>5. Seus direitos (LGPD)</h2>
        <p>Você pode apagar todos os dados do aplicativo removendo o NexoDesk e a pasta de configuração dele. Para pedir a remoção do seu ID do servidor oficial, ou para qualquer dúvida sobre dados pessoais, abra uma solicitação no <a href={`${SITE.repoUrl}/issues`} target="_blank" rel="noopener noreferrer">GitHub</a> sem incluir informações pessoais no texto.</p>

        <h2>6. Mudanças</h2>
        <p>Alterações nesta política ficam registradas no histórico do repositório do site, com data.</p>
      </article>
    </>
  );
}
