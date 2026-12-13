# Pesquisa — Etapa 4 (goleiro, regras IFAB, bolas paradas e equilíbrio)

Fontes consultadas antes de mexer e o que foi aproveitado de cada uma. A Etapa 4 sai em PRs menores; cada parte acrescenta
a sua seção aqui.

## 1. Painel de equilíbrio (seção 11 do pedido do dono)

| Fonte | O que diz | Onde entrou |
|---|---|---|
| Pedido do dono, seção 11 | Gols 2,3–3,5; conversão 9–14%; ~1/3 dos chutes no alvo; 35–40% de fora da área; ≤ 15% de 25 m ou mais; 12–18% dos gols de fora; passe 75–88%; 35–45% das posses no último terço; ≥ 1 impedimento; pênaltis ~76/18/6%; origem dos gols realista. Decidir com 144+ partidas | `tools/painel-equilibrio.mjs` mede tudo de uma vez, com o intervalo de 95% da média de gols |
| Pedido do dono, seção 8 | Goleiro: 66–72% de defesas no alvo, ~85% de fora da área, 55–60% de 6 a 16,5 m | Linhas do goleiro por distância no painel |
| The Analyst (Opta), temporada 2025/26 da Premier League | 27,4% dos gols de bola parada sem pênalti (20,6% em 2024/25) | Faixa 20–30% para a origem "bola parada" |
| The Analyst (Opta), pressão alta 2025/26 | 13–15 recuperações altas por jogo; ~16% terminam em chute | Definição de "erro na saída de bola" (recuperação a ≤ 40 m do gol e gol em ≤ 15 s; "high turnover" da Opta) |
| StatsBomb, "play pattern" | O gol herda o padrão da posse: escanteio, falta, lateral, contra-ataque, jogo corrido | Origem do gol pela posse que terminou nele |

**Linha de base da publicada** (144 partidas, sementes 1001–1144, antes da Etapa 4):

| Medida | Meta | Publicada |
|---|---|---|
| gols por partida | 2,3–3,5 | 2,11 ± 0,22 |
| chutes por partida | — | 9,8 |
| conversão | 9–14% | 20,7% |
| no alvo | ~1/3 | 63,1% |
| de fora da área | 35–40% | 27,2% |
| de 25 m ou mais | ≤ 15% | 5,8% |
| gols de fora da área | 12–18% | 6,5% |
| passe certo | 75–88% | 88,9% |
| posses no último terço | 35–45% | 48,0% |
| goleiro no alvo / 6–16,5 m / ≥ 16,5 m | 66–72 / 55–60 / ~85% | 67,3 / 57,6 / 88,9% |
| origem: trabalhada / contra / erro na saída / bola parada | — | 30 / 11 / 40 / 18% |

O que falta (para a parte do equilíbrio): **poucos chutes e precisos demais** — 9,8 chutes com 63% no alvo; para 2,3–3,5
gols com 9–14% de conversão são ~20–30 chutes por partida, mais de fora da área e menos no alvo. E 40% dos gols saem de
bola roubada perto da área adversária (a pressão alta da IA intensa).

## 2. Impedimento (IFAB Regra 11) e acréscimos (Regra 7)

| Fonte | O que diz | Onde entrou |
|---|---|---|
| IFAB, Leis do Jogo 2025/26 e 2026/27, Regra 11 (texto da The FA) | Posição de impedimento: qualquer parte da cabeça, do corpo ou dos pés no campo adversário (sem a linha do meio) e mais perto da linha de fundo que a bola e o penúltimo adversário; mãos e braços não contam; na mesma linha não é impedimento | `impedimento.js` `linhaImpedimento` (penúltimo adversário com o goleiro, a bola ou o meio) e `IMPEDIMENTO.tolerancia` (0,1 m: "na mesma linha"). Até o item 57 o corpo era o centro do jogador; desde ele, as partes da pose do jogo (§2.1) |
| idem, Regra 11.2 | A posição vale no instante em que o companheiro joga ou toca a bola; infração só se ele se envolve: joga/toca a bola, interfere no adversário, ou ganha vantagem no rebote da trave, do travessão, de um adversário ou de uma DEFESA deliberada | Foto da jogada (`fotografar`) a cada passe/chute e enquanto um companheiro tem a bola; infração quando um impedido da foto toca a bola — inclusive no rebote de uma defesa e no desvio no corpo de um adversário. "Interferir no adversário" sem tocar a bola fica de fora (sem visão/bloqueio na simulação) |
| idem, jogada deliberada | Receber de um adversário que jogou a bola deliberadamente (controle com possibilidade de passar, ganhar ou afastar a bola) não é ganhar vantagem — a não ser que seja uma defesa | Domínio, passe, chute ou bote do adversário zera a foto; defesa do goleiro e bola no corpo não zeram |
| idem, Regra 11.3 | Não há impedimento recebendo direto de tiro de meta, lateral ou escanteio | `SEM_IMPEDIMENTO`: a cobrança desses três zera a foto; a próxima jogada do time fotografa de novo |
| idem, Regra 11.4 | Tiro livre indireto onde a infração ocorreu, inclusive no próprio campo | `partida.js` `marcarImpedimento`: tiro livre indireto do outro time no ponto do toque; adversários a 9,15 m (Regra 13); a IA cobra com passe, nunca para quem está impedido |
| Frontiers in Psychology 2021 (Opta/WhoScored, 5 grandes ligas 2009/10–2018/19) | O número de impedimentos por jogo caiu na década e mais com o VAR; a Premier League tem menos que La Liga e Bundesliga | Meta do dono (≥ 1 por partida de 8 min reais) mantida; a IA não foi feita para errar de propósito |
| Premier League (dados oficiais de tempo de jogo) | Partida média de 101 min 43 s em 2023/24 e 99 min 56 s em 2024/25 (~10–12 min de acréscimo nos dois tempos); desde 2024/25 os primeiros 30 s de cada comemoração não contam | `PARTIDA.acrescimos`: base sorteada 1–3 min (1º T) e 3–5 min (2º T) + 0,5 min por gol + 0,25 min por substituição, até 5 e 10 min |
| IFAB, Regra 7.3 | O árbitro repõe o tempo perdido com substituições, atendimento, cera, sanções, comemorações, VAR etc. | O que conta nos acréscimos (gols e substituições do tempo; o impedimento não para) |
| Gramática de transmissão (linha de impedimento do VAR/replay) | A linha de impedimento aparece no replay da marcação; no jogo ao vivo alguns jogos mostram uma linha discreta | Linha viva amarelo-clara (branca se confundia com as linhas do campo) e a linha do lance parada, amarela, por 2,2 s no apito — sem texto na tela (sem narração) |

**Decisão da IA.** A enfiada para quem já passou da linha foi tirada (seria impedimento certo): com 48 partidas, os
impedimentos foram de 1,33 para 1,15 por partida, e os gols e chutes ficaram iguais dentro da variação. O passe rasteiro
para quem está impedido continua valendo 0,3× (`IA_ATAQUE.utilidade.impedido`): é a leitura errada que gera os
impedimentos de verdade, junto com o corredor que passa da linha enquanto o passe sai.

### 2.1 Impedimento pelas partes do corpo (item 57; dono, 23/10: "tem que pegar do ponto mais próximo do corpo do jogador pro gol, de ambos os times")

| Fonte | O que diz | Onde entrou |
|---|---|---|
| IFAB, Leis do Jogo, Regra 11.1 (theifab.com/laws/latest/offside; The FA) | "Any part of the head, body or feet" conta; "for the purposes of determining offside, the upper boundary of the arm is in line with the bottom of the armpit" | `impedimento.js JUNTAS_VALEM`: cabeça, tronco, OMBROS (acima da axila contam — antes o replay os tirava), quadris, joelhos, tornozelos e pontas; cotovelos e mãos não, de ninguém (o goleiro também) |
| FIFA, Semi-automated offside technology (inside.fifa.com, FAQ) | 29 pontos por jogador; "the offside line is drawn at the second-last defending player's closest relevant body part ... to the goal line"; com a bola mais perto, "the part of the ball closest to the goal line" | O penúltimo escolhido pela parte mais perto da própria linha (não pelo centro); a linha da bola no centro + o raio; o replay desenha a parede e o plano nesses pontos e o pulso na altura da parte que decidiu |
| Barça Innovation Hub e ESPN (limb tracking do SAOT; a "parede" que a parte atravessa) | O esqueleto animado pelos pontos; a parte do atacante que passa da parede é destacada | O pulso do replay vai para a parte (o pé, o joelho, o ombro, a cabeça), não o quadril |

Medido (a pose do jogo, `anim.js pose`, a mesma do cabeceio): a parte que conta fica de 0,125 a 1,02 m à frente do centro (p50
0,33, p99,9 0,90; 386 mil amostras de 2 partidas IA × IA) — a faixa do `IMPEDIMENTO.faixa` ([−0,2; +1,3] m; ±2,5 no carrinho e no
mergulho) decide sem pose quem está longe da linha: ~0,6 pose por passo (~9 µs cada, +~2% de CPU da partida); o
`teste-impedimento` confere a foto do jogo contra um árbitro que calcula a pose de todos em cada foto (73 288 fotos iguais). Na
linha, a parte do atacante passa a do penúltimo em ~8 cm na mediana (p50 0,39 × 0,32 m). Em 1,3% das fotos a lista de
impedidos muda contra a do centro. Painel de 144 (as mesmas sementes, base × agora, com os itens 73, 74 e 127 juntos):
impedimentos 0,81 → 0,89 por partida (a meta ≥ 1 ainda fora); gols 1,76 → 1,70 (± 0,21); o resto dentro da variação. A IA
lê a lista do árbitro na foto do passo anterior dela para não passar a quem está impedido.

## 3. Faltas, vantagem, cartões e pênalti (IFAB Regras 12 e 14)

| Fonte | O que diz | Onde entrou |
|---|---|---|
| IFAB, Leis do Jogo 2026/27, Regra 12.1 (texto da The FA) | Tiro livre direto por carga, bote, rasteira, empurrão... **imprudente** (sem cuidado: sem cartão), **temerário** (sem ligar para o perigo: amarelo), **força excessiva** (põe o adversário em risco: vermelho); segurar e impedir com contato também | `faltas.js`: bote, dividida, carga por trás e falta tática (segurar); grau pela chegada e velocidade (`FALTAS.temerario` 6 m/s por trás; força excessiva sorteada acima de 7,6 m/s) |
| idem, Regra 12.3 (cautelas) | Amarelo por parar um ataque promissor (SPA) | `ataquePromissor`: dominando a bola no campo de ataque (≥ 10 m do meio), indo para a frente a ≥ 3,5 m/s, com ≤ 2 defensores de linha à frente |
| idem, Regra 12.4 (DOGSO, 4 critérios) | Distância ao gol, direção do jogo, chance de controle, defensores; na própria área, tentando jogar a bola: amarelo (e o pênalti); segurar/empurrar na área: vermelho; 2º amarelo = vermelho | `chanceClara` (≤ 30 m, indo para o gol, dominando, ninguém de linha no cone até o gol) e `montarFalta` (cartão pela origem: bote/dividida tentam a bola; carga/tática não) |
| idem, vantagem | O cartão sai na próxima parada; com vantagem no DOGSO é amarelo; no SPA não há cartão; sem vantagem para falta grave | `decidirFalta`/`resolverVantagem`: vantagem só clara (segue indo para a frente no ataque), volta em `FALTAS.vantagem` s se o outro time pegar a bola |
| idem, Regra 3 | Expulso não pode ser substituído | O expulso sai de `m.jogadores` e fica na vaga como buraco; o editor recusa substituí-lo e deixa trocar a vaga vazia (nunca o gol) |
| IFAB, Regra 14 | Bola na marca; o goleiro na linha, entre as traves; todos os outros fora da área, a 9,15 m da marca e atrás dela | `montarPenalti` (corte de câmera, como a TV) e `restricaoPenalti`/`bordaParada` (área + meia-lua para os dois times) |
| OLBG / dados da Premier League 2024/25 | ~22,8 faltas por jogo; 4,3 amarelos e 0,15 vermelho (temporada 2024/25 até a rodada 30); 0,23 pênalti por jogo | A partida daqui tem ~1/3 dos lances de 90 min e poucos desarmes (~5 botes por partida): faltas 1,5–5, amarelos 10–30% das faltas (real ~19%), vermelhos ≤ 0,2 |
| Opta (The Analyst) — pênaltis | 89,7% de conversão em 2023/24 (recorde); historicamente ~78% | A meta do dono (~76% gol, 18% defesa, 6% fora) |
| Estudos de pênalti (o goleiro escolhe o lado antes do chute; ~40% acerta o lado) | O goleiro que espera a bola não chega no canto | `GOLEIRO.penalti`: o goleiro escolhe o lado ANTES do chute (44/12/44%; o humano escolhe com o analógico); lado errado = não defende; lado certo = chance × 0,72; o cobrador com 1,8× o erro do chute (a pressão) |

**Calibração** (sementes 1001…, IA × IA, a demo no time 0):

| Medida | Meta | 8 partidas (1ª versão) | 48 partidas (final) |
|---|---|---|---|
| Faltas por partida | 1,5–5 | 3,9 (27 de 31 eram táticas) | 2,6 (bote 62%, carga 26%, tática 11%) |
| Amarelos (fração das faltas) | 10–30% (real ~19%) | 45% | 18% |
| Vermelhos por partida | ≤ 0,2 | 0,25 (DOGSO na carga de quem volta) | 0,08 (quem volta evita a carga na chance clara: × 0,2) |
| Vantagem (fração das faltas) | — | 90% | ~6% (só a vantagem clara) |
| Pênalti: gol / defesa / fora (canhão) | ~76 / 18 / 6% | 58 / 42 / 0,3% (o goleiro esperava a bola) | 77 / 18 / 5% (600 cobranças) |

## 3b. Faltas com sentido (pedido do dono, 15/10: "faltas muito forçadas e sem sentido")

O dono jogou a versão publicada no celular, contra a IA: "tem umas loucuras aí, umas forçadas de barra pra ter falta".

| Fonte | O que diz | Onde entrou |
|---|---|---|
| IFAB, Leis do Jogo 2026/27, Regra 12.1 (texto da The FA) | Tiro livre direto quando o jogador **carrega, dá o bote/disputa, segura**... de modo imprudente, temerário ou com força excessiva. **Imprudente** = "falta de atenção ou de cuidado ao fazer o desafio, ou age sem precaução"; **temerário** = "sem ligar para o perigo ou para as consequências para o adversário" (amarelo) | A falta nasce da força com que o defensor ENTRA no condutor, não da direção da chegada: `faltas.js forcaContato` (a velocidade dele para dentro do condutor, limitada pela aproximação; 0 a mais de 1,2 m — corpo 0,3 + perna até a bola 0,65 + o pé dele) e `fatorForca` (até 1 m/s, o passo, é contato incidental). Carga nas costas a ≥ 3 m/s = temerária. Segurar quem passou também fora do contra-ataque (sem cartão) |
| idem (o que a regra pune é o desafio de quem entra) | O condutor que recua para dentro de quem estava atrás faz o contato; quem acabou de perder a bola e segue a corrida não "carrega" | `faltaNaCarga` exige `forcaContato ≥ carga.vMin` (de quem entrou) e ignora quem tocou na bola há < `carga.perdeu` s |
| OLBG / Premier League 2024/25 (§3: ~22,8 faltas e 0,23 pênalti por jogo) + The Athletic (2024/25: ~57 min de bola rolando) | ~0,40 falta por minuto de bola rolando; ~1% das faltas vira pênalti | Referência do `teste-faltas-sentido` (faltas por minuto); o defensor na própria área e na chance clara evita entrar no homem (`bote.naArea` 0,4, `bote.naChanceClara` 0,2, como a carga já fazia): aqui 4–8% das faltas viravam pênalti |
| Física do corpo (`config.js JOGADOR.freio` 6,2 e `freioGiro` 8 m/s²; tempo de reação ~0,25 s) | Quem segue colado na mesma velocidade não freia a tempo quando o da frente freia mais forte | `defesa.js semAtropelar`: o time jogado por uma pessoa chega freando no condutor e guarda a folga para a freada dele no tempo de reação (a velocidade dele − 0,25 · 8 m/s) |

**Diagnóstico na main** (`tools/lib/faltas-registro.mjs`: toda falta com o estado de antes do passo; o time 0 jogado como uma
pessoa — 'persegue' = analógico na bola e CORRER a mais de 4 m; 'pressao' = + PRESSÃO segurado; 'dribla' = conduz 3 s em
zigue-zague; 'demo' = IA × IA; 12 partidas por modelo, sementes 2001…, 3001…, 6001…, 1001… e 1013…; faltas por partida):

| Categoria | persegue | pressão | dribla | IA × IA |
|---|---|---|---|---|
| IA: bote com contato < 1 m/s | 1,50 | 1,92 | 5,42 | 0,58 |
| IA: bote com contato ≥ 1 m/s | 0,42 | 0,58 | 2,25 | 0,63 |
| IA: carga por trás | 0,00 | 0,50 | 0,67 | 0,13 |
| IA: segurar (contra-ataque) | 0,33 | 0,17 | 0,50 | 0,21 |
| pessoa: carga de quem só corria atrás (controlado / chamado da PRESSÃO) | 1,83 | 1,67 | 2,42 | 0,29 |
| pessoa: outras (dividida, companheiros) | 0,33 | 0,50 | 0,58 | 0,17 |
| **Total** | **4,42** | **5,33** | **11,83** | **2,00** |
| amarelos · vermelhos · pênaltis | 0,67 · 0,08 · 0,00 | 0,75 · 0 · 0,17 | 2,00 · 1,08 · 1,17 | 0,54 · 0,04 · 0,17 |

Causas: (1) o bote da IA virava falta pela direção da chegada e pela velocidade do defensor (`chanceFaltaBote`), sem olhar se
ele entrava no condutor: nos modelos com uma pessoa, a mediana da força de contato das faltas de bote era 0,00–0,26 m/s (o
defensor recuando de frente ou acompanhando de lado, com a bola mais perto dele); (2) o controlado da pessoa, com o analógico
na bola, chegava por trás a ~5,6 m/s num condutor a ~2,6 m/s, e a trombada virava carga (50%). Com as duas juntas, 2/3 a 3/4
das faltas eram "sem sentido".

**Depois** (as mesmas sementes):

| Categoria | persegue | pressão | dribla | IA × IA |
|---|---|---|---|---|
| IA: bote com contato < 1 m/s | 0 | 0 | 0 | 0 |
| IA: bote com contato ≥ 1 m/s | 1,17 | 1,00 | 2,75 | 0,54 |
| IA: carga por trás | 0,17 | 0,17 | 0,33 | 0,13 |
| IA: segurar (contra-ataque e fora dele) | 0,92 | 0,33 | 2,42 | 0,63 |
| pessoa: carga de quem só corria atrás | 0 | 0,50 | 0 | 0,17 (IA) |
| pessoa: outras | 0,33 | 0,50 | 0,25 | 0,25 |
| **Total** | **2,58** | **2,50** | **5,75** | **1,71** |
| amarelos · vermelhos · pênaltis | 0,42 · 0 · 0,08 | 0,83 · 0,08 · 0,08 | 1,00 · 0,08 · 0,17 | 0,58 · 0 · 0,08 |

**Contraprova** (mesma régua, `teste-faltas-sentido` A8–A13 e B4; reprovam no commit e9d88eed): (1) a DIVIDIDA da pessoa
seguia pela régua antiga (sem a força do contato) — no modelo 'dividida' (DIVIDIDA com a bola a ≤ 1,5 m) 60% das faltas
dela eram com o corpo entrando a < 1 m/s (8 partidas: 15 de 25; de frente recuando, 17% de chance de falta): agora
`chanceFaltaDividida` é a mesma régua do bote da IA (0 sem o corpo entrar; de lado a 3 m/s 71%, por trás forte 95%);
(2) o 'segurar' saía com o condutor parado de costas, andando ou com o defensor alcançando (~1/3 das 'segurar': o
condutor a < 3 m/s ou indo para trás) — agora só segura quem escapa dele (`tatica.escapa` 3 m/s, `tatica.ganhando`
0,5); (3) na própria área o cuidado do defensor (`bote.naArea` 0,4) virava roubada LIMPA com o mesmo contato que fora
dela é falta (de lado entrando a ~2,5 m/s: 69% limpo dentro × 29% fora) — agora o defensor tira o corpo
(`BOTE_EVITADO`, sem bote) e a fração limpa é a mesma (29% × 29%), com o pênalti mantido em 31%.

A mediana da força de contato dos botes da IA que viram falta passou para 2,5–3,8 m/s. Pendente: na IA × IA o jogo tem 0,21
falta por minuto de bola rolando (main 0,25; real ~0,40) — faltam as faltas que o jogo ainda não tem (no alto, segurar na
bola parada); não foi reposto à custa de botes sem contato.

## 4. Bolas paradas: lateral, tiro de meta, escanteio e barreira (IFAB Regras 13, 15 e 16)

| Fonte | O que diz | Onde entrou |
|---|---|---|
| IFAB, Leis do Jogo 2025/26, Regra 15 (texto da The FA) | De frente para o campo, parte de cada pé na linha lateral ou fora dela, as duas mãos levando a bola de trás e por cima da cabeça; adversários a ≥ 2 m | `lateral.js` e `partida.js montarLateral`: o cobrador com o pé da frente sobre a linha, de frente para o campo, a bola nas duas mãos atrás da cabeça (a bola do estado nas mãos; `anim.js` põe as palmas dos dois lados dela) e o arco por cima da cabeça até a soltura |
| Linthorne & Everett 2006 (Sports Biomechanics), que citam Messier & Brody, Kollath & Schwirtz, Bray & Kerwin | Arremesso de 12–19 m/s entre homens, solto a ~2,3 m; ângulo ótimo ~30° (mais rápido em ângulos baixos) | `LATERAL.vMax` [12, 19] pela força e pelo passe longo; `elevLongo` 0,52 rad (30°); o esqueleto daqui é mais baixo, a soltura fica a ~1,9 m |
| Pedido do dono, seção 8 | "Lateral: bola nas duas mãos acima da cabeça, três opções de passe e marcadores nelas" | `opcoesLateral` (3 melhores por risco da linha, distância e avanço), `opcaoMirada` (o analógico escolhe), `render/marcas-lateral.js` (anéis no gramado, a escolhida amarela e pulsando) |
| IFAB, Regra 16 (desde 2019/20) | A bola em qualquer ponto da pequena área, em jogo quando chutada e se move claramente; adversários fora da área até lá; companheiros podem receber dentro | `montarTiroDeMeta`: a bola no chão na pequena área, o goleiro cobra com o pé como qualquer bola parada (antes: a bola nas mãos dele e a reposição) |
| Pedido do dono, seção 8 | "Saída curta com os zagueiros abertos" | `TIRO_DE_META.aberto` (zagueiros nos cantos da área), volante na meia-lua, laterais altos; a IA sorteia curto (55%) e o goleiro espera os zagueiros abrirem (até 5 s) |
| Kubayi & Larkin 2020 (600 escanteios da Copa de 2018) | Defesa por zona sofreu 6,0% de gols; a mista, 3,7%; os gols saem mais do meio e do 1º pau | Defesa mista: zona na pequena área + individual nos melhores no alto (`ESCANTEIO.zonasDefesa`, `papeisEscanteio`) |
| Premier League, "Which clubs are best at defending corners and why" | A maioria mistura; 4 na zona da pequena área (2 no 1º pau, 1 no meio, 1 no 2º pau) | As zonas da defesa (meio, 1º pau, frente do 1º pau e, com gente sobrando, o 2º pau) |
| Copa de 2022 (570 escanteios) e estudo de 1.139 escanteios (Copa 2010, Euro 2012, Champions 2010/11) | 2,2–2,6% dos escanteios viram gol; com 3–4 atacantes atacando a área, mais chutes | Ataque com 5 nas zonas (centro, 1º pau, 2º pau, marca do pênalti, entrada da área), 2 atrás, o resto na 2ª bola |
| Copa América 2021 (175 escanteios); FIFA Training Centre (Copas femininas 2019/2023); Premier League (500 escanteios longos) | O ataque fez o 1º contato em 52,6%; na Premier League a defesa ganha mais | `AEREO`: disputa pelo alto (nota no alto: cabeceio, impulsão, altura; vantagem para quem está do lado do gol); o canhão dá 44% de 1º contato do ataque |
| Opta (The Analyst): cabeceios | ~1/3 dos cabeceios a gol vão no alvo | Testado nesta parte (`erroGolPartida`, o cabeceio a gol espalhando como o real) e tirado: valia para todo cabeceio da partida e derrubou os gols de bola rolando (painel de 144: 1,78 → 1,67 e o goleiro saiu da meta, 72,7%). Fica para a entrega do cabeceio, junto com a elevação mirada (hoje a cabeçada sai sempre para baixo e bate nas pernas) |
| IFAB, Regra 13 | Barreira a 9,15 m; com 3 ou mais na barreira, os atacantes a ≥ 1 m dela | `bolas-paradas.js barreiraDoTiroLivre`, `partida.js montarBarreira` e `foraDaBarreira` |
| Plus Magazine (Universidade de Cambridge), "The wall" | A largura que tapa 2/3 do gol a partir do 1º pau ÷ ~0,45 m por defensor; no meio a 22 m dá ~4,5 (eles usam 4); perto e no meio, 5–6 | `BARREIRA`: 5 no meio a 18 m, 4 a 21–26 m, 3 a ~30 m, ≤ 2 de lado, nenhuma a 33 m ou mais |
| Opta (The Analyst), "Free-kick specialists: celebrating an endangered species" | 2,4–4,4% dos chutes de falta viram gol nas grandes ligas; mediana de 27,6 m; ~20% das faltas no terço final são chutadas | O chute de falta por cima da barreira (efeito por cima, `ACOES.chute.faltaErro`): canhão de faltas perigosas (18–31 m) com ~5% de gol, ~29% no alvo e ~20% na barreira |

**Calibração** (canhões com estados do meio do jogo, IA × IA; sementes e lances diferentes em cada cena):

| Medida | Meta | Antes (publicada) | Depois |
|---|---|---|---|
| Escanteio: 1º contato do ataque | 35–62% (real 40–53%) | 88% (ninguém disputava: o recebedor sempre cabeceava) | 49% |
| Escanteio: gol (≤ 8 s) | o mais perto de 2,6% | 22% (24 partidas) | 11,4% (canhão de 123) |
| Tiro livre perigoso: gol / no alvo / barreira | 2–12% / 18–36% / 15–40% | sem barreira | 6,3% / 32,9% / 17,5% (143 chutes; 3 lotes antes: 4,9% / 28,7% / 19–22%) |
| Lateral: o time fica com a bola | ≥ 55% | (com o pé) | 71–80% |

**Defeitos achados no caminho e corrigidos:**
- A barreira de quem ataca para −x ficava atrás da bola: a média de dois ângulos perto de +π e −π dava ~0. Agora os ângulos são medidos a partir da direção do gol.
- O atacante que perdia a disputa cabeceava a bola recém-afastada, colada nele (`AEREO.perdeuSalto`).
- O chute de falta sem efeito (o do humano sem MOD) saía por cima. Agora a falta tem efeito por cima: a bola desce.

**Painel de 144 partidas (mesmas sementes, contra a publicada):** gols 2,13 → 1,68 por partida; o goleiro 66,1% → 72,5% (6–16,5 m: 58,7% → 64,6%). Os gols que sumiram são os de escanteio (as cabeçadas sem disputa, de perto) e os de saída de bola roubada perto da área: a mistura de chutes mudou (chutes a menos de 6 m: 0,89 → 0,42 por partida; gols de bola parada 0,61 → 0,42 e de saída roubada 0,75 → 0,50), não o goleiro. O dono decidiu publicar (11/10); a entrega do cabeceio + IA intensa tem de trazer os gols de volta. Testado e descartado nesta parte: o cabeceio a gol espalhando em todo lance (1,67 gols) e a disputa pelo alto desligada também na bola parada (1,90 gols, mas com o escanteio sem disputa — o defeito da publicada).

**Pendente (próxima parte, o goleiro):** o goleiro ainda não sai no cruzamento. É o que falta para o gol por escanteio chegar perto dos 2,6% reais. Por partida, o escanteio já dá ~0,25 gol (2,6 escanteios × ~10%), o mesmo que no jogo real (~10 × 2,6%).

**Medido de novo (12/10, na rede véu de noiva):** o 11,4% do canhão de 123 foi um sorteio favorável. O mesmo canhão com outras 8 sementes dá, na main, 16,7% (1009–1016) e 10,3% (1017–1024), e com 32 sementes (~500 escanteios) 13,5% — a taxa real fica em ~13%, um ponto acima da meta de 12% (na rede véu: 12,1%, 15,3%, 11,8% e 12,7%; a rede não muda o escanteio). O `teste-bolas-paradas` C3 passou a reprovar só quando a contagem prova mais de 12% (binomial, p < 5%), como os vermelhos do `teste-faltas`; descer de verdade é com o goleiro saindo no cruzamento.

### 4.1 Tiro livre indireto perto do gol: a barreira na linha (item 11, Regra 13.2)

| Fonte | O que diz | Onde entrou |
|---|---|---|
| IFAB, Regra 13.2 (theifab.com/laws/latest/free-kicks; The FA) | "All opponents must remain at least 9.15 m from the ball, unless they are on their own goal line between the goalposts" | `bolas-paradas.js barreiraNaLinha` (o goleiro e 6 defensores de um poste ao outro, 0,3 m dentro do campo) e a exceção na `partida.js restricaoParada` (na linha entre as traves pode; fora dela, o ponto permitido mais perto) |
| idem, Regra 13.2 (o indireto na pequena área) | O tiro livre indireto do ataque por infração dentro da pequena área é cobrado na linha dela mais perto | Já era assim (`regras-goleiro.js pontoTiroLivreMao`): a 5,5 m do gol, a barreira vai para a linha |
| idem, Regra 13 (a bola precisa de dois toques no indireto; a barreira de 3+ e os atacantes a ≥ 1 m dela) | Gol direto do indireto não vale; atacantes a 1 m da barreira | A IA rola curto para o companheiro ao lado da bola, que bate; os atacantes seguem a 1 m da barreira (`foraDaBarreira`) |

Antes, só o direto montava barreira, e a restrição empurrava todo defensor para 9,15 m em volta da bola: na cena do recuo
agarrado (o indireto a 5,5 m do gol), o goleiro ia para trás da linha do gol e defensores ficavam a 0,2–3,9 m da bola
(`teste-goleiro-regras` G5e: 0/8 → 8/8; a IA rola curto e o companheiro bate em 7/8).

## 5. Mãos do goleiro, recuo, 8 s e o goleiro na mão do humano (pedidos do dono de 11/10)

