# INFILTRATED

Jogo multiplayer online de dedução social, original, visto de cima, para PC e celular na mesma sala. Uma equipe de
inocentes cumpre tarefas; entre eles há infiltrados que sabotam, eliminam e mentem na votação.

Versão **0.1.0**: a primeira jogável. O que existe e o que falta está, item por item, em [docs/ESTADO.md](docs/ESTADO.md).

## Rodar

Precisa de Node 22 ou mais novo.

```bash
cd infiltrated
npm ci
npm start            # http://localhost:8080
```

Para jogar com pessoas da mesma rede, abra `http://<ip-do-computador>:8080` nos outros aparelhos.
O modo **Jogar com robôs** roda inteiro no navegador e funciona sem internet depois da primeira abertura.

### Variáveis de ambiente

| Variável | Para quê | Padrão |
|---|---|---|
| `PORT` | porta do servidor | `8080` |
| `DATABASE_URL` | PostgreSQL das contas, sessões, partidas e denúncias; as tabelas `inf_*` são criadas sozinhas | sem ela, usa arquivo |
| `DADOS` | pasta do arquivo `infiltrated.json`, quando não há PostgreSQL | `dados` |
| `PROXY` | `1` quando há um proxy na frente (Render): o limite de tentativas usa o endereço visto por ele | desligado |
| `PG_CA_ESTRITA` | `1` confere o certificado do PostgreSQL | desligado |

## Publicar

É **um processo só**: serve o site, a API e o WebSocket na mesma porta. Precisa de HTTPS na frente e de uma instância
única (as salas vivem na memória dela).

- **Render**: serviço web deste repositório, pasta raiz `infiltrated`, build `npm ci --omit=dev`, início `npm start`,
  verificação `/api/saude`, variável `PROXY=1`. No plano grátis ele dorme depois de 15 min sem ninguém e o disco é
  apagado a cada reinício: sem `DATABASE_URL` as contas não duram.
- **Só com robôs, sem servidor**: `node publicar-estatico.mjs <pasta> </base/>` monta um site de arquivos. É o que o deploy do
  GitHub Pages publica em https://mauriciosuprir.github.io/jogo-futebol/infiltrated/.
- **Docker**: `docker build -t infiltrated . && docker run -p 8080:8080 -v infiltrated:/dados infiltrated`.

## Testes

```bash
npm test                 # regras, partidas inteiras e servidor
TESTE_PG=postgresql://… node --test tests/servidor.test.js   # o mesmo servidor com PostgreSQL
npm run test:navegador   # duas pessoas (PC e celular) numa partida de verdade
npm run test:robos       # partida com robôs e o servidor desligado
npm run test:minijogos   # resolve cada minijogo com mouse e toque
npm run test:carga       # 10 salas de 12 pessoas
```

Os de navegador usam o Playwright (`NODE_PATH=$(npm root -g)` se ele estiver instalado globalmente). Os números da
última rodada estão em [docs/TESTES.md](docs/TESTES.md).

## Por dentro

- `shared/` — as regras, iguais no servidor e no navegador (sem DOM nem rede): `game.js` (a partida), `bots.js`,
  `nav.js` (caminhos), `maps/`, `config.js` (funções, regras e limites), `i18n.js` (pt, en, es).
- `server/` — `index.js` (site, API, WebSocket), `salas.js`, `contas.js`, `banco.js`, `filtro.js` (nomes e chat).
- `client/` — HTML, CSS e Canvas 2D, sem etapa de build.
- [docs/MULTIPLAYER.md](docs/MULTIPLAYER.md) — o protocolo e o que o servidor protege.
- [docs/PLANO.md](docs/PLANO.md) — fases, riscos e decisões. [docs/VERSOES.md](docs/VERSOES.md) — histórico.
- [docs/IDENTIDADE.md](docs/IDENTIDADE.md) — cores, letras, marca e personagens.
