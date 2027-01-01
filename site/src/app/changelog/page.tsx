import type { Metadata } from 'next';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Registro de alterações',
  description: 'Tudo o que mudou em cada versão do NexoDesk.',
  alternates: { canonical: '/changelog' },
};

const RELEASES = [
  {
    v: '1.2.0',
    date: '1º de janeiro de 2027',
    groups: [
      ['Imagem', [
        'A tela chega no tamanho inteiro. Antes, quando a rede apertava, ela era encolhida e o texto ficava borrado. Agora, com rede fraca, caem os quadros por segundo e o texto continua nítido.',
        'Codec AV1, que tem ferramentas próprias para texto e janelas. Em teste com 1 Mbit/s, ele foi o que mais preservou a nitidez entre os quatro medidos.',
        'Se o processador não acompanhar, a sessão troca sozinha para um codec feito pela placa de vídeo, sem cair.',
        'Alta qualidade passa a ser o padrão, com até 40 Mbit/s e telas de até 5120 pixels de largura. O modo Melhor velocidade continua no menu.',
      ]],
    ] as [string, string[]][],
  },
  {
    v: '1.1.0',
    date: '29 de dezembro de 2026',
    groups: [
      ['Conexão', [
        'A sessão não cai mais quando a rede oscila ou troca de Wi-Fi para 4G: a última imagem fica na tela, com o aviso, e a conexão volta sozinha em até 90 segundos.',
        'Uma falha no servidor de IDs não derruba quem já está conectado, porque a tela vai direto de um computador ao outro.',
        'Quando a conexão direta é bloqueada, há um caminho pela porta 443, a mesma dos sites, para redes de empresa que fecham as outras.',
        'O computador volta a ficar disponível logo depois de acordar ou de mudar de rede.',
        'Corrigido: aplicativo aberto há mais de 12 horas não conseguia mais usar o servidor intermediário.',
      ]],
      ['Imagem', [
        'A imagem se ajusta à rede: em conexão fraca perde largura e quadros aos poucos, em vez de travar, e volta ao normal quando a rede melhora.',
        'O modo Melhor qualidade vai até 30 Mbit/s e mantém o texto nítido, reduzindo os quadros antes da nitidez.',
        'Em teste com rede de 1,5 Mbit/s e tela cheia em movimento, passou de 1 para cerca de 20 quadros por segundo.',
        'A tela do computador acessado não apaga durante a sessão, e a transmissão recomeça sozinha se um monitor for desligado ou mudar de resolução.',
      ]],
      ['Segurança', [
        'Quando a rede cai, as teclas e os botões do mouse são soltos no computador acessado.',
      ]],
    ] as [string, string[]][],
  },
  {
    v: '1.0.2',
    date: '5 de dezembro de 2026',
    groups: [
      ['Desempenho', [
        'Mouse mais rápido: o movimento vai por um canal que não espera reenvio de pacote perdido, então o cursor não trava quando a rede oscila.',
        'Buffer de vídeo reduzido ao mínimo no computador que acessa (cerca de 22 ms, antes 50 a 150 ms).',
        'macOS: o mouse de quem está no computador acessado não fica mais parado 0,25 s depois de cada movimento remoto.',
      ]],
      ['Imagem', [
        'Codificação na placa de vídeo (H.265, depois H.264): de cerca de 32 para 57 quadros por segundo nos testes.',
        'Imagem nítida desde o primeiro segundo, com taxa inicial de 6 Mbit/s e até 20 Mbit/s no modo Melhor qualidade.',
        'Telas Retina e 4K mantêm 60 quadros por segundo com limite de largura por modo de qualidade.',
      ]],
      ['Novidades', [
        'Versão para Mac com processador Intel.',
        'Aviso quando a rede bloqueia a conexão direta e a sessão passa pelo servidor intermediário.',
      ]],
    ] as [string, string[]][],
  },
  {
    v: '1.0.1',
    date: '5 de dezembro de 2026',
    groups: [
      ['Conexão', [
        'O aplicativo agora usa o servidor público do NexoDesk por padrão e funciona em qualquer computador sem configuração.',
        'Quem estava com o endereço antigo (ws://127.0.0.1:8787) passa para o servidor público automaticamente ao atualizar.',
        'Servidor TURN no ar para redes que bloqueiam conexão direta, como 4G, CGNAT e firewall de empresa.',
      ]],
      ['Visual', [
        'Novo logo e novo ícone do aplicativo, com a cor da marca em azul.',
      ]],
      ['Correções', [
        'Windows: o ícone da bandeja e da janela não aparecia, e o executável mostrava o ícone genérico.',
      ]],
    ] as [string, string[]][],
  },
  {
    v: '1.0.0',
    date: '5 de dezembro de 2026',
    groups: [
      ['Sessão remota', [
        'Visualização e controle de outro computador pelo ID de 9 dígitos, entre Windows e macOS.',
        'Vídeo por WebRTC com H.264 por padrão e três modos de qualidade.',
        'Troca de monitor, ajuste à janela, tamanho original e tela cheia.',
        'Atalhos de teclado (Alt+Tab, Win, Ctrl+Shift+Esc, Command+Espaço e outros) e troca automática de Ctrl e Command.',
        'Estatísticas de conexão: resolução, quadros por segundo, taxa, latência, codec e rota.',
      ]],
      ['Permissões', [
        'Painel de pedido de acesso com uma chave por permissão.',
        'Permissões alteráveis durante a sessão, com aviso para quem está acessando.',
        'Acesso não supervisionado com senha (scrypt e desafio), opção de lembrar a senha e bloqueio após 5 erros.',
        'Lista de IDs autorizados.',
      ]],
      ['Arquivos e comunicação', [
        'Navegação nas pastas do outro computador, download e envio de arquivos, inclusive arrastando e soltando.',
        'Chat, área de transferência sincronizada, captura de imagem e gravação em vídeo.',
      ]],
      ['Aplicativo', [
        'Favoritos com apelido, sessões recentes com status online e detecção na rede local.',
        'Bandeja do sistema, iniciar com o sistema e link de convite nexodesk://.',
        'Tela de permissões do sistema (Gravação de Tela e Acessibilidade no macOS).',
        'Servidor de IDs com Docker e suporte a TURN.',
      ]],
    ] as [string, string[]][],
  },
];

export default function Changelog() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Novidades</span>
          <h1>Registro de alterações</h1>
          <p>O que mudou em cada versão. Os arquivos de todas as versões ficam na <a href={`${SITE.repoUrl}/releases`} target="_blank" rel="noopener noreferrer">página de releases</a>.</p>
        </div>
      </section>
      <div className="container" style={{ maxWidth: 980, paddingBottom: 72 }}>
        {RELEASES.map((r) => (
          <section className="release" key={r.v} id={`v${r.v}`}>
            <aside><strong>{r.v}</strong><span>{r.date}</span></aside>
            <div>
              {r.groups.map(([title, items]) => (
                <div key={title}><h3>{title}</h3><ul>{items.map((i) => <li key={i}>{i}</li>)}</ul></div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