Pedidos: "eu não consigo mexer com o goleiro, o goleiro só consegue pegar na mão dentro da área" e "não pode recuo".
Diagnóstico (scratch `diag11/goleiro-regras`): o analógico não movia o goleiro (com a bola na mão a velocidade era 0; a
IA repunha pelo humano aos 3 s), TROCAR nunca escolhia o goleiro, a mão não conhecia a regra (só o "pegou" conferia a
área, pelo centro da bola; com GOLEIRO ele espalmava a 24 m da linha) e todo recuo ia para a mão (o goleiro nem entrava
na disputa da bola livre com o pé).

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| IFAB, Leis do Jogo 2025/26, Regra 12 (theifab.com/laws/latest/fouls-and-misconduct) | Tiro livre indireto se o goleiro, na própria área, toca a bola com a mão depois de soltá-la e antes de outro jogador tocá-la, ou depois de um chute deliberado de companheiro para ele (salvo se ele chutou para repor), ou direto de um lateral de companheiro. Fora da área ele tem as restrições de qualquer jogador. Com a bola sob controle nas mãos ele não pode ser disputado; soltou (ou largou no chão), pode | `regras-goleiro.js`: `maoPermitida` (na área — qualquer parte da bola sobre a linha —, sem `semMao` do time e sem `soltou` dele); `registrarChute`/`registrarToque` (o chute/passe de companheiro liga o recuo; cabeça/peito, adversário ou bola morta desligam); PEGAR com recuo/soltou = `tiroLivre` indireto; a IA pressiona o goleiro com a bola no pé (`ia-tatica.js pressionavel`), nunca com ela nas mãos |
| IFAB, Regra 12.3 (mesma página; mudança de 2025/26) | Mais de 8 s com a bola nas mãos dentro da área = escanteio do adversário, do lado do campo mais perto do goleiro; o árbitro conta os últimos 5 s com a mão levantada | `GOLEIRO.oitoSegundos` (8) e `contagem` (5): `partida.js oitoSegundos` → `escanteio`; o relógio começa com ele de pé (`g.segura.dePe`) e a bola em jogo; o anel âmbar sem texto (`relogioMao`) no lugar da mão do árbitro |
| IFAB, Regra 13 (tiros livres) | Tiro livre indireto do ataque dentro da pequena área: na linha dela, no ponto mais perto | `pontoTiroLivreMao` (a barreira na linha do gol ainda não existe — pendência) |
| IFAB, Regra 16 (tiro de meta) | Os adversários ficam fora da área até a bola estar em jogo | Na montagem os adversários na área vão para fora (corte de câmera) — o mesmo do branch `golaco/bolas-paradas` (e1d409e5) |
| FIFPlay — controles do EA FC 25 (fifplay.com/fc-25-controls) | Goleiro com a bola: Throw/Pass, Drop Kick, Drop Ball (Y/△: soltar no chão e sair jogando), Pick Up Ball (R1/RB); mover o goleiro | PASSE = rola curto; LANÇAMENTO (e CHUTE) = chutão; ENFIADA (Y) = soltar no chão; PEGAR no RB/O e num botão de toque que só aparece com o goleiro com a bola no pé |
| GINX — "How to control the goalkeeper in FIFA 22"; manual do FIFA 20 | "Switch to Goalkeeper": o goleiro controlado anda pelo analógico | TROCAR segurado 0,4 s (`GOLEIRO.trocarGoleiro`) leva ao goleiro; sem a bola o analógico o move (a defesa automática continua: chute lido e mergulho vêm antes); com a bola na mão ele anda até a borda da área (`maoAnda`: 3,2 m/s, 4,5 com CORRER; parede pela locomoção a 0,6 m da linha) |

**Medido** (`tools/teste-goleiro-regras.mjs`, base = a publicada antes desta entrega): recuo do humano agarrado 18/18 →
0/18 (domina com o pé 0 → 18/18); com a bola na mão o goleiro anda 0,00 → 14,4 m sem sair da área; reposição pelo humano
aos 3,03 s → nunca antes de 8 s (8 s → escanteio 0/9 → 9/9); TROCAR segurado 0/3 → 3/3; mão com a bola fora da área (24 m,
GOLEIRO segurado) 12/18 → 0/18; IA × IA (8 partidas): recuo agarrado 2 → 0, adversário na área no tiro de meta 3,5 s → 0.

**Painel** (`tools/painel-equilibrio.mjs`, 144 partidas, sementes 1001–1144, base × agora): com as regras (e o jogador
parado e a PRESSÃO), gols 2,13 → 2,09, chutes 9,6 → 10,0, defesas 66,1 → 69,1% (6–16,5 m 58,7 → **60,8%**, fora da meta
55–60%; de fora da área 86,7 → 87,1%), erro na saída de bola 35 → 32% dos gols, faltas 2,8 → 2,3 por partida. Os gols de
6 a 16,5 m caíram (177 → 164) com as mesmas defesas (252 → 254) — coerente com o fim do tiro de meta roubado com o
adversário dentro da área (erro na saída de bola 35 → 32% dos gols). Duas correções medidas com as mesmas 144 sementes: o
gatilho do condutor lento só contra o humano (63,5% — não era a causa; descartado) e `GOLEIRO.logit.c0Partida` −0,1 só na
partida: 6–16,5 m 59,0%, total 68,0%, de fora da área 86,8%, gols 2,13, impedimentos 1,15, bola parada 29% — tudo o que
estava na meta continua nela (a amostra de 144 varia ±4 pontos nessa faixa: ~420 chutes no alvo).

## 6. Cabeceio na bola rolando e IA intensa com responsabilidade (pedidos do dono de 11/10)

Pedidos: "os jogadores não cabeceiam a bola, de jeito nenhum" e "o jogo tem que ser mais intenso, ninguém do outro time
corre, ninguém marca, mas tem que marcar com responsabilidade e consciência, a IA tem que ser mais inteligente".
Diagnóstico e contraprova (scratch `diag11/cabeceio*`, `diag11/ia-intensa*`): o cabeceio a gol era teletransportado para
o chão no mesmo tick (`finalizarChute` punha a bola rolando), ninguém pulava (o toque aéreo só marcava a bola que passava a
0,6 m, sem tempo de subir), a disputa pelo alto só existia na bola parada e o painel tinha 0 gol de cabeça na bola rolando.
Na defesa, contra quem arranca com a bola o 1º homem ficava parado ou subindo no corredor (3,0 m/s para o próprio gol com o
condutor a 3 m), quem foi batido seguia como 1º homem, a bola roubada saía para a frente do condutor (26% das roubadas
desfeitas pelo mesmo jogador em 1 s) e 30–41% das arrancadas do próprio campo chegavam à área contra o bloco armado.

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| The Analyst (Opta), "fewer headed goals" (theanalyst.com/articles/premier-league-fewer-headed-goals-2024-25) | PL 2023/24: 203 de 1.246 gols de cabeça (16%); ~4,0 cabeceios a gol por jogo, ~1,6 no alvo (~40%); 34,7 cruzamentos por jogo, 8,4 certos (24%) | Linha "gols de cabeça" do painel (8–18%); `ACOES.cabeceio.erroGol` calibrado no canhão de cruzamentos pelo no alvo (~40%) e gol (10–13%) por cabeceio a gol |
| The FA, "Heading guidance — professional football" (2021, dados Opta) | Cabeceios por jogo: zagueiros 7,02, meias 4,93, atacantes 3,65 | A intenção sem botão (`intencaoCabeceio`): no meu terço afasta, na área adversária a gol, no meio passe — quem defende cabeceia mais (o volume do painel é informativo) |
| Premier League (premierleague.com/news/3854577) | Times de jogo aéreo passam de 600 duelos pelo alto por temporada (~17 por jogo) | Ordem de grandeza dos duelos pelo alto no jogo corrido (linha informativa do painel) |
| Fílter et al. 2022 (MMU) | No cabeceio com corrida a cabeça passa ~0,56 m da estatura; último apoio ~0,24 s | `CABECEIO.salto` (o quadril sobe 0,40–0,65 m pela impulsão), `alcanceCabeceio` pela cabeça desenhada, `preparoPulo` |
| Becker 2021 (RPTU) | Força própria do cabeceio com corrida ~8,3 m/s | `ACOES.cabeceio.potencia` (já da Etapa 2) + `redirecao` |
| Mancini et al. 2022, Sports Medicine and Health Science (pmc.ncbi.nlm.nih.gov/articles/PMC9453686) | No pouso do cabeceio com salto o joelho toca o chão com 19–24° de flexão e chega a 69–90°; a altura do pulo de cabeceio fica ~2,5 cm abaixo do salto vertical máximo | `CABECEIO.amortece` (o quadril baixa depois do pouso), o pulo um pouco abaixo do máximo |
| Fases do cabeceio com salto (Shewchenko 2005; Bauer 2001) | Preparação (agacha), impulsão com os braços, extensão do tronco para trás na subida, chicote para a frente no contato, no alto do pulo | `quadroPulo` (`agacha`, braços, `arco`, peso da inclinação) e o contato no alto do pulo (`tc`) |
| Tese da Universidade de Atenas sobre os escanteios da Copa América 2021 (pergamos.lib.uoa.gr/uoa/dl/frontend/en/browse/3329322; 175 escanteios, Wyscout) | O ataque faz o 1º contato em 52,6% dos escanteios; 8 gols (4,6%) | `AEREO.zonaBolaParada` (quem defende ataca a bola só na zona dele) e `ataqueBolaParada` (quem ataca vem na corrida, no tempo da cobrança) — o canhão de escanteios do `teste-bolas-paradas` (meta 35–62%) |
| FIFA Training Centre, "Goalkeeping fundamentals: defending the penalty area"; Keeperstop, "Dealing with crosses" | O goleiro lê se o cruzamento vai ao 1º pau, ao meio ou ao 2º pau e se ajusta antes; postura aberta para acompanhar a bola até o 2º pau | `GOLEIRO.leCruzamento`: a bissetriz do ponto onde a bola desce para a cabeça, não da bola no ar (no escanteio ele ficava no 1º pau e a cabeçada no 2º entrava) |
| Wyscout, glossário PPDA (dataglossary.wyscout.com/ppda) | PPDA médio ~11 (6,7–18,2 nas ligas) | O `teste-pressao` (grupo `etapa3`) |
| Forcher et al. 2024, "Is a compact organization important for defensive success in elite football?" (Universidade de Viena) | A compactação dos jogadores mais perto da bola pesa no sucesso defensivo | Só o 1º e o 2º homem vão à bola; o bloco do corredor acompanha no lugar dele na forma (`acompanhaCorredor`) |
| Andrienko et al. 2017, "Visual analysis of pressure in football" (City, University of London) | A pressão cai com a distância e com o defensor atrás do atacante | O batido deixa de ser o 1º homem (`batido`, `batidoPaga`) |
| Metrica Sports, dados de amostra (github.com/metrica-sports/sample-data) | Com o condutor rápido, ~51% dos defensores a mais de 4 m/s | Referência da contraprova para não exagerar o bloco inteiro correndo (`fBloco` < 1) |
| EA SPORTS FC 27, Pitch Notes (ea.com) | Defesa por "contain"/"jockey" com corrida e o desarme na hora certa | `acompanhar`: conter pela velocidade (a conta do CONTER do humano) e fechar até o bote perto do gol; desarme sem parar de correr |
| Sportsessionplanner, 1 × 1 (já citada na §17 da Etapa 3) | Fechar, conter e dar o bote quando o atacante dá a chance | `IA_DEFESA.corrida.engaja`: longe do gol atrasa a arrancada, perto ele tira a bola |
| FBref (dados Opta), "2023-2024 Premier League Defensive Action Stats" (fbref.com/en/comps/9/2023-2024/defense) | Interceptações por time por jogo: média 8,49 (6,13 o Manchester City a 9,95 o Brentford) | Pedido do dono de 12/10 ("a defesa mal intercepta passe"): linha do painel e referência do `teste-intercepta` em interceptações por time por partida. As nossas partidas têm ~1/3 dos passes e quase nenhum outro jeito de errar o passe (no real ~11% dos passes errados são interceptações; aqui ~60%), então a meta é interceptar mais que a base (8,75) e no máximo 14, com o passe certo no real |
| Opta via The Analyst e Premier League (temporada 2023/24) | ~941 passes por jogo (os dois times) e ~780 certos por jogo → passe certo ≈ 82,9% | Meta do `teste-intercepta`: passe certo 80–86,5% (o real ~80–85% com a margem da amostra; a publicada ficava em 88–89%) |
| FIFA Training Centre, defesa por zona (já citada acima) | O marcador fica do lado da bola e do gol do homem dele, pronto para cortar a linha de passe sem perder o homem | `ia-tatica.js pontoMarcacao`: o marcador (individual ou da zona) puxado `linhaDePasse.sombra[pressão]` para a linha de passe do condutor, a `sombraDist` m do homem |
| Opta, definição de interceptação ("a player intercepts a pass by moving into the line of the intended pass") e tempo de reação a um estímulo visual no esporte (~0,2 s) | O corte é ler a trajetória e chegar à linha antes do recebedor | `cortaPasse`: o 1º ponto da trajetória (`preverBola`) que o defensor alcança da velocidade que leva, com 0,2 s de leitura e 0,1 s antes do recebedor; e no `sim.js` o recebedor que só marcou o domínio não tira a vez de quem foi cortar (antes o canhão do passe arriscado cortava 1 de 92 passes alcançáveis) |
| Contraprova de 11/10 (`diag11/ia-intensa-contraprova`) | Só correr não para a arrancada; falta o desarme lado a lado e não subir no corredor; o trote não pode virar "arrancada" | A ordem das mudanças (bote com `semDominioAte` e a bola para o lado do defensor; acompanhar sem subir; filtro da pressa; o batido; o 1º homem além da linha de engajamento) e `corrida.v` = 6,3 m/s |

**Medido** (13/10; o painel de 144 no GitHub não pôde ser disparado daqui — `workflow_dispatch` com 403 para a integração
da sessão —, então 48 partidas locais, sementes 1001–1048, as MESMAS na main e na branch; ± = intervalo de 95% dos gols):

| Medida (painel) | main (base) | branch | Meta |
|---|---|---|---|
| gols por partida | 1,79 ± 0,35 | 1,50 ± 0,35 | 2,3–3,5 |
| chutes por partida (time 0 / time 1) | 8,5 (4,2 / 4,3) | 6,6 (3,5 / 3,1) | — |
| conversão / no alvo | 19,9% / 62,7% | 22,4% / 67,8% | 9–14% / 28–38% |
| chutes de fora da área / gols de fora | 34,6% / 12,3% | 43,8% / 19,7% | 35–40% / 12–18% |
| passe certo | 88,7% | 85,9% | 75–88% (Opta: 82,9%) |
| interceptações por time por partida | 8,09 | 11,88 | 8,5–14 (PL: 8,5) |
| posses que chegam ao último terço | 46,4% | 41,2% | 35–45% |
| impedimentos por partida | 1,15 | 1,17 | ≥ 1 |
| goleiro: total / 6–16,5 m / de fora | 69,2 / 58,1 / 88,9% | 67,6 / 54,2 / 83,6% | 66–72 / 55–60 / 80–90% |
| origem dos gols: trabalhada / contra-ataque / roubada alta / bola parada | 23 / 10 / 47 / 19% | 36 / 18 / 31 / 14% | bola parada 20–30% |
| gols de cabeça | 6,2% | 9,9% | 8–18% (PL: 16%) |
| duelos pelo alto por partida (bola rolando) | 1,6 (0,0) | 3,5 (1,9) | — |

Onde foram os gols (ablação com `--set`, 48 partidas cada, a mesma base): a defesa contra a arrancada com `corrida.v`
6,3 m/s levava os gols a 0,90 (sem ela, 1,60) — o condutor da IA ainda acelerando ligava o bloco inteiro e o contra-ataque
morria; com 6,8 m/s (só a disparada de verdade; o humano com a bola vai a 7,6) 1,50. O corte do passe sozinho quase não
muda os gols (sem ele, 1,10 contra 0,90), nem a sombra na linha de passe (1,19). O que caiu foi o gol de roubada alta
(47% dos gols na main, ~0,8 por partida — no real ~10–15%): a defesa nova perde menos bola perto da área. Calibrado:
`GOLEIRO.logit.c0Partida` −0,1 → −0,35 (o goleiro tinha ido a 75–79% com menos chances claras), `IA_ATAQUE.contra` bonus
1,0 e 8 s (a retomada no meio vira contra-ataque), `utilidade.chute` 3,0. Falta ~0,3 gol para a main e ~0,8 para a meta:
volume de ataque (chutes 6,6 contra 8,5) — a calibração final fica com a condução curta, como combinado. Testes:
`teste-intercepta` (base: 1/92 passes alcançáveis cortados, passe certo 88,7%, 8,75 interceptações; agora 20/34 = 59%,
85,1%, 11,29; homem livre 77,8% → 75,6%), `teste-cabeceio` e `teste-defesa-corrida` (a base reprova 8 e 6 metas); o defensor do corredor ultrapassado
ficou em 3,3–3,6 m/s (meta ≥ 5; base 3,0) — PENDENTE, não reprova.

## 7. Volume de ataque com a defesa que corta o passe (rodada de 13/10)

Pedido: trazer de volta o volume de ataque sem afrouxar a defesa nova (os chutes tinham caído de 9,2 para 6,8 por partida
no painel de 144 do CI, os gols de 1,81 para 1,42). Diagnóstico (scratch `cabia/dbg-terco.mjs`, sementes 1001–1016): no
último terço as posses eram as mesmas da main (14,9 por partida) — faltavam ações em cada uma (passes 25 → 20, cruzamentos
4,1 → 2,8, chutes da área 3,6 → 2,1), e o gol de roubada alta caía de 1,0 para 0,4 por partida (na main, 30% das
roubadas a ≤ 40 m do gol viravam gol — Opta: ~2%).

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| FIFA Training Centre, "Third player combinations" (fifatrainingcentre.com/en/game/game-analysis/in-possession/third-player-combinations.php) | A combinação em quatro fases: o passe, a devolução de primeira, a corrida para o espaço que o marcador do passador não acompanha e o passe final | A tabela da IA (`tabelaIA`): o passe curto no campo de ataque com espaço à frente sai com a corrida do passador, e quem recebe vê a devolução como enfiada. A devolução de primeira foi medida e saiu (chutes 7,6 → 6,2 e passe certo 85 → 82% em 48 partidas) |
| American Soccer Analysis, "Where goals come from: playing the killer final ball" (2021) | Enfiada: chute de ~0,30 de xG; o cutback acontece ~1,6 vez por partida com 32% de acerto; os dois convertem bem mais que o cruzamento | Valorizar a bola no espaço para quem corre (a tabela vira enfiada). O "passe para quem finaliza" (o valor do passe pela chance de gol do recebedor) foi medido e não mudou os gols (1,73 → 1,71 em 48 partidas): não entrou |
| StatsBomb, "How do Headers compare to Shots?" | Da mesma zona o cabeceio marca ~62% do chute; 95% dos cabeceios são do meio da área | `utilidade.cruzamentoV` 0,25 → 0,35 (com o cabeceio na bola rolando o cruzamento rende gol), sem passar da faixa de gols de cabeça (12–13%; PL 16%) |
| Opta Analyst, "Premier League pressing stats" (2024) | PL 2024/25: 2,5 roubadas altas que terminam em chute por jogo, 0,3 em gol (13% dos chutes delas; 15–17% das roubadas altas terminam em chute) | O gol de roubada alta da main (~0,7 por partida, 37% dos gols) é o defeito antigo (a saída de bola roubada perto da área); a branch fica mais perto do real e não se buscou de volta esse gol |

Também medido e descartado (48 partidas, `--set`): o condutor cauteloso (`manterPeso` 0,85 / `manterLado` 0,7: chutes 7,6 →
4,9), o ousado no campo todo (0,55 / 0,25: chutes 8,4, mas no meio-campo ia para cima da PRESSÃO do humano e sobravam
menos bolas longas — os duelos pelo alto com a bola rolando caíam para ~1,5), mais gente na área no cruzamento
(`TATICA.naArea`) e a defesa da arrancada só a partir de 7,2 m/s (o humano em disparada passava a fazer 1,9 gol por
partida no `teste-defesa-corrida`, meta ≤ 1,5).

Medido (painel do CI, 144 partidas, main × branch, mesmas sementes): ver o relatório do PR #471.

### 7.1 Rodada de 14/10 — onde o volume se perde (diagnóstico, 24–48 partidas locais, decisão no CI)

- **O passador que confere a linha** (Jordet et al. 2020, *Frontiers in Psychology*, "Scanning, contextual factors, and
  association with performance in English Premier League footballers", 9.574 posses: o jogador olha em volta mais antes de
  passar do que antes de qualquer outra ação, e quem olha mais acerta mais o passe). Medido: ~16 passes por partida saíam
  com a linha fechada no toque (risco ≥ 0,8 pela conta do `riscoCaminho`) tendo < 0,2 na decisão — a carga do botão e a
  espera do pé de apoio levam 0,3–0,9 s e a marcação na linha de passe fecha a linha nesse tempo; 2/3 deles eram perdidos
  (um terço das perdas do meio-campo). Desistir do passe quando a linha fecha derrubou esses passes de 16,2 para 3,3 por
  partida, mas não trouxe volume (7,4 → 7,6 chutes, 1,71 → 1,67 gol em 48) e as interceptações voltaram ao nível da base
  (13,1 → 8,0 por time, teste-intercepta A pede ≥ base + 1,5) com o passe certo em 88,6% (meta 80–86,5%): boa parte das
  interceptações novas eram erro do passador. Não entrou — fica para o dono decidir (IA que passa melhor × defesa que
  intercepta mais); uma versão pela `visao` (quem olha mais vê a linha fechar) é o meio-termo natural.
- **Ablação da defesa nova** (48 partidas, base = a branch, 7,4 chutes; a main nas mesmas sementes: 9,4): sem a sombra da
  linha de passe 7,2; sem o corte do passe 7,8; goleiro sem ler o cruzamento 8,0; sem a defesa da arrancada 8,1. Nenhuma
  peça explica sozinha: cada uma tira ~0,5 chute (a soma dá a diferença). O que falta são os chutes da área sem ser de
  cabeça (5,06 → 3,44 por partida) e os escanteios (2,33 → 1,69); os cabeceios a gol quase não mudam (1,44 → 1,19).
- **Pesos do ataque não trazem volume** (48 partidas): `utilidade.chute` 3,6 → 7,1 chutes; `primeira.xg` 0,08 → 7,4;
  `cruzamentoV` 0,45 → 7,5 (base 7,4). O condutor que encara no último terço (`manterTerco`) parecia neutro em 48 (7,4 ×
  7,5) mas vale ~0,4 chute nas 144 do CI (7,3 × 6,9) — de novo, 48 partidas enganam.
- No painel do CI com a IA jogando pelo humano do time 0, só o time 1 perde chute (4,7 → 3,2); sem o controle humano
  (`m.humanos = []`) os dois perdem parecido: a causa é geral, não do lado do humano.

### 7.2 Rodada de 15/10 — passe certo, PRESSÃO que corre e gols (triagem em 48 partidas locais, decisão no CI)

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Premier League / Opta, "Season trends: Quality on rise as midfield takes focus" (premierleague.com/news/1745761) | A parte dos passes que terminam no último terço caiu de ~38% (2006/07) para 28,7% (2019/20), o mínimo da série | Diagnóstico: com a defesa que corta o passe, só ~10% dos nossos passes terminam no último terço e 94% dos passes curtos (< 15 m) dão certo (o meio-campo acerta 91,5%, o último terço só 52%) — o time troca passe de lado. Linha informativa no `teste-intercepta` A |
| Opta via Premier League, "Opta Analyst on long balls" (premierleague.com/en/news/4426039) e Planet Football / Opta (long ball = passe de mais de 35 jardas; 47,3% certos na média da PL) | 2025/26: 849 passes por jogo, 82,6% certos; o lançamento acerta menos da metade | O lançamento mais cedo (`lancamentoMin` 25, `lancamentoP` 0,6–0,8) foi medido: os nossos lançamentos acertam ~0–4% (bola alta sem ninguém ganhando) e os gols caíam (1,31 em 48); não entrou |
| The Analyst (Opta), PL 2023/24: 34,7 cruzamentos por jogo, 24% certos (já citada na §6) | Cruzar é ~3,7% dos passes | Aqui ~1,4% (o cruzamento quase só sai com 2+ na área) — ver o candidato abaixo |
| Driblab, "on-ball pressures" (driblab.com/blog/arrigo-on-ball-pressures); StatsBomb, "Under Pressure" (blogarchive.statsbomb.com) | Passe "sob pressão" = defensor a ≤ 2 m do passador; a taxa de acerto cai sob pressão | Medido no jogo: livre 93,6%, adversário a 2–4 m 89,5%, a ≤ 2 m 72,9% — a queda existe; o excesso de acerto está no passe curto sem pressão no meio-campo |
| EA SPORTS FC 27, Pitch Notes (ea.com/games/ea-sports-fc/fc-27/news/pitch-notes-fc27-gameplay-deep-dive) | Alcance de interceptação da IA reduzido; o defensor controlado alcança mais que o da IA | O corte da IA segue pela física (leitura 0,2 s, nada de corte mágico); a folga por zona do candidato abaixo seguia isso |
| Reynolds, "Steering Behaviors For Autonomous Characters" (GDC 1999), *obstacle avoidance*; GameDev.net, "American football AI" (gamedev.net/forums/topic/461155) | O agente olha à frente na direção do movimento e desvia do obstáculo mais perto que cruza o caminho; em jogos de futebol americano o recebedor soma "ir ao ponto" e "fugir dos adversários" | `defesa.js desviarCorpos` (ENTROU): o chamado da PRESSÃO em disparada contorna o corpo mais perto à frente (0,7 s de corrida, a 0,8 m dele) — trombadas com quem não é o condutor 4,2 → 2,1 por 100 lances, M5 80 → 83% |

**Candidato medido e NÃO adotado** (9080b9ba, revertido): corte com a folga por zona (`IA_DEFESA.livre.antes` [meu terço,
meio, terço deles] = [0,2, 0,05, 0,1]), `riscoMentalidade` × 1,2 e `cruzamentoP` com um na área 0,06 → 0,2. No
`teste-intercepta` resolvia o passe certo (86,5 → 84,4%, interceptações 10,75, chutes 6,7 → 9,7 nas 12 partidas), mas no
painel de 144 do CI os gols ficaram em 1,70 (main 1,85; antes 1,71), o goleiro de 6 a 16,5 m saiu da faixa (60,0%) e 7 testes
reprovaram (duelos pelo alto 1,25 por partida, gols do sprint 1,58, faltas 1,25 por partida, PRESSÃO M1 e M4, e os do replay
e dos treinadores da #479). Lição de novo: a triagem em 48 partidas (V7 +0,25 gol) não resolve efeitos de 0,2 gol, e os
testes no fio da navalha mudam com qualquer trajetória nova.

Diagnóstico do M5 (o chamado a > 4 m, ≥ 1 s depois, a ≥ vCorrida): ~1.000 dos ~5.400 passos que reprovavam eram o chamado
pedindo disparada (CORRER, analógico cheio) e ainda acelerando — no passe do adversário o alvo muda de lado, o corpo freia
na linha (jogador.js: inversão além de 112°) e arranca de novo; parte vinha de trombadas. Testados e descartados: contar a
inversão no tempo de chegada da escolha (`tempoChegada`: +1 ponto no M5, dentro da variação de 8 partidas) e a histerese só
sem curva grande (sem ganho). Achado e NÃO aplicado (pendência): o domínio marcado de quem ia receber o passe cortado ficava
de pé com a bola no pé do adversário (~1.000 passos por partida, de frente a até 1 m/s, até 3,7 s); tirá-lo melhora a
reação na hora da perda, mas derruba o M3 da PRESSÃO (o 2º companheiro mais perto em 2 s: Δ 1,89 → 1,39 m, meta 1,5) — com
o recebedor livre para recompor, ele fica perto do condutor com e sem o botão — e o M5 (83 → 77%).

Defeito de desenho corrigido (o que a leitura 0,15 do corte tinha exposto, §7.1 do relatório de 14/10, aparecia de novo com a
trajetória nova): no pulo do cabeceio o pé que saía do chão no meio do passo caía para o chão no 1º passo do voo
(`cabeceio.js pesNoAr`: 6,8 cm num quadro, 1,11× o limite do `teste-patinacao`). Agora ele parte da altura que tinha e a
sobra some até o pouso (`teste-cabeceio` F4: 3 quadros acima do limite → 0, pior 1,05× → 0,77×). Muda o treino em passos
raros (`hash-igual`: ataque-roteiro diferente a partir do passo 4800 da semente 3, um pulo com o pé no ar).

Defeitos da câmera e dos treinadores que os gols da partida do #471 expuseram (CI do 9933ea0e; desenho, o hash da partida
não muda):
- `teste-tecnicos` T13 (treinador × jogador ≥ 0,5 m) — PENDENTE: o ponto calmo da IA (`ia-tatica.js alvoCalmo`) gira aos
  poucos e, com a bola saindo pela lateral, o caminho girado levava o jogador 106 em arco 4,75 m para fora da linha, pela
  área técnica, a 6,5 m/s junto do fundo dela (0,46 m do treinador, semente 7). O treinador não tem para onde fugir (está no
  fundo da área e o jogador passa entre ele e o campo). Corrigir na IA (o giro que sairia do campo vira de uma vez:
  mín 0,46 → 2,23 m, 216fac2c) dispara em ~3/4 das partidas — mesmo só dentro da área técnica — e reembaralha a amostra de
  todos os testes da partida: no CI do 216fac2c reprovaram por pouco 4 que passavam (trote da IA 0,60 m, meta ≤ 0,59;
  tiros livres no alvo 17,7%, meta ≥ 18%; interceptações 10,00, meta ≥ 10,25; PRESSÃO M4). Voltou a partida do 9933ea0e; o
  caso fica com a correção dos treinadores robustos da main (golaco/replay-robusto) ou com uma rodada própria de IA.
- T5 (mão ≤ 0,15 m por passo): a reação ao gol misturava as juntas em 0,2 s fixos e a mão que vinha das costas para os
  braços em V corria 9 m/s (0,152 m num passo). A mistura da reação cresce com o caminho da mão (`TECNICOS.maoPicoGol` 8,1
  m/s no pico do smoothstep, a mesma conta da troca comum): 0,152 → 0,146 m, com a mão acima da cabeça ainda em 0,28–0,37 s.
- T7 (comemoração ≥ 3 s): artefato do teste — o laço parava no apito final e cortava a comemoração de um gol nos últimos
  segundos (2,48 s). A medida segue 3,6 s depois do fim sem andar a partida (o T8 conta os gestos só até o apito, como
  antes): 2,48–3,50 → 3,50 s.
- `teste-replay-anel` G9 (olho do treinador ≤ 0,15 m da cabeça): no pulo/agachar de uma vez da reação ao gol o atraso da
  gaussiana levava a lente a 0,157 m. O olho suavizado fica a ≤ 4 cm do bruto (`REPLAY.treinador.olhoMax`).
- G8 (≥ 48 gols com autor na amostra): com ~1,6 gol por partida, 28 partidas davam 44; a amostra cresceu para 36.
- G7 (a boca do gol no quadro da 1ª pessoa em chute − 0,5 s; apareceu com a trajetória do 216fac2c, semente 9 — o caso real
  fica corrigido mesmo sem ela): o
  cruzamento rasteiro chegava a 140° do gol e, puxando o olhar 60% da bola para o gol, a boca do gol ficava a 54° do centro
  (fora dos 45° do quadro). O olhar antes do chute fica a ≤ 30° da boca do gol na horizontal (`REPLAY.primeira.golAntes`):
  54 → 38°, no quadro nas três telas.

