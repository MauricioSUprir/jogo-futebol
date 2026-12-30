# Multiplayer

O **servidor manda**. Ele roda a partida a 20 passos por segundo e envia a cada pessoa, 10 vezes por segundo, só o que ela
pode saber. O navegador prevê apenas o próprio passo (com o mesmo código de caminhos) e corrige se o servidor discordar.

## Conexão

`wss://<site>/ws`, mensagens em JSON com o campo `t`.

1. O cliente manda `oi` (versão, nome, visual, faixa de idade e, se tiver, o token de visitante ou de conta).
2. O servidor responde `oi` com o token. Com ele, quem cai volta para a mesma sala e a mesma partida.
3. Versões diferentes recebem `erro e_versao` e a página pede para atualizar.

Do cliente: `criar`, `entrar` (código), `rapida`, `lista`, `config`, `bot`, `pronto`, `comecar`, `expulsar`, `visual`,
`publica`, `plateia`, `chat`, `rapido` (chat por frases), `denunciar`, `voltarSaguao`, `sair`, `ping` e `a` (ação na partida:
andar, usar, eliminar, reportar, votar, sabotar, habilidade).

## O que o servidor protege

- **Funções secretas**: cada um recebe a própria função; infiltrados recebem os parceiros. As dos outros só chegam quando a
  regra permite (expulsão confirmada, fim de jogo).
- **Campo de visão**: quem está fora da sua visão não é enviado. Ver "através da parede" alterando a página não funciona.
- **Ações**: distância, recarga, vida, fase, parede e tempo mínimo de cada minijogo são conferidos no servidor.
- **Volume**: limite de mensagens por conexão, de conexões, de pedidos e de tentativas de senha por endereço.
- **Senhas**: scrypt com sal; do token de sessão, o banco guarda só o hash. O e-mail nunca aparece para outros jogadores.
- **Chat**: filtro de palavras, de contatos e de links; quem declara menos de 13 anos só usa as frases prontas.

## Limites

- As salas vivem na memória: reiniciar o servidor encerra as partidas em andamento.
- Uma instância só. Para várias, seria preciso levar cada sala sempre ao mesmo processo.
