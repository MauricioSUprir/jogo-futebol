# Análises da pesquisa (Etapa 3)

Scripts das análises próprias sobre o rastreamento aberto da Metrica Sports
(<https://github.com/metrica-sports/sample-data>, Sample Game 1 e 2, 25 Hz), citadas em
`PESQUISA-ETAPA3.md`. As medidas dos testes da partida (`tools/lib/partida-medidas.mjs`) usam as
mesmas definições.

- `analise_metrica.py` — 1ª análise ("rascunho" na pesquisa): forma, intensidade, pressão, apoio,
  corredores, corridas sem bola e deslocamento do bloco com a bola.
- `tatica_metrica.py` — 2ª análise: posição média por função (com/sem bola, por terço), linha de 4,
  linha de impedimento, pressionadores, contrapressão, cruzamentos, PPDA aproximado e disputa aérea.
- `apoio_metrica.py` — D7 (item 24; `PESQUISA-CATEGORIA-D.md` §9): o "à frente / de lado / atrás" do
  teste-apoio por faixa de 10 m do portador, quem conduz em cada faixa e a posição de cada função em
  relação a quem conduz; a saída JSON é a tabela `METRICA` de `tools/apoio-faixa.mjs` (o mesmo no jogo).
- `intensidade_metrica.py` — D8 (item 25; `PESQUISA-CATEGORIA-D.md` §10): os m/min por jogador de
  linha no jogo organizado e nos lances rápidos com a definição do `teste-intensidade`, por jogo e por
  janela de 15 min (o p90 é o teto da meta).

- `soccernet_situacao.py` — replays nas paradas (28/10; `PESQUISA-CENAS-TV.md` §4 "Por situação"): nos rótulos
  públicos do SoccerNet-v2 (SoccerNet/SN-Labels: `Labels-v2.json` + `Labels-cameras.json` de cada jogo), a fração das
  paradas com replay por recomeço × cartão × chute nos 15 s antes — a tabela `TV_SIT` do `teste-replay-paradas` (P3).
  Só a biblioteca padrão: `python3 -I tools/pesquisa/soccernet_situacao.py <pasta com os jogos>`.

- `soccernet_duracao.py` — quanto dura o replay da TV nas paradas (28/10; `PLANO-CENAS.md` §2.7, o orçamento do ar):
  nos mesmos rótulos, a soma dos planos de replay de cada parada com replay, por recomeço × situação. Só a biblioteca
  padrão: `python3 -I tools/pesquisa/soccernet_duracao.py <pasta com os jogos>`.

Uso (Python 3 com numpy e pandas; os CSV da Metrica numa pasta):

```bash
python3 -I tools/pesquisa/analise_metrica.py <pasta-com-os-csv>
python3 -I tools/pesquisa/tatica_metrica.py <pasta-com-os-csv> <saida.json>
python3 -I tools/pesquisa/apoio_metrica.py <pasta-com-os-csv> [saida.json]
python3 -I tools/pesquisa/intensidade_metrica.py <pasta-com-os-csv>
```

A pasta `tools/` não vai para o site.

- `sb_quadro.py` — item 66 (a câmera de TV; `PESQUISA-ESTADIO.md` §18): o quadro da TV de verdade pela StatsBomb Open Data 360
  (o `visible_area` de cada evento, 22 jogos da Copa 2022 e da Euro 2024): a largura vista na profundidade da bola, onde a
  bola fica nela (u), a grande área e o gol no quadro, por zona e por lance (as réguas do `teste-camera`).
  `python3 -I sb_quadro.py <pasta com ev_*.json e 360_*.json>`.

- `classico_*.py` — item 35 (o clássico pegado; `PESQUISA-CLASSICO.md` §1 e §4): clássicos × jogos comuns em dados abertos, só a
  biblioteca padrão. `classico_resumo_partida.py` (um resumo por partida dos eventos da StatsBomb Open Data 2015/16: faltas,
  cartões, desarmes, pressões, chutes, a bola rolando estimada pelos reinícios), `classico_analise_sb.py` (os grupos A/B/N e a
  razão ajustada pelo estilo dos dois times, bootstrap), `classico_espn_coleta.py` (as estatísticas por partida na API pública
  da ESPN: Brasil, Argentina, Inglaterra, Espanha, Itália), `classico_analise_espn.py` (a mesma conta por liga e temporada) e
  `classico_junta.py` (os conjuntos juntos por variância inversa no log da razão: os 226 clássicos). Os comandos no §4 da
  pesquisa; os dados brutos não ficam no repositório.

- `faltas_sb.py` — itens 28 e 75 (categoria E; `PESQUISA-ETAPA4.md` §21): na StatsBomb Open Data (os events/<id>.json), a falta
  no duelo pelo alto (a última bola um passe alto chegando, sem toque no chão no meio, perto de onde ele desce; e a variante
  larga, com o corte e o soco do goleiro), os duelos pelo alto por jogo, e as faltas na área até 6 s depois do escanteio: de quem
  defende (o pênalti) e de quem ataca, na disputa da bola ou longe dela. Só a biblioteca padrão:
  `python3 -I tools/pesquisa/faltas_sb.py <pasta com os events>`.