Candidato do passe certo sem o corte por zona (o que sobrou do 9080b9ba): `IA_ATAQUE.riscoMentalidade` × 1,2 (o condutor
aceita mais risco no passe para a frente; Opta/PL: 28,7% dos passes terminam no último terço, aqui ~9%) e
`utilidade.cruzamentoP` com um na área 0,06 → 0,2 (The Analyst: ~3,7% dos passes são cruzamentos, aqui ~1,3%). Na partida do
9933ea0e, `teste-intercepta` A (12 partidas, sementes 301–312): passe certo 86,7 → 86,0%, interceptações 10,79 → 10,25 (meta
≥ 10,25: no limite), último terço 9,4 → 11,0% dos passes, cruzamentos 1,3 → 2,4%, chutes por partida 6,6 → 8,5. O
`teste-defesa-corrida` reprovava os gols do roteiro sprint com 12 partidas (1,58; a mesma conta foi de 1,42 a 1,67 entre
versões que não mexem na defesa da arrancada): com 24 partidas, 1,21 (9933ea0e) → 1,29 (candidato), meta ≤ 1,5 — a amostra
cresceu para 24. Decisão pelo painel de 144 do CI.

Gols de fora da área (painel do bf918606: 11,5%, meta 12–18%; goleiro de 16,5 m ou mais 86,2%, meta ~85%):
| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Premier League / Opta, "Why are players shooting less from long range this season?" (premierleague.com/news/4272809) e Jonathan Wilson (The Guardian, dados Opta) | 2024/25: 11,5% dos gols de fora da área, o mínimo desde 1992; 2006/07: 20,2%; desde 2003/04, 14,3% em média, com o chute de longe convertendo ~3,7% | O nosso 11,5% é o do ano mais baixo; a meta 12–18% fica com a média. O chute de fora daqui já converte ~6,7% (poucos chutes e precisos demais: 65% no alvo), então o ajuste não aumenta o volume de chutes de longe (`chuteLonge` fica em 0,25, os chutes de fora já estão em 36,9%, meta 35–40%) |
| The Analyst / Premier League, goleiros 2024/25 (premierleague.com/news/4293708; theanalyst.com) | O melhor goleiro da PL defende 73,5% dos chutes no alvo; o pior, 51,5% | O total daqui (69,2%) fica na meta 66–72%; o ajuste mexe só no chute de longe |
`GOLEIRO.logit.cLongePartida` −0,035 por m de chute além de 15 m do goleiro (só na partida; o treino e o pênalti não mudam):
`teste-bolas-paradas` D4 (tiros livres de 18–31 m) gol 8,5% (meta 2–12%), `teste-goleiro` e `teste-mergulho` PASSOU,
hash-igual IGUAL. Decisão pelo painel de 144 do CI.

## 12. Bolas paradas no estilo FIFA: câmera atrás do cobrador e linha de trajetória com curva (pedido do dono, 16/10)

Pedido (com a imagem do EA FC: câmera baixa atrás e ao lado do cobrador do escanteio, uma linha amarela → azul saindo da
bola e o rótulo "CHIP" embaixo): "nos escanteios, pênaltis, faltas e tiros de meta, quero que tenha igual no fifa, uma
espécie de 3ª pessoa, quase uma 1ª pessoa mas não é, que fica atrás do jogador [...] e eu quero que tenha essa linha no
escanteio, e na falta, que tenha como colocar curva".

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Red Bull, "EA Sports FC 25 set piece guide" (redbull.com/gb-en/ea-sports-fc-25-set-piece-guide) e Team Gullit, "EA FC 25 set pieces" (teamgullit.com/ea-sports-fc-25/set-pieces) | Falta: o analógico esquerdo mira (alinhando com a barreira), o direito põe a curva, a força é segurar o chute (~1,5 barra perto da área, ~2,5 mais longe); o atributo do cobrador manda na curva e na precisão | A divisão dos controles: o analógico GIRA a mira, a carga do botão é a força e a curva é um controle à parte (analógico direito no controle; Z/X no teclado; dois botões CURVA no toque); o efeito máximo e o erro saem do atributo (`MIRA.giroAtrib`; o erro do chute/lançamento do jogo) |
| fut.gg, "FIFA 23 Guide: How To Take Free Kicks"; Charlie Intel, "FIFA 23 set pieces" (charlieintel.com/fifa-23/fifa-23-set-pieces-free-kicks-corners-penalties-188966) | No sistema novo de falta a linha de trajetória mostra só os primeiros metros; um texto diz o tipo de batida que está montada; a força pelo botão | No CHUTE a gol a linha vai só até 4 m além da barreira (`MIRA.linhaChute`; sem barreira, 11 m): mostra se passa por cima dela e como a curva começa, não onde entra (a falta continua difícil). O rótulo de COMANDO do tipo (ALTA, TENSA, CHUTE, CURTA, LONGA) embaixo, no lugar do "CHIP" da imagem |
| A imagem do dono (EA FC) | Câmera baixa (~altura de uma pessoa), atrás e um pouco ao lado do cobrador, a área no meio do quadro; a linha sai da bola até a área (escanteio: a trajetória inteira) | `CAMERA_BOLA_PARADA`: 4,6 m atrás, 1,9 m para o lado (o cobrador fica de um lado da bola), 2,6 m de altura; o olhar e o fov pela conta (a bola a 76% da altura do quadro, o alvo a 40%). No escanteio, no tiro livre longe e no cruzamento a linha vai até a bola cair |
| Passmore et al. 2012; Whiteside 2010 (já na §4 e na PESQUISA-ETAPA2) | Magnus pela razão de giro; efeito de 30–40 rad/s no chute de falta | A curva é giro no eixo vertical (`MIRA.giro` 38 rad/s × 0,7–1 pelo atributo) pela MESMA física da bola (bola.js): a linha é a simulação passo a passo da própria bola (`mira.js simularLinha`), então a bola de verdade passa a 0,0 cm dela sem o erro do cobrador (`teste-mira` A) |

Medido (`teste-mira` E, canhão de 96 escanteios e 96 tiros livres diretos de 18–30 m com o humano roteirizado; a mesma conta
na main com o humano de antes: o analógico para a zona / o canto e o botão):

| | antes (main) | depois (mira perfeita pela linha) | real |
|---|---|---|---|
| escanteio do humano: gol em ≤ 8 s | 5,2% (5/96) | 10,4% (10/96) | 2,6% (Copa 2022); a IA × IA do jogo: ~13% (`teste-bolas-paradas` C3) |
| tiro livre direto do humano: gol · no alvo | 3,1% · 11,5% | 8,3% · 13,5% | 5–7% (pedido); Opta 2,4–4,4% |

O roteirizado do "depois" é o teto: acha a melhor mira simulando a trajetória INTEIRA (a pessoa só vê os primeiros metros
na falta) e acerta a força no tick. Os dois ficam nas faixas dos canhões da IA (escanteio ≤ 12%, falta 2–12%). O gol de
escanteio acima do real é o do jogo inteiro (o goleiro ainda não sai no cruzamento: pendência da Etapa 4, parte 3b).

### 12.1 A mira minimalista com a cara do TM e a curva por gesto (item 65; dono, 23/10)

Pedido (com o print de um escanteio): "essa seta, essa reta ... tem que estar com a cara do Total Match, alguma coisa mais
minimalista, e tem que ter alguma forma de botar curva nas bolas paradas; não tá legal ... tem que melhorar de vdd". Contrato:
`CONTRATOS.md`, "Cobrança mirada e câmera da bola parada" (a tela e a curva no toque). A física da bola NÃO mudou (a linha é a
mesma simulação; `teste-mira` A, 0,0 cm).

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| EA, ajuda oficial das faltas (help.ea.com/en/articles/ea-sports-fc/free-kicks/); FUTWIZ e EA, PlayStyle Dead Ball (futwiz.com/fc24-tutorial/deadball-playstyle; ea.com … fc-24-playstyles-deepdive) | "Use the on-screen trajectory line as a guide"; o ponto de contato muda o efeito; o Dead Ball deixa a linha "longer" / "maximum length" (o comprimento é equilíbrio) | A linha continua a física e mostra a MESMA informação de antes (a dificuldade não muda sem o dono): onde a pessoa via o fim, vê o ANEL do alvo; encurtar a linha (estilo EA) ficou como escolha do dono (P3b) |
| Charlie INTEL e FUT.GG, FIFA 23 (charlieintel.com/fifa-23/fifa-23-set-pieces-free-kicks-corners-penalties-188966/; fut.gg/news/fifa-23-guide-how-to-take-free-kicks/); Operation Sports, FC 25 (operationsports.com/ea-fc-25-how-to-master-set-pieces-explained) | A linha curta "for the first few meters"; o esquerdo mira, o direito põe o efeito; um marcador na bola e um rótulo do tipo | No CHUTE a gol a extensão de antes (a barreira + 4 m); a curva NA BOLA (o arco verde ao lado dela, no espaço do jogo, não num painel); o rótulo do tipo SAI (tela sem texto; P7) |
| EarlyGame, FC 24 (capturas 4K medidas: earlygame.com/guides/fifa/ea-fc-24-free-kick-guide); THE GUIDE e Reddit (capturas de escanteio do FC 24 e 26) | Largura ~0,5–0,7% da altura, igual perto e longe, sem seta, a ponta esmaecendo, sem contorno | Largura CONSTANTE em px (miolo 2 px + contorno 1 px no celular, 3,6 + 1,4 no PC: ~1% da altura com o contorno), esmaecendo no fim, sem seta |
| FC Mobile: EA, controles de bola parada (ea.com/playtesting/news/gameplay-controls-guide-set-pieces); wiki (easportsfcmobile.fandom.com/wiki/Player_actions); fifamobileguide.com/gameplay-controls | No celular as variações da batida são ARRASTOS NO PRÓPRIO BOTÃO ("press the 'shoot' button and swipe"); "curve while you swipe" | O gesto: segurar o CHUTE ou o LANÇAMENTO (a força) e arrastar o polegar para o lado (a curva); os dois botões CURVA saíram |
| Konami: manual do eFootball (konami.com/efootball/en/page/mobile_controller), Touch & Flick (…/new_controls), PES 2019 (dds.konami.com …/control_set.html); PES Mastery (pesmastery.com/efootball-freekick-tutorial/) | A curva entra DURANTE a carga, no mesmo gesto da força ("Hold … until the kick is taken"); flick no botão de chute para o lado | A curva por arrasto durante a carga (o arrasto não pausa a força); a curva fica até a batida |
| PGA TOUR 2K23 (pgatour.2k.com/2k23/up-your-game/shot-types/); Miniclip 8 Ball Pool (support.miniclip.com …) | O arco da trajetória se redesenha AO VIVO enquanto se molda a tacada; o efeito é opcional (o centro por padrão) | A linha dobra e o arco cresce no MESMO quadro em que o mundo muda (teste-bola-parada-tela 5); com curva 0 nada aparece |
| WCAG 2.1, SC 1.4.11 (w3.org/WAI/WCAG21/Understanding/non-text-contrast.html); Xbox Accessibility Guideline 102 (learn.microsoft.com … /102) | Elementos gráficos ≥ 3:1 contra o pior fundo; linha fina sai mais fraca; contorno preto/branco | O miolo BRANCO (a única cor ≥ 3:1 em todo gramado medido, 3,7–8,0:1; o verde do TM sozinho dá 1,6–2,2:1 de dia) e o contorno preto; a meta L5 |
| Esri, "casing" (esri.com/arcgis-blog/…/make-lines-legible-and-pop-with-casing); Geoapify/MapLibre (dev.to/geoapify-maps-api/…) | Um contorno contrastante em volta da linha a deixa legível em qualquer fundo (4 px + contorno escurecido) | O contorno `#050807` a α 0,8; a meta L5b (em qualquer fundo, o miolo ou o contorno ≥ 3:1) |
| three.js r170 (LineBasicMaterial: `linewidth` sempre 1 no WebGL; LineMaterial dos addons) | A largura em px precisa de geometria própria; o LineMaterial pede MSAA para o antisserrilhado e outra chamada para o contorno | Uma fita própria de 2 vértices por ponto, a largura em m pela largura em px (`w = px × 2 × profundidade × tan(fov/2) / H`), um ShaderMaterial com o antisserrilhado por `fwidth` (a Média e a Baixa não têm MSAA), uma chamada; `renderer.compileAsync` na carga do módulo |
| Hoober (zonas do polegar; gizmodo.com/how-to-design-for-thumbs-in-the-era-of-huge-screens-1636955848 e alistapart.com/article/how-we-hold-our-gadgets); cursa.app (controles de toque: cursa.app/en/page/touch-controls-for-mobile-games-input-patterns-and-feedback); Norman & Nielsen, "Gestural Interfaces: A Step Backward in Usability" (resumo: ignorethecode.net/blog/2010/05/30/nielsen_and_norman_on_gestures/) | O polegar direito nos botões e o esquerdo no analógico (gesto de dois dedos não cabe); arrasto contínuo com zona morta, só o eixo dominante e retorno visual no toque; gesto é invisível e precisa de sinal | Zona morta de 10 px, degrau de 14 px, histerese, só o eixo horizontal; o sinal: os chevrons ‹ › dentro dos dois botões (só na cobrança mirada) e o arco junto da bola |
| Alvos de toque, Apple 44 pt e Material 48 dp (resumo: specification.website/spec/accessibility/touch-target-size/) | O mínimo de um alvo de toque | Nenhum alvo novo: o gesto mora no CHUTE e no LANÇAMENTO, que já passam do mínimo; os dois botões CURVA saíram |
| IGGM, escanteio do FC 24 (iggm.com/news/fc-24-5-best-corner-techniques-to-help-you-score-consistently); Red Bull/Team Gullit, FC 25 (redbull.com/gb-en/ea-sports-fc-25-set-piece-guide); EarlyGame ("Keep the right stick untouched!") | Mirar a linha no meio da pequena área; a curva natural vem do pé do cobrador; os profissionais quase não mexem no analógico direito | A curva padrão continua 0 e, com ela, NADA de arco na tela (C1); a mira padrão do escanteio continua a marca do pênalti; o arco só aparece quando a pessoa pede curva |
| EA, deep dive do FC 26 (ea.com/games/ea-sports-fc/fc-26/news/pitch-notes-fc26-gameplay-deep-dive) | Mudanças em atribuições de bola parada e corridas no escanteio; nada novo no desenho da linha | A referência do desenho continua a das capturas do FC 24 (e a do FC 26, igual) |
| Destructoid, eFootball 2025 (capturas: destructoid.com/how-to-score-free-kicks-in-efootball-2025/) | Sem linha de trajetória: a mira é o centro da câmera e só aparece uma barra de força fina embaixo da bola | O "mínimo absoluto" como régua do minimalista: além da linha, só o anel e o arco, e nenhum painel; tirar a linha mudaria a dificuldade (não foi feito) |
| Score! Hero (apps.apple.com/gb/app/score-hero/id847492141; trustedreviews.com/score-hero-review); FIFA Mobile sem botões (o gesto curvo) | A curva desenhada pelo caminho do dedo; a força pela velocidade do gesto | Descartado (opção B da comparação): impreciso, a força deixaria de ser a carga e brigaria com o analógico da mira |
| BakkesMod "Predictdator" (bakkesplugins.com/plugins/view/117), Rocket League | A previsão da bola só existe em treino, por plugin, com o comprimento configurável | Nada a aproveitar no desenho; reforça que o comprimento da linha é escolha de dificuldade (P3) |
| Emanuele Feronato, Box2D (emanueleferonato.com/?p=4798); Construct (construct.net/en/tutorials/create-trajectory-projectile-1404) | A linha de mira pela simulação passo a passo, um ponto por passo, esmaecendo | É o que `preverMira` já fazia (a linha = a física); o esmaecer no fim |
| Fóruns de desenvolvedores, opinião (gamedev.net/forums/topic/716007-trajectory-line-indicator-discussion/ — 403 para leitura direta, pelo resumo da busca —; itch.io/post/13404968; construct.net/en/forum/construct-3/how-do-i-8/create-dotted-preview-ball-182760) | Linha curta que esmaece; a linha tem de ser exata ou o jogador deixa de confiar; o comprimento é um botão de dificuldade | A linha continua exata (0 cm); esmaece no fim; o comprimento ficou o de antes, com as alternativas no "Depende do dono" 17 (P3) |
| imagico, "Drawing the lines" (imagico.de/blog/drawing-the-lines/; NÃO conferido direto — a página pediu verificação —, pelo resumo da busca) | Tracejado ou pontilhado lê pior sobre fundo movimentado | Linha contínua, sem tracejado nem pontos |
| Ledermann, TU Wien 2022 (repositum.tuwien.at/handle/20.500.12708/139892) | Os tamanhos mínimos de símbolos e linhas das telas antigas estão superados nas de alta densidade | O miolo de 2 px CSS (4 px físicos no dpr 2) com o contorno, na faixa do EA (0,45–0,74% da altura) e acima do "fino demais" da WCAG |
| Fagerholt & Lorentzon, "Beyond the HUD" (Chalmers/DICE 2009: publications.lib.chalmers.se/records/fulltext/111921.pdf, lido pelo resumo de terceiros) | Informação espacial dentro do mundo em vez de painel, quando ela não se perde | O anel e o arco no espaço do jogo (na bola e onde ela cai); o painel `#mira` saiu |

Medido (a mesma régua do mapa do item 65 e dos testes; base 2a13ca14 → depois):

| | antes | depois | meta |
|---|---|---|---|
| largura da linha, p95 (844×390 · PC) | escanteio 6,0 · falta 6,1 · tiro de meta 11,3 px · PC 11,0 / 11,2 / 20,8 px | 3,6 · 3,7 · 3,6 px · PC 6,0 / 6,2 / 5,8 px | ≤ 4,8 · ≤ 7,5 px |
| largura constante (p95/p5) | falta 2,3 · tiro de meta 2,6 | 1,03–1,14 | ≤ 1,35 |
| área da mira (dia, 844×390) | escanteio 0,34% · falta 0,13% · tiro de meta 0,33% | 0,23% (68%) · 0,09% (71%) · 0,14% (43%) | ≤ 75% / ≤ 110% / ≤ 75% |
| contraste do miolo × o gramado no mesmo ponto (tiras na parte cheia, dia e noite) | amarelo 2,1–3,2, azul 1,2–2,4 de dia (o mapa) | ≥ 3:1 em 95–100% das tiras (pior 2,90:1 numa tira do escanteio de dia no 844×390); em qualquer fundo — a barreira, as placas, a rede —, o miolo ou o contorno ≥ 3:1 em 100% (pior 3,38:1) | ≥ 3:1 em ≥ 95% |
| amarelo/azul que a mira põe | quase toda a máscara (1.000–2.300 pixels) | 0 | 0 |
| o anel do alvo no escanteio (844×390) · o arco por degrau | — · — | 27,7 × 8,8 px, 100% fora do HUD · 5,0–6,5 px no celular, 10,0–11,3 no PC | ≥ 20 × 6 px · ≥ 4 / ≥ 8 px |
| HUD na cobrança (844 / 667 / 640 / 568, pior caso) | 10,53 / 12,95 / 13,14 / 14,45% | 8,16 / 10,05 / 10,02 / 10,79% | 11 / 11 / 11 / 12% |
| texto fora do placar na cobrança · botões CURVA | o rótulo ALTA/CHUTE · 2 | 0 · 0 | 0 · 0 |
| 568×320 com o entalhe: o painel × o CORRER | −11 px (sobrepostos) | nada encosta | ≥ 4 px |
| curva no toque, 0 → +1 | 4 toques nos botões CURVA (ou 0,70 s segurando) | um arrasto de 52 px; o mundo em +1 0,003–0,012 s depois do dedo (30/60/120 qps) | ≤ 0,2 s |
| custo da mira | +1 chamada, +48 a +528 triângulos | +1 chamada, +24 (tiro de meta) a +136 (escanteio com o anel; +32 com o arco de 112°); nenhum programa WebGL novo na 1ª cobrança, compilado na carga do módulo (a meta, desde a revisão 1, prova isso: a mira nunca desenhada até a 1ª contagem; sem o `compileAsync`, 33 → 34; a base também não criava, porque o material dela já existia) | ≤ +1 · ≤ +500 · +0 |

O que não deu para conferir (da pesquisa): o nome "Precision Free Kick" não aparece em nenhuma fonte da EA achada (fica o
sistema documentado: ponto de contato + linha curta + força); o mapeamento dos números do manual da Konami (⑨ = analógico
direito, ⑩ = esquerdo, ⑥ = R2) foi deduzido da própria tabela; os metros que a linha do EA mostra (~9–10 m na falta, um terço
a metade do caminho no escanteio) são medidas em capturas (uma falta e dois escanteios), não especificação; gamedev.net,
imagico.de, a página de "shot shaping" do PGA 2K25 e as imagens da Operation Sports e da IGGM bloquearam a leitura direta (o que
delas está aqui veio do resumo da busca). O contraste do nosso gramado foi tomado das cores do código na pesquisa e MEDIDO
depois nos prints de dia e de noite (a seção 7 do `teste-bola-parada-tela`). O gesto e o antisserrilhado não foram
conferidos num celular de verdade (o toque é o do CDP no Chromium, a GPU é a SwiftShader): "Depende do dono" 17 na FILA.

### 12.2 O que sobrou da bola parada na tela (itens 88, 89, 90 e 91, categoria F)

Achados na revisão do item 65 e do item 66 (FILA): o tiro de meta da pessoa com a bola debaixo do CORRER nas telas baixas
(88), a câmera alta do escanteio de lá colada numa bandeira da torcida (89), os botões da defesa na montagem da bola parada
da pessoa (90) e as outras marcas no gramado ainda com o desenho antigo (91). Contrato: "Cobrança mirada e câmera da bola
parada", partes do item 88, 90 e 91. Só desenho e página: `hash-igual` e `hash-partida` IGUAIS, `fecho-hash --diff` 0.

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Apple, WWDC26 "Make your game great with touch" (developer.apple.com/videos/play/wwdc2026/358/; o resumo da sessão) | Os controles de toque ficam nas áreas seguras, perto dos polegares, "to avoid obscuring gameplay" | A bola e o começo da linha nunca debaixo de um botão (meta 8); a câmera sobe o quadro nas telas baixas, os botões não mudam de lugar |
| EA, controles de bola parada do FC Mobile (ea.com/playtesting/news/gameplay-controls-guide-set-pieces; a §12.1) | Na bola parada do jogador, os botões da cobrança (o chute e o passe) desde que a cena começa | A fase dos botões na montagem é a do time que cobra (item 90): o CHUTE no botão grande desde o apito |
| WCAG 2.1, SC 1.4.11, e o "casing" da Esri (a §12.1) | Gráfico ≥ 3:1 contra o pior fundo; o contorno escuro deixa a linha legível em qualquer fundo | As marcas no gramado com o traço da mira: o miolo na cor e o contorno preto do TM, com ≥ 2 pixels do aparelho (com 1 px, no PC, o verde não chegava a 3:1 no gramado claro de noite) |
| Fagerholt & Lorentzon, "Beyond the HUD" (a §12.1) | A informação espacial no mundo, quando ela não se perde | A queda da bola alta e as opções do lateral continuam no gramado, sem texto; a escolhida pela cor (o verde do que a pessoa escolhe, como o anel do alvo da mira) e pela onda |

**O tiro de meta nas telas baixas (item 88).** A lente da câmera do tiro de meta fica à esquerda do goleiro e põe a bola na
metade da direita da tela, a 0,76 da altura: em 667×375 e 568×320 com o entalhe ela caía debaixo do CORRER. À direita dela fica
o PASSE: para o lado não há saída. Nas telas com toque de até 375 px de altura o quadro sobe (`CAMERA_META_BAIXA`: a bola a 0,64,
o alvo a 0,30). A folga da bola (o disco + 6 px) até o botão mais perto, base → agora: 667×375 com o entalhe −17 → 22,2 px; 568×320
com o entalhe −6,3 → 15,4; 568×320 2,4 → 39,3; 640×360 8 → 48,8; 667×375 9,5 → 52,2; 844×390 igual (77,7, fora da regra). O fov 59 → 62°;
a cabeça do cobrador sobe de 45 para 35% da altura (inteiro no quadro). As outras saídas medidas: só a bola a 0,68 abria o fov a 72°
(a bola 23% menor) e a lente 3,6 m mais longe a 74° (40% menor) — saiu a que muda menos o quadro.

**A bandeira colada na câmera do escanteio de lá (item 89).** Já resolvida na main pela revisão R2 do item 65 (as bandeiras de
mastro abaixam pela distância à lente, `bandeiras-dados.js alturaPelaLente`, e os sinalizadores apagam perto dela,
`forcaPelaLente`): na seção 2b do `teste-bola-parada-tela` a mais perta fica a 9,0 m da lente (0,3–0,4% do quadro, a 266–600 px
da bola) nas 3 telas, e a festa a ≥ 70% da altura da tela longe da bola. Conferido também no Modo Livre (a câmera da bola parada entra por cima das
dele e manda a lente às bandeiras do mesmo jeito): no escanteio de lá da pessoa, com as câmeras TV, Alta e Atrás (844×390, Alta),
a bandeira de pé mais perta a 9,2 m da lente (sem o abaixar, 1,7 m). Nada mudou no código.

**Os botões na montagem (item 90).** A posse ficava sem dono da bola morta até o cobrador pegar a bola (~1 s) e, passada a
histerese de 0,25 s, a página mostrava os botões da defesa: o CHUTE só voltava ao botão grande na hora de cobrar. Agora a fase
da montagem é a do time que cobra (`main.js faseDoMundo`). Quadros com os botões do ataque nos 240 da montagem da falta e do
escanteio da pessoa (seção 5b): 181 e 180 → 240 e 240; a falta do adversário segue com a defesa desde o 1º quadro.

**As outras marcas no gramado (item 91).** O traço da mira foi para `render/traco-tm.js` e vale na queda da bola alta (o anel
VERDE de 0,9 m com o contorno e a onda; sem o ponto do meio) e nas 3 opções do lateral (a escolhida VERDE, maior, pulsando e com
a onda; as outras BRANCAS a 80%). Seção 9 do `teste-bola-parada-tela` (PC 1280×720 e celular 844×390, dia e noite; a máscara
com × sem a marca no mesmo quadro):

| | antes | depois | meta |
|---|---|---|---|
| chamadas de desenho (lateral · queda) | +6 · +6 (transparentes dos dois lados: 2 passadas por malha) | +1 · +1 | ≤ 1 |
| pixels amarelos postos pela marca (lateral) | 114–311 (a escolhida era 0xffd84a) | 0 | 0 |
| pontos do anel à vista com contraste ≥ 3:1 (de 24) | lateral 8–12, queda 0 | 24 em todos (PC e celular, dia e noite) | ≥ 95% |
| a escolhida verde (pixels da máscara no verde) | 0% (amarela) | 65–78% | ≥ 20% |

## 13. Goleiro realista: defesa pela dificuldade, encaixe × espalmada, set, 1×1 e saída no cruzamento (pedido do dono, 15/10)

