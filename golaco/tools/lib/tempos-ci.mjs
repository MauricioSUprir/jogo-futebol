// Tempo de cada teste no CI, em segundos — só para dividir as listas em partes (lib/partes.mjs); não precisa ser
// exato, e um teste que não está aqui conta TEMPO_NOVO. Atualizar quando um teste mudar muito de tempo (os números
// saem do log do CI: "PASSOU  <nome>  (N s)").
// Node: chave = arquivo + argumentos (como na lista do rodar-testes.mjs); segundos de parede de cada teste no job
// testes-golaco do deploy da main aa16c901 (run 38805251165: 57 testes, 4 por vez numa máquina de 4 vCPU, 1685 s).
// Com a disputa da máquina inteira o número é só uma ordem de grandeza: os testes que abrem processos filhos
// (transicao, replay-anel, tecnicos, defesa-corrida) pesam mais do que ele diz, e o aereo-troca natural levou 913 s
// lá e 195 s na parte dele (PR #485). O ramo das "vagas" (teste em k processos, --par k) não muda a conta: o tempo
// aqui é o do teste inteiro.
export const TEMPO_NOVO = 60;
export const TEMPOS_NODE = {
  'teste-matdet.mjs': 2,
  'teste-bola.mjs': 1,
  'teste-determinismo.mjs': 3,
  'teste-entrada.mjs': 1,
  'teste-laco.mjs': 0.3,
  'teste-resposta.mjs': 4,
  'teste-conducao.mjs': 4,
  'teste-cortes.mjs': 30,
  'teste-perda.mjs': 27,
  'teste-patinacao.mjs': 14,
  'teste-inclinacao.mjs': 0.5,
  'teste-dominio.mjs': 41,
  'teste-recepcao.mjs': 25,
  'teste-protecao.mjs': 11,
  'teste-dribles.mjs': 1,
  'teste-conducao-curta.mjs': 160, // C1: parte C 12 → 48 partidas em 4 processos (12 em sequência levavam ~160 s no CI); estimado
  'teste-recomeco.mjs': 7,
  'teste-passes.mjs': 5,
  'teste-chutes.mjs': 90, // C2: + a barra cheia contra o goleiro realista da partida e (28/10) as metas em 9 sementes + o árbitro da curva de antes (solto, para o gol, ±17°: 1.280 chutes) + (29/10) a referência gravada da main (1.592 chutes) e o canto (232), ~2 s; medido 58–66 s aqui sozinho (era ~40)
  'teste-cavadinha.mjs': 107,
  'teste-goleiro.mjs': 6,
  'teste-mergulho.mjs': 155, // C3: + H (480 chutes de bola alta numa partida copiada) e I (1.170 lances: o corpo do goleiro fora da área, a saída no alto que falha — com a mão forçada a não chegar —, o goleiro atrás da bola): ~130 s aqui com outro processo (H ~40 s, I ~70 s)
  'teste-aereo.mjs': 2,
  'teste-cabeceio.mjs': 70,
  'teste-treino.mjs': 14,
  'teste-goleiro-trava.mjs': 105,
  'teste-movimento.mjs': 41,
  'teste-movimento.mjs --modo partida': 150, // D5: entrou no CI (110 s aqui com a máquina dividida); C1: 32 sementes em 4 processos (estimado)
  'teste-custo.mjs': 25, // (01/11: + a guarda das formas do jogador, 2 partidas inteiras: ~15 s aqui)
  'teste-partida.mjs': 84,
  'teste-editor.mjs': 16,
  'teste-taticas.mjs': 57,
  'teste-defesa-humano.mjs': 59,
  'teste-aereo-troca.mjs --so canhao': 170, // (01/11: a assistência com 16 partidas, eram 8)
  'teste-aereo-troca.mjs --so natural': 400, // (31/10: com a cobrança das bolas paradas no laço dos dois humanos, ~5,5 disputas por partida: as 120 em ~22 partidas, eram 44–69; estimado)
  'teste-transicao.mjs': 685,
  'teste-defesa-corrida.mjs': 449,
  'teste-volume.mjs': 330, // itens 26 e 27: 64 partidas de 2 × 4 min em 4 processos (~15 s de CPU cada); estimado
  'teste-intercepta.mjs': 560, // C1: parte A 12 → 96 partidas (10–18 s de CPU cada, 4 processos) + a parte B (~125 s de CPU); estimado
  'teste-rede.mjs': 1,
  'teste-rede-veu.mjs': 3,
  'teste-gramado.mjs': 5, // item 45, C4: medido 4,5 s aqui sozinho (a maior parte no GLSL interpretado em 140 mil x)
  'teste-ritmo-desenho.mjs': 1, // item 45, C12 e C13: medido 0,35 s aqui sozinho
  'teste-camera.mjs': 330, // item 66: S ~1 s, G ~55 s (o G5 com as 32 bandeiras de mastro e os sinalizadores — a fumaça de toda a queima — nos 345 estádios com forma desde o lote 3 do item 55, 66 s aqui com a máquina carregada; no lote 4, 462 formas, 107–113 s aqui com a carga em 12–18; no lote 5, 524 formas, 107 s aqui com a carga em 7; eram 233 no lote 2 e 106 antes: revisão R2 do item 65), P 10 partidas inteiras em 2 processos (~56 s aqui numa máquina de 4 vCPU sozinha), T 8 do Rumo ao Estrelato (~40 s), L 3 do Livre (~20 s); + P2 a aproximada e o PC em pé (item 85: 10 partidas, ~45 s) e L2 o Livre de verdade (item 86: 6 × 3 min, ~40 s)
  'teste-torcida.mjs': 12, // item 69, PR 3: + H (o assamento 2×, o Banorte: ~+1,5 s aqui)
  'teste-replay-anel.mjs': 715, // (C3: + G18, o canhão de 60 cruzamentos gravado no anel: ~25 s)
  'teste-replay-paradas.mjs': 680, // 28/10: 24 → 48 partidas (localmente 623–640 s com 2 processos; as 24, 285–315 s)
  'teste-saot.mjs': 215,
  'teste-comemoracao.mjs': 294,
  'teste-substituicao.mjs': 69,
  // (23/10, PR 4: + a seção FIM, 56 fins de 2 × 0,3 min; localmente ~1 min a mais numa máquina sozinha)
  'teste-cenas.mjs': 150,
  // (22/10, estimado: 24 partidas em 4 processos, ~70 s numa máquina de 4 vCPU sozinha; no CI dividido, ~2–3×)
  'teste-lances-guarda.mjs': 200,
  'teste-tecnicos.mjs': 482, // (com 2 processos e carga; sozinho com 4 desde a publicação do #656: acertar pelo log do CI)
  'teste-tecnicos.mjs --so-sinteticos --estresse': 103,
  'teste-impedimento.mjs': 200, // (item 57: o árbitro independente calcula a pose de todos em cada foto — ~+30%)
  'teste-faltas.mjs': 400, // (31/10: a parte D com 48 partidas, eram 36)
  'teste-faltas-sentido.mjs': 500, // itens 28 e 75: + C (≈ 73 mil cenas do alto e do escanteio) e D (8 partidas IA × IA); 88 → 134 s aqui (× 1,5)
  'teste-congela-apito.mjs': 6, // item 72 (medido: ~5 s aqui)
  'teste-carrinho.mjs': 150, // item 34 (medido: 86–113 s aqui com 2 processos e a máquina dividida, carga 4–7; ocupa 2 vagas); item 75: o D8, o G8 e o G9 procuram até a condição do caso (113 → 146 s aqui); item 80: o par sem a esquiva em cada caso do canhão C (um mundo a mais por até 2 s: ~+15%)
  'teste-carrinho-ia.mjs': 150, // item 75 (24 + 8 partidas em 2 processos; ocupa 2 vagas)
  'teste-queda.mjs': 50, // itens 76 e 79 (medido: 29–42 s aqui com a máquina dividida; o canhão de 8 estados e as quedas da partida 3002)
  'teste-parado.mjs': 7,
  // (24/10, D1: + os ramos de 3 s de M9–M11 e o M12; localmente 371 → 496 s com 3 processos numa máquina de 4 vCPU)
  'teste-pressao-humano.mjs': 900, // (01/11: 64 partidas em 3 vagas, eram 32 numa vaga com 3 processos — 652 s no CI do 522a4e36; estimado)
  // (24/10, D2: 12 partidas de 2 × 4 min + o portão + o bootstrap; localmente 65 s com 4 processos numa máquina de 4 vCPU
  // sozinha, 8 s dele no bootstrap. 25/10, D3: 24 partidas, a lógica instrumentada e a seção M; localmente ~200 s com 4
  // processos)
  'teste-ia-corre.mjs --sementes 8': 330,
  // (25/10, D3: 48 partidas de 4 min contra o espelho em 3 processos; localmente ~100 s)
  'teste-pressao.mjs --humano': 300, // (31/10: 96 sementes, eram 48)
  // (item 33: 4 níveis × 4 roteiros × 8 sementes = 128 partidas de 2 × 4 min + ~30 cenas de hash de 2 × 1 min; localmente 732 s
  // com 2 processos numa máquina de 4 vCPU; estimado com 3)
  // (item 114: 791,9 s no log do 1º CI do #618; era 1190, aquilo × 1,5 pelas 64 partidas do D5 no #670.) Pelos logs do job
  // testes-golaco do deploy da main (02/12): antes do #670, 237,7 / 242,1 s no runner normal (5016ddb2, ba57c550) e 429,3 / 433,7 s
  // no lento (61c25be8, 929e1bd4); depois do #670, 382,2 / 408,4 / 461,0 s (b22c69f9, a25c2233, 2a4bc9db; o interceptação dos
  // mesmos jobs no tempo do runner normal, 390–428 s)
  // (item 116, 2ª parte: + o D10 — cada bola recuperada das 32 partidas do Normal continua em 3 níveis, até 8 s cada —, ~+10%: estimado)
  'teste-dificuldade.mjs': 450,
  // item 35 (revisão): 160 partidas de 2 × 4 min + 21 cenas de hash em 3 processos. Item 123, pelos logs do job testes-golaco do
  // deploy da main: 313,5 / 314,2 / 321,2 / 327,2 s (5016ddb2, ba57c550, 2a4bc9db, a25c2233) e 563,2 / 563,5 / 571,1 s com o runner
  // LENTO (929e1bd4, 61c25be8, b22c69f9: os outros testes do mesmo job ~1,6–1,8× também). Era 600, estimado
  'teste-classico.mjs': 320,
  'teste-reclamacao.mjs': 120, // item 120 (13/12): ~2 min aqui com a máquina carregada
  'teste-goleiro-regras.mjs': 160, // (item 11: o G5e, 8 cenas do indireto perto do gol)
  'teste-reposicao.mjs': 150, // C5: 12 partidas da demo (31/10: eram 6; o canhão de ~200 reposições) + 4 cenas do gesto; estimado
  'teste-goleiro-realista.mjs': 150, // (estimado: 8 sementes do canhão do goleiro em 4 processos, ~100 s na máquina de dev)
  'teste-bolas-paradas.mjs': 237,
  'teste-botoes.mjs': 95,
  'teste-cortejo.mjs': 4,
  'teste-mocap.mjs': 45, // Etapa 5.3 (medido: ~32 s aqui sozinho, 4 sementes × 3 min)
  'teste-mocap-cenas.mjs': 55, // Etapa 5.3c (medido: ~43 s aqui sozinho, as cenas com × sem os clipes)
  'teste-fisico.mjs': 70, // o físico de cada jogador (medido: ~55 s aqui sozinho, 3 partidas de 1,5 min + os 2 canhões)
  'teste-marcha.mjs': 30, // item 61 (medido: ~24 s aqui sozinho; a revisão juntou a comemoração, os treinadores e as guardas)
  'teste-prejogo-roteiro.mjs': 0.3,
  'teste-prejogo-roteiro.mjs --forma maracana': 0.3,
  'teste-prepartida.mjs': 1.6,
  'teste-escalacao-campo.mjs': 0.5, // item 29 (medido: ~0,3 s aqui)
  'teste-identidade.mjs': 1,
  'teste-estadio-forma.mjs': 1,
  'teste-estadio-generico.mjs': 195, // item 69: a grade das cadeiras nos lugares (+~0,15 s por estádio); lote 2 do item 55: 238 casos, medido 131 s aqui com a máquina carregada (eram 110); lote 3: 350 casos, 141 s aqui com a carga em 27; lote 4: 466 casos, 156 s aqui com a carga em 10–15; lote 5: 529 casos, 145 s aqui com a carga em 7
  'teste-torcida-na-lente.mjs': 125, // item 149 (medido: 98 s aqui com outro processo; 525 plantas, com e sem clássico)
  'teste-sombra-estadio.mjs': 70, // item 46 (medido: ~25 s aqui com outro teste rodando; 29 estádios × 900 pontos com o raio até o sol); lote 2 do item 55: a amostra cresce com a base (51 s aqui com a máquina carregada); lote 3: 345 formas, 43 s aqui com a carga em 10; lote 4: 462 formas, 48 s; lote 5: 524 formas, 61 s aqui com a carga em 8–10
  'teste-cadeiras.mjs': 30, // item 69 (estimado: ~20 s aqui sozinho; as 104 genéricas)
  'teste-cadeiras-estadios.mjs': 175, // item 69, PR 4 (medido: 33 s aqui com 3 linhas de execução — ocupa 3 vagas; ~70 s numa só); lote 2 do item 55: 232 genéricas (eram 104), 170 s aqui com a máquina carregada; lote 3: 345 genéricas, 94 s aqui com a carga em 11 (× 1,48 as plantas); lote 4: 462 genéricas, 131–163 s aqui com a carga em 8–15; lote 5: 523 genéricas, 116 s aqui com a carga em 7–10
  'teste-estadio-tm.mjs': 12, // 02/12, o Estádio Total Match (medido: ~10 s aqui com outras frentes rodando)
  'teste-fotografos.mjs': 110, // item 48 (medido: ~37 s aqui com outra frente rodando; as 105 plantas no P5, no C1 e no T1); lote 2 do item 55: 233 plantas (estimado ×2); lote 3: 345 plantas, 56 s aqui com a carga em 8; lote 4: 462 plantas, 77 s aqui com a carga em 12; lote 5: 524 plantas, 90 s aqui com a carga em 7–8
  'teste-corrida-cobranca.mjs': 40, // item 70 P1 (medido: ~15 s aqui com outro processo; 01/11, + o C11 com o canhão de 75 cobradores: ~19 s) (01/11, P2: + o canhão de estilos, 68 cobranças)
  'teste-estilos-penalti.mjs': 130, // item 70 P2: 1.760 cobranças da IA em 3 processos + a pessoa, a disputa e a IA (~80 s aqui com 3 processos e a máquina livre; estimado)
  'teste-ossos.mjs': 32, // + O10–O12 da Etapa 5.4 (o canhão de 60 cruzamentos e a grade de 480 chutes: ~+7 s; 31 s aqui, 29/11)
  'teste-lod-humano.mjs': 1,
  'teste-rostos-reais.mjs': 1,
  'teste-cabelos.mjs': 40, // A6: ~6600 poses de 4 partidas IA × IA com a mola quadro a quadro + A7 (os pesos e a mola no máximo contra a pele): ~38 s aqui (29/11)
  'teste-pele.mjs': 2, // Etapa 5.4 (medido: ~1 s aqui, 29/11)
  'teste-rosto-vivo.mjs': 15, // Etapa 5.3 (medido: ~13 s aqui sozinho, 29/11; 2 partidas IA × IA no V4 e no V6)
  'teste-patrocinios.mjs': 1,
  'teste-ponte-tm.mjs': 21,
  'teste-foto-quadro.mjs': 1, // item 112 (medido: ~0,2 s aqui)
  'teste-banco-assistir.mjs': 20,
  'teste-relogio-placar.mjs': 5, // item 32 (medido: ~5 s aqui)
  'teste-bastidores.mjs': 40, // item 95 (medido: ~30 s aqui com dois testes de navegador junto; o B4 com 8 estádios)
  'teste-disputa.mjs': 16,
  'teste-prorrogacao.mjs': 90, // itens 36 e 37 (medido: ~70 s aqui, 01/12; o P10 com 10 partidas de 2 min)
  'teste-penaltis-jogo.mjs': 40, // item 37 (medido: ~25–31 s aqui, 01/12)
  'teste-livre.mjs': 60,
  // online 1×1 (medidos aqui, máquina dividida; acertar pelo log do CI)
  'teste-math-proibido.mjs': 30,
  'teste-dois-humanos.mjs': 140,
  // (item 44: + os R da volta — 6 quedas com dois aparelhos, como as 5 redes do O2 —: ~+35 s; 100 s aqui com a carga ~14)
  'teste-online.mjs': 65,
  // ainda fora da main (ramo golaco/dominio-sem-passar): 687 s num processo só no CI
  'teste-nao-passa.mjs': 687,
};
// Navegador: chave = arquivo; segundos de parede (um teste por vez), medidos no CI do PR #483 (run 38805241618).
export const TEMPOS_NAVEGADOR = {
  // item 152: 10 páginas (a rede presa e a que falha); 101 s aqui com a máquina dividida, acertar pelo log do CI
  'teste-sob-demanda.mjs': 110,
  'teste-carga.mjs': 36,
  'teste-controles.mjs': 64,
  'teste-editor-tela.mjs': 140, // item 125, revisão: + o item 16 (3 páginas com ?tm, ~+20 s); item 105: + o 18 (8 páginas, ~+60 s); item 138: + a tela 568×320 no 10 (~+10 s)
  'teste-estadio.mjs': 440, // item 69, PR 3: + o impostor (9c, 14d/14e nos 2 aparelhos e a página sem o modelo, 15: ~+60 s); item 46: + a sombra do estádio (16: 3 páginas do celular, ~+100 s; 357 s aqui com outro agente rodando); lote 2 do item 55: + o forro (18: 1 página do celular com o pré-jogo, ~+40 s)
  // (item 29: + o 4b em 11 telas do PC e no celular e o 15, uma página ?tm com nomes longos em 5 telas — estimado ~+90 s;
  // acertar pelo log do CI; a revisão somou 2 páginas no 15 — o pedido misto e a TM Cond bloqueada —, ~+40 s)
  // (item 109: 580,3 s no log do CI do #614, navegador)
  'teste-prejogo.mjs': 640, // item 110: + o 16 (3 páginas da edição pro com as fotos, ~+60 s)
  // (item 64: 498 s aqui com o online — 3 pares de abas —, a máquina dividida com o hash-partida; a revisão somou o E4b/E5b em 3
  // páginas × 7 telas, o E11b, o E19b e os Pênaltis do TM: 573 s aqui com outra página junto; acertar pelo log do CI)
  // (item 100: 440,6 s no log do 1º CI do #613, navegador 2 de 3)
  // (item 109: 549,1 s no log do CI do #614, navegador, antes do item 31)
  // (item 31: + o E22, 4 páginas ?tm com as fotos — 844×390, 1280×720, a pública e a de 404 —; ~+50 s estimado; acertar pelo log
  // do CI — item 111)
  // (item 124, revisão: + o E14r, 3 páginas ?tm num quadro — em pé com toque, o PC com o quadro preso 3,6 s e a reserva —; ~+60 s
  // estimado sobre os 429,5 s do log do 1º CI do #618 (item 114); acertar pelo log do CI)
  // (item 106: 540,8 s no log do deploy do #634; + o E26, a tela cedo — 8 páginas, 4 delas ?tm num quadro: 85 s aqui na base com a
  // máquina ociosa —; e cada página com a tela fica ~1,5 s mais lenta até o pronto no Chromium sem GPU (a tela à vista disputa o
  // processo da GPU com a carga do 3D): 829 s aqui o teste inteiro; acertar pelo log do CI; revisão: + 4 páginas com o 3D segurado
  // (E26i–E26l), ~40 s aqui)
  // (item 102: + o E28, o fundo — 2 páginas, a do celular com as trocas da pausa, do editor e do Jogar —: 49–54 s aqui com a máquina
  // dividida)
  'teste-prepartida-tela.mjs': 830, // (+ o E22e do item 112: 1 página do celular, ~40 s; o E16c do item 136 lê o 'com' do E16: 0 página a mais)
  // (item 107: o Personalizar no online, 3 pares de abas — um até 1200 passos —: 88 s aqui com outro teste de navegador junto; o
  // runner do CI é ~2× mais lento nos pares de abas; acertar pelo log do CI)
  'teste-prepartida-tela.mjs --so personalizar': 180,
  'teste-som-jogo.mjs': 105,
  'teste-rede-tela.mjs': 53,
  // (itens 59 e 60: + o H12 nas 3 telas com e sem entalhe e 4 tamanhos, o H13 numa página a mais e a de ?prints=1; item 32: o
  // H1 por estado do relógio e com a cara do TM, a 640×360 e o H14 — 130,9 s no log do CI do #599)
  // (item 65: + H1c/H2c/H1d/H1e/H9c, a cobrança mirada de verdade em 4 páginas: 194 s aqui com a máquina dividida; acertar pelo
  // log do CI)
  // (item 92: 129,7 s no log do CI do #613)
  // (item 42: + o H15, o online com o sinal — duas abas, 4 telas × 2 caras × 8 estados e 4 tamanhos dos botões: ~95 s aqui sozinho
  // com a carga ~15; estimado ~+60 s no CI; acertar pelo log do CI)
  // (item 83: + o H1g, a grade de 19 telas × 2 × 4 letras numa página só: ~65 s aqui) — a base 130 + 60 + 65
  'teste-hud-minimo.mjs': 255,
  // (24/10, D1: + o C7, uma página até o impedimento do time 0, ~5300 passos; localmente 214 s com outra página junto)
  'teste-replay.mjs': 225,
  // medido aqui (máquina dividida, carga ~4 em 4 núcleos: 396 s, o online em tempo real ~285 s); acertar pelo log do CI
  // (item 45, C15: 249–262 s nos logs do CI de 4a503804, 7a5337dc e 58f3377a; o V7 com o jogo desenhando 1 quadro em 8, +75
  // quadros desenhados, ~+10 s)
  'teste-replay-paradas-tela.mjs': 270,
  // (item 31: + o H, 4 páginas novas — 844×390 ?tm pro, 568×320 ?tm pública, a cena curta e o pular no PC, 1366×600 com as fotos
  // em 404 — e 6 gols; 291 s aqui o teste inteiro com outra página junto; estimado ~+70 s no CI; acertar pelo log do CI)
  // (item 126: + 2 páginas com as fotos — 1920×1010 e 568×320 ?tm pro — e 2 gols; ~+30 s estimado; acertar pelo log do CI)
  'teste-comemoracao-tela.mjs': 230, // (+55 s com a seção I, os cortes do gol: medido aqui com a máquina dividida; + o J do item 112: 2 páginas, ~60 s)
  'teste-tecnicos-tela.mjs': 155,
  'teste-substituicao-tela.mjs': 164,
  // medido aqui (23/10, PR 4, máquina livre: 839 s — cartão 201 s, intervalo 68, pós-jogo 569) + o C12d, o I8b, o I13 e o I14
  // do #510 (mais 2 páginas, ~180 s); acertar pelo log do CI
  'teste-cenas-tela.mjs': 1020,
  'teste-penaltis-tela.mjs': 60,
  'teste-mata-mata-tela.mjs': 80, // itens 36 e 37 (medido: ~51 s aqui, 01/12)
  'teste-livre-tela.mjs': 120,
  // (item 58: a pausa do FC 24 — 184 s inteiro com a carga 3–8 na revisão; com as telas do PC fora do 16:9, o fim do TM no PC e
  // o online em 6 telas da revisão, 390 s aqui dividindo a máquina com outro teste de navegador (carga ~9) e 33–71 s por parte
  // sozinho; acertar pelo log do CI)
  // (item 93: 242,8 s no log do CI do #613)
  // (item 45, revisão do bloco 4: + o P14, a sessão nova com a queda gravada — base 306 → 328 s aqui)
  // (item 45, C15: 274–383 s nos logs do CI de 4a503804, 7a5337dc e 58f3377a, com o P15 e o P14 do Leilão; a mediana ~295)
  // (item 98: + 3 telas do PC no online — 16:10 e 5:4 — com os 4 textos do Sair armado e a pausa combinada em cada tela: o --so
  // online 174 s aqui com a carga ~15; ~+40 s estimado)
  // (itens 94 e 96: + o P17, 9 telas e os 3 meios, e o P16, os quadros contados, 2 páginas: ~+120 s; 582 s inteiro aqui com a
  // carga 15–19, 02/12) — a base 300 + 40 + 120; (item 140: + o P19, uma página, ~10 s)
  'teste-pausa-tela.mjs': 560, // itens 99/117/95: + as telas 932×430 e 915×412 (no celular, no ?tm, na Ajuda e na queda), as setas nos ciclos e o P3b — ~+30%, estimado (429 s aqui com a máquina a carga 13); antes 470, a mediana do C15 acima (~295 s); 260,8 s no log do CI do 38d6b243 (item 45, run 43187534503) e 249,5 no 1º CI do #618 (item 114)
  // (item 30: + o P8, dois pares de abas a 568×320 com a cena de substituição — 96 s aqui com a máquina livre; 442 s o teste
  // inteiro dividindo a máquina com outro teste de navegador; estimado ~+120 s no CI sobre os 160; acertar pelo log do CI;
  // da revisão, o P8f–P8i na 1ª sessão — o menu de A, B em pé por 6 s e a espera mais longa de A —: o P8 147 s aqui com outro
  // teste de navegador junto, ~+50 s; estimado)
  // (item 129: + o P10, uma sessão de duas abas até o gol da semente 62 com a comemoração e o replay — 115–133 s aqui sozinho
  // com as outras frentes rodando; o teste inteiro 776 s com a carga ~14 — o P5 estourou os 240 s nele e na base — e a parte
  // principal 305 s com a carga ~5; estimado ~+130 s; acertar pelo log do CI)
  'teste-online-tela.mjs --so principal,p8,p10': 460,
  'teste-online-tela.mjs --so p11': 330,
  // (item 44: a volta — duas abas até o fim de uma partida de 2 × 24 s com as duas recargas; 800–900 s aqui com a carga ~25; acertar
  // pelo log do CI)
  'teste-online-tela.mjs --so volta': 420,
  // (item 42: o P12, uma sessão de duas abas com a rede de mentira — 67 s aqui com a carga ~17; item 98: + o P13, outra sessão
  // de duas abas no PC com as pausas e o Sair armado — 151 s aqui com a carga ~15; estimado; acertar pelo log do CI)
  'teste-online-tela.mjs --so p12,p13': 230,
  // +C9 (os closes da nuca) e C10 (as 161 máscaras lidas): ~+40 s (itens 62/63; 258 s aqui com carga 9–11); +C9b e C11 (16
  // quadros a mais, 4 variantes do shader): 221 s aqui com carga ~3; +C12–C14 da forma da cabeça (F1: 12 quadros a mais, 3
  // variantes do vertex shader): ~+40 s; +C12–C16 do cabelo 3D (28/11: o close, o cabeceio e o mergulho achados andando a
  // partida e os pares de quadros do celular): o teste inteiro 188 s aqui sozinho (28/11); acertar pelo log do CI; +C23–C27 do
  // rosto vivo (29/11: 150 quadros desenhados, 34 capturas, 2 variantes do vertex shader): ~+150 s (só eles, com a página: ~290 s
  // aqui com a máquina dividida)
  // +C28–C33 da pele dos closes (29/11: 2 closes × 5 capturas, 48 quadros da cintilação, 3 variantes do fragment shader; o
  // --so-pele inteiro ~210 s aqui com a página): ~+120 s
  'teste-corpo-tela.mjs': 1320, // item 54, a La Liga: 1320 s no log do CI do #680, com os rostos de 3 ligas no C20, C34, C35 e C4b
  // (31/10, C6: medido aqui com a máquina dividida, carga ~10 em 4 núcleos: 52 s; acertar pelo log do CI)
  'teste-mira-tela.mjs': 60,
  // (item 66: medido aqui com a máquina sozinha, J 75 s + A/E/F/N 130 s; acertar pelo log do CI)
  'teste-camera-tela.mjs': 290, // + o K do item 87 (4 páginas, ~80 s aqui com a carga em 10)
  // (item 65: + a seção 7, a mira pelos pixels em 3 páginas na Média, e o arrasto com toque de verdade; a base com o teste novo
  // 188 s — reprova cedo —, o teste inteiro ~280 s aqui com a máquina dividida; acertar pelo log do CI)
  // (item 92: 286,5 s no log do CI do #613)
  'teste-bola-parada-tela.mjs': 390, // (+ o escanteio de lá e as bandeiras em pixels; + os sinalizadores de noite em 3 escanteios: revisão R2 do item 65; + 5b os botões na montagem, 8 o tiro de meta em 6 telas e 9 as marcas no gramado: itens 90, 88 e 91)
  // (item 45, C14: os dois testes dos gráficos do celular entram no CI; medidos aqui inteiros, um teste de navegador por vez, com o
  // Chromium 141 do CI: o celular 126 s com a carga 0,1–2,3; a página 339 s com a carga 1,7–3,5, com a CPU pareada contra a base —
  // a P 49 s (sem a base, ~20 s), o R5 26 s, a P2 do toque 11 s; acertar pelo log do CI)
  'teste-graficos-celular.mjs': 126,
  // (C15: a página 239–299 s nos logs do CI com a base do PR — 964a2efd, 55e31f56, 4a503804, 7a5337dc, 58f3377a)
  'teste-graficos-pagina.mjs': 275,
  'teste-estadio-tm-tela.mjs': 420, // 02/12, o Estádio Total Match (8 páginas do celular: ~6–7 min aqui com outras frentes rodando)
  'teste-marca-tm.mjs': 170, // (item 136: 4 páginas com ?tm, ~2,5 min aqui; + a WebP nova do M2 e o M7: a troca de qualidade e o pré-jogo)
  // (item 45, C15: 40–60 s nos logs do CI; o "Sem vazamento" em duas rodadas, ~+5 s)
  'teste-desempenho-celular.mjs': 60,
};
