import type { FaqItem } from '@/components/Faq';

export const FAQ: FaqItem[] = [
  {
    q: 'O que é o NexoDesk?',
    a: [
      'É um programa de acesso remoto para Windows e macOS. Cada computador recebe um ID de 9 dígitos. Com esse ID você vê a tela do outro computador, controla o mouse e o teclado, troca arquivos e conversa pelo chat.',
      'Serve para dar suporte a alguém da família ou a um cliente, acessar o computador do trabalho de casa ou ajudar um colega a configurar algo.',
    ],
  },
  {
    q: 'O NexoDesk é realmente gratuito?',
    a: [
      'Sim. O aplicativo é gratuito para uso pessoal e comercial, sem limite de tempo de sessão e sem plano pago escondido. O código é aberto, sob a licença MIT.',
      'O único custo possível é o seu próprio servidor, se você escolher hospedar um.',
    ],
  },
  {
    q: 'Quais são os principais recursos?',
    a: [
      'Ver e controlar a tela, transferência de arquivos nos dois sentidos (inclusive arrastando e soltando), navegação nas pastas do outro computador, área de transferência sincronizada, chat, gravação da sessão em vídeo, captura de imagem, troca de monitor, três modos de qualidade, atalhos de teclado e detecção de computadores na rede local.',
      'Para quem precisa entrar sem ninguém do outro lado, existe o acesso não supervisionado com senha.',
    ],
  },
  {
    q: 'Quem está do outro lado consegue ver e limitar o que eu faço?',
    a: [
      'Sim, e isso é central no NexoDesk. Quando alguém pede acesso, aparece uma janela com uma chave para cada permissão: controlar mouse e teclado, ouvir o som, área de transferência, arquivos, chat e gravação.',
      'Essas permissões podem ser mudadas a qualquer momento durante a sessão, e quem está acessando vê na barra de ferramentas o que está liberado. O botão Desconectar encerra tudo na hora.',
    ],
  },
  {
    q: 'Quão seguro é o NexoDesk?',
    a: [
      'A tela, o áudio, o mouse, o teclado e os arquivos trafegam direto entre os dois computadores por WebRTC, cifrados com DTLS-SRTP. O servidor de IDs só apresenta um computador ao outro e não consegue ver o conteúdo da sessão.',
      'A senha de acesso não supervisionado é guardada com scrypt e nunca é enviada pela rede: o computador prova que conhece a senha respondendo a um desafio que muda a cada tentativa. Depois de 5 erros, o acesso fica bloqueado por 10 minutos.',
    ],
  },
  {
    q: 'Onde os meus dados ficam guardados?',
    a: [
      'No seu computador. Favoritos, sessões recentes e configurações ficam em um arquivo local. O servidor de IDs guarda apenas o ID de cada computador e um resumo criptográfico da chave que prova que o ID é seu.',
      'Gravações e capturas de tela são salvas nas pastas Vídeos e Imagens de quem fez a gravação.',
    ],
  },
  {
    q: 'Preciso configurar meu roteador ou firewall?',
    a: [
      'Na maioria das redes, não. O NexoDesk tenta primeiro uma conexão direta entre os computadores. Quando a rede bloqueia (4G, CGNAT, firewall corporativo), a conexão passa por um servidor TURN, ainda cifrada de ponta a ponta.',
      'Se você hospeda o próprio servidor, o arquivo docker-compose do repositório já sobe o TURN junto.',
    ],
  },
  {
    q: 'Preciso de um servidor? Posso usar o meu?',
    a: [
      'Não é obrigatório: o aplicativo já vem conectado ao servidor público do NexoDesk e funciona em qualquer computador sem configurar nada.',
      'Se preferir que nada passe por servidores de terceiros, o servidor de IDs é um programa pequeno em Node.js que roda em qualquer VPS com Docker. Depois é só colocar o endereço em Configurações, Geral, Servidor de IDs, nos computadores que vão se conectar.',
    ],
  },
  {
    q: 'Funciona entre Windows e Mac?',
    a: [
      'Sim, nos dois sentidos. Um Windows controla um Mac e um Mac controla um Windows. Como as teclas Ctrl e Command ficam em lugares diferentes, o NexoDesk troca as duas automaticamente quando os sistemas são diferentes, e você pode desligar isso no menu de teclado.',
    ],
  },
  {
    q: 'O que o NexoDesk ainda não faz?',
    a: [
      'No Windows, não envia Ctrl+Alt+Del e não controla a tela de login nem a janela de permissão de administrador (UAC), porque isso exige um serviço do sistema que esta versão não instala. Para controlar janelas abertas como administrador, execute o NexoDesk como administrador.',
      'O som do computador só é transmitido quando o computador acessado é Windows. Ainda não há versões para Linux, Android ou iOS.',
    ],
  },
];