Pedido: "os goleiros se movimentando melhor e as espalmas e as seguradas de bola mais realistas, ele defende mais bolas
difíceis do que fáceis" — e a pendência #114 (sair no 1×1 e no cruzamento). O diagnóstico (canhão da main, 16 partidas,
2.535 chutes no alvo) achou: a chance de defesa só pesava a distância do chute (a bola no corpo de perto virava gol em
34%; a de 3 m de lado de 25–30 m era defendida 70–85%), o sorteio que falhava deixava a bola atravessar o corpo (58 gols
"pelo corpo"), o encaixe não dependia da força nem da altura (a bola no meio de chute de < 12 m espalmada 74%), toda
espalmada ia para fora (rebote < 2%; 1,6% entravam no próprio gol), o goleiro nunca saía no 1×1 nem no cruzamento e
estava "set" (os dois pés no chão) em só 29–34% dos chutes. Contrato: `CONTRATOS.md`, "Goleiro realista (16/10)".

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| StatsBomb open data (github.com/statsbomb/open-data), medido aqui: 348 partidas (Copas 2018/2022, Euros 2020/2024, Copa América 2024, AFCON 2023, Bundesliga 23/24), 2.662 chutes no alvo com o goleiro no freeze-frame | Defesa 71,1%; pela distância lateral goleiro → bola: < 0,5 m 93% · 1–1,5 m 80% · 2–2,5 m 67% · 3–4 m 34% · ≥ 4 m 17% (alta a ≥ 4 m: 8%); o terço fácil (P ≥ 0,8) defendido ~97%, o quinto difícil 18%; a fórmula da Etapa 2 subestima o meio da curva | A chance pela FOLGA física (alcance no tempo que sobra − lateral), não pela distância do chute (`chanceReal`); a bola no corpo sempre parada; a bola alta longe do corpo com o termo `cAlto`; as metas A do `teste-goleiro-realista` (o corpo ≥ 90%, a curva cai faixa a faixa) |
| Idem, 1.893 defesas ligadas ao chute | Segura 47% (em pé 52%, mergulho 28%; em pé baixa 55%, alta 42%; mergulho alto 4% e 72% para fora); duas mãos 66%, uma mão 5–6%; de < 11 m segura 38%, de ≥ 25 m 63%; rebote perigoso 21% (mergulho baixo 30%) | `segura.emPe` / `mergulho` por altura (0,66/0,6/0,45 e 0,4/0,26/0,05), a bola forte escapa mais (`kV`), a da ponta dos dedos é espalmada (`folgaPlena`); o rebote perto, de lado (`rebater`), na bola forte em pé e no mergulho rasteiro de perto; metas B1–B5 (rebote do ataque 8–30% das espalmadas) |
| Idem, `goalkeeper.position` no chute (2.656 no alvo) | "Set" em 88,9% dos chutes → defesa 75,7%; "Moving" 8,6% → 39,3%; "Prone" 21,2% | O estado entra na conta (`atrasoDoEstado`: `semBase` s sem os dois pés no chão e parado, mais o tempo de frear) e o movimento busca o set: zona com histerese, set com o chute armado, passos curtos perto do ponto (`velPosicao`); meta C1 |
| Idem, `one_on_one` (364) e "Keeper Sweeper" (685 em 696 goleiro-partidas) | 1×1: 23,4% de gol, 63% das no alvo defendidas, quase tudo em pé/bloqueio; saída na bola ~1,0 por goleiro por partida, 74% encaixe, quase todas na área | O 1×1 sem a regra dos 0,8× (`umXumPartida`), fechar na bissetriz até `umXum.max` m e cair na bola do toque longo (`abafar`); a bola solta da área (`varrer`); metas D1 (≥ 0,5 saída de 1×1 por partida) e D2 (≥ 1 bola solta) |
| Idem, cruzamentos (20,8 por partida na área) e escanteios (9,2) | O goleiro intervém em 8,2% dos cruzamentos (encaixe 60%, soco 34%) e em 10,7% dos escanteios longos (soco 62%); quase sempre na pequena área (≤ 5,5 m: 19,9%); com o toque dele o gol do lance cai de 3,4% para 0,7%; escanteio vira gol em 2,5% | A saída no alto só no ponto que ele alcança antes do cabeceio, perto da linha (`cruz.dist` 8,5 m) e na altura das mãos; soco quando contestado ou com a bola rápida, senão encaixe (`saidaNoAlto`); meta E1 (≥ 2% dos escanteios) |
| StatsBomb, "The Enigma of Shot Placement" (blogarchive.statsbomb.com/articles/soccer/the-enigma-of-shot-placement/); American Soccer Analysis, "A Deep Dive Into Shot Location and Placement" (MLS 2011–16) | No meio baixo/médio só 12–13% viram gol; nos cantos 50–60%; a bola que obriga a atravessar o gol ≈ 3× a do corpo; o 2º pau converte 2–3× o 1º | A curva monotônica (meta A3: corpo > exige < 2 m/s > 2–5 m/s > ≥ 5 m/s) e a dificuldade medida pela física no teste (lateral e tempo de voo), não pela conta do jogo |
| Ibrahim et al. 2019, Frontiers in Sports and Active Living (10 goleiros de elite) | Base de 75% da perna e joelho a ~55° dão o mergulho mais rápido; ~1 s do sinal até a mão na bola do canto | A base de goleiro (`mov.base`, `agacha`, `inclina`: pés mais abertos, quadril baixo, tronco para a frente; o mergulho parte dela) e o braço que demora a esticar (`alcance.tReflexo`/`tEsticar`) |
| Gryszczenko et al. 2024, Retos 57 (Copa 2018, 669 finalizações); J-STAGE (430 mergulhos, split-step) | Postura preparatória em 91%; antecipar (sair antes de ler) em 61% e associado a MAIS gols; o goleiro decola junto com o apoio do pé do chutador | Ficar set com o chute armado e só reagir na leitura (o tempo de reação de antes); antecipar só a posição — a bola do condutor `antecipa` s à frente —, nunca o mergulho |
| Fatayri, Serykh & Gumin, "What drives a goalkeeper's decision?" (StatsBomb Conference 2022) | Modelo de mergulho: reação 0,2 s, impulsão 0,5 s, até 1,2 s; os goleiros reais vão mais para a bola e para os lados do que o ótimo | A forma do `alcanceReal` (reação, depois o deslocamento e o braço); a profundidade perto da linha com a bola junto da linha de fundo (`linhaPerto`) |
| The FA, "Different saving actions for goalkeepers" (learn.englandfootball.com) | Espalmar só quando não dá para segurar, para o lado e longe do perigo, nunca de volta para a área; no 1×1 a ≤ ~2,7 m bloquear ou cair na bola ganhável (smother), a 2,7–7,3 m ficar grande | A espalmada nunca para o gol nem para o meio (`estadoEspalmada`, `rebater` para o lado); o abafar na bola do toque longo; o corpo que bloqueia de verdade (`corpoNaBola`: nada atravessa o goleiro) |
| American Soccer Analysis, "Valuing goalkeepers with goals added" (2021); Hockey-Graphs 2015 (rebound control) | O valor da defesa = xRebound − xParry (o lugar do rebote pesa); a saída falha no cruzamento custa ~0,45 gol | O rebote existe e é perigoso (meta B5), mas sai de lado e perto, nunca para o meio; a saída no alto só quando chega (desiste se não chega: `cruz.tolera`) |
| FIFA Training Centre, "Goalkeepers dominating in the air" (Sub-17 2023) e "Dealing with crosses" (Sub-17 feminino 2024); Driblab, "Measuring aerials goalkeeper game" (40 mil cruzamentos) | ~1 saída no alto por partida, 84–92% de sucesso; ler a trajetória cedo, impulsão de um pé; escanteios que caem fora da pequena área raramente são pegos | `cruz.p` 0,93; a leitura pela trajetória prevista a cada `cada` passos, o pulo desenhado (tipo `'salto'`) com a mão na bola; a saída só perto da linha |
| Science for Sport, "Goalkeeper training: 5 key movement skills"; IDA Valencia, "How to handle 1v1 situations" | Shuffle (passos laterais curtos, sem cruzar) para ajustes; passo cruzado só para distâncias longas; no 1×1 sair no toque longo, parar e ficar set antes do chute | Os passos curtos perto do ponto (`vAjuste`), o fim de passo mais rápido na base (`ritmoFim`: para com os dois pés no chão); meta C3 (pés cruzados ≤ 10%) |
| EA, Pitch Notes FC 26 (Gameplay Deep Dive e Holiday Update); FIFA 22 TU#1; Destructoid (FC 25 "Deflector") | O posicionamento por aprendizado "não está ativo durante a defesa"; "deflection control": as deflexões fogem do perigo; no cruzamento soco × encaixe e "o tempo importa"; o mergulho no ângulo de perto ficou de propósito menos eficaz | O posicionamento só posiciona (a defesa é a desenhada); a espalmada para longe dos atacantes; o soco no cruzamento contestado; a bola alta de perto no canto quase indefensável (`cAlto` com a folga pequena) |

Medido (canhão do `medir-goleiro.mjs`, 16 partidas IA × IA, sementes 1001–1016, a mesma ferramenta e amostra do
diagnóstico; "exige" = (lateral − 0,5 m) ÷ (voo − 0,2 s), m/s):

| | antes (main) | depois | real |
|---|---|---|---|
| defesa: no corpo · exige < 2 · 2–5 · ≥ 5 m/s | 82,0 · 70,0 · 45,4 · 11,7% | 93,3 · 76,7 · 45,4 · 2,2% | lateral < 0,5 m 93% |
| no corpo de perto (chute < 12 m): encaixe | 25,2% | 66,2% | segura 47% (em pé 52%) |
| no corpo e lenta: segura | 58,6% | 77,2% | em pé baixa 55% |
| espalmadas para a linha de fundo · o ataque pega o rebote · gol de rebote | 96,6 · 1,6 · 1,6% | 72,0 · 15,3 · 7,5% | rebote perigoso 21% |
| no chute das partidas: parado · os dois pés no chão | 58,5 · 34,1% | 64,8 · 59,1% | "Set" 88,9% |
| saídas em 16 partidas: 1×1 · cruzamento · bola solta | 0 · 0 · 0 | 15 · 3 · 44 | ~1 por goleiro por partida |
| escanteio: gol · o goleiro toca | 7,7 · 7,7% | 5,6 · 14,3% | 2,5 · 10,7% |

Painel de 48 partidas (sementes 1001–1048) da 1ª versão: gols 1,65 → 1,85 e "as três metas do goleiro dentro pela
primeira vez" — **corrigido na revisão (21/10)**: era sorte das sementes 1001–1048. Com as 144 do painel (as do CI) a main
já estava nas três metas (68,5 / 60,0 / 85,2%) e a 1ª versão (96f66255) tinha gols 1,82 → 1,64, bola parada 25 → 13%,
escanteios 2,3 → 1,4 e, no canhão de contra-ataque, o 1×1 defendido 53,7 → 45,3% (a IA cavava em 47%).

### 13.1 Revisão adversarial (16–21/10): o que mudou e de onde veio cada número

Achados confirmados: o chute colocado (MOD + CHUTE) e a cavadinha tratados como cruzamento pela saída no alto (a saída
trocava a defesa já lida); a "bola solta" contando o chute do adversário no ar; o 1×1 que corria até 5,5 m da linha; o
encaixe no corpo (0,92) e o rebote sem fonte; as metas B1/B2/E1/A4/C1/D2 calibradas para passar. Medido aqui, nas mesmas
348 partidas da StatsBomb (eventos locais; scripts na pasta de trabalho da sessão):

| Fonte (StatsBomb open data, medido aqui) | O que diz | O que foi aproveitado |
|---|---|---|
| 729 defesas com a bola a < 0,5 m de lado | Segura 32% de < 12 m, 40% de 12–16,5 m, 59% de 16,5–25 m, 79% de ≥ 25 m | `segura.corpoDist` (antes 0,92 fixo: 72% de encaixe de perto); metas B1 (≥ 16,5 m: 50–80%, real 64,9%) e B2 (< 12 m: 20–45%, real 32,0%) |
| 1.006 defesas não seguras ("Touched Out" ÷ não seguras) | Para fora: em pé 26/30/72% (baixa/média/alta), mergulho 36/52/76% | `rebote.foraEmPe` / `foraMergulho` (antes o rebote só pela força) |
| 2.662 chutes no alvo, defesa pela distância lateral e do goleiro | ≥ 16,5 m: 85,4% (1.126); a ≥ 2,5 m de lado com o chute a ≥ 22 m: 64,8% (105); no corpo de perto (< 8 m): 85,5% | `erroLonge`/`latErro` (a leitura do chute de longe erra mais, fora do canto); meta A4 (50–80% e ≥ 15 pontos abaixo do corpo de perto) |
| Idem, jogadores entre o chute e o goleiro (a < 1 m do segmento) | Sem efeito mensurável (< 16,5 m: 59,5/59,1/65,3% com 0/1/2+; ≥ 16,5 m: 85,4/88,8/83,6%) | A "visão tapada" NÃO entrou |
| 8.417 chutes (sem pênalti) | 27,4% bloqueados (15,6% de < 11 m, 36,1% de 16,5–25 m); 25,8% dos bloqueados viram escanteio; o bloqueio é a maior origem de escanteio | `BLOQUEIO` (sim.js `bloqueioPerna`: a perna esticada de quem está perto e de frente; antes só o corpo, 0,31 m: 5,8% dos chutes bloqueados → 21,5%) |
| 7.077 cruzamentos de bola rolando (20,3 por partida) | 1,09 escanteio por partida sai de cruzamento (5,4%) | `BLOQUEIO.altoPasse`/`pertoPasse` (o cruzamento bloqueado perto do pé de quem cruza: 0,17 escanteio por partida de 5,6 cruzamentos, 3,1%) |
| Cortes de cabeça de cruzamento | Escanteio em 22% na pequena área, 7% a 5,5–11 m, 0,7% a 11–16,5 m; lateral 7–10% | `CABECEIO.afastaReal` (a bola sai pela física da testa, não pela intenção; antes nenhum afastamento de cabeça virava escanteio) |
| 364 chutes em 1×1 (no alvo) | Defesa 70,5% com o goleiro a < 2 m da linha, 68,4% a 2–4 m, 41,9% a 4–6 m | O goleiro só corre na bola do toque longo a que chega antes; com a bola no pé do dono, fica na posição (fechar até 2,5–3,5 m baixou o canhão para 49–51%); metas D1 (< 4 m no chute ≥ 90%) e G1 (≥ a main) |
| 685 "Keeper Sweeper" | 0,081 por chute (0,061 na área) | Meta D2 por chute (≥ 0,03; PENDENTE: hoje ~0,01–0,04) |
| "goalkeeper.position" (2.656 no alvo) | "Set" (parado) em 88,9% | Pés plantados parado na base (`setGk`, `alcanceSet`, `vSetPes`); meta C1 no instante do chute ≥ 80% (PENDENTE: hoje ~70%) |
| Escanteios longos | O goleiro toca em 10,7% (encaixe em 38% das saídas) | Meta E1 ≥ 7% (PENDENTE: hoje 2–3%, só socos); a saída no alto deixou de ser barrada pela leitura de chute da mesma bola (1,6 → 2,1–3%) |

Painel de 144 partidas (sementes 1001–1144, as do CI; base = main 278ff4b5 gravada; o merge da main de 21/10 só mudou o
Modo Livre e o Math → MD do anim.js/ia-ataque.js):

| medida | meta | main | 96f66255 | agora |
|---|---|---|---|---|
| gols por partida | 2,3–3,5 | 1,82 | 1,64 | 1,92 (pareado +0,10 ± 0,28) |
| chutes por partida | — | 8,4 | 7,7 | 8,8 |
| goleiro: no alvo · 6–16,5 m · ≥ 16,5 m | 66–72 · 55–60 · 80–90% | 68,5 · 60,0 · 85,2 | 70,3 · 58,5 · 88,7 | 66,5 · 58,8 · 84,5 |
| gols de fora da área | 12–18% | 13,9% | 12,7% | 14,2% |
| gols de cabeça | 8–18% | 15,1% | 12,7% | 11,7% |
| origem bola parada | 20–30% | 25% | 13% | 21% (gols de bola parada −0,05 ± 0,14 por partida) |
| escanteios por partida | — | 2,3 | 1,4 | 1,7 (pareado −0,60 ± 0,31) |
| chutes bloqueados | (real 27,4%) | 5,8% | — | 21,5% |
| pênaltis gol/defesa/fora | ~76/18/6% | 71/14/14% (7) | — | 90/0/10% (10) |

Os escanteios continuam abaixo da main: 90% dos escanteios da main vinham da espalmada (52% das defesas iam para fora;
real 20%). Com a espalmada pela StatsBomb, o bloqueio, o cruzamento bloqueado e o corte de cabeça devolveram 1,4 → 1,7; o
resto do escanteio real (cortes com o pé sob pressão, ~20 cruzamentos por partida contra ~6 daqui) é do volume de ataque
(Etapa 4.5). Pendências: C1, D2 e E1 (as metas da pesquisa ficam no `teste-goleiro-realista` como PENDENTE, `--estrito`).

### 13.2 Junção com a main (26–27/10, Categoria C, item 12)

O #493 ficou parado desde 21/10; a main ganhou a Categoria D (IA intensa) e o merge embaralhou as partidas. Dois itens do
`teste-goleiro-realista` passaram a reprovar e foram atacados na causa, não na meta:
- **G1 (contra-ataque 1×1, defesa ≥ a da main):** 52,3% contra 53%. Com a Categoria D a IA chega ao 1×1 mais rápido e
  o goleiro set não tinha a leitura do corpo do chutador que o goleiro real tem (StatsBomb, 364 1×1: 70,5% defendidos com
  ele a < 2 m da linha, quase tudo em pé/bloqueio; The FA: no 1×1 "ficar grande" e ler o chutador). `umXum.leitura`
  0,08 s só na finalização com o pé de quem estava sozinho, com o goleiro na base e sem desvio.
- **E1/E2 (escanteio):** a saída no alto que dava certo em 4,6% (real 10,7%) e o gol de escanteio a 10,6% no canhão
  (guarda ≤ 10%). Três causas medidas no canhão pareado (os mesmos 476 escanteios): o pulo da saída limitado pela
  velocidade do mergulho parado levava o corpo para TRÁS (a mão longe da bola) — o pulo agora é da corrida; o ponto da
  saída só até 2,2 m de altura (a mão no pulo vai a ~2,5 m, acima da cabeça de quem cabeceia, `cabeceio.js`) e o
  `chegaAntes` de 0,1 s (ele não precisa chegar parado); e o corte de cabeça com `vTesta` 7 (a bola caía na entrada da
  área e a 2ª bola virava gol: 7 em 476). Mais `folgaCabeceio` 0,5 → 0,8 (o cabeceio a gol no alvo defendido 60,5% → 68%;
  Opta/StatsBomb ~70%). Saída que dá certo 4,6% → 7,8%; gol de escanteio 8,4–10,6% → 6,9–7,0%.

### 13.3 O passe certo da branch e a bola que sobra (28/10, Categoria C, item 12)

O `teste-intercepta` A (passe certo 80–86,5%; Premier League 23/24: 82,9%) pegou a branch acima da main: 178 partidas
(sementes 601–760 e 1001–1018, o medidor do diagnóstico com a definição do teste) dão main 85,91% (± 0,18) e branch 86,62%
(± 0,17), Δ +0,71 ± 0,23 pt. A decomposição por origem da posse e pelo lance que deixou a bola solta (até 5 s antes)
mostra que o passe "de jogo corrido" não mudou (posse depois de corte de passe sem lance antes: 87,2% → 87,2%, ± 0,4) e que
a diferença vem de lances que o goleiro realista mudou de propósito: menos escanteios (2,34 → 1,86 por partida: o
escanteio tem o passe que mais erra) e o cruzamento do escanteio que chega a um companheiro (0% → 8,2%; real 42,7%), +0,25
pt; a bola espalmada que fica em jogo e a defesa recupera (0,35 → 5,9 passes por partida, 92% certos), +0,12 pt; o
bloqueio com a perna (+0,05 pt). Medido aqui na StatsBomb open data (215 partidas: Copa 2022, Euro 2024 e as 100 primeiras
da Premier League 2015/16; eventos baixados um a um; o 1º toque com controle depois do lance, até 15 s):

| | real (StatsBomb) | main | branch |
|---|---|---|---|
| defesas seguras ("Success" · "Saved Twice") | 36,0% · 10,4% (1.177 defesas) | 42,4% · 0 | 36,0% · 0 (211) |
| defesas que ficam em jogo sem segurar | 30,9% | 1,6% | 30,8% |
| rebote em jogo: o ataque toca primeiro | 42,7% ± 2,6 (349) | — | 44,4% ± 6,3 (63) |
| chute bloqueado em jogo: o ataque toca primeiro | 50,5% ± 1,6 (991) | — | 19,6% ± 5,3 (56) |
| a posse de quem defende depois da defesa: passes por posse, certos | 3,6 · 87,9% ± 0,9 | 6,1 · 86,0% | 6,9 · 88,1% |
| depois do rebote em jogo ("In Play Danger/Safe") | 4,4–5,9 · 86,7–90,3% | — | 9,7 · 91,9% |
| depois do chute bloqueado | 4,7 · 86,9% ± 0,9 | — | 7,9 · 89,7% |
| referência: jogo corrido sem lance antes | 87,2% | 87,2% | 87,2% |

O volume (31% das defesas em jogo) e quem pega o rebote batem com o real; a posse que nasce perto do próprio gol depois
do ataque do adversário é que é limpa demais no jogo TODO (na main, depois do cruzamento cortado: 11,5 passes, 93,2%; depois
do chute do adversário: 92,1%; o real dessas: 87,2% e 86,5%) — é a contrapressão de quem perdeu a bola na área (Categoria D)
e o erro do passe (E), não o goleiro. O que era defeito da branch: o chute bloqueado em jogo ficava com a defesa em 80% porque
o bloqueador DOMINAVA no passo seguinte a bola que saía da canela subindo a ~11 m/s (`sim.js bolaLivre`: a bola abaixo de
0,45 m era domínio no pé mesmo subindo) — ou um vizinho a matava no peito subindo a 10–19 m/s (`bolaAltaNoCorpo`). Com
`m.bloq.sobe` ninguém a domina enquanto ela sobe no 1º voo para cima de 0,45 m (96 partidas pareadas, 601–696):

| | real | branch | com a correção |
|---|---|---|---|
| chute bloqueado em jogo: o ataque toca primeiro | 50,5% ± 1,6 | 19,6% ± 5,3 (64 partidas) | 48,4% ± 6,3 (62) |
| depois dele, a posse de quem defende: passes, certos | 4,7 · 86,9% | 7,9 · 89,7% | 6,3 · 86,9% |
| `teste-goleiro-realista` D4 (dominada subindo; partidas + canhão) | — | 10 de 69 | 0 de 64 |
| passe certo (definição do `teste-intercepta` A) | PL 23/24: 82,9% | 86,85% | 86,56% (Δ −0,30 ± 0,16 pt) |

Painel de 48 partidas (1001–1048) contra a branch: gols 1,25 → 1,31, chutes 7,8 → 8,0, escanteios 1,8 → 1,9, passe 86,8 →
86,5%, metas fora da faixa 10 → 8 (gols de cabeça 22,2 → 16,4% e chutes de fora da área 41,7 → 38,1% entram); o
`teste-goleiro-realista` passa inteiro; `hash-igual` IGUAL (o treino não tem `bloqueioPerna`).
O que sobra sobre a main não está provado: na revisão independente, numa terceira amostra (2201–2264, 64 partidas
pareadas), main 86,43%, branch 86,57% e a correção 86,29%; juntando com as 96 de 601–696, a correção fica +0,27 ± 0,26 pt
sobre a main (160 partidas) — compatível com a main. A mistura nova se repete nela (+0,42 pt: rebote e escanteio realistas)
e a taxa vai para o outro lado (−0,28 pt); o que resta é a calibração da posse que nasce perto do próprio gol (D e E), não
o goleiro. Com a correção, o `teste-intercepta` A (96 partidas, 301–396) PASSA: passe certo 86,2%, interceptações 10,96,
homem livre 72,3%. O "Saved Twice" (o goleiro pega o próprio rebote; `GOLEIRO.reagarra` não
deixa) fica anotado: pela conta, mexe < 0,02 pt no passe certo.

## 14. Goleiro espalma bola alta e nada atravessa o goleiro (C3, item 14 da FILA; pedido do dono de 17/10)

Pedido: "o goleiro ESPALMA bola alta, hoje só rasteira e meia altura". A FILA dizia "encaixe da bola alta em 34–39%
(StatsBomb: 4%)". Conferido aqui antes de mexer: o 34–39% é do TREINO (o mundo do `teste-mergulho`, a logística de antes:
35,3% dos 85 mergulhos/saltos defendidos com a bola a ≥ 1,9 m e ≥ 1,2 m de lado); o 4% é só o MERGULHO no real. Na PARTIDA
(o goleiro realista do C1) o mergulho nessa bola já espalmava (91%); o que ainda segurava demais era a bola por cima do
goleiro adiantado (a conta do treino, 0,6) e o "pegou" da mão desenhada passando perto da bola antes do contato sorteado.
Contrato: `CONTRATOS.md`, "Goleiro espalma bola alta e nada atravessa o goleiro (C3)".

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| StatsBomb open data (github.com/statsbomb/open-data), medido aqui: 728 partidas (Copas 2018/2022, Euros 2020/2024, Copa América 2024, AFCON 2023, Bundesliga 23/24, Premier League 15/16), 4.106 defesas de chute sem pênalti com o goleiro no freeze-frame e a altura da bola na linha (`end_location` z) | Bola a ≥ 1,9 m e ≥ 1,2 m de lado do goleiro (107 defesas): encaixe 29,9%, para fora 50,5%, uma mão 42,1%; só o MERGULHO (44): encaixe 2,3%, para fora 77,3% (79,1% das não seguras, IC 95% 65–89%), em jogo 20,5%, uma mão 61,4%, duas 34,1%; em pé (63): encaixe 49,2% (o goleiro que chega embaixo dela com tempo) | As metas do `teste-mergulho` H: no mergulho, espalmada ≥ 85% (a meta da FILA cabe no real do mergulho, não no da população inteira — 70% não seguras); H4 "para fora" com o rebote na faixa do real (65–95%; a FILA pedia ≥ 90%, acima do real: fica ≥ 90% só na espalmada de propósito, H3, que sai por cima do travessão); uma mão como o desenho da espalmada alta (o real tem 61% de uma mão: as duas mãos ficam no mergulho curto e no salto) |
| Idem, a bola a < 1,2 m de lado (246) | Encaixe 20,7%, para fora 58,1%, uma mão 43,5%, duas 55,3% | Perto do corpo ficam as duas palmas (`umaMao.lado`; o salto com as duas mãos acima da cabeça, B10) |
| Idem, o goleiro adiantado (a distância à linha no freeze-frame) com a bola a ≥ 1,9 m na linha | A < 1 m 34,0% de encaixe (106); 1–2 m 21,6% (153); 2–3 m 18,6% (59); ≥ 3 m 8,6% (35) — a ≥ 2 m, 14,9% (14 de 94) | `GOLEIRO.realista.segura.recuoAlto` [1,8 m, 0,15]: a bola alta por cima do goleiro que volta segura 15% (antes ~64% das que ele alcançava; no teste, H1b 36,7% → 13,3%) |
| Everybody Soccer, "The Pros and Cons of a Top Hand and Bottom Hand Save" (everybodysoccer.squarespace.com, 2018) | A mão de cima é a do ombro mais perto do travessão no mergulho (para a bola à direita do goleiro, a esquerda); a escolha só conta no terço de cima do gol; a de cima alcança mais longe e é a preferida para espalmar por cima ou pela trave e no "de volta para o travessão"; a de baixo é mais rápida, para a reação de perto | `maoDaEspalmada`: a mão de cima (o ombro mais alto no contato) no mergulho alto e no salto do goleiro que volta; `umaMao.y` 1,63 m (o terço de cima de 2,44); a de baixo só quando a de cima não chega |
| Carlisle United, "Academy: keeper training part four" (carlisleunited.co.uk, 2014); Sport Session Planner, "Tipping over the Crossbar" e "Lobs & Top Hand Saves" | Espalmar com uma mão, a palma (mais força) empurrando a bola por cima do travessão; voltar com o passo cruzado e ficar de lado para a bola | A palma no lado da bola que dá para o ombro (atrás e embaixo dela, `umaMao.palma` = o raio da bola) e a outra mão só acompanhando (`umaMao.outra`); a espalmada alta continua saindo por cima do travessão (`espalmar`, acima de 1,85 m: H3 100%) |

Citado nos resumos de busca e não lido (não entrou): um estudo de biomecânica que compara a mão de cima e a de baixo no mergulho
alto (a de baixo para distâncias grandes de lado, a de cima com a saída cedo) — o PDF (shobix.co.jp/jssf, P-085) não abriu
aqui.

Medido (`teste-mergulho` H e I, partida copiada da semente 5; antes = main 02f4ec4a):

| | antes | depois | real |
|---|---|---|---|
| H1 mergulho na bola alta (≥ 1,9 m, ≥ 1,2 m de lado): espalmada | 90,9% (80/88) | 90,9% (80/88) | 97,7% |
| H1b a mesma bola por cima do goleiro adiantado: seguras | 36,7% (11/30) | 13,3% (4/30) | 14,9% |
| H2 espalmada com UMA mão (a de cima) na bola, acima da cabeça | 2,7% (3/113) | 83,3% (105/126) | 61,4% (mergulho) |
| H4 espalmadas para fora em 3 s (com o rebote) | 81,4% | 82,5% | 79,1% |
| H5 a espalmada sorteada vira "pegou" antes do contato | 21 de 370 | 0 de 370 | — |
| I1a fora da área, a bola bate no ar (> 5 cm da casca do corpo desenhado) | 1 de 1 | 0 de 41 | — |
| I1b fora da área, sem bater, a bola entra > 2 cm no miolo do corpo desenhado | 17/600 | 0/600 | — |
| I2 a saída que falha (com a mão forçada a não chegar): a bola dentro do corpo do pulo / batida no ar | 3/30 (a mão 1 de 1) / — | 0/76 (a mão 0/26, 26 batidas) / 0 de 51 | — |
| I3 o goleiro atrás da bola "defende" a 18–45 m dela | 4/120 | 0/120 | — |

Revisão de 29/10 (o 1º C3 reprovou): o "corpo" da colisão era um cilindro fixo no centro lógico do goleiro, de 0,9 a 1,75 m
— a bola batia no AR acima da cabeça do goleiro agachado na base (a cabeça desenhada a 1,28–1,53 m; até 32 cm do corpo) e
entrava no peito, que fica 0,11–0,20 m à frente do centro com o tronco inclinado (até 15 cm, sem contato); e o I1 de antes
media contra o próprio cilindro (circular). Agora a colisão é com o corpo DESENHADO (as cápsulas do manequim — afuniladas e
achatadas frente–trás, como o render/jogador3d.js as desenha — e a cabeça) na pose do passo, e o teste mede pelo desenho entre
dois limites independentes da conta (o miolo e a casca). No 1º C3 (a mesma ferramenta): I1a 8 de 130 batidas no ar (até 19,8
cm), I1b 28/600, I2 34 de 38 batidas no ar (o bloqueio pela previsão de 8 passos com os raios grossos do C1). Não há fonte
externa para isto: é a regra "o que se vê é o que acontece" (a mesma do cabeceio pela cabeça desenhada, `sim.js
cabecaNaBola`).

| Fonte (revisão de 29/10) | O que diz | O que foi aproveitado |
|---|---|---|
| Erin Catto, "Continuous Collision", GDC 2013 (box2d.org/files/ErinCatto_ContinuousCollision_GDC2013.pdf) | Testar só a posição do fim do passo deixa o objeto rápido atravessar ("tunneling"); a saída é o tempo do impacto (TOI); achar a raiz por bisseção é "simples mas incrivelmente robusto" quando há um intervalo que a cerca; parar a bola no TOI "perde um pouco de tempo" do passo | `sim.js colisaoCorpoGoleiro`: o caminho do passo em pedaços de 5 cm acha o 1º pedaço dentro do corpo (o intervalo), 7 bisseções (~1 mm) dão o ponto de entrada, e a bola fica no último ponto fora, refletida pela normal — o resto do passo fica perdido (no máximo ~0,45 m de um chute forte, um passo) |
| Yue Jia e Mark Harman, "An Analysis and Survey of the Development of Mutation Testing", IEEE TSE 37(5), 2011 | Um teste só é adequado se "mata" os mutantes — cópias com uma falha de propósito; o mutante que sobrevive mostra o caso que o teste não cobre | As mutações da revisão (a colisão sem a saída que falha, o "pegou" por cima da espalmada) e as daqui (9 no total) rodadas no `teste-mergulho`; a M5 sobrevivia — a mão que não chega quase nunca acontecia com a bola indo ao corpo — e o I2 ganhou o grupo da mão forçada a não chegar |

Painel de 144 em duas amostras (base = main 02f4ec4a, pareado por semente). 1001–1144: 121 partidas idênticas, 23 mudam; gols
1,65 → 1,68 por partida (Δ +0,028 ± 0,058), goleiro 67,2 → 67,6% (6–16,5 m 57,4 → 56,6%, de fora 86,7 → 87,4%: as três metas),
gols de cabeça 16,7 → 15,2%, impedimentos 1,03 → 1,01. 7001–7144 (a da revisão): 125 idênticas, 19 mudam; goleiro no alvo 66,5 →
66,3% (o 1º C3: 65,8%, fora da meta), impedimentos 0,89 → 0,87. Juntas (288): impedimentos Δ −0,024 ± 0,049 (z −0,98), goleiro
66,3 → 66,3% (IC95 do bootstrap pareado [−0,88; +0,79] ponto). O impedimento caía nas duas: uma amostra NOVA de 288
(4001–4288; 246 idênticas, 42 mudam) decide — impedimentos 1,03 → 1,07 (Δ +0,031 ± 0,040, o sinal ao contrário), goleiro 68,0 →
68,3% (6–16,5 m 59,1 → 59,6%, de fora 83,7 → 83,1%). As 576 juntas: impedimentos 1,00 → 1,00 (Δ +0,003 ± 0,032), goleiro 67,5 →
67,6% (57,6 → 57,5%, 84,7 → 84,6%; IC95 do bootstrap pareado [−0,52; +0,78] ponto), gols 1,72 → 1,71, gols de cabeça 14,1 → 13,4%
(Δ −0,010 ± 0,013 por partida, z −1,6): era sorteio — só ~15% das partidas mudam e, depois da 1ª defesa diferente, o jogo é outro.
`teste-goleiro-realista` em 24 sementes (1001–1024), main → agora: D2 (bola solta da área) 0,020 → 0,015 por chute (4 → 3
lances; as duas abaixo de 0,03), E1 (escanteio, sai e soca) 8,5 → 8,3%, E2 (gol de escanteio) 7,2 → 8,2% (z ≈ 0,7), B1 (no corpo,
≥ 16,5 m, segura) 63,5 → 54,2% — pareado pela cena, a queda é toda da bola por cima do goleiro adiantado (27 de 256 cenas; o
`recuoAlto` acima, StatsBomb 14,9%); sem ela, 62,0 → 64,0%. No canhão essa bola é 20% das cenas do B1 (a altura na linha sorteada
uniforme até 2,3 m com o goleiro a ~3 m); na StatsBomb, o goleiro a ≥ 2 m com a bola a ≥ 1,9 m é 2,3% das defesas (94 de 4.106).
O chute com a barra cheia no ângulo (C2) contra o goleiro realista posicionado, a grade da sonda do C2 só com o analógico nos
cantos (2.160 chutes, os mesmos nas duas versões): gols 68,2% → 68,3% (Δ +0,1 ± 0,1) — a espalmada alta nova não é defesa
"milagrosa": a chance não mudou, só o desenho.

