/** Documentos legais NexoDesk. Texto simples; [nome](endereço) vira link e `isto` vira código.
 *  Só descreve o que o sistema faz hoje: mudou o sistema, mude aqui. Revise com um advogado antes de vender o serviço. */
export type Secao = { h: string; p?: string[]; l?: string[] };
export type DocLegal = { slug: string; titulo: string; resumo: string; endereco?: string; secoes?: Secao[] };
export const LEGAL_DATA = "29 de dezembro de 2026";
export const LEGAL_ISO = "2026-12-25";
export const LEGAL: DocLegal[] = [
  {
    slug: "termos",
    titulo: "Termos de Uso",
    resumo: "O que você pode e não pode fazer, e o que esperar do sistema.",
    endereco: "/termos"
  },
  {
    slug: "privacidade",
    titulo: "Política de Privacidade",
    resumo: "Quais dados são tratados, para quê e com quem.",
    endereco: "/privacidade"
  },
  {
    slug: "cookies",
    titulo: "Política de Cookies",
    resumo: "O que fica guardado no seu navegador.",
    secoes: [
      {
        h: "1. Visitando o site",
        p: [
          "As páginas públicas não gravam cookie. Por isso não há aviso pedindo permissão.",
          "Se você mandar mensagem no chat, o navegador guarda o código da conversa, para você continuar de onde parou. Sem mensagem, nada é guardado pelo chat.",
          "Medição de audiência própria, sem cookie: página vista, cliques contados, tempo de tela, site de origem, tipo de aparelho e país, estado e cidade aproximados. O endereço IP é usado só na hora para achar a região e não é guardado; o código que evita contar a mesma pessoa duas vezes muda todo dia. O que você digita não é lido, e o sinal de privacidade do navegador (Global Privacy Control) desliga a medição."
        ]
      },
      {
        h: "2. No programa",
        p: [
          "O programa não usa cookies. As preferências ficam na pasta de configuração, no seu computador."
        ]
      },
      {
        h: "3. Como apagar",
        p: [
          "Limpe os dados do site nas configurações do navegador."
        ]
      }
    ]
  },
  {
    slug: "lgpd",
    titulo: "LGPD: como cumprimos",
    resumo: "Como a Lei Geral de Proteção de Dados é seguida na prática.",
    secoes: [
      {
        h: "1. Papéis",
        p: [
          "O responsável pelo NexoDesk é Estevam Souza, desenvolvedor, pessoa física, no Brasil. Fale por aqui: [formulário de contato](https://www.estevamsouza.com.br/contact).",
          "Para o servidor público de IDs e para o site, ele é o controlador. Quem hospeda o próprio servidor passa a ser o controlador dos dados que passam por ele."
        ]
      },
      {
        h: "2. Princípios na prática",
        l: [
          "Necessidade: o servidor não recebe a tela, o som nem os arquivos da sessão.",
          "Transparência: estas páginas dizem o que é tratado e onde fica.",
          "Segurança: medidas descritas na [Política de Segurança da Informação](/legal/seguranca-informacao).",
          "Prevenção: a medição de audiência foi feita sem cookie e sem guardar IP."
        ]
      },
      {
        h: "3. Bases legais usadas",
        l: [
          "Legítimo interesse: segurança, auditoria e medição de audiência.",
          "Obrigação legal: guarda dos registros de acesso (Marco Civil da Internet).",
          "Execução do serviço pedido: ligar um computador ao outro."
        ]
      },
      {
        h: "4. Fornecedores que tratam dados",
        l: [
          "Vercel, Estados Unidos: hospedagem do site e registro técnico dos acessos.",
          "Contabo, empresa alemã: servidor de IDs e de retransmissão, fora do Brasil (Europa).",
          "GitHub, Estados Unidos: código, instaladores e contato por issue."
        ]
      },
      {
        h: "5. Encarregado e pedidos",
        p: [
          "Estevam Souza recebe os pedidos sobre dados pessoais pelo [formulário de contato](https://www.estevamsouza.com.br/contact). Diga qual sistema e qual pedido; não mande senha nem documento na primeira mensagem.",
          "A resposta sai em até 15 dias."
        ]
      },
      {
        h: "6. Incidente",
        p: [
          "Se um incidente puder causar risco ou dano relevante, a ANPD e as pessoas afetadas são avisadas em até 3 dias úteis, como pede a Resolução CD/ANPD nº 15/2024."
        ]
      }
    ]
  },
  {
    slug: "licenca",
    titulo: "Licença de Uso do Software",
    resumo: "O que a licença permite.",
    endereco: "/licenca"
  },
  {
    slug: "dados",
    titulo: "Acordo de Tratamento de Dados",
    resumo: "Regras para quando o sistema tratar dados em nome de outra pessoa ou empresa.",
    secoes: [
      {
        h: "1. Quando vale",
        p: [
          "Vale quando uma empresa usa o servidor público de IDs para atender os clientes dela. Quem hospeda o próprio servidor não depende deste acordo."
        ]
      },
      {
        h: "2. Papéis",
        p: [
          "O cliente é o controlador: decide quais dados entram e por quê. Estevam Souza é o operador: trata os dados só para prestar o serviço e seguindo as instruções do cliente (LGPD, art. 39)."
        ]
      },
      {
        h: "3. Obrigações do operador",
        l: [
          "Usar os dados só para a finalidade combinada.",
          "Manter sigilo e dar acesso só a quem precisa.",
          "Aplicar as medidas da [Política de Segurança da Informação](/legal/seguranca-informacao).",
          "Avisar o cliente em até 48 horas depois de confirmar um incidente com os dados dele.",
          "Ajudar o cliente a responder pedidos de titulares e da ANPD."
        ]
      },
      {
        h: "4. Suboperadores",
        l: [
          "Vercel, Estados Unidos: hospedagem do site e registro técnico dos acessos.",
          "Contabo, empresa alemã: servidor de IDs e de retransmissão, fora do Brasil (Europa).",
          "GitHub, Estados Unidos: código, instaladores e contato por issue."
        ],
        p: [
          "Um fornecedor novo é informado nesta página antes de começar a tratar dados do cliente."
        ]
      },
      {
        h: "5. Obrigações do cliente",
        p: [
          "Ter base legal para os dados, informar as pessoas e não enviar dado sensível que o serviço não peça."
        ]
      },
      {
        h: "6. Fim do serviço",
        p: [
          "Os dados do cliente são devolvidos ou apagados em até 30 dias, salvo o que a lei mandar guardar."
        ]
      }
    ]
  },
  {
    slug: "retencao",
    titulo: "Política de Retenção e Descarte de Dados",
    resumo: "Por quanto tempo cada dado fica e como é apagado.",
    secoes: [
      {
        h: "1. Prazos",
        l: [
          "Mensagens do chat: até serem apagadas pelo responsável ou a pedido.",
          "Dados do programa: no seu computador, até você remover o programa e a pasta de configuração.",
          "ID e resumo da chave no servidor: enquanto o ID existir ou até o pedido de remoção.",
          "Registro de conexão (data, ID e IP): arquivos de tamanho limitado, sobrescritos sozinhos.",
          "Medição de audiência do site: 180 dias, apagada sozinha depois disso."
        ]
      },
      {
        h: "2. Como é apagado",
        p: [
          "No seu computador, removendo o programa e a pasta de configuração. No servidor, a pedido, com a exclusão do ID."
        ]
      },
      {
        h: "3. Quando não apagamos na hora",
        p: [
          "Quando a lei manda guardar (registros de acesso, por 6 meses) ou quando o dado é prova em uma disputa."
        ]
      },
      {
        h: "4. Como pedir",
        p: [
          "Pelo [formulário de contato](https://www.estevamsouza.com.br/contact), com resposta em até 15 dias."
        ]
      }
    ]
  },
  {
    slug: "sla",
    titulo: "Acordo de Nível de Serviço (SLA)",
    resumo: "O que esperar de disponibilidade e atendimento.",
    secoes: [
      {
        h: "1. O que este acordo cobre",
        p: [
          "O site e o servidor público de IDs do NexoDesk. Como é gratuito, não existe porcentagem de disponibilidade prometida nem crédito por parada."
        ]
      },
      {
        h: "2. Objetivo",
        p: [
          "Manter no ar o dia todo e corrigir parada assim que ela for vista. É um objetivo, não uma garantia.",
          "O programa funciona com servidor próprio. Se você não pode depender do servidor público, hospede o seu."
        ]
      },
      {
        h: "3. Atendimento",
        l: [
          "Falha de segurança ou suspeita de vazamento: tratada antes de tudo.",
          "Sistema fora do ar: correção no mesmo dia, sempre que possível.",
          "Defeito que não impede o uso e sugestão: sem prazo fixo."
        ],
        p: [
          "Canal: [formulário de contato](https://www.estevamsouza.com.br/contact)."
        ]
      },
      {
        h: "4. Manutenção",
        p: [
          "Uma atualização pode deixar o sistema fora do ar por alguns segundos, sem aviso."
        ]
      },
      {
        h: "5. Fora deste acordo",
        p: [
          "Internet de quem acessa e parada de fornecedores: Vercel, Contabo, GitHub."
        ]
      },
      {
        h: "6. Prazos contratados",
        p: [
          "Quem precisar de prazo garantido precisa de um contrato próprio, por escrito."
        ]
      }
    ]
  },
  {
    slug: "seguranca-informacao",
    titulo: "Política de Segurança da Informação",
    resumo: "Como o sistema e os dados são protegidos.",
    secoes: [
      {
        h: "1. Objetivo",
        p: [
          "Proteger a confidencialidade, a integridade e a disponibilidade das informações, com medidas proporcionais ao risco de cada dado."
        ]
      },
      {
        h: "2. Medidas em vigor",
        l: [
          "Sessão por WebRTC com DTLS-SRTP, com chaves novas a cada conexão. Na retransmissão, o conteúdo continua cifrado.",
          "A senha do acesso sem supervisão vira um scrypt no computador acessado e não é enviada na conexão.",
          "Cinco senhas erradas em 10 minutos bloqueiam o acesso com senha por 10 minutos.",
          "Quem é acessado escolhe o que liberar e pode encerrar a qualquer momento.",
          "O ID é preso a uma chave secreta: outro computador não consegue usá-lo."
        ]
      },
      {
        h: "3. Acesso",
        p: [
          "Cada pessoa tem só o acesso de que precisa. Entrada no servidor apenas por chave, sem senha.",
          "Senhas e chaves não ficam no código nem no navegador."
        ]
      },
      {
        h: "4. Mudanças no sistema",
        p: [
          "O código fica em repositório com histórico. A versão anterior é mantida para voltar atrás se uma atualização falhar."
        ]
      },
      {
        h: "5. Incidentes",
        l: [
          "Conter: tirar o acesso e trocar as chaves afetadas.",
          "Investigar pelos registros disponíveis.",
          "Corrigir e registrar a causa.",
          "Avisar a ANPD e as pessoas afetadas quando houver risco ou dano relevante."
        ]
      },
      {
        h: "6. Achou uma falha?",
        p: [
          "Use o [canal privado de segurança no GitHub](https://github.com/estevam5s/nexodesk/security/advisories/new)."
        ]
      },
      {
        h: "7. Revisão",
        p: [
          "Esta política é revista uma vez por ano e depois de qualquer incidente relevante."
        ]
      }
    ]
  }
];
export const enderecoLegal = (d: DocLegal) => d.endereco ?? `/legal/${d.slug}`;
export const docLegal = (slug: string) => LEGAL.find((d) => d.slug === slug && d.secoes);
