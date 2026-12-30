<div align="center">

<img src="build/icon.png" alt="NexoDesk" width="96" />

# NexoDesk

**Acesso remoto gratuito entre Windows e macOS, com servidor de IDs próprio.**

A tela, o áudio, o mouse, o teclado e os arquivos vão direto de um computador ao outro por WebRTC, cifrados com
DTLS-SRTP. O servidor só apresenta um computador ao outro e nunca vê o conteúdo da sessão.

[![Release](https://img.shields.io/github/v/release/estevam5s/nexodesk?style=for-the-badge&label=vers%C3%A3o&color=0F766E)](https://github.com/estevam5s/nexodesk/releases/latest)
![Electron](https://img.shields.io/badge/Electron-42-47848F?style=for-the-badge&logo=electron&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-P2P-333333?style=for-the-badge&logo=webrtc&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-10%2F11-0078D4?style=for-the-badge&logo=windows&logoColor=white)
![macOS](https://img.shields.io/badge/macOS-arm64%20%7C%20x64-000000?style=for-the-badge&logo=apple&logoColor=white)
![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-3DA639?style=for-the-badge)

[Baixar](https://github.com/estevam5s/nexodesk/releases/latest) · [Site](https://desk.sysresearch.com.br) · [Funcionalidades](#funcionalidades) · [Como funciona](#como-funciona) · [Segurança](#segurança) · [Desenvolvimento](#desenvolvimento) · [Servidor próprio](#servidor-próprio)

</div>

---

## Baixar

| Sistema | Arquivo |
|---|---|
| Windows (instalador) | `NexoDesk-Setup-<versão>-x64.exe` |
| Windows (portátil, sem instalar) | `NexoDesk-<versão>-portable-x64.exe` |
| macOS Apple Silicon | `NexoDesk-<versão>-mac-arm64.zip` |
| macOS Intel | `NexoDesk-<versão>-mac-x64.zip` |

Todos na [última versão](https://github.com/estevam5s/nexodesk/releases/latest), com `SHA256SUMS.txt` para conferir
o download (`shasum -a 256 -c SHA256SUMS.txt`).

Os instaladores não são assinados: no Windows, o SmartScreen pede **Mais informações → Executar assim mesmo**; no
macOS, abra a primeira vez com **clique direito → Abrir**.

## Funcionalidades

**Conexão**
- ID de 9 dígitos por computador e convite por link `nexodesk://ID`.
- Pedido de acesso com **escolha de permissões**: mouse e teclado, áudio (Windows), área de transferência, arquivos,
  chat e gravação. As permissões mudam durante a sessão e quem acessa vê na barra o que está liberado.
- **Acesso não supervisionado** com senha, opção "lembrar senha" (guardada cifrada pelo sistema) e bloqueio de 10 minutos depois de
  5 erros.
- Lista de IDs permitidos, favoritos com apelido, sessões recentes com status online e detecção na rede local.

**Sessão**
- Ajuste à janela ou tamanho original, tela cheia, troca de monitor e 3 modos de qualidade.
- Atalhos enviados ao outro lado (Alt+Tab, Win, Ctrl+Shift+Esc, Cmd+Espaço) e troca Ctrl/Command entre sistemas.
- Captura de imagem, gravação em vídeo (`.webm`) e estatísticas: fps, taxa, latência, codec e rota (P2P ou TURN).
- Várias sessões ao mesmo tempo.

**Arquivos e conversa**
- Navegar nas pastas do outro computador, baixar e enviar (botão ou arrastar e soltar).
- Chat dentro da sessão.

**Sistema**
- Painel de permissões do sistema: Gravação de Tela e Acessibilidade no macOS, administrador no Windows.
- Ícone na bandeja e opção de iniciar com o sistema.

## Como funciona

```mermaid
sequenceDiagram
  participant A as Quem acessa
  participant S as Servidor de IDs (WebSocket)
  participant B as Computador acessado
  A->>S: register (ID 123 456 789)
  B->>S: register (ID 987 654 321)
  A->>S: connect 987654321
  S->>B: pedido de acesso
  B-->>S: aceita, com as permissões escolhidas
  S-->>A: aceito + servidores STUN/TURN
  A->>B: oferta e candidatos ICE (repassados pelo servidor)
  A<<->>B: WebRTC direto: vídeo, áudio, canais de dados (DTLS-SRTP)
```

| Peça | Onde | Papel |
|---|---|---|
| App desktop | `src/main` (processo principal) | Captura de tela, injeção de mouse e teclado (`koffi`: Win32 no Windows, CoreGraphics no macOS), arquivos, senha |
| Telas | `src/renderer/home`, `incoming`, `session` | Início, pedido de acesso recebido e janela da sessão |
| WebRTC | `src/renderer/shared/rtc.js` | Conexão, canais de dados (entrada, arquivos, chat) e estatísticas |
| Servidor de IDs | `server/server.js` | Registro, presença, pedido de conexão e repasse da sinalização; emite credenciais TURN temporárias |
| TURN | `coturn` (`server/docker-compose.yml`) | Retransmite quando a conexão direta é bloqueada (4G, CGNAT, firewall) |

O app usa por padrão o servidor público do projeto. Para trocar: **Configurações → Geral → Servidor de IDs**, ou a
variável `NEXODESK_SERVER` no build.

## Segurança

- **Conteúdo cifrado de ponta a ponta** pelo WebRTC (DTLS-SRTP). O servidor de IDs não recebe tela, áudio nem arquivos.
- **A senha nunca trafega.** O computador acessado guarda `scrypt(senha, sal)`; quem conecta recebe `{sal, nonce}` e
  devolve `HMAC(scrypt(senha, sal), nonce)`. A prova muda a cada tentativa e é comparada em tempo constante.
- **Bloqueio de 10 minutos** depois de 5 senhas erradas e **lista de IDs permitidos** para acesso não supervisionado.
- **Nada sem consentimento.** Fora do acesso não supervisionado, toda sessão precisa ser aceita na tela, com as
  permissões que a pessoa escolher.
- **Limites no servidor**: balde de 60 mensagens (40 por segundo de recarga) e 12 pedidos de conexão por minuto por socket.
- **TURN com credencial temporária** (`use-auth-secret` do coturn) e bloqueio de repasse para redes privadas.

## Permissões no macOS

**Ajustes do Sistema → Privacidade e Segurança**: ative o NexoDesk em **Gravação de Tela** (para ser visto) e
**Acessibilidade** (para ser controlado). Feche e abra o app depois. O painel de permissões do próprio app mostra o
que falta.

## Repositório

Tudo do NexoDesk fica aqui. O site morava em `estevam5s/nexodesk-site` e veio para `site/` com o histórico inteiro.

```
src/             o aplicativo (Electron)
  main/          processo principal: janelas, bandeja, sinalização, senha (auth.js), arquivos,
                 entrada (input/mac.js, input/win.js, keymap.js), permissões do sistema, rede local
  preload/       ponte segura entre o processo principal e as telas
  renderer/      telas (home, incoming, session) e o código WebRTC compartilhado
server/          servidor de IDs (Node + ws), Dockerfile e docker-compose com coturn
site/            site oficial (Next.js 16, sem biblioteca de interface)
testes/          testes da senha e do servidor de IDs, que sobe de verdade
build/           ícones, logo em SVG e entitlements do macOS
scripts/         ícones e a conferência do projeto
.github/         conferência a cada push e instaladores a cada tag
```

## Desenvolvimento

```bash
npm install
npm run server            # servidor de IDs em ws://127.0.0.1:8787
npm start                 # app
npm start -- --profile=b  # segunda instância no mesmo computador, para testar
npm run dev               # app com DevTools
npm run verificar         # sintaxe, telas, versão e testes
```

Entre dois computadores na mesma rede: rode o servidor em um deles e, nos dois apps, use
`ws://IP-DO-SERVIDOR:8787` em **Configurações → Geral → Servidor de IDs**.

### Site

```bash
npm --prefix site install
npm run site              # http://localhost:3000
npm run site:build
```

O início e a página de download leem a última release deste repositório e se atualizam a cada hora. Nome, endereço e
repositório ficam em `site/src/lib/site.ts`; as novidades, em `site/src/app/changelog/page.tsx`. Na Vercel, a pasta
raiz do projeto é `site`. Variável opcional: `NEXT_PUBLIC_SITE_URL`.

### Gerar instaladores

```bash
npm run icons      # regenera os ícones em build/ a partir de build/logo
npm run dist:win   # instalador e portátil do Windows
npm run dist:mac   # zip e dmg do macOS (arm64 e x64)
```

### Lançar uma versão

1. Mude `version` no `package.json` (`npm version X.Y.Z --no-git-tag-version`) e escreva as novidades em
   `site/src/app/changelog/page.tsx`. O `npm run verificar` reprova se faltar uma das duas.
2. Rode **Actions → Versão → Run workflow** para montar os arquivos sem publicar, se quiser testar antes.
3. Envie a tag `vX.Y.Z`. O GitHub monta os instaladores no Windows e no macOS, calcula o `SHA256SUMS.txt` e publica a
   release. O site passa a oferecê-la em até uma hora.

## Servidor próprio

`server/` traz o servidor de IDs e o `docker-compose.yml` com o coturn.

1. Troque `TURN_SECRET` (e `--static-auth-secret`) por um valor longo e aleatório, igual nos dois serviços.
2. Ponha o seu domínio em `TURN_URLS` e em `--realm`.
   Para redes que só liberam a 443, acrescente `turns:SEU_NOME:443?transport=tcp` e aponte esse nome, com TLS, para a porta 3478 do coturn.
3. Libere `3478/tcp+udp` e `49160-49200/udp`, e publique a porta 8787 atrás de HTTPS (EasyPanel, Traefik, Caddy).
4. Nos apps, use `wss://seu-dominio`.

| Variável | Para quê |
|---|---|
| `PORT` | Porta do WebSocket (padrão 8787) |
| `DATA_DIR` | Onde os IDs ficam gravados |
| `STUN_URLS` / `TURN_URLS` | Servidores ICE entregues aos apps, separados por vírgula |
| `VOLTA_MS` | Tempo que uma sessão aceita espera quem caiu do servidor voltar (padrão 90000) |
| `TURN_SECRET` / `TURN_TTL` | Segredo compartilhado com o coturn e validade da credencial |

## Limitações conhecidas

- Ctrl+Alt+Del, tela de login ou bloqueio e janelas do UAC no Windows exigem um serviço rodando como SYSTEM, que o
  app não instala. Para controlar janelas de administrador, rode o NexoDesk como administrador.
- O áudio do computador acessado só é transmitido no Windows.
- Para baixar uma pasta inteira, compacte antes.
- Sem assinatura de código: avisos do SmartScreen e do Gatekeeper na primeira execução.

## Documentos legais, SEO e audiência

- Nove documentos em `/legal` (termos, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança da informação). Os textos ficam em `site/src/lib/legal.ts`, e os nomes do rodapé em `site/src/lib/legal-links.ts`. Descrevem só o que o sistema faz: mudou o sistema, mude o texto. Não passaram por advogado.
- Página 404 completa, `/sitemap.xml`, `/robots.txt`, endereço canônico, cartão de compartilhamento e ficha para buscadores. Termos, privacidade e licença MIT continuam nos endereços antigos.
- Audiência pelo medidor do portal (`https://sistemas.estevamsouza.com.br/m.js`), sem cookie e só nas páginas públicas.

## Licença

Gratuito, sob a licença MIT. Veja [`LICENSE`](LICENSE).

---

<div align="center">
<sub>Feito por <a href="https://estevamsouza.com.br">Estevam Souza</a> · <a href="https://github.com/estevam5s">@estevam5s</a></sub>
</div>