## 15. Reposição do goleiro com a mão: rolar, arremessar por cima do ombro e o bate-pronto (C5, item 16 da FILA)

**O que estava.** Com a bola nas mãos, a IA só dava o chutão (a bola ia ao chão no pé dele e saía o LANÇAMENTO, `sim.js
goleiroComBola`); o "PASSE com a mão" do humano era o passe rasteiro com o pé a partir do chão; não havia gesto (a bola
pulava das mãos para o chão num quadro).

**O real (StatsBomb open data, medido para esta entrega; `pass.body_part` do passe do goleiro na bola rolando: "Keeper Arm"
= arremesso, "Drop Kick" = bate-pronto/chutão, e o passe com o pé depois de pegar com a mão na mesma posse = a bola no chão).**
Scripts fora do repositório (`sb_repos2.py` na pasta de trabalho da sessão); 149 partidas, 1.915 reposições da mão.

| Competição | partidas | com a mão | bate-pronto/chutão | no chão (pé) | certas com a mão | certos do bate-pronto |
|---|---|---|---|---|---|---|
| Premier League 2015/16 (40) | 40 | 56,3% | 41,2% | 2,6% | 94,2% | 32,7% |
| Bundesliga 2015/16 (34) | 34 | 61,2% | 35,6% | 3,2% | 93,6% | 32,1% |
| Copa do Mundo 2022 (24) | 24 | 79,4% | 18,0% | 2,6% | 98,6% | 22,4% |
| Euro 2024 (51) | 51 | 80,9% | 16,0% | 3,0% | 98,0% | 36,7% |
| **total** | 149 | **68,1%** | 29,0% | 2,9% | **96,1%** | 32,3% |

- Distância do arremesso: p10/p25/p50/p75/p90 = 10,3 / 14,3 / 19,4 / 27,4 / 35,7 m. Até 15 m: 28% (99% certos, 99% rasteiros);
  15–25 m: 42% (99%, 88% rasteiros); 25–35 m: 19% (96%; rasteiro 53%, baixo 31%, alto 16%); 35–50 m: 9% (84%, quase todos no ar).
- O bate-pronto/chutão: mediana 57,7 m (p25 51,3, p75 65,1), alto em 98%, 32% certos (a disputa no alto).
- Sem sinal de pressão no momento da reposição (StatsBomb marca "under pressure" em 0% delas: o adversário não pode
  pressionar o goleiro com a bola nas mãos — Regra 12.3); a escolha é pelo campo, não pelo goleiro pressionado.

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| StatsBomb open data (acima) | A mistura mão × pé por competição, o acerto e a distância | `GOLEIRO.reposicao.livre`/`riscoMax`/`rolarMax`: a IA arremessa quando há companheiro livre (fração 55–82% = a faixa das 4 competições); rola até 30 m (até 25 m 97% rasteiros, 25–35 m metade); por cima acima disso; o teste (A1–A4) |
| van den Tillaar & Ettema 2004, J Sports Sci Med 3(4):211 (jssm.org) | Arremesso por cima com bola de 0,409 kg: ~21,5 m/s (handebolistas experientes) | `vOmbro` 19–24 m/s pela força e pelo passe longo (o goleiro com a bola maior, que a mão agarra menos) |
| Gutiérrez-Davila et al. 2012, J Hum Kinet 34:41 (PMC3590836) | 24–25 m/s no arremesso de handebol de elite | o teto de `vOmbro` (24) |
| EA FC 25, controles (fifplay.com/fc-25-controls) | Goleiro: Throw/Pass (X/A: rola curto, arremessa mais longe), Driven Throw (R1+X), Drop Kick (◯/▢), Driven Kick (R1+▢), Drop Ball (△) | PASSE = arremesso (rola; por cima com a barra cheia — o "driven throw" — ou longe), LANÇAMENTO = bate-pronto (o "driven kick": mais baixo e mais tenso), CHUTE = chutão, ENFIADA = no chão (já era) |
| Human Kinetics, "Understanding the goalkeeper as an orchestrator" (us.humankinetics.com, trecho de livro de treino de goleiros) | "O drop kick é um golpe de meia-volta" (a bola toca o chão e o pé bate logo depois), mais preciso que o punt para avançar a bola | `reposicao.js`: o bate-pronto chuta no tick depois do quique; o chutão bate no ar a `yChutao` 0,42 m |
| Linthorne & Patel 2011, "Optimum projection angle for attaining maximum distance in a soccer punt kick", J Sports Sci Med 10(1):203 (PMC3737918) | No punt do goleiro a velocidade de saída fica quase igual em todos os ângulos (22–28 m/s; 27,1 m/s no ângulo preferido) e o ângulo ótimo para a distância é alto (49–52° nos dois goleiros medidos) — o punt é a bola ALTA | o bate-pronto mais BAIXO e mais tenso que o chutão (`ACOES.batePronto` 11,5–17°; o chutão é o lançamento do C4, 18–26°, sobe até `elevAlta` quando precisa) |

**O que mudou** (só na partida; o treino segue como era, `hash-igual` IGUAL): o gesto em `js/reposicao.js` (puro); a IA
escolhe pela pressão (`acoes.js alvoReposicao`: `escolherAlvo('reposicaoMao')` com a nota do passe e o `riscoLinha` — com a
distância ao SEGMENTO: o adversário 20 m além do recebedor, perto da reta, contava como na linha e dava risco 1 em quase
toda reposição medida —, só o companheiro fora da própria área, sem adversário a menos de 10 m e com risco ≤ 0,2); o
arremesso em `acoes.js arremessoGoleiro` (rolando: a velocidade do passe rasteiro para a distância, até o braço; por cima:
chega a quem recebe na coxa/peito, como o curto do lateral); o bate-pronto pela conta do lançamento com `ACOES.batePronto`.

**Medido** (`tools/teste-reposicao.mjs`, 6 partidas da demo, 104–107 reposições do canhão; main → agora): com a mão 0% →
69,2% (rolar 66, por cima 6; chutão 32); certas com a mão — → 93,1% (meta ≥ 90%: StatsBomb 96,1%); distância mediana — →
24,5 m (p25 22,3, p75 27,5: o time abre a ~25 m do gol com a bola no goleiro — `ia-tatica.js` —, mais longe que o real, 19,4 m);
perda a < 40 m do próprio gol logo depois 9/107 → 10/104 (informativo; o painel decide). Painel de 144 (1001–1144, a main
973de847 com as mesmas sementes): gols 1,76 → 1,76, passe certo 86,5 → 86,8%, interceptações 10,88 → 10,73, último terço
42,6 → 42,4%, origem "erro na saída de bola" 35 → 31%, goleiro 67,0 / 60,2 / 82,5% → 66,3 / 56,2 / 85,4%: nenhuma meta que
estava na faixa saiu (a de 6–16,5 m, fora na main, voltou).

**Pendente/limites.** A distância do arremesso fica acima do real (mediana 24,5 × 19,4 m): o time abre a ~25 m do gol com a
bola no goleiro e quase não há companheiro livre a 10–18 m; aproximar o apoio é da IA (categoria D), não daqui. O arremesso
por cima chega a quem recebe na coxa/peito; os poucos que se perdem (5 de 72) são a bola que o recebedor não domina no ar —
o domínio aéreo é o de sempre. A IA não usa o bate-pronto (só o humano): o real mistura os dois no "Drop Kick".


## 16. Cobranças com corrida (item 70, P1 da FILA; pedido do dono de 29/10, aval de 31/10)

**O que estava.** Ninguém corria: na montagem o cobrador era levado a 0,4 m atrás da bola e ficava 'parado'; a bola saía no
MESMO tick do pedido (`partida.js cobrar` → `executarAcao`) e o pé não fazia o gesto (o 'parado' nunca marcava o toque de
ação). Só a disputa de pênaltis andava até a marca (a 2,5 m/s, parando a 0,4 m).

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Scurr & Hall 2009, "The effects of approach angle on penalty kicking accuracy and kick kinematics with recreational soccer players", J Sports Sci Med 8(2):230 (PMC3761486) | 7 jogadores amadores; ângulo de corrida escolhido 30,3 ± 15,2°; "a maioria deu 3 a 5 passadas"; o pé de apoio no impacto a 32,7 ± 7 cm AO LADO e 9,7 ± 8,1 cm ATRÁS da bola (30°: 31,1 e 10,6; 45°: 34,6 e 11,3); a bola a 24–25 m/s; mudar o ângulo não mudou a precisão nem a velocidade | o perfil do pênalti (25–35°, 4–5 m: 3–5 passadas), `apoio.lado` 0,3 e `apoio.atras` 0,08 m, a meta C3 do teste (0,2–0,45 m do centro da bola) |
| Isokawa & Lees 1988 (citado por Scurr & Hall e por Kellis & Katis) | de 0° a 90°, o ângulo de 30–45° é o melhor (a canela mais rápida a 30°, a bola mais rápida a 45°) | os ângulos dos perfis (20–40°; o escanteio até 40°) |
| Kellis & Katis 2007, "Biomechanics characteristics and determinants of instep soccer kick", J Sports Sci Med 6(2):154 | revisão: "2 ou 3 passos antes da ação principal do chute"; Hay 1993: o pé de apoio 5–10 cm atrás e 5–28 cm ao lado da bola (não confirmado em laboratório); bola de 18–35 m/s | o passe/lançamento com a corrida mais curta (2,6–3,2 m); a faixa do pé de apoio |
| Lees et al. 2010, "The biomechanics of kicking in soccer: a review", J Sports Sci 28(8):805 (citado por Augustus, Hudson & Smith, Kingston eprints 54573) | corrida de 3 m dá 3–5 passos; a velocidade da corrida escolhida pelo jogador; uma revisão que cita Kellis & Katis e Lees põe a corrida do chute de peito do pé em ~3–4 m/s (não conferido no original) | as velocidades dos perfis (3,0–4,4 m/s) e a meta C2 (2,5–5 m/s) |
| Potthast et al. (ISBS, ojs.ub.uni-konstanz.de) e Augustus, Hudson & Smith | a freada do corpo no último apoio se correlaciona com a bola mais rápida (r = 0,6); a perna de apoio regula a freada quando a velocidade da corrida muda | a última passada da regulagem freia ou acelera para o pé de apoio pousar no ponto (o corpo segue embalado até o contato) |
| Lee, Lishman & Thomson 1982, "Regulation of gait in long jumping", J Exp Psychol Hum Percept Perform 8(3):448 | o saltador em distância acerta a tábua ajustando as ÚLTIMAS passadas pela vista (a variação do pé cai perto da tábua) | a regulagem da passada (`corrida.js guiarCorrida`): o ritmo e a velocidade escolhidos a cada passo para o pé de apoio pousar no ponto, e o pouso marcado na última passada |
| Lee & Farley 1998, "Determinants of the center of mass trajectory in human walking and running", J Exp Biol 201(21):2935 | correndo, o centro de massa DESCE ~0,073 m na 1ª metade do apoio (a perna como mola; andando, sobe 0,031 m) | a régua do mergulho (01/11): a corrida da cobrança não desce mais que a oscilação da corrida (C11 do teste) |
| Lees et al. 2010 (a revisão acima) e Lees & Nolan 2002 (Science and Football IV, citados por ela) | o joelho de apoio do chute está a ~26° no pouso do pé e ~42° no contato (o quadril ~2–5 cm abaixo da perna esticada); os profissionais dão a ÚLTIMA passada mais longa (mais retração da pelve) | a passada mais longa da regulagem é VOO mais longo, nunca apoio mais longo (`ritmoVoo`); o voo no máximo 1/0,8 do natural (`vooMin`) |
| Pênaltis em ligas (estudo de >1.700 pênaltis, 2015/16–2018/19, dergipark.org.tr; Liverpool John Moores, phys.org 05/2010) | corrida de 2–5 passos e de 4–6 passos as mais eficazes; a de 10 m a pior | o pênalti de 4–5 m (4–6 passos na regulagem) |
| EA FC / FIFA (guias: EA FIFA 14 "save and score more penalties", fifplay FIFA 17, operationsports EA FC 25) | na bola parada a força é a do botão segurado e o soltar começa a corrida; a hesitação ("stutter") na corrida é um botão (L2/LT) e faz o goleiro se comprometer | soltar o botão guarda a força e a mira e começa a corrida (a pessoa não controla a corrida); a paradinha/hesitação fica para a P2 |
| IFAB, Regras 13, 14, 16 e 17 | 14: o pênalti só depois do sinal do árbitro; a finta NA corrida é permitida, depois de completada não; 13: o tiro livre cerimonial (com a barreira) espera o apito; 16 e 17: a bola parada no ponto, em jogo quando chutada e se mexe | a corrida da IA no pênalti começa no apito; o apito no pênalti e no tiro livre com barreira; a bola presa no ponto até o contato |

**O que mudou** (só na partida e na disputa; o treino não tem bola parada: `hash-igual` IGUAL). `js/corrida.js` (puro): o ponto
de partida por tipo e pelo pé, a regulagem da passada (velocidade de cruzeiro ±15% e o ritmo × 0,8–1,2 do natural, contando a
aceleração; o ritmo vai à passada pelo `pousoEm` do pé no ar), o contato no meio do apoio do pé de apoio e o gesto pelo toque
'acao' marcado; `partida.js`: o cobrador no ponto de partida no fim da montagem, a IA que começa antes (a previsão da corrida,
`estimarTicks`), a zona livre e os zagueiros previstos para o fim da corrida, o apito; `sim.js`: o cobrador da corrida sem a
condução nem a "bola perdida", o contato no passo 3, o ritmo na passada; `bolas-paradas.js`: quem ataca a zona sai junto;
`mira-linha.js`: a linha do pedido guardado; `render/bola-parada.js`: a câmera monta o quadro pelo ponto de partida do cobrador (ele inteiro na metade de baixo).

**Medido** (`tools/teste-corrida-cobranca.mjs`, main 630960d4 → agora; 16 cenas por tipo e caminho, IA e demo, + a pessoa).

| | main | agora |
|---|---|---|
| anda até a bola (mínimo): pênalti · escanteio · tiro de meta · tiro livre D · I | 0 · 0 · 0 · 0 · 0 m | 4,31 · 2,97 · 2,41 · 2,45 · 2,45 m |
| velocidade no contato | 0,10–0,15 m/s | 3,01–4,68 m/s |
| pé de apoio a … do centro da bola (plantado) | 0,41 m (parado ao lado dela) | 0,31–0,36 m (150/150) |
| pé que bate no contato: no ar, peso do gesto · tornozelo desenhado | — | 150/150: 0,81–0,93 · 0,06–0,26 m |
| patinação (plantado · salto/limite · pouso/limite · pé plantado andou) | 0 · 0 · 0 · 0 (parado) | 0,00 m/s · 0,94 · 0,00 · 0 m |
| bola morta → rolando, média pareada com a main (IA / demo): pênalti | — | −0,11 / +0,07 s |
| escanteio · tiro de meta · tiro livre D · I | — | −0,00/−0,00 · −0,02/−0,09 · +0,05/+0,06 · −0,07/−0,03 s |
| linha mirada no soltar × bola real | — | 0,00 cm |
| cavadinha com o 2º toque a 0,5 s do 1º, na corrida | 0/4 (a bola já tinha saído) | 4/4 |
| escanteio: quem ataca a zona andou até o contato (fração do caminho saída → zona; média · maior) | 0 · 0 (ninguém corria) | 0,06 · 0,10 |
| canhão de escanteios da IA (331, 16 sementes): gol · chute · 1º contato do ataque | 6,3 · 39,0 · 45,3% | 5,8 · 43,0 · 47,8% |

Quem ataca a zona do escanteio sai junto com o cobrador, trotando até `zonaAntes` do caminho. Com 0,35 (a 1ª calibração)
eles chegavam com um terço do caminho andado e o canhão de escanteios (331, as mesmas sementes) ia a 11,8% de gols e 51,4% de
chutes (main 6,3% e 39,0%; real: 2,6% dos escanteios viram gol, Copa 2022); com 0,15 voltou a 5,8% e 43,0% (com 0, 4,2% e
40,7%). O `teste-corrida-cobranca` C10 segura os dois lados (sai junto e não chega antes).

(31/10, CI do #588) O canhão de escanteios do `teste-goleiro-realista` (estados do MEIO da partida, a bola posta fora perto do
gol) mostrou o contrário do canhão do `teste-bolas-paradas`: com 0,15 o gol de escanteio foi a 11,2% (57 de 507, sementes
1001–1008 e 2001–2008) × main 5,1% (22 de 435) — z ≈ 3,4. Desligando peça por peça nas mesmas sementes: sem a corrida no
escanteio, 5,5% (27 de 492); com a corrida e a zona parada (`zonaAntes` 0), 6,9% (33 de 480); com 0,05, 0,08 e 0,11 ninguém sai
do lugar (o ponto fica a menos de `IA.modos.pressa.retoma`, 0,6 m) e os números são os do 0; com 0,13, 2% do caminho. A saída
junto era o que dobrava o gol: quem ataca a zona chegava ao chute já andando, à frente da marcação. `zonaAntes` passa a 0 e o C10
passa a cobrar a espera (média ≤ 2%); a mutação 0,15 reprova.

O pênalti da IA corria antes do apito (a previsão da corrida, ~1,45 s, é maior que o atraso dela, 0,6–1,4 s) e, com a corrida
no apito, a bola rolava ~0,4 s depois de antes; a montagem do pênalti foi de 1,5 para 1,25 s (medido: 1,2 → −0,13/+0,06 s;
1,3 → −0,03/+0,16 s; 1,5 → +0,17/+0,36 s). Antes disso, com a corrida começando antes do apito, o pênalti da IA batia
0,23 s ANTES da main (24 cenas): na main a IA espera os jogadores que entram na folga da meia-lua (0,05–0,28 m) saírem, o que
a corrida, decidida ~1,45 s antes, não prevê.

