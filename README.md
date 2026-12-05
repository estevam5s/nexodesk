# NexoDesk

Acesso remoto entre **Windows e macOS**, com servidor de IDs próprio. App desktop em Electron;
a tela, o áudio, o mouse/teclado e os arquivos vão direto entre os computadores por WebRTC
(cifrado com DTLS-SRTP). O servidor só apresenta um computador ao outro.

## Funcionalidades

- ID de 9 dígitos por computador, convite com link `nexodesk://ID`
- Pedido de acesso com **escolha de permissões**: controle de mouse/teclado, áudio (Windows),
  área de transferência, arquivos, chat e gravação. Dá para mudar durante a sessão, e quem
  acessa vê na barra o que está liberado.
- **Acesso não supervisionado** com senha (scrypt + desafio/resposta: a senha nunca trafega),
  opção "lembrar senha" (guardada cifrada pelo sistema) e bloqueio após 5 erros
- Lista de IDs permitidos
- Sessão: ajuste à janela / tamanho original, tela cheia, troca de monitor, 3 modos de
  qualidade, atalhos (Alt+Tab, Win, Ctrl+Shift+Esc, Cmd+Espaço...), troca Ctrl/Command entre
  sistemas, captura de imagem, gravação em vídeo (.webm), estatísticas (fps, taxa, latência,
  codec, rota P2P/TURN)
- Arquivos: navegar nas pastas do outro computador, baixar, enviar (botão ou arrastar e soltar)
- Chat, favoritos com apelido, sessões recentes com status online, detecção na rede local
- Painel de permissões do sistema (Gravação de Tela e Acessibilidade no macOS; administrador no Windows)
- Bandeja do sistema, iniciar com o sistema, várias sessões ao mesmo tempo

## Rodar em desenvolvimento

```bash
npm install
npm run server            # servidor de IDs em ws://127.0.0.1:8787
npm start                 # app
npm start -- --profile=b  # segunda instância no mesmo computador (para testes)
```

Para testar entre dois computadores na mesma rede, rode o servidor em um deles e, nos dois apps,
vá em **Configurações > Geral > Servidor de IDs** e use `ws://IP-DO-SERVIDOR:8787`.

## Gerar instaladores

```bash
npm run icons      # regenera os ícones (build/)
npm run dist:win   # dist/NexoDesk Setup 1.0.0.exe e versão portátil
npm run dist:mac   # dist/*.dmg e *.zip (arm64 e x64)
```

Sem certificado de assinatura, o Windows mostra o aviso do SmartScreen ("Mais informações >
Executar assim mesmo") e o macOS pede clique direito > Abrir na primeira vez.

## Servidor em produção

`server/` tem Dockerfile e `docker-compose.yml` (servidor de IDs + coturn para TURN). Coloque o
servidor de IDs atrás de HTTPS (EasyPanel/Traefik) e use `wss://seu-dominio` nos apps. O TURN é
necessário quando a conexão direta é bloqueada (4G, CGNAT, firewall corporativo).

Variáveis: `PORT`, `DATA_DIR`, `STUN_URLS`, `TURN_URLS`, `TURN_SECRET`, `TURN_TTL`.
O endereço padrão gravado no app vem de `NEXODESK_SERVER` (ou `ws://127.0.0.1:8787`).

## Permissões no macOS

Ajustes do Sistema > Privacidade e Segurança: ative o NexoDesk em **Gravação de Tela** (para ser
visto) e **Acessibilidade** (para ser controlado). Depois feche e abra o app.

## Limitações conhecidas

- Ctrl+Alt+Del, tela de login/bloqueio e janelas do UAC no Windows exigem um serviço do sistema
  rodando como SYSTEM, que este app não instala. Para controlar janelas de administrador, execute
  o NexoDesk como administrador.
- Áudio do computador acessado só no Windows.
- Para baixar uma pasta inteira, compacte antes.

## Licença

Gratuito, sob a licença MIT. Veja o arquivo `LICENSE`.