**O mergulho do quadril (01/11, CI do #588).** O G6 do `teste-replay-anel` (o balanço da 1ª pessoa no replay do gol ≤ 1 cm)
reprovou com 7,5 cm nos gols de pênalti do camisa 10 (sementes 8 e 9). O mecanismo: a regulagem pedia à passada o pouso do
pé no ar (`pousoEm`) pelo ritmo da passada INTEIRA, e esse ritmo ia ao piso, 0,8× o natural (a corrida de 4–5 m saía com um
passo a menos que o natural; o outro número de passos dava 1,2–1,4×). Com o ritmo assim, o pé que estava no chão ficava lá —
o `pousoEm` passava por cima do ritmo adiantado/urgente que tira o pé de apoio que ficou para trás —, o corpo a ~4,8 m/s andava
~1 m por cima dele, a perna esticava e o quadril caía de 0,92 a 0,63 m (a cabeça de 1,55 a 1,26 m) em ~0,1 s, na penúltima
passada (15–17 ticks antes da batida). Um mergulho visível no jogo e na TV, não só no replay: no levantamento do agente das cenas
(sementes 1–8, 39 corridas), 11 com ≥ 15 cm (pênalti até 29 cm, escanteio até 24, tiro livre de passe até 28).

Tentativas medidas: o piso do ritmo pelo urgente no ramo do `pousoEm` (29 → 20 cm: o urgente só começa com o pé a 0,62 m); a
câmera não resolve (prender o olho tira a 1ª pessoa pela `lenteRuimPrimeira`). A correção é na regulagem: o apoio no ritmo
natural e o ajuste no VOO (`ritmoVoo`: com um pé no chão vale o ritmo da passada de sempre ou o da regulagem, o mais rápido).
Só isso levou o pênalti a 0,118 m, mas o voo ia a 0,5–0,6× o natural (o voo de 0,23 s a 4,8 m/s, um salto, e o quadril do
desenho baixa no voo longo: o pé que acabou de sair fica para trás); com o voo ≥ 0,8× o natural na escolha (`vooMin`), a
regulagem passa a preferir o número de passos com o ritmo um pouco mais rápido (≤ 1,2×), e a corrida fica com a passada da
corrida normal do jogo. Faltava a corrida curta (2,5–3,2 m) do destro: parado na fase 0, o pé direito sai primeiro e o esquerdo
(o de apoio) pousa ao lado da bola no 2º ou no 4º passo — nunca no 3º —; a regulagem escolhe agora o pé que sai primeiro (a fase
+ 1, o desenho parado é o mesmo). Com o número de passos certo, o ritmo da regulagem fica um pouco acima do natural e vale
também no apoio (o mais rápido): o 1º apoio da arrancada, que segurava o quadril a 0,79 m com o corpo acelerando de 0 a ~2,4
m/s (como em toda arrancada do jogo), fica mais curto.

Medido (`teste-corrida-cobranca` C11, 265 corridas: IA, demo, a pessoa e um canhão de cobradores — cada cena com outro jogador
de linha do time batendo), 522a4e36 → agora:

| | 522a4e36 | agora |
|---|---|---|
| queda do quadril abaixo de 0,92 m, pior: pênalti · escanteio · tiro de meta curto · longo · tiro livre chute · passe | 0,29 · 0,34 · 0,15 · 0,11 · 0,16 · 0,28 m | 0,10 · 0,08 · 0,07 · 0,08 · 0,10 · 0,07 m |
| corridas com ≥ 0,15 m | 82 de 265 (31%) | 0 |
| a cabeça (de pé → mínimo), pior | 0,38 m | 0,16 m |
| a corrida normal do jogo (IA × IA, sementes 3001–3004), abaixo de 0,92 m: p50 · p90 · p95 | 4–4,5 m/s: 0,063 · 0,106 · 0,113; 4,5–5 m/s: 0,078 · 0,128 · 0,137 | (igual: o treino e a corrida normal não mudam) |

Nas partidas inteiras (IA × IA, sementes 1–16, a régua do agente das cenas: 85 corridas) o pior ficou em 0,098 m, menos uma
corrida: na semente 8 o goleiro esperando o tiro de meta no ponto de partida levou uma trombada (0 → 3,8 m/s num tick), a IA
começou a corrida 2 ticks depois com ele indo para o lado de lá a 3,6 m/s e a freada com a virada levou o quadril a 0,59 m. A
corrida passa a começar só com o cobrador parado (`paradoMax` 0,5 m/s; nas sementes 1–8 a guarda age só nessa parada, 34
ticks): 0,091 m. No canhão de pênaltis do G5 do `teste-replay-anel` (a falta na área de cada semente, 1–30), o balanço da 1ª
pessoa nos gols de pênalti foi de 7,48–7,52 cm (25 de 25 acima de 1 cm, 522a4e36) a ≤ 0,17 cm (0 de 26); o G6 do teste passa
com 0,62 cm.

A meta (≤ 0,12 m, nenhuma ≥ 0,15 m) é a da corrida normal do jogo na mesma velocidade, não a do real: o desenho da corrida soma
o balanço dele (±3 cm a 4 m/s) e o alcance das pernas (o quadril baixa no fim do voo), uns 10 cm abaixo de 0,92 m a 4–5 m/s —
mais que os ~7 cm do centro de massa real (Lee & Farley 1998). Chegar aos ~8 cm do real pede mexer na corrida de todos (o
`anim.js`, fora deste PR: a corrida e a condução foram aprovadas pelo dono e o treino tem de ficar bit a bit).

**O goleiro de 6 a 16,5 m no painel (01/11, CI do #588).** No painel de 144 do CI (522a4e36) as defesas do goleiro nos chutes
de 6 a 16,5 m saíram da meta (55–60%): main 56,2% (338) → 61,5% (322); nas sementes 3001–3144, 56,7 → 61,6%. O resto do
goleiro ficou na meta. Medido com uma cópia do painel que grava, por chute, a chance que o goleiro leu (`leituraGoleiro.p`), o
modo da defesa e o bloqueio do batido, e desligando uma peça por vez (144 partidas cada; a main é a 117abc28):

| versão (sementes 1001–1144) | 6–16,5 m | no alvo, total | ≥ 16,5 m |
|---|---|---|---|
| main | 56,2% (338) | 66,3% | 85,4% |
| PR 73250b5c | 62,4% (346) | 69,1% | 82,8% |
| PR sem corrida nenhuma | = main (56 de 60 partidas idênticas; as outras 4 pela montagem do pênalti, 1,25 s) | | |
| só a corrida do tiro de meta · só a do escanteio | 56,9% (350) · 55,0% (347) | | |
| todas menos a do tiro livre | 55,1% (350) | 65,6% | 83,7% |
| só a do tiro livre · só a do chute direto de tiro livre · só a do PASSE de tiro livre | 63,2% (378) · 57,2% (334) · 63,6% (376) | | |
| só a do passe, sem a IA refazer o pedido no contato | 60,1% (353) | | |
| só a do passe, com o cobrador parado logo depois da batida (diagnóstico) | 59,5% (341) | | |
| todas menos a do passe de tiro livre | 56,5% (345) | 66,6% | 82,2% |

- **Não é a pelve (ebecbcb7).** Contadas numa cópia instrumentada do PR (o mesmo jogo bit a bit), nas 144 partidas: a esfera da
  pelve decidiu 0 defesas (os 43 bloqueios do batido também batiam no tronco ou nas pernas) e a conferência nova da espalmada
  mudou a direção de 1 espalmada (depois da defesa: não entra na conta).
- **Não é o goleiro.** A posição dele no chute é a mesma (profundidade mediana 1,78 × 1,79 m; parado em 88% × 88% dos chutes com
  o pé) e a conta da chance não mudou. Mudaram os chutes: a chance média lida nos chutes no alvo de 6–16,5 m foi de 50,1 para
  55,0% (main → PR); as defesas acima da chance lida (quase todas o bloqueio do batido) ficaram (+6,1 → +7,4 pontos).
- **Onde, nas sementes 1001–1144.** Antes do 1º tiro livre de cada partida main e PR são iguais (57,9 × 58,9%); depois dele as
  partidas divergem e, nesta amostra, 15–60 s depois de um tiro livre os chutes no alvo de 6–16,5 m foram de 52 a 83 e as defesas
  de 50,0 a 68,7% (chance lida 41 → 56%). Na divisão por peças (tabela) o salto veio todo da corrida do PASSE de tiro livre. A
  batida em si não muda (experimento pareado: o mesmo mundo no 1º tick da falta cobrado com e sem a corrida, 113 passes de 48
  partidas — o recebedor a 13,0 × 12,8 m e −4,3 × −4,2 m à frente, a posse aos 3/8/15 s igual, a bola rola no mesmo tick ±1);
  depois dela o cobrador segue correndo para a frente (3,2 m/s no contato × 0,1 parado) e a bola aos 15/30 s fica 0,6/1,3 m
  mais à frente, em média. Com o cobrador parado logo depois da batida (diagnóstico, não é física) 59,5%; sem a IA refazer o
  pedido no contato 60,1%.
- **Nas outras sementes o efeito some no sorteio.** A medida de 144 partidas varia ~±3 pontos entre amostras (a própria main
  sai da faixa nas 5001–5144 e nas 7001–7144; no alvo total 67,6 × 68,7% e ≥ 16,5 m 83,5 × 83,4% nas quatro):

  | sementes | main | PR | todas as corridas menos a do passe de tiro livre |
  |---|---|---|---|
  | 1001–1144 (a do CI) | 56,2% (338) | 62,4% (346; 73250b5c e 1bf1349a) | 56,5% (345) |
  | 3001–3144 | 56,7% (356) | 61,6% (362; ed3a17b8) | 61,3% (362) |
  | 5001–5144 | 60,8% (332) | 56,5% (340; 1bf1349a) | 57,8% (332) |
  | 7001–7144 | 61,5% (348) | 63,5% (367; 1bf1349a) | — |
  | juntas | 58,8% (808/1374) | 61,1% (864/1415) | 58,6% (609/1039; 1001–5144) |

  Δ PR − main nas quatro (576 partidas de cada, 4× o painel; bootstrap por partida, 4000 reamostras): +2,3 pontos, IC95
  [−0,4; +5,9], P(Δ ≤ 0) = 0,053. Só com 1001 e 3001 o Δ era +5,5 [1,3; 10,5]; com a 5001, +2,3 [−0,9; +6,4] (P = 0,067).
  É a mesma oscilação já anotada no C4 (56,6 → 60,2%, IC do Δ com o zero) e no C5 (60,2 → 56,2%): a divisão por peças numa
  amostra só acha o que, ali, mudou as partidas depois da 1ª divergência.
- **Recalibrar o goleiro não dá sem recuo.** Pela chance lida de cada chute do PR, `GOLEIRO.realista.c0` −0,3 (o necessário
  para ≤ 60% nas 1001–1144) levaria ≥ 16,5 m a ~79,7% e o total a ~66,1% (as duas no limite das metas); na main a mesma
  mudança tiraria as três da meta. E não há o que recalibrar: o goleiro e a chance dele não mudaram.
- **Conclusão e proposta.** Nada a corrigir no goleiro nem na pelve. Pela regra do projeto (amostra ~4× da base e do PR; no
  empate a guarda só reprova quando a contagem prova), a linha do goleiro de 6–16,5 m EMPATA com a main (Δ +2,3, IC95
  [−0,4; +5,9], p = 0,053: a contagem não prova o recuo, e a própria main fica fora da faixa em 2 das 4 amostras) — nada muda
  no código; o PR segue como está. Se o dono quiser tirar o candidato que a divisão por peças achou — a corrida do passe de
  tiro livre, que não estava no pedido de 29/10 (pênalti, escanteio e tiro de meta) —, o passe de tiro livre sem a corrida dá
  58,6% nas três amostras em que foi medido (main 57,9%): decisão dele. Uma corrida mais lenta no passe não foi medida: abaixo
  de 2,5 m/s no contato a meta C2 do `teste-corrida-cobranca` reprova (e `velMin` é 2,6).
- **Os impedimentos (meta ≥ 1), de passagem:** main 1,03 · 0,97 · 0,90 · 0,87 × PR 0,81 · 0,85 · 0,84 · 0,92 (1001 · 3001 ·
  5001 · 7001; 543 × 493 em 576 partidas, z ≈ 1,6: não prova) e 0,94 · 1,01 · 0,86 sem a corrida do passe de tiro livre; a main
  já fica abaixo de 1 em 3 das 4 amostras (0,94 juntas) — fica para quem cuida do impedimento.

**Pendente/limites.** A P2 (os estilos do pênalti: normal, forte, colocado, paradinha, pulinho; o goleiro da IA que se
compromete cedo e o cobrador que lê; o goleiro na linha até o chute na partida). A corrida é uma reta do ponto de partida ao
pé de apoio (a do jogador real faz uma curva leve no fim); o gesto do pé é o do toque de ação de sempre (o pé vai à bola),
sem o balanço para trás da perna — a perna do chute desenhada fica para o desenho da P2 (pulinho, perna, câmera).

## 17. Estilos de pênalti (item 70, P2 da FILA; pedido do dono de 29/10, aval de 31/10)

**O que estava** (a P1, d971fe54). Todo pênalti corria igual (o perfil `penalti`): a IA decidia o canto e a força na montagem
(`PARTIDA.penaltiIA`) sem olhar o goleiro; o goleiro da IA sorteava o lado na montagem e saía com o chute (+0,08 s); na partida
a parede deixava o goleiro a 0,6 m da linha e a IA dele ia para a bissetriz (só a disputa o prendia na linha). A cavadinha (o
2º aperto do CHUTE) já existia. O trabalho começado (840e0c99) tinha os estilos, a leitura e o goleiro na linha, sem teste e
sem calibração.

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| van der Kamp 2006, "A field simulation study of the effectiveness of penalty kick strategies in soccer", J Sports Sci 24(5):467–477 (doi 10.1080/02640410500190841; VU Research Portal) | 10 jogadores; estratégia que depende do goleiro × que não depende; o alvo que troca de lado com menos tempo antes do contato erra o lado E a colocação; com o "goleiro" saindo ~150 ms antes do contato, o acaso; com ~400 ms, quase sempre certo | a rampa da leitura (`leitura.tempo` 0,15–0,40 s: 50% → 100% no canto oposto) e o erro maior de quem muda tarde (`leitura.erroTarde`), também na pessoa que troca de canto na corrida |
| Noël, van der Kamp & Klatt 2021, "The interplay of goalkeepers and penalty takers affects their chances of success", Front Psychol 12:645312 | 395 cobranças de disputas de Copa e Euro (1984–2016), 73,2% de gols; goleiro "cedo" (≥ 200 ms antes do contato) em 33,9%; quem NÃO depende do goleiro: 60,0% contra o que sai cedo × 79,7% contra o que espera; quem depende: 81,8% × 63,6% (a tabela 2 dá 65,6%); 27% dependem; a fluidez da corrida (de parada a fluida) é um dos sinais da estratégia | a chance de sair cedo (`goleiro.cedo` pela paciência, ~34% na média), a vantagem do que sai cedo para o lado certo (o tempo adiantado no alcance e no logit), o goleiro que espera (`espera`), o erro de quem depende contra ele (`semLeitura`); o padrão inteiro é o D3 do teste (informativo); a corrida mais lenta da paradinha e do pulinho |
| Schweizer et al. 2009 e Noël, van der Kamp & Memmert 2015 (citados nas buscas, não lidos no original) | a janela para mudar o chute ~0,3 s; o mergulho cedo (~400 ms antes do contato) deixa o cobrador dependente mudar | conferem a rampa de 0,15–0,40 s |
| Jordet (5 temporadas da Premier League, citado por Sky Sports, 2026) e a Copa de 2026 (Sky Sports; Opta) | a corrida com hesitação ganhou até +10 pontos sobre a corrida de sempre na Premier League; na Copa de 2026, 19 com hesitação, 9 perdidas (~53%) × 71% sem; nas disputas, 7 de 14 × 18 de 26 | o "realista" do dono: a paradinha e o pulinho a ± 10 pontos do normal — as duas pontas existem no real; a média fica perto do normal |
| Jorginho (o pulinho): FootyStats (43 de 50 na carreira, 86%), Football Italia (Pickford na final da Euro 2020 e Martínez esperaram) | o pulinho funciona contra o goleiro que se mexe e perde força contra o que espera | o pulinho como estilo que depende do goleiro, com a mesma leitura da paradinha |
| IFAB, Lei 14 (2025/26 e 2026/27, The FA; theifab.com) | a finta NA corrida é permitida; a finta para chutar depois de completada a corrida é infração: amarelo ao cobrador e tiro livre indireto (com ou sem gol); desde 2016 a finta no fim da corrida não vale | a escolha recomendada ao dono: a paradinha sempre ANTES do último apoio (a finta depois da corrida não existe por construção — o B do teste: 0 em 1.836) |
| EA SPORTS FC 25, guias dos controles (keengamer, fifagamenews, fifplay) | no pênalti: L2/LT = hesitação ("stutter"), R1/RB + chute = colocado ("finesse"), L1/LB + chute = cavadinha, R2/RT = correr; o analógico mira | os comandos: LT paradinha, RB colocado, RT no soltar = forte; o LB (a cavadinha do EA FC) vira o pulinho, porque a cavadinha daqui é o 2º aperto do CHUTE (a regra escrita do dono); no teclado F e a barra de espaço; no toque, PARADINHA e PULINHO só na cobrança |
| Lees et al. 2010 (J Sports Sci 28(8):805, a revisão da §16) | a velocidade da corrida é escolha do jogador | a corrida longa e rápida do forte e a curta e lenta do colocado |
| Lee & Farley 1998 e Lees et al. 2010 (a régua do C11, §16) | o centro de massa baixa ~7 cm no apoio da corrida | a paradinha e o pulinho na mesma régua do C11 (≤ 0,12 m): os passos curtos da freada, o ritmo antes dela e a retomada no pé certo |

**O que mudou.** `js/corrida.js`: os estilos no plano da corrida (`definirEstilo`, `estiloNoPedido`), a paradinha (as fases,
os passos curtos e rápidos na freada e na pausa, o ritmo da regulagem antes dela, a retomada no pé certo), o pulinho (a carga
do penúltimo apoio), a leitura (`vigiarGoleiro`, `cr.gkLido`, `rampaLeitura`, `leituraDoGoleiro`), o estilo preferido e o
sorteio da IA; `partida.js`: o estilo da IA na montagem e o goleiro que sai cedo (três sorteios do m.rng), a pessoa (os botões
antes do soltar, no soltar e na corrida), a leitura da IA no contato, o goleiro NA linha na montagem e na parede; `goleiro.js`:
NA linha também na partida, o passo do que sai cedo, o tempo adiantado no alcance e no logit; `disputa.js`: os mesmos estilos;
`jogador.js`: a carga do pulinho; `anim.js`: o salto do pulinho (só desenho); `entrada.js`/`main.js`/`index.html`/`css`: os
comandos; `online.js`: os bits novos no byte das marcas.

**Calibração** (o canhão de pênaltis IA × IA, os 3 de maior finalização de cada time, as mesmas sementes por estilo; a
pesquisa: Noël 2021). Sem nada além da linha, o goleiro NA linha defendia mais que a 0,6 m (o tempo de reação: a bola chega
mais tarde) — com o goleiro que espera sem ajuste, o normal ia a 75,2% e, com o que sai cedo, a ~74%; `goleiro.espera` −0,5
(o logit do que espera) devolve o normal a ~76–77% e o padrão de Noël (o normal contra o que espera, 79,7%). O que sai cedo
para o lado certo ganhava pouco só pelo logit (o alcance limitava: 17% de defesas no lado dele): o tempo adiantado entrou
também no alcance. A paradinha e o pulinho contra o goleiro que sai cedo erravam muito para fora (o canto a 2,6 m e o erro
dobrado na leitura tarde): o canto do lado aberto a 2,0 m (`leitura.canto`) e `erroTarde` 0,5. O forte com o erro a mais
(× 1,25) ia a 24% para fora: o erro da força maior (`ACOES.chute.forcaMaxErro`) já basta (`forte.erro` 1). O colocado
convertia 84,8% (2,5% para fora): o erro × 1,35 (0,6 × 1,35 ≈ 0,8 do normal) o leva a ~77%.

**Medido** (`tools/teste-estilos-penalti.mjs`, d971fe54 → agora; 400 cobranças por estilo — forte e colocado 160 —, IA × IA).

| | d971fe54 | agora |
|---|---|---|
| o goleiro do apito ao chute, distância da linha do gol (pior): partida · disputa | 0,65 m · 0,10 m | 0,10 · 0,10 m |
| normal: gol / defesa / fora | (sem estilos) 74,8 / 12,8 / 12,5% | 75,8 / 15,3 / 9,0% |
| forte · colocado | — | 74,4% · 76,9% (160 cada) |
| paradinha · pulinho (Δ do normal) | — | 74,3% (−1,5 ± 6,0) · 77,0% (+1,3 ± 5,9) |
| contra o goleiro que sai cedo × o que espera: normal · paradinha · pulinho (Noël 2021: 60,0 × 79,7; 81,8 × 63,6) | — | 64,2 × 79,9 · 81,1 × 71,8 · 90,6 × 72,1% |
| o canto oposto ao goleiro que saiu cedo: paradinha · pulinho (rampa média) | — | 83,5% (0,62) · 87,6% (0,84) |
| o goleiro da pessoa segurando o lado desde o apito: lido · canto oposto · escolhendo depois do pé de apoio: lido | — | 30/30 · 93,3% · 0/30 |
| a paradinha: abaixo de 1 m/s antes do último apoio · por quanto tempo · no contato | — | 400/400 · 0,22–0,62 s · 2,60–2,75 m/s |
| o pulinho: os dois pés no ar no penúltimo apoio · o salto desenhado (normal: o voo) | — | 0,22–0,23 s · 11–14 cm (0,11 s) |
| forte × normal (pareado): a corrida · a bola no contato | — | +0,29 m/s · +2,0 m/s |
| colocado × normal: a corrida · a bola | — | −0,36 m/s · −4,2 m/s |
| a finta depois da corrida (abaixo de 1 m/s depois do último apoio) | — | 0 em 1.836 |
| o tempo da corrida (1º passo → contato): normal · forte · colocado · paradinha · pulinho | 1,47 s | 1,47 · 1,66 · 1,24 · 2,16 · 1,50 s |
| a queda do quadril (C11 do `teste-corrida-cobranca`, pior por perfil; régua 0,12 m) | penalti 0,11 | penalti 0,10 · forte 0,10 · colocado 0,08 · paradinha 0,08 · pulinho 0,11 m |
| canhão de 400 pênaltis do `teste-faltas` (C; a demo, o ATA de maior finalização; meta 70–82%) | 81,8 / 13,8 / 4,5% | 77,8 / 14,5 / 7,8% |
| disputa IA × IA (`teste-disputa` D, 32 disputas): gol / defesa / fora · o ritmo (B4, ≤ 4 s) | 75 / 13 / 12% · 3,50 s | 73 / 18 / 9% · 3,82 s |

**As guardas por mutação** (`teste-estilos-penalti --n 120 --so …`; cada uma reprova o item dela): 21 de 22 pegas — a paradinha sem pausa e a pausa depois do último apoio (A3: 0/120), a finta depois da corrida (B: 156 em 528), a carga do pulinho e o pulinho sem salto (A4), o forte sem força e o colocado sem o MOD (A1, A2), o estilo da IA ignorado (A0–A2), a leitura ao acaso (C1 37%, C2 43%), o goleiro da pessoa que não é lido (C2 0/30), o goleiro que sai cedo sem o passo e o goleiro fora da linha (C3 0/54), a leitura forte demais de quem depende sem ler (D2 −25,8 pontos), o F sem efeito, o forte da pessoa ignorado e o estilo que cabe sempre (F1, F2), a disputa só com o CHUTE (F3 0/4), o online sem os bits (G), todos preferindo o normal e o sorteio fora do `m.rng` (H1, H2). A que escapou: o goleiro que espera com o logit +2 (o normal a 71,7% em 120 — a 5 pontos da meta, a contagem não prova); a mais forte (`GOLEIRO.penalti.fator` 1,6: 64,3% em 400) reprova o D1. Com 120 o C1 reprova em todas pela amostra (27 goleiros que saíram cedo, a meta pede 30); na amostra cheia passa.

**Limites/pendente.** A paradinha da pessoa e da demo sai do ponto de partida do normal (o estilo se escolhe no soltar) e por
isso corre mais (2,16 s na média, ~0,7 s a mais que o normal): a demo na disputa bate a 3,82 s da montagem no pior (o B4 do
`teste-disputa` pede ≤ 4 s). O cobrador da IA não troca de estilo no meio da corrida (a pessoa troca enquanto cabe). O goleiro
da IA não lê a paradinha (só sai cedo ou espera, pela paciência); a pessoa defendendo não tem a vantagem do goleiro que lê. O
salto do pulinho é o corpo inteiro subindo (a perna de impulsão não estende mais que na passada). No toque não há o colocado
(não há MOD no toque, como no resto do jogo).

## 18. Carrinho (item 34 da FILA; pedido do dono de 17/10, de novo em 23/10: "preciso do botão de carrinho")

**O que estava** (a main `56a64c90`). Só as reservas: `BOTAO.CARRINHO` no `config.js`, a vaga 'e' do toque comentada no
`entrada.js` e as reservas da postura do corpo novo (`render/esqueleto.js`); nada no `defesa.js`, no `faltas.js` nem no
`anim.js`. A pesquisa foi feita em 01/11 antes de mexer no código; os números marcados "medido" saíram do conjunto público da
Wyscout com scripts próprios (fora do repositório). Contrato: `CONTRATOS.md` "Carrinho (item 34)".

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| IFAB, Regra 12 (theifab.com, `laws/latest`: o texto de 2025/26 e 2026/27 no que importa aqui) | 12.1: imprudente (só a falta), temerário (amarelo), força excessiva (vermelho); 12.4: "lunges at an opponent ... from the front, from the side or from behind using one or both legs, with excessive force or endangers the safety" = jogo brusco grave; DOGSO na própria área com tentativa de jogar a bola = amarelo; SPA com pênalti por tentativa de jogar a bola = sem cartão; vantagem nunca no jogo brusco grave sem chance clara | as três gravidades e o cartão (`faltas.js montarFalta`); o vermelho direto de QUALQUER lado (`FALTAS.carrinho.excessivoF/P`); o DOGSO e o SPA na área (pênalti sem cartão só na origem 'carrinho'); `tentouBola` pela INTENÇÃO de jogar a bola |
| Memorando da US Soccer de 2011 (citado pela Referee Magazine) e Reading Refs | "Getting the ball first does not make a tackle legal"; "Not getting the ball first does make the tackle illegal"; o "follow-through" com a perna de trás continua falta | a falta ANTES da bola (`antes` 0,9 × `fatorForca`) e a falta DEPOIS dela, pela chegada (`depois`) |
| Ask a Soccer Referee ("Sliding on the Turf") e Premier League (critérios do jogo brusco grave) | direção, velocidade e o que vem depois do toque; por trás é o mais provável; "the faster ... the more likely"; velocidade, força e ponto do contato decidem o vermelho | a ORDEM trás > lado > frente; `porVel` 0,15 acima de `vLivre` 4,5 m/s; o vermelho pela velocidade do CORPO de quem desliza no homem (`fExc`), e não pela da perna desenhada |
| Wyscout 2017/18, conjunto público (Pappalardo et al. 2019, *Scientific Data* 6:236; CC BY 4.0): 1.941 partidas, 21.411 carrinhos (medido) | 5,5 carrinhos por time por partida; sucesso 50,5% (contra o condutor 45,8%); ganhou 26,7% (20,3%); falta 15,8% (19,8% contra o condutor; 4,8% na própria área); amarelo em 39,9% das faltas de carrinho (41,4% contra o condutor), vermelho direto 1,4%; o próximo lance com a bola em até 4 s é do time do carrinho em 22,8% | as informativas C2–C5 do `teste-carrinho` (no subconjunto alcançável); a falta sem redução na própria área (os 4,8% são o defensor evitando entrar); a meta da IA que usa o carrinho (item 75 da FILA, 2–5,5 por time por partida, com os 2–4 da Premier League 2025/26, Total Football Analysis) |
| Fuller, Smith, Junge e Dvorak 2004 (*Am J Sports Med* 32(1 Suppl), 28S–35S e 43S–53S; a tabela por código na Tabela 3 de Tscholl 2007) e Tscholl et al. 2007 (*Br J Sports Med* 41 Suppl 1) | falta por "tackle" (o desafio COM contato de corpo) no carrinho: por trás 42,5%, de lado 30,5%, de frente 20,2% (homens, 1998–2000); nas mulheres 35/16/18%; de frente machuca mais | a ORDEM da tabela `depois` (a razão 2,1 : 1,5 : 1 não: ver a calibração) e a informativa C6 por chegada |
| van den Eijnde 2017 (tese, Radboud University; e van den Eijnde et al. 2017, *J Sports Med Phys Fitness*) | 36 carrinhos a 4,5–5,0 m/s; queda → impacto do joelho ao quadril (Δt 0,15–0,16 s; picos horizontais 0,6–1,8 kN) → deslize; "~1 s" de contato; no "sliding-in" (defensivo) a queda é baixa | as fases do quadro; `tAr` 0,25 s (√(2·0,3/9,81)), `tImpacto` 0,15 s, `perdaImpacto` 1,5 m/s; a ÚNICA régua medida do tempo (A1: o deslize a 4,75 m/s em 0,95–1,15 s) |
| Verhelst et al. (bancada de deslize, Universidade de Gante) e Tay et al. 2017 (*J Sports Sci* 35(15):1500–1507) | a bancada vai de 2,4 a 6,1 m/s; μ ≈ 0,57 da pele no gramado sintético com preenchimento (grama natural sem medida) | `vMin` 3 m/s (o impulso de um passo, inclusive parado) e `vMax` 7 m/s; `desac` 5 m/s² (μ ≈ 0,5) |
| Wikipedia, "Sliding tackle", e a técnica descrita na tese | a perna do lado do deslize vai esticada, a outra dobrada embaixo do corpo, a mão do mesmo lado no chão, o tronco para trás | o desenho do quadro e da pose: a perna da bola quase reta (`joelhoFrente`), a dobrada no chão, o tronco 52° para trás (`tronco`) e caído para o lado (`rolagem`), a mão de apoio |
| EA SPORTS FC 25/26 (os controles pela FIFPlay; Pitch Notes do FC 26) | carrinho = Quadrado/X no esquema Clássico; "Tackle Assistance"; quem é desarmado "will feel the effect of a tackle more severely"; o atraso depois do bote errado "more consistent"; o carrinho por trás menos eficaz | o X do controle (e o L do teclado) na defesa; a ajuda de mira pelo ENCONTRO (`assist`, `encontro`); o desarmado sem domínio por 0,5 s (`dividida.semDominio`); o tempo no chão FIXO, sem sorteio; por trás a geometria pega o corpo antes da bola |
| FIFA 19 (guia) e GOALS, patch 0.42.0 | o carrinho errado custa "a couple of seconds", com o "levantar rápido" pelo 2º aperto; no GOALS o errado levanta depois do certo e "lower-rated players slide more slowly and with reduced distance" | `chaoErrou` 1,2 s (o plano da FILA) > `chaoAcertou` 0,5 s; `attr` 0,85–1,05 pelo desarme 40 → 90; sem o "levantar rápido" (escolha do dono, "Depende do dono" 13 da FILA) |
| FC Mobile 23/24 e 24 (FIFPlay; o "gameplay deep dive" da EA), FIFA Mobile e eFootball | no celular o carrinho é o botão "SLIDE" ou um gesto; no FC Mobile 24 o bote forte é deslizar o dedo a partir do "Sprint & Tackle" | o botão na vaga 'e' da defesa; o plano B se o H1 do `teste-hud-minimo` estourar: o arrasto a partir da DIVIDIDA, e não dois toques (atrasariam todo bote) |

**O que é estimativa, desenho ou calibração** (marcado no `config.js`). Estimativa: `aEntrada` 12 m/s² e `chaoAcertou` 0,5 s
(`chaoErrou` 1,2 s é o plano da FILA). Desenho: `tronco`, `rolagem`, `joelhoFrente`, a dobra da perna de baixo (~150°: com os
~90° que a pesquisa sugeria, sem fonte, a canela atravessava a pelve e a outra perna), `mao`, `pelveDeitado`, o `desvio` da
corrida (90° a 2 m/s → 45° a 6, e ≤ asin(4,8/v)) e `altoBola` 0,6 m (a pesquisa pedia ≤ 0,45; 0,6 cobre a coxa no fim da
queda). Calibração: `assist` 0,35 rad e `encontro` 0,2–1,0 s, `vPernaRel` 2 m/s, `eBola` 0,3, `rouboVRel` 1 m/s,
`tentouMira`/`tentouLonge`, a tabela `depois` 0,10/0,20/0,45 (a ordem de Fuller; a razão de Fuller, partindo de 0,10, daria
0,10/0,15/0,21) e o `amarelo` 0,30/0,35/0,55. O `excessivoF` 6 m/s é a régua do `FALTAS.temerario` (o `FALTAS.excessivo` 7,6
nunca dispararia: a entrada do carrinho para em 7).

**O modelo** (a pesquisa §3.2, derivado das medidas; com o desarme padrão 65, `esc` 0,95): a 4,75 m/s o quadril anda 2,79 m e
para em 1,02 s (o modelo com `esc` 1: 2,85 m, 1,05 s); parado, 0,84 m; a 7 m/s, 5,56 m. Fora do lance no erro, do aperto até
de pé: 2,22 s (a estimativa da pesquisa: ~2,2 s).

**A calibração contra o real** (o canhão C do `teste-carrinho`: estados do meio da partida, o jogador do time 0 posto a
2–5,5 m do condutor, de frente, de lado e por trás, a 3–6,5 m/s, o analógico para a bola; nenhuma constante mudou). As
referências são de carrinhos que jogadores de verdade ESCOLHERAM dar; o subconjunto comparável é o ALCANÇÁVEL (a bola da
cópia sem os contatos a ≤ 0,3 m da perna da bola no mesmo instante). Nele o toque fica perto do sucesso real.

| medida | alcançável, 16 estados (n = 104) | alcançável, 48 estados (n = 346) | todos, 16 estados (576) | referência |
|---|---|---|---|---|
| toca a bola (C2) | 54,8% | 50,3% | 10,6% | Wyscout: 45,8% de sucesso contra o condutor |
| a próxima posse (até 4 s) é do time do carrinho (C3) | 19,2% | 14,7% | 10,2% | Wyscout: 22,8% (o próximo lance); ganhou 20,3% |
| falta (C4) | 35,6% | 36,1% | 17,2% | Wyscout: 19,8% contra o condutor |
| amarelo por falta (C5) | 48,6% | 44,8% | 52,5% (48 estados: 40,7%) | Wyscout: 41,4% contra o condutor |
| vermelho direto por falta (C5) | — | 1,6% | 2,0% (48 estados: 3,0%) | Wyscout: 1,4% |
| falta por chegada, todos os contatos no homem (C6): frente / lado / trás | — | — | 51,3 / 63,6 / 62,9% (48 estados: 53,6 / 66,0 / 55,4%) | Fuller: 20,2 / 30,5 / 42,5% |

- O C3 antigo (o time com a bola na foto aos 2 s: 8,7%) era ERRO DE MEDIDA: 591 dos 678 casos "sem dono" eram passes no ar.
  Medido como a Wyscout (a próxima posse em até 4 s) fica dentro de ±10 pontos: `rouboVRel` e `eBola` ficam.
- O amarelo por chegada (48 estados) dá 29,9 / 37,9 / 55,9%, as constantes 0,30 / 0,35 / 0,55; os 52,5% eram a amostra de 16
  estados com 44% das faltas por trás.
- O C4 (+16 pontos no alcançável) e o Fuller por chegada (+13 a +35) vêm das faltas ANTES da bola (35 das 37 no alcançável
  dos 16 estados; 116 das 125 nos 48), a Regra 12 que o C6 cobra: o "quase" (a perna passa ao lado da bola, a 0,11–0,3 m, e
  leva o pé do condutor; falta em 44,7–53,3%) e o carrinho no condutor de costas protegendo a bola, quase sempre na queda ou
  no impacto. É a seleção do canhão (o carrinho forçado num instante fixo, que um defensor de verdade não escolhe), e o
  condutor do jogo não pula a perna. A constante responsável, `antes` 0,9, está saturada pelo `fatorForca` (a força desses
  contatos passa de 3 m/s): 0,9 / 0,6 / 0,3 dão C4 35,6 / 35,6 / 34,6% e C6 97,8 / 96,7 / 91,3% — só um valor que reprova o
  C6 e contraria a USSF moveria o C4. Para a FILA (item 80; não são constantes): o condutor pular o carrinho (como no EA FC)
  e o contato com o homem até 3 ticks antes da bola julgado "bola primeiro" (22 em 1.728). **Feito no item 80 (o §23, 13/12):
  a esquiva** — quem viu o aperto da pessoa pula a perna que chega; no canhão de 48 estados o C4 do alcançável foi de 33,7% a
  25,9% (14,5% com o carrinho a ≥ 3 m da bola) com o C6 igual (97,1% → 97,0%); a janela de 3 ticks mexeria em 3 das 104 faltas.

**Medido no `teste-carrinho`** (as metas que reprovam): o deslize a 4,75 m/s 1,02 s (A1); a pelve ≥ 0,05 m abaixo em 0,1 s em
todas as entradas com h0 ≥ 0,77 m (A3, pior 0,052 m); da parada até de pé 1,199 s no erro e 0,499 s no acerto (A5); a ajuda
de mira com a ponta a ≤ 0,06 m da bola no mesmo instante (A9; sem ela, 0,30–0,31 m); as pernas da pose = as do quadro em
30.505 quadros (P2); a pele do corpo novo a −0,003 m no pior quadro (P1) e os saltos do esqueleto em 0,0064% (P3 O2); a bola
dentro da perna tocada em 876 de 876 e a de fora nunca (B1, B2); o encontro toca 43 de 43 e o longe 0 de 299 (C1); antes da
bola com f ≥ 1,5 m/s falta em 90 de 92, de frente tocando a bola primeiro 2 de 32 (C6). O H1 do `teste-hud-minimo` com o
botão: 7,90 / 9,80 / 10,98% (844×390, 667×375, 568×320; meta ≤ 11%).

**Limites/pendente** (itens 71–80 da FILA; o 80, a falta antes da bola acima do real, feito no §23). Ninguém cai: as pernas de quem sofre o carrinho cruzam as do deslizante no
desenho (item 76). A IA não usa o carrinho (item 75). A mão de apoio do manequim deitado fica 0,073 m acima do chão (no corpo
novo os dedos seguem o antebraço; baixar a junta os enterra: item 77). Entre o apito e a montagem (~1 s) a bola ainda pode
rolar por dentro das pernas deitadas (item 79). Na transição (os primeiros 0,4 s) o tornozelo desenhado chega a 11,6 m/s e a
bola parada tocada de frente sai a até 0,70·|vc| (a perna da conta limitada a 2 m/s do corpo). O travado do TM (Rumo ao
Estrelato) vê e usa o botão.

## 19. Prorrogação e pênaltis no mesmo jogo (itens 36 e 37 da FILA; categoria G, 01/12)
O mata-mata jogado no 3D decide no próprio 3D (contrato "Prorrogação e pênaltis no jogo" no `CONTRATOS.md`). O que veio de cada
fonte:
- **IFAB, Regra 10.2** (theifab.com/laws/latest/determining-the-outcome-of-a-match): "two equal periods of extra time not
  exceeding 15 minutes each" e a combinação com os pênaltis → os tempos 3 e 4 com 15 minutos DE JOGO cada; o "empate do
  confronto" (o agregado de ida e volta) é a `diferenca` do pedido. A regra do gol fora (também permitida pela 10.2) não entra:
  o TM a usa na volta da carreira e esse confronto segue no 2D (`tm3d.js diferencaDoEmpate`: a forma não é a da diferença).
- **IFAB, Regra 10.3** (a mesma página): a moeda do gol e a de quem começa; só batem os que estão em campo no fim ("only players
  who are on the field of play ... at the end of the match are eligible"); o time com mais jogadores "must reduce its numbers to
  the same number as its opponents" (os excluídos não batem: saem os últimos da fila, nunca o goleiro); o expulso não bate e os
  cartões "are not carried forward" (a vantagem, os cartões pendentes e o pênalti em aberto somem no começo da disputa). A troca
  do goleiro que não pode continuar ("with the exception of a substitute for a goalkeeper") não entra: no jogo ninguém se machuca.
- **IFAB, Regra 7.2** (theifab.com/laws/latest/the-duration-of-the-match): "a short drinks break (which should not exceed one
  minute) is permitted at the interval of half-time in extra time" → a pausa do meio da prorrogação é a mais curta (2 s, contra 3
  antes dela e antes dos pênaltis); a Regra 7.3 (os acréscimos) vale em cada tempo, menores na prorrogação (menos paradas).
- **IFAB, Regra 8** (o pontapé inicial da prorrogação pela moeda) e **Regra 3** ("where competition rules permit teams to use
  one additional substitute in extra time, each team will have one additional substitution opportunity"; theifab.com/laws/latest/
  the-players) → 6 substituições em 4 paradas na prorrogação; as feitas nas pausas não gastam parada.
- **EA SPORTS FC** (as regras do FC Pro 26 World Championship e os guias de torneio de FC): no mata-mata, a prorrogação e os
  pênaltis no próprio jogo, com o mesmo relógio; a busca não achou documento oficial com o tempo real da prorrogação no FC — ficou
  a conta da IFAB no ritmo do relógio escolhido (1/3 do tempo normal: 80 s reais com 4 min por tempo). Os pênaltis no fim do
  jogo usam a mesma cobrança do modo Pênaltis 3D (a câmera atrás do cobrador, o lado do goleiro antes do chute).

## 20. Volume de ataque e a precisão do chute (itens 26 e 27, categoria E; 01/12)

Pedido (FILA, itens 26 e 27; o dono aprovou a categoria E em 01/12): "poucos chutes e precisos demais" e os gols de ~1,8 para
a faixa 2,3–3,5. Na main de 01/12 antes do #670 (61c25be; painel de 144, sementes 1001–1144): 1,76 ± 0,21 gol, 8,8 chutes, 55,2%
no alvo, 18,1% de conversão, goleiro 68,6% (61,6% de 6 a 16,5 m, fora da faixa 55–60%), 37,8% dos chutes de fora da área. Na main
do #670 (2a4bc9d, a base das medidas finais): 1,70 ± 0,21 gol, 8,6 chutes, 54,7% no alvo, 17,7% de conversão, goleiro 68,4% (60,4%
de 6 a 16,5 m).

### 20.1 O que os dados reais dizem (StatsBomb Open Data, medido aqui: `tools/pesquisa/chutes_sb.py`)

275 partidas: Copa do Mundo 2022 (64), Euro 2024 (51) e as primeiras 160 da Premier League 2015/16. Sem os pênaltis.

| Medida | real | o que se aproveitou |
|---|---|---|
| chutes por partida (90 min) | 24,8 | a ordem de grandeza da meta do dono |
| no alvo / bloqueados / fora | 32,9 / 28,7 / 38,4% | a meta de precisão (o painel pede 28–38% no alvo) |
| conversão · xG por chute | 9,1% · 0,093 | — |
| de fora da área · de 25 m ou mais | 40,9% · 17,5% | — |
| no alvo dos que NÃO foram bloqueados, por faixa (0–6 · 6–11 · 11–16,5 · 16,5–20 · 20–25 · 25–30 m) | 57 · 45 · 52 · 48 · 45 · 40% | o chute real erra metade de qualquer distância: o erro da partida (`erroChutePartida`) |
| adversário de linha mais perto de quem chuta (freeze frame) | mediana 2,09 m; ≤ 2 m em 47,5%; ≤ 1 m em 15,1% | no alvo com ≤ 2 m 32,0% × 33,7% sem: a pressão quase não muda o no alvo — o erro vem do chute de jogo em si |
| fora do alvo com a altura: só por cima · só de lado · os dois | 29 · 44 · 27% | o erro do chute vale nas duas direções (o de sempre: o vertical 0,6 do lateral) |
| o fim da ação com a bola por faixa: % de chutes (0–6 · 6–11 · 11–16,5 · 16,5–20 · 20–25 · 25–30 · 30–35 m) | 85 · 76 · 41 · 27 · 18 · 7 · 1% | a decisão do condutor do jogo já chuta mais que isso em toda faixa (abaixo) |
| posses por partida · chegam ao último terço · chegam à zona de chute (bola no pé a ≤ 25 m do gol) · terminam em chute | 180 · 63,4% · 30,4% · 12,3% | — |
| das que chegam à zona, terminam em chute | 35,8% | o jogo: 88% |
| como a posse chega à zona (por partida) | passe recebido 32,1 · conduzindo 15,3 · cruzamento 7,8 · retomada lá 1,0 | — |
| passes do último terço certos · passes de fora para a zona certos | 72,8% (210 por partida) · 39,8% (55) | o jogo: 53,7% e 25,0% |
| rebote (outro chute do mesmo time em ≤ 5 s) | 5,6% dos chutes | o jogo já tem 11–13%: nada a ganhar ali |

Stats Perform, "Shots, Pressure, Clarity and the Premier League" (2019; Premier League 2017/18, 9.328 chutes, 24,5 por jogo):
com pouca visão do gol 42% bloqueados e 40% fora; com muita, 61% no alvo; a conversão com pressão alta ou moderada 8–9%, com
pouca 15%. Aproveitado: o real chuta muito e erra muito — o no alvo de ~1/3 é o normal, não o chute sob pressão.

Jordet et al. 2020 (*Frontiers in Psychology*, 9.574 posses da Premier League): o jogador olha em volta mais antes de passar do
que antes de qualquer outra ação, e quem olha mais acerta mais o passe. Aproveitado: o passador da IA confere a linha no toque
(`confereLinha`).

Hunter et al. 2018 (*Journal of Biomechanics*, "Modeling the two-dimensional accuracy of soccer kicks"): a variância do erro do
chute, na horizontal e na vertical, cresce como uma potência da velocidade da bola; Andersen & Dörge 2011 (*Scandinavian Journal
of Medicine & Science in Sports*): a velocidade da corrida de aproximação e a exigência de precisão trocam entre si. Aproveitado:
os termos `corpo` (bater cruzado embalado) e `corrida` do erro da partida, pequenos — o real quase não muda com a pressão do mais
perto (acima).

### 20.2 O diagnóstico (`tools/volume-ataque.mjs`, a mesma conta no jogo; main, 24 partidas, sementes 1001–1024)

| faixa (distância ao centro do gol) | ações com a bola por partida (real por 90 min) | % de chutes no fim da ação (real) | chutes por partida | no alvo (real) | conversão (real) | o tempo do condutor |
|---|---|---|---|---|---|---|
| 0–6 m | 0,8 (1,3) | 90 (85) | 0,71 | 59 (52) | 47 (38) | chute 99% |
| 6–11 m | 1,8 (6,5) | 91 (76) | 1,63 | 56 (37) | 23 (16) | chute 83%, conduz 14% |
| 11–16,5 m | 2,9 (14,1) | 96 (41) | 2,79 | 66 (37) | 25 (11) | chute 85%, conduz 13% |
| 16,5–20 m | 1,1 (13,4) | 67 (27) | 0,75 | 44 (30) | 0 (5) | conduz 77%, chute 17% |
| 20–25 m | 3,1 (26,0) | 73 (18) | 2,29 | 46 (27) | 7 (3) | conduz 64%, chute 28% |
| 25–30 m | 3,0 (39,5) | 8 (7) | 0,25 | — | — | conduz 65%, chute 15%, passe 14% |
| 30–35 m | 8,0 (56,3) | 0 (1) | 0 | — | — | conduz 67%, passe 24% |

- **A decisão do chute não é o gargalo.** Com a bola no pé a até 25 m, o condutor da IA chuta MAIS que o real em toda faixa (96%
  de 11 a 16,5 m, real 41%; 73% de 20 a 25 m, real 18%), e das posses que chegam a essa zona 88% terminam em chute (real 36%). Mais
  peso no chute não muda o volume: `utilidade.chute` 3 → 5 deu 8,6 chutes (8,4) e 1,50 gol; o chute de longe (`chuteLonge` 0,25 →
  0,6, `chuteMax` 28 → 30) deu 9,5 chutes e 1,58 gol — o condutor chuta da entrada da área em vez de chegar mais perto (as posses
  que chegam à zona caíram de 6,8 para 3,3 por partida). Volta a lição do D7 (`PESQUISA-CATEGORIA-D.md` §9): o que não muda QUEM
  chuta e DE ONDE não move o volume — aqui, o que não muda QUANTAS VEZES a bola chega ao pé de alguém perto do gol.
- **Por posse o jogo já cria mais que o real.** 45,8 posses por partida: 43% chegam ao último terço (o painel pede 35–45%), 14,8%
  à zona de chute (6,8 por partida), 16,7% terminam em chute (real 12,3%). O tempo é o limite: em 2 × 4 min o jogo faz ~1,1 chute
  por minuto de jogo, contra ~0,28 do real em 90 min (~0,45 por minuto de bola rolando, com ~55 de bola rolando por jogo) — o
  painel pede os números de uma partida de 90 min em 8 minutos. Para crescer, o volume tem de vir de MAIS chegadas por minuto: mais
  posses que chegam à zona e mais posses.
- **Como a posse chega à zona** (por partida): conduzindo 4,25, recebendo um passe 1,04, retomada lá 0,92, o resto ~0,6. No real,
  por posse, conduzindo é igual (0,085 × 0,093), mas recebendo um passe na zona é 8 vezes mais (0,178 × 0,023): o jogo quase não
  completa o passe para quem está perto do gol (25% dos 6,2 passes por partida para a zona chegam; real 40%).
- **O passe do último terço se perde porque a conta não o vê se perder.** Das posses que chegam ao último terço sem chegar à
  zona (24,9% de todas), 55% acabam num passe perdido; os passes de lá chegam em 53,7% (real 72,8%). Numa cópia instrumentada
  (16 partidas), a conta da decisão dava ~100% de chance a esses passes (P ≥ 0,95 em 166 de 231) e chegavam 69%. Metade dos que se
  perdiam batia num adversário no MESMO instante do toque (em ≤ 0,08 s, ele a 0,4–2,5 m de quem passa e a menos de 0,9 m da linha):
  o 1º homem que apertava entrou na linha durante a carga do botão e o pé de apoio (0,3–0,9 s entre a decisão e o toque). A outra
  metade, cortada no caminho por quem estava a 2–9 m da linha. A leitura do adversário onde ele estará em 0,5 s (o `passeAntecipa`
  do D3, só contra a pessoa) quase não muda a conta na IA × IA (64 → 68%).
- **O chute armado quase sempre sai** (82–94% por faixa, ~0,4–0,7 s do aperto ao toque): o bote na carga do chute não é o vazamento.
- **Os rebotes já passam do real** (11–13% dos chutes saem até 5 s depois de outro do mesmo time; real 5,6%).
- **O chute é preciso demais de perto.** Dos que não são bloqueados, vão no alvo ~65–76% de 6 a 25 m (real 45–52%); a IA mira a
  `miraPoste` 2,6 m do poste longe do goleiro (a 1,06 m do meio do gol), e o erro do treino (`base × (1 + d/25)`) espalha pouco. A
  conversão de 11 a 16,5 m é 25% (real 11%).

### 20.3 A triagem (24 partidas, sementes 1001–1024, chutes da bola rolando; base = main 8,4 chutes e 1,92 gol)

24 partidas cada (o erro-padrão é ~0,5 chute e ~0,3 gol: só as mudanças grandes e repetidas contam; a decisão é no painel).

| Variação | chutes | gols | chegam à zona por partida | posses | entrou? |
|---|---|---|---|---|---|
| main | 8,4 | 1,92 | 6,8 | 45,8 | — |
| mais peso no chute (`utilidade.chute` 3 → 5) | 8,6 | 1,50 | 6,9 | 45,2 | não |
| chute de longe (`chuteLonge` 0,6, `chuteMax` 30) | 9,5 | 1,58 | 3,3 | 44,8 | não: troca o chute de perto pelo de longe |
| a defesa só aperta a até 22 m do gol (`IA_DEFESA.perigo` 30) | 8,3 | 2,13 | 6,8 | 44,7 | não: o aperto perto da área não é o gargalo |
| o passador confere a linha no toque, só no último terço (`confereLinha`) | 9,6 | 2,38 | 7,3 | 45,8 | sim |
| ... no campo todo | 9,1 | 2,17 | 7,4 | 37,6 | não: menos posses (§7.1 de novo) |
| + a chance do passe do último terço × 0,75 (`passeTerco`) | 10,5 | 1,58 | 7,7 | 42,6 | sim (0,8, a calibração medida) |
| + a defesa lê o passe mais devagar e faz menos sombra (`livre.le` 0,3, `sombra` −) | 10,8 | 2,04 | 7,1 | 38,2 | não: as posses ficam mais longas, os chutes iguais |
| um jogador no bolso entre as linhas (rascunho) | 9,1 | 1,75 | 6,9 | 44,2 | não: o passe para ele quase nunca valia (risco ≥ 0,8 em 62% das decisões, xT ~0,02) |
| o condutor da categoria D (contra a pessoa) também na IA × IA | 6,5 | 1,04 | 4,2 | 34,4 | não: o condutor mais lento chega menos |
| + CORRER com 6 m livres em qualquer lugar (`correrLivre` 10 → 6, `correrAte` 25 → 52) | 11,3 | 2,46 | 8,9 | 44,2 | sim |
| ... com 4 m | 10,6 | 1,75 | 8,4 | 41,9 | não |
| + o condutor mais rápido (`magConduz` 1) | 11,8 | 2,00 | 9,4 | 46,3 | não: o CORRER faz o efeito (sem ele, 10,5) |
| + o time sobe com a jogada (a subida firme da categoria D na IA × IA) | 11,6 | 2,42 | 9,2 | 44,7 | não (no ruído) |
| corridas nas costas também no último terço (`corridas.campoMin` 15 → 6) | 10,7 | 1,88 | 8,9 | 42,0 | não: as enfiadas para a zona não aumentaram |
| mais cruzamentos (`cruzamentoP` +) | 11,0 | 2,04 | — | — | não |
| chute de média distância (`chuteLonge` 0,35, `chuteMax` 30) | 11,0 | 1,58 | — | — | não: troca de novo |
| a IA mira perto do canto (`miraPoste` 2,6 → 1,2) | 10,5 | 2,25 | 7,5 | 42,1 | não: no alvo 44,6%, mas o goleiro cai a 54,5% |
| a saída de bola direta (`posseMeuCampo` 0,025 → 0,01, `posseRetomada` 0) | 11,8 | 2,04 | 10,1 | 50,1 | sim, mais leve (`posseMeuCampo` 0,015) |
| a Média sai do bloco mais alto na IA × IA (`IA_DEFESA.engaja` 66 → 72) | 11,6 | 2,00 | 9,3 | 48,0 | sim |

Painel de 48 (sementes 1001–1048; base 9,0 chutes, 1,77 gol, 53,3% no alvo, goleiro 67,9 / 61,7 / 84,5%) com o erro da partida
e o goleiro (`base` do erro; `GOLEIRO.realista.c0` e `erroLonge`):

| Combinação | chutes | gols | no alvo | conversão | goleiro: total / 6–16,5 / ≥ 16,5 m |
|---|---|---|---|---|---|
| confere + passeTerco + CORRER, erro 1,4 | 11,5 | 1,94 | 48,1% | 15,4% | 68,6 / 62,3 / 83,5 |
| ... erro 1,7 | 11,0 | 1,79 | 40,8% | 13,7% | 66,5 / 59,8 / 80,7 |
| + saída direta (0,01; retomada 0), erro 1,7 | 12,1 | 2,25 | 42,9% | 17,3% | 60,1 / 56,8 / 73,7 |
| + Média 72 e retomada 0, erro 1,7 | 11,9 | 1,83 | 43,1% | 14,1% | 67,6 / 61,4 / 85,4 |
| + Média 72 e saída 0,015, erro 1,5 | 12,0 | 2,46 | 48,9% | 18,9% | 62,5 / 55,0 / 79,1 |
| ... erro 1,6, `c0` −1,25 | 12,4 | 2,10 | 41,7% | 14,9% | 65,0 / 59,9 / 78,0 |
| ... erro 1,5, `c0` −1,3, `erroLonge` 0,06 | 12,2 | 2,42 | 49,6% | 18,5% | 63,9 / 54,1 / 84,5 |
| a IA mira o meio de longe (rascunho; erro 1,6, `c0` −1,25) | 11,7 | 2,10 | 45,3% | 16,5% | 64,5 / 58,7 / 78,8 — não: o goleiro de longe igual |

- O erro mais espalhado tira gols por dois lados: menos no alvo e o goleiro defendendo menos (os chutes no alvo vão mais perto
  das traves). O `c0` do goleiro realista volta a faixa de 6 a 16,5 m; o `erroLonge` a de fora da área, que os contra-ataques
  (chute de longe com o goleiro ainda se arrumando) derrubam.
- Mais gols e menos no alvo puxam para lados opostos: com ~12 chutes, cada 5 pontos a menos no alvo custam ~0,25 gol.

### 20.4 Antes → depois (painel de 144; a base é a main do #670)

O que entrou: `confereLinha`, `passeTerco` 0,8, o CORRER com 6 m livres, `posseMeuCampo` 0,015, a Média a 72 m na IA × IA, o erro
da partida × 1,6, o goleiro (`c0` −1,15, `erroLonge` 0,065) e a bola solta ao alcance da mão do goleiro (§20.5). Na última coluna, a
alternativa medida com o erro × 1,45 (a proposta (b) de §20.5; só na 1ª leva e antes da correção da bola solta, que mudou os gols
da 1ª leva de 2,06 para 2,05).

| medida | meta | main 1001–1144 | itens 26–27 | main 3001–3144 | itens 26–27 | × 1,45 (1001–1144) |
|---|---|---|---|---|---|---|
| gols por partida | 2,3–3,5 | 1,70 ± 0,21 | 2,05 ± 0,22 | 1,80 ± 0,20 | 2,05 ± 0,23 | 2,28 ± 0,21 |
| chutes por partida | — | 8,6 | 12,2 | 9,0 | 12,0 | 12,2 |
| chutes no alvo | 28–38% | 54,7% | 41,3% | 53,5% | 44,0% | 45,4% |
| conversão | 9–14% | 17,7% | 14,5% | 17,4% | 15,6% | 17,1% |
| chutes bloqueados | — | 20,4% | 20,1% | 23,1% | 21,2% | 20,4% |
| chutes de fora da área | 35–40% | 38,5% | 38,8% | 38,1% | 38,7% | 38,5% |
| chutes de 25 m ou mais | ≤ 15% | 6,2% | 6,9% | 6,8% | 5,9% | 6,6% |
| gols de fora da área | 12–18% | 17,4% | 12,5% | 20,1% | 14,8% | 13,3% |
| goleiro: no alvo | 66–72% | 68,4% (665) | 65,6% (716) | 67,9% (686) | 64,7% (760) | 62,6% (796) |
| goleiro: 6 a 16,5 m | 55–60% | 60,4% (341) | 58,9% (411) | 60,1% (351) | 60,3% (458) | 54,2% (454) |
| goleiro: 16,5 m ou mais | 80–90% | 82,2% (298) | 81,0% (263) | 82,3% (299) | 81,0% (253) | 81,2% (298) |
| passe certo | 75–88% | 86,5% (269) | 84,9% (244) | 86,2% (266) | 84,5% (244) | 84,2% (245) |
| interceptações por time | 8,5–14 | 10,84 | 10,70 | 10,64 | 10,93 | 11,21 |
| posses · ao último terço | 35–45% | 44 · 43,7% | 48 · 42,3% | 44 · 42,8% | 49 · 41,6% | 49 · 42,2% |
| impedimentos por partida | ≥ 1 | 0,89 | 1,07 | 1,12 | 1,27 | 1,15 |
| faltas / amarelos | — | 1,8 / 0,42 | 2,4 / 0,68 | 1,8 / 0,45 | 2,1 / 0,63 | 2,1 / 0,57 |
| gols de cabeça | 8–18% | 12,4% | 11,7% | 16,1% | 11,4% | 11,3% |
| roubadas por partida | — | 3,76 | 4,40 | 3,92 | 4,44 | 4,52 |
| gols de bola parada (por partida) | 20–30% | 20,0% (0,34) | 21,0% (0,43) | 22,0% (0,40) | 16,3% (0,33) | — |
| goleiro no alvo com a mistura de distâncias da main | — | 68,4% | 67,9% | 67,9% | 67,3% | — |

Por faixa de distância (1ª leva; chutes sem os pênaltis; real = StatsBomb, §20.1, no alvo de todos os chutes):

| faixa | chutes por partida | no alvo (real) | conversão (real) |
|---|---|---|---|
| 0–6 m | 0,30 → 0,45 | 60 → 65% (52%) | 51 → 42% (38%) |
| 6–11 m | 1,47 → 1,89 | 47 → 42% (37%) | 22 → 19% (16%) |
| 11–16,5 m | 2,81 → 3,92 | 60 → 52% (37%) | 22 → 21% (11%) |
| 16,5–20 m | 0,76 → 0,97 | 51 → 39% (30%) | 15 → 14% (5%) |
| 20–25 m | 2,63 → 4,06 | 54 → 31% (27%) | 7 → 4% (3%) |
| 25 m ou mais | 0,53 → 0,84 | 49 → 24% | 11 → 4% |

Contra a pessoa (`teste-dificuldade`, 32 partidas por nível contra os 4 roteiros, sementes 1–8; e `teste-ia-corre --sementes 8`).
O CORRER com 6 m e a Média a 72 m NÃO valem contra a pessoa (o `IA_PESSOA.utilidade` e o `IA_PESSOA.engaja` por cima); valem o
`confereLinha`, o `passeTerco`, o `posseMeuCampo`, o erro do chute (também o da pessoa) e o goleiro:

| medida (contra os roteiros) | main | itens 26–27 |
|---|---|---|
| `teste-dificuldade`: gols da IA × da pessoa por partida, Fácil | 0,66 × 0,63 | 0,59 × 0,56 |
| ... Normal | 1,16 × 0,28 | 0,78 × 0,25 |
| ... Difícil | 1,19 × 0,16 | 0,94 × 0,44 |
| ... Lenda | 1,16 × 0,44 | 1,38 × 0,38 |
| ... os 4 níveis juntos (128 partidas) | 133 × 48 gols | 118 × 52 gols |
| ... xG da IA por partida (Fácil · Normal · Difícil · Lenda) | 0,54 · 0,97 · 0,84 · 0,74 | 0,60 · 0,84 · 0,94 · 0,84 |
| ... chutes da pessoa por partida (os mesmos níveis) | 5,06 · 2,31 · 2,88 · 3,06 | 5,75 · 3,31 · 3,50 · 3,47 |
| `teste-ia-corre`: chutes da IA por partida | 6,29 ± 0,48 | 6,21 ± 0,56 |
| ... chutes da IA de dentro da área (meta ≥ 70%) | 80,1% | 72,5% |
| ... conversão da IA | 19,9% | 16,1% |
| ... gols da IA contra o roteiro (V4, meta ≥ 0,92) | 1,25 ± 0,21 | 1,00 ± 0,16 |
| ... aproximação do 1º homem da IA a 4–12 m (km/h; meta ≥ 5) | 6,10 | 8,62 |
| ... a IA nos 5 s depois de perder a bola (m/min; meta ≤ 238) | 231,5 | 236,8 |
| ... vai e volta da IA (por jogador-minuto; meta ≤ 4,74) | 3,95 | 3,95 |

Contra a pessoa a IA cria o mesmo (o xG dos 4 níveis +4%) e erra mais o chute: os gols dela caem ~11% (133 → 118 em 128
partidas; não prova, z ≈ 0,9), os da pessoa ficam (48 → 52). A ordem dos níveis continua (o D9 não acha lado errado; a branch
fica até mais limpa: 0,59 < 0,78 < 0,94 < 1,38). A IA × IA muda mais porque o CORRER e a Média a 72 m só valem nela.

### 20.5 Limites e o que fica

- **Os gols não chegam a 2,3.** O que entrou leva os chutes de 8,6–9,0 a 12,0–12,2 por partida (+38%), o no alvo de ~54% a 41–44% e
  os gols de 1,70–1,80 a 2,05 (main do #670, duas levas). Mais gols e menos no alvo puxam para lados opostos, e o goleiro
  junto: com o erro × 1,45 (no alvo 45,4%) os gols iam a 2,28 ± 0,21, mas o goleiro caía a 62,6% dos chutes no alvo (meta 66–72%)
  e a 54,2% de 6 a 16,5 m (55–60%) — recuo numa faixa. O `c0` do goleiro realista quase não move isso (−1,3 → −1,15: +0,6 ponto): os
  gols a mais são de chutes fora do alcance dele, contra o goleiro ainda se mexendo (os ataques ficaram mais rápidos; StatsBomb:
  "set" defende 75,7%, "moving" 39,3%, §13).
- **O goleiro no total (65,6 e 64,7%, a meta 66–72%) cai pela MISTURA, não pela defesa.** Com × 1,6 as faixas ficam nas metas
  ou na linha delas (6–16,5 m 58,9 e 60,3%, a main 60,4 e 60,1%; 16,5 m ou mais 81,0 e 81,0%), mas os chutes no alvo de 6 a 16,5 m —
  os que o goleiro defende menos — vão de 51% a 57–60% do total (o volume pedido: mais chegadas à zona). Com a mistura de
  distâncias da main, o goleiro desta versão defenderia 67,9 e 67,3%; o da main, com a mistura nova, 65,8 e 65,2%. As duas levas
  juntas: 65,2% de 1.476, a 0,8 ponto da faixa (não prova que está abaixo: p ≈ 0,26). Subir o goleiro de longe (`erroLonge`)
  leva os gols de fora da área abaixo de 12% (12,5 e 14,8% hoje); a faixa de 6 a 16,5 m está no teto (60%). Uma meta de fração total muda com a mistura: a escolha da
  régua vai ao dono (a proposta abaixo).
- **Os gols de bola parada** (meta 20–30% dos gols) ficam iguais por partida (0,34–0,44 nas duas versões), mas a fração cai com os
  gols de bola rolando a mais: 20,0 → 21,0% na 1ª leva e 22,0 → 16,3% na 2ª (0,34 → 0,43 e 0,40 → 0,33 por partida: o sorteio).
- **A conta do dono** (2,3–3,5 gols com 9–14% de conversão e ~1/3 no alvo) pede ~20 chutes por partida: ~2,5 por minuto de
  2 × 4 min, ~9× o real por minuto. Por posse o jogo já cria mais que o real (o que chega à zona chuta em ~88%; real 36%): o que
  falta é tempo.
- **Proposta ao dono** (decisão de produto; `FILA.md` "Depende do dono" 47): (a) ficar com ~2,1 gols e o goleiro nas faixas (o
  que entra); (b) o erro × 1,45 — +0,2 gol (2,28) com o goleiro a ~63% no total e 54% de 6 a 16,5 m (`ACOES.chute.partida.base`,
  uma linha); (c) o goleiro mais "set" no chute (a meta C1 do `teste-goleiro-realista`, PENDENTE: real 88,9%, hoje ~75%) devolveria
  as defesas sem tirar gol de bola rolando, e aí o (b) cabe — uma frente da categoria C; (d) as metas de volume do painel por minuto
  de jogo; (e) a meta do goleiro no total pelas faixas (ou com a mistura de distâncias fixa), como a do passo cruzado; (f)
  contra a pessoa, se ele quiser a IA com os gols de antes (§20.4: ~11% a menos, sem prova), o chute da IA contra a pessoa com
  uma base menor (uma linha).
- **O chute da pessoa também erra mais na partida** (o mesmo `erroChutePartida`): o chute de jogo erra mais que o de treino
  para todo mundo. Se o dono preferir o chute dele como antes, é uma linha (a base só para a IA, pelo `ehHumano`) — escolha
  minha pela coerência (o mesmo chute para os dois lados; o canto da barra cheia, C2, não muda: o treino e a referência gravada
  do `teste-chutes` ficam iguais).
- **De perto o chute ainda é preciso demais**: de 11 a 16,5 m 52–57% no alvo (real 37%) e 21% de conversão (real 11%); de 20
  a 25 m já está perto do real (31% no alvo, real 27%; 4–5% de conversão, real 3%). O erro do chute cresce com a distância
  (`base × (1 + d/25)`) e o real erra metade de qualquer distância (§20.1); espalhar só de perto tira os gols que faltam.
- **A bola solta que o goleiro empurrava para o próprio gol** (achado no `teste-goleiro-realista` B4 com os estados novos: 1 de
  372 espalmadas, semente 1006): a espalmada para fora da trave bateu na trave e voltou rolando pela linha; um atacante a 4–5 m
  MARCOU o domínio para dali a ~0,5 s, e a bola livre do `sim.js` parava nele a cada passo — o goleiro, a 0,3–1,0 m da bola e
  dentro das regras da mão, nunca chegava à vez de pegar, e o corpo dele (indo na bola solta) a empurrou para dentro. Corrigido
  na partida: o domínio só marcado para depois não segura a vez do goleiro com a bola ao alcance da mão agora. Defeito antigo
  (a main tem o mesmo caminho); apareceu com o goleiro e os estados novos do canhão.
- **O passo cruzado do goleiro**: com mais chutes e contra-ataques o goleiro corre de lado mais vezes, e a fração total de
  ticks com o pé cruzado foi de 7,8% a 10,4% (o `teste-goleiro-realista` C3 pedia ≤ 10%) — por faixa de velocidade ela é a
  mesma na main e na versão nova (de 1 a 2 m/s 4,6 × 4,5%; de 3 a 4 m/s 40,7 × 41,0%). A meta passou a valer no passo de lado
  de 1 a 2 m/s; o total ficou informativo.
- Ficam no repositório `tools/volume-ataque.mjs` (o diagnóstico) e `tools/pesquisa/chutes_sb.py` (a mesma conta na
  StatsBomb). O `teste-volume` (padrão, CI) prova as metas com 64 partidas (sementes 5001–5064).

## 21. As faltas que o jogo ainda não tinha e o carrinho da IA (itens 28 e 75, categoria E; 02/12)

**O que estava** (a E1, a main do #673, painéis de 144, sementes 1001–1144 e 3001–3144): 2,4 e 2,1 faltas por partida,
0,308 e 0,273 por minuto de bola rolando (a meta da FILA, 0,30–0,40: no piso e abaixo dele), amarelos em 28,2% e 29,5% das
faltas (a faixa é 10–30%: no teto); as faltas só pelo bote da IA (1,03 e 1,10), a carga por trás (0,69 e 0,49), o segurar (0,51
e 0,40) e a falta tática (0,17 e 0,15). A partida tem ~7,8 min de bola rolando. Nenhuma no duelo pelo alto (o `faltaNaCarga`
exige a posse: `faltas.js`), nenhuma no escanteio fora do bote, e a IA nunca dava carrinho (só a pessoa: item 34).

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| IFAB, Leis do Jogo 2026/27, Regra 12.1 (o texto da The FA; §3 e §3b) | Tiro livre direto quando o jogador "jumps at", "pushes", "holds" ou "impedes with contact" um adversário de modo imprudente, temerário ou com força excessiva; segurar é falta sempre que impede | as duas origens novas: no alto, quem PULA/ENTRA no outro (a força de quem entra, `forcaContato`, como o bote e a carga); no escanteio, o atacante que empurra o marcador para se soltar e o marcador que segura quem escapa (`escapando`, a régua do segurar do §3b) |
| StatsBomb Open Data (275 jogos: PL 2015/16, Copa 2022, Euro 2024; medido aqui com `tools/pesquisa/faltas_sb.py`) | 24,7 faltas por jogo (sem mão, mergulho e as técnicas). **No alto** (a falta com a última bola um passe ALTO chegando ≤ 4 s antes, sem toque no chão no meio, a ≤ 8 m de onde ele desce): 1,06 por jogo = 4,3% das faltas = 2,7% dos 39,3 duelos pelo alto por jogo, cartão em 5,8%; a variante larga (com o corte, o soco do goleiro e o duelo logo antes): 1,59 por jogo, 6,4% das faltas, 4,0% dos duelos; das 291 faltas no alto, 4 na própria área de quem fez (todas pênalti: 1,4%) e 71 na área de lá (a falta de ataque: 24%); 0,23 pênalti por jogo no total. **No escanteio** (a falta até 6 s depois dele, na área de quem defende): 2,6% dos 10 escanteios por jogo — 63% na disputa da bola (a ≤ 4 m de onde ela desce, a ≤ 0,7 s da chegada) e 37% longe dela; quase todas de quem ATACA (2,53% dos escanteios); a de quem defende (o pênalti), 0,11%; nenhum cartão em 73 | `FALTAS.alto.chance` calibrada para a falta em ~3–4% dos duelos pelo alto e `FALTAS.alto.naArea` (quem defende na própria área quase nunca leva a falta no alto: × 0,1); `FALTAS.escanteio.empurra` (o atacante) e `segura` (o marcador) para ~1% e ~0,1% dos escanteios longe da disputa; o cartão pela régua de sempre (`montarFalta`: só o temerário e a força excessiva) |
| Wyscout 2017/18, conjunto público (Pappalardo et al. 2019; §18) | 5,5 carrinhos por time por jogo; falta em 15,8% (19,8% contra o condutor); ganhou a bola em 26,7%; 46% no próprio terço e 38% no meio | a meta do carrinho da IA na FRAÇÃO de uma partida: por minuto de bola rolando (a mesma régua das faltas: 5,5 por time em ~57 min); a falta em 10–25% |
| Total Football Analysis (Premier League 2025/26) | 2–4 carrinhos por time por jogo | o piso da meta (2 por time em 57 min de bola rolando) |
| Fuller, Smith, Junge e Dvorak 2004 (§18) | falta no carrinho: por trás 42,5%, de lado 30,5%, de frente 20,2% | a IA desliza bem menos por trás (`trasFator` 0,3): a falta e o cartão moram ali |
| Coaching (US Soccer / coachingamericansoccer.com "Soccer Slide Tackle"; soccer.com "Slide Tackles in Soccer"; soccerscience.net; Soccer Coach Weekly) | "A slide tackle should be considered a last resort"; "most often used when an attacker has broken free of a defender"; "usually used when the attacker and defender are running in the same direction"; "typical cases include blocking a shot or cross"; "avoid sliding in crowded areas or the penalty box unless absolutely necessary" | os três lances da decisão (o último homem na arrancada, correndo junto; a bola entre dois; o bloqueio do chute) e a área com menos carrinho (`naArea` 0,4), menos no bloqueio |
| Opta (a definição do "Last Man Tackle", pela Squawka) | "a crucial tackle as the final player between the attacker and the goalkeeper ... with no covering defender behind them" | a regra do último homem no lance da arrancada: nenhum companheiro de linha no corredor do condutor até o gol |
| The Athletic (2024/25: ~57 min de bola rolando por jogo; §3b) | a régua das faltas por minuto | a "fração de uma partida" do carrinho: o jogo tem ~7,8 min de bola rolando em 2 × 4 min |

**O desenho da decisão** (`defesa.js carrinhoIA`/`lanceCarrinhoIA`, `faltas.js faltaNoAlto`/`faltaNoEscanteio`; contratos
"Carrinho (item 34)", parte "O carrinho da IA", e "Faltas com sentido", parte "No alto e no escanteio"):

- **O carrinho da IA usa o carrinho da pessoa inteiro** (o plano, a perna desenhada na bola e no homem, a Regra 12, o cartão);
  só a decisão é nova. Ela olha três lances, os da pesquisa: o último homem ao lado do condutor que escapa para o gol (correndo
  junto, a bola à frente do pé), a bola rolando entre ele e um adversário que chega antes ou junto, e o chute carregado de
  perto com ele entre a bola e o gol. Antes de deslizar ele monta o PLANO de teste (puro) e só vai se a ponta da perna chega à
  bola prevista (a ≤ 0,45 m, em ≤ 0,75 s) — o mapa do plano mostrou o porquê: na arrancada a 6,5 m/s com a bola 0,9 m à
  frente, o carrinho só alcança com o defensor de 0,5 a 1,5 m À FRENTE do condutor e a 1–2 m de lado (de trás ele nunca chega
  à bola: só ao homem). Por isso o "ao lado" vai até 1,6 m à frente, fora do caminho dele (no caminho é conter).
- **A falta no alto e no escanteio só com os corpos DESENHADOS encostando** (a folga entre o tronco, os ombros e os braços das
  duas poses ≤ 4 cm): no jogo, 46% dos duelos têm os corpos encostando e 14% com força acima do incidental (24 partidas).
- **O escanteio no jogo tem contato o tempo todo**: o marcador colado no atacante dá ~220 pares-tick encostando por escanteio,
  ~85 deles com força acima do incidental (a soma do `fatorForca` por escanteio, ~154; 61 escanteios em 24 partidas). A chance por passo sai dessa soma (o risco acumulado de ~1% por escanteio),
  não de "um contato = uma chance".

**A 1ª calibração** (24 partidas IA × IA, sementes 1001–1024, com as constantes da 1ª versão; a sonda própria, que mede o
contato do escanteio pela mesma conta do `sim.js`): 1,06 carrinho por time
por partida (7,7 por time em 57 min de bola rolando: acima dos 5,5), 70% deles na bola livre, a falta em 23,5%; a falta em 8,3%
dos duelos pelo alto (a meta 2,7–4%); no escanteio 16% com o empurrão (a meta ~1%: o contato é constante). Daí: a bola livre
0,04 → 0,012 e o bloqueio 0,10 → 0,08 por passo; `alto.chance` 0,2 → 0,08; `escanteio.empurra` 0,002 → 0,00007 (pela soma
do `fatorForca` por escanteio) e `segura` 0,0005 → 0,012 (no jogo o atacante quase nunca escapa do marcador colado: ~0,08
par-tick por escanteio).

**A 2ª calibração** (o painel de 144 da 1ª versão, sementes 1001–1144, contra a E1; a sonda de 72 partidas por lance): o
carrinho na faixa (4,57 por time em 57 min de bola rolando, 0,63 por partida), mas com a falta em 30,6% (a meta 10–25%), os
pênaltis de 13 para 34 (0,09 → 0,24 por partida) e os vermelhos de 0,04 para 0,10 por partida; a falta no alto em 4,5% dos
duelos (2,7–4,0%); o empurrão em 1,46% dos escanteios. A sonda separou a falta por lance: a bola livre em 9,5% dos carrinhos
(4 de 42), a arrancada em 38% (10 de 26) e o BLOQUEIO em 50% (9 de 18) — a perna que vai à bola do chute pega o pé de quem
chuta; 11 dos 16 pênaltis vinham do carrinho (6 do bloqueio) e 4 dos 8 vermelhos eram o DOGSO do carrinho (arrancada e
bloqueio). Daí a chance de cada lance pela falta que ele dá: a arrancada 0,06 → 0,035, o bloqueio 0,08 → 0,04 e a bola livre
0,012 → 0,017 (o total quase igual, a mistura com menos falta); `naArea` 0,4 → 0,25 e valendo também no bloqueio (com quem chuta
na minha área: o pênalti); `alto.chance` 0,08 → 0,06.

**A 3ª calibração** (os painéis da 2ª versão, sementes 1001–1144 e 3001–3144): o carrinho na faixa (3,58 e 4,53 por time em 57
min de bola rolando) com a falta em 21,3% e 18,4%, as faltas em 0,377 e 0,352 por minuto, os amarelos em 25,8% e 25,4% das
faltas (a E1: 28,2% e 29,5%); mas os pênaltis ainda em 21 e 20 (a E1: 13 e 4) — a sonda da 1ª versão tinha 3 dos 16 no duelo
pelo alto, e na StatsBomb das 291 faltas no alto só 4 são de quem defende na própria área (1,4%, todas pênalti) contra 71 de quem
ataca na área de lá (24%): o árbitro marca a falta de ataque, quase nunca o pênalti no alto. Daí `FALTAS.alto.naArea` 0,1 (quem
defende na própria área). Na sonda de 72 partidas: os pênaltis 16 → 6 (4 do carrinho, 2 da carga, nenhum no alto), os vermelhos
8 → 3 (nenhum do carrinho), o carrinho em 0,44 por time por partida com a falta em 17,5%, a falta em 3,0% dos duelos pelo alto.
Nos painéis da 3ª versão (1001 / 3001): os pênaltis 17 e 14 (a E1: 13 e 4; juntos 0,06 → 0,11 por partida, o real na fração do
jogo ~0,03), a maioria do carrinho na área (4 dos 6 da sonda; o bloqueio do chute na área pega o pé de quem chuta em metade das vezes: o
carrinho daqui vai à bola, o bloqueio de verdade vai à LINHA do chute). Daí `naArea` 0,25 → 0,1 no carrinho, o mesmo cuidado do
alto.

**Antes → depois** (a versão final; os painéis de 144 da main do #673 × este PR nas mesmas sementes; `tools/painel-equilibrio.mjs
--base`). Medido de novo sobre a main nova (9dff2513): a partida IA × IA dela é a mesma da E1 com que a calibração foi feita (o
`hash-partida --base` da main contra aquela cópia: 588 hashes iguais, a demo e o humano, 3 sementes × 4 min por tempo) e as partidas
do PR refeitas sobre ela saem iguais byte a byte às de antes (as 110 refeitas antes de o container reiniciar, 55 de cada leva,
pelo `--cache` do painel); os números abaixo valem para a main:

| medida | meta | 1001–1144: main → PR | 3001–3144: main → PR |
|---|---|---|---|
| carrinhos da IA por time em 57 min de bola rolando (por partida) | 2–5,5 | 0 → 3,25 (0,44) | 0 → 4,28 (0,59) |
| falta nos carrinhos da IA · ganhou a bola | 10–25% (Wyscout 15,8%) · Wyscout 26,7% | — → 22,7% · 53,9% | — → 17,8% · 53,8% |
| faltas por minuto de bola rolando | 0,30–0,40 | 0,308 → 0,362 | 0,273 → 0,344 |
| faltas / amarelos / vermelhos por partida | — | 2,4 / 0,68 / 0,04 → 2,8 / 0,73 / 0,06 | 2,1 / 0,63 / 0,07 → 2,7 / 0,70 / 0,10 |
| amarelos por falta | 10–30% | 28,2% → 25,9% | 29,5% → 26,0% |
| falta nos duelos pelo alto | 2,7–4,0% (SB) | 0 → 2,8% | 0 → 2,5% |
| no escanteio: empurra / segura | ~1 / ~0,1% (SB) | 0 / 0 → 1,29 / 0% | 0 / 0 → 1,52 / 0,38% |
| pênaltis (gol / defesa / fora) | ~76 / 18 / 6% | 13 → 14 | 4 → 11 |
| gols por partida | 2,3–3,5 | 2,05 → 2,05 | 2,05 → 2,00 |
| goleiro: defesas nos chutes no alvo | 66–72% | 65,6 → 67,5% | 64,7 → 65,0% |
| goleiro: 6 a 16,5 m | 55–60% | 58,9 → 62,7% | 60,3 → 60,5% |
| gols de fora da área | 12–18% | 12,5 → 10,8% | 14,8 → 12,2% |
| impedimentos por partida | ≥ 1 | 1,07 → 1,03 | 1,27 → 0,97 |
| roubadas pelo bote da IA por partida | — | 4,38 → 4,01 | 4,41 → 4,16 |

Juntando as duas levas (288 partidas): os gols 590 → 583 (2,05 → 2,02 por partida; z −0,2) e os chutes 12,1 → 11,8 (z −1,0: a
falta e o carrinho tiram um pouco de ataque, sem tirar gol); as faltas 655 → 794 (+21%), os amarelos 189 → 206 (+9%), os
vermelhos 16 → 24 (0,056 → 0,083 por partida; z +1,3), os pênaltis 17 → 25 (z +1,2); os gols de fora 72 → 60 (12,2% → 10,3%; z −1,0, parte é a diluição
pelos pênaltis a mais); os impedimentos 337 → 288 (1,17 → 1,00 por partida; z −2,0: a falta a mais fecha o ataque antes do
passe nas costas — na densidade do real, ~4 por jogo em 57 min, a fração do jogo teria ~0,55); o goleiro de 6 a 16,5 m 59,6% →
61,6% (z +0,9). O goleiro total, que estava fora da meta na 1001, entrou nela (65,6 → 67,5%).

**O que ficou** (medido; as escolhas no "Depende do dono" 48):
- O bloqueio do chute daqui vai à BOLA (o plano do carrinho mira a bola); o de verdade vai à LINHA do chute, na frente de quem
  chuta. Por isso ele quase não acontece na área (× 0,1) e dá falta em metade das vezes fora dela; um carrinho que mira a linha do
  chute é outra peça (o plano com a mira num ponto da trajetória, não na bola).
- Os impedimentos caem um pouco (1,17 → 1,00 por partida juntas as levas; z −2,0) e os gols de fora também (12,2 → 10,3%; z
  −1,0): a falta a mais fecha o ataque antes do passe nas costas e o pênalti a mais dilui a conta. O real na fração do jogo teria
  ~0,55 impedimento por partida.
- O teste-dificuldade D5 (o xG da IA no Lenda ≥ 1,15× o do Normal, provado pelo bootstrap) depende da amostra: nas 16 sementes do
  CI a E1 dá 1,19 [0,98–1,45] e este PR 0,94 [0,79–1,12]; nas 32 sementes 101–132 a E1 dá 1,01 [0,90–1,15] (reprova) e o PR 1,17
  [1,03–1,34]; nas 1–32 o PR dá 0,95 [0,85–1,07]. Juntas, as duas versões ficam em ~1,06: o ponto 1,15 (medido 1,18–1,21 antes
  da categoria D e da E1) não vale mais na E1 — é da dificuldade, não do carrinho (com o carrinho da IA desligado pelo `--set`, o
  PR dá 0,98 e 1,01 nas sementes do CI).
  Sobre a main do #673 o resultado é o mesmo (o teste e a partida não mudaram): o D5 reprova no CI deste PR (0,94 [0,79–1,12]); a
  meta é decisão do dono ("Depende do dono" 44 T4 e 48 k).
- O `teste-replay-paradas` (P3, o ar em replay ≤ 16% do tempo de jogo com 3,5 gols por partida; a decisão do dono de 28/10: os
  replays nas paradas pela FIDELIDADE À TV, SoccerNet-v2 por situação): com as faltas a mais a TV repetiria mais bolas mortas (a
  soma das taxas da TV nelas, sementes 1–48: 219,5 → 254,3, +16%) e o jogo repete mais (127 → 143 replays de parada) com a
  fidelidade igual (57,9 → 56,2%: as bolas mortas a mais são repetidas MENOS que as de antes); o ar bruto no teto vai de 16,29% (z
  0,87) a 16,80% (z 2,79). O teto passa a descontar a FOLGA DA TV: os replays que a versão publicada (FID_MAIN 61,53%) faria nas
  bolas mortas que a TV repetiria a mais que nela por minuto de jogo (TV_MAIN), cada um com a duração média dos replays de parada
  daqui: a TV repetiria 0,611 bolas mortas por minuto contra 0,528 na main (TV_MAIN: 219,48 em 415,74 min), × 61,53% × 6,3 s =
  0,54 ponto; o teto fica em 16,26% (z 0,91) e passa. O que a folga não cobre continua reprovando: o replay do gol e o do
  impedimento mais longos, mais replays por bola morta que a publicada (a fidelidade sobe e a folga não) e bolas mortas que a TV
  não repetiria. A fidelidade (56,2%, z −1,41 contra os 61,53%) passa como antes.

## 22. A queda de quem sofre o carrinho e a bola morta no corpo deitado (itens 76 e 79 da FILA, categoria F; 11/12)
O dono mandou fazer "o resto" da fila do carrinho; os dois itens não dependiam do aval dele. Contrato: `CONTRATOS.md` "Carrinho
(item 34)", partes "A queda" e "A bola morta"; constantes em `config.js DEFESA_HUMANO.carrinho.queda`.

**O que estava** (a main `22208692`). Ninguém caía: quem sofria o contato da perna seguia em pé com a velocidade × 0,5 (com falta)
ou × 0,7 (sem) e, com a bola, sem domínio por `FALTAS.queda` 0,7 s; as pernas dele cruzavam as do deslizante no desenho. Entre o
apito e a montagem a bola morta rolava por dentro de quem estava deitado (o `colisaoBolaCorpo` não deixa a bola parada bater em
ninguém).

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Hsiao & Robinovitch 1998, "Common protective movements govern unexpected falls from standing height" (*J Biomech* 31(1):1–9) | ~700 ms da perda do equilíbrio ao impacto numa queda de pé; o punho toca o chão quase junto da pelve (38 ms em média) | `tChaoCostas` 0,7 s (a queda quase parada, de costas) e `tChao` 0,6 s de bruços (o tropeço correndo já começa com o corpo à frente); os braços vão ao apoio antes da pelve (`wb` em 0,9·tC) |
| Smeesters, Hayes & McMahon 2001, "Disturbance type and gait speed affect fall direction and impact location" (*J Biomech* 34(3):309–317) | o tropeço (o pé preso) derruba para a FRENTE, com o impacto de frente, em qualquer velocidade da marcha; o escorregão, para trás | a direção d = V0 − `empurra`·f·n: o embalo manda e o empurrão da perna desvia para o lado de quem desliza (o corpo passa por cima da perna); de costas só quando d fica atrás do rumo (o parado empurrado por trás); a meta A3 do `teste-queda` |
| Sanchez, Dawes, Stephenson, Orr & Lockie, "Resisting Arrest: Analysis of Different Prone Body Positions on Time to Stand and Engage" (Bond University / NABEPO) | universitários vão de bruços à posição atlética em ~2 s ou menos (a mais lenta ~2,04 s) | `levantar` 1,0 s (um atleta no jogo, depois do chão parado `chao` 0,6 s): do contato a de pé 2,3–2,9 s, perto do carrinho errado (2,2 s) |
| Tay et al. 2017 (*J Sports Sci* 35(15):1500–1507; o §18) | μ ≈ 0,57 da pele no gramado sintético | `desac` 6 m/s² do corpo deitado deslizando |
| EA, "Player Impact Engine" (FIFA 12, 2011) e a cobertura dele (PC Gamer, Deadspin) | o contato em tempo real em cada ponto do corpo; a crítica: "até o toque mais leve derruba o jogador, qualquer que seja o embalo" | só derruba com falta ou com a força dos corpos ≥ `fMin` 1,0 m/s (a `FALTAS.forca.min`: abaixo é incidental); o embalo decide a direção |
| Pijnappels et al. 2004 (*J Biomech*; o tropeço no balanço em 12 adultos jovens) | a perna de apoio segura o momento angular para a frente; o pé preso no meio do balanço | os pés saem do chão num arco no começo da queda (`sobePe`): o pé que bateu na perna não fica plantado |

**O modelo** (estimativa e desenho, marcados no `config.js`): de bruços nos antebraços (a "esfinge": o cotovelo embaixo do ombro,
o antebraço deitado à frente) ou sentado nos cotovelos (o antebraço deitado para trás e para fora, como o braço de apoio do
deslize); com o antebraço deitado, os dedos do corpo novo (que seguem o antebraço além do punho) não entram no chão. A pelve de
bruços a 0,195 m e o joelho a ≥ 0,1 m: com 0,15 m a barriga e as coxas da pele do corpo novo entravam 4,2 e 3,1 cm no chão (a
pele é mais grossa na frente que as cápsulas do manequim, que ficam ~6 cm acima). A ponta do pé de bruços para baixo (os dedos no
chão, o calcanhar para cima), nunca no prolongamento da canela (o esqueleto do corpo novo degenera: a lição do §18).

**Medido** (`teste-queda`; antes = a main 22208692 com o mesmo teste, `--js <a base>`):

| medida | antes | depois |
|---|---|---|
| quem sofre o carrinho da pessoa com falta ou força ≥ 1 m/s cai (canhão de 8 estados × 36) | 0 de 61 | 61 de 61 (0 abaixo da força sem falta) |
| do contato a de pé | — (segue correndo a × 0,5) | 2,30–2,87 s (média 2,46); a pelve no chão em 0,60–0,70 s |
| o tropeço com o embalo ≥ 3 m/s: de bruços e para a frente | — | 66 de 66 |
| a bola morta dentro de um corpo deitado > 1 cm, nas faltas do carrinho (do apito à montagem) | 6 de 46 (13,0%; pior 16,8 cm) | 0 de 46 (pior −0,5 cm) |
| a próxima posse (até 4 s) do time do carrinho, no alcançável (`teste-carrinho` C3, informativa; Wyscout 22,8%) | 15,0% | 17,0% |
| as pernas de quem sofreu × as de quem deslizou nos 0,6 s depois do contato (informativa): a maior entrada; ticks com > 2 cm por contato | 0,122 m; 9,1 | 0,147 m; 8,7 |
| o corpo novo na queda (LOD0): o vértice mais baixo da pele; os saltos O2 | — | ≥ 0,000 m em 3.537 quadros; 0 em 10.801 |

A revisão do item 34 via 24 de 99 faltas com a bola por dentro das pernas (outra amostra e outra régua); aqui, 6 de 46 com mais de
1 cm.

**Lições.** (1) O alvo do tornozelo deitado pela pelve de AGORA tem uma raiz perto de zero quando ela ainda está alta: o pé saltava
~0,1 m num tick no começo da queda (6,5 m/s); pela pelve deitada, fixa, o alvo fica fora do alcance e a perna o persegue sem salto.
(2) O antebraço pela soma das direções gira o plano do cotovelo ~150° com ele quase esticado: a torção do braço do corpo novo saltava
50° num quadro (O2 0,08%); a dobra e o plano separados (o plano gira com o cotovelo dobrado, depois ele estica) zeram. (3) O polo do
joelho exatamente embaixo do eixo deixa o `joelhoFora` sem o "para cima" do círculo (o joelho ficava a 1,4 cm do chão): de bruços,
para baixo e um pouco para fora. (4) As mãos e a cabeça da pose normal no contato (o balanço, a torção, a inclinação pela aceleração)
não são as da conta da queda com o peso 0: saltavam até 0,23 / 0,33 m no 1º quadro; o corpo de cima sai da pose normal guardada
no plano (`sup0`) em 0,2 s. (5) A bola morta entre as duas coxas de quem desliza: cada empurrão a punha na outra coxa (5 cm dentro
por 40 ticks) — tirar da mais funda em voltas. (6) Um teste de "no fim" que mede depois do passo em que o plano saiu já mede um passo
da locomoção: medir no tick `fim`, e a queda interrompida por um teleporte (a montagem) fica fora.

**Limites/pendente.** Só o carrinho da PESSOA derruba (o bote da IA, a DIVIDIDA e o carrinho da IA continuam com a velocidade
reduzida: derrubar neles muda a partida IA × IA — a 2ª parte, com o painel). As pernas de quem sofreu ainda cruzam as de quem
deslizou nos primeiros ~0,15 s (o contato é a própria entrada da perna no pé; o arco dos pés sobe, mas não desvia da perna). Sem
"cai cavando" (a simulação de falta) e sem a queda pelo contato do corpo (a carga). Na pública (o manequim), a barriga de bruços fica
~6 cm acima do chão (a pele do corpo novo manda na altura).

## 23. A esquiva: quem vê o carrinho chegando pula a perna (item 80 da FILA, categoria F; 13/12)
O dono aprovou a categoria F inteira em 13/12 ("vai" / "faz o f"). O item 80 não tinha recomendada; as duas saídas eram (a) o
condutor pular a perna esticada que chega, e a falta só se ele não pula a tempo, e (b) o contato com o homem até 3 ticks (50 ms)
antes da bola julgado "bola primeiro". Contrato: `CONTRATOS.md` "Carrinho (item 34)", parte "A esquiva"; constantes em `config.js
DEFESA_HUMANO.carrinho.esquiva`.

**O que estava** (a main `0d25f5e4`). No canhão C do `teste-carrinho` (48 estados × 36), a falta no subconjunto ALCANÇÁVEL era
33,7% (104 de 309), contra 19,8% da Wyscout contra o condutor; 94 das 104 eram ANTES da bola — a Regra 12 que o C6 cobra (a
chance `antes` 0,9 saturada pelo `fatorForca`). O condutor do jogo nunca pulava a perna: ele seguia correndo para dentro dela.

**A escolha: (a), o pulo.** A (b) mexe em quase nada: no canhão de 48 estados, os contatos antes da bola com a bola do fantasma
chegando à perna em até 3 ticks são 6 de 537, com 3 faltas — o C4 do alcançável iria de 33,7% a 32,7% —, e ela torce a Regra 12
(o contato antes da bola passaria a valer como "bola primeiro"). A (a) não mexe na regra: muda o CONTATO, que não acontece quando o
condutor pula a tempo. Fica registrada como alternativa.

| Fonte | O que diz | O que foi aproveitado |
|---|---|---|
| Wyscout 2017/18, conjunto público (Pappalardo et al. 2019, *Scientific Data* 6:236; o §18) | contra o condutor: sucesso 45,8%, falta 19,8%; o resto (~34%) é o condutor que segue sem a bola tocada | a meta do item (o C4 do alcançável, a Q6 do `teste-carrinho`): o condutor de verdade escapa de um terço dos carrinhos |
| Andersen, Tenga, Engebretsen & Bahr 2004, "Video analysis of injuries and incidents in Norwegian professional football" (*Br J Sports Med* 38(5):626–631) | "in most cases the exposed player seemed to be unaware of the opponent challenging him for ball possession" | só pula quem VIU o aperto (`visao`): o condutor de costas protegendo a bola e o carrinho por trás continuam com a Regra 12 de sempre |
| Andersen, Floerenes, Arnason & Bahr 2004, "Video analysis of the mechanisms for ankle injuries in football" (*Am J Sports Med* 32(1 Suppl):69S–79S; o resumo do OSTRC) | das lesões de tornozelo em vídeo, a maioria no carrinho atrasado de lado, que pega o jogador antes de ele pousar o pé | o carrinho em cima da hora (a perna antes da reação dele) continua falta: a esquiva só sai depois da reação e com tempo de os pés subirem |
| Fuller, Smith, Junge & Dvorak 2004 (*Am J Sports Med* 32(1 Suppl); o §18) | falta no carrinho com contato: por trás 42,5%, de lado 30,5%, de frente 20,2% | a ordem que a visão produz: por trás ninguém pula |
| `PESQUISA-ETAPA2.md` (a reação do goleiro ao chute, 0,19–0,25 s; `GOLEIRO.reacao`) | o tempo até o corpo começar a responder a um estímulo esperado | `reacao` 0,25 → 0,19 s pela agilidade 40 → 90, contada do aperto (o condutor de frente para o defensor está atento a ele como o goleiro ao chute) |
| A física do pulo (o voo T = 2·√(2h/g)) e o `CABECEIO` (o `vooMin` 0,37 s, o `peVel` 2,8 m/s) | o quadril sobe h em T/2 | `h` 0,18 m (voo de 0,4 s, o mínimo do `vooMin`); os pés `h + dobra` 0,43 m (os joelhos encolhidos: desenho) |
| EA SPORTS FC (Pitch Notes do FC 24, 25 e 26; PlayStyles) | a FILA anotou que o EA FC faz o condutor pular o carrinho; nenhuma nota oficial o descreve (procurado nas notas de jogabilidade e nos PlayStyles do FC 24 ao 26) | só a ideia de desenho, sem número: automático, sem botão, para todo condutor (também a pessoa que conduz no online) |
| IFAB, Regra 12.1 | "trips or attempts to trip" é falta pela imprudência, temeridade ou força | a falta continua só no CONTATO da perna com o homem (a escolha do item 34): o carrinho que ele pula não é apitado |

**O modelo** (`defesa.js quemVeOAperto`/`esquivaCarrinho`, `cabeceio.js planejarEsquiva`). No aperto do carrinho da PESSOA, os
adversários de linha a ≤ 8 m com quem desliza a ≤ 1,8 rad (103°) do rumo deles VEEM o aperto (`c.veem`). Depois da reação, a cada
passo, a passagem prevista da perna pelas pernas DESENHADAS dele (a pose de agora levada pela velocidade; a perna pelo quadro, que é
puro no tempo): ele sai do chão quando o meio da passagem chega ao meio do voo, ou no último tick em que os pés ainda chegam a 0,25 m
acima do tornozelo de pé antes da perna; mais tarde, não pula. O pulo é o plano do pulo do cabeceio (`j.cab`, a pose, os pés no ar,
o apito, as cenas e o teleporte já o conhecem) sem a cabeça na bola: o quadril sobe 0,18 m (o voo de 0,4 s), os pés 0,43 m (os
joelhos encolhidos), com a velocidade e o rumo dele; no ar ele não toca nem domina a bola. A primeira versão, com o pulo pelo centro
dele (os pés a ≤ 0,4 m), saía ~10 ticks antes da perna chegar: os pés já desciam quando ela passava.

**Medido** (o canhão C do `teste-carrinho`, 48 estados × 36 = 1.728 carrinhos; antes = a main `0d25f5e4` com o mesmo teste, `--js
<a base>`; "sem a esquiva" = o par de cada caso, a cópia logo depois do aperto sem ninguém que viu):

| medida | antes | depois | sem a esquiva (o par) | referência |
|---|---|---|---|---|
| falta no alcançável (C4) | 104/309 (33,7%) | 81/313 (25,9%) | 105/313 (33,5%) | Wyscout contra o condutor: 19,8% |
| — com o carrinho a ≥ 3 m da bola | 42/139 (30,2%) | 21/145 (14,5%) | 43/145 (29,7%) | |
| — a 2 m (a perna chega em 0,15–0,25 s, antes da reação) | 62/170 (36,5%) | 60/168 (35,7%) | 62/168 (36,9%) | |
| faltas do alcançável antes da bola / depois | 94 / 10 | 70 / 11 | — | o C6 |
| faltas de todo o canhão | 295 (17,1%) | 244 (14,1%) | 295 | |
| faltas que a esquiva evita / cria, caso a caso (todos; alcançável) | — | 61 / 10; 25 / 1 | — | a prova do sinal (Q6) |
| C6: antes da bola com f ≥ 1,5 m/s, falta | 270/278 (97,1%) | 224/231 (97,0%) | — | ≥ 85%: a Regra 12 não muda |
| C6 por chegada, todos os contatos: frente / lado / trás | 51,2 / 58,4 / 58,2% | 45,8 / 57,5 / 55,1% | — | Fuller: 20,2 / 30,5 / 42,5% |
| a perna toca a bola no alcançável (C2, informativa) | 53,1% | 59,1% | — | Wyscout: 45,8% (sucesso) |
| a próxima posse (até 4 s) é do time do carrinho, no alcançável (C3) | 17,8% | 20,4% | — | Wyscout: 22,8% |
| o condutor pula (todos; alcançável) | 0 | 164 (9,5%); 69 (22,0%) | 0 | |
| pulos de quem não viu o aperto; antes da reação | — | 0; 0 (o 1º no tick 12, 0,20 s) | — | |
| contato com ele com os pés no alto (do tick 7 ao 17 do voo) | — | 0 de 164 (a menor folga das pernas 0,024 m) | — | |
| contato com ele no pouso (os pés descendo na perna que ainda passa) | — | 63 de 164 (20 com falta) | — | a Regra 12 de sempre |
| falta no alcançável com o condutor vendo o aperto / sem ver | — | 22,2% / 40,0% | — | Andersen 2004 |

**Lições.** (1) Prever pelo centro do jogador com uma zona em volta dispara cedo (~10 ticks): a previsão tem de usar o que a física
confere — as pernas desenhadas, levadas pela velocidade. (2) A trombada dos discos não sabe de altura: quem estava no ar por cima de
quem desliza era empurrado para trás, os pés iam ao pouso previsto e o quadril desabava 0,5 m num tick; pousando em cima do disco
de quem está deitado, saía empurrado 0,24 m. (3) O plano criado no fim do passo não pode mandar na pose do próprio tick: a altura
do quadril que a simulação guardou é de antes dele (o quadril "caía" 10 cm só no desenho). (4) O amortecer do cabeceio com os dois
pés plantados e o corpo a 5–7 m/s afunda o quadril pelo alcance das pernas e o solta de uma vez no fim: a pose do pulo acaba no
pouso e a passada, com o teto de subida, assume. (5) Uma taxa de 16 estados não separa a base da mudança (o C4 da base vai de 28% a
40% entre três grupos de 16): o PAR (cada caso com e sem) separa com 16 estados (16 evitadas × 2 criadas). (6) A régua do salto
da pelve vem da própria partida, medida: no pulo do cabeceio p99 0,071, p99,9 0,188 m; correndo a > 4 m/s p99,99 0,073, máximo
0,195 m (a esquiva: máximo 0,073 m, depois do pouso, a passada de sempre); a meta (0,1 m) fica abaixo do p99,9 do cabeceio.

**Limites/pendente.** A 2 m a perna chega antes de qualquer reação humana: essas continuam falta e o C4 do alcançável fica acima do
real — é a seleção do canhão (metade do alcançável está a 2 m). Quem conduz não pula o carrinho da IA (item 75): isso mudaria a
partida IA × IA (a demo) e, só para a pessoa que conduz, a partida contra a pessoa. O pouso não desvia da perna que ainda passa. A
"tentativa de rasteira" sem contato (Regra 12.1) não é apitada (como desde o item 34).

