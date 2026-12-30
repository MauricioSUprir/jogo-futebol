# Instruções do projeto (lidas em toda sessão)

Repositório com vários projetos. Os estáticos (sem build) são publicados pelo GitHub
Pages a cada merge na `main` (ver `.github/workflows/deploy-pages.yml`). O CreateFlow
(Next.js, raiz) é hospedado à parte. O LIFE OS (`life-os/`, Next.js + PostgreSQL) roda no servidor
do dono (Docker Compose), fora do Pages — ver a seção "LIFE OS" no fim.

## Preferências do dono
- **FILA EM VIGOR (09/10): o GOLAÇO NOVO (`golaco/`), feito do zero** — "totalmente novo, nada que restou
  do outro" (dono). Etapas 1–7 na seção "GOLAÇO NOVO" abaixo; cada etapa termina com PR + merge + link + prints.
  Etapa 1 ENTREGUE (#449, #450). Etapa 2 ENTREGUE (#452). Correções (#453, #454). Etapa 3 ENTREGUE (#455: 11×11,
  tática, Editar time; ver "Etapa 3" abaixo).
  **Pedidos do dono de 10/10 depois da Etapa 3** ("o jogo tá muito bom, mas..."): controle de bola melhor; IA mais
  inteligente; jogo MAIS INTENSO e tático ("a ia não corre para trás, tem que ser algo mais profissional"); goleiro que
  pula e espalma; "quando a bola chega no jogador e eu já mudo o analógico, o jogador sai da bola — isso nunca pode
  acontecer, ele tem que sempre dominar"; efeito de rede e de gol; torcida no estádio com barulho; "não quero narração
  em cima"; "é obrigatório virar o celular pra jogar". Três PRs, todos ENTREGUES: (1) estádio + tela limpa + celular
  deitado (#456); (2) recepção que nunca sai da bola + controle por atributo + goleiro que pula e espalma (#457); (3) IA
  intensa: recomposição em disparada, contrapressão, bola solta disputada (#458). Pendente da IA: o
  grupo `etapa3` (forma, movimento, apoio, intensidade; 2/6), os chutes contra o time do humano (~10 por partida,
  main ~10,9) e a pressão mais agressiva (PPDA da Média 11,0 × 8,4 na main: aperta um pouco menos). Depois o dono
  delegou as decisões ("vc escolhe tudo", 10/10): câmera de TV do celular mais baixa e mais longe, com a torcida
  durante o jogo (#459, ENTREGUE), e em seguida a **Etapa 4** em PRs menores (seção "Etapa 4" abaixo): (1) painel de
  equilíbrio + impedimento + acréscimos (#460, ENTREGUE); (2) faltas com vantagem, cartões e expulsão, tiro livre
  direto e pênalti (#461, ENTREGUE); (3a) bolas paradas: lateral com as mãos e 3 opções, escanteio por zonas com defesa
  mista, barreira, tiro de meta com o pé e saída curta (`golaco/bolas-paradas`, ENTREGUE); (3b) goleiro: reposição com a
  mão e com o pé, recuo (Regra 12.2), 8 s, saída no 1×1 e saída no cruzamento (traz os gols de escanteio para perto dos
  2,6% reais); (4) equilíbrio com 144+ partidas (poucos chutes e precisos demais; a disputa pelo alto na bola rolando
  junto com o volume de chutes), prorrogação e pênaltis, pendências da IA acima.
  **Pedidos do dono de 11/10 (depois da 4.3)** — FILA ATUAL, nesta ordem (cada item = PR + merge + link + prints):
  (A) regras e controles: botão PRESSÃO "não funciona"; "não consigo mexer com o goleiro"; goleiro só pega com a mão
  DENTRO da área; "não pode recuo" (Regra 12.2); tiro de meta só com gente do time que cobra na área; "os jogadores não
  cabeceiam a bola, de jeito nenhum" (cabeceio na bola rolando); (B) "O JOGO TEM QUE SER MAIS INTENSO, ninguém do outro
  time corre, ninguém marca, mas tem que marcar com responsabilidade e consciência, a IA tem que ser mais inteligente";
  (C) "quero menos informação na tela / tem muita coisa na tela"; (D) mais torcida no estádio, bandeirões,
  sinalizadores e som de torcida durante o jogo; (E) cenas de pré-jogo: fora do estádio, o estádio aparecendo,
  jogadores entrando em campo, a fila, a câmera passando; no fim vários cortes de torcida e estádio; depois a escalação
  de cada time num campinho, grande na tela, com o mesmo fundo, ~10 s, sai e entra a do outro time do mesmo jeito.
  A parte 3b do goleiro (reposição, recuo, 8 s, 1×1, saída no cruzamento) entra em (A).
  Mais do dono (11/10): "se eu deixo o meu jogador parado, ninguém pega a bola, isso NÃO PODE ACONTECER" (entra em
  (A), urgente); "não quero a linha de impedimento durante o jogo; quando o jogo parar por impedimento, no replay mostra a
  linha" (entra em (C)); (F) gol e replay: "as redes têm que ser brancas, com movimentação quando a bola toca, em véu de
  noiva"; "o replay não funciona"; "não tem cena de comemoração!!!".
  **Pedidos do dono de 15/10 — FILA, nesta ordem (cada item = PR):** (1) goleiro se movimentando melhor, espalmadas e
  encaixes mais realistas e defendendo mais as bolas fáceis que as difíceis (junto com a saída no 1×1 e no cruzamento);
  (2) chute com a barra cheia mais alto, com chance de acertar o ângulo (hoje vai a meia altura); (3) lançamento mais
  reto e rápido (hoje vai muito alto); (4) movimentação melhor e jogo mais tenso.
  **Modo enxuto (dono, 15/10: "diminui os testes, para diminuir o tempo"):** localmente só os testes do que a mudança
  afeta, o CI do PR decide o resto, sem contraprova separada (quem fez relê o próprio diff antes do push).
  **Pedido do dono depois da Etapa 2:** "o movimento dos jogadores tá meio estranho, ajeite; quando a bola pega no
  goleiro, trava; quero que tenha como editar o time quando pausa; quero uma movimentação melhor e um jogo mais
  intenso". Plano: (1) PR de correções — trava no goleiro + movimento estranho — ENTREGUE (seção "Correções depois
  da Etapa 2" abaixo); (2) Etapa 3 — ENTREGUE —
  11×11 com formações, tática, IA com/sem bola mais intensa e "Editar time" na pausa (formação, escalação no
  campinho com reservas, táticas: mentalidade, pressão, largura, linha), no estilo do Gerenciar equipe do FIFA.
  Retorno do dono (09/10): "achei legal"; a movimentação/condução "está bem boa,
  continue assim" (não mexer sem motivo medido). Quer um jogo **11×11 de alto nível, tipo FIFA**: posições,
  regras, táticas, torcida **cantando alto**, **cenas de pré-jogo**, botões de **chute, passe, enfiada,
  lançamento e saída do goleiro**, e **tirar o botão CONDUÇÃO** do celular. Ordem: Etapa 2 (ações + botões +
  goleiro básico) → 3 (11×11, tática, IA) → 4 (regras, goleiro, bolas paradas, equilíbrio) → 5 (modelos humanos,
  mocap, rostos) → 6 (torcida cantando, pré-jogo, replay, comemoração) → 7.
  As filas antigas do `futebol3d/` (abaixo) ficam PARADAS; o `futebol3d/` continua publicado e intocado como RESERVA
  (desde 15/10 o Total Match joga as partidas 3D no `golaco/`; ver "Motor 3D do Total Match" abaixo), até o dono decidir
  aposentá-lo. Não copiar nem ler código do `futebol3d/`
  para o projeto novo.
- **Direção do produto (dono, 16/10): "o modo jogável 3D substituirá todos os modos simulação, e o jogo será um jogo
  jogável"** — todo modo do Total Match vai virar partida jogável no GOLAÇO (`golaco/`); peça nova já nasce pensando nisso
  (nada novo só para a simulação). O `golaco/` é PROTÓTIPO: tudo será incorporado e vira o Total Match — modo novo
  entra pelo TM (Mais modos), não no menu do golaco. **Online 1×1** (pedido de 16/10; seção "Online 1×1" abaixo): duas
  pessoas, cada uma no seu aparelho, salas privadas por código, sem chat; conexão SEM CONTA e grátis (WebRTC P2P, a
  sinalização pelo Firebase que o TM já tem, sem TURN); só no TM.
- **Dono, 22/10 (depois do #503):** "você assume o golaço agora, não é mais golaço, é Total Match ... ele já está
  implementado no Total Match, virou Total Match" — o `golaco/` É o Total Match 3D (eu cuido dele inteiro). Na versão de
  TESTE com os jogadores reais (edição pro, "Season Update", trancada por chave): "pode botar os patrocinadores sim, é só
  aquele teste, vamos tirar depois" — patrocínio e marca do fornecedor nas camisas reais são permitidos SÓ nela. "Os
  jogadores parecem meio curvados, estranhos" → corrigir a postura do corpo novo (só no desenho). FILA logo depois das
  faces: (1) cena de pós-jogo; (2) cena de intervalo; (3) cenas de cartão; (4) replays de faltas e de jogadas passando na
  tela enquanto o jogo está parado. Corpo novo funcionando = PR para ele testar (o #503 já foi; a postura no #504).
  Depois: "verifique as diversas tarefas antigas no jogo e assim que terminar, faça" — auditoria das filas antigas no
  código (o que está feito × pendente) e a fila resultante executada item a item (um PR cada) depois das cenas acima.
  **A FILA ESTÁ EM `golaco/FILA.md`** (auditoria de 22/10: 56 itens com status, evidência, plano, horas e se mexe no
  hash; listas "feito", "depende do dono" e "obsoleto"). Ordem: rostos → patrocínios → cenas (A: pós-jogo, intervalo,
  cartão, replays de falta/chance, melhores momentos; a base é a branch `origin/golaco/cenas-jogo`, 35 conflitos) →
  correções curtas (B) → goleiro e chute (C; o PR #493 rascunho `golaco/goleiro-realista` tem CI vermelho) → IA (D) →
  equilíbrio (E) → pedidos de 17/10 (F) → 3D no lugar da simulação (G) → online (H) → visual/mocap/estádios (I).
  Ao terminar cada item, marcar na FILA.md (status + PR).
  **Categoria C (dono, 27/10: "C"; "sai c1 e c2 hj"): item 12, goleiro realista, ENTREGUE no PR #558** (28/10). A junção com a
  D embaralhou a IA × IA e vários testes de borda reprovaram por sorteio: as amostras cresceram (teste-movimento 32,
  teste-intercepta 96, conducao-curta C 48, replay-paradas 48), sempre com a main medida nas mesmas sementes e sem mexer na
  meta. Replays nas paradas pela FIDELIDADE À TV ≥ a da versão publicada (decisão do dono, 28/10; SoccerNet-v2 por
  situação). O item 13 (C2, chute no ângulo) entrou com o CHUTE MIRADO NO CANTO (decisão do dono, 28/10: "só o chute mirado
  sobe — com o analógico apontado para um canto"): a barra cheia com a mira do analógico a ≥ 2,76 m do meio do gol vai a 2,1 m
  na linha e ao ângulo; solto, para o gol e nas diagonais leves, a altura de antes bit a bit. Na cobrança mirada, a mesma
  régua pela bola SUBIDA com a curva (sobe só se ela cruza a linha na faixa do canto). Contra o goleiro realista, por
  direção do analógico: −2,0 a −2,2 ± 0,5 pontos de gol somando 15 direções (o meio 0, o canto −3,0). O `teste-chutes`
  compara cada chute fora do canto com a referência GRAVADA da main (`tools/dados/chutes-ref.json`): mudança DE PROPÓSITO
  no chute fora do canto = regravar com `--gravar-referencia <pasta js>` e dizer no PR.
  **Dono, 13/12: "faz o f"** — a categoria F inteira aprovada (itens 80, 87, 95, 99, 102, 112, 116, 117, 118, 120 e 121) e FEITA
  no mesmo dia (#693–#698); o 136 da B e o 107 da H aprovados em 20/12 ("faz cara, vai fazendo").
  **Dono, 23/10: a fila por CATEGORIAS** (A–I da FILA.md; a D FEITA em 26/10, #524–#550): ele diz qual categoria fazer e nada começa sem o aval dele
  ("tem algumas coisas a mais que vou te sinalizar, que vc só cmc dps do meu aval"). Os pedidos de 23/10 são os itens 57–66:
  impedimento pelas partes do corpo (B), pausa igual à do FIFA (58 FEITO, #602), minimapa embaixo e nome do condutor nos cantos (59 e 60 FEITOS, #598), a tela antes do jogo no nível do EA FC com a cara do TM (64), a mira das bolas paradas minimalista com uma curva boa (65), a câmera que acompanha a bola e mostra a área (66 FEITO, #600) (F),
  passada natural, costura da nuca e bordas dos decalques (I).
  **Pedidos de 29/10 (dono: "add nas categorias"; esperam o aval dele):** item 68, a mira pelo que se vê na tela do celular
  (achado na revisão do C2; dono: "publicar o C2 e pôr a mira na fila") e item 70, cobranças com corrida (pênalti, escanteio,
  tiro de meta) e os jeitos de bater o pênalti (pulinho, paradinha e outros), os dois na C; item 69, cadeiras e torcida em 3D
  em todos os estádios, na I. Status, plano, fontes e as decisões dele em `golaco/FILA.md` ("Depende do dono" 11 e 12);
  resumo em `golaco/CATEGORIAS.md`.
  **Categoria I (visual, corpo e estádios; aprovada pelo dono)**: I-1 (itens 62 nuca, 63 bordas dos decalques e 77 mão
  de apoio do carrinho) ENTREGUE no PR #631 (06/11); I-2 (item 61, a passada natural fora da partida) ENTREGUE no PR
  #632 (06/11); item 45 (os gráficos do celular, Baixa e Média) ENTREGUE no PR #639 (20/11); I-3 (itens 46, a sombra do
  estádio de dia, e 47, a torcida que reage em onda no gol e na chance) ENTREGUE no PR #654 (26/11); F1 (a forma da cabeça e o
  rosto v3 dos rostos reais) e o item 131 (o cabelo 3D) ENTREGUES no PR #656 (28/11); o rosto "copia e cola" (F1, v4) no PR
  #658 (29/11); o rosto vivo (Etapa 5.3, fase 1 do "100% mais realismo": o tecido mole, o piscar, o olhar, a boca e a mola do
  cabelo) no PR #659 (29/11); a pele dos closes (Etapa 5.4, fase 2: a luz da pele, o relevo da cabeça, o suor e o item 49) no PR
  #661 (30/11); o mocap da locomoção (fase 3a: os itens 50 e 51) no PR #662 (30/11); a fase 3b (os itens 52 e 53: os clipes nas cenas e a pose
  estendida) no PR #663 (30/11); a altura e o peso reais (item 132, no TM) no PR #665 (30/11); a altura e o físico de cada
  jogador no desenho (item 133) no PR #666 (30/11); as manchas e as cores dos rostos (item
  134) no PR #668 (30/11); as fotos melhores dos rostos (item 135) no PR #669 (01/12); o Estádio Total Match (item 141), o lote 2
  dos estádios (item 55) e os rostos da Premier League (item 54) no PR #676 (10/12); os cantos parciais (item 142) e o lote 3 dos
  estádios no PR #679 (11/12); os rostos da La Liga no PR #680 (11/12); as escolhas em `golaco/FILA.md` "Depende do dono" 27, 28, 30,
  31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 55, 56, 57, 59 e 60.
  **Dono, 01/12: "B e E, depois G, e o resto"** (o Amigo Oculto e o Hub da Família saíram: "não são usados", PRs #655 e #108
  fechados) — a ordem em vigor: as categorias B (correções e regras) e E (equilíbrio) em paralelo, depois a G (o 3D no lugar
  da simulação), depois A, F, H e I. Feito no PR #670 (01/12): as REGRAS da B (itens 57, 11, 74, 127, 73 e 78), as correções curtas e os testes da B
  (itens 8, 9, 10, 71, 72, 108, 81, 101, 113, 115 e 128); o que espera o dono no "Depende do dono" 44. A G começou junto com a E
  (dono: "o resto" depois): a G2 (itens 38–41) no PR #671 (01/12); a G1 (36 e 37, a prorrogação e os pênaltis no 3D) no PR #672: a G
  FEITA (01/12). A E1 (itens 26 e 27, o volume de ataque e os gols) no PR #673; a E2/E3 (itens 75 e 28) em andamento. Do "resto":
  a A (item 7) e da F a câmera (85, 86, 88–91) e as telas (82, 83, 94, 96, 97, 103–105, 110) no PR #674 (02/12), junto com a H (42,
  43 e 98: o sinal, o convite e a pausa do online; 44: a volta depois de recarregar; TM v396), a I (48: os fotógrafos atrás do gol)
  e os miúdos (119, 123, 137–140). Em andamento: o lote 2 dos estádios (item 55) e os rostos da Premier League (item 54).
  **Dono, 25/10 (depois do D4): "escolhe tudo filho"** — a categoria D segue até o fim (D5–D8: itens 22–25) e as escolhas
  dentro dela são minhas; no item 19 a meta passou a ser a de CHEGADA (arrancada do bloco armado na área ≤ 25%, no
  `teste-defesa-corrida`), com a velocidade do defensor do corredor só informativa. **D5 (item 22, o vai e volta)**: na partida,
  IA × IA e contra a pessoa (o treino bit a bit igual): a espera da volta com folga e quieta, a virada em arco abaixo de 2,5 m/s,
  a virada parada (`IA.viraParado`) e o modo firme na retomada do apoio — quem marca a ≤ 12 m da bola, a volta do impedido e a
  bola na mão do goleiro como antes (com tudo valendo para eles, a pressão caía 2–3 pontos, o impedimento ia a 32% e a "bola na
  mão" a 18%); o `teste-movimento --modo partida` entrou no CI (vai e volta 8,3 → 7,2). O impedimento caiu 1,16 → 0,99 por
  partida (a virada parada e o arco atrasam a linha que sobe): a correção, a linha que SOBE vira na hora (`TATICA.linhaSobe`,
  1,19 e gols 1,82 → 1,88 no painel de 144), entra no D6 — no CI ela trocou de novo os estados dos testes (7 metas de amostra e
  de cena), e o D6 os troca de novo: corrigir uma vez só. **D6 (item 23, a forma)**: a linha que sobe na hora, a linha que
  segura (`defesaPaga` 8 e `defesaPaga2` 6: o meio aperta e cobre), a cobertura do volante (`TATICA.volanteCobre`) e a
  recomposição com 8 m (sprint com 6) — 24 sementes: atrás da bola no 1º terço 3,8 → 4,2 (meta nova por terço contra os 4 times
  da Metrica), altura por faixa 2,7 → 2,1 m, linha de 4 no 1º terço 6,9 → 5,1 m (≤ 5: falta 0,1; o teste segue no etapa3).
  Lição: o `teste-forma` com 8 sementes oscila ±0,5 no 1º terço entre conjuntos de sementes — decidir com 24. **D7 (item 24, o
  apoio)**: MEDIDO, sem mudança na lógica — o "à frente" (20,1%, meta 30–45) depende de QUEM conduz no campo de lá (real: zaga e
  laterais 28% a +12,5 m; jogo 4%) e anda com o volume de ataque (item 26); 14 variantes, só a devolução valorizada chegou a
  27–28%, com a posse estéril (0,88 gol, 4 chutes); `tools/apoio-faixa.mjs` × `tools/pesquisa/apoio_metrica.py`,
  `PESQUISA-CATEGORIA-D.md` §9. Lição: mudança de forma ou de apoio que não muda QUEM conduz não move o "à frente"; medir o
  painel junto (o "à frente" sobe fácil com a posse estéril). **D8 (item 25, a intensidade)**: MEDIDO, sem mudança na lógica —
  a conta do teste na Metrica (`tools/pesquisa/intensidade_metrica.py`) dá 207 m/min nos lances rápidos (p90 das janelas de
  15 min 233: a meta passa a 180–235); o jogo faz 282 (IA × IA) e ~250–300 contra a pessoa; baixar é decisão do dono (FILA
  "Depende do dono" 9a). Lições: a triagem do movimento com `--set` em 32–40 sementes (~80 s com 4 processos) bate com
  o teste; decidir com ela e conferir nas 5 rodadas de 8. Mudança IA × IA: ler o painel do CI e repetir com OUTRAS sementes
  (`--sem0 3001`) antes de concluir — gols e gols de fora caíram numa amostra e empataram na outra (sorteio), o impedimento
  caiu nas duas (real; achado desligando uma peça por vez com `--set`). As amostras pequenas dos testes que reprovam depois da
  mudança: medir base × PR com 4× a amostra; se empatam, a meta passa a reprovar quando a contagem prova (binomial/Poisson,
  p < 5%) e a amostra cresce o que o CI aguenta; as cenas de estados novos (cartão, substituição) são defeitos de verdade.
- **Pedidos do dono de 05/11 (print da pausa no PC)** — ENTREGUES no PR #621 (FILA 125 e 126; escolhas no "Depende do dono"
  25): (125) "fontes tem que ser mais legais, o campinho um pouco maior, tem que ser mais legal, e não é só aí" — o sistema
  tipográfico do 3D (ver "Sistema tipográfico" abaixo), a pausa com o campinho ~1,5× maior no PC e as outras telas; (126) "a foto
  com o nome tem que ser mais embaixo e menor, no canto inferior" — o cartão do autor embaixo à DIREITA (no celular, logo acima
  do "Pular"), ~4× menor no PC e ~2× no celular.
- **Modo Leilão (dono, 14/11)**: "consegue criar um modo de leilão? com os jogadores da liga escolhida?". Respostas dele:
  com AMIGOS ONLINE; depois do leilão, "leilão e mata a mata, nas configurações pré jogo eles escolhem ou jogar ou simular"
  (a tela antes do jogo do 3D); lances de cada um em +1, +5, +10 ou Tudo, todos começam com R$ 100 (dinheiro do jogo);
  "pode começar agora". Regras: sala SÓ PRIVADA (código/convite, o dono aceita quem entra), sem chat, sem estranhos; as
  fotos que ele mandou (site de terceiros) dão só a mecânica — NÃO copiar o nome, a arte nem o visual do site de
  referência; a cara é a do TM (verde e preto, Inter, ícones `TM.ic`, sem emoji, modo claro, "nada sobre nada"); nada de
  Pix, doação nem Total Coins; testes nunca com o Firebase de verdade; modo novo em "Mais modos". Branch `claude/leilao`
  (o item 45 do golaco segue pausado em outro branch); plano em `legacy-total-match/PLANO-LEILAO.md` (6 PRs, ~111 h; as
  decisões dele na seção 7, aplicadas com a recomendada; o que o código pediu de diferente na seção 8). **PR 1 ENTREGUE**
  (#640; TM v382): o leilão inteiro contra 1 a 7 bots num aparelho e a escalação. **PR 2 ENTREGUE** (#641; TM v383): COM
  OS AMIGOS ONLINE — a sala privada por código ou link (o dono aceita cada pedido), o Saguão e o leilão ao vivo no
  Firebase do TM (`leiloes/{CÓDIGO}`). **PR 3 ENTREGUE** (#642; TM v384): O CAMPEONATO, no treino e
  online, com os jogos SIMULADOS — Mata-mata (o padrão; gol de ouro e pênaltis), Pontos corridos (turno e returno,
  3/1/0) e Pontos + mata-mata (até 4 técnicos, a final; de 5 a 8, as semifinais), escolhido na Criar sala ou no Saguão
  com a duração estimada; o "Simular partida" do seu jogo contra um bot (o prazo de 2 min, que só corre com você na
  sala), o "Ver o jogo" no 2D sem pausa, "Simular os pendentes" do dono, a tabela, a chave, a artilharia e o fim (o
  campeão, a classificação, o artilheiro e o melhor time). **PR 4 PRONTO** (branch `claude/leilao`; TM v385): OS SEUS
  JOGOS CONTRA OS BOTS EM 3D — o "Jogar" do Seu jogo abre a tela antes do jogo do 3D (Jogar partida ou Simular partida),
  com a duração e a dificuldade da SALA (escolhidas na Criar sala ou no Saguão; padrão 4 min e Normal) travadas; o
  resultado é gravado antes de o 2D mostrar (já no apito final do 3D, antes da cena do pós-jogo); o 3D que fecha sem
  resultado vira W.O. depois do prazo (ou na hora, com o "Aceitar o W.O. agora"), o que nem abriu, o simulado; com
  "Sempre simular" ou sem WebGL 2, o simulado direto. Salas criadas antes do PR 4 (regras 1) seguem valendo, sem o Jogar.
  **PR 5 PRONTO** (branch `leilao-pr5`; a versão sobe no PR): VOCÊ CONTRA UM AMIGO EM 3D AO VIVO — no Seu jogo contra um amigo,
  o "Jogar" para os dois (o 1º toque chama o outro, só com ele na sala); com os dois, os aparelhos se ligam direto (o Online 3D,
  pela MESMA sessão de partida da sala do Online 3D: `TM.online3d.confronto`) e abre a tela antes do jogo do 3D com "Pronto" e
  o "Simular partida" novo (qualquer um escolhe e os dois saem com o simulado; depois do Pronto, só o do outro). Perde por W.O.
  quem estava na sala e não tocou em Jogar em 2 min (fora dela: o simulado; o chamado aparece em qualquer aba da sala, com o
  Jogar e um selo no Campeonato) ou quem toca em "Sair da partida" com o 3D aberto; a ligação que não dá OU CAI no meio (sem
  TURN, comum no 4G) vira o simulado (revisão do PR 5: PLANO §8 "A revisão do PR 5"); o resultado é gravado uma vez, por
  qualquer um dos dois aparelhos (nada no ranking nem no h2h). Salas criadas antes (regras 1 a 3) seguem com o jogo contra amigo simulado ao
  abrir a rodada. **PR 6 PRONTO** (branch `leilao-pr6`; a versão sobe no PR): AS NOTAS ESCONDIDAS ("leilão no olho") — na Criar
  sala e no Saguão (o dono) o "Overall: À mostra · Escondido" (padrão à mostra; mudar zera os Pronto; o resumo e a etiqueta
  "Overall escondido"); escondido, nenhuma nota nem o que a entregue (a média, a soma, os atributos, a fala da região ao vivo, a
  ordem da fila e das vagas/camisas; o "−1/−2" de fora da função fica: vem da posição) do leilão ao fim do campeonato,
  também no 3D (a tela antes do jogo e o Editar time sem nota nem o GERAL), e os bots dão
  lance pela "nota percebida" (a nota ± 3, a mesma em todo aparelho); as notas aparecem SÓ NO FIM DO CAMPEONATO (decisão 13, a
  recomendada; a alternativa, a cada partida, numa constante) com quem comprou melhor (a nota de cada compra contra a que o
  preço pagava na sala) e o time de cada técnico com as notas. Salas de antes (regras 1 a 4) ficam à mostra.
  Detalhes técnicos na seção TOTAL MATCH ("Modo Leilão"). A avisar ao dono: no máximo 3 treinos
  guardados no aparelho (o 4º tira o mais antigo); o bloco `.validate` OPCIONAL do Firebase
  (`legacy-total-match/firebase/LEIA-ME-leilao.md`; as regras de hoje não mudaram); quem some no campeonato não é
  simulado pelo prazo sozinho (os jogos dele esperam até ele voltar ou o dono tocar em "Simular os pendentes"; com o dono
  fora há mais de 5 min, qualquer técnico presente tem o botão — escolha minha); a
  pergunta do plano grátis (Spark): um leilão de 8 técnicos baixa ~1,0–1,1 MB por página com 104 lotes (~9 MB no total; com os
  160 lotes de 15/11, ~2,1 MB por página e ~17 MB a sala) e o
  campeonato soma ~30 KB no mata-mata e ~0,5 MB nos pontos corridos com 8 (no pior caso ~12,5 MB a sala de 8).
- **Pedidos do dono de 17/10:** ENTREGUES (1) o NOME do jogador com a bola (`main.js marcarCondutor` → `hud.js nomeCanto`,
  exceção pedida à "sem narração"; desde os itens 59 e 60 (23/10; #598) no `#hud`, nos CANTOS de baixo pelo time do placar — contrato
  "Faixa de baixo") e (2) os overalls da tela iguais aos do TM (`elenco.js
  notaExibida`: a ficha do TM leva `ovrTM`; o jogo continua com o nível comprimido e os atributos). **FILA (dono: "o 3 e 4
  fica pra dps"):** (3) o campinho da escalação do jogo EM PÉ (retrato), não deitado (`escalacao-tela.js`) — ENTREGUE (item 29, PR #614); (4) a cena de
  substituição no online — ENTREGUE (item 30, PR #622; contrato "Online 1×1"): vale a opção do ANFITRIÃO nos dois aparelhos
  (pelo controle 'opcoes', não pelo pedido: o TM não mudou), cada aparelho segura só a SUA simulação na cena e o "Pular"
  pula só a sua; quem acaba antes espera com "{nome} ainda está vendo a cena" (sem o selo e sem W.O.); a troca do outro abre
  a cena no mesmo tick nos dois (escolhas: FILA "Depende do dono" 26). Também a escalação
  editada no TM antes do jogo agora vale no 3D (v374: formação do lado certo jogando fora, posições arrastadas pelo
  `TM.comp.fieldSlot`, sem o montador automático por cima da do usuário).
  **Mais para a fila (dono, 17/10: "coloca na lista para depois com limite"):** (5) o goleiro ESPALMA bola alta (hoje
  só rasteira e meia altura; `goleiro.js`/`anim.js` mergulho, `maoAlcanca`, `teste-mergulho`); (6) na cena de comemoração,
  a FOTO do autor com o número e o nome (`comemoracao.js` + a tela; a foto vem do pedido do TM) — ENTREGUE (item 31 da FILA,
  #615; ver "Cartão do autor" em "Comemoração do gol" abaixo); (7) o placar com mais a
  cara do Total Match, um pouco MAIOR e o relógio com os SEGUNDOS além dos minutos — ENTREGUE (item 32 da FILA, #599;
  ver "Placar de TV" abaixo).
  **Ainda para a fila (dono, 17/10: "isso tudo pra depois"):** (8) "A IA NÃO CORRE, NEM PRA DEFENDER, NEM PRA ATACAR, tem
  que ser mais difícil" — 1ª parte (21/10): medido com `tools/medir-corrida.mjs` (fases, contra o
  humano roteirizado de `tools/lib/humano-roteiro.mjs`: agressivo/conduz/calmo/passivo). A IA adversária DEFENDE forte
  (1º defensor a ~1,5–2 m do humano, ~1,6–2,7 botes/min, o humano fica ~1–2 s com a bola) e recompõe a ~6 m/s; o que não
  corria era o ATAQUE: a subida com a jogada estava desligada (`IA_ATAQUE.sobeCorrendo` 1000) — religada com histerese e
  só com o ataque progredindo, só no time da IA CONTRA uma pessoa jogando de verdade (`m.humanos` do outro lado sem
  `m.iaJoga`) e só quem está a > `sobeLonge` 12 m do condutor (`IA.modos.sobe`, corrida firme sem sprint): a IA atacando
  contra o humano 159 → ~177 m/min, corridas à frente da bola 0,44 → 0,59 por instante. A partida IA × IA (a demo, o
  painel, o Simular o resto) fica BIT A BIT igual (`hash-partida --ref`: demo IGUAL) — valendo também nela, cada rodada
  do CI reprovava outros testes de eventos raros (substituição, comemoração, treinadores, cabeceio, não passa da bola);
  subindo os companheiros do humano, a arrancada trotando dele chegava à área em 11% (teste-defesa-corrida); subindo os de
  perto do condutor, o chamado da PRESSÃO chegava menos (teste-pressao-humano M2 66 → 59%). Lição: mudança de IA que
  vale na IA × IA mexe em todas as partidas dos testes; quando o pedido é sobre o jogo contra a pessoa, ligar só nele. Testado e NÃO entrou (medido): condução mais rápida (correrLivre/correrAte/magConduz)
  e mais corridas nas costas (recarga/max/vCondutor) — pouco ganho e vai-e-volta 8,3 → 9,8–10,4/min. Era PENDENTE: os
  COMPANHEIROS do humano quase não apertavam (FEITO no D4, PR #536: o controlado fora do 1º/2º homem, a linha de engajamento
  dos companheiros a 72 m, a cobertura a 5 m e a chegada a 5 m/s²; `teste-ia-corre` C1 6,85 → 6,00 m, C2 36 → 42%; a linha da IA contra a pessoa 67 → 69 m pelo PPDA; antes: 1º a ~7,5–8 m do condutor, 0,1–0,2 bote/min com o humano parado) — o
  controlado é o 1º homem quando está perto, `semAtropelar` vale para o time todo do humano e a IA com a bola toca em
  < 0,5 s; excluir o controlado do 1º/2º homem não mudou (medido). **Categoria D, D2 (24/10; a IA ATACA correndo, itens 67
  e 21; `PESQUISA-CATEGORIA-D.md`, contrato "A IA contra a pessoa"):** o portão virou função (`tatica.js contraPessoa`/
  `timeDaPessoa`, pela `pessoaJoga`: sem marca da IA na entrada do lado da pessoa — `m.iaNaEntrada` do `sim.js`, `ia` OU
  `iaCobra` — e o travado do TM não expulso) e as constantes só contra a pessoa moram em `config.js IA_PESSOA` (juntadas por
  cima na carga: `UTIL_P`, `CORR_P`, `SUAVE_APOIO_P`). Em volume a IA já corria mais que o real (188 × 140 m/min, Metrica):
  REDISTRIBUIR, nunca somar. O condutor avalia a condução onde chega, conduz trotando (CORRER só com 14 m livres) e lê o
  adversário 0,12 s à frente no risco (`manterAntecipa`: só no agora ele conduzia para dentro do bote, roubadas no pé +25%;
  com 0,1 s os pênaltis da IA no 'dribla' do teste-faltas-sentido iam a 0,64 por partida, meta ≤ 0,6; com 0,15 e 0,2 s o
  teste-nao-passa do CI reprovava por casos do time da pessoa — mudança contra a pessoa embaralha todas as partidas com o
  roteiro: decidir com amostra grande e conferir depois as sementes fixas do CI),
  o apoio curto vai em corrida firme (`IA.modos.apoia`), longe da bola o apoio anda e a subida é só a ≤ 20 m dela, as
  corridas nas costas são dos centroavantes e terminam DENTRO da área. Régua `tools/lib/corrida-medidas.mjs` +
  `teste-ia-corre` (padrão; P — o portão —, A e V valendo, M e C informativas até o D3/D4; ± por bootstrap estratificado
  por roteiro): condutor 7,6 → 11,8 km/h, posse 0,50 → 0,83 s, o apoio perto com o condutor conduzindo andando 43 → 26%
  (real 33), corridas à área 3,7 → 24%, chutes da área 60 → 78% (o "≥ 55%" do plano a main já cumpria: meta ≥ 70),
  roubadas no pé 2,42 → 2,33/min (teto base + 15%), volume 182 → 171 m/min, vai e volta 5,95 → 4,74. Contra a pessoa o
  condutor já conduzindo vira no máximo 0,6 rad por decisão e não usa a condução curta (o MOD girava o corpo em volta da bola
  a ~3 m/s: teste-nao-passa 0,60 → 0,33); o chamado da PRESSÃO desvia com 0,45 m de folga (M8 4,8 → 2,8: trombava nos
  próprios companheiros que continham o condutor) e o M2 conta os casos ao alcance em 1,5 s (≤ 8,5 m; com a IA ficando com
  a bola, os longos viraram de 9–12 m — a amostra passou a medir a distância, não a PRESSÃO). Lições: a resposta do peso da
  condução é em DEGRAU (0,95 → posse 0,60 s; 1,0 → 1,1 s) e o ritmo vem do `magConduz`; com meias e pontas correndo até a
  área o meio voltava mais devagar na perda (teste-transicao `--humano` 6,1 → 5,4 m/s; o `urgente` não resolve, é física:
  quem está em disparada para lá freia antes); uma chave nova num objeto juntado por cima (`dist`) sobrescreveu a do ponto
  calmo e deu NaN — nome de chave novo nunca repete o de quem ele cobre, e o mesmo vale para campo novo no MUNDO (`m.iaMarca`
  já era o cache da marcação do `ia.js`: escrever nele mudou a partida contra a pessoa — procurar o nome antes); o portão
  que só lia o `m.iaJoga` (só a marca `ia`) ligava nas cobranças da demo do Node (`iaCobra`), na página `?demo=1` e com o
  travado do TM expulso — com o `iaNaEntrada` a página é IA × IA (também para a subida do #500); medida "perto da bola" sem
  tirar o dono mede o condutor (a do apoio passava com o apoio curto desligado: o A6b, com o condutor conduzindo, separa);
  premissa de semente de teste de navegador vira condição do próprio lance (V11 do `teste-replay-paradas-tela`: o lance onde
  a bola estava; F7 do `teste-cenas-tela`: o botão pela lista do guardador). **Categoria D, D3 (25/10; a IA MARCA correndo,
  itens 67-defesa, 19 e 20; `PESQUISA-CATEGORIA-D.md` §6, contrato "D3"):** só contra a pessoa (`IA_PESSOA` D3; `SUAVE_MARCA_P`,
  `RECOMP_P`, `CORRIDA_P` no `ia-tatica.js`; `UTIL_P.passeAntecipa` no `ia-ataque.js`), REDISTRIBUINDO — o volume dos 5 s depois
  da perda já estava no teto (229,7 m/min; Jerome 2024, p90 ~230): quem marca a até 33 m da bola sem o teto do trote (d / 7,
  sprint além de 9 m, sem o arranque calmo, a espera da volta [12 m, 1,3 s]); o da zona do meio/frente a ≤ 12 m do condutor
  ENCURTA (0,3 do caminho até 4 m dele) só na janela de um gatilho de pressão e com ele abaixo de 4 m/s (sempre ligado, subia
  no condutor que arrancava: faltas da IA 1,96 → 2,67); a Média engaja a 67 m (78 dava agressão 86%; 68, PPDA 8,0 num conjunto de sementes); a
  recomposição vira em ARCO (pedido > 100° a > 3 m/s: o rumo a 0,95 rad com o CORRER — acima de 112° o passoCorpo para antes
  de virar) e, a mais de 16 m da bola, volta a 0,75 sem sprint (paga o volume) — menos o MEIO que ficou à frente da bola (com o
  "longe" valendo para ele, o recuo do meio do `teste-transicao --humano` caía de 6,1 a 4,0 m/s); o bloco do corredor sprinta
  com 4 m de atraso; o PASSE e a ENFIADA da IA contra a pessoa leem cada adversário também onde ele estará em 0,5 s (o passe
  sai depois da carga do botão: a roubada desfeita do `teste-defesa-corrida` era o passe decidido no tick da roubada e solto
  ~0,5 s depois na corrida de volta da pessoa — 6,6% desses passes na main, 14% com a marcação nova, ~10% com a leitura;
  Spearman 2018). `teste-ia-corre` seção M (a lógica INSTRUMENTADA: `copiaInstrumentada` grava a distância ao ponto do
  `para()`; CI com 8 sementes; as metas do D3 com * reprovam só além de 2 ±): aproximação do 1º homem a 4–12 m 2,4 → 6,6 km/h
  (real 7,4–7,5), "longe e devagar" 31 → 16%, perda 229,7 → 232,0 m/min (dentro do ±; 229,7 na 2ª rodada), total 171 → 165,
  vai e volta 4,74 → 4,32; `teste-pressao --humano` (padrão; a pessoa "espelho" = a decisão da IA sem a marca `ia`, 48 partidas): PPDA 11,9 →
  9,4 (12,5 → 8,5 nas sementes 1001–1048), agressão 72 → 74% (≤ 78), retomada 36 → 40%. NÃO entrou (medido): o sprint mais cedo da recomposição e a frente
  sprintando (o "longe e devagar" dela é a ACELERAÇÃO do começo: 95% nos primeiros 0,75 s), a cobertura do 2º homem a 6 m
  pelo modo pressa, o condutor rápido a 6,3 m/s contra a pessoa (vai e volta e roubadas sofridas reprovavam), quem o condutor
  rápido já passou recompondo em disparada (derrubava o defensor do corredor de 3,8 a 2,6 m/s). PENDENTE: o defensor do
  corredor (3,90 → 3,38 m/s, meta 5 — o recuo começa ~0,8 s antes, a física dá ~4,8), a recomposição "longe e devagar" ≤ 15%
  (22%) e o 2º/3º homem (7,4/12,3 m; o 2º marcador real fica a 9,6 m). Lições: as medidas da marcação mudam entre calibrações
  vizinhas mais que o ± (PPDA 8,4 × 10,8 com o encurtar 0,30 × 0,35; o gol por chute nas arrancadas de 0 a 26%; a roubada
  desfeita 4–9%; o defensor do corredor 2,0–4,7 m/s) — 24–48 partidas, metas que reprovam quando PROVAM (2 ± ou binomial); um
  guarda que sobe em toda calibração tem MECANISMO: rastrear o lance tick a tick antes de calibrar (a desfeita era o passe na
  corrida de volta); contra os roteiros o PPDA da IA não se mede (eles quase não passam): o espelho; com a base no teto de
  uma guarda de volume, todo ganho perto da bola tem de ser pago longe dela; (9)
  editar o TEMPO de jogo e a DIFICULDADE (na pausa/antes do jogo e vindo do TM pelo pedido) — FEITO no item 33 (05/11): 3–10 min
  por tempo (`partida.js mudarDuracao` mantém o relógio) e Fácil/Normal/Difícil/Lenda SÓ contra a pessoa (`tatica.js
  nivelContra`, `config.js DIFICULDADE`; o Normal é o jogo de hoje bit a bit, `m.dificuldade` ausente e fora do hash); pausa →
  "Modo de jogo" (no TM "Partida e cenas"), a tela antes do jogo e o pedido do TM v377 (contrato "Tempo de jogo e
  dificuldade"; `teste-dificuldade`). Revisão: calibrada pelo RESULTADO — gols da IA 0,65 / 0,89 / 1,07 / 1,20 por partida
  contra os roteiros (antes 0,83 / 0,89 / 0,95 / 0,94). Lição: dificuldade se calibra pelos gols e pelo xG, não pelos
  substitutos (botes, chutes) — subir a vontade de chutar de longe dava MAIS chutes e MENOS gols; (10) botão de CARRINHO
  (dividida deslizando; falta/cartão pela Regra 12 em `faltas.js`; cabe no orçamento de HUD do celular) — FEITO no item 34
  (#597; "Carrinho (item 34)" na seção do GOLAÇO NOVO); (11) clássico mais
  PEGADO: mais faltas pela AGRESSIVIDADE dos jogadores (bote mais forte, mais contato), não pelo árbitro (o pedido do TM
  já traz `partida.classico`).
- Tudo em **português do Brasil**: textos da interface, comentários e mensagens de commit.
- Sempre mandar o **link do jogo/app** (GitHub Pages) fora do artifact. **Prints: NÃO mandar mais ao dono** (12/10: "esquece os
  print"); os testes de navegador continuam conferindo a tela, só não se enviam as imagens. Ritmo: uma máquina com várias frentes
  em paralelo, sem abrir sessões extras na nuvem (dono, 12/10: "pode ficar fazendo do jeito que tá").
- Testar antes de avançar; corrigir todo bug encontrado.
- Fluxo de entrega: branch → PR → merge na `main` (o link só atualiza depois do merge).
- Times, jogadores, marcas e anúncios dos jogos são **fictícios** (nada licenciado).
- **Falar sempre em português**, inclusive nas mensagens de andamento.
- **Sempre pesquisar melhorias** (sites, artigos, GDC, docs do three.js) antes de mexer em
  jogabilidade/animação/gráficos, citar o que foi aproveitado e **medir antes e depois**
  (clipes em `futebol3d/tools/clip.mjs`, números com as ferramentas `*-dbg.mjs`).
- Pontos que o dono já apontou e precisam de atenção contínua: condução de bola natural
  (nada robótico), animação/comemoração do gol, movimentação dos jogadores.
- Fila de tarefas: **só começar uma tarefa nova depois de terminar a atual** (anotar aqui as novas).
  Fila atual (GOLAÇO): condução natural → animação do gol → escalação no campinho com fotos
  → sombras/gráficos de dia + rostos/texturas + torcida fervorosa → **fotógrafos atrás do gol
  (hoje péssimos)** → **torcida vibrando de verdade** (pular, braços, ondas no gol/chance)
  → **cantos de torcida ao fundo** o jogo todo → **animação por captura de movimento (mocap)**
  (modelos com esqueleto + animações reais CMU/Mixamo; aprovado pelo dono, fim da fila).
- **Entrega em lote** (pedido do dono): fazer a fila inteira e só entregar (PR + merge + link)
  quando tudo estiver pronto; nas mensagens de andamento, só estimativa.
- **Urgente:** melhora extrema dos gráficos no celular (qualidade baixa/média) — ENTREGUE no PR #639 (20/11; item 45 da FILA); falta
  o minuto do dono com `?perf=1` num celular de verdade ("Depende do dono" 30).
- **Jogador tem que ser um modelo humano 3D realista inteiro** (corpo e cabeça com formato de
  verdade, esqueleto, mocap). Nada de foto "colada" em cabeça/corpo de peças geométricas — o dono
  achou péssimo. O rosto é a pele da cabeça do modelo (UV), não um adesivo.
- Rostos: escolhido **retrato por IA de pessoa fictícia** projetado na cabeça 3D (opção B);
  **textura com foto, nada desenhado por código** (o dono não quer rosto procedural).
- **Sempre dar estimativa de tempo** ao começar uma tarefa e **atualizá-la** a cada
  mensagem de andamento (ex.: "faltam ~40 min").
- **Fila nova (08/10, depois da Fase 3 da auditoria):** análise da movimentação (FEITA e enviada: plano em 6 etapas —
  corpo com peso, toque planejado no giro, pé plantado no mundo + inercialização, clipes de partida/parada/pivô, IA sem
  vai-e-volta, intensidade); botão GOLEIRO, bolas paradas, bola na mão, disputa pelo alto, divididas, troca de jogador,
  goleiro na bissetriz, intensidade dos dois times e condução organizada (ENTREGUES em 09/10 num PR só; o dono escolheu a
  versão REALISTA, sem vídeos, e o merge com o equilíbrio passando na média mas não em toda rodada) → **agora:** volume
  de ataque na área (abaixo) → vai-e-volta da condução da IA → giro com bola natural e condução mais no pé (etapas 1–2
  da análise) → Fase 4 (começando por rosto × corpo: mesmo tom, sem emenda) → Fase 5.
  Estado entregue (144 partidas, `tools/painel-equilibrio.mjs`): ~24 chutes, ~2,4 gols, 10% de conversão, passe 77%,
  escanteios 2,2, goleiro 67–69% (80–84% nos chutes de longe no alvo), 29% dos gols de fora da área; intensidade OK
  (largura ~39 m, meio–ataque ~13,5 m, marcador a ≤ 3 m ~45%). A versão publicada antes tinha ~1 gol por partida de
  saída de bola roubada no tiro de meta com o adversário dentro da área (defeito da Regra 16, corrigido;
  `tools/origem-chutes.mjs` separa esses lances); sem esses lances as duas versões empatam em gols. O teste de 24
  partidas reprova ~1/3 das rodadas (média ~2,45, piso 2,3) e o goleiro de 6 a 16,5 m oscila 45–73% entre rodadas de 36
  partidas (meta ≥ 55%). Próximo PR — volume de ataque: com o goleiro na meta (≥ 66%), 2,6 gols pedem ~7,6+ chutes no
  alvo — falta volume de chance de verdade (e ~55% dos chutes ainda saem de 25 m ou mais). Pistas
  (rastro das decisões): no último terço quase todo passe fica negativo (bloco fechado = linha de passe "arriscada" no
  `laneRisk`) e o condutor dribla até perder no bote (~6 por partida) ou chutar; o cruzamento vira corte de cabeça; o
  passe para trás da linha de fundo quase nunca acha alvo. Ajuste só de peso não mudou o volume (testados: apoio por
  linha de passe, transição, corridas, passe "para quem finaliza", finalizar sob pressão). Medir com 144+ partidas
  (amostra de 48 varia ±0,25 gol).

## GOLAÇO NOVO (`golaco/`) — futebol 3D do zero (publicado em `/golaco/`)
Pedido completo do dono (09/10) guardado no histórico da sessão; resumo das regras que valem SEMPRE:
- Jogável antes de bonito: **controle de bola, passe e tática primeiro**; gráfico/animação/estádio depois e nunca
  podem piorar o que já funciona. **Sem recuo**: nenhuma entrega piora medida que já estava boa (mesma ferramenta,
  mesma amostra, comparar com a versão publicada).
- Toda mudança de jogabilidade tem teste que **reprova antes e passa depois**, com tabela antes → depois no PR.
  O GitHub Actions roda os testes (`golaco/tools/rodar-testes.mjs` + `teste-carga.mjs`) em todo PR
  (`.github/workflows/golaco-testes.yml`) e antes do deploy (`deploy-pages.yml`, job `testes-golaco`): reprovou,
  não publica. O deploy PULA a bateria quando `golaco/`, `legacy-total-match/` e o `golaco-testes.yml` estão iguais aos do
  último deploy aprovado (job `mudancas`; 26/10: mudança só no THE FLASH publicava em ~25 min, agora ~3). Quando a bateria roda, o job `rapido` publica o commit JÁ com o golaco que está no ar (o do último deploy aprovado) e o `deploy` publica de novo no fim (com o golaco novo se passou); a montagem do site mora em `.github/scripts/montar-site.sh`. **CI em partes** (15/10): o deploy chama o mesmo `golaco-testes.yml`, que roda os testes em Node em 4
  máquinas ao mesmo tempo (`rodar-testes.mjs --parte i --de 4`) e os de navegador em 3 (`rodar-navegador.mjs`; teste
  de navegador novo entra na lista DESSE arquivo, não no YAML), divididos pelo tempo de `tools/lib/tempos-ci.mjs`;
  o check do PR continua `testes` (só passa com todas as partes).
- **Pesquisar antes de mexer** (artigos, GDC, docs do three.js, dados reais) e dizer no PR o que aproveitou de cada
  fonte. Base da Etapa 1: `golaco/PESQUISA.md` (física da bola, biomecânica, passo fixo, jogos, three.js).
- Prints sempre com torcida e HUD ligados (torcida só existe a partir da Etapa 6): PC 1280×720 Alta e celular
  844×390 Média, dia e noite. Vídeo só quando o dono pedir (quadro a quadro, relógio controlado, 30 qps).
- Honestidade nos resultados (número, quanto faltou, proposta). Decisão de produto é do dono; o resto, decidir e seguir.
- **Etapa 5 (corpo realista, mocap, rostos) NÃO pode atrapalhar a jogabilidade** (dono, 12/10: "que as partes físicas
  não atrapalhem a jogabilidade do jogo"): o modelo humano e o mocap são DESENHO por cima da simulação (hash igual;
  `hash-igual`/`hash-partida` IGUAIS em todo PR da Etapa 5), e resposta (≤ 0,1 s), condução, recepção, giro e
  patinação medidos antes → depois com as mesmas ferramentas. O dono vai mandar um modelo de condução que quer no jogo
  (referência em vídeo/descrição): analisar, medir e propor antes de mexer na condução que ele já aprovou.
- Etapas: 1 base + controle de bola (seção 4 do pedido) → 2 passes (passe, enfiada ≥ 4 m à frente, lançamento,
  cruzamento, chute, domínio) → 3 11×11 e tática (formações, IA com/sem bola, troca, jogo aéreo ≥ 90% troca para
  quem disputa) → 4 goleiro, regras (IFAB), bolas paradas e equilíbrio (painel em Node, 144+ partidas) → 5 modelo
  humano realista + mocap + rostos por IA (UV) → 6 estádio, torcida, câmera, replay, comemoração → 7 celular, menus,
  modos e desempenho.
- Técnica: three.js **0.170.0** por importmap (jsdelivr), ES modules, sem build. Lógica (`js/*.js` exceto `entrada.js`,
  `main.js`, `hud.js`, as telas `editor-time.js`/`escalacao-tela.js`/`prejogo-tela.js`/`cenas-tela.js` e `js/render/`) **sem three.js nem DOM**. Passo fixo 1/60 s + desenho interpolado (`laco.js`).
  Aleatoriedade só por `rng.js` (sfc32 com semente no mundo); mesma semente = mesmo hash (`hashMundo`). Pose =
  função pura do estado (`anim.js`). Contratos em `golaco/CONTRATOS.md`, constantes em `golaco/js/config.js`.
  Coordenadas: x = comprimento (±52,5), z = largura (±34), y para cima, rumo h → (cos h, 0, sin h).
  Código que não desenha o 1º quadro entra sob demanda (import() + pré-carga ociosa; hoje o replay, o Editar time e a cena de
  substituição com a placa: `main.js` carregarSobDemanda, `config.js` SOB_DEMANDA); o teste-carga cobra a folga (≥ 400 KB até os 4 MB) e a lista.
- Condução (Etapa 1, `js/conducao.js`): sem ímã — o toque calcula a velocidade da bola pela MESMA conta da rolagem
  (`bola.js` velParaDistancia, exata) para chegar ao ponto do pé no próximo toque, prevendo o próprio corpo com a
  mesma função de locomoção (`jogador.js` passoCorpo). Toque sincronizado com a passada (pé de apoio no chão), um
  por passada correndo, a cada passo na condução curta/proteção/freada forte; checagem de ultrapassagem (o corpo
  nunca passa por cima da bola) e de folga máxima (≤ 0,8 m); corte = a bola sai na linha do analógico (±20°) com o
  corpo segurando o rumo até o toque; domínio pela linha do analógico com erro por atributo/velocidade/pressão;
  proteção = o corpo gira em volta da bola, de costas para o marcador.
  **Condução curta** (dono, 12/10: "em tese é uma condução mais curtinha, com a bola mais no pé"; `golaco/conducao-curta`):
  só o RITMO muda — passos entre toques pela velocidade (`CONDUCAO.passosPorToque`: 1 até 3,5 m/s, 1,5 a 5,6, 2 na
  disparada; 1 e 2 alternados sem rng; guardas: domínio, inversão, freada, analógico > `angRitmo`, passe/chute
  carregando); gesto do analógico no tick do toque espera 1 tick ou sai toque de FREIO (`saltoTick`); o toque não
  manda a bola na placa; a chuteira para na superfície da bola (só o desenho: `pe.ox/oz`, hash igual). Trote 1,49 →
  2,88 toques/s e 1,98 → 0,99 m; corrida 3,0 → 2,2 m por toque; bola–corpo trote 0,48 → 0,42 m (IA 0,67 → 0,588 em 6 partidas, 0,584 em 96: meta ≤ 0,59 com 48 partidas desde 28/10; a corrida ≤ 0,60 desde o #673, decisão do dono de 02/12 — FILA "Depende do dono" 9b);
  chuteira dentro da bola 61 → 46%; metas PENDENTE do `teste-conducao --estrito` que passaram a valer: bola–pé no trote
  p5–p95 0,02–0,67 → 0,40–0,58 m e tornozelo p95 0,33 → 0,30 m (só a chuteira segue pendente).
  Teste `teste-conducao-curta` (CI; `--js`, `--ia 12`), casos novos no `teste-cortes` e `teste-perda --cauda 120`
  (antes do merge). Ajuste fino do dono: o 3,5 da tabela (trote "picotado"). Defesa recalibrada pela mesma régua
  (commit 8 da especificação; a bateria reprovava teste-parado, teste-partida, teste-movimento e teste-pressao-humano):
  distâncias da bola "colada/solta" × 0,87 e a bola ENCOSTADA no marcador com os dois andando juntos é disputada
  (`ACOES.boteIA.encostada/encostadaVrel`) — antes o condutor que empurrava a bola no marcador nunca a perdia.
  Contraprova (13/10): o main.js lê o analógico uma vez por quadro — a 30 qps o 2º passo do quadro vai marcado `repete`
  (a mesma leitura) e o toque que espera o gesto espera a próxima leitura NOVA (`j.leituraTick`); sem isso, no celular a
  30 qps o toque saía com a leitura do meio do gesto (giro de 180°: 2,5 m comum, 4,2 m no tick do toque; `teste-cortes`,
  entrada a 30 qps, ≤ 0,35 m). A 60 qps nada muda (hash-igual e hash-partida IGUAIS).
- Etapa 2 (`js/acoes.js`, `goleiro.js`, `ia.js`, `sessao.js` modo 'ataque'): botões carregam força e soltam pedido
  (`j.carga`/`j.pedido`, mira guardada em `j.mira`); toque de ação no pé livre; troca de controle SEMPRE por
  `assumirControle` (carga/pedido vão junto; TROCAR pela borda do time e nunca com a bola no pé). Números da
  pesquisa em `golaco/PESQUISA-ETAPA2.md` (StatsBomb: tempos de passe, logística de defesa do goleiro, cruzamento;
  biomecânica de chute, mergulho e cabeceio). Testes: `teste-passes`, `teste-chutes`, `teste-goleiro` (canhão de
  bolas ±10 pontos da logística), `teste-aereo`, `teste-treino` (treino com a IA não trava), `teste-recomeco`;
  `teste-patinacao` mede também o treino de ataque (10 jogadores). Pendências para o dono: corte de 90° a ~7 m/s em
  2–3 apoios (PESQUISA pede 3–5); tornozelo do pé que toca até a bola p95 0,33 m (meta ≤ 0,30, só `--estrito`; 0,30 com a condução curta);
  falta com curva chega a ~24 m/s aos 27 m (vídeo: 17–21).
- Correções depois da Etapa 2 (`ia.js`, `sim.js`, `jogador.js`, `goleiro.js`; constantes em `config.js` IA e PASSADA):
  goleiro do humano com a bola na mão repõe sozinho em 3 s (`GOLEIRO.esperaHumano`), TROCAR funciona com a bola na
  mão; recuo do próprio time não é chute (goleiro recebe sempre que alcança); IA sem a bola com ponto suavizado
  (9 m/s), histerese de parar/correr, marcação sem repetir + cobertura, pressão com histerese e mirando 0,7 s à
  frente do condutor (velocidade filtrada), freia na linha antes de inverter, olha a bola devagar (velocidade de
  lado ≤ 1,5 m/s); com a bola no goleiro o time abre (vagas a 25 m do gol, ninguém a < 12 m da linha); passo
  lateral sem cruzar as pernas (`pontoPouso` semCruzar, limitado para a perna não esticar). Testes:
  `teste-goleiro-trava` e `teste-movimento` (8 sementes; aceitam `--js <pasta>` para medir a publicada). Lição:
  amostra de 4 sementes engana na pressão (±6 pontos) — decidir com 8–12; e toda mudança no pouso do pé tem que
  passar no arrasto (pé plantado) em ~12 sementes do treino de ataque, não só nas 3 do `teste-patinacao`.
  Correções 2 (contraprova adversarial): ninguém pressiona o goleiro com a bola na mão (Regra 12.3; a
  reposição batia no adversário em ~49%); reposição automática sai para a frente, sem o analógico (laço
  com o analógico para o próprio gol); no recuo o controle só vai para o goleiro quando ele pega; encaixe e
  "pegou" dão o controle ao goleiro do humano (aviso "Bola na mão: PASSE ou LANÇAMENTO"); o CORRER da IA
  estava morto (`{...para(), botoes: extra}` sobrescrevia) — com ele a pressão voltou (marcador a ≤ 3 m
  ~55%); marcação calculada 1×/tick por time com vantagem de 3 m para o par atual; cobertura de lado; giro
  parado 14 para o humano e 8 só para a IA (`IA.giroParado`). Roubadas do treino (24 → ~13 por 3 min)
  caíram com o fim do amontoado e NÃO voltam com pressão de perto (medido: depende de 2–3 na bola);
  recuperar intensidade = tática da Etapa 3 (compactação perto da bola, pressão alta configurável).
- **Etapa 3 (11×11, tática, Editar time)** — plano e pesquisa em `golaco/PESQUISA-ETAPA3.md` e `CONTRATOS.md`. A página
  abre na partida Golaço FC × Ventania FC (2 tempos de 4 min, relógio 0'–90', intervalo com troca de lado); treinos em
  `?modo=ataque` / `?modo=conducao` e no menu. Módulos puros: `elenco.js` (46 jogadores fictícios, ids 1–23 e
  101–123), `formacoes.js` (6 formações, encaixe húngaro), `escalacao.js` (dois toques, validar/aplicar edição,
  substituição na próxima parada, 5 em 3 paradas), `partida.js` (relógio, saída, lateral com o pé, escanteio, tiro de
  meta pela mão — simplificados, regra completa na Etapa 4; parede de bola parada pela locomoção), `tatica.js`
  (`posicaoTatica`: a MESMA função na prévia da tela e na IA), `ia-tatica.js` (sem bola: bloco, linha alinhada,
  zona, 1º/2º homem, gatilhos, contrapressão), `ia-ataque.js` (apoios, corredores, corridas, impedimento como forma,
  condutor por utilidade com xT), `defesa.js` (CONTER/DIVIDIDA/PRESSÃO do humano), `troca.js` (troca no jogo aéreo
  ≥ 90%). DOM: `editor-time.js` + `css/editor.css`. Tudo novo só liga com `m.times`: o treino fica BIT A BIT igual
  (`tools/hash-igual.mjs` em todo merge; `tools/hash-partida.mjs` para otimizações da partida). Testes novos no
  padrão: teste-partida, teste-editor, teste-taticas, teste-defesa-humano, teste-aereo-troca (canhão e natural),
  teste-custo; navegador: teste-editor-tela (CI), teste-desempenho-celular (informativo). Grupo `etapa3`
  (`rodar-testes --etapa3`, fora do CI até passar 5×): teste-forma, teste-pressao, teste-movimento --modo partida,
  teste-apoio, teste-intensidade — reprovam por pouco (ver o PR da Etapa 3: chutes 9/partida, passe certo 90,7%,
  atrás da bola 7,1, linha de 4 no t1, retomada 47%, à frente 21,5%). Lições: medir defesa e ataque JUNTOS (cada
  parte calibrada sozinha reprovou na integração); parede/teleporte nunca move o corpo sem a passada (pé arrasta);
  `teste-custo` mede CPU do fio, não a parede (a fila do escalonador dava picos falsos de 265 ms).
- **Recepção e goleiro** (pedidos de 10/10; `PESQUISA-RECEPCAO-GOLEIRO.md`): o controlado com a bola vindo (passe para
  ele ou bola livre que ele alcança antes dos companheiros) tem o CORPO levado ao encontro da bola (assistência de
  recepção) e o analógico só decide o 1º toque (±20°, limitado correndo por `anguloEmbalado(v)`) — nunca se afasta da
  bola; chute passando perto não puxa o controlado. Erro do domínio por faixa de atributo (`CONDUCAO.dominioCraque/
  Fraco`; entre 55 e 70 igual ao de antes). Goleiro: mergulho/salto/defesa em pé desenhados em `anim.js` a partir de
  `j.mergulho` (centro ≤ 4,6 m/s de lado, perfil Hermite, nunca dentro do gol), a defesa sorteada só vale se a mão
  desenhada chega (`maoAlcanca`), espalmada para fora conferida pela física e sem voltar para a mão (`GOLEIRO.reagarra`),
  chute desviado relido (`m.desvio`). Constantes: `RECEPCAO`, `GOLEIRO.mergulho/espalmada/bolaMao/...`. Testes:
  `teste-recepcao` e `teste-mergulho` (padrão); `medir-controle.mjs` (informativo). O treino mudou de propósito:
  `hash-igual` contra a base nova usa `--ref <commit do merge>`.
- **IA intensa** (pedido de 10/10: "MAIS INTENSO, a ia não corre para trás"; `PESQUISA-ETAPA3.md` §16): na perda, quem
  ficou à frente da bola volta CORRENDO para trás dela pelo lado do gol (`TATICA.recomp`; sprint só com urgência), os
  mais perto fazem contrapressão (`IA_DEFESA.contrapressao.s`; hoje 0/3/5 s), o meio fica atrás da bola no próprio campo
  (`TATICA.meioAtras`), toda bola solta é disputada em disparada (`IA_DEFESA.livre.disputa` null), contra-ataque na
  retomada com a defesa deles desarrumada (`IA_ATAQUE.contra`), finalização de primeira (`IA_ATAQUE.primeira`). Vale
  para os companheiros do humano. Teste: `teste-transicao` (padrão; `--humano` contra o roteiro). Lição: a triagem
  com `--set` de constantes (32 partidas por variação, demo no time 0 como o `teste-intensidade`) achou que a queda
  de chutes era a soma de efeitos pequenos — medir 96 partidas antes de decidir. Tropeço (`jogador.js` passoPassada): o pé
  de apoio além de `PASSADA.alcanceMax` sai mesmo com o outro no ar (trombada que inverte o corpo; antes o quadril
  afundava e o pé arrastava) — muda o treino só em passos raros (hash-igual DIFERENTE a partir do passo ~4200).
- **Estádio, tela limpa e celular deitado** (pedidos de 10/10; primeira versão puxada da Etapa 6; `PESQUISA-ESTADIO.md`):
  rede que balança no shader (`render/rede-onda.js`, conta pura testada em Node e GPU = JS), câmera do gol no gol da
  partida (só cortes), "GOL!" SEM autor nem minuto escritos, torcida instanciada (`render/torcida.js`/`torcida-dados.js`,
  ânimo em `render/emocao.js`, 8/13/18 mil por qualidade) e som com gravações livres (`render/som.js`,
  `assets/sons/CREDITOS.md`; liga no 1º gesto; "Som da torcida" na pausa). **Sem narração na tela:** lance nenhum vira
  texto (hud.js `TEXTO_EVENTO` só tem avisos de comando); na partida o topo é placar + menu (painel
  "Conduzindo" só nos treinos; o minimapa embaixo no meio desde os itens 59 e 60). **Câmera do celular deitado** (`CAMERA.celular`, só com `pequena`; o PC não muda): TV
  mais baixa e mais longe (12,3 m a 46 m = 15°, o limite de cima da câmera principal da UEFA, 12–15°; × 1,06 desde o item 66:
  13,04 m a 48,76 m) — a torcida do
  outro lado entra no alto do quadro durante o jogo (40/40 instantes, mediana 11% da tela; antes 13/40) e o plano pela
  largura mantém o tamanho dos jogadores (36 → 38 px). **Celular só deitado:** em pé (com toque) a tela "Gire o celular" cobre tudo e o jogo
  para (`main.js` retratoBloqueado + `#girar`); janela estreita de PC continua jogando. O render nunca muda o hash
  (hash-igual IGUAL). Testes: `teste-rede`, `teste-torcida` (padrão), `teste-estadio` (navegador, CI; gol roteirizado
  por `tools/lib/gol-roteirizado.mjs`, sem depender de semente; item 10 = torcida durante o jogo no celular);
  `teste-controles`/`teste-editor-tela` conferem a tela de girar.
- **Câmera de TV que acompanha a bola e mostra a área** (item 66, dono 23/10: "a câmera não acompanha a bola e não dá pra ver a
  área completamente ... afastar muito pouco mais e centralizar mais"; PR #600, `PESQUISA-ESTADIO.md` §18, contrato "Câmera de
  TV (item 66)"): o foco da TV mora em `js/render/enquadramento.js` (PURO, fora do fecho; o `camera.js` aplica no three e o
  `teste-camera` usa as MESMAS funções, com a TV de antes lado a lado): a bola pesa 75% (no pé o condutor + metade do caminho,
  0,3 s à frente; no voo a queda), espaço à frente de 0,07 da largura com histerese, zona morta de 2 m, a área inteira de 32 a
  18 m da linha, a bola no limite do alvo e, na saída da mola, por velocidade, mola crítica 4,5/s com metade da velocidade do
  alvo (atraso 0,62 → 0,22 s × v), tetos de 150 m/s² e 36 m/s; a TV × 1,06 (o ângulo igual; controlado ~35 px no 844×390). O
  foco de antes (`alvoLegado`) fica na aproximada, no retrato e no plano 'fechada'. O escanteio da pessoa atrás do cobrador e
  ALTO (`render/plano-bola-parada.js CAMERA_ESCANTEIO`, 13 m atrás e 8 m de altura); a volta do de lá para a TV por CORTE
  (também no Livre); no Rumo ao Estrelato o travado entra no limite do alvo (`alvo.jCaixa`). Hash IGUAL; o fecho acusa só o
  `CAMERA`. Testes: `teste-camera` (Node, padrão) e `teste-camera-tela` (navegador, CI). Lições: a TV não inclina — acima da
  altura que cabe com o chão (`alturaQueCabe`, ~10 m no celular) a bola sai por cima e o CHÃO fica (perseguir o balão tirava
  os jogadores do quadro e a bola seguia fora); limite duro que SOMA velocidade a cada quadro acumula (o olhar a 4.946°/s²):
  piso; misturar 180° na volta de uma câmera que olha para o outro lado tira a bola do quadro — corte; no modo sem troca a TV
  que segue a bola perde o travado; antecipar pela bola no pé amplifica o vai e volta (o corpo do condutor, não a bola);
  quem copia a pose da TV num teste importa o módulo; comparar a página com o Node emulando o meio-passo do desenho (alfa 0,5).
- **A foto enquadrada pelo rosto e o tiro livre longe na TV** (itens 112 e 87, categoria F, PR #693; contratos "Comemoração do gol", parte "A foto enquadrada FOTO A FOTO", e "Câmera de TV (item 66)", parte "Bola parada na TV"; as escolhas no "Depende do dono" 73): (112) a caixa do rosto de cada foto do TM sai fora do jogo pelo YuNet (`tools/rostos-reais/quadro_fotos.py` → `assets/tm/fotos-quadro/<liga>.json`, "xxqqww"; refazer quando o TM mudar fotos: o `teste-foto-quadro` Q1 cobra ≥ 98%); na pro a página pede só as ligas das fotos do pedido e o cartão do autor e as fichas põem o rosto a 0,40 da largura e o queixo a 0,72 da altura, sempre cobrindo o quadro (`tm-fotos.js enquadrar`; sem o quadro, o CSS de antes). (87) Com a montagem feita e a bola a 30–35 m, a TV deitada abre só o necessário para a área caber (`enquadramento.js aberturaParada`, k ≤ 1,25: a distância, a altura e a largura juntas) e muda só por CORTE — a montagem abre, o chute fecha (`abrirTV` → `camera.js`). Só desenho/página: fecho 0, hashes IGUAIS; o TM não mudou. Testes: `teste-foto-quadro`, `teste-comemoracao-tela` J, `teste-prepartida-tela` E22e, `teste-camera` G3/G3b/A87 e `teste-camera-tela` K.
- **Estádio cheio e som da torcida no jogo** (pedido de 11/10; `PESQUISA-ESTADIO.md` §6, contrato em `CONTRATOS.md`):
  som nivelado por LUFS (`render/mixagem.js`, alvo −16) com limitador no fim (pico ≤ −1 dBFS), agenda de cantos/batucada/
  vaia/incentivo/festa em `render/festa.js` (pura, relógio do estádio), cantos decodificados sob demanda (≤ 2 na memória),
  iPhone com `audioSession.type = 'playback'` e volta depois de interrupção (gestos rearmados enquanto não 'running');
  torcida 14/20/25,6 mil (fileiras da frente ~97% na Média), arquibancada do LADO DE CÁ com o túnel (`config.js
  ESTADIO`) e os bancos — fora do desenho com a câmera de TV dentro dela (`cameraNoLadoDeCa`) —, faixas FICTÍCIAS,
  bandeiras de mastro e bandeirões no vertex shader (GPU = JS), sinalizadores só em momento marcado (saída de cada tempo,
  gol, vitória) com luz falsa por uniform (nunca `PointLight`) e fumaça no shader (Baixa sem fumaça), ola com a torcida
  calma; debaixo do bandeirão aberto ninguém fura o pano (bandeiras abaixam, torcedores seguram sem pular:
  `sobBandeirao`); vaia pela posse longa do visitante (~2 por partida). Custo: +1 chamada (faixas/bandeiras) e +1 só com
  sinalizadores acesos; pré-carga no 1º quadro desenhado (nada engasga no 1º corte). Testes: `teste-som-jogo` (navegador, CI), `teste-torcida` (seções E/F), `teste-estadio` (itens 11 e 12).
  Sons novos só CC0/CC BY (`assets/sons/CREDITOS.md`; nada da BBC nem do Sonniss).
- **A torcida reage em onda no gol e na chance** (item 47, categoria I, PR #654; contrato "A torcida reage em onda no gol e na
  chance (item 47)", `PESQUISA-ESTADIO.md` §6.4; as escolhas no "Depende do dono" 32): o ânimo (excita, tensão, lamento, palmas)
  continua mudando no instante do lance, mas cada torcedor só o VÊ quando a reação chega nele. Ela nasce no lance (a bola: o gol,
  a defesa, a trave, o chute de perto, o escanteio, o pênalti) e anda pelo estádio. Atraso = a reação pela semente (0,18–0,4 s)
  + a distância no chão / 100 m/s.
  - O estado mora no `render/emocao.js` (`est.ondas`: até 3 lances em andamento, cada um com a origem, o t e os níveis de
    ANTES; `uniformsOnda`). A conta de cada torcedor fica no `render/onda-reacao.js` (PURO: `niveisPelaOnda` = `ONDA_GLSL`),
    dentro do `ESTADO_GLSL` do `torcedor-pose.js`. Vale no quadro, no ramo do impostor e no torcedor 3D (os mesmos uniforms:
    `uniformsDoEstado`).
  - Quem a reação acabou de alcançar vê o lance "como se fosse agora": os níveis que só caem voltam e^(atraso/τ) e o atraso
    some em 3 s depois de chegar. Sem isso, no chute defendido, as mãos na cabeça no decil mais longe ficavam em 8%.
  - Medido no gol da casa: o decil perto do gol reage aos 0,52 s e o longe aos 1,72 s (antes, os dois no quadro do gol). O
    maior pedaço da casa que levanta num quadro caiu de 100% para 2,7%.
  - A onda do gol chega em todos antes de o laço segurar a comemoração (gol + 149 passos: ali o relógio do estádio para). O
    lugar mais longe fica a 206 m no Olympiastadion e a reação chega aos 2,46 s. Com 70 m/s, 1,8% do Golaço, 22% do Maracanã
    e 32% do Olympiastadion ficavam sentados a cena inteira.
  - As cenas (o fim, o cartão, a substituição) e o som continuam no mesmo instante para todos.
  - Só desenho (fecho 0, hashes IGUAIS); nenhuma chamada nem atributo a mais.
  - Testes: `teste-torcida` I1–I8 (I1, I2, I3 e I6 reprovam na main) e `teste-estadio` 4, 9b (GPU = JS com 3 lances em
    andamento), 14b e 14d. O `?gfx=antigo` (`teste-gramado` G6 e `teste-graficos-pagina` P3) confere o texto da main FORA do
    `ESTADO_GLSL` (trocado por um marcador; a referência `P3.fonte.torcida` passou a 2186701246).
  - Lições:
    - Uma foto dos níveis que vai ser comparada ("mudou?") tem de ser guardada em float64. Em Float32Array o 0,9 de antes já
      "mudava" e todo lance abria uma onda.
    - Um efeito que anda no relógio do estádio tem de terminar antes dos lugares em que esse relógio para (a comemoração
      segura no gol + 149).
- **Comemoração do gol** (pedido de 11/10: "não tem cena de comemoração!!!"; `PESQUISA-ESTADIO.md` §10, contrato em
  `CONTRATOS.md`): `js/comemoracao.js` (PURO) copia os 22 no tick do gol e anda com a MESMA locomoção (passoCorpo/
  passoPassada/passoPeDesenhado/alturaQuadril; o goleiro termina o mergulho) + gestos e golpes por IK (`anim.js` exporta
  `ik`/`ikBraco`): corrida para o alvo (bandeirinha, fundo diante da torcida, lateral da TV), finalização por hash do lance
  sem repetir (joelhos, pulo, céu, braços, giro), abraço de até 4 colegas, quem sofreu cabisbaixo, gol contra, cena curta
  no gol da IA contra o humano. `main.js` SEGURA o laço no passo antes da saída (gol + 149) enquanto a cena roda — a saída
  sai no mesmo tick, hash igual; a entrada do humano não vai para a simulação durante a cena. Ordem: gol → comemoração →
  replay → saída; pular a comemoração não pula o replay (pulada antes da hora, os passos que faltam rodam a 40 por quadro
  na cortina). Câmera por cortes (`camera.js definirCinema`: rede → steadicam → contraplano → reação). `?comemoracao=0`
  desliga (sem opção na pausa: não cabe em 844×390). Testes: `teste-comemoracao` (Node, padrão) e
  `teste-comemoracao-tela` (navegador, CI e deploy); os de navegador que não são dela abrem com `?comemoracao=0`.
  **Cartão do autor** (item 31, #615, dono 17/10: "a FOTO do autor com o número e o nome"; contrato "Comemoração do gol",
  `PESQUISA-ESTADIO.md` §10.1): `#autor-gol` dentro do `#comemoracao` (fora do `#hud`; some com a cena), no canto de BAIXO à
  DIREITA desde o item 126 (PR #621; dono, 05/11: "mais embaixo e menor, no canto inferior": o de baixo à esquerda tapa o autor
  em 73–78% dos quadros no celular, que o põe no terço esquerdo; com toque o "Pular" fica no canto do replay e o cartão logo
  acima dele; a foto 73 px no PC 1920×1010 e 47 no 844×390, antes 182 e 92; o nome em caixa alta na TM Cond 800; testes
  H13–H17); foto (só a da edição pro do TM: o `tm3d.js` põe `foto` no pedido — TM v376 —, lida pelo lado + `tmId` em
  `js/tm-fotos.js`, por `import()` depois do pronto, fora do hash; o pé dela escurece até o fundo do cartão), a pílula com escudo,
  sigla e número, e o NOME completo como a linha principal (também no celular: a camisa do `tm-times` corta em 10 letras); sem
  foto, uma linha só da altura do placar, nada desenhado no lugar. Entra 0,4 s depois do 1º corte, fica 3,5 s (curta 2,6), sai
  ≥ 0,5 s antes do replay (`js/autor-cartao.js`, puro; o relógio da cena); gol contra e sem autor = nada; pular = some;
  escondido com a pausa aberta e no "Replay" da pausa (volta depois); `?autorGol=0` desliga só ele. Exceção escrita à "sem narração" (como o selo IMPEDIMENTO/POSIÇÃO LEGAL, a faixa ENTRA/SAI, o
  nome do condutor e as tarjas das cenas): só dentro da cena, nunca com a bola rolando, sem minuto nem "GOL". As fichas da tela
  antes do jogo trocam o busto pela mesma foto. Sem espaço no localStorage, o TM grava o pedido sem as fotos (o 3D abre). Testes:
  `teste-ponte-tm` P10–P11, `teste-comemoracao` 15, `teste-comemoracao-tela` H1–H12, `teste-prepartida-tela` E22, `testar-3d`
  (pro e `--publica`). Lições: o cartão usa a MESMA `<img>` já decodificada da pré-carga (só pelo endereço a foto levava até
  ~0,9 s para pintar); texto que a pessoa lê usa o nome completo da ficha, nunca a camisa do `tm-times` (corta em 10 letras sem
  marca: "Evangelist").
- **Cena de substituição + faixa ENTRA/SAI** (pedido de 12/10; `PESQUISA-ESTADIO.md` §11, contrato em `CONTRATOS.md`):
  `js/substituicao.js` (PURO; cópias, a mesma locomoção; Regra 3.3 — sai pelo ponto mais perto, entra pelo meio-campo depois)
  + `render/placa-subst.js` (quarto árbitro id 203); fila única `filaCenas` em main.js (gol → comemoração → replay → substituição
  → recomeço; som adiado até a fila esvaziar); só desenho (hash igual); faixa ≥ 4 s; opção no "Modo de jogo" (desligada com
  webdriver/prints/demo; `?substituicao=1` nos testes dela). Testes: `teste-substituicao` (Node, padrão) e
  `teste-substituicao-tela` (navegador, CI e deploy).
- **Rede véu de noiva e branca** (pedido de 11/10: "as redes têm que ser brancas, ... movimentação na rede quando a bola
  toca nela, ... em véu de noiva"; `PESQUISA-ESTADIO.md` §8): sai o caixote de 2 m com teto. Forma ÚNICA em `js/rede-forma.js`
  (puro; `CAMPO.gol.veu`: hastes de 0,45 m nos cantos de cima e a parábola tangente ao chão até 2,8 m) usada pela física
  (`bola.js colidirGol`: o véu segura por dentro e a bola escorrega até a cunha do fundo — "morre no fundo"; por fora não
  entra), pela regra do gol (`sim.js verificarGol`, `treino.js`: atrás do véu não é gol) e pelo desenho (`rede-onda.js`:
  campo VETORIAL, a bolsa pela normal do véu; `campo.js`: trama colmeia procedural, fio ≥ 1 px e véu branco ao longe, luz
  própria `LUZ_GOL` de dia e de noite, armação branca com as hastes; sem textura). A bolsa começa no fim do passo da batida.
  **Muda o hash**: a condução fica IGUAL enquanto a bola não entra no gol (19/20 sementes do roteiro e 20/20 da demo); o
  treino de ataque diverge no passo seguinte ao 1º chute/lançamento cuja trajetória prevista passa da linha (base nova do
  `hash-igual`: `--ref <merge>`). Testes: `teste-rede-veu` (Node, padrão; reprova 5
  na base), `teste-rede` reescrito para o véu, `teste-rede-tela` (navegador, CI: forma, branca — fio de perto L* ≥ 85 de dia
  e ≥ 80 à noite —, clareia o gol na TV e na câmera do gol, mexe ≥ 4% na câmera do gol e ≥ 1% na TV; reprova 21 na base);
  prints do gol pelo gol roteirizado (`prints.mjs --so pc-gol-rede,...`: câmera do gol, perto, TV, atrás, perfil).
- **Placar de TV** (12/10, com imagem de referência: "menor e mais com a nossa cara"; 17/10, POSTERIOR e o que vale, item 32,
  #599: "o placar com mais a cara do Total Match, um pouco MAIOR e o relógio com os SEGUNDOS além dos minutos";
  `PESQUISA-ESTADIO.md` §7.1 e §7.3, contrato "Placar (17/10)" no `CONTRATOS.md`): uma barra no canto de cima à esquerda —
  marca (na partida só acima de 700 px de largura) | faixa de cor de 3 px + escudo + sigla da casa | gols em verde | sigla +
  escudo + faixa do visitante | relógio MM:SS no bloco verde ("47:13" com o "+4" nos acréscimos; "Intervalo"/"Fim" no
  lugar dele, no bloco verde-escuro; saiu o "1º T"). 28 px no celular (a referência do dono: 29), 26 nas telas baixas (até
  1000 × 340 e 700 × 360), 30 no PC; gols 18/20 px, relógio 16/17, siglas 12/13 (11 nas baixas). O relógio é
  `js/relogio-placar.js` (puro, sem import, FORA do fecho: o minuto pela MESMA conta float do `minutoDeJogo`); o `hud.js`
  escreve só quando muda (~11 por segundo; dígitos `tabular-nums`) e refaz o topo só na troca de formato. Com `?tm`: a Inter
  TM, o cartão, o verde e o símbolo do TM (sem `?tm` a Inter não baixa). Escudos FICTÍCIOS em `<symbol>` no `index.html`
  (`hud.definirTimes` recebe `escudo` = id do elenco); cada time é `role="img"` com o nome. Orçamento (H1): ≤ 11% em
  844×390, 667×375 e 640×360 e **≤ 12% em 568×320** (escolha recomendada aplicada, decisão do dono: FILA "Depende do dono"
  15), em todos os estados do relógio e nos mais largos, sem e com o TM; no celular cada dígito a mais (gols ≥ 10, relógio
  ≥ 100:00) aperta os espaços e, com dois, sai o "+N" (`hud.js digitosExtra`); folga de 0,05 ponto em 667×375 (FILA item
  83). Testes: `teste-relogio-placar` (Node), `teste-hud-minimo` H1/H1b/H10/H14 (`--so-placar`), `teste-tm-tela` 1c/3b. Só
  DOM/CSS e a leitura do mundo: hash IGUAL, `fecho-hash` 0. Igual nos treinos, sem o relógio.
- **Etapa 4 (regras IFAB, goleiro, bolas paradas, equilíbrio)** — em PRs; pesquisa em `golaco/PESQUISA-ETAPA4.md`,
  contrato em `CONTRATOS.md`. **Painel** `tools/painel-equilibrio.mjs` (seção 11 inteira, 144 partidas em ~9 min com 4
  CPUs; `--base <pasta js>` compara versões com as mesmas sementes; `--json`; `--partes a.json,b.json` junta pedaços). O CI
  roda o painel sozinho em todo PR que mexe na lógica (`golaco/js/*.js`): `.github/workflows/golaco-painel.yml`, 8 máquinas ×
  18 sementes contra a base do PR, tabela no resumo do job "junta" — usar esse em vez do local quando a máquina estiver cheia. Linha de base da publicada antes da Etapa
  4: 2,11 gols, 9,8 chutes (63% no alvo, 21% de conversão), passe 88,9%, último terço 48%, goleiro 67/58/89% (meta ok),
  40% dos gols de bola roubada perto da área. **Impedimento** (`impedimento.js`, Regra 11): foto em cada jogada do
  companheiro, infração no toque (também rebote de defesa e desvio), jogada deliberada do adversário zera, nada direto de
  tiro de meta/lateral/escanteio; tiro livre INDIRETO (`tiroLivre`, 9,15 m); linha viva amarelo-clara e a do lance parada
  no apito (`render/linha-impedimento.js`); ~1,2 por partida. **Acréscimos** (Regra 7.3): `PARTIDA.acrescimos`, o "+4"
  no placar (desde o item 32 o relógio continua em MM:SS: "47:13 +4"). HUD no celular estreito: `topo-c4` aperta o placar (o
  minimapa, que ia para a direita dele, mora embaixo desde os itens 59 e 60). Teste: `teste-impedimento` (padrão; árbitro
  independente). Lição: a página com `?prints=1&demo=1` não refaz o laço do Node passo a passo — prints procuram o lance
  no próprio navegador. **Faltas** (`faltas.js`, Regra 12; PR 2 da Etapa 4): bote da IA, dividida do humano, carga por
  trás e falta tática (SPA); imprudente/temerária (amarelo)/força excessiva (vermelho); DOGSO = vermelho (na área
  tentando a bola: amarelo + pênalti); vantagem só clara (volta em 2,5 s); tiro livre DIRETO (a IA chuta até 30 m; a
  barreira é da parte 3); **pênalti** (Regra 14: todos fora da área e da meia-lua, goleiro na linha escolhendo o lado ANTES
  do chute — o humano pelo analógico; canhão 77/18/5% gol/defesa/fora); **expulsão** (sai de `m.jogadores`, fica na vaga
  como buraco, sem substituto; o técnico muda a vaga vazia, nunca o gol; goleiro expulso → o de linha mais perto vai
  para o gol). Calibrado: 2,6 faltas, 18% de amarelos, 0,08 vermelho por partida. Ícone do cartão sem texto
  (`#cartao-icone`). Teste: `teste-faltas` (padrão). `__golaco.faltaDeTeste()` para prints/testes de navegador.
  **Bolas paradas** (PR 3a; `lateral.js`, `bolas-paradas.js`, contrato "Bolas paradas" no CONTRATOS.md): lateral com a
  bola NAS duas mãos (o sim.js segura a bola, o arco por cima da cabeça, só PASSE/ENFIADA/LANÇAMENTO), 3 opções
  marcadas no gramado (`render/marcas-lateral.js`, a do analógico em amarelo; a IA sorteia, perto da área arremessa
  longo); escanteio com 5 nas zonas (centro, 1º pau, 2º pau, marca do pênalti, entrada da área) e defesa mista (zona na
  pequena área + 4 marcados no alto + borda + frente); barreira pela conta do ângulo (Regra 13, 9,15 m, 1–5, pula no
  chute, a bola bate nela) e a IA bate por cima dela; tiro de meta com a bola no chão e o goleiro com o pé, zagueiros
  abertos e saída curta (Regra 16); disputa pelo alto SÓ na bola parada (na bola rolando derrubou os gols de 2,8 para
  1,5 — fica para a 4.5). Canhões com estados do MEIO da partida (estados de saída são quase iguais e enganam).
  Teste: `teste-bolas-paradas` (padrão); `teste-estadio` confere os marcadores. `__golaco.bolaParadaDeTeste(tipo)`.
  Decisão do dono (11/10): publicar mesmo com os gols caindo 2,13 → 1,68 por partida e o goleiro 72,5%/64,6% (meta
  66–72/55–60) — o que saiu foram as cabeçadas fáceis de escanteio (22% dos escanteios viravam gol; real 2,6%), a
  mistura de chutes mudou. A entrega do cabeceio + IA intensa TEM de trazer os gols de volta (hoje 0 gol de cabeça:
  a cabeçada sai sempre para baixo). O tiro de meta tira os adversários da área na montagem (Regra 16).
- **Cabeceio na bola rolando e IA intensa com responsabilidade** (pedidos de 11/10; `PESQUISA-ETAPA4.md` §6, contrato
  no `CONTRATOS.md`; branch `golaco/cabeceio-ia`): `cabeceio.js` (puro) planeja o PULO (`j.cab`: contramovimento, saída,
  contato no alto do pulo, pouso, amortece) e a pose o desenha (quadril, tronco indo à bola, braços); o contato só vale com
  a CABEÇA DESENHADA na bola (`sim.js cabecaNaBola`) — nada de teletransporte para o chão. Intenção sem botão: a gol na
  área, afastar no meu terço, passe no resto (com botão só acima de 1,25 m). Disputa pelo alto também na bola rolando
  (`agendarDisputa`: o rival pula ombro com ombro; raspão quando a cabeça dele não está na bola). Goleiro lê o cruzamento
  (bissetriz do ponto onde a bola desce, `GOLEIRO.leCruzamento`). Na bola livre alta só quem TOCA encerra a vez (antes o
  1º da fila esperando um toque marcado tirava a vez do outro e a do goleiro). Escanteio: a defesa ataca a bola na zona
  dela e quem ataca tem a iniciativa (1º contato ~40%). IA: com o condutor em arrancada (≥ 6,3 m/s, `IA_DEFESA.corrida`)
  o 1º e o 2º homem acompanham pela velocidade sem subir no corredor, fecham até o bote perto do gol, o batido deixa de ser
  o 1º homem, o corredor recua junto, e o bote tira a bola para o lado do defensor com o condutor sem dominar (a roubada
  desfeita caiu de 23% para ~3%). Interceptação (dono, 12/10: "a defesa mal intercepta passe"): o marcador fica puxado
  para a linha de passe (`pontoMarcacao`) e, no passe, vai cortar quem chega a um ponto da TRAJETÓRIA antes do recebedor
  (`ia-tatica.js cortaPasse`, 0,2 s de leitura); no `sim.js` o recebedor que só marcou o domínio não tira a vez de quem
  foi cortar (antes o defensor no caminho só cortava com a bola batendo no corpo: 1 de 92 passes alcançáveis; agora
  ~60%); passe certo 88,7% → 85,1%, interceptações 8,75 → 11,3 por time por partida (acima da PL, 8,5: aqui quase todo
  passe errado é interceptação). Gols (painel de 48, mesmas sementes): main 1,79 → branch 1,50 — a defesa da arrancada
  (`corrida.v` 6,8; com 6,3 caía a 0,90) e menos gol de roubada alta (47% dos gols na main); falta volume de ataque
  (chutes 8,5 → 6,6), calibração final com a condução curta. Testes novos: `teste-cabeceio`, `teste-defesa-corrida`,
  `teste-intercepta` (os três reprovam na base; o defensor do corredor, 3,3–3,6 m/s contra a meta de 5, ficou PENDENTE; em 25/10 virou informativo e a meta do item 19 é a de chegada); o painel ganhou `--retomar`/`--parcial` (máquina dividida), `--base-json` e `--set`. O
  `workflow_dispatch` do painel no GitHub dá 403 para a integração das sessões (roda sozinho no PR). NÃO mexer na condução nesta frente
  (a condução curta é de outra branch; a calibração final do painel é junto com ela).
- **Tela limpa** (pedidos de 11/10: "quero menos informação na tela", "não quero a linha de impedimento durante o jogo";
  `PESQUISA-ESTADIO.md` §7, contrato "Tela limpa" no `CONTRATOS.md`): a **linha viva saiu** (`IMPEDIMENTO.linhaViva`
  false; fica a do lance no apito — o replay mostra); na partida o placar de TV (seção "Placar de TV"; sem o "1º T"
  desde o item 32), menu só com o ícone, barra de força sem texto, dica do PC some em 8 s; botões de toque translúcidos
  (80%, 55%; chave `golaco.toque.v2`) com o ícone e o NOME da função (dono, 12/10: "coloca o nome da função do botão de
  novo" — "Nomes nos botões" ligado por padrão; desligado na pausa = só o ícone), analógico quase invisível em repouso (com o dedo, igual:
  `escalaAnalogico`); minimapa embaixo no meio (PC 112×73; no celular desligado por padrão e, ligado, 92×60 entre o
  analógico e o arco desde os itens 59 e 60, #598 — `hud.js ajustarBaixo`, `entrada.js FAIXA_BAIXO` 22 px; sem lugar, some)
  e o nome do jogador com a bola nos cantos de baixo pelo lado do time no placar (contrato "Faixa de baixo"; o H1 conta o
  nome e mede o ≡ pelo ícone — régua nova, FILA "Depende do dono" 14); "Minimapa" e "Nomes nos botões" são linhas
  liga/desliga nas Opções da pausa (desde o item 58; antes, botões na barra de cima dela); sem a seta no chão do
  controlado; marca de queda só na bola alta do time do humano. **Defesa do toque com 5 botões** no 1º anel: o CONTER
  virou a DIVIDIDA segurada (`entrada.js criarToqueOuSegura`: tocar < `ENTRADA.toqueCurto` 0,25 s = bote, segurar =
  CONTER desde o 1º quadro, como o "Sprint & Tackle" do FC Mobile; só o `pointerup` dá o bote — toque cancelado pelo
  sistema não) e a PRESSÃO foi para a vaga b; teclado e controle não mudam. O mundo recebe as mesmas máscaras
  (hash-igual IGUAL). Teste: `teste-hud-minimo` (navegador, CI e deploy; celular ≤ 11% de HUD em 4 telas — 12% em 568×320 desde o item 32 —, 0 texto fora
  do placar e do nome do condutor, ≤ 15% da torcida atrás do HUD, 0 linha viva, PC ≤ 2,5%, o topo da pausa sem encostar). Peça nova de HUD na
  partida tem de caber nesse orçamento (ou ir para a pausa). Lição: o relógio das animações CSS do Chromium sem GPU
  atrasa 1–2 s do real com a máquina carregada — teste de algo que some por animação espera a animação, não um tempo fixo.
- **Pausa do FC 24** (item 58, dono 23/10: "quero ele igual ao do FIFA ... o campinho do time no canto direito"; PR #602,
  contrato "Pausa (item 58)", `PESQUISA-ESTADIO.md` §7.4; escolhas na FILA "Depende do dono" 18): o jogo congelado à vista, sem
  janela nem véu; à esquerda a faixa escura em degradê com a marca, a competição e a LISTA de texto na ordem do FC (Voltar ao
  jogo · Editar time · Estatísticas · Replay · Opções · Modo de jogo/Cenas da partida · Ajuda · Reiniciar/Simular o resto/
  Voltar ao TM; o Livre, os treinos, a disputa e o online com as listas deles); no canto direito a pílula do placar, o X no
  lugar do ≡ e o cartão do MEU meio campo em pé (`js/pausa-tela.js` + `css/pausa.css` + a Inter TM, sob demanda; o
  `campinho.js` do editor; tocar abre o Editar time). As opções (qualidade, câmera, minimapa, replays, horário, tela cheia,
  som, nomes nos botões, toque) no submenu Opções. Teclado (setas, Enter, Esc volta um nível, Tab preso), controle (espacial)
  e toque; o fundo `inert` (menos o aviso). A pausa NÃO ROLA em nenhum nível de 844×390 a 568×320 nem no PC (16:9, 4:3, 5:4,
  16:10, baixo, estreito; a Ajuda ainda é a janela de antes e rola no celular: FILA item 94); 568×320 está no limite (8
  linhas de 28,6 px): item novo no 1º nível pede rever a conta. Só DOM/CSS/página (hash IGUAL, fecho 0). Teste
  `teste-pausa-tela` (navegador, CI e deploy). Lições: proporção medida só no 16:9 corta
  texto no 4:3/5:4 — medir o PC fora do 16:9 e baixo; o mousedown de compatibilidade de um toque dá o foco ao que ficou sob o
  dedo depois de o nível mudar; `inert` no pai cala o `role="status"` dos filhos para o leitor de tela.
- **A pausa: alvos de 44 px, setas nos ciclos e bastidores** (itens 99, 117 e 95, categoria F, aval do dono 13/12, PR #694; contrato
  "A pausa: os alvos de 44 px, as setas nos ciclos e os bastidores", `PESQUISA-ESTADIO.md` §7.4.1; escolhas no "Depende do dono" 74):
  só DOM, CSS e desenho (fecho 0, hashes IGUAIS). (99) 44 × 44 no celular deitado onde cabe: as Opções de 386 px de altura em diante e
  todos os níveis de 405 em diante; abaixo, como estava (peça nova no 1º nível ou nas Opções: rever a conta, o P6 cobra). (117) Com o
  foco na Duração ou na Dificuldade, ← → mudam o valor e ↑ ↓ andam entre as duas (`hud.js navegarPad`/`vizinho`); a duração no item
  do 1º nível de 720 px de largura em diante (TM: 812); "Dif. Normal" no celular. (95) Com a pausa, a Ajuda ou o editor abertos fora
  do online, o fundo é um close de lente longa do controlado (`js/render/bastidores.js`, puro, sob demanda com a pausa; plano de
  cinema que sai por corte; `?bastidores=0`). Testes: `teste-pausa-tela` P3/P3b/P6/P11, `teste-bastidores`, `teste-prepartida(-tela)`,
  `teste-desempenho-celular`. Lições: medir o custo de dois quadros INTERCALADOS e sem o layout forçado no meio; a lente longa conta
  como câmera de jogo para as cadeiras 3D (a escolha pelos px pedia os blocos do fundo ampliado); raio contra sólido fino se amostra
  pelo comprimento (12 cm; a placa tem 14), nunca por um número fixo de pontos; ← → reservados num botão pedem uma regra para os
  irmãos da mesma linha (↑ ↓ entre eles).
- **Sistema tipográfico** (item 125, PR #621; contrato "Sistema tipográfico (item 125)", `PESQUISA-ESTADIO.md` §7.6): dois
  papéis no `estilo.css :root` — `--f-disp` = a TM Cond (Barlow Condensed 600 e 800, OFL, a letra da carta do TM;
  `assets/tm/fontes/tmcond-{600,800}-latin(-ext).woff2`, faces e reservas com `size-adjust` no `estilo.css`) nos títulos, itens
  de menu, números, nomes e siglas, e `--f-texto` = o `--fonte` (a Inter TM com `?tm`) no texto corrido. Peça nova de
  interface usa um dos dois, nunca uma família solta. Regras: itens de menu em caixa normal sem espaçamento extra; nomes,
  siglas e rótulos curtos em caixa alta; condensada a partir de ~14 px (abaixo só em caixa alta); nada itálico; nenhuma letra
  < 11 px (≥ 10 só nas fichas da pausa em 568×320). Sem `?tm` o download inicial NÃO cresce: a TM Cond vem pela pré-carga
  ociosa da pausa (`main.js fontesPausa`/`pedirFontesDisp`; exceção: o modo Pênaltis, ~44 KB); com `?tm` o `tm-cara.js`
  carrega os 2 pesos e o `index.html` faz o `preload` do 800. Régua: `tools/lib/tipografia.mjs` (família pedida sem face, letra
  mínima) no `teste-pausa-tela` P8, `teste-comemoracao-tela` H17 e `teste-editor-tela` 15; `teste-carga` (`FONTES_DISP`). Fica:
  os números das camisas no canvas pedem "Barlow Condensed", sem face.
- **Tela antes do jogo** (item 64, PR #613; dono 23/10, com o print do FC: "quero que fique NESSE NÍVEL; só altere para o
  Total Match com cores e etc"; contrato "Tela antes do jogo (item 64)", `PESQUISA-ESTADIO.md` §7.5; escolhas na FILA "Depende do
  dono" 19; o que ficou nos itens 100–107): a pré-partida da carreira do FC 24 com a cara do TM, em todo JOGO (partida, TM e Rumo
  ao Estrelato, Livre, Pênaltis, online) ANTES do pré-jogo; nos treinos não. Barra com os dois times e a hora; estádio · data ·
  árbitro FICTÍCIO · duração · período; o campinho em trapézio com as 11 fichas (busto, nota `notaExibida`, nome na TM Cond,
  filete na cor da raridade da carta do TM), o selo da tática e o GERAL; abas Jogar partida · Visão tática (Escalação → Sem →
  Com a bola, pela `posicaoTatica`) · Personalizar (+ Simular partida no TM; Livre, Pênaltis e online com as deles). Puro
  `js/prepartida.js` (FORA do fecho: as constantes nele, não no `config.js`) + `js/prepartida-tela.js` + `css/prepartida.css` + a
  TM Cond, SOB DEMANDA (no topo do `iniciar()`; reserva: sem o módulo em 1,5 s, a abertura de texto). O fundo é a abertura do
  pré-jogo CALADA ou o jogo parado no tick 0, a 30 qps atrás de um véu; o "Jogar" é o GESTO do som e começa o pré-jogo escolhido
  (ou o apito). O laço fica no tick 0 (hash IGUAL, fecho 0). O Personalizar RECRIA o mundo do tick 0 (`criarPartida({times})`,
  `prejogo.refazerTimes()`): pela fila do Editar time viraria substituição. Online: a fase no byte 19 do pacote em bits da
  PÁGINA (`online-pagina.js`; o `online.js` intocado), "Pronto" final e os dois saem juntos. DESLIGADA com webdriver, `?prints=1`
  e `?demo=1` (`?prepartida=1|0` força). Testes `teste-prepartida` (Node) e `teste-prepartida-tela` (navegador, CI e deploy;
  `--so pc,cel,telas,modos,pad,tm,online,carga`, `--raiz` mede a base). Lições: o 3D atrás da tela no Chromium sem GPU deixa o
  quadro lento (~1 s com duas abas) — o que depende de reação rápida (a saída conjunta do online) age no EVENTO, não no próximo
  quadro; camada que volta a ouvir o controle lê o estado antes (o Ⓐ segurado do Jogar virava um aperto novo no pré-jogo e pulava
  ~60 s de cenas); conta de largura mede o que é DESENHADO (o separador com as margens) e confere no DOM — o "…" do CSS escondia
  a duração; a decisão do ícone das abas é da barra inteira; tela com camada por cima (pausa, editor) fica só o véu; foco nunca
  dentro de `aria-hidden`; medir também os modos com textos longos (TM pro, clássico, 4 abas) e o regime mínimo.
- **Tela cedo** (item 106, PR #635; dono: "corrije e adianta"; contrato "Tela antes do jogo (item 64)", parte "A tela cedo", e
  "Ponte com o Total Match", parte "O recado tm3d:tela"; escolhas na FILA "Depende do dono" 29): a tela antes do jogo à vista
  ENQUANTO o 3D monta. O `iniciar()` espera o módulo dela, as fontes (pedidas junto com o módulo: `ppFontes`) e os escudos do TM no
  máximo `PP_CEDO_MS` 0,3 s e abre com o fundo 2D (só CSS; `data-fundo="2d"`) antes da 1ª tarefa longa; sem o módulo a tempo, abre
  quando ele chegar. Antes do 3D valem a Visão tática, o time mostrado, o Personalizar (recria o mundo do tick 0), o Simular e o
  [<]; o Jogar, o Pronto do online, o Bater pênaltis, os submenus do Livre e o ≡ ESPERAM (`espera3d`: `aria-disabled` + `aria-busy`,
  a barra de carga dentro da aba, sem animação infinita) e voltam sozinhos (`ligarFundo3D`). Um mini-laço (`quadroTelaCedo`) cuida
  do controle Y/X/LB/RB, do armado e do editor antes do 3D. Sair antes do 3D (`pararCarga`) para a carga e o `tm3d:pronto` nunca
  sai. Ao TM, o recado `tm3d:tela` (v380), só com uma saída à vista. A página com a tela 0,3 s depois da navegação (antes
  2,9–4,1 s), mas o 3D pronto ~1–2 s mais tarde no Chromium sem GPU (decisão do dono). Testes: `teste-prepartida-tela` E26
  (`--so cedo`, `--casos`; `?segurar3d=1` + `__golaco.soltar3d()` seguram o 3D antes do pronto; `__golaco.carga`), `teste-ponte-tm`
  P14 e o `testar-3d`. Lições:
  - teste de "aparece antes" mede a ORDEM (o quadro do navegador em que a tela fica à vista × o em que a cena 3D nasce), não
    "≥ 1 s antes do pronto": isso mede a máquina;
  - toque atendido tarde (tarefa longa) conta a janela do 2º toque também da hora em que o pedido APARECE (`armadoVisto`);
  - módulo baixado sob demanda que abre algo depois confere se o contexto ainda vale quando chega (o editor abria por cima do jogo
    começado);
  - `import()` resolvido mas preso atrás de tarefas longas perde a corrida para o relógio: uma volta de tarefas antes da reserva;
  - no renderizador por software, a tela DOM à vista disputa o processo da GPU com a montagem do 3D (tirar animações, camada
    própria e contexto WebGL antes não mudaram nada).
- **A marca do TM em WebP (item 136, T1/T2 do "Depende do dono" 44, PR #699; contrato "Ponte com o Total Match", parte "A marca do
  TM em WebP"; `PESQUISA-ESTADIO.md` §7.8)**: o logo e o símbolo em WebP sem perda, o mesmo tamanho em px (`tools/marca-tm-webp.py`:
  o ruído de ±1–2 do branco e do verde opacos tirado, as bordas iguais; 114 → 32 KB e 21 → 7 KB; mudou o PNG, rodar de novo); os
  PNGs de reserva pelo `@supports` com o `image-set()` + `type()` no `tm.css`; o 3D (`identidade-pagina.js carregarMarca`) e o ícone
  pedem a mesma imagem que o CSS. Teste `teste-marca-tm` (CI: a tela em DPR 1, 2 e 3 e o Estádio TM de dia e de noite pelos
  pixels). O `teste-prepartida-tela` reprova pela marca em WebP (E16b) e pelo custo do TM, pública − sem `?tm` ≤ 0,5 MB (E16c,
  provisório: "Depende do dono" 79 — os 4,0 MB de 01/12 não cabem desde o Estádio TM; a pública 4,54 MB, a sem `?tm` 4,09). O
  `teste-desempenho-celular` mede a comemoração por fase (a cena sozinha com a régua do jogo; os 149 passos com a do jogo + a
  cena). Lição: o `url()` de uma variável CSS é resolvido a partir da folha que USA o `var()` — quem troca a variável fora dela usa
  o endereço absoluto.
- **O fundo escuro e macio** (item 102, categoria F, PR #697; contrato "Tela antes do jogo (item 64)", parte "O fundo escuro e macio (item 102)"; `PESQUISA-ESTADIO.md` §7.5.1; as escolhas no "Depende do dono" 77): só desenho (fecho 0, hashes IGUAIS). Com a tela antes do jogo À VISTA, o 3D atrás dela desenha num buffer de pixel ratio 0,5 (`render/cena.js definirTetoPixel`, `main.js escalaFundo`/`tetoFundo`; `?fundoPr=<v>`, 0 desliga), ampliado pelo navegador — o desfoque de graça, sem passada nem render target —, e o véu ganha a vinheta que abraça o campinho (`.pp-veu::after`, a elipse pelos `--vx/--vy/--vrx/--vry` do layout). Com a pausa, a Ajuda, o editor ou um submenu do Livre por cima e depois do Jogar, o pixel ratio da qualidade. Teste `teste-prepartida-tela` E28 (`--so fundo`). Lições: o canvas WebGL redimensionado volta LIMPO — a troca vem antes do desenho do MESMO quadro (o laço da tela desenha a 30 qps: a troca fura o ritmo) e o teste confere por quadro do navegador (o tempo do rAF) se a última volta terminou com o canvas redimensionado e sem desenho; o buffer só muda nas TROCAS, nunca por quadro (o Safari do iOS já vazou memória com o canvas WebGL redimensionado a cada quadro); uma vinheta de elipse fixa deixa os lados do campinho claros no PC (o campinho é estreito no 16:9): a elipse vem do bloco do campinho.
- **Replay** (pedidos de 11/10: "o replay não funciona"; "no impedimento, o replay mostra a linha"; `PESQUISA-ESTADIO.md`
  §9, contrato "Replay" no CONTRATOS.md, `config.js REPLAY`): `render/replay-anel.js` (puro) grava os últimos 10 s do que
  foi DESENHADO (copiado logo depois da pose; 3,36 MB fixos, ~11 µs por passo); `render/replay-roteiro.js` (puro) monta
  os roteiros; `render/replay.js` é o diretor com as câmeras. Gol: o replay entra na SAÍDA DE BOLA (TV 1× do chute − 4 s
  até o gol, atrás do gol 0,5×, lateral baixa 0,35× no golaço de ≥ 20 m; ≤ 12 s, golaço ≤ 14 s); a comemoração (outra
  frente) entra ANTES pelo gancho `posGol()` → `diretor.depoisDoGol()`. Impedimento: no apito, câmera alinhada com a
  linha, congela 1,6 s no quadro do passe (`tickFoto` no evento) com a linha do lance (`linhaImped.mostrar`; depois do
  replay ela não fica parada no jogo; a linha VIVA continua até a frente da tela limpa) e segue até o toque do impedido em
  ≤ 2,5 s reais (até 2× quando o apito vem longe do passe: 14% dos lances). "Replay" na pausa (últimos 10 s; pausa logo
  depois de uma montagem: o lance antes dela) e "Replays automáticos" (nas Opções da pausa; `?replay=0|1`). A SIMULAÇÃO FICA PARADA no replay (como na
  pausa): hash-igual e hash-partida IGUAIS. Qualquer tecla/botão/clique/toque pula (o aperto não vira jogada); só a marca
  "REPLAY" no canto (transmissão, não narração) e "Pular" no toque; o apito da saída toca depois. Testes:
  `teste-replay-anel` (Node, padrão) e `teste-replay` (navegador, CI); os testes de navegador e prints que não são do
  replay abrem com `?replay=0`. Lição: o laço da página entrega a entrada da IA pelo humano SEM o `ia` da
  `entradaDemoPartida` — semente achada em Node só bate com a página com `acharGol({comoPagina: true})`.
- **Análise semiautomática do impedimento** (12/10; contrato "Replay: análise semiautomática", `PESQUISA-ESTADIO.md` §9.1):
  replay do impedimento = P1 'linha' + P2 'saot' (só os do lance, parede/plano no QUADRIL, pulsos, quadro final oblíquo,
  ≤ 7,5 s); posição legal (passe ≤ 1,0 m, legal também pelas partes) no fim do replay do gol (≤ 13 s) e do da pausa. O
  selo "IMPEDIMENTO"/"POSIÇÃO LEGAL" (`hud.terco`, `#terco`) é a ÚNICA exceção à "sem narração": só no quadro final.
  Contraprova (13/10): o enquadramento confere os sólidos só no candidato que serve (S9: 415 mil → 11 mil chamadas de
  `solidoEm`, mesmo quadro) e só o cabeceio PARA O GOL marca "chute" no anel (`marcasDoPasso`: o de passe não abre a
  análise no "Replay" da pausa).
- **Replays nas paradas** (dono, 22/10: "os replays de faltas e jogadas passando na tela enquanto o jogo tá parado"; PR 1 do
  `PLANO-CENAS.md`, contrato "Cenas das paradas" no `CONTRATOS.md`): `js/lances.js` (puro, fora do fecho, no download
  inicial; `REPLAY_PARADA` mora nele) classifica a bola morta pelos eventos — pênalti, vermelho, trave (classe A, sempre),
  amarelo, falta a ≤ 25 m do gol, espalmada, chute de dentro da área a ≤ 1,5 m da trave (classe B: ≤ 3 por tempo e ≥ 30 s
  de bola rolando desde o último replay automático) —; o lance aceito fica ARMADO e toca no passo ANTES da montagem
  (`montaNoProximoPasso`, a cópia da conta do `regrasPartida`): 1 s ao vivo → TV 1× + 'fechada' (falta) ou 'atras'
  (chance) 0,5×, ≤ 8 s → a montagem. `seguraParaReplayParada()` fica no TOPO da volta do laço (antes da entrada da demo e,
  no online, de `podePassar`/`entradas`). ~2,3 por partida (24 partidas), o ar em replay (gol + impedimento + paradas) ~9,7%. `?replayParada=0|1`; desligado com
  webdriver/prints/demo; vale com "Replays: Ligado". Testes: `teste-replay-paradas` (Node, padrão: árbitro independente,
  roteiro, orçamento, pureza, predicado) e `teste-replay-paradas-tela` (navegador, CI); ferramentas `lib/paradas-node.mjs`
  (a página em Node) e `lib/acha-parada.mjs`. Mudou algo no `partida.js regrasPartida`? O P5 reprova: atualizar a cópia.
- **Cena do cartão** (dono, 22/10: "as cenas de cartões"; PR 2 do `PLANO-CENAS.md`, contrato "Cenas das paradas"): porte da
  branch `golaco/cenas-jogo` para FORA do fecho — `js/cenas-config.js` (as `CENA_*`, importado só pelos módulos sob demanda),
  `js/cena-atores.js`/`js/cena-cartao.js` (puros; cópias de `moverJuntas`/`inclinarTronco`/`flexionar` da comemoração),
  `render/cartao3d.js`, `js/cenas-tela.js` + `css/cenas.css` (tela DOM, como `editor-time.js`), tudo pelo `SOB.cenas` do
  `main.js`. No fim do passo (`decidirCartao`) o cartão mais grave vira a cena: o árbitro vem e ergue o cartão (3D, na mão
  DESENHADA: `jog3d.poseDesenhada`), 3 reações de amarelo e 3 de vermelho, o expulso sai pelo túnel (`render/vao-placas.js`,
  saiu do `prejogo.js`). Simulação PARADA no tick do cartão (hash igual); os treinadores vivos não andam nem são desenhados
  (cópias na cena: sem corte no anel, o replay da falta vem inteiro); o estádio anda no relógio do desenho (`relEst`). Ordem:
  falta → cartão → 1 s ao vivo → replay de parada; vantagem que virou gol → comemoração → cartão no gol + 149 (a cortina para
  ali; todos freiam fora do quadro: `CENA_CARTAO.assentar`) → saída → replay do gol. A TARJA de identificação (cartão, sigla,
  escudo, número, nome; sem motivo nem minuto) é uma exceção escrita à "sem narração", como a faixa ENTRA/SAI e o selo
  IMPEDIMENTO/POSIÇÃO LEGAL: só dentro da cena, nunca com a bola rolando. A faixa "Você foi expulso" (TM travado) espera a
  cena e o replay (também a comemoração e o replay do gol; no intervalo, o 2º tempo; no fim de jogo fica a faixa do fim). A
  comemoração que a cena encerra no gol + 149 deixa o passo da saída NEUTRO (`golNeutro`: a mesma entrada por tick com e sem
  a cena). Pulada antes de o cartão subir, volta o ícone de sempre. Ninguém da cena passa por cima da bola parada
  (`CENAS.bola`; a página desenha a do mundo); o plano da torcida anda no trilho do pré-jogo do estádio de forma própria
  (`ajustePlano`). "Cenas <small>ligadas</small>" na linha das cenas do "Modo de jogo" (3 botões que crescem pelo texto: numa
  linha a mais a pausa rolava em 844×390); `?cenas=0|1`; desligada com webdriver/prints/demo; online = o ícone de hoje; sem o
  módulo baixado = o ícone. API `__golaco.cenas`. Testes: `teste-cenas` (Node, padrão: A canhão de 144 com os treinadores
  onde os vivos ficam, A-L 48 vermelhos na lateral de cá, B, E, F, G, P os trilhos das plantas) e `teste-cenas-tela`
  (navegador). Download inicial: folga 1434 → 1399 KB.
- **Cena do intervalo** (dono, 22/10: "a cena de intervalo"; PR 3 do `PLANO-CENAS.md`, contrato "Cenas das paradas"):
  `js/cena-fim.js` (puro, sob demanda; já com a interface do fim de jogo do PR 4) + o GUARDADOR de lances
  (`render/lances-guarda.js`, puro: até 6 lances de ≤ 6 s, jogadores a 30 Hz em Int16 1/4000 m, bola/relógio/corte a 60 Hz,
  ~5,7 MiB fixos alocados na 1ª partida; o gol guardado no `posGol` e a parada A/B no passo antes da montagem, com ou sem
  replay) tocado num MINI-ANEL pelo diretor com fonte (`iniciarReplay(ro, {fonte, aoFim})`: o fim volta à cena). O laço fica
  parado no tick do `intervalo` até o plano `geral`; ali solta e a `saida` do 2º tempo acaba a cena no MESMO tick/hash de
  `?cenas=0`. Tarja do placar com os autores e painel de estatísticas do 1º tempo (exceções escritas à "sem narração", só
  dentro da cena). A súmula passou a import ESTÁTICO (sempre na partida; escanteios na bola morta, faltas por time,
  porTempo; o `resultadoTM` não muda) — o "sem `?tm` o download não cresce" deixou de valer para ela (folga 1399 → 1347 KB).
  Comandos: Toque/Enter/A = próximo bloco (no geral, a saída), "Pular" (toque) = a saída, Esc/P/Start = a pausa (Editar time).
  Lição: cena POR BLOCOS precisa da BORDA do aperto (`F.botoes = ent.botoes`; com `&=` o botão segurado contava como novo a
  cada quadro e atravessava os blocos). Testes: `teste-cenas` C, `teste-lances-guarda`, `teste-ponte-tm` P7/P7b,
  `teste-cenas-tela` I (e C12d).
- **Cena do pós-jogo** (dono, 22/10: "a cena de pós jogo"; PR 4 do `PLANO-CENAS.md`, contrato "Cenas das paradas"): a mesma
  `js/cena-fim.js` com `planejarFim(m, 'fimDeJogo')` — apito → vencedor/perdedor (empate: neutro) → cumprimentos → TROCA DE
  CAMISA (1 par de adversários de linha pelo hash do jogo, abraçados, cada um com a camisa do outro: o kit misto
  `troca:<camisa>:<resto>:<num>` do `render/jogador3d.js`, com o patrocínio da camisa na versão de teste — 0 chamada a mais
  medida no celular, manequim e corpo novo) → os treinadores se cumprimentam → aplauso → torcida (festa do bandeirão/
  sinalizadores de quem ganhou, vaia de quem perdeu) → MELHOR EM CAMPO (`sumula.js melhorEmCampo`; a nota pela mesma conta
  do `jogador` do `resultadoTM`, que ganha só o campo OPCIONAL `melhor: {lado, tmId, nome, nota}`) → placar final com os
  autores → estatísticas da partida (não no TM) → a faixa final com "Melhores momentos" (até 6 lances do guardador, os gols
  primeiro, ≤ 30 s; o Pular volta à faixa). ~34,5 s (36 com a troca; empate 32/33,5; o empate que continua no TM é a versão
  curta, 14,5 s — `partida.empateContinua`, que o TM v375 manda por modo: `tm3d.js empateContinuaDe`, liga = false,
  mata-mata = a mesma conta do onDone; sem o campo, curta). Fora do online o laço fica
  PARADO no tick do `fimDeJogo` até "Jogar de novo" (em `fim` só o tick andaria); NO ONLINE a cena roda sem segurar (o
  lockstep segue). O resultado do TM continua gravado no apito (a cena não atrasa nada). Tarjas do melhor em campo, do
  placar final e o painel: exceções escritas à "sem narração", só dentro da cena. API `__golaco.cenas` (tipo 'fim':
  `fimDeTeste({placar})`, `melhoresMomentos()`, `historicoPosJogo`, `faixaFinal`); `?troca=0` tira a troca. Testes:
  `teste-cenas` FIM (56 fins nos 3 desfechos; `--sem-fim`/`--min-fim` trocam a amostra), `teste-ponte-tm` P8 (`--base` compara
  o resto do resultado com a súmula da base), `teste-cenas-tela` F (navegador). Lição: a cena do fim é a 1ª com os 22 em campo
  o tempo todo — quem foge da lente, a 2ª fileira de câmeras, quem está dentro do gol/atrás das placas no apito e o trilho da
  torcida só apareceram com 7 amostras de 56 fins (uma amostra só passava).
- **Pré-jogo** (pedido de 11/10; `PESQUISA-PREJOGO.md`, contrato em `CONTRATOS.md`): antes do 1º passo (tick 0; o apito
  da saída só no fim; hash igual) — abertura "Toque para começar" (libera o som; desde o item 64, com a tela antes do jogo
  ligada, ela fica CALADA atrás da tela e o gesto do som é o "Jogar partida" dela), aéreo de fora, fachada com a torcida
  chegando, o estádio por dentro, túnel, entrada com os árbitros, plano alto da fila se formando, a câmera passando pela
  fila de cada time, 4 cortes de torcida/estádio e as escalações no campinho (cada time grande, ~10 s, o mesmo fundo; a 1ª
  sai e a 2ª entra). Puros: `cortejo.js` (22 + 3 árbitros saem do túnel pela locomoção do jogo num mundo à parte; fotos e
  fila montada), `prejogo-roteiro.js` (completo ~81 s, curto ~41 s, só escalação ~21 s; trilhos Catmull–Rom centrípetos),
  `estadio-forma.js` (sólidos onde a câmera não entra + o lado de fora). Desenho: `render/prejogo.js` (diretor),
  `render/estadio-fora.js` (fachada, cobertura, cantos, túnel por dentro, esplanada, bairro, prédios, carros, torcedores —
  SÓ no pré-jogo: a TV do jogo fica dentro da arquibancada de cá), `prejogo-tela.js`, `escalacao-tela.js`, `campinho.js`
  (o campinho do editor), `css/prejogo.css`. Pular: toque/Enter/A = próximo bloco; Pular/Esc/Start = jogo. Pausa → "Modo de jogo"
  → "Pré-jogo da partida" (cada toque: completo → curto → só escalação → desligado; padrão completo; fora das opções
  porque a pausa tem de caber sem rolar no celular deitado); Reiniciar no meio = só escalação. **Desligado** com
  `navigator.webdriver`, `?prints=1` e `?demo=1`; `?prejogo=1|curto|escalacao|0` força. Testes: `teste-cortejo`,
  `teste-prejogo-roteiro` (padrão), `teste-prejogo` (navegador, CI); prints `tools/prints-prejogo.mjs` (folhas de contato).
  Celular Média: pior plano 35 chamadas / 122 mil triângulos (meta ≤ 40 / ≤ 130 mil). O HUD não aparece no pré-jogo (por
  desenho). As placas de cá ganham um vão na frente do túnel SÓ no pré-jogo (recorte por `clippingPlanes`; no jogo a bola
  bate nelas) — o cortejo passava por dentro delas; celular em pé no pré-jogo = pausa (tempo e som).
  **Passada natural** (item 61; dono, 23/10: "parecem que estão marchando, parecendo NPC"; contrato "Passada natural fora da
  partida (item 61)", `PESQUISA-PREJOGO.md` §10): `js/marcha.js` (puro, FORA do fecho) dá a cada um a SUA fase da passada e o
  SEU ritmo (×[1; 1,07] pelo id) e uma CAMADA do desenho depois da pose — o braço contra a perna do mesmo lado, o cotovelo que
  dobra à frente, a pelve ±4° e o tórax ±3° ao contrário —, com o estado filtrado por ator e a faixa de 2,6–3,2 m/s em que ela
  VIRA a pose do jogo. Vale no cortejo (`poseAndante`; a saída do parado em rampa τ 0,7 s que cai no mesmo ponto do caminho, os
  árbitros pré-rolados, o rumo ≤ 2,2 rad/s), nas cenas (intervalo, fim, cartão, substituição), na comemoração (pela página,
  `avancarComMarcha`: a `comemoracao.js` é do fecho) e nos treinadores (só a pelve e o tórax). Corpo novo: `render/esqueleto.js
  maoSolta` (o braço solto com a dobra do jogo, também na partida). A partida não muda (`fecho-hash --diff` 0, hash IGUAL); o
  quique da pelve (~13 cm) e o calcanhar ficam para o mocap (itens 50–52, que entram no lugar do `marchar`). Teste:
  `teste-marcha` (padrão; o cortejo e as cenas nos dois corpos, guardas por boneco e por tick). Lições: quem nasce junto
  (`criarJogador`, `recriarAtor`) nasce com a mesma fase — sem espalhar pelo id, toda cópia anda no mesmo pé; a `saida =
  {ritmoVoo}` sem `pe` no `passoPassada` é um contrato implícito com o fecho (G7 do `teste-marcha`).
  **Escalação em pé** (item 29, dono 17/10; PR #614; `PESQUISA-PREJOGO.md` §9): o campo inteiro com o GOL embaixo (L/A
  0,80–0,85, as marcas no tamanho real: `campinho.js svgCampinho(true, largura)`), a carta da ponta 6 px para dentro ou centrada
  sobre a linha, a mesma caixa nas duas folhas e as cartas de cada uma pelos nomes dela (`escalacao-tela.js tamanhosDasFolhas`),
  nome e posição na TM Cond medidos pela tabela (`letra-cond.js`: a maior entre a exata e a dos avanços arredondados ao px — o
  Chromium do CI arredonda), com a reserva por `size-adjust`. Testes: `teste-escalacao-campo` (Node) e `teste-prejogo` 4b/15
  (`--so-esc`). Lição: copiar da referência a régua da BORDA da peça, não a do centro (o "9% para dentro" da Globo, com a nossa
  carta 2,4× maior, deixava as pontas tangentes).
- **Regras e controles** (pedidos do dono de 11/10: "se eu deixo o meu jogador parado, ninguém pega a bola", "o botão de
  pressão não funciona", "não consigo mexer com o goleiro", "só pega com a mão dentro da área", "não pode recuo"; tudo só
  na partida — o treino segue bit a bit igual): condutor parado/lento (< 2 m/s) → o bote da IA alcança a bola parada no
  pé (ganha pela chance da DIVIDIDA; `boteErrado`) e o gatilho de ESTADO `IA_DEFESA.lento` põe o 1º homem a 0,2 m da bola
  e o 2º na cobertura (`FALTAS.bote.lento` 0,4); PRESSÃO = quem CHEGA PRIMEIRO persegue em disparada e disputa a bola
  pela velocidade, do lado do gol, com o 1º homem da IA já apertando chama outro, e setas âmbar acima dele
  (`pressionadorVisivel`) — D1 (dono, 23/10: "preciso do botão de pressão funcionando"; item 18 da FILA): um toque vale
  ~1 s (`pressao.validade` em s, só com o time defendendo; qualquer retomada encerra o pedido, também a do goleiro com a
  mão: `m.possePorTime` e `encerrarPressao`), o chamado tenta o bote correndo junto do condutor (trava "embalado" pela
  conta do `forcaContato`, a menor entre a própria e a relativa que fecha nele, `boteContidoDoChamado`; as de "por trás" e
  do corpo entrando ficam), a marca só troca de jogador com `histerese` 0,5 s (condutor) / `histeresePasse`
  1,0 s (passe da IA) e o O/RB preso como PEGAR vira PRESSÃO quando a fase vira defesa (`entrada.js RELE_NA_DEFESA`; o
  replay que começa com ele segurado não o vê como aperto novo: `main.js iniciarReplay`, `teste-replay` C7);
  todas as posses, humano parado, 1 s de botão: ganhar a bola em 3 s +2,3 → +9,4 pontos (`teste-pressao-humano` M9–M12).
  A C1 (PRESSÃO com o analógico solto faz o PRÓPRIO controlado apertar, `entradaPressaoPropria`) está LIGADA
  (`DEFESA_HUMANO.pressao.controlado` = true — dono, 24/10: "meu jogador aperta também"; +9,4 → +13,1 pontos); goleiro (`regras-goleiro.js`, IFAB 12.2/12.3/16): mão só na própria área, sem recuo (o
  goleiro domina com o pé; a IA dele passa curto ou dá chutão; a IA de linha só recua seguro), PEGAR (O/RB/botão que só
  aparece com ele com a bola no pé) com recuo ou com a bola que soltou = tiro livre indireto, 8 s com a bola nas mãos =
  escanteio (anel âmbar sem texto nos últimos 5 s; a reposição automática do humano saiu — a demo e a IA repõem),
  TROCAR segurado 0,4 s = o goleiro, o analógico o move sem a bola e com ela nas mãos até a borda da área (PASSE rola,
  LANÇAMENTO/CHUTE é o chutão, ENFIADA solta no chão); tiro de meta com os adversários fora da área na montagem.
  Testes: `teste-parado`, `teste-pressao-humano` (pareado com × sem o botão, `tools/lib/pressao-pareada.mjs`),
  `teste-goleiro-regras` (padrão); `teste-controles` (marca, PEGAR, anel). Limite físico anotado: do parado o corpo anda
  ~3,2 m no 1º segundo (o "≥ 2 m mais perto em 1 s" do diagnóstico fica informativo). Painel (144, base × agora): as
  regras tiraram gols fáceis de 6 a 16,5 m e as defesas nessa faixa foram a 60,8% (meta 55–60%) — `GOLEIRO.logit.c0Partida`
  −0,1 só na partida → 59,0% (total 68,0%, de fora 86,8%, gols 2,13 = base); nada que estava na meta saiu.
  Contraprova: PEGAR só com a bola no pé ou solta a ≤ 3 m/s (`GOLEIRO.pegaVMax`; martelando o botão o goleiro controlado
  pegava todo chute a ≤ 1 m do corpo), colado na linha do gol o goleiro com a bola nas mãos não vira para o gol nem a
  solta além dela (`GOLEIRO.soltaLinha`; virar fazia gol contra), a câmera corta no `corteBolaParada` do tiro de meta
  (testes: `teste-goleiro-regras` G3c/G5d, `teste-estadio` item 13).
- **Cavadinha com dois toques no CHUTE** (dono, 12/10; `acoes.js`, `ACOES.cavadinha`, contrato no CONTRATOS.md): o 2º
  aperto do CHUTE (K, B, CHUTE do celular — o mesmo botão, nada novo na tela) antes de o chute do 1º tocar na bola vira
  cavadinha, de qualquer lugar (também pênalti/tiro livre direto), mirando pelo analógico; a força do 2º toque deixa mais
  alta. Só do humano (`j.porHumano`: entrada sem `ia`); um toque do humano nunca é cavadinha; a IA (e a demo) seguem com
  a automática do goleiro adiantado. Medido: o chute sai 50 ms depois de soltar, então o 1º toque RÁPIDO (< 0,18 s)
  espera a janela de 0,15 s (contato +117 ms parado; correndo, no 1º apoio depois dela, até +267 ms) — só o aperto NOVO
  (`carga.novo`; o botão segurado de antes da troca de controle chuta na hora); o chute carregado sai no mesmo tick de
  antes. Bola parada: o CHUTE só cobra pênalti (Panenka, #475: contra o goleiro que mergulha 97% de gols, contra o que fica no meio 100% defendidas — teste-cavadinha H4;
  calibrar é decisão do dono) e tiro livre direto; no resto dois toques não fazem nada; a cobrança da demo leva `iaCobra`
  (a IA repete o botão na cobrança — sem a marca virava cavadinha; a página `?demo=1` passa a mesma marca em toda a
  entrada da demo — `main.js entradaDoTime` — e os achadores `comoPagina` também). Entrada: soltar e apertar de novo
  sem passo no meio vira solto + apertado (`entrada.js` `passoUsou`/`limparPulsos(true)`; antes o toque duplo rápido
  virava um aperto só; fora do laço — replay — `limparPulsos()` zera também o que o passo viu, e o `passoUsou` vem
  ANTES do passo: a tecla segurada no começo do replay, solta e apertada de novo, pula). De longe a pedida nunca sai mais
  rápida que o chute mais forte do jogador (sem o teto saía a até ~70 m/s). Limite medido (teste-cavadinha L): parado,
  intervalo > 150 ms ou 1º toque ≥ 0,18 s = chute. hash-igual IGUAL; hash-partida: demo IGUAL, humano IGUAL com a janela zerada e a cavadinha
  desligada (só a cavadinha muda a partida). Teste: `teste-cavadinha` (padrão; `--js` mede a base) e `teste-controles`
  (K, B, CHUTE duas vezes, reaperto no mesmo quadro, repetição da tecla, toque cancelado). Pesquisa: `PESQUISA-ETAPA2.md` §2.7a.
- **Área técnica, treinadores e as câmeras 3 e 4 do replay do gol** (pedidos de 12/10; `PESQUISA-ESTADIO.md` §12–§13,
  contrato "Área técnica, treinadores e as câmeras 3 e 4" no `CONTRATOS.md`): as duas áreas técnicas (Regra 1) na malha das
  linhas; dois treinadores FICTÍCIOS (`js/tecnicos.js`, puro, ids 210/211, kits `tecnico0`/`tecnico1`) com a locomoção do
  jogo num mundo à parte, só lendo a partida (hash igual): observam, instruem, aplaudem, reclamam, comemoram e sentem o gol,
  nunca saem da área nem tapam a TV; `treinadorDoTime(T, t)` é o GANCHO da frente `golaco/cenas-jogo`. Replay do gol: TV →
  atrás → [lateral] → 1ª PESSOA do autor (0,6×; olho estabilizado dentro da cabeça, sem balanço; giro ≤ 85°/s; o gol no
  quadro antes do chute) → VISÃO DO TREINADOR (o que ele vê → corte → ele reagindo) → [checagem]; "Pular" em qualquer plano.
  Testes: `teste-tecnicos` (T1–T16, padrão), `teste-replay-anel` G1–G13 (28 partidas), `teste-replay` G1–G6 (celular
  844×390 Média: chamadas e CPU por plano), `teste-tecnicos-tela` (CI). A animação da passada balança a cabeça até ±9 cm:
  o "≤ 6 cm do olho bruto" da 1ª pessoa vale na horizontal. Contraprova (15/10): os planos novos procuram o último corte
  até o GOL (um corte entre o chute e o gol fazia a câmera da 1ª pessoa pular 52 m; sem corrida antes do chute, sem 1ª
  pessoa — B19 e `teste-replay` G7); a lateral do golaço decide o z uma vez por plano (pulava 2,5 m ao passar por um
  treinador — T15); o treinador que andou numa cena com o mundo parado (substituição) marca corte no anel
  (`REPLAY.saltoTecnico`; deslizava ~3 m no replay — `teste-tecnicos-tela` V7); o gol roteirizado `{marcarChute}` tem 60
  passos de corrida antes do chute (o corte do teletransporte fica antes dele).
- **Motor 3D do Total Match** (dono, 15/10: "pode trocar o antigo pelo novo? e colocar as coisas certas? e na partida,
  quero que a logo dos times, torcida, e estádio, estejam adaptáveis a cada time"; contrato "Ponte com o Total Match" no
  `CONTRATOS.md`): o TM (`legacy-total-match/js/tm3d.js`) abre `golaco/index.html?tm=<id>` num quadro com o pedido v2 em
  `localStorage["tm3d:pedido:<id>"]` (os dois times com 18 jogadores, a vaga da prancheta, uniformes e a IDENTIDADE: o
  mesmo escudo que o TM mostra — real na edição pro, gerado na pública, desenhado no Ultimate —, estádio, liga; a
  partida com mando neutro, público e clássico). Lado do golaco: `ponte-tm.js` (lê o pedido na importação, postMessage
  `tm3d:pronto/fim/sair`), `tm-times.js` (puro: ids 1001+/2001+, formação do TM → as 6 daqui, húngaro pelo slot,
  atributos do TM sem desequilibrar), `sumula.js` (puro: gols com autor/contra/pênalti/assistência, cartões, chutes, no
  alvo, posse, nota do travado → o resultado do TM). Time 0 = mandante do TM; o HUMANO é variável (`criarPartida({humano,
  trava})`, `m.timeHumano`); "só o meu jogador" (Rumo ao Estrelato) = `m.trava` em `assumirControle` + TROCAR/GOLEIRO
  mascarados. Pausa do TM: "Simular o resto" (passoPartida em pedaços de 30 ms sem desenhar), sem Reiniciar; fim com
  "Voltar ao Total Match" (desde o item 58 os dois no fim da lista; no fim de jogo o Voltar ao TM sobe para o 1º). Identidade por time (`identidade.js`, puro; padrão = as constantes de hoje):
  escudo no placar/escalação/abertura/placas/bandeirões/fachada, uniformes sem confusão (ΔE₀₀), torcida/cachecóis/faixas/
  mosaico/cadeiras pelas cores e nomes, nome do estádio do mandante, ocupação pelo público. Cara do TM só com `?tm`
  (`<html class="tm">`, `css/tm.css`, `js/tm-cara.js`, `assets/tm/` com a Inter e a logo do próprio TM). **Sem `?tm` nada
  muda** (hash-partida e hash-igual IGUAIS; o download do `teste-carga` não cresce: o que é só do TM entra por import
  dinâmico). Testes: `teste-ponte-tm`, `teste-identidade` (padrão), `teste-tm-tela` (navegador, fora do CI); ponta a ponta
  com o TM: `node legacy-total-match/ferramentas/testar-3d.mjs`. Pausa do TM: o submenu "Modo de jogo" vira "Cenas da
  partida" (pré-jogo e substituição, sem os treinos). Nota do travado na escala do Rumo ao Estrelato (média ~7,2, ≥ 8 em
  ~25%, como a simulação do TM).
- **Estádio de cada clube no pré-jogo** (dono, 15/10: "pesquisa como eles são e altera eles nas cenas pré-jogo ... com
  todos os estádios"; contrato "Estádio de cada clube no pré-jogo" no `golaco/CONTRATOS.md`): na edição PRO (pedido
  `edicao: "pro"`, jogo não neutro) o estádio REAL do mandante sai da base `golaco/assets/tm/estadios.json` (os 524
  estádios do TM pesquisados — foto do TM + web; a pesquisa com as fontes em `golaco/tools/estadios/pesquisa.json`;
  homônimos pelo clube mandante): fachada por estilo (vidro, concreto, metal, membrana, tijolo, treliça, painéis;
  `render/fachada-estilos.js`, só baixado nesse caso), cores e LED, cobertura total/lados/parcial/nenhuma, cadeiras
  (liso/misto/faixas/mosaico, também no jogo) e o nome real na placa. Edição PÚBLICA, jogo neutro ou estádio fora da
  base: o Estádio Golaço de hoje com o nome "Estádio Total Match" e o mosaico "TOTAL MATCH". A geometria não muda (trilhos
  de câmera e a bola). **Forma própria** (dono, 16/10: "não tem nada a ver com o maracanã"; 21/10, depois de ver a prévia:
  "quero isso com todos os estádios do jogo, ele pesquisou o estádio, olhou direitinho e fez detalhes certinho"):
  `js/estadio-planta.js` (puro, a fonte única das contas: forma, lugares da torcida, sólidos da câmera, trilhos) com a 1ª
  família, a TIGELA OVAL COM ANEL DE COBERTURA (o Maracanã de hoje, medidas reais; `estadios.json` → `forma`), e
  `render/estadio-real.js` (o desenho, sob demanda, com o entorno próprio do Maracanã: Maracanãzinho, trilhos, Mangueira,
  Cristo); 4 rodadas com fotos de referência. Teste `teste-estadio-forma` (padrão). **Plano dos lotes (dono, 21/10:
  "em lotes")**: (1) publicar o Maracanã; (2) as outras famílias — 4 arquibancadas à inglesa (cantos abertos/fechados),
  arena moderna fechada, com pista de atletismo, pequeno —; (3) lote 1 de estádios: os 56 do Brasil (e o Centenário de Caxias do Sul, homônimo: item 8, PR #670) + os 58 com ≥ 50 mil
  lugares (pesquisa de cada um: forma, medidas, anéis, cobertura, fachada, marcas próprias e entorno; detalhes próprios
  nos famosos); depois os outros 409 em lotes, um PR por lote. **Planta genérica** (lote 1, 21/10; contrato "Estádios de
  forma genérica" no `CONTRATOS.md`): `js/estadio-generico.js` (puro; a mesma interface da do Maracanã) + `render/estadio-generico.js`
  (sob demanda) para as 5 famílias; a forma de cada estádio sai da pesquisa por `tools/estadios/gerar-formas.mjs` e da revisão
  contra as fotos (`tools/estadios/ajustes-forma.json`); conferir com `tools/prints-estadios.mjs` (folha por estádio) e o
  `teste-estadio-generico` (a base inteira). Os defeitos que se repetem na revisão viram CAMPO da forma (talude, `cob.comp`,
  torres de luz por lado, cadeiras em setores/raios, bola, cubo; lista no contrato), não ajuste estádio por estádio. Pesquisa grande: o Workflow roda só 2 agentes por vez nesta máquina — para
  ~100 estádios, agentes em segundo plano (Agent) gravando cada fatia num arquivo andam ~4× mais rápido. Mexeu em main.js,
  hud.js, partida.js, acoes.js ou nos desenhos de estádio/torcida? Rodar também `teste-tm-tela` e o `testar-3d`.
  **Pilares e torres no pré-jogo** (PR #703): `cob.vao: {ca, la}` (m sem pilar no meio do lado) e `vao` na marca `torres_luz`, no
  `ajustes-forma.json` (24 estádios dos lotes 1 e 2): o pilar a 5–10 m da lente cobria até 11% do plano geral. A guarda G11 do
  `teste-estadio-generico` (`tools/lib/colunas-plano.mjs`) cobra a base inteira; estádio novo que reprovar: pôr o `vao`.
  **A torcida na frente da lente** (item 149, PR #704): no plano `alto` a bandeira de mastro cobria de 5% à tela inteira em 188
  estádios; ela sai no corte (`render/bandeiras-lente.js`, que chega com a planta genérica) e volta no fim. Guarda
  `teste-torcida-na-lente` (a base inteira, com e sem clássico, as 3 qualidades). Lições: a peça que atravessa a lente some de uma
  malha grossa (malha fina a menos de 4 m); a bandeira da Baixa é parada e a da Alta balança: conferir a página na mesma qualidade; código que só um estádio usa chega com a planta
  dele (no `prejogo.js`, que é do 1º quadro, a folga do `teste-carga` caiu a 114,8 KB).
  **Lote 2** (PR #676, 10/12; 128 estádios de 30 a 50 mil lugares; 233 com forma; as escolhas no "Depende do dono" 55):
  - A pesquisa por script, só com páginas públicas: o OSM (API 0.6) numa caixa em volta da coordenada do Wikidata (SPARQL), a
    Wikipédia em inglês pelo HTML e a foto do TM em folhas de contato. A Overpass e o stadiumdb não respondem nesta máquina; as
    miniaturas do Commons dão 429, que passa com espera e nova tentativa (quando a de 1280 não sai, a de 1920 costuma sair).
  - A lista de cada lote em `tools/estadios/lotes.json` (a meta G10 do `teste-estadio-generico` cobra os lotes entregues); a
    revisão pelas folhas do `prints-estadios` (`--retomar --dpr 1`), em 4 planos lado a lado com a foto.
  - O forro das plantas genéricas passa pelo `comForroNeutro` (`render/estadio-generico.js`; `teste-estadio` 18): a face de
    baixo de um teto só recebe a luz do hemisfério de baixo, que tem a cor da grama — a cor dela vira a luminância dela ali.
  - Lições: a cúpula vai num fundo, nunca no lado de cá (bate no trilho da fachada: G5); cantos `parciais` com arquibancadas
    fundas de 2 anéis sobrepõem cadeiras (item 142); o gerador lê das notas o número das colunas e a cor da pista; a 2ª cor dos
    painéis é um tom neutro (com a cor do clube, metade do mosaico sai vermelha ou rosa); a cor padrão dos mastros é amarela (dar
    a cor quando eles são brancos); o Wikidata às vezes devolve o estádio antigo, já demolido, de mesmo nome (o Corona, o de
    Samsun): conferir o nome do contorno no OSM; fotos do TM podem ser de outro estádio (5 no lote 2): conferir cada uma na
    revisão; testes de navegador com tempo (`teste-tm-tela`, `testar-3d`, `teste-estadio` 16h, G7) reprovam com carga acima de
    ~12 numa máquina de 4 CPUs, na main também — decidir com carga baixa, um processo pesado por vez.
  **Lote 3** (PR #679, 11/12; os 112 de 20 a 30 mil lugares; 345 com forma; as escolhas no "Depende do dono" 59) e o item 142:
  - A mesma pesquisa por script do lote 2: o Wikidata (EntitySearch com nomes alternativos, conferido pelo país e pela coordenada),
    o OSM, a Wikipédia e as fotos do TM achadas pelo clube na linha "(, liga/Clube)" do `CREDITOS-imagens.md`, em folhas de contato.
  - A entrada da pesquisa leva `lote` e o `lotes.json` o `piso` de cada lote: o G10 cobra toda a base acima do piso do menor lote
    entregue. Regra nova do gerador vale pelo `lote` da entrada (a 2ª cor neutra dos painéis, `cor2Paineis`, do lote 3 em diante):
    as formas dos lotes já revistos ficam iguais byte a byte.
  - Item 142: nos cantos parciais (mistura de ±9°) as fileiras por metro viram espirais e a ÚLTIMA fileira de cada θ (a que fica
    com a sobra até o fim da faixa) caía ao lado da última de outro θ, na mesma altura; ali a cadeira dela só existe a ≥ 0,6 m da
    fileira da frente (`estadio-generico.js`, só nos parciais: nos outros cantos tiraria 1–7 cadeiras de 65 estádios sem defeito).
  - Lições: a busca do Wikidata erra com nome comum (6 de 112: o estádio antigo de mesmo nome, outro estádio, uma estação, um
    consultório) — conferir o rótulo e o nome do contorno do OSM; a sustentação por pilares e as torres de luz do lado de cá põem
    uma coluna no meio do plano geral do pré-jogo (os 26 com pilares dos lotes 1 e 2 têm o mesmo risco); arquibancadas inglesas de
    cantos abertos e populares de pé medidos pelo OSM dão a grade em 0,4–0,7 da capacidade (subir a profundidade pela capacidade e
    dizer nas notas); fotos do TM de outro lugar (4 no lote 3, uma era um palco a 4 km do estádio): olhar todas na folha de contato
    e conferir a coordenada da foto no Commons; a tarefa em 2º plano do Bash morre aos 30 min sem `timeout` maior (os prints dos
    112 levam ~45 min: `--retomar`); o testar-3d item 106 reprova com carga ~12 também na main.
  **Lote 4** (PR #682, 11/12; os 116 de 10 a 20 mil lugares; 461 com forma; as escolhas no "Depende do dono" 62):
  - A mesma pesquisa por script (`tools/estadios/pesquisa-forma-lote4-a…g.json`, `lote: 4`); o G10 cobra toda a base com ≥ 10 mil.
  - Regras novas do gerador pelo `lote` (os lotes 1 a 3 iguais byte a byte): com a cobertura parcial ou nenhuma e sem `torres_luz`
    na pesquisa, as 2 torres de luz do lado de lá (lote ≥ 4; sem elas o desenho punha um poste a cada 7,5° no alto das arquibancadas
    descobertas — a régua dos grandes — e, no `pequeno`, 2 das 4 torres de canto do lado de cá); o `cob.comp` lido da pesquisa
    (`cobertura.comprimento_m`; sem ele a chave não entra). Homônimo de outra cidade: `pesquisa-forma-homonimos.json` com a
    `cidade` e o clube (o Romeo Menti de Castellammare di Stabia).
  - Lições: nos de 10 a 20 mil a grade pelas profundidades do OSM PASSA da capacidade (os corredores e as escadas dentro do
    contorno: 1,25–1,8 em 28 de 116) — a escala pela capacidade vale nos dois sentidos; o Wikidata erra também pela CIDADE (o
    Avanhard de Luhansk no lugar do de Rivne, o São Miguel de Gondomar no de Ponta Delgada): conferir a coordenada contra a cidade
    do clube; o slug do clube se repete entre ligas (o Libertad do Equador pegava a foto do do Paraguai): a foto pelo prefixo da
    liga; o lado sem arquibancada é risco para o G5 do teste-camera (a fumaça dos sinalizadores daquele fundo entra no escanteio do
    lado de lá) e os fundos de profundidade 0 com recuo pequeno entortam as fileiras de trás das laterais (o E4 do
    teste-cadeiras-estadios: subir o recuo do fundo); o `--retomar` do prints-estadios pula o estádio que tem a folha
    `<chave>.png`: para refazer, apagar ela também.
  **Lote 5** (PR #686, 11/12; os 62 abaixo de 10 mil lugares; os 523 com forma; as escolhas no "Depende do dono" 66):
  - A mesma pesquisa por script (`tools/estadios/pesquisa-forma-lote5-a…e.json`, `lote: 5`); o `piso` 0 no `lotes.json`: o G10
    cobra a base inteira, e nenhum estádio fica sem forma.
  - Regra nova do gerador pelo `lote` (os lotes 1 a 4 iguais byte a byte): com a oposta vazia e a principal com arquibancada, a
    principal vai para o lado de lá e o lado vazio fica no de cá, as marcas com lado trocando junto menos as torres de luz
    (lote ≥ 5; sem ela a TV via o jogo contra um campo vazio e as quinas dos sinalizadores caíam no fundo junto do canto de lá:
    a fumaça a 6,5–6,7% do quadro do escanteio, o G5 do teste-camera — o mesmo defeito do Bosuil no lote 4).
  - O piso do G2 do teste-estadio-generico: 3 mil torcedores ou metade da capacidade real, o menor (nos de 2.500 lugares a grade
    de verdade dá ~1.800). Sem estádio sem forma na base, o item 14 do teste-prejogo passa o Suppici e o BUKO pelo caminho da
    forma que não carrega (o `js/estadio-generico.js` servido com a planta nula) e o E9 dos sem forma do teste-cadeiras-estadios
    mede capacidades fixas.
  - Lições: o QID do crédito da foto do TM é o do estádio DA FOTO — quando a foto é de outro estádio (3 no lote 5: o Kolos de
    Boryspil, o Complejo Rentistas, o Tivoli antigo) ele leva ao estádio errado: conferir a coordenada contra a cidade do clube;
    o estádio do OSM mais perto da coordenada pode ser o vizinho (o Centenário no lugar do Méndez Piana, o Viera no do Saroldi,
    a praça de touros no do Ipurúa): conferir o nome do contorno; sem coordenada no Wikidata, o Nominatim acha pelo nome (um
    pedido por segundo; com mais ele devolve vazio); nos pequenos a escala pela capacidade desce até 0,6 e a arquibancada rasa
    some (com menos de 2,5 m a planta não põe torcedor): no mínimo 4 m; teste que conta "os sem forma" da base fica sem amostra
    quando a base se completa — procurar esses testes antes (`semForma`, nomes de estádio fixos); o Commons e o
    upload.wikimedia.org dão 429 por horas seguidas a esta máquina: a miniatura de 500 px saiu depois de ~40 min, o original não.
- **Estádio Total Match** (dono, 02/12: "o estádio do total match podia ser bem mais legal né" → a "Arena icônica TM"; contrato
  "Estádio Total Match", `PESQUISA-ESTADIO.md` §22; item 141 da FILA, PR #676; as escolhas no "Depende do dono" 57): só desenho (fecho 0,
  hashes IGUAIS), só com `?tm` e o Estádio Total Match (a edição pública, o jogo neutro, o estádio fora da base); `?estadioTM=0`
  volta ao Estádio Golaço com o nome do TM. `js/estadio-tm.js` (puro): `FORMA_TM` = uma forma GENÉRICA da família arena (2 anéis
  com camarotes nos 4 lados, a cobertura em anel escura, as cadeiras verdes embaixo e grafite em cima, o telão `lado: 'cantos'` —
  novo na planta genérica —, 52 mil lugares) e `criarPlantaTM` = a planta genérica (os lugares, os sólidos, os trilhos, a festa, a
  sombra e os fotógrafos já conferidos nos estádios da base) + `P.tm` e o totem no sólido de fora; o LED (`ledBrilho` = `ledGLSL`:
  dia/noite por tipo, a faixa mais clara dando a volta na fachada à noite, o PULSO do lance pela onda da torcida — nasce na bola a
  80 m/s, pisca a 2,2 Hz, apaga em τ 2,4 s — e pelo ânimo dela); `pecasTM` (os arrays das peças, testados em Node).
  `render/estadio-tm.js` (sob demanda): a arena genérica com as peças do TM DENTRO da malha 'cobertura-estrutura' (o atlas do TM;
  a estrutura e as lâmpadas de antes pelo atributo `aTm`: 0 chamada a mais), a fachada genérica com a textura e o LED do TM (as
  lâminas diagonais na inclinação das letras da marca), a praça e o totem só nos planos de fora (`uFora`), as peças do lado de cá
  com a câmera dentro dele (`uSemCa`). Os uniforms do ânimo são os MESMOS objetos da torcida (`render/campo.js ligarTorcida`, no
  pré-jogo o `materialTorcida`; o `uTempo` por getter). Testes: `teste-estadio-tm` (Node) e `teste-estadio-tm-tela` (CI); o
  Estádio TM no S1 do `teste-sombra-estadio` e no P5 do `teste-fotografos`; folhas `tools/prints-estadio-tm.mjs`; a medida
  `tools/medir-prejogo-planos.mjs --publica`. Lições:
  - **A face dos camarotes e a testeira das plantas são CORDAS** das colunas do desenho (NCOL 96/128/176 pela qualidade): peça
    colada nelas segue as MESMAS colunas (`colunasDaVolta`) — pela curva de verdade a faixa ficava até 0,7 m atrás da face nos
    cantos (Baixa) e 0,48 m da testeira.
  - **Peça nova sem chamada a mais** entra numa malha que já desenha, com um atributo de tipo; o material novo refaz o que a malha
    tinha (a estrutura sem luz e as lâmpadas acesas só à noite, a cor de antes) pelo atributo.
  - **Faixa na face entre os anéis vai no ALTO dela**: na base ficavam 65 cabeças da última fileira do anel de baixo a < 0,4 m.
  - **Uniforms compartilhados com a torcida**: o objeto que ela muda no lugar (o Vector2, o Float32Array) se compartilha direto; o
    número que ela TROCA (`uTempo`) por um getter.
  - **Teste de pixels de um efeito ligado a outro módulo**: soltar os uniforms (objetos próprios) e parar a câmera (o mesmo `t` do
    plano); e a onda tem de ter CHEGADO (local ≥ 0) — com a origem no lado de lá e a idade 0 nada acendia (68 pixels × ruído 41).
  - **Com a máquina dividida (carga 45–70)** os lugares levam 939–1 298 ms contra a meta de 900 (131 ms em carga normal, como o G7
    da genérica): reprovou por carga, medir de novo com a máquina livre antes de mexer.
- **Modo Pênaltis 3D** (dono, 15/10: "crie uma versão só de jogador de pênaltis" → "modo de pênaltis 3d igual ao golaço, só
  que versão de pênaltis"; contrato "Disputa de pênaltis" no `CONTRATOS.md`): `?modo=penaltis`, "Pênaltis" no "Modo de jogo" e,
  no TM, "Pênaltis 3D" em "Mais modos" (`legacy-total-match/js/penaltis3d.js`, o pedido com `modo: "penaltis"`). `js/disputa.js`
  (puro; IFAB Regra 10: 5 alternadas com fim antecipado, alternadas, fila dos cobradores, moeda pelo `m.rng`) usa a MESMA
  cobrança do pênalti da partida (`partida.js prepararPenalti/cobrar`); o cobrador anda até a marca pela locomoção (`j.guia`
  de quem está 'parado' no `sim.js`); a câmera atrás do cobrador (o analógico pelo yaw dela); `js/disputa-tela.js` (bolinhas,
  só o CHUTE). Os dois só por import dinâmico. Sem o modo, `hash-igual`/`hash-partida` IGUAIS. Revisão (16/10): o goleiro
  que defende NA linha até o chute (Regra 14), a cobrança só acaba quando a bola não pode mais entrar (e depois dela nenhum
  gol conta), 'defesa' só com toque do goleiro, o goleiro da IA lê a cavadinha repetida, a semente sorteada sem `?semente`. Testes: `teste-disputa` (Node),
  `teste-penaltis-tela` (CI) e `legacy-total-match/ferramentas/testar-penaltis.mjs` (senha do Viverde só por `TM_SENHA_VIVERDE`).
- **Modo Livre 3D** (dono, 16/10: "um modo livre, como no fifa, um modo de treino, onde pode ter a quantidade de jogadores que
  eu escolher, contra a quantidade de jogadores que eu escolher, pode ser adaptável durante a partida, assim como a câmera";
  contrato "Modo Livre" no `CONTRATOS.md`): `?modo=livre`, "Modo Livre <small>N contra M</small>" no "Modo de jogo" e, no TM,
  "Modo Livre 3D" em "Mais modos" (`legacy-total-match/js/livre3d.js`, `TM.tm3d.jogarLivre`, pedido com `modo: "livre"` e
  `livre: {linha, goleiro}`; volta sem resultado). `js/livre.js` (puro; `config.js LIVRE`): o mundo da partida com `m.livre`
  (FORA do hash), 0–10 de linha por lado (o meu ≥ 1) + goleiro liga/desliga; mudar na pausa NÃO recomeça (quem sai vira
  buraco na vaga, quem entra aparece na vaga tática; o controlado nunca sai); sem relógio, impedimento (nem na IA:
  `LIVRE.linhaSemDefesa`), faltas e cartões (o bote que seria falta = contato sem apito, `BOTE_SEM_GANHAR`); a câmera da bola
  parada (#490) entra por cima das do Livre; R no meio do gol descarta o replay dele; time sem jogador de linha passa as cobranças ao outro; IA comprimida perto da bola
  com poucos jogadores e pressão Alta até 7 de linha. Ganchos `ganchosLivre` no `partida.js` (ligados pelo livre.js).
  Página (`js/livre-pagina.js`, submenus Jogadores e Câmera, Recomeçar/Bola no meu pé, API `__golaco.livre`), câmeras
  (`render/camera-livre.js`: TV, Aproximada, Ampla, Alta, Atrás, Jogador + Altura/Distância 0–20; Atrás/Jogador com o rumo
  FIXO do ataque do meu time, o analógico por ele; C/R3 cicla; nada atravessa arquibancada/placas; bola e controlado sempre no
  quadro) e `render/cantos-livre.js` (fecha os cantos de cá) — tudo SÓ por import dinâmico. Sem o modo, `hash-partida`/
  `hash-igual` IGUAIS. Testes: `teste-livre` (Node), `teste-livre-tela` (CI e deploy), `legacy-total-match/ferramentas/
  testar-livre.mjs` (senha do Viverde só por `TM_SENHA_VIVERDE`). Pendente para o dono: as câmeras novas também na partida.
- **Online 1×1** (dono, 16/10: "duas pessoas consigam jogar uma contra a outra, no modo jogável"; contrato "Online 1×1" no
  `CONTRATOS.md`, etapas 0–3): **troca de entradas** (lockstep com atraso D de 3–10 passos, sem rollback) — a simulação é
  determinística nos dois aparelhos (etapa 0: a pose e o húngaro do TM pelo `matdet.js`, `.sort(` com desempate total;
  `teste-math-proibido`), a partida aceita dois humanos (etapa 1: `criarPartida({humanos: [0, 1]})`, `passoPartida(m, {0, 1})`,
  a cobrança pela entrada do time do cobrador; `teste-dois-humanos`), `js/online.js` (puro, etapa 2: 6 bytes por entrada,
  D que só sobe, freio de quem está à frente, ações pelo canal confiável, hash a cada 60 passos; `teste-online` com a
  rede de mentira `tools/lib/rede-memoria.mjs`) e a página (etapa 3: `js/online-pagina.js` + `main.js quadroOnline` — só
  roda o passo com as duas entradas; replay/comemoração/pausa/celular em pé seguram só o MEU lado e o outro espera; menu e
  editor abertos = bit IA; pausa combinada 3 × 60 s; W.O.; dessincronia; `teste-online-tela` com duas abas pelo
  BroadcastChannel, `?online=<sala>&transporte=bc&lado=0|1&ia=1`). Lado do TM: `legacy-total-match/js/online3d.js` (sala
  `salas3d/{código}` no Firebase do TM, WebRTC com STUN e sem TURN, a ligação mora na página do TM e passa ao quadro por
  uma MessagePort — protocolo no topo do arquivo; `TM.tm3d.jogarOnline`). Testes do TM: `ferramentas/testar-online3d.mjs`
  (banco falso, WebRTC de verdade no loopback; `--golaco` = com o GOLAÇO de verdade). Sem o online, `hash-partida`/
  `hash-igual` IGUAIS. Cena de substituição (item 30, PR #622): a opção do anfitrião nos dois (`{tipo: 'opcoes', subst}`; sem a
  mensagem, "só a faixa": a cena é desenho e nunca dessincroniza); o `quadroOnline` segura só o meu lado e o pacote leva a
  marca E_CENA (bit 64 do byte 19; `online-pagina.js marcaCena`/`textoEspera`/`conexaoNoQuadro`, puros); W.O. e selo só pela
  falta de pacote; com o menu aberto nada pula a cena; `teste-online-tela` P8a–P8i e `teste-online` O13–O15. Pendente (fora da v1): TURN (precisa de conta de adulto) e
  rollback (o convite pela lista de amigos, o sinal no HUD e a volta depois de recarregar entraram no PR #674).
- **O Personalizar no online (item 107, categoria H)** (dono, 20/12: "faz cara, vai fazendo"; PR #701; contrato "Online 1×1", parte
  "O Personalizar no online", `PESQUISA-ESTADIO.md` §7.5.2; as escolhas no "Depende do dono" 80): na sala do Online 3D a tela antes do
  jogo tem Pronto · Visão tática · Personalizar; cada um edita SÓ o próprio time até o PRÓPRIO "Pronto" (final: depois dele o
  Personalizar fica desligado). O "acordo do tick 0" mora no `online-pagina.js` (só baixa no online; no `main.js` só os ganchos; o
  `online.js` e o fecho intocados): a escalação NORMAL (`escalacaoNormal`, validada pelo `validarEdicao` dela para ela mesma) vai pelo
  canal de controle ao abrir, a cada PRONTO do editor (provisória: o outro refaz o mundo do tick 0 e vê "{nome} mudou o time.") e no
  Pronto (a final); os dois recriam o mundo do tick 0 com as duas (`criarPartida({times})`) e trocam o hash dele (`hash0`): a saída
  conjunta espera as duas finais e o 1º PASSO espera os dois hashes IGUAIS (diferentes, a dessincronia de sempre, `s.dessinc` n −1).
  Sem a tela, a do pedido é a final; a página do outro de antes do deploy não trava (5 s sem o acordo depois do Pronto dele); o log
  da volta (item 44) leva as duas escalações; no par do Leilão, nada (a escalação é a da sala). Testes: `teste-online` O20,
  `teste-prepartida-tela --so personalizar` (O9a–O9f, parte própria no CI), `teste-online-tela` R0/R3. Lições:
  - conferir o estado inicial antes do 1º PASSO, não antes de sair da tela: esperar a mensagem do outro na tela custa um ida e volta
    pelo quadro lento do 3D atrás dela (a saída conjunta 72 → 229 ms);
  - mensagem nova do canal de controle precisa do "olá" ao abrir, da repetição no 1º pacote do outro (o BroadcastChannel perde o que
    sai antes de a outra aba abrir) e de uma saída para a página de antes do deploy (sem ela, a nova esperaria para sempre);
  - lógica que só o online usa vai no `online-pagina.js`: no `main.js` ela come a folga do download inicial (+10,5 KB → 114 KB, o
    piso é 120).
- **Bolas paradas no estilo FIFA** (pedido de 16/10; item 65, PR #601; `mira.js` na lógica; `render/bola-parada.js` +
  `mira-linha.js` SOB DEMANDA; PESQUISA-ETAPA4.md §12/§12.1, contrato "Cobrança mirada" no CONTRATOS.md): câmera atrás do
  cobrador no escanteio (alta, #600), falta, pênalti e tiro de meta do humano (e no pênalti contra), o analógico pela câmera
  dela. Na cobrança da PESSOA o analógico gira a mira, a carga é a força e a curva vem do Z/X, do analógico direito e, no
  toque, de segurar CHUTE/LANÇAMENTO e ARRASTAR para o lado (`entrada.js criarArrastoCurva`: os mesmos pulsos EFEITO_E/D, a
  lógica, o online e o hash iguais; sem botões CURVA). A linha é a física passo a passo (a bola real passa a 0 cm dela sem o
  erro do cobrador), desenhada com a cara do TM: fina, branca com contorno preto, largura fixa em px, sem seta; o ANEL verde
  onde a bola cai e o arco verde da curva junto da bola; sem painel nem texto. A IA não usa (hash-partida da demo IGUAL).
  Testes: `teste-mira`, `teste-entrada`, `teste-bola-parada-tela` (7: a mira pelos pixels) e `teste-hud-minimo --so-mirada`.
  **Download inicial** (`teste-carga` 4 MB): desde 21/10 os sons da torcida (~1,4 MB de MP3) baixam no 1º GESTO
  (`render/som.js`; antes dele nada toca) — 3,88 → 2,57 MB, folga ~1,4 MB naquele dia; hoje 3,57 MB, folga 442 KB (item 45,
  20/11); código novo que não precisa do começo continua sob demanda.
- **Carrinho (item 34)** (dono, 17/10 e 23/10: "preciso do botão de carrinho"; contrato "Carrinho (item 34)",
  `PESQUISA-ETAPA4.md` §18, PR #597): `js/carrinho.js` (puro, folha) = um PLANO montado no aperto (`j.carrinho`, como o
  `j.mergulho`) e um QUADRO puro do tempo (`quadroCarrinho`: a pelve cai pela gravidade em 0,25 s, impacto, deslize — ~1 s a
  4,75 m/s —, da parada até de pé 1,2 s no erro e 0,5 s no acerto), lido pela simulação, pela pose (`anim.js poseCarrinho`:
  as pernas copiadas do quadro, sem IK) e pelas cenas; o disparo em `defesa.js carrinho` (só o controlado, a bola viva e
  baixa, nunca no próprio time); a perna DESENHADA na bola (`contatosCarrinho`: segmento × segmento em 4 trechos por passo,
  sem sorteio) e no homem (`contatosHomemCarrinho` → `faltas.js faltaNoCarrinho`, os ÚNICOS sorteios: Regra 12 — antes da
  bola é falta, depois pela chegada, vermelho direto de qualquer lado, SPA na área sem cartão só no carrinho); L e X na
  defesa (com a bola alta e nos treinos, lançamento) e "CARRIN." na vaga 'e' no `pointerdown` (H1 10,98% em 568×320: peça
  nova de HUD na defesa do celular estreito não cabe). Escolhas do dono pelas recomendadas (FILA "Depende do dono" 13); a IA
  não usa (item 75); o que ficou: itens 71–80. Sem o botão nada muda (hash-igual e hash-partida IGUAIS; o painel repete a
  base). Testes: `teste-carrinho` (padrão, 2 processos, ~90 s) e os de entrada e tela. Lições: na SIMULAÇÃO "fora do lance" é
  o plano EXISTIR (no tick do aperto o relógio do quadro ainda dá false, e o domínio e a DIVIDIDA do mesmo tick passavam); a
  perna que a física confere é a do quadro e a pose a COPIA (P2: diferença 0); a força da falta e o vermelho pelos CORPOS (a
  perna desenhada passa de 11 m/s na transição); o pé deitado no prolongamento da canela degenera o esqueleto do corpo novo
  (O2 6,8%: o pé vai de través); o levantar termina na pose de PÉ PARADO (terminava na da corrida do aperto e as mãos
  saltavam 0,55 m; a régua do salto é o p99,9 da pose normal correndo); quem está deitado pula a `paredeParada` e o separar
  das cenas — a montagem da bola parada (`tirarCarrinhos`) e a cena do cartão (`desvioDaBola`) o tiram de cima da bola; nas
  cenas, a cópia FUNDA do plano sem o `congela`, o `a.noCarrinho` zerado a cada passo (o `a.fixo` nunca volta) e o assentar
  voltando os ticks absolutos de TODOS os planos das cópias (carrinho, mergulho, pulo); um desfecho por lance (o 'fora' só
  quando a janela do homem fecha); as informativas contra o real no subconjunto COMPARÁVEL e pela MESMA medida da fonte (a
  foto aos 2 s contava o passe no ar como "sem dono": 8,7% no alcançável; a próxima posse em 4 s, como a Wyscout, dá 19,2%
  contra 22,8%); o processo filho do teste com a serialização 'advanced' (o JSON troca Infinity por null).
- **A esquiva (item 80, categoria F)** (o dono aprovou a F em 13/12; PR #695; contrato "Carrinho (item 34)", parte "A esquiva",
  `PESQUISA-ETAPA4.md` §23; as escolhas no "Depende do dono" 75): quem VIU o aperto do carrinho da PESSOA (`defesa.js
  quemVeOAperto`, `c.veem`: a ≤ 103° do rumo, a ≤ 8 m) pula a perna depois da reação (0,25 → 0,19 s, a do goleiro ao chute) —
  `esquivaCarrinho` no fim do passo, pela passagem prevista da perna (o quadro) pelas pernas DESENHADAS dele (a pose levada pela
  velocidade), com o meio do voo no meio da passagem; o pulo é o `j.cab` do cabeceio sem a cabeça na bola (`cabeceio.js
  planejarEsquiva`, `esquiva: true`: a velocidade e o rumo dele, a pose até o pouso, sem amortecer, e 0,3 s sem trombar com quem
  está no chão — `sim.js esquivaSobre`); a perna que o pega no pulo o derruba. Só o carrinho da pessoa: `hash-partida` e
  `hash-igual` IGUAIS. Canhão de 48: C4 do alcançável 33,7 → 25,9%, 61 evitadas × 10 criadas, C6 igual. Teste: `teste-carrinho`
  Q (o Q6 PAREADO: cada caso também sem a esquiva). Lições:
  - prever pelo que a física confere (as pernas desenhadas), não pelo centro: o pulo saía ~10 ticks cedo;
  - a trombada dos discos não sabe de altura: quem estava no ar por cima de quem desliza era empurrado e o quadril desabava 0,5 m;
  - o plano criado no fim do passo não manda na pose do próprio tick;
  - uma taxa de 16 estados não separa a base da mudança (o C4 da base vai de 28 a 40% entre grupos de 16); o par separa (16 × 2).
- **A queda de quem sofre o carrinho e a bola morta (itens 76 e 79, categoria F)** (contrato "Carrinho (item 34)", partes "A queda" e
  "A bola morta"; `PESQUISA-ETAPA4.md` §22; PR #678; as escolhas no "Depende do dono" 58): o contato da perna do carrinho da PESSOA (o
  plano com `pessoa`, gravado só pelo `defesa.js carrinho` do botão) num jogador de linha de pé, com falta ou com a força dos corpos ≥ 1 m/s,
  o DERRUBA (`defesa.js podeCair/derrubar`). O plano da queda mora no MESMO `j.carrinho` com `queda: true` (`carrinho.js
  montarQueda/quadroQueda`, despachados pelo `quadroCarrinho`; `anim.js poseQueda`, pura como a do deslize): por ser o mesmo campo, tudo
  que o deitado já não faz vale para quem caiu; o que é só do DESLIZE pula a queda (a perna na bola, no homem e o 'fora'). A direção
  d = V0 − empurra·f·n (o embalo e o empurrão para o lado de quem desliza: Smeesters et al. 2001, o tropeço derruba para a frente); de
  bruços nos antebraços, ou de costas (sentado nos cotovelos) com d atrás do rumo; a pelve no chão em 0,6 s (de costas 0,7: Hsiao &
  Robinovitch 1998), o deslize, 0,6 s no chão e 1,0 s para levantar (de pé em 2,3–2,9 s); a bola do pé dele fica solta. Entre o apito e a
  montagem o corpo do carrinho da pessoa e o de quem ele derrubou, deitado, é SÓLIDO para a bola morta (`defesa.js corpoNaBolaMorta`), sem
  evento nenhum. O bote e o carrinho da IA e a DIVIDIDA continuam com a velocidade reduzida: `hash-partida` e `hash-igual` IGUAIS (a 2ª
  parte, que derruba pela IA, muda a IA × IA). Testes: `teste-queda` (padrão: 0, A, P, C, M, E1, G) e o E6 do `teste-carrinho`. Lições:
  - um plano novo do mesmo tipo de corpo (deitado) mora no MESMO campo, com um tipo — as cerca de 100 listas e travas do deitado valem sem
    mexer nelas;
  - o alvo de uma perna deitada pela pelve de AGORA tem uma raiz perto de zero quando ela ainda está alta (o pé saltava 0,1 m num tick): a
    conta pela pelve deitada, fixa;
  - o antebraço pela soma das direções gira o plano do cotovelo ~150° com ele quase reto (a torção do braço do corpo novo saltava 50° num
    quadro): a dobra e o plano separados, o plano gira com o cotovelo dobrado; o polo do joelho exatamente embaixo do eixo deixa o
    `joelhoFora` sem saída;
  - as mãos e a cabeça da pose normal no contato não são as da conta com o peso 0 (saltavam 0,23 / 0,33 m): o corpo de cima sai da pose
    normal guardada no plano (`sup0`) em 0,2 s;
  - a pele do corpo novo de bruços é mais grossa que as cápsulas (a pelve a 0,15 m entrava 4 cm no chão): calibrar a altura deitada pela
    pele;
  - a bola entre as duas coxas pede voltas de soltar (cada empurrão a punha na outra);
  - teste de "no fim" mede no tick do fim (no passo seguinte já anda a locomoção) e tira a queda que um teleporte interrompeu;
  - uma mudança só com o botão muda o caminho das partidas dos testes que apertam botões aleatórios (o D2 do `teste-dois-humanos`): medir
    base × PR com mais sementes antes de concluir — lá era a corrida do item 70 que muda de alvo (a meta passou a medir o COMEÇO da
    cobrança; o achado virou o item 143).
- **As fotos do TM sem crédito (item 144, PR #681; "Depende do dono" 61):** foto com linha órfã (o jogador trocou de clube e o jpg mudou
  de nome) se confere de novo — 2 de 28 eram de outras pessoas —, e o `legacy-total-match/ferramentas/testar-creditos.mjs` (no CI do TM)
  cobra foto ↔ linha de crédito. (O item 143, o tiro de meta curto da IA pelo controlado, saiu deste PR para a triagem dos testes de semente
  fixa e entrou no #684, abaixo.)
- **O tiro de meta curto da IA pelo controlado (item 143, PR #684; "Depende do dono" 64):** quando a cobrança é da IA pelo controlado
  (`iaCobra`: a demo, o bit IA do online, o Simular o resto), a montagem do tiro de meta olha a marca da IA na entrada
  (`m.iaNaEntrada`), não só o controlado — a corrida que "mudava de alvo" era o ponto de partida do longo da pessoa usado pela IA
  na saída curta (o rastreio tick a tick mostrou o rumo fixo). A partida IA × IA mudou de caminho e 6 testes de semente fixa
  reprovaram no CI; todos empataram com a main com 4× a amostra, e as réguas que dependiam do sorteio foram corrigidas: o V3 do
  `teste-volume` no nível de gols entregue (≥ 2,0), o teto do ar do `teste-replay-paradas` com o erro da folga da TV e o da régua
  da publicada, o C do `teste-livre` reprovando quando prova, o F5b do `teste-cenas-tela` pelo tronco da pose, o R2 do
  `teste-online-tela` por um MutationObserver no aviso e o V7 do `teste-replay-paradas-tela` medido de novo uma vez.
  - Lições: uma régua que DESCONTA uma estimativa da amostra (a folga) tem de levar o erro dela no z, e a régua da publicada nas
    mesmas sementes é OUTRA amostra quando a partida diverge; a meta acima do nível entregue (o V3 em 2,1 com a main em 1,97)
    reprova ~1 em 5 mudanças da IA × IA por sorteio; medida pela caixa da tela depende da pose (o par de costas): medir pelas
    juntas da pose desenhada; texto que fica < 1 s na tela se vigia por MutationObserver, não por polling.
- **As fotos de fundo do menu do TM (item 146, PR #685; "Depende do dono" 65):** os `legacy-total-match/assets/estadios/st-<número>.jpg`
  vêm do Pexels (o número é o da foto lá; licença do Pexels: uso livre, sem atribuição obrigatória, NÃO é Creative Commons): a linha
  de cada uma na seção "Estádios — fundos do menu" do `CREDITOS-imagens.md` com o autor e a página; o K8 do `testar-creditos.mjs`
  cobra. Foto nova de fundo: preferir o Commons com licença CC; do Pexels, conferir a página (as fotos saem de lá: a 9735500 deu 404).
- **O aperto da cobrança da IA pelo humano (item 145, PR #688; "Depende do dono" 68):** o `cobrar` marca `pr.iaPodeDesde` (o 1º tick em
  que a IA pode cobrar pelo controlado; fora do hash) e a `entradaCobranca` recomeça o ciclo de 1 s nele quando ele cai fora da
  janela do aperto do ciclo de pronta + atraso − antecipação (dentro dela, o de sempre: o pênalti só corre no apito, e recomeçar
  nele o deixava +0,26 s mais lento — o C5 do `teste-corrida-cobranca`). `partida.js iaPodeCobrarAgora` (para os testes); C13.
- **Tempo de jogo e dificuldade (item 33)** (dono, 17/10: "editar o TEMPO de jogo e a DIFICULDADE"; contrato "Tempo de jogo e
  dificuldade", `PESQUISA-DIFICULDADE.md` §11, PR #618): 3, 4, 5, 6, 8 ou 10 min por tempo (padrão 4; `partida.js mudarDuracao`,
  puro, mantém o minuto e o segundo do relógio; recusa online, Livre, Pênaltis e fim) e Fácil/Normal/Difícil/Lenda SÓ contra a
  pessoa (`tatica.js nivelContra`; `config.js DIFICULDADE`: vontade do bote, engajamento, encurtar, contenção, contrapressão,
  leitura do passe e vontade de chutar; no Fácil o erro do chute ×1,5; nada de atributo, física ou alcance). O Normal é
  `m.dificuldade` AUSENTE, fora do hash: o jogo de hoje bit a bit. Pausa → "Modo de jogo" (no TM "Partida e cenas") com a linha
  ‹ Duração › ‹ Dificuldade › (no fim do jogo muda a escolha da página: `main.js partidaViva`); tela antes do jogo "2 × 4 min |
  Normal"; TM v377 com a Config "Duração em 3D", as Batalhas travadas (`ajustesFixos`, cadeado) e o online só com a duração do
  anfitrião; a escolha mora na página (`js/ajustes-partida.js`, `golaco.prefs.v1`); o resultado ao TM leva a dificuldade mais
  fácil em que a pessoa JOGOU um passo (`nivelDoPasso`). Testes: `teste-dificuldade` (CI; o `--completo` é a medida do dono, fora
  do CI), `teste-partida` T, `teste-ponte-tm` P12, `teste-pausa-tela` P11, `teste-prepartida(-tela)`. Gols da IA contra os
  roteiros 0,65 / 0,89 / 1,07 / 1,20 por partida; o Difícil e o Lenda quase empatam no placar (item 116, "Depende do dono" 22).
  Lições: dificuldade se calibra pelo RESULTADO (gols, xG, saldo), não pelos substitutos — subir a vontade de chutar de longe
  dava mais chutes e menos gols; meta de ponto calibrada nas sementes do CI reprova em outras sementes: a meta só reprova quando
  a amostra PROVA (p5/p95).
- **A distância entre os níveis vizinhos (item 116) e o TM lendo o nível e a duração do 3D (item 118)** (categoria F, PR #696, TM v410;
  contrato "Tempo de jogo e dificuldade", partes "A distância entre os níveis vizinhos" e "O Total Match lê o que o 3D devolve";
  `PESQUISA-DIFICULDADE.md` §12–§13; as escolhas no "Depende do dono" 76).
  - **116, a tabela**: o Difícil e o Lenda recuperam a bola mais alto (`engaja` +10 e +16; a contrapressão [0,5,7]/[0,3,3] e
    [0,7,9]/[0,4,4]) e chutam com a vontade do Normal (o Lenda com o `chuteLonge` 0,18).
  - **116, o resultado** (128 por nível): xG da IA 0,52 / 0,86 / 0,85 / 1,10; gols 0,56 / 0,98 / 1,27 / 1,25; saldo da pessoa −0,08 /
    −0,79 / −1,00 / −1,05. O D7 do `--completo` reprova só no xG Normal < Difícil. O Normal fica bit a bit igual (hashes IGUAIS).
  - **118**: o `tm3d.js` põe `dificuldade3d` e `minutos3d` no result. No Ultimate, as moedas de Rivais e da Champions e o XP da
    temporada são multiplicados pelo fator do nível jogado em 3D (0,75 / 1 / 1,25 / 1,5); as Batalhas pagam pelo delas e o 3D só
    baixa. A duração não paga; a Arena (Total Coins) fica de fora. Sem nenhum passo jogado pela pessoa (o "Simular o resto" logo no
    começo), o resultado vai SEM a `dificuldade` (até aqui ia 'normal', e a Batalha Lendário pagava o Profissional). Testes:
    `teste-ponte-tm` P12 e P19, `testar-3d` seções 3 e 6.
  - **Lições**:
    - Recuperar a bola mais vezes não vira chance se for no meio-campo: o que vale é recuperar MAIS ALTO (medir a origem da posse:
      Opta, "high turnovers").
    - A vontade de chutar acima da do Normal estraga a bola alta: a IA chuta de onde roubou. Os efeitos só apareceram somados
      (`engaja` +16 sozinho deu 1,01; com o `chute` 3,0, 1,13–1,17).
    - A pressão Alta sobe o xG, mas abre o jogo: a pessoa marca mais em contra-ataques que o xG pelo lugar do chute não vê. Olhar
      também os pontos da pessoa, não só o saldo.
    - Na triagem, uma variante por vez com 64 partidas e o Normal reaproveitado (`--de`; o Normal não muda) custa ~5 min.
- **O ataque depois da bola recuperada (item 116, 2ª parte, PR #708; `PESQUISA-DIFICULDADE.md` §14; "Depende do dono" 86)**: só no Difícil e no
  Lenda contra a pessoa, `config.js DIFICULDADE.retomada` abre a janela `A.rapido` (`ia-ataque.js`): contra-ataque com até 8 defensores, sem
  segurar a bola, condutor mais rápido e corridas nas costas. xG 0,52 / 0,80 / 1,15 / 1,48 (256 partidas), os vizinhos provados; o Normal
  igual. Teste: `teste-dificuldade` D10. Lições: 64 partidas por variante têm ±25% de xG (sorteio) — triar com a MESMA posse continuada do
  mesmo mundo copiado em cada variante (pareado); contra os roteiros a IA tem a bola ~70% do tempo, então a decisão com a bola pesa mais que
  recuperar mais; as peças do contra-ataque só rendem juntas (+4 a +13% cada, +39% somadas).
- **Clássico pegado (item 35)** (dono, 17/10: "clássico mais PEGADO: mais faltas pela AGRESSIVIDADE dos jogadores ... não pelo
  árbitro"; contrato "Clássico pegado (item 35)", `PESQUISA-CLASSICO.md`): `m.classico` só com `criarPartida({classico: true})`
  (AUSENTE no resto, fora do hash; o pedido do TM `partida.classico` pelo `ajustes-partida.js classicoDoPedido` — no online, o do
  anfitrião —, `?classico=1|0`; nunca no Livre nem nos Pênaltis; o TM não mudou). `config.js CLASSICO` {vontade 2,2 (IA × IA),
  vontadePessoa 1,6 (o jogo com uma pessoa: a IA contra ela, com o nível por baixo, e os companheiros), descansoMin 16, boteTeto
  0,26, segura 1,5 (IA × IA), seguraPessoa 2 (só a IA contra a pessoa)} (desde o item 121, #698: vontade 1,6, vontadePessoa 1,4,
  seguraPessoa 1,7, arrancaMenos 2,5, arrancaMenosPessoa 3,5, chegaMais 0,5, reclama 1,2): a vontade do bote como TAXA por cima do nível da
  dificuldade (`sim.js cfgBote`, objetos novos na carga) e o batido que segura mais fora da própria área (`faltas.js
  faltaTatica(…, segura)` pelo `sim.js seguraClassico(m, t)`, a decisão do jogador) — os DOIS times (todo `guiadoPelaIA`; os
  companheiros da pessoa sem o segura), nunca o controlado; o árbitro IGUAL. IA × IA: botes +47%, faltas +34–38%; contra a pessoa:
  faltas da IA +23–31%, botes +12%, chutes da pessoa −12%; a chance por contato 1,00. Testes: `teste-classico` (CI: K0–K5 e KI
  estruturais, C1–C12 pareados e POR MODO que reprovam só quando provam; o K4 prova o árbitro igual em 1 440 cenas),
  `teste-ponte-tm` P13, `teste-prepartida-tela` E25, `teste-faltas-sentido --classico`, `painel-equilibrio --classico`. Lições:
  a vontade do bote SATURA (o bote mais cedo fecha a janela) e SUBSTITUI a falta do batido (sozinha, faltas +3–6%); o 1º homem
  mais perto deu MENOS botes e mais falta por contato; a demo e os roteiros respondem diferente à mesma alavanca (medir POR MODO:
  juntos, um escondia o outro) e no jogo com a pessoa olhar o lado DELA (chutes, gols, cartões) — a 1ª versão virava a
  dificuldade de cima; a demo de 32 partidas varia ±0,2 entre conjuntos de sementes (decidir com 3–4 conjuntos).
- **O bote mais forte e o cartão sem falta no clássico** (itens 121 e 120, PR #698; dono, 13/12: "vai"; contratos "Clássico pegado
  (item 35)" e "Cartão sem falta: a reclamação (item 120)", `PESQUISA-CLASSICO.md` §9 e §10; "Depende do dono" 78). (121) Só com
  `m.classico`: quem APERTA o condutor corre até mais perto do ponto do aperto (`CLASSICO.arrancaMenos` 2,5, `arrancaMenosPessoa` 3,5
  no time da IA contra a pessoa; `ia-tatica.js arrancaDoAperto`), só pela frente ou de lado (`atrasDoCondutor`), e os companheiros da
  pessoa encostam a 1,5 m/s (`chegaMais`, `defesa.js semAtropelar`; nunca o controlado); o árbitro igual (a vontade 1,6/1,4, o
  `seguraPessoa` 1,7). Chegada 1,10–1,13×, faltas +34–48%, a chance por contato PADRONIZADA 0,99–1,00. (120) Em todo jogo: na falta
  apitada (direto e pênalti), 0,5 s depois, o mais perto do time que fez a falta (nunca o controlado da pessoa) reclama com 0,034 por
  apito (× 1,2 no clássico; 24% conduta) e leva amarelo (Regra 12.3) pelo `aplicarCartao` (`faltas.js reclamacaoNaParada`,
  `config.js RECLAMACAO`); o sorteio por `hash01`, sem o `m.rng`: a partida sem reclamação fica bit a bit igual. Testes:
  `teste-classico` (C3b padronizada ±6%, C3c a chegada a 2 m, K6, C13) e `teste-reclamacao` (novo). Lições: arranque por trás do
  condutor ou na contrapressão vira carga e bote temerários (os amarelos dobravam) e nos companheiros da pessoa tira o ataque da IA;
  "chegar mais rápido" se mede na chegada a 2 m, não no tick do bote (ele sai com o defensor já freando); a régua do "árbitro igual"
  com o contato mudando é a chance PADRONIZADA pelo contato, e o teto 0,95 do p dilui um árbitro mudado (±10% deixava passar ×1,3:
  ±6%); o árbitro do `teste-faltas-sentido` perdia o choque a 6–8 m/s (a foto a 0,75 m saía em um passo); um sorteio novo que só às
  vezes acontece vai por `hash01` (sem estado) para não mexer nas outras partidas.
- **Regras da categoria B** (itens 57, 11, 74, 127, 73 e 78; PR #670; contratos "Impedimento", "Faltas", "Barreira" e
  "Carrinho (item 34)"; `PESQUISA-ETAPA4.md` §2.1 e §4.1): o **impedimento pela parte do corpo** (`impedimento.js`): a parte
  mais adiantada entre cabeça, pescoço, tronco, ombros, quadris, joelhos, tornozelos e pontas dos pés (braços e mãos não), na
  pose do jogo com o raio de cada segmento; a bola pelo centro + o raio. A pose só de quem está na faixa de −0,2 a +1,3 m do
  centro (`IMPEDIMENTO.faixa`; ±2,5 m no carrinho e no mergulho), com uma memória por chamada; o evento leva `parteAtac`/
  `parteDef` e o replay SAOT desenha a parede e o plano nelas; a IA decide o passe pela foto (a FORMA de impedimento dela
  segue pelo centro). 0,81 → 0,89 impedimento por partida, ~+2% de CPU. O **indireto perto do gol** (`bolas-paradas.js
  barreiraNaLinha`, `partida.js montarBarreiraLinha`): o goleiro e até 6 na linha entre as traves e a IA toca curto para quem
  bate de primeira; no resto o indireto ganha a barreira comum onde ela cabe. A **SPA na área tentando a bola** é pênalti sem
  cartão também no bote e na DIVIDIDA; **nenhuma falta tática dentro da própria área** (os pênaltis do painel 17 → 9 em 144:
  essa falta virava pênalti); a **DIVIDIDA errada** grava a hora `j.semBoteAte`, nada guardado; o **deitado no carrinho** fora
  das listas do goleiro (varrer, 1×1), do lateral, das cobranças, do escanteio e do toque curto do indireto. O hash da
  partida muda; o treino fica IGUAL. Lições: regra que depende da pose dos 22 em toda jogada fica cara — uma faixa pela
  distância do centro decide quem precisa da pose exata, e a prova é a foto da faixa contra o árbitro com todas as poses,
  passo a passo; a memória de pose por chamada se limpa na entrada de TODA função exportada; tirar uma falta que virava pênalti
  derruba os pênaltis: medir também o que a regra removida produzia; teste de "descanso" com janela absoluta engana (o defensor
  se afasta sozinho): comparar pareado, com e sem a ação, no mesmo estado; cobrança nova em dois toques pede a IA esperando o
  recebedor e o chute de primeira aceitando o toque curto.
- **Correções curtas e testes da categoria B** (itens 8, 9, 10, 71, 72, 108, 81, 101, 113, 115 e 128; PR #670): o mergulho e o
  pulo param no apito (`congela` no `j.mergulho`/`j.cab` pelo `fimDoTempo`, `tickMergulho`/`tickPulo`; `teste-congela-apito`);
  o nome de camisa longo do TM vira outra parte do nome com ≤ 10 letras ou o sobrenome inteiro com "…" (`tm-times.js camisaDe`);
  o homônimo de outra cidade tem forma própria (`gerar-formas.mjs`: `cidade` na pesquisa, o ajuste por `"<chave>|<cidade>"`).
  Hashes IGUAIS. Lições: teste de "o jogo anda" ou "parou" em navegador conta por quadro do rAF de cada aba, não pelo relógio;
  um aviso que dura pouco se vê por MutationObserver instalado ANTES da ação; mutação que tira uma trava pode não reprovar
  quando a trava é dupla (a tela antes do jogo segura o laço no `quadroPrepartida` e no `pausado()`): tirar as duas; um
  `pkill -f` com caminho genérico alcança as worktrees das outras frentes: matar pelo PID.
- **O 1º quadro e o que chega depois** (item 152, PR #708; contrato do mesmo nome): a folga do download inicial 120,9 → 478,7 KB (o piso do
  `teste-carga` em 400, medido na página de QUEM JOGA: webdriver falso). Sob demanda (`main.js SOB`, sempre com a reserva): `gol` (a
  comemoração; sem ela, como `?comemoracao=0`), `subst` (só a faixa), `prejogo` (na carga só com ele ligado). O `window.__golaco` inteiro
  mora no `js/api-testes.js` (teste automatizado, `?prints=1` ou `?api=1`; estado novo da página = uma linha na `pontesDaApi()` do
  `main.js`); teste que finge ser uma pessoa abre com `?api=1`. Peça nova que só aparece depois de um acontecimento não entra no 1º quadro.
  Testes: `teste-sob-demanda` (a rede presa e a que falha), `teste-carga`, `teste-prepartida-tela` E16. Lições:
  - nome que entra no lugar de um closure (a ponte `PAG`) não pode ser um que o código movido já usa (um `const P` local dava
    ReferenceError só naquele método): conferir pelo escopo, não pela sintaxe;
  - o momento ocioso não chega num aparelho sem folga (até 2 s): o que o 1º gol precisa é pedido na hora do gesto;
  - ~41% do JavaScript da carga é comentário (metade do que o gzip transfere): o próximo ganho grande é na publicação, não no código.
- **O 3D no lugar da simulação, G2** (itens 38–41, categoria G, PR #671; contratos "Ponte com o Total Match" — partes "O Rumo ao
  Estrelato no banco" e "O Palpite assistido" — e "As salas antigas do TM jogadas em 3D"; as escolhas no "Depende do dono" 46):
  o **Estrelato no banco** (`controle: {tmId, entraMin}`; `js/banco-tm.js`, puro, sob demanda; o estado em `m.bancoTM`, fora do hash):
  a trava aponta para ele desde o tick 0 (como o travado expulso), o jogo é IA × IA pela marca `ia`, no minuto do roteiro a troca
  vai para a fila pelo caminho do Editar time e ele entra na próxima parada; a pausa tem "Avançar até entrar" (o `simularResto`
  do `main.js` virou `fecharCenasParaSimular`/`passoSimulado`/`voltarDaSimulacao`). O **Palpite** (`controle: {assistir: true}`,
  `assistir3d` no `TM.matchview.play`): IA × IA pela entrada da demo, sem controles nem dificuldade, "Assistir partida" na tela
  antes do jogo. As **salas antigas e o Duelo** (`legacy-total-match/js/sala3d.js`): a sessão do Online 3D, o sinal em
  `matches/{código}/rtc`, o anfitrião grava o resultado uma vez, W.O. 3 × 0, a falha de ligação = o simulado. A **auditoria**
  (`ferramentas/auditar-jogavel.mjs`, CI do TM): toda chamada de partida num registro com o tipo; a regra do 3D pelo `ofereceEm` de
  verdade num vm; quem juntar a G1 liga `G1_LIGADA`. Lições: o scratchpad é o mesmo para todos os agentes da sessão — pastas com
  nome único (o `http.server` guarda o CAMINHO: o `rm -rf` de outra frente trocou o site servido no meio dos testes); o Firebase
  recusa o `set` inteiro com um `undefined` em qualquer lugar do objeto (o que vem do motor vai pelo JSON); substituição pelo
  caminho do editor só sai na PRÓXIMA PARADA (a entrada pelo minuto atrasa e pode não acontecer até o apito); `let` usada no topo
  de um módulo antes da declaração quebra o módulo inteiro (TDZ); teste de 3D online com a máquina cheia não chega aos 900
  passos em 6 min — rodar a main lado a lado antes de concluir; uma auditoria por registro só protege se a chamada nova sem
  registro reprovar e se a regra vier do código de verdade, não de uma cópia.
- **Prorrogação e pênaltis no jogo** (itens 36 e 37, G1, PR #672; contrato "Prorrogação e pênaltis no jogo", `PESQUISA-ETAPA4.md`
  §19; as escolhas no "Depende do dono" 45): `criarPartida({mataMata: {diferenca, prorrogacao, fora?}})` (AUSENTE = o jogo de
  hoje, hashes IGUAIS): no apito empatado, a moeda, 2 × 15 min de jogo no ritmo do relógio (os tempos 3 e 4), troca de lado,
  acréscimos e 6 substituições em 4 paradas; depois a disputa NO MESMO mundo (`disputa.js iniciarDisputaNoJogo` pelo gancho
  `ganchosDisputa`; Regra 10.3), também com duas pessoas no online. O TM manda o mata-mata pela forma do empate do modo
  (`tm3d.js formaDoEmpate`: a linha ou um placar só, sondada de 0×0 a 9×9) e pula a prorrogação e os pênaltis dele
  (`result.mata3d`). Lições: o `disputa.js` entra pelo gancho (sem ciclo de import com o `partida.js`) e a página o carrega antes do
  1º passo com o mata-mata; as cópias da conta do relógio fora do fecho (`relogio-placar.js`, `lances.js montaNoProximoPasso`)
  mudam junto (o P10 confere); o `sim.js` soma o gol da cobrança no `m.placar`, então o placar do jogo volta a cada passo
  (`D.placarJogo`); o cartão pendente só sai na bola morta; no online, comparar pelos hashes a cada 60 passos com o Node (a
  semente com os passos neutros do atraso D), não pelo tick do quadro.
- **Cortes da torcida e do treinador no gol** (item 7, categoria A; pedido do dono de 12/10: "quando sai gol, pode ter cenas de
  torcida e treinador comemorando" — até aqui só na branch `golaco/cenas-jogo`, 20d2e906; PR #674; contrato "Comemoração do gol",
  parte "Os cortes da torcida e do treinador"; `PESQUISA-ESTADIO.md` §10.2; "Depende do dono" 49): com as "Cenas" ligadas (fora do
  online, do Livre, da disputa e da cena curta) a fase 'torcida' no fim do abraço (os atores e o fim da cena IGUAIS) nos trilhos de
  torcida do pré-jogo do estádio (`js/comemoracao-cortes.js`, fora do fecho: a página manda as amostras; o `comemoracao.js` é do
  fecho e não importa o pré-jogo) e a 'treinador' (1,5 s antes da reação): a cópia do `treinadorDoTime` de frente para o campo,
  desenhada só nesse plano, sem o vivo do mesmo time (`anexarTecnicos(…, pular)`); o cartão do autor sai antes do 1º corte. Hashes
  IGUAIS. Lições: trocar o vivo pela cópia num CORTE torna a troca invisível; o estado do treinador vivo no corte (≥ 6,5 s) já passou
  da comemoração — para um plano de reação, o roteiro da cena controla a cópia; enquadramento digitado para um estádio erra nos de
  forma própria (reaproveitar os trilhos da planta); módulo do fecho recebe dados, não código de fora; toda escolha de câmera de um
  corte é feita no tick em que ele começa; a CPU da 1ª cena medida sai ~2× pelo JIT (aquecer antes de comparar).
- **Câmera e marcas da categoria F** (itens 85, 86, 88, 89, 90 e 91; PR #674; contratos "Câmera de TV (item 66)", "Modo Livre" e
  "Cobrança mirada"; `PESQUISA-ESTADIO.md` §18.1, `PESQUISA-ETAPA4.md` §12.2; "Depende do dono" 50): a TV nova vale em toda mistura,
  com as regras dos planos fechados (a área só quando cabe, senão as traves; zona morta de 3 m; o teto da aceleração pela
  distância); o Livre enquadra a bola alta pelo `pontosDoQuadro`; o `CAMERA_META_BAIXA` nas telas com toque de até 375 px; a fase
  dos botões na montagem é a do time que cobra; o traço da mira em `render/traco-tm.js`, também nas marcas do gramado. Só desenho e
  página. Lições: teto de câmera em m/s² vira °/s² com a lente perto (a aproximada ia a 480°/s²); uma restrição que não cabe se troca
  ou se tira, nunca se tira a média; malha transparente dos dois lados = 2 chamadas, menos no ShaderMaterial; com 1 px de contorno no
  dpr 1 o contraste não chega a 3:1 (2 pixels do aparelho); marca no gramado com teste de profundidade leva os vértices pelo raio até
  a câmera; o `hash-igual` sem `--ref` usa a base 980b0b0. Depois do #673 (02/12): a freada antes da caixa do campo usa a posição
  do FIM do quadro (v ≤ −A·dt/2 + √((A·dt/2)² + 2·A·(d₀ − v₀·dt/2))) e o eixo que freia vem antes do outro no teto — pela posição
  da mola e com os dois eixos somando, o foco da aproximada que corria para a linha de fundo atrás de um lançamento desviado de volta
  batia na guarda (431°/s², P2 M11; agora ≤ 190); o L2 conta a bola alta até a altura que cabe na pose (acima dela, informativo, como
  o M2). Lição: um limite de velocidade aplicado depois do teto de aceleração fura o teto; o eixo que freia pede prioridade, e a curva
  usa a posição que a integração vai dar.
- **As telas da categoria F** (itens 82, 83, 94, 96, 97, 103, 104, 105 e 110; PR #674; contrato "As telas da categoria F"; "Depende
  do dono" 51): a Ajuda virou um submenu da pausa (abas por meio, só a lista rola); com a pausa, a Ajuda ou o editor abertos o 3D só
  redesenha no `main.js redesenharPausa()` — peça nova da pausa que muda o que se vê atrás dela chama ele; o capitão é o `capitao.js
  capitaoDe`; a súmula leva o `acrescimo` opcional (na prorrogação, a conta dos 15 minutos) e o texto é o `textoMinuto` ("45+2'"; o
  `resultadoTM` igual); as etiquetas da Visão tática (`prepartida.js etiquetasVisao`), o selo da competição no PC, a foto nas cartas da
  escalação no PC (`fotoNaCarta`) e a carta do TM no Editar time (`carta-tm.js`, sob demanda); o H1g do `teste-hud-minimo` mede 19
  telas em 4 letras. Lições: o system-ui desta máquina é a Inter (no CI, a DejaVu) — medida que depende da letra nomeia a letra; o
  `document.fonts.check` diz true para uma letra do sistema que não existe (medir o texto contra duas reservas); o CSS do Google
  Fonts servido sem text/css é recusado em silêncio; o Ⓐ do controle é um `at.click()` e o `toque-botao.js` engole o click até 450 ms
  depois do último dedo; com a máquina carregada os testes de tempo reprovam também na base (comparar com a base na mesma hora).
- **O sinal, o convite e a pausa do online** (itens 42, 43 e 98, categoria H, PR #674; contrato "Online 1×1", `PESQUISA-ESTADIO.md`
  §7.7; "Depende do dono" 52): o sinal é o `#online-sinal`, 3 barras sem texto ao lado do ≡ (a caixa do ≡ justa, 18 × 12, o desenho
  igual), pela menor de duas réguas do RTT dos últimos 3 s (a mediana pelas faixas do lobby, ≤ 80/160 ms; o p95 pelo atraso D, ≤
  160/300); 2 leituras por segundo, desce na hora e sobe com 2; o instável é a falta de pacote (`conexaoDoSinal`), nunca o "parado"
  do `online.js`. O convite: `net.sendInvite(…, {tipo: 'online3d'})`; o `net.js` de quem recebe apaga o convite de quem não é amigo.
  A pausa: o m:ss da pausa combinada na pausa aberta, o "Continuar a partida" e o Sair armado por `meioDoSair`/`TEXTO_SAIR`. Só
  página e leitura (fecho 0, hashes IGUAIS). Lições: no Chromium daqui, com duas abas, o RTT do BroadcastChannel fica em ~300–700
  ms (o desenho por software segura as mensagens) — a régua do sinal se prova em Node com a `rede-memoria` e a página com a rede de
  mentira (`?atrasoRede`, `redeTeste`); degrau de latência de teste mora no relógio da rede; o `#menu[data-entrada]` só muda no fim
  do quadro (o texto que depende do meio lê o `entrada.ultimoMeio` de agora); o 'aguardando' do `online.js` inclui o jogo PARADO
  esperando a cena do outro; peça nova de HUD se mede com a letra do CI (a DejaVu do H1g), não só com a desta máquina.
- **A volta depois de recarregar** (item 44, categoria H, PR #674; contrato "Online 1×1", parte "A volta depois de recarregar"; as
  escolhas no "Depende do dono" 54): só na sala do Online 3D (o pedido com `online.volta`). Quem ficou manda o log das entradas pelo
  canal confiável (`online.js logDaSessao`: as minhas, as do outro só até o `remSeq` e as ações); quem volta (`main.js RETOMAR_ON` +
  `js/online-volta.js`, sob demanda só nele) refaz os passos sem desenhar, em fatias de 40 ms por MessageChannel, com o hash
  conferido a cada 60 — nunca um retrato do mundo (um campo esquecido separa os dois em silêncio). Quem ficou espera 90 s sem W.O. e
  vê o andamento ("Esperando {nome} voltar · 1:28", "Refazendo a partida · 37%"); com o outro voltando, o instável do sinal só depois
  dos 5 s, e a pausa combinada de quem caiu sai com a ligação fechada. No TM: a chave de 128 bits de cada aparelho só pela ligação
  direta, o `onDisconnect` da partida grava `caiuA`/`caiuC` em vez de apagar, a ligação nova travada até as duas chaves conferirem e
  a aba lembrando a partida no sessionStorage por 30 min. O fecho acusa só o `online.js` (acréscimos; hashes IGUAIS). Testes:
  `teste-online` R1–R5, `teste-online-tela --so volta`, `testar-online3d --caso volta` (e `--golaco`). Lições:
  - um pacote VELHO do aparelho que caiu chega depois do log e grava entradas que o novo produz diferente: quem ficou descarta tudo
    do jogo até o 'retomado' (`esperaVolta`);
  - com a aba escondida o rAF para: trabalho em fatias vai por MessageChannel;
  - depois do apito o lockstep segue andando o tick do 'fim': comparar as abas pelos hashes dos marcos e pela súmula SEM o `passos`;
  - o `onDisconnect` que apaga a sala transforma qualquer recarga em fim de jogo: marcar a queda com a hora do servidor e decidir
    pelo prazo; um aviso no banco nunca derruba uma ligação já conferida pelas chaves;
  - um aviso informativo (a pausa do outro) não pode ficar na frente do aviso da queda;
  - com a máquina carregada, seções antigas do online reprovam por relógio igual na base: comparar com a base na mesma carga antes
    de concluir.
- **Miúdos de teste e de tela** (itens 119, 123, 137, 138, 139 e 140; PR #674): o `teste-pressao --classico` (pareado, informativo;
  o PPDA daqui não conta a falta, a Wyscout conta — ler o PPDA junto com as faltas e as ações por minuto); os tempos do CI pelo runner
  NORMAL (o mesmo teste leva ~315 ou ~565 s conforme o runner; o job inteiro anda junto); a espera do impostor da torcida no
  `teste-estadio` (espera por trabalho do tempo ocioso não desenha a cada volta: no SwiftShader carregado o quadro come o ocioso);
  as cartas do Editar time em 568×320 (encolher por JS um elemento com `min-height` no CSS: o mínimo do CSS segura — conferir na
  tela); o `teste-prejogo` sai da tela cheia antes de girar (o toque de teste põe o Chromium headless em tela cheia de verdade); o
  `toque-botao.js clicarPeloControle` (o `element.click()` e o click sintético do toque são iguais no ouvinte: quem engole clicks
  precisa de uma marca de origem para os programáticos). Na pausa, os testes P16 (o 3D parado), P17 (a Ajuda), P18 (a pausa combinada
  do online, num laço próprio com a API de teste `__golaco.online.pausasDeTeste`) e P19 (o Ⓐ depois do toque).
- **Volume de ataque e o chute da partida** (itens 26 e 27, categoria E, PR #673; contrato "Volume de ataque e o chute da partida",
  `PESQUISA-ETAPA4.md` §20; as escolhas no "Depende do dono" 47). Só na partida (`m.times`): o treino bit a bit igual (`hash-igual`
  IGUAL), a partida muda. Entraram: o passador da IA confere a linha no TOQUE no último terço (`acoes.js linhaFechadaNoToque`,
  `IA_ATAQUE.confereLinha`); o passe de lá × 0,8 (`utilidade.passeTerco`); o CORRER com 6 m livres e a Média a 72 m (só IA × IA);
  `posseMeuCampo` 0,015; o erro do chute da bola rolando × 1,6 com pressão, corpo de lado e corrida (`erroChutePartida`,
  `ACOES.chute.partida`; a IA, a pessoa e a demo; nunca pênalti, barreira, cobrança mirada, cavadinha nem treino); o goleiro (`c0`
  −1,15, `erroLonge` 0,065); e a bola solta ao alcance da mão do goleiro (`sim.js bolaLivre`). Painel de 144 contra o #670: chutes
  8,6 → 12,2, no alvo 55 → 41–44%, gols 1,70 → 2,05, goleiro 6–16,5 m 60 → 59–60%, impedimentos 0,89 → 1,07. `teste-volume` no CI;
  `tools/volume-ataque.mjs` e `tools/pesquisa/chutes_sb.py` (StatsBomb). Lições: em 2 × 4 min o volume é limitado pelo TEMPO, não
  pela decisão (o que chega à zona já chuta 88%, real 36%: mais peso no chute troca o de perto pelo de longe; o volume vem de mais
  chegadas por minuto); medir a decisão contra o desfecho numa cópia instrumentada (a conta dava ~100% aos passes do último terço
  que chegavam 69%); precisão, gols e goleiro andam juntos (com ~12 chutes, cada 5 pontos a menos no alvo custam ~0,25 gol; o `c0` é
  alavanca fraca); uma meta de fração total muda com a MISTURA (comparar por faixa, ou com a mistura da base, antes de chamar de
  recuo); um teste que reprova com estados novos pode achar um defeito antigo (o B4 achou a bola solta que o domínio marcado de
  longe segurava); nunca editar `golaco/js` com um painel rodando (os filhos importam os arquivos a cada partida); a triagem de 24
  partidas tem ±0,3 gol: decidir no painel de 144 com duas levas de sementes.
- **O carrinho da IA e as faltas no alto e no escanteio** (itens 75 e 28, categoria E, PR #675; contratos "Carrinho (item 34)",
  parte "O carrinho da IA", e "Faltas com sentido", parte "No alto e no escanteio"; `PESQUISA-ETAPA4.md` §21; as escolhas no
  "Depende do dono" 48). Só na partida: o treino bit a bit igual (`hash-igual` IGUAL). A IA desliza pelo MESMO carrinho da pessoa
  (`defesa.js carrinhoIA`: o plano, a perna desenhada e a Regra 12 de sempre; só a decisão é nova) nos três lances da pesquisa — o
  último homem ao lado do condutor que escapa para o gol, a bola rolando entre dois, o bloqueio do chute de perto —, só quando a
  ponta da perna do PLANO DE TESTE chega à bola prevista (≤ 0,45 m, ≤ 0,75 s); nunca no time da pessoa (`tatica.js timeDaPessoa`),
  no Livre nem no goleiro; `config.js IA_DEFESA.carrinhoIA`. As faltas novas (`faltas.js faltaNoAlto`/`faltaNoEscanteio`): no
  duelo pelo alto, quem entra no outro (`forcaContato`), e no escanteio o atacante que empurra e o marcador que segura, só com os
  corpos de cima DESENHADOS a ≤ 4 cm (`sim.js folgaCorpos`) e nada a passo; `config.js FALTAS.alto`/`FALTAS.escanteio`. Painéis
  de 144 sobre a main do #673 (1001 / 3001): carrinhos 3,25 e 4,28 por time em 57 min de bola rolando (falta em 22,7% e 17,8%;
  ganhou a bola em 54%), faltas 0,308 → 0,362 e 0,273 → 0,344 por minuto de bola rolando, amarelos por falta 28,2 → 25,9% e 29,5
  → 26,0%, falta no alto 2,8% e 2,5% dos duelos, o empurrão em 1,3–1,5% dos escanteios. Juntas as duas levas: gols 2,05 → 2,02
  (z −0,2), vermelhos 0,056 → 0,083 e pênaltis 0,06 → 0,09 por partida, impedimentos 1,17 → 1,00 (z −2,0), gols de fora 12,2 →
  10,3% (z −1,0). Testes: `teste-carrinho-ia` (padrão), `teste-faltas-sentido` C e D; o teto do ar do `teste-replay-paradas`
  desconta a FOLGA DA TV (`TV_MAIN`). Lições:
  - **"Na fração de uma partida" pede a régua escrita**: por minuto de bola rolando, a mesma das faltas (o jogo tem ~7,8 min de
    bola rolando; o real ~57). 2–5,5 carrinhos por partida de 2 × 4 min seria ~7× a densidade real e estouraria faltas e cartões.
  - **Contato que dura se calibra pelo RISCO ACUMULADO**: o marcador colado no escanteio encosta ~220 pares-tick por escanteio; a
    chance por passo sai da soma do `fatorForca` por escanteio, não de "um contato = uma chance". E a mesma chance por passo dá mais
    carrinho no lance que dura mais ticks (a bola livre era 70% da 1ª versão).
  - **Calibrar pela falta que cada lance DÁ**: a sonda separou a falta por lance (bola livre 9,5%, arrancada 38%, bloqueio 50%) —
    a mistura certa saiu da chance por lance, não de um fator geral. O bloqueio daqui vai à BOLA e pega o pé de quem chuta; o de
    verdade vai à LINHA do chute: na área, quase nunca (× 0,1).
  - **O dado real que separa quem leva a falta**: na StatsBomb, das faltas no alto na área, 4 são de quem defende e 71 de quem
    ataca — o pênalti no alto quase não existe; a regra simétrica "quem entra com mais força" dava 3 de 16 pênaltis.
  - **Decisão de IA sobre um plano físico se decide pelo que o plano de teste alcança**: o mapa do plano mostrou que, de trás, o
    carrinho nunca chega à bola, só ao homem (por isso "ao lado": até 1,6 m à frente e fora do caminho).
  - **Uma meta de EFEITO absoluta reprova a partida mais realista**: com mais faltas de verdade a TV repetiria mais bolas mortas e o
    ar em replay sobe com a fidelidade igual; a régua é a fidelidade, e o teto do ar desconta o que a TV faria a mais (a folga da TV).
  - **Junção com a main que mudou a partida**: provar primeiro que a partida IA × IA da main é a mesma da base medida antes
    (`hash-partida --base` com as duas cópias) — aí as partidas do PR saem iguais byte a byte às de antes e o painel antigo vale;
    conferir pelo cache do painel (`--cache`), partida a partida.
  - **Dois lados que corrigiram o mesmo teste pela IA × IA embaralhada**: juntar as CONDIÇÕES dos dois (o O8: o levantar do apoio
    que começou no chão, da main, e o carrinho da IA à parte; o G9: a 1ª defesa ainda em andamento depois do assentar, da main, e a
    montagem que para os outros e a volta do relógio), nunca escolher um lado.
  - **Premissa de semente vira condição** (a IA × IA embaralhada): o O8 do `teste-ossos` (o carrinho da IA à parte, informativo), o
    D8/G8/G9 do `teste-carrinho` (procuram até a condição do caso) e o P5 do `teste-fisico` (o canhão de carrinhos tira os estados da
    partida IA × IA: 8 dos 24 chegavam à bola na main e 3 no PR; segue até 8 chegarem). O D7 do `teste-replay` ("Replay" na pausa sem
    nada gravado) reprova igual na main com a máquina carregada: a página já gravou 40–44 quadros antes do clique.
  - **Meta "0" de evento raro**: o "passou da bola e o adversário ficou com ela" do `teste-nao-passa` dava 0 na main e 1 no PR nas 42;
    com 4× a amostra, 2 × 4 em 168 (não prova) e os casos eram da condução da pessoa roteirizada — a meta passou a reprovar quando a
    contagem prova (Poisson contra a taxa da main). E um caso era a bola batendo no corpo de outro no MESMO passo do toque (o toque é
    do passo 3 do `sim.js`, a batida do 5): a exclusão do desvio passou a valer no mesmo passo.
  - **Cena montada com o `criarPartida`**: o batedor da saída fica com o papel 'parado' (o tick 0); pôr 'ia' em todos.
  - **Em JS `null <= 0.04` é true**: a guarda de número vem antes da comparação de uma folga que pode faltar.
  - **O `teste-custo` é uma RAZÃO (partida ÷ treino)**: otimizar código que o treino também usa (a previsão da bola, a leitura do
    chute) deixava o treino 26% mais rápido e a partida 15%, e a razão SUBIA (2,2 → 2,6). As memórias que deslizam pela trajetória já
    prevista (`conducao.js preverBolaCorte`/`preverBolaGoleiro`) ficaram só nos caminhos da partida (o corte do passe, a leitura do
    chute com `m.partida`); a do carrinho da IA (`carrinho.js pontaCarrinho`) e a ordem das guardas puras (`pertoDoCarrinhoIA`) são
    da partida por natureza. Medir a razão no MESMO processo em blocos intercalados, com a ordem girando: o `teste-custo` varia
    ±0,15 entre rodadas com a máquina dividida. Toda memória nova se confere chamada a chamada contra a conta inteira antes do hash.
- **Etapa 5 — corpo humano realista** (dono, 22/10: "vamos trabalhar intensivamente no corpo e face dos jogadores"; plano e
  pesquisa em `golaco/PESQUISA-ETAPA5.md`, contrato "Corpo humano realista — Etapa 5.1" no `CONTRATOS.md`): o Rocketbox
  `Sports_Male_02` (MIT) encaixado nas medidas do jogo (`tools/humano/`, README), 25 ossos do desenho pelas juntas
  (`render/esqueleto.js`, puro), 4 LODs (`render/lod-humano.js`), a pele na GPU e o uniforme pintado por região
  (`render/humano3d.js`, sob demanda) — atrás de `?corpo=humano` até o rosto chegar. SÓ DESENHO: `tools/fecho-hash.mjs
  --diff origin/main` tem de dar 0 em todo PR da Etapa 5 (a `config.js` e a `comemoracao.js` são do fecho: constante do
  corpo vai no `repouso` do `corpo.json` ou no render). Testes: `teste-ossos`, `teste-lod-humano` (Node), `teste-corpo-tela`
  (navegador). Lições: o tornozelo APOIADO do jogo fica a 8 cm (a pose do treino parado dá 10,2: medir na partida); a torção
  do membro pelas juntas DESENHADAS virava (usar as do jogo na perna); o ombro do desenho tem de subir com o braço (com a
  queda fixa, o braço erguido esticava e a torção pulava 123°); a POSTURA "curvada" (joelho 42° parado) se corrige no
  desenho (`esqueleto.js postura`: sobe o quadril com os pés no lugar, endireita tronco e cabeça; as mãos juntas na bola
  ficam) — mão presa no lugar com o ombro subindo fazia o braço pular (O2 66 → 166): o braço vai junto, rígido. Rostos reais (versão de teste com senha, edição pro): fotos
  mais recentes do Commons pelas PÁGINAS (a API dá 429 para o IP desta máquina; miniaturas por thumb.wikimedia.org) e
  as camisas 2026 dos 20 clubes do Brasileirão pesquisadas (cores estimadas por foto; goleiros são o mais incerto).
  **Rostos reais 5.2** (`tools/rostos-reais/README.md`, contrato "Rostos reais — Etapa 5.2"): 127 do Brasileirão desde o
  F1 (#656; eram 112; de 273; 5 com a foto trocada pela medida no item 135, #669;
  quem não tem foto livre, neutra e conferida fica com a cabeça genérica). Lições:
  - **A foto manda mais que o processo:** sorriso, boné, língua e cabeça inclinada ficam gravados na pele. Por isso o
    filtro de expressão pelos blendshapes e mais candidatas pela busca de imagens do Commons (a página
    Special:MediaSearch).
  - **A busca traz outras pessoas** (até uma atriz, um "Nicanor" de 1990, a foto com dois jogadores): identidade pelo
    SFace contra a foto do TM (≥ 0,40), foto com outro jogador citado só com ≥ 0,6.
  - **A esclera clareia o rosto até o branco** quando o olho é escuro: conferir a exposição pela pele (L* 24–72) e o
    tom pela faixa de pele.
  - **A luz da foto** sai pela média local da pele.
  - **A linha no alto da cabeça** era a costura da UV (os dois lados com tons diferentes) + a borda escura das ilhas
    da textura base + normais não soldadas na malha: as três corrigidas.
  **Patrocínios na versão de teste** (22/10; contrato "Patrocínios nas camisas reais" no `CONTRATOS.md`): só na edição
  pro, com as camisas reais — 20 clubes, 161 logos (máscaras 512 × 256 em `assets/tm/patrocinios/`, índice
  `assets/tm/patrocinios.json`, gerados por `tools/patrocinios/gerar.mjs` a partir da pesquisa com as fontes), decalques
  planos no espaço de repouso no shader (`render/humano3d.js`; peito, ombro, manga, barra, número, calção, fornecedor).
  Para TIRAR: apagar o índice e a pasta. Testes: `teste-patrocinios` (Node) e `teste-corpo-tela` C6/C7.
  **Acabamento do corpo** (itens 62, 63 e 77, categoria I, 06/11, PR #631; contratos "Corpo humano realista", "Rostos
  reais — Etapa 5.2", "Patrocínios nas camisas reais" e "Carrinho (item 34)"; só desenho, hash igual):
  - **A linha escura na nuca NÃO era a costura da textura.** Era o mapa de normais do PANO do corpo lido pela UV da
    cabeça. A troca do `normalScale` no `onBeforeCompile` não achava o trecho, porque ali os `#include` ainda estão
    fechados. A cabeça usa a normal da malha, e toda troca no texto do shader passa por `trocar()`, que avisa no console.
  - **Os retângulos tracejados em volta dos números e logos** vinham da derivada implícita dentro de desvio (GLSL ES 3.00
    §8.9: indefinida; a GPU de verdade pega um mip qualquer na borda da caixa). As derivadas saem no topo do `COR_F`;
    logos e dígitos leem por `textureGrad` e a cabeça por `textureLod` (o `textureGrad` pesa no celular).
  - **As máscaras dos patrocínios** ficam sem névoa e com margem de 8 px (`tools/patrocinios/borda.mjs`): o logo encolhe
    dentro da máscara pela `escala` e a caixa cresce, então fica do mesmo tamanho na camisa. A rampa da névoa NÃO é
    idempotente: o registro `bordas` do índice diz quem já passou.
  - **O logo por cima do acabamento** (02/12, #673): o recorte lateral da camisa (a região 10 do `regioes.png`, z ≈ ±0,09 m)
    entrava em degraus de texel no desenho dos logos largos do peito e cortava a ponta (o "a" do agibank, no C11b); os patrocínios
    passam a ser pintados por cima dele (`humano3d.js`: `decais(cor, 1)` também na região 10). A regra da frente (`nR.x < 0,25`)
    não corta nenhum logo (no maior de cada posição a normal fica em 0,63 ou mais). A faixa do C11b conta só dentro do corpo de um
    jogador.
  - **A mão de apoio do carrinho no chão**, só no desenho (`render/apoio-mao.js`, peso pela pose): a mão desce no máximo
    0,1 m além da do jogo (levar "até o chão pelo peso" dava estalo na queda). Manequim 0,073 → 0,003 m; corpo novo
    0,063 → 0,001 m, com a palma no chão. A manga comprida do goleiro cobre o braço inteiro.
  - Testes: `teste-corpo-tela` C9/C9b/C10/C11, `teste-patrocinios` P6/P7, `teste-carrinho` P6 e `teste-ossos` O8/O9.
  Lições:
  - **Troca de texto em shader que não acha o trecho passa calada**: sempre por uma função que avisa.
  - **O SwiftShader do CI mostra só parte de um defeito de derivada**: a prova de shader pede a regra estática, uma
    variante do shader no mesmo quadro e um print num aparelho de verdade.
  - **Teste que passa com a guarda desligada não protege nada**: provar por mutação (o O8 passava sem exposição).
  Pendente ("Depende do dono" 27): a costura do meio da cabeça (~2–3 L* no close, já existia; junto com o F1), o print
  do túnel no aparelho do dono e o custo do `textureGrad` numa GPU de celular.
- **A forma da cabeça de cada jogador** (F1, PR #656; dono: "faz os rostos certos de cada jogador, mas faz ficar boa, o formato da
  cabeça, cabelo etc."; contrato "A forma da cabeça de cada jogador — Etapa 5.2c", `PESQUISA-ETAPA5.md` "Etapa 5.2c"): só
  desenho, só no corpo novo da edição pro. `tools/rostos-reais/molde.py` (uma vez: a cabeça do jogo lida do `corpo.bin`, os
  478 marcos simétricos com o ponto 3D e a UV, o crânio-base) e `forma.py` (por jogador: Procrustes + RBF φ(r) = r, os olhos
  e a boca em bloco) → `assets/rostos-reais/forma-molde.json` + `<liga>/<chave>.forma.bin` (~10 KB, int8);
  `render/humano3d.js` lê no vertex shader (`aForma` + `tFormas` RGBA8 na camada do rosto, antes da pele: cenas, replay e
  sombra iguais). **O crânio-base é o contrato com o cabelo 3D**: a forma é ZERO no cabelo pintado + 1 cm, das orelhas para
  trás (x < 0,035 m) e na costura do pescoço (a lista `cranio` do json); rampa de 4 a 30 mm. O processo v3 das texturas (o
  `b3d07083` se perdeu e foi refeito): a UV dos marcos do mesmo molde, a luz dura de lado pelo lado espelhado, o tom pela
  média com a foto do TM, a íris no tom da foto, a foto do TM quando não há a do Commons, documento nunca; sem o Blender.
  112 → 127 rostos; SFace (render × foto do TM) mediana 0,386 → 0,411, confusão 33% → 22%. Testes `teste-rostos-reais`
  F1–F7 e `teste-corpo-tela` C4/C17–C19; a medida: `tools/rostos-reais/avaliar_sface.py`. Lições:
  - ponto repetido no sistema da RBF (a costura da UV duplica o vértice) deixa a matriz singular: tirar os pontos a < 1 mm;
  - restrição dura perto de marco macio estica a faixa entre os dois: tirar do campo os marcos a < 6 mm dos blocos;
  - a normal da malha deformada se solda como a da exportação (posição E ângulo < 60°): só pela posição, a fenda da boca
    juntava os dois lábios;
  - "não rasga" se mede pela relação (a pálpebra contra a semelhança do globo), não pela distância.
- **O rosto "copia e cola"** (F1, Etapa 5.2d, PR #658; dono, 29/11: "pega uma foto do jogador, tenta fazer um copia e cola, se não
  conseguir, faz o mais próximo POSSÍVEL"; contrato "Rostos reais — Etapa 5.2", parte "O copia e cola"; `PESQUISA-ETAPA5.md`
  "Etapa 5.2d"; as escolhas no "Depende do dono" 35): só desenho (fecho 0, hashes IGUAIS), só na edição pro com o corpo humano.
  - **O piso de luz da cabeça** (`render/humano3d.js` `PISO_F`): de dia, o rosto na sombra (o time de costas para o sol) só
    recebia o céu e saía escuro e sujo (L* 23 contra 56 da foto); a luz difusa da cabeça não fica abaixo de 0,75 × o brilho do
    céu (o ACES do three devolve a cor da textura com ~0,83). Um mínimo, não uma luz a mais; some no pescoço e no cabelo do
    couro; `uPisoRosto` 0 fora da edição pro.
  - **O rosto em resolução maior**: a textura de trabalho em 2048² e o RETÂNGULO DO ROSTO (`forma-molde.json` `rosto.ret`) à parte
    (`<chave>.rosto.webp`, 512²); no jogo a cabeça em 384²/128² e o rosto em 512²/256² (Alta / Média e Baixa): ~2,4× os pixels do
    rosto; VRAM Alta 55,9 → 87,4 MB, Média 14,0 → 17,5 MB.
  - **O processo v4 das texturas** (`rosto_na_cabeca.py`): o ruído da foto sai (NL-means); a luz da foto sai pela SIMETRIA (a de
    lado 85%, a simétrica — o sombreado do nariz e das maçãs — só 30%, e perto do contorno como a de lado); o reflexo branco vai
    à cor da pele; o tom é o da própria foto; o cabelo na testa (o "V" do cacho do Gustavo Gómez) e o que cai pelos lados do
    rosto saem; o lado bom da luz é o mais perto de uma exposição normal (o lado estourado pelo sol não é "o de luz"); as fendas
    finas da boca e das pálpebras não são borda de ilha.
  - **A foto pela nitidez**: a do Emiliano Martínez (a coletiva tremida, com a mão no queixo) trocada pela do treino de ago/2025 da
    mesma categoria do Commons; a nitidez de cada foto no índice (`foto.qualidade`).
  - **A medida no jogo**: `tools/rostos-reais/closes-jogo.mjs` (os closes de verdade, o sol de frente e de costas) +
    `medir_jogo.py` (o SFace × a galeria do TM, circular e não-circular; o SSIM e o ΔE2000 da pele contra a foto de origem na
    pose dela). Antes → depois, os 127: SFace mediana 0,359 → 0,462 (não-circular 0,354 → 0,454), ≥ 0,40 38% → 69%, confusão
    39% → 20%, SSIM 0,44 → 0,65, ΔE da pele 21,6 → 4,1; manchas 4 → 0 (`tools/lib/manchas-rosto.mjs`).
  - Testes: `teste-rostos-reais` R8–R9, `teste-corpo-tela` C20–C22 (e o C5 com o piso 0 na pública).
  - Lições:
    - **O "escuro e sujo" era a luz do jogo, não a textura**: medir no jogo, com o sol de frente e de costas, antes de mexer.
    - **A foto manda mais que o processo** (de novo): a mais recente nem sempre é a melhor — a nitidez com os olhos a 64 px
      separa a coletiva tremida do treino nítido.
    - **Fendas finas mudam de natureza com a resolução** (a da boca virou borda de ilha em 2048²).
    - **Um detector de manchas tem de ser LOCAL** (a sombra larga da maçã e a linha da barba são da pessoa).
    - **O segmentador chama a barba e as sobrancelhas de pele do rosto**: o cabelo sai do rosto sem levar a barba.
- **O rosto vivo** (Etapa 5.3, fase 1, PR #659; dono, 29/11: "aumente em 100% a taxa de realismo dos jogadores, também,
  colocando física nos elementos do rosto, de uma forma equilibrada e realista"; contrato "O rosto vivo — Etapa 5.3",
  `PESQUISA-ETAPA5.md` "Etapa 5.3 — o rosto vivo"; as escolhas no "Depende do dono" 36): só desenho (fecho 0, hashes IGUAIS,
  nada no `config.js`), só no corpo humano (`?corpo=humano` e a edição pro); `?vivo=0` desliga.
  - `js/render/rosto-vivo.js` (PURO, sob demanda; o gêmeo em JS de cada conta dos shaders):
    - **o tecido mole** (bochechas, papada, queixo e lábios): molas guiadas pela trajetória DESENHADA do rosto, por um
      passa-baixa de 6 Hz, com ganho e teto; subpassos ≤ 1/240 s, a âncora interpolada dentro do quadro por uma parábola;
      assenta no corte e no teletransporte;
    - **o piscar** pelos dados reais (a taxa de cada um pelo id, a fadiga, a bola perto inibe, a piscada da sacada grande);
    - **o olhar** como direção NO MUNDO (o vestíbulo-ocular de graça), perseguição, sacadas pela sequência principal, os
      limites do globo e a pálpebra que segue o olhar vertical;
    - **a boca**: fechada parado e andando, ofegante com o esforço, o `grito` da comemoração; a mandíbula gira num eixo mais
      baixo que o côndilo e avança;
    - **a mola do cabelo** por classe de penteado (longo e dreads ~1,4 Hz, Keller 2010).
  - Shaders: `humano3d.js` `rostoVivo` (no repouso, depois da forma e antes da pele: as cenas, o replay e a sombra iguais;
    os atributos `aVivo` e `aOlho`, o kit em 36 texels); `cabelos3d.js` `molaCabelo` (o plano da pele de cada vértice,
    `aPele`, o elipsoide do crânio, o cilindro do pescoço, a base do pescoço).
  - Antes → depois: o tecido correndo 0 → 1,7 mm (p99 4,3); piscadas 0 → 14,6 por minuto (descida 88 ms, total 337 ms; o real
    92 e 334); o olhar na bola p90 3,7°; o grito 30 mm; o cabelo longo correndo 0 → 19 mm; nada atravessa; CPU ≤ 0,2 ms por
    quadro; +0 chamadas; +189 KB de memória de vídeo; o download inicial +1,2 KB (a cola).
  - Testes: `teste-rosto-vivo` (Node, padrão), `teste-cabelos` A6–A7 e `teste-corpo-tela` C23–C27 (`--so-vivo`); folhas
    `tools/prints-rosto-vivo.mjs`.
  - Lições:
    - **A pose do jogo não é uma trajetória física**: a cabeça desenhada anda em retas com quinas (degraus de 100–230 m/s² a cada
      passada); a física secundária pede um passa-baixa antes de derivar e o ganho pela ordem de grandeza real (~1 g).
    - **Restrição isotrópica é conservadora demais para o que desliza**: o teto do peso pela folga parava as pontas deitadas na
      nuca; o plano da pele no ponto mais perto (4 bytes por vértice) deixa a mecha correr de lado e só segura para dentro.
    - **A mandíbula não gira no côndilo**: o centro de rotação fica no ramo (Grant 1973); girando na ATM, o ângulo da mandíbula
      ia 3 cm para trás no grito e virava a pele.
    - **Filtro e corte**: depois do corte o filtro começa no regime da rampa e só guia depois de 2 quadros (sem o tranco).
- **A pele dos closes** (Etapa 5.4, fase 2, PR #661; dono, 29/11: "aumente em 100% a taxa de realismo dos jogadores ... de uma forma
  equilibrada e realista"; contrato "A pele dos closes — Etapa 5.4", `PESQUISA-ETAPA5.md` "Etapa 5.4 — a pele dos closes"; as
  escolhas no "Depende do dono" 37): só desenho (fecho 0, hashes IGUAIS, nada no `config.js`), só no corpo humano (`?corpo=humano` e
  a edição pro; também a cabeça do Rocketbox da pública); `?pele=0` desliga a luz e o relevo.
  - `js/render/pele.js` (PURO, sob demanda; as texturas montadas na página em fatias pequenas do tempo ocioso e as contas do shader
    em JS para os testes):
    - **a luz difusa pré-integrada** (Penner e Borshukov, GPU Pro 2, 2011): uma LUT 64 × 32 (N·L × curvatura) integrada com o perfil
      de difusão da pele em 6 gaussianas (d'Eon e Luebke, GPU Gems 3, 2007); a curvatura pelas derivadas no topo do shader; a normal
      de cada canal entre a de detalhe e a borrada (o vermelho 77%, o verde 55%, o azul 35%: a energia do perfil mais larga que o
      poro): o poro e a linha fina mais macios no vermelho;
    - **o especular em dois lóbulos** (o "dual specular" do Unreal): o LARGO é a pele seca, o especular de sempre (a luz com que
      os rostos do #658 foram calibrados); o FINO é a oleosidade e o suor (√m × 0,75 pela região de Weyrich et al. 2006 — a testa e
      o nariz mais oleosos —, F0 0,028) e só entra com o suor: peso 1,5 × s, s = 0,66 × suave(0 → 75') + 0,34 × o esforço lento
      do rosto vivo (Seo et al. 2012: +34% depois de 5 min de corrida; aqui +32% na metade do 1º tempo). O olho molhado (um lóbulo
      fino, F0 0,025). O anti-serrilhado do especular pela tela (Tokuyoshi e Kaplanyan 2019) e o Toksvig dos poros;
    - **o relevo da cabeça**: os poros (um pedaço de 16 mm de pele feito aqui, CC0, repetido pela UV; ~75 por cm²) e as linhas finas
      (a testa, a glabela, os pés de galinha, a pálpebra de baixo, o sulco nasolabial e o mentolabial) pelos marcos do molde;
    - **o piso de luz em toda a pele** (a cabeça inteira fora do cabelo do couro e a pele do corpo): a costura de tom do pescoço some.
  - `js/render/contato-cabeca.js` (PURO; item 49): no toque do cabeceio a cabeça desenhada anda até a pele encostar na bola (≤ 6 cm;
    a forma da cabeça pela tabela do raio da LOD0); nunca o `RAIO_CABECA`. `esqueleto.js VOLUME_DOBRA`: o ajudante de meio giro do
    joelho e do cotovelo cresce em volta da junta na dobra forte.
  - Antes → depois (os 127 do Brasileirão no jogo, Alta, dia, a medida determinística): no apito (a pele seca) SFace pareado −0,0004
    (62 de 127 sobem; ≥ 0,40 72,4% = 72,4%), SSIM −0,003, ΔE da pele igual; no meio do jogo (o suor 0,6) o realce ao sol 13,7 →
    17,9 e o brilho 0,0% → 1,7% (as fotos de jogadores em jogo: 22,0 e 1,8%), SFace −0,006 (ao sol −0,013); a costura do pescoço na
    sombra (a luz) 37,6 → 0 L* (o rosto e o pescoço com a mesma luz); a folga da cabeça no cabeceio p95 5,8 → 0,4 cm; o joelho a 120° 77% → 85%; a cintilação de longe
    igual (5 m 1,46 → 1,47; 12 m 2,37 → 2,37); +0 chamadas; +0,67 MB de memória de vídeo na Média e na Baixa e +1,67 MB na Alta; o download inicial +0,1 KB (a linha
    do minuto no `main.js`); o custo no SwiftShader (Média, a mediana de 3 rodadas) a TV +3% e o close +7% por quadro, a pele ligada × desligada na mesma página +0,4% e +2,5%; a CPU uma vez ~130 ms em fatias de ≤ 10 ms no tempo ocioso.
  - Testes: `teste-pele` (Node, padrão), `teste-ossos` O10–O12, `teste-corpo-tela` C28–C33 (`--so-pele`) e o C22 pela roupa; folhas
    `tools/prints-pele.mjs`; a medida `tools/rostos-reais/closes-jogo.mjs` (desde esta etapa com `?prints=1`).
  - Lições:
    - **Medida de imagem com a página de verdade começa com o relógio manual desde a carga** (`?prints=1`): sem ele a pose e o
      ângulo do sol de cada jogador mudavam com a carga da máquina e as diferenças de ±0,01 no SFace eram sorteio. Rodar a mesma
      versão duas vezes e conferir que dá o mesmo antes de comparar duas versões.
    - **Brilho calibrado pela foto em jogo e semelhança medida pela foto de coletiva pedem coisas opostas**: todo brilho a mais no
      rosto ao sol com a pele seca baixava a semelhança (os dois lóbulos de Weyrich desde o apito: SFace −0,012, a confusão de 3
      para 6 em 35); o suor separa os dois (o rosto seco no apito, o brilho com o jogo).
    - **Medir cada parte desligando uma por vez** contra a mesma base: a 1ª leitura culpava a força das linhas e era o especular.
    - **Uma comparação de luz entre duas partes da pele mede a LUZ, não o albedo** (o albedo cinza no mesmo quadro, uma variante do
      shader).
    - **Um módulo puro do rosto vivo não importa nada** (o V9 cobra): o suor sai como o esforço e a conta mora no `humano3d.js`.
    - **Teste de tela que compara variantes do shader precisa da página PARADA** (o goleiro ao fundo andava entre as capturas).
- **As manchas e as cores dos rostos** (v5 dos rostos reais, item 134, PR #668; dono, 30/11: "nas faces dos jogadores, tem algumas
  manchas ... as cores e rostos tem que ser iguais, capriche"; contrato "Rostos reais — Etapa 5.2", parte "O v5";
  `tools/rostos-reais/README.md` 4c; as escolhas no "Depende do dono" 42): só desenho (fecho 0, `hash-igual` e `hash-partida`
  IGUAIS), só na edição pro (as cores das fotos vêm pelo pedido do TM).
  - **As manchas eram da TEXTURA** (a medida no arquivo e a dos closes do jogo concordam; o shader não fazia mancha), de quatro
    tipos:
    1. o lado errado no ESPELHO: no rosto virado, a malha do lado escondido cai no fundo e a luz de lado escolhia a GRAMA (a
       bochecha verde do Danilo Pereira); a borda dura do espelho virava a linha escura ao lado do nariz (o Walter Kannemann);
    2. o 6a só corrigia o que ficava perto do tom: o reflexo estourado, a bochecha vermelha e a sombra funda ficavam;
    3. a cor do ruído (o salpicado de cor do Fred);
    4. o BRILHO da foto (a luz dura de cima, o flash, a foto pequena): o Pablo Maia, o Lucas Ramon, o Neto Moura.
  - **O processo v5** (`rosto_na_cabeca.py` 6a'): o espelho pela validade (o segmentador × a cor perto do tom; o lado que é pele
    ganha; a mistura suave); a pele à referência local ROBUSTA (Retinex) pelo JOELHO, o claro até +7 L* igual e a COR até 2,5 (a
    pele de verdade varia ΔE*ab 1–4 entre a testa e a bochecha, Xiao et al. 2017); o ESCURO da referência fica; a barba (abaixo da
    linha da orelha à base do nariz) fica.
  - **A semelhança manda no quanto.** Comprimir também o BRILHO da pele tirava as manchas todas e a semelhança junto: desde o zero,
    SFace 0,403 → 0,332 no render e 0,461 → 0,339 no jogo; com joelhos de 7–10 L*, −0,02 a −0,04 nos de barba e de pele escura.
    O teto do ESCURO em 10 L* custava −0,003 nos 127 e −0,03 nos 8 que mais perdiam, por isso saiu. Ficaram o teto do claro, a cor e
    o espelho; o brilho com mancha que sobra é da FOTO.
  - **As cores**:
    - O CORPO vai ao tom do ROSTO: a mediana da pele de cima na textura pronta vira o `pele` do índice. Levar o rosto ao tom da foto
      custava −0,027 de SFace nos 8 piores; a cabeça inteira ao tom do rosto, −0,019.
    - O PESCOÇO da cabeça vai a ele na costura (`pescoco.py`: o Rocketbox tem o pescoço ~6 L* mais escuro que as bochechas).
    - Os jogadores SEM rosto real: a pele e o cabelo de cada foto do TM (`cores_fotos.py`, offline, a mesma conta do tom:
      `tom_pele.py`) em `legacy-total-match/assets/cores-jogadores.json` (159 KB, 75 KB com gzip, pedido no tempo ocioso só na
      pro). O `tm3d.js aparencia` põe no `look` (`skinFoto`/`hairFoto`, o MESMO número de sorteios) e o 3D pinta o corpo e a
      cabeça com ela (`render/cabelos-dados.js peleDoLook`). TM v393.
  - Antes → depois (os 127):
    - manchas v2 na textura (C34): mediana 3,11 → 2,76%, p90 9,38 → 7,81%; só a cor (a medida em Python) mediana 0,48 → 0,19%,
      p90 4,2 → 2,8% (o Danilo Pereira 10,3 → 2,5%);
    - nos closes do jogo: 8,35 → 7,38% (só a cor 1,77 → 1,51%);
    - a cor rosto × corpo (C35) ΔE00 2,91 → 0,57 (pior 8,64 → 1,13); o pescoço × o corpo 5,18 → 0,47;
    - SFace PAREADO (cada um contra ele mesmo): no render −0,001 (IC95 −0,003 a +0,001; mediana 0,405 → 0,402, confusão 36 → 33);
      no jogo −0,001 (IC95 −0,003 a +0,002; mediana 0,462 → 0,460, confusão 21 → 22 de 127);
    - as fotos do TM com a pele: 4076 de 5076 (80%); com o cabelo: 4978 (98%).
  - Testes: `teste-corpo-tela` C34–C35 (`--so-manchas`; reprovam na base), `teste-ponte-tm` P16 (reprova na base), `teste-cabelos`
    A4.
  - Lições:
    - **A mancha e o rosto moram no mesmo lugar**: o sombreado da foto, a barba rala e o bigode fino são o rosto da pessoa para o
      SFace; limpar o BRILHO e o ESCURO da pele custa a semelhança; de graça saem só a cor, o espelho e o reflexo. Medir cada parte
      desligada (o ablativo) nos que mais perdem antes de escolher.
    - **Amostra pequena engana no SFace**: um subconjunto de 26 (um a cada 5) deu uma variante igual à base (0,404 × 0,403) e os
      127 deram −0,016; os que perdiam eram os de barba e de pele escura. Medir os PIORES separados antes de rodar tudo.
    - **Decidir o SFace PAREADO**: a mediana muda com a ordem (−0,003 com a média pareada em −0,001); o intervalo da média das
      diferenças diz se caiu.
    - **Textura que passou por "passes" à parte não sai igual da rodada da árvore** (17% dos pixels do rosto diferentes): no fim,
      refazer a liga inteira de uma vez pelo processo que vai para o commit e medir ESSA.
    - **Somar cor no L*a*b* azula o escuro** (os olhos do Patrick): troca de tom é ganho em cada canal no linear (von Kries).
    - **A mediana "da pele" depende da máscara** (2–3 L* entre duas máscaras parecidas, e a mistura da borda com a cabeça entra):
      a correção e a medida usam a MESMA região (`tom_pele.regiao_cor` = `manchas-rosto.mjs corDaPele`), tirada da textura PRONTA.
    - **Correção "só na pele" com limiar contra o alvo trava nos grandes desvios** (o pescoço do Kerwin Vargas, 13 L* abaixo,
      corrigido pela metade): o limiar é contra o que já está lá.
    - **8 processos de 2048² estouram a memória** (o kernel mata os do meio): 4 por vez na máquina, e conferir os FALHOU no fim.
- **As fotos melhores dos rostos reais** (item 135, PR #669; dono, 01/12: "faça" — a busca de fotos melhores para os rostos com o
  brilho estourado da própria foto; contrato "Rostos reais — as fotos melhores", `tools/rostos-reais/README.md` 4d; as escolhas
  no "Depende do dono" 43): só desenho (fecho 0, `hash-igual` e `hash-partida` IGUAIS), só na edição pro.
  - **A foto pela MEDIDA, não pela data**: `fotos_candidatas.py` junta TODAS as candidatas boas (as regras de sempre: de frente,
    neutra, a pessoa certa pelo SFace ≥ 0,40, licença livre na página, documento nunca) e `avaliar_candidatas.py` passa cada uma
    pelo `processar_liga.py` e a mede como o jogo: troca só com as manchas v2 MENORES, o SFace (render × foto do TM) ≥ o de hoje
    − 0,005, a nitidez da foto ≥ 60 e o C20 em zero; rosto novo com nitidez ≥ 60, manchas ≤ 8% e SFace ≥ 0,25.
  - **Trocadas (5)**: Anthony Valencia (manchas 9,7 → 2,0%; SFace 0,358 → 0,447; no jogo 0,396 → 0,527) e Weverton (9,4 → 2,1%;
    0,313 → 0,355; no jogo 0,376 → 0,369, dentro da variação do close do goleiro) com fotos de jun/2026; Jhon Arias, Luiz Gustavo
    e Adson com a MESMA foto do TM em resolução maior (a miniatura de 1280 do mesmo arquivo: os olhos de 39–50 px a 165–240 px).
  - **Ficaram (13 dos 15 piores)**: Pablo Maia (o Commons só tem a mesma foto sem o corte: SFace pior), Felipe Jonatan, João
    Paulo, Bruno Melo, Paulo Henrique, Patrick, Cristian Medina e Neto Moura (nenhuma candidata passa: fotos de jogo com o rosto
    pequeno, de lado ou com a boca aberta; a mais perto do Felipe Jonatan com a identidade 0,398), Martin Braithwaite, Maicon,
    Hulk e Lucas Ramon (as candidatas descem o SFace ou sobem as manchas) e Thomazella (a foto de 2019 tirava as manchas e subia
    o SFace, mas a barba alta na bochecha virava mancha no C20).
  - **Antes → depois (os 127)**: C34 mediana 2,76 → 2,57%, p90 7,81 → 7,40%; C20 0 de 127 (igual); C35 mediana 0,57 → 0,55, máx
    1,13 (igual); SFace pareado +0,0017 (IC95 +0,0003 a +0,0036; mediana 0,402 → 0,405; confusão 33 → 32).
  - **Rostos novos: nenhum** (127 de 273). Dos 148 sem rosto, 11 com a busca inteira (os de mais fotos: João Schmidt, Andreas
    Pereira, Alex Telles, Jorginho, Fagner, Luiz Gustavo do Athletico, Memphis Depay, Artur, Lucas Paquetá, Saúl Ñíguez, Allan) e
    os 148 com a própria foto do TM pela miniatura de 1280 (os limites da foto do TM, a identidade ≥ 0,6). Passaram nos filtros
    4: o Fagner (as órbitas pretas da cabeça baixa), o Luiz Gustavo (o 9º da galeria: o grão da foto pequena), o Matheus
    Henrique (os olhos borrados do JPEG antigo) e o Lucas Silva (nitidez 34), recusados. As fotos de jogo saem de lado, de cima
    ou com a boca aberta (nas 148 fotos do TM grandes: yaw 71, pitch 48, sorriso 28, boca 22). Faltam 137 com a busca inteira.
  - **A busca**: o Commons responde pelas PÁGINAS e pelas miniaturas de 1280; o `Special:EntityData` do Wikidata passou a dar 429
    (a página da entidade responde: `commons_paginas.py`); as miniaturas fora das larguras prontas (2560, 1920) dão 429 da
    geração; com o cache em disco e as esperas curtas, ~3–5 min por jogador de categoria grande (1.062 pedidos, 238 respostas 429).
    Nenhuma chamada ao Firecrawl.
  - Créditos: o Vitinho e o Vitor Bueno tinham o CSS do modelo Creator no lugar do autor (corrigido; a mesma falha nas
    outras linhas do `legacy-total-match/assets/CREDITOS-imagens.md` saiu no #705).
  - Lições:
    - **A foto borrada "tira" as manchas da medida junto com o rosto**: a mancha v2 cai com o borrão (o Braithwaite de 2020,
      nitidez 31: 12,5 → 3,0% com os olhos sem forma). A escolha olha a nitidez junto.
    - **Uma medida nova não pode quebrar uma antiga**: a barba alta na bochecha é mancha para o C20; a escolha passou a medir
      o C20 também.
    - **O close do goleiro muda de um processo para outro** (o Weverton: 0,317 e 0,376 com a mesma textura): antes e depois no
      jogo na MESMA rodada; a escolha fica com o render (determinístico) e o jogo confere.
    - **O detector de rosto do Face Landmarker é o de perto**: na foto de jogo de 1280 ele não acha o rosto de ~60 px; o YuNet
      acha e o recorte vai ao MediaPipe (e a identidade sai desse recorte, não do maior rosto da foto).
    - **O 429 do Commons tem duas origens**: a geração de miniatura (a largura que não está pronta; alguns segundos depois ela
      está) e as páginas (esperar mais); a página do arquivo só da candidata que passa nos filtros.
- **Os rostos reais das outras ligas** (item 54, PRs #676, #680, #683, #687, #689, #690, #691 e #692; contrato "Rostos reais — as outras ligas (item 54)", `tools/rostos-reais/README.md` 4e; as escolhas no "Depende do dono" 56, 60, 63, 67, 69 e 70): uma liga por PR.
  - **A Premier League (`en`):** 116 rostos. No render, SFace 0,076 → 0,448 e confusão 445 → 0. No jogo, 0,501; os de outra foto, 0,446.
  - **A La Liga (`es`):** 77 rostos. No render, SFace 0,072 → 0,430 e confusão 254 → 0. No jogo, 0,510; os de outra foto, 0,495. A en foi a
    127 (a L7 e a busca de novo com a categoria). 16 fotos do TM da es eram de outras pessoas e saíram (TM v399).
  - **A Serie A (`it`):** 60 rostos. No render, SFace 0,074 → 0,423 e confusão 285 → 0. No jogo, 0,502; os de outra foto, 0,364 (confusão 2/60). 5 fotos do TM eram de outras pessoas e saíram (TM v402).
  - **A Bundesliga (`de`):** 49 rostos. No render, SFace 0,075 → 0,456 e confusão 274 → 0. No jogo, 0,506; os de outra foto, 0,475 (confusão 2/49). 7 fotos do TM eram de outras pessoas e saíram (TM v405).
  - **A Liga Portugal (`pt`):** 11 rostos. No render, SFace 0,059 → 0,433 e confusão 103 → 0. No jogo, 0,510 (confusão 0/11). 6 fotos do TM eram de outras pessoas e saíram (TM v406).
  - **A Ligue 1 (`fr`):** 24 rostos. No render, SFace 0,061 → 0,443 e confusão 244 → 0. No jogo, 0,489; os de outra foto, 0,452 (confusão 2/24). 8 fotos do TM eram de outras pessoas e saíram, e a do Ethan Mbappé, apagada do Commons (TM v407).
  - **A Liga Argentina (`ar`):** 17 rostos. No render, SFace 0,086 → 0,472 e confusão 118 → 0. No jogo, 0,516; os de outra foto, 0,404 (confusão 0/17). 9 fotos do TM eram de outras pessoas e saíram (TM v408).
  - **A Eredivisie (`nl`):** 14 rostos. No render, SFace 0,096 → 0,408 e confusão 187 → 0. No jogo, 0,467; os de outra foto, 0,444 (confusão 0/14). 1 foto do TM era de outra pessoa e saiu (TM v409).
  - **Só as ligas do pedido** (desde a 3ª liga, a L6): `main.js ligasDoPedido` baixa os índices só das ligas das FOTOS do pedido. O time
    sem foto nenhuma pede todas.
  - Só desenho (fecho 0, hashes IGUAIS), só na pro.
  - `main.js LIGAS_ROSTOS` é a única lista; os testes leem dela.
  - Cada chave carrega da pasta da liga dela (`pastaDe`), e a chave sai antes da foto do pedido (`p.foto`).
  - **Liga nova, na ordem:**
    1. a 1ª passada pela foto do TM grande (`BUSCA_SO_TM=1`);
    2. `identidade_tm.py` (nas sem P18, a página do arquivo e a idade);
    3. a escolha pela régua do rosto novo e a folha (`folha_escolhidas.py`);
    4. a busca inteira de quem ficou sem, com a categoria do Commons e a 2ª volta de 40;
    5. o cabelo com a curadoria;
    6. depois da rodada, o `teste-rostos-reais` da liga (o F4), os closes do jogo olhados contra a foto do TM e o `MIN_ROSTOS`.
  - **Lições:**
    - **O caminho de um asset por liga se testa com duas ligas no mesmo jogo.** Com uma liga só, o `base: pastas.br` passava em tudo, e a en daria 404 em `br/en-…webp`.
    - **A referência de identidade também precisa ser conferida.** A foto do TM é a régua de todo o processo, então a foto de outra pessoa passa em todos os filtros. A foto principal do item do Wikidata (P18) vai contra a do TM antes de a liga entrar. Na en eram 4 erradas: o nome invertido, o recorte do vizinho, o homônimo.
    - **A régua não pega a expressão nem a textura ruim.** O sorriso com os dentes passa no limite do sorriso, e a foto escura dá órbitas pretas. A folha olhada recusou 6 de 122.
    - **Teste de navegador não anda a partida enquanto espera uma carga.** A espera que andava um passo por volta fazia o lance medido depender do tempo da carga: um índice a mais mudou o lance, e o C11a e o C12b passaram a medir outro. A espera desenha sem andar o relógio.
    - **O que chega sozinho depois do pronto não pode cair entre dois quadros comparados.** Esperar os módulos sob demanda que desenham e conferir o par (o 1º quadro de novo no fim).
    - **Comparar pela MESMA máscara de antes.** O par que terminava no quadro com o cabelo forçado encolheu a máscara da cabeça do C12b.
    - **Processo longo fora do repositório precisa de laço que retome e de cache em disco.** O contêiner reiniciou três vezes no meio.
    - **A foto do TM sem P18 é a mais perigosa.** Na es, 11 das 16 fotos erradas não tinham P18 no Wikidata. Elas se conferem pela página
      do arquivo (a descrição, as categorias, o item da categoria) e pela idade do TM contra o nascimento do item.
    - **Uma busca que acha pouco pode estar quebrada, não a liga.** A página do Wikidata passou a mostrar a categoria do Commons como
      texto, e a busca inteira não leu a categoria de ninguém desde 02/12 (0 de 315 na en). Refeita, deu 108 jogadores com candidata,
      contra 82.
    - **Mais arquivos pedem uma ordem melhor.** Com a categoria, as 20 fotos avaliadas eram do jogo, com vários jogadores. O título só com
      o nome dele vai na frente, e uma 2ª volta de 40 pega o resto.
    - **A recusa da folha entra no `BUSCA_EXCLUI` da busca seguinte**, a foto de 220² do TM também. Na busca nova da en, 6 fotos recusadas
      em 02/12 voltaram à folha; na da es, 3 da 1ª passada voltaram pela de 220².
    - **O manifesto guarda caminhos absolutos.** Com a worktree apagada, o `processar_liga.py` pulou calado 17 rostos da en: conferir o
      "fim: N rostos" contra o manifesto.
    - **Homônimo da mesma profissão: a idade não ajuda.** O item do Wikidata é o certo e a foto não é (o pai Luis Milla, o Rodrigo Mora do Peñarol, o João Mário do Benfica). Só a página do arquivo (a descrição, a categoria e a data) separa. Na it, 4 das 6 fotos sem P18 eram de outra pessoa.
    - **O original de um recorte é a mesma foto.** A recusada "X (cropped).jpg" voltava na busca como "X.jpg"; o `BUSCA_EXCLUI` passou a valer sem o "(cropped…)".
    - **A escolha não confere a forma.** O F4 (um triângulo da pele esticado além de 2,5×) reprovou o Bisseck só depois da rodada da liga: rodar o `teste-rostos-reais` da liga antes da medida no jogo.
    - **O tom lavado só aparece olhando.** O rosto bem mais claro que a foto, na pele média ou escura (Curtis Jones, Kalulu, Djibril Sow), passa na régua: o C35 compara o rosto com o corpo, os dois tirados da textura. O close no jogo pegou o que a folha deixou passar.
    - **O recorte de uma foto com dois jogadores pode ser do outro.** Na de, 3 das 7 fotos erradas do TM tinham a P18 e o título citava os dois ("Hamad Al Qallaf, Vladimír Coufal … (cropped)" era o do Kuwait). O SFace contra a P18 abaixo de 0,16 e a página do arquivo pegaram as 7.
    - **O olhar de lado fica gravado na pele.** A íris longe do meio do olho passa na régua, e no jogo o olho parece torto. Na de, a folha recusou 10 jogadores por isso.
    - **O tom se confere no close do jogo, nos dois sentidos.** O Tah saiu lavado e o Neuer escuro (a foto na sombra, a pele com L* 48), os dois depois da régua e da folha. Olhar os closes de todos contra a foto do TM antes da medida.
    - **O cabelo também se confere no jogo.** Os dreads da biblioteca são longos: os twists curtos vão ao curto cacheado e as tranças nagô rentes ao degradê. A cor do cabelo rente pega o fundo claro (o Becker saía grisalho): a curadoria troca a cor, como no br.
    - **Liga pequena, poucas fotos boas.** Na pt, de 104 fotos do TM, só 8 tinham uma foto grande que passava na régua e na folha, e a busca inteira achou candidata para 18 de 95. A folha recusou 16 das 28 que passavam na régua: liga nova com poucos rostos é a foto, não o processo.
    - **O título não diz quem está no recorte; as categorias dizem.** A foto do TM do Borja Sainz era o Stefan Lainer: o título ("FC Salzburg gegen FC Porto … 69") não cita ninguém, as categorias citam os dois. Sem P18, só o SFace contra outra foto da categoria de cada um separa.
    - **A cabeça careca mostra o tom do crânio.** O Seko Fofana passou na régua e na folha e era 1º no jogo, mas o crânio e a testa saíam bem mais claros que o rosto. Olhar nos closes o careca de pele escura de cima a baixo.
    - **A busca não lê tudo o que a página diz.** A data "Taken on 2 May 2026" saía "sem data", e o recorte sem o campo Author saía sem autor (o crédito está no original do Flickr). Conferir os créditos da liga antes da rodada.
    - **A P18 igual à foto do TM não prova a identidade.** Na fr, o recorte do Oppegård pegou o outro jogador da foto, e o item do Wikidata usa esse MESMO recorte como P18: as duas conferências concordavam com o erro. Pegou quem olhou as folhas do cabelo da liga inteira sabendo quem é cada jogador (um norueguês loiro com o rosto de outro).
    - **O tom e o olhar se medem antes da folha.** O `pele` da textura contra a pele da foto do TM (`cores-jogadores.json`) dá ΔL* +0,6 a +6,8 na mesma foto; acima de +10 na pele média ou escura é o tom lavado (o Hakimi, o Aguerd, o Balogun). A íris do MediaPipe entre os cantos do olho mede o olhar de lado (13 das 25 recusas da 1ª passada). Mesmo assim, os closes do jogo pegaram mais 3 (o Doué, o Witsel e o Tousart).
    - **A medida no jogo muda com a página.** O mandante e o visitante olham para lados opostos do sol, e quem divide a página muda quando um rosto sai: o Hamari Traoré foi de 0,395 a 0,298 só porque o Doué saiu. Comparar o jogo só na MESMA rodada.
    - **Foto apagada do Commons perde a licença.** A do Ethan Mbappé foi apagada por um pedido de apagamento depois de entrar no TM, e nenhum teste olha se a página do arquivo ainda existe: na busca de cada liga, conferir também as páginas das fotos do TM; a apagada sai como as de outras pessoas.
    - **A lista de duvidosas do `identidade_tm.py` corta cedo demais.** Ela mostra só o SFace contra a P18 abaixo de 0,25. Na ar, o Matías Pérez (0,272, o Matías Pérez García de 1984) e o Gabriel Arias (0,284, o jogador de beisebol) eram de outra pessoa e ficavam fora: olhar lado a lado todas abaixo de ~0,45.
    - **A foto do TM errada passa na régua da 1ª passada.** Na ar, a do Enzo Martínez (o uruguaio de 1990) e a do Alexis González (uma foto de 1972) tinham candidata pronta para virar rosto: conferir a identidade antes da escolha, não depois.
    - **A foto antiga em domínio público é um sinal.** O PD-Chile e o PD-Peru-photo da foto do TM (o Romero de 1954 e o Alexis González de 1972) são de jogadores de outra época com o mesmo nome; a categoria do arquivo diz o ano.
    - **A data errada no Wikidata não é a foto errada.** O item do Agustín Marchesín diz 1945 e a foto é dele: a idade aponta o que olhar, não o que tirar.
    - **A cor escura do cabelo sai preta no close.** O atlas do cabelo guarda só a luminância dos fios, e a cor com L* abaixo de ~40 vira preta no jogo: o Daley Blind, o ter Stegen e o Bas Kuipers, castanhos na foto, saíam de cabelo preto. Conferir a cor do cabelo também nos closes, não só na folha das fotos.
    - **As órbitas escuras e a barba rala só aparecem no jogo.** Na nl, os closes tiraram 6 dos 20 que a régua e a folha aceitaram (o Van Bergen, o Til, o Klaassen, o Brandt, o Zechiel e o Kramer): a foto com a luz de cima dá órbitas pretas no close, e a barba rala clara vira mancha cinza. Na liga com poucas fotos boas, olhar o close de todos é o passo que mais recusa.
    - **A página do arquivo responde mais que a P18.** Conferir a página de TODAS as fotos do TM da liga (existe? foi apagada? as categorias citam quem?) custa ~13 min com cache e pegou o caso do St. Juste pelas categorias ("Andreas Ulmer in 2019; Jerry St. Juste"); na nl, nenhuma tinha sido apagada.
- **O mocap da locomoção** (Etapa 5.3, fase 3a: itens 50 e 51, PR #662; dono, 29/11: "aumente em 100% a taxa de realismo dos
  jogadores ... de uma forma equilibrada e realista"; contrato "Mocap — Etapa 5.3", `PESQUISA-ETAPA5.md` "Etapa 5.3a/5.3b — o mocap
  da locomoção"; as escolhas no "Depende do dono" 38): só desenho (fecho 0, hashes IGUAIS, nada no `config.js`, no `anim.js` nem na
  `comemoracao.js`), nos DOIS corpos (o manequim e o `?corpo=humano`); `?mocap=0` desliga.
  - **Os dados** (`assets/mocap/locomocao.js`, ~23 KB, sob demanda; `assets/mocap/CREDITOS.md`): 15 ciclos de uma passada × 32
    amostras × 13 ossos (pelve, coluna, cabeça, clavículas, braços) em 32 bits ("smallest three"; erro médio 0,08°, máximo 0,15°):
    3 famílias de frente (andar, trote, corrida; Rocketbox MIT e CMU), a rápida do Rocketbox (~5,8 m/s) com a pelve e a coluna da
    CMU, de costas e de lado (100STYLE CC BY 4.0) e o parado. Gerados por `tools/mocap/gerar.mjs` (leitores próprios de FBX, ASF/AMC
    e BVH; os pousos por Zeni 2008; a média e o espelho das passadas); refazer: `tools/mocap/README.md`.
  - **A camada** (`js/mocap.js`, PURO, fora do fecho): lida pela FASE da passada do jogo (o pé E pousa em u = 0); a pelve só gira em
    volta do quadril do apoio, a coluna, a cabeça e as clavículas pelo desvio da captura, o braço = o da pose + o desvio da captura
    sobre o braço da passada (num gesto ou numa ação, por cima dele), as pernas pela IK com os tornozelos do jogo (os pés, a bola e o
    ritmo são da simulação). Personalidade: 2 ou 3 corredores misturados pelo id. Peso zero no mergulho, no carrinho, no pulo do
    cabeceio e com o braço fora da passada (a conferência do `marcha.js`); de 6 a 8 m/s passa à pose do jogo. O estado por jogador
    (`main.js e.mc`; nas cenas, o do `filtrarMarcha`) anda uma vez por passo: a troca do andar para a corrida em ≥ 0,35 s, os pesos
    da direção em ≥ 0,35 s, a fase do desenho por um rastreador de 2ª ordem, o empurrão da coxa inercializado (Bollo, GDC 2018).
    Nas cenas entra no lugar da camada do item 61 (`marcha.js ligarMocap`), sem o ciclo parado.
  - Antes → depois (a pose desenhada da partida IA × IA, 2,4–5,5 m/s; a captura ao lado): a obliquidade da pelve 0 → 8,0° (CMU
    7–14), a rolagem do tronco 2,7 → 6,9° (CMU 5,5–12), o cotovelo 127 → 74° (CMU 64–78), o braço 57 → 41° (a 5,5–6,5 m/s 95 → 53°),
    a mão dentro do tronco ou da coxa 4,24 → 0,17%; o custo 0,13 ms por passo para 22 no Node (~1,9× a pose do jogo); +0 chamadas;
    o download inicial +1,5 KB (o `main.js` e o `marcha.js`; sob demanda o `mocap.js` 59 KB e os dados 23 KB). Nas cenas o tranco
    da mão com × sem a camada ≤ +1,9 cm/tick² (≤ 2,5).
  - Testes: `teste-mocap` (Node, padrão: D os dados, M as metas contra a captura, G as garantias; `--sem-camada` reprova M1–M3) e o
    `teste-marcha` com a camada (o mocap que existe e não carrega reprova; B4 e B6 com a régua da captura); `tools/lib/anel-node.mjs`
    grava o anel com o mocap, como a página; o `sobDemanda.ja()` espera o mocap; os closes do pedido pro do `teste-corpo-tela`
    (as variantes do shader no mesmo quadro) com a pose do jogo (`?mocap=0`). Folhas: `tools/prints-mocap.mjs <pasta>` (antes |
    depois, de lado e de frente).
  - Lições:
    - **Toda mistura cujo peso anda depressa vira tranco da mão** (a faixa do andar para a corrida, a direção na meia-volta, a rampa
      de quem sai do parado): o peso por uma curva suave e o estado com teto de mudança + um filtro depois; o teto sozinho deixa o
      tranco nos vértices.
    - **O salto da pose de baixo vira salto da camada quando ela reage a ela** (o joelho do jogo salta 13 cm quando o pé sai do chão e o
      braço encostado ia junto): inercializar o salto da conta; e a elipse zera o estado (senão o corpo levado parece um salto da coxa).
    - **Misturar dois braços quase opostos passa pelo meio** (a mão erguida da comemoração e a pendurada da captura): somar o desvio da
      captura ao braço da pose.
    - **Teste que importa um módulo num `try` sem conferir mede outra coisa**: com um `const` repetido no `mocap.js`, o `teste-marcha`
      passava medindo a camada procedural.
    - **A régua de uma camada de captura é a captura**: os andares capturados giram a pelve ±2,1–6,0° e dobram o cotovelo até 33–36°,
      abaixo dos números da literatura com que a camada procedural foi calibrada.
- **O mocap nas cenas e a pose estendida** (Etapa 5.3, fase 3b: itens 52 e 53, PR #663; contrato "Mocap — Etapa 5.3", partes "A
  pose estendida" e "A camada B"; `PESQUISA-ETAPA5.md` "Etapa 5.3c/5.3d"; as escolhas no "Depende do dono" 39): só desenho (fecho 0,
  hashes IGUAIS, nada no `config.js`, no `anim.js` nem na `comemoracao.js`), nos DOIS corpos; `?mocap=0` desliga tudo.
  - **A pose estendida** (5.3d): 4 PONTOS no fim da pose desenhada (os índices `J` não mudam; NaN = o desenho de sempre) — 19 a
    frente e 20 o "cima" da cabeça (× 0,1 m), 21 e 22 a normal de cada palma (× 0,05 m × o peso da torção). `js/pose-estendida.js`
    (as constantes, no 1º quadro) e `js/pose-estendida-contas.js` (o pescoço, a cabeça por guinada e arfagem, os ângulos de volta,
    a palma; sob demanda). O OLHAR (`mocap.js olharJogo`, `MOCAP.olhar`): na partida a cabeça vira para a bola por uma mola NO MUNDO
    (10 rad/s, teto ~250°/s: Pozzo 1990, Freedman 2008), limitada no pescoço (±70° de guinada, 15° para cima, 30° para baixo; o
    resto é dos olhos do rosto vivo, que não brigam com ela); preso no limite, o estado da mola é levado pelo pescoço. A PALMA: a
    torção da mão da captura no antebraço desenhado. O `render/esqueleto.js` lê os ângulos sobre o pescoço DESENHADO (metade da
    guinada no osso do pescoço) e gira a mão; o manequim põe a cabeça pelos pontos; a 1ª pessoa do replay olha pela cabeça
    gravada. O anel do replay com 23 juntas (3,56 → 4,49 MB); o guardador de lances fica com 19. Os "dedos" do plano ficaram de
    fora (o corpo novo não tem o osso dos dedos do pé), e a rolagem calcanhar–ponta também ("Depende do dono" 39, P4).
  - **A camada B** (5.3c; `assets/mocap/cenas.js`, 111 KB, sob demanda com o mocap; `tools/mocap/gerar-cenas.mjs`, igual bit a bit
    refeito): 13 clipes do Rocketbox (MIT) — o parado ×3, a festa ×5, as palmas ×2, as palmas por cima da cabeça, o aceno e os
    ombros — pelo MESMO núcleo da camada A (o tronco pelo desvio do 1º quadro, a raiz pelos quadris com os TORNOZELOS DA CENA presos,
    os braços do clipe inteiros pelo peso, a palma e a torção da cabeça nos pontos). `mocap.js camadaClipes(DC)` → a API que o
    `marcha.js ligarClipes`/`clipes()` guarda: a escolha pelo id e por uma chave da cena (nunca o `m.rng`), a entrada em 0,35 s, a
    SAÍDA em 0,4 s no relógio do próprio clipe (o fixo que volta a andar, a janela que acaba), o tronco e a raiz fora andando (com
    teto de mudança) e um estado por gesto. Onde entra: a comemoração (a cadeia V → soco → socos do resto do time, sem repetir, e a
    festa do autor na finalização "braços", o V ou as palmas, alternando entre os gols), as cenas do cartão e do fim (o PARADO de
    quem fica fixo no lugar da respiração de código, as palmas e o ACENO do melhor em campo, as palmas por cima da cabeça do aplauso
    e do expulso; os gestos de código continuam POR CIMA e os pontos se refazem depois deles), os treinadores (as palmas e o "o que
    foi?" pelas mãos do clipe no modo do ombro), a fila do pré-jogo (o parado, sem estado) e a substituição (quem entra espera com
    o parado; quem sai bate palmas para a torcida). Sem os clipes, tudo como antes, bit a bit. O aperto de mão continua de código
    (a captura de um só não encontra a mão do outro).
  - Antes → depois: o erro da guinada da cabeça para a bola p50/p90 7,5/46,5° → 1,9/7,4°; nas cenas, com × sem os clipes, o tranco
    da mão p99 igual ou ≤ +0,16 cm/passo² e o máximo menor (comemoração 17,7 → 13,0, substituição 7,1 → 4,2), os tornozelos 0 mm,
    nenhum salto novo da cabeça; quem espera parado mexe o peito 2,3 → 3,5 cm e a mão 1,2 → 1,6 cm/s. Custo: o olhar 0,021 ms e o
    parado de 22 atores 0,08 ms por passo (Node); +0 chamadas; download inicial +3,6 KB (+1,6 KB com gzip).
  - Testes: `teste-mocap` O1–O6 (o olhar, a palma, o custo), `teste-ossos` O13 (o desenho lê os pontos; 0 salto novo),
    `teste-replay-anel` A13/G11 (23 juntas ≤ 4,8 MB), `teste-mocap-cenas` (Node, padrão: o asset, a comemoração, o intervalo, o
    fim e o cartão, os treinadores, a substituição, a fila e o custo, com × sem os clipes), `teste-carga` (o `cenas.js` e as
    contas sob demanda). Folhas: `tools/prints-mocap-cenas.mjs <pasta>` (antes | depois; o olhar, o treinador, a comemoração e a
    substituição, nos dois corpos).
  - Lições:
    - **O clipe que a cena deixa de pedir não pode sumir num passo**: a saída é uma rampa no relógio do próprio clipe (o parado de
      quem volta a andar torcia a cabeça 8,8° → 0 num passo).
    - **Um peso pela velocidade precisa de teto de mudança**: na freada do trote (2,8 → 1,4 m/s num passo) o tronco do clipe entrava
      inteiro (20° no pescoço).
    - **Pontos de orientação que um gesto de código não sabe mover se refazem depois dele** pelos ângulos guardados; misturados com os
      de antes do gesto, a cabeça baixa deixava a direção 8 cm fora e o olhar subia 70° no fim da rampa.
    - **Um estado por gesto**: as palmas saindo e o aceno entrando no mesmo estado recomeçavam um ao outro a cada passo.
    - **O olhar preso no limite leva a mola junto**: com o corpo girando mais depressa que a mola, a cabeça trocava de lado (±70° num
      passo).
    - **Quem leva a pose para outro lugar leva os pontos junto**: na elipse das cenas a pose é refeita e a interpolação zerada, e os
      pontos ficavam no lugar velho por um passo (a cabeça a 167°, 103 m fora; `mocap.js recriar`, o S6).
- **O físico de cada jogador** (dono, 30/11: "a altura. e o físico dos jogadores tem que ser mais real, e baseado na real e
  parecido"; PR #666; contrato "O físico de cada jogador", `PESQUISA-ETAPA5.md` "O físico de cada jogador"; as escolhas no "Depende
  do dono" 41): só desenho (fecho 0, hashes IGUAIS, nada no `config.js`, no `anim.js` nem na `comemoracao.js`), nos dois corpos e em
  todo lugar com jogador (partida, cenas, replay, comemoração, pré-jogo, árbitros, treinadores).
  - **Quem é:** o `look.height` e o `look.build` do pedido do TM (IMC = 20 + 6 × build); sem eles, a altura e o IMC sorteados FIXOS
    pelo id na distribuição real da função (`render/fisico.js FISICO.dist`: goleiro 1,89, zagueiro 1,865, ... ponta 1,76).
  - **A pose** (`render/fisico.js`, puro, sob demanda: `main.js SOB.fisico`, `?fisico=0`): do tornozelo ao pescoço × s, a cabeça do
    tamanho de hoje (o rosto, a forma do F1 e o cabelo não mudam); os tornozelos e as pontas dos pés EXATAMENTE os do jogo; os
    joelhos pela IK macia; a pelve desce só o que a perna curta não alcança (com taxa); a cabeça no cabeceio, as mãos do goleiro e o
    pé perto da bola ficam nos do jogo pela aproximação da bola (a velocidade RELATIVA); deitado (carrinho, mergulho) o corpo volta
    ao de hoje e a perna é a do jogo.
  - **A largura:** √(IMC × altura) relativa, por região, em [0,86; 1,16] (`render/esqueleto.js` nas matrizes dos ossos; o manequim
    nos raios); cabeça, pescoço, mãos e pés como hoje.
  - Teste `teste-fisico` (padrão; reprova na main); folhas `tools/prints-fisico.mjs`; API `__golaco.estadio.fisico`.
  - Lições:
    - **Camada de desenho que segura um contato da simulação prevê a aproximação pela velocidade RELATIVA** (a bola menos o ponto
      do corpo): pela da bola sozinha o peso subia tarde no cabeceio (o corpo vai ao encontro da bola).
    - **Peso de contato pela distância de agora dá tranco**: a simulação leva a bola 0,7 m num passo (o domínio) ou põe a bola na
      mão do goleiro; pesos com estado por jogador e taxa, e a mão que já está na bola andando junto do corpo vai na hora.
    - **Duas mãos perto da bola não é segurar**: os braços abertos do pulo do cabeceio passam perto dela; segurar pede as mãos JUNTAS.
    - **Corpo deitado não tem altura**: escalar a perna esticada do carrinho dobrava o joelho do alto 20 cm para fora da do jogo.
    - **`Math.max(...lista)` estoura a pilha** com ~1 milhão de amostras (o laço `maior()` no teste).
    - **`hash-igual` e `hash-partida` em paralelo dividem a base temporária**: um derruba o outro; rodar um de cada vez.
    - **O que chega sob demanda e muda o corpo** (o mocap, o físico) muda as variantes de um close no mesmo quadro: o teste que
      compara variantes abre sem ele (`?mocap=0&fisico=0`) e o corpo com ele fica num teste próprio.
- **Cabelos 3D** (Etapa 5, 28/11; dono: "faz os rostos certos de cada jogador, mas faz ficar boa, o formato da cabeça,
  cabelo etc."; PR #656; contrato "Cabelos 3D — Etapa 5", `PESQUISA-ETAPA5.md` "Cabelo 3D dos jogadores"; item 131 da FILA,
  as escolhas no "Depende do dono" 34): só com o corpo humano (`?corpo=humano` e a edição pro). Só desenho (fecho 0, hashes
  IGUAIS, nada no `config.js`); o manequim não muda.
  - **A biblioteca**: 14 penteados tirados dos avatares masculinos do Rocketbox (MIT; os mesmos do corpo): careca, raspado,
    degradê, moicano, curto liso, curto espetado, topete, curto cacheado, cacheado, black power, médio, longo, longo preso e
    dreads. Cada um tem até três peças, como no Rocketbox: os CARDS (tiras com transparência), o CASCO (a cabeça de origem
    inflada na forma do penteado) e o COURO (o cabelo pintado na pele, no shader da cabeça, por cima do rosto). Tranças nagô
    o Rocketbox não tem (os dreads são o mais perto).
  - **O encaixe** (`tools/humano/cabelos.py`, offline): todo vértice de toda LOD a ≥ 3 mm da pele da cabeça e a ≥ 12 mm do
    corpo; a borda do casco desce até a pele; o cabelo é rígido no osso da cabeça e nada desce abaixo da base do pescoço (os
    longos encolhem na vertical; o rabo de cavalo sai). LODs de até 1.255 / 650 / 160 / 60 triângulos; na LOD3 só os
    volumosos (os curtos de longe ficam no couro). O atlas guarda só a LUMINÂNCIA dos fios e a cobertura: a cor é de cada
    jogador.
  - **No jogo** (`render/cabelos3d.js`, sob demanda): uma `BatchedMesh` para todos — +1 chamada na cena e +1 no mapa de
    sombra com `WEBGL_multi_draw`; sem ela, só os 4 maiores na tela e sem sombra. A matriz de cada um é a de PELE do osso da
    cabeça (segue a cabeça em toda pose e cena por construção). Alfa para cobertura com MSAA (Média e Alta: `cena3d.amostras`
    pelo `alfaDoCanvas`), recorte sem ele (Baixa), o alfa escalado pelo mip (Golus 2017). Some com `OCULTA.cabeca`.
  - **O penteado e a cor de cada jogador**: com foto (os 278 do Brasileirão no TM), `assets/rostos-reais/br-cabelo.json`
    (`tools/humano/cabelos_fotos.py`: a cor pela mediana da classe "cabelo" do segmentador do MediaPipe, o penteado por
    medidas da máscara contra o rosto e TODAS as fotos conferidas olhando — 163 mudaram na curadoria,
    `tools/humano/cabelos-curadoria-br.json`); sem foto, o `look` do pedido do TM; sem nenhum dos dois (os fictícios, os
    árbitros, os treinadores), o sorteio fixo do id com a mistura pelo tom de pele do manequim e a cor de cabelo dele. A
    barba continua na textura do rosto.
  - **A cabeça** (o contrato com a frente do rosto): a deformação da cabeça é ZERO acima da linha do cabelo, no alto e na
    nuca; se um dia precisar mexer ali, refazer o `cabelos.py` (a folga de 3 mm é medida contra a cabeça do `corpo.bin`).
  - Testes: `teste-cabelos` (Node, padrão: assets, LODs, folga, escolha, cobertura, as poses do jogo) e `teste-corpo-tela`
    C12a–C14 e C16 (`--so-cabelo`); `teste-carga` (`SO_CORPO_HUMANO`); `teste-prejogo --corpo humano --so-cel` (o pré-jogo
    com o corpo humano). Folhas: `tools/prints-cabelos.mjs`; identidade: `tools/humano/sface_cabelos.py`.
  - Lições:
    - **Decimar por agrupamento põe o vértice na média do grupo, que numa superfície curva cai para dentro**: a folga se
      refaz DEPOIS da LOD (havia vértices a 0,02 mm da pele na LOD2–3).
    - **O sinal da distância a uma malha é pela pseudo-normal da feição mais perta** (vértice, aresta ou face; Bærentzen e
      Aanæs 2005), com a malha SOLDADA pela posição (a costura da UV abre arestas) e a borda contada como fora: pela normal da
      face mais perto, 100% das poses "atravessavam" o corpo.
    - **Teste de "segue a cabeça" mede a MALHA sozinha** (o quadro com ela × com ela escondida): o couro, pintado na pele,
      segue a cabeça por construção e enchia a conta. Provado por mutação: a matriz da vaga vizinha reprova; a do osso do
      pescoço ou do peito no lugar da cabeça passa — nas poses do jogo a cabeça anda quase rígida com o tronco e a diferença na
      tela fica abaixo da franja do cabelo (o teste protege o que se vê, não o número do osso).
    - **O `renderer.info` zera depois do mapa de sombra**: as chamadas da sombra não entram na conta do jogo.
- **Gráficos do celular** (item 45, categoria I, PR #639; dono, fila antiga: "melhora extrema dos gráficos no celular
  (qualidade baixa/média)"; contrato "Gráficos do celular (item 45)", `PESQUISA-ESTADIO.md` §19 e §19.1, plano e medidas em
  `PLANO-GRAFICOS.md`; as escolhas no "Depende do dono" 30): só desenho (fecho 0, hashes
  IGUAIS). MSAA 4× do próprio canvas na Média pela tabela `render/cena.js AA_QUALIDADE` (o `config.QUALIDADE.antialias` é
  legado; nos aparelhos de toque só até 1,2 MP; NENHUM render target depois da passada principal); quem depende do MSAA lê o
  `cena3d.amostras`, nunca só o nome da qualidade (os finos do gol leem os dois: na Baixa da queda, a mistura), e registra um
  `cena3d.aoRecriar` (recriação e contexto restaurado); todo
  material com A2C passa por `render/util.js alfaDoCanvas` (o canvas opaco). O gramado no shader (`render/gramado.js`, GLSL =
  JS): as 18 faixas da UEFA, o verde pela inversa do ACES, a profundidade relativa ao foco (apagada nas câmeras baixas) e as
  linhas mais brancas; os finos do gol com a largura mínima; as silhuetas com `centroid` na amostra e a derivada sem ele. O
  painel `?perf=1` (`render/medidor-quadros.js`, sob demanda, por cima de tudo, sem pegar toque; `__golaco.perf()`), a troca
  pela pausa com a tela "Ajustando os gráficos…" e o prazo dos programas, a queda gravada e o teto de 60 no celular
  (`render/ritmo-desenho.js`); `?aa=0|1`, `?gfx=antigo`, `?tom=neutro`. Testes: `teste-graficos-celular` e
  `teste-graficos-pagina` (navegador, no CI do PR e fora do deploy; a CPU PAREADA com a base do PR pela `GOLACO_BASE`; a
  referência da main em `tools/dados/graficos-ref.json`, gravada com o Chromium do CI), `teste-gramado`,
  `teste-medidor-quadros` e `teste-ritmo-desenho`. Lições:
  - a referência tem de ser mais fina que o que ela julga (o SSAA 3×3 errava as bordas alinhadas com a tela: o 8×8), a franja
    se confere contra a verdade no mesmo pixel, e se decompõe por peça antes de mexer no desenho;
  - cor nova se calibra pela MEDIDA da página, nunca contra uma meta provisória (conta circular);
  - o `compileAsync` do r170 sem prazo é espera sem fim (contexto perdido) e o `compile()` percorre a cena inteira; o
    SwiftShader do CI não tem o `KHR_parallel_shader_compile` (só a extensão falsa testa o caminho das GPUs de verdade);
  - camada "por cima de tudo" com `pointer-events: auto` rouba toque: a guarda é o `elementFromPoint` sem forçar nada;
  - em teste de navegador, taxa por segundo mede o desenho por software (contar por quadro do rAF), a régua de CPU compara o
    mesmo regime de desenho, a base de uma contagem espera o que chega sozinho depois do pronto (o impostor) e linha decidida
    por poucos px muda com a semente;
  - o runner do CI muda de velocidade entre rodadas: dividir as partes pelo runner LENTO.
  Pendente ("Depende do dono" 30): o minuto do dono com `?perf=1&aa=0|1` num Android e num iPhone, a queda gravada que não
  expira e a K1 (5 linhas informativas).
- **Sombra do estádio** (item 46, categoria I, #654; a fila antiga "sombras/gráficos de dia"; contrato "Sombra do estádio (item
  46)", `PESQUISA-ESTADIO.md` §20; as escolhas no "Depende do dono" 31): só desenho (fecho 0, hashes IGUAIS). Uma MÁSCARA estática
  do chão por estádio: `js/sombra-estadio.js` (puro, fora do fecho) projeta pelo raio do sol as peças da PLANTA (a cobertura e as
  arquibancadas pelo mesmo sólido de `estadio-forma.js solidoEm`; as placas e os bancos; as peças finas pelo desenho:
  `estadio-forma.js REFLETORES` e `DESENHO_TORRES`, que o `render/campo.js` e o `render/estadio-generico.js` leem) e guarda a
  DISTÂNCIA com sinal à borda numa textura R8 de 0,5 m; `render/sombra-estadio-gpu.js` injeta a leitura (`comSombraEstadio`,
  uniforms compartilhados) e o fator multiplica SÓ a luz direta do sol (a luz 0 do three: o céu fica, a sombra do jogador não
  dobra), de dia, no gramado, no chão de fora, nas linhas, no gol, nas placas, nos jogadores dos dois corpos, na bola e no piso
  das plantas. Nenhum mapa de sombra novo, nenhum render target, nenhuma chamada de desenho; a máscara em fatias no tempo ocioso
  (de uma vez com webdriver ou `?sombra=sync`; `?sombra=0` desliga). Um sol só: o `SOL_DIA` (o `render/cena.js` lê dele). Testes:
  `teste-sombra-estadio` (Node: o raio até o sol pelos sólidos × a máscara) e o item 16 do `teste-estadio` (`--so-sombra`). Lições:
  - **sombra de cena parada não precisa de mapa de sombra**: o sol e o estádio não mudam na partida — a máscara do chão é uma
    textura de dados feita uma vez, e o ponto acima do chão lê o chão do raio que passa por ele (exato abaixo do que faz sombra);
  - **guardar a distância, não a cobertura**: a borda filtrada em bilinear fica reta e nítida em qualquer distância (a cobertura
    borra um texel inteiro);
  - **o árbitro do teste é o sólido, não a máscara**: o raio pelo `solidoEm` achou as paredes de trás, as pontas da cobertura
    parcial e os cantos abertos que a 1ª versão das peças não tinha; e o sólido da câmera tem folgas que não são forma (a coluna
    acima da borda de fora da cobertura do Maracanã, o disco de 3,6 m no painel da torre): as peças finas seguem o desenho;
  - **o que um teste de navegador compara pixel a pixel não pode depender do tempo ocioso**: com webdriver a máscara sai de uma vez;
  - **o ponto de comparação de uma sombra fica na MESMA faixa de corte** (o gramado muda de faixa pelo x): o chão "ao lado" da
    sombra do jogador no mesmo x.
- **Fotógrafos atrás do gol** (item 48, categoria I, PR #674; a fila antiga: "fotógrafos atrás do gol (hoje péssimos)"; contrato
  "Fotógrafos atrás do gol (item 48)", `PESQUISA-ESTADIO.md` §21; as escolhas no "Depende do dono" 53): só desenho (fecho 0, hashes
  IGUAIS). `js/render/fotografos-dados.js` (PURO, fora do fecho: os lugares pela planta, a pose, a reação e o modelo) +
  `render/fotografos.js` (sob demanda: `main.js SOB.fotografos`, `?fotografos=0`; API `__golaco.estadio.fotografos`). 12/20/28 por
  qualidade atrás das placas do fundo (UEFA art. 87, CBF cap. 5): por ponta, perto do gol e da bandeira no lado de cá e da bandeira no
  de lá; a zona das câmeras baixas da TV no lado de lá do gol fica VAZIA (a câmera do gol do jogo vê o fundo pela boca). Uma malha
  montada na CPU a cada quadro só com quem está no quadro (`InstancedBufferGeometry` de 1 instância; com 0 o three r170 não desenha
  nem conta a chamada: a pré-carga compila sem desenhar) + o brilho do flash (+1 chamada só enquanto dispara; a luz do flash num
  uniform só do material deles, nunca `PointLight`); dois níveis pela distância (~270 triângulos até 38 m, 30 até 76 m, depois nada).
  A câmera do gol e o plano "atrás" do replay com a conta pura (`render/enquadramento.js poseCameraGol`, `render/replay-roteiro.js
  poseAtrasReplay`): o teste usa as mesmas funções do desenho. Testes: `teste-fotografos` (Node, padrão) e `teste-estadio` 17
  (`--so-fotografos`); o custo do pré-jogo plano a plano: `tools/medir-prejogo-planos.mjs`. Lições:
  - o `solidoEm` responde 'chão' abaixo de 0,3 m + metade da folga: perguntar "dentro de um sólido?" perto do chão pede uma versão
    sem o chão (`solidoSemChao`), senão nenhum lugar vale;
  - com o pré-jogo no limite (128,9 mil de 130 mil triângulos no pior plano), peça nova no estádio entra com nível pela distância e se
    mede plano a plano antes e depois;
  - "não aparece na câmera" depende do que a câmera mostra: a do gol mostra a rede e a torcida pela boca (o cone pela boca); as de
    trás do gol mostram o lance com o estádio atrás (da lente até o lance e a boca) — o quadro inteiro de uma câmera atrás do gol
    sempre tem placas e fotógrafos dos lados, como na TV;
  - a câmera do gol do jogo fica sempre em ±meioX (`main.js efeitoGol`): teste de cone com o gol em outro x mede uma câmera que não
    existe;
  - chamadas de desenho se comparam no MESMO `evaluate` (entre dois, as cadeiras 3D chegam depois de um corte e mudam a conta);
  - filtro por nome casa mais do que devia: `/fotografos/` casava o `?fotografos=0` da URL e o nome da worktree — filtrar pelo
    caminho (`/\/render\/fotografos/`) e pelo nome do arquivo;
  - `hash-igual` e `hash-partida` de duas frentes ao mesmo tempo dividem a base extraída em `os.tmpdir()`: `TMPDIR` próprio;
  - o flash aponta para o campo: a luz dele só no material de quem está na frente (iluminar a torcida atrás dele era errado);
  - a tampa de um prisma precisa dos próprios vértices (com os da lateral, a normal escurece a tampa), e os triângulos se conferem
    virados para fora NO MUNDO (M2).
  - comparar capturas num contexto de celular pede a escala pela largura CSS da página capturada, nunca pelo `innerWidth` de uma
    página auxiliar (`teste-estadio diferenca`): o canvas largo faz ela se afastar e a região era lida na metade da escala (o 17f
    passava por sorte, com o impostor da torcida assado entre as capturas);
  - duas capturas comparadas esperam o impostor da torcida assado: assado entre elas, a torcida inteira muda e a diferença deixa de
    ser da peça medida.
- Testes da Etapa 1 (Node, `node golaco/tools/rodar-testes.mjs`, ~30 s): bola, determinismo, entrada/zona morta,
  laço, resposta (≤ 0,1 s), condução (16 cenas + 4), cortes/giro/puxada, perda (60 s × 20 sementes), patinação,
  domínio, proteção, dribles. Navegador (`golaco/tools/`): `teste-carga.mjs` (erros, download ≤ 4 MB, hash Node =
  Chromium), `prints.mjs`. O Chromium headless daqui não passa pelo proxy: `tools/lib/navegador.mjs` serve o CDN de
  um cache baixado com curl.

## GOLAÇO antigo (`futebol3d/`) — futebol 3D (fila PARADA; publicado como reserva — o TM usa o `golaco/` desde 15/10)
- three.js 0.170 por importmap (jsdelivr), ES modules, **sem etapa de build**.
- Identidade visual: **preto e verde**.
- Contratos entre módulos: `futebol3d/tools/CONTRACTS.md`; constantes em `js/config.js`.
  Coordenadas: x = comprimento (±52,5), z = largura (±34), y para cima;
  heading h → (cos h, 0, sin h).
- Lógica de jogo (`ball.js`, `match.js`, `ai.js`, `gk.js`, `human.js`, `player.js`, `anim.js`)
  **não pode depender de three.js/DOM** — roda nos testes em Node.
- `anim.js` é função pura do estado (o replay depende disso).
- Desempenho: jogadores e torcida instanciados; poucos draw calls; qualidade `baixa` tem
  que rodar em celular médio.
- Pasta `tools/` não vai para o site.
- **Foi o motor 3D do Total Match até 15/10** (hoje é o `golaco/`; o pedido v2 mantém os campos da v1 que ele lê).
  Histórico (dono, 09/10: "juntar tudo no Total Match"; o menu e os 8 clubes não aparecem mais
  ao público): o TM abre `futebol3d/index.html?tm=<id>` num quadro e o resultado volta para ele (`js/ponte-tm.js`; lado
  do TM em `legacy-total-match/js/tm3d.js`). **Sem `?tm` o endereço leva ao Total Match** — para abrir o menu antigo
  (desenvolvimento, links de teste para o dono) use `futebol3d/index.html?golaco`; os testes automatizados (navigator.webdriver)
  continuam abrindo o menu. Na partida do TM: titulares encaixados nas vagas pela prancheta do TM (método húngaro),
  times de fora por `teams.js` registerTeam, pausa com "Simular o resto" (sem Reiniciar/Sair) e "Controlar só o meu
  jogador" (Rumo ao Estrelato: troca bloqueada, câmera Pro, bola parada/goleiro com a IA). Mexeu em main.js/menus.js/
  teams.js? Rodar também `node legacy-total-match/ferramentas/testar-3d.mjs` (TM + 3D de ponta a ponta).
- **Visual = a cara do Total Match** (dono, 09/10: "deixa os botões, menu, tudo com a cara do total match"):
  `css/tm.css`, carregado por ÚLTIMO, troca a aparência de menus/pausa/configurações, HUD (placar com o logo TM,
  faixas, gol, cartão, escalação), controles de toque e carregamento — Inter, preto #050807 + verde #22c55e, botão
  principal em pílula com degradê verde, cartões arredondados com borda fina; nada itálico nem inclinado e
  nada de emoji como ícone (o "nada condensado" mudou no item 125, dono 05/11: "fontes tem que ser mais legais" — no 3D do
  TM, o `golaco/`, a TM Cond vale nos títulos, números, nomes e siglas; o texto corrido e os menus do próprio TM, na Inter). Fontes locais em `assets/fontes` (Inter; Barlow Condensed só nos números das camisas e
  letras dos escudos), logo em `assets/tm-logo.png`. Peça nova de interface: usar as variáveis `--tm-*` desse arquivo.

- Rostos: fotos de pessoas que não existem (`assets/rostos/`, montado por `tools/rostos/processar.py`;
  retratos por IA em `tools/rostos/brutos/gNN.png` + banco SFHQ CC0) projetadas na cabeça escaneada
  (`assets/cabeca/`, só a forma; `tools/rostos/cabeca.py`). Pedido para o ChatGPT gerar os lotes:
  `tools/rostos/pedido-chatgpt.txt` → imagens na pasta do Drive "GOLAÇO – rostos" → copiar para
  `brutos/` como `gNN.png` e rodar `processar.py`.
- Jogador realista: `assets/jogador/corpo.{json,bin}` gerado por `tools/humano/rig.py` (corpo dos
  Human Base Meshes do Blender Studio, CC0, exportado por `tools/humano/exportar.py` com bpy; cabeça
  com a forma do escaneamento Lee Perry-Smith, CC BY 3.0). Deformado por 17 ossos no shader
  (`players3d.js`, BODY_SKIN); a malha procedural antiga só entra se o arquivo faltar.
- Condução SEM ímã (auditoria Fase 2; `match.js` controlBall/dribbleTouch): entre os toques a bola é física
  pura. No toque, o impulso é calculado pela rolagem de ball.js (`rollSpeedFor`) para a bola chegar ao pé
  no próximo toque, prevendo o caminho do próprio jogador com `integrate` (apoio, giro, aceleração). Modos:
  fase (n passadas), ajuste, arranque, giro (corte), amortece (domínio), arraste (sola). Entre toques o
  condutor "monta" na bola (`human.js` keepBall, também para a IA); em plena arrancada, um toque por passada.
  Medir: `tools/ima-test.mjs` (duas partidas; 0% de ímã, ~0,5 m correndo, p95 ≤ ~1,2 m na arrancada),
  `tools/keepball-test.mjs`, `tools/protecao-test.mjs`.
- Condução organizada (dono, 09/10: "melhorou, mas tá muito desorganizada"): na curva o toque manda a bola PELA curva
  (`match.js` dribbleTouch prevê o giro do analógico, `p.intentW` medido em `human.js` keepBall) e o corpo do jogador
  controlado segue o rumo pedido com a bola no caminho (só vai buscá-la fora de ~35° do rumo); em arrancada na curva ele
  tira o pé (~3,2 m/s² de lado com a bola). Medir: `tools/conducao-org-test.mjs` (publicado: o rumo oscilava 60–100°/s
  numa curva pedida de 30°/s, cortes sem pedir, bola até ~0,5 m fora do caminho). Pendente: o vai-e-volta da condução
  da IA (rumo pedido inverte ~25×/min, o corpo ~35–40×/min; tentativas de suavizar o rumo da IA derrubaram o ataque).
- Rostos encaixados por 478 pontos (MediaPipe) nos marcos da cabeça 3D (`tools/rostos/marcos_cabeca.py`
  → `cabeca-marcos.json`; `processar.py` deforma cada foto por triângulos e tira a luz lateral).
- Corrida/caminhada por captura de movimento (CMU, uso livre): `assets/mocap/locomocao.json`, gerado por
  `tools/mocap/retarget.py`; `anim.js` mistura pela fase da passada (`s.stride` em ciclos). Pés travados por
  IK no apoio (passada procedural sem patinar; a captura só no meio do balanço e só até ~6 m/s — acima é
  passada por comprimento conforme a velocidade). Medir: `tools/patinacao-test.mjs` (< 0,05 m/s),
  `tools/inclinacao-test.mjs` (tronco pela aceleração, `pose.acc`), `tools/giro-test.mjs` (180° ≤ 0,25 m).

- Desempenho: torcida em 16 setores por anel com recorte pela câmera e malha leve ao longe
  (`stadium-crowd.js`, updateLOD); jogadores em alta/ultra com malha detalhada só para quem aparece
  grande na tela (`players3d.js`, lodUpdate). Painel `?perf` no link (ou F3): FPS, 1% pior, CPU/GPU ms,
  draw calls, triângulos. Medir com `tools/perf-bench.mjs` (antes/depois) e `tools/lod-check.mjs` (prints).

- Jogabilidade (medidas): condução `tools/drible-medida.mjs` (alvo ~0,45 m correndo / ~0,6 m arrancada);
  dividida `tools/dividida-test.mjs`; primeira `tools/primeira-test.mjs`; agilidade `tools/agilidade.mjs`;
  chutes/gols por distância `tools/chutes-mapa.mjs`; equilíbrio `tools/equilibrio-test.mjs 24 --par 4`
  (auditoria Fase 3, configurações PADRÃO = tempos de 4 min, como a auditoria mediu: 2,3–3,5 gols/partida,
  conversão 9–14%, passe 75–88%, ≥ 1 impedimento/partida; 24 partidas variam ±0,4 gol e ±1,7 ponto de
  conversão entre execuções (8 rodadas medidas: ~1 em 4 reprova por sorteio) — para calibrar use 192; `--base pasta` mede outra versão); linha de defesa
  `tools/linha-test.mjs` (alinhada, acompanha a bola, sobe em bloco); espalmada para escanteio nunca entra
  `tools/espalmada-test.mjs`; diagnósticos `tools/chutes-diag.mjs` e `tools/passes-diag.mjs`;
  proteção `tools/protecao-test.mjs`; contato de corpo
  `tools/contato-test.mjs`; fadiga `tools/fadiga.mjs`.
- Especificação "Master Gameplay & Visual Spec" (dono): fases A–F feitas. A posse/proteção/primeiro toque/giro/
  0,93×/troca direcional; B fadiga em 2 camadas, contato por massa/força/equilíbrio, antecipação; C IA em
  `js/tactics.js` (intensidade contextual, utilidade por função, traços de personalidade — `tools/intensidade-test.mjs`);
  D modos (`MODES` em config.js) e controles de toque ajustáveis (tamanho/transparência/editor de posição,
  tocar no jogador); E cantos por setor `js/chants.js` (`tools/cantos-test.mjs`) + áudio espacial (PannerNode
  por setor e na bola); F clima (`WEATHER`, `ball.js` SURFACE, `js/rain.js`, `tools/clima-test.mjs`), câmera TV
  adaptativa (camera.js), preset gráfico Competitivo. Atributos detalhados em `teams.js` (detailAttrs).
  Celular: 4 botões (+ DIVIDIDA na defesa) e gestos — conferir com `tools/gesture-test.mjs`.

- Auditoria "reforma com provas obrigatórias" (dono): fases 1–5, uma de cada vez, cada item com teste que
  REPROVA antes e passa depois, tabela antes→depois, prints com torcida+HUD e vídeos MP4 de ≥20 s gravados
  quadro a quadro com relógio controlado (`tools/pump.mjs`: `__pump.on()`/`step(ms)`). Ferramentas:
  `tools/fase1-test.mjs` (bola interpolada a 60/120/144 Hz, zona morta radial, tremor por tempo),
  `tools/piscada-test.mjs` (300 quadros a 30 qps forçando a resolução dinâmica; reprova com canvas apagado
  ou quadro vazio), `tools/gravar.mjs --cena tv|cel|dia|noite` (vídeos), `tools/prints-fase.mjs` (PC Alta
  1280×720 e celular 844×390 dpr2 Média, dia/noite + close do rosto). Fase 1 feita (piscada, interpolação,
  analógico, tremor). Fase 2 (movimento): `patinacao-test`, `giro-test`, `inclinacao-test`,
  `velocidades-test` (IA longe da jogada anda/trota: ≥35% < 7 km/h, ≤5% > 25 km/h; `ai.js` shapeMove),
  `ima-test`; vídeos de movimento `tools/cenas.mjs --cena a|b|c`. Fase 3 (jogabilidade, IA em `ai.js`/`gk.js`):
  linha de 4 por zona que sobe em bloco, atacante na linha com erro de tempo na corrida, Regra 11 (impedido
  que disputa a bola), linha de impedimento desenhada (`js/offside-line.js`); goleiro por dificuldade,
  espalmada para escanteio (`parryOut`) e rebote na área; chute de média distância, finalização de primeira,
  cruzamento com ataque à área, pressão alta, decisão mais rápida no último terço; passe com risco por zona.
  Vídeo de lance natural IA×IA com semente (nada roteirizado): `tools/lance-clip.mjs --evento impedimento|defesa|espalmada`.
- Pedidos do dono de 08/10 (PR depois da Fase 3): botão GOLEIRO na defesa (`gk.js` gkRush; `human.js` userGKRush; tecla G/Y;
  `tools/goleiro-sai-test.mjs`, `tools/goleiro-botao-test.mjs` no celular, vídeo `tools/goleiro-clip.mjs`; contra o botão o
  atacante da IA segue com a bola em vez de bater logo — `ai.js` contraBotao, só contra o humano, IA×IA não muda); bolas paradas
  (`ai.js` alvosBolaParada/setpieceAI: tiro de meta com o adversário fora da área do começo ao fim da cobrança — Regra 16, `match.js` regra16: quem está na área
  vai para fora na montagem, com corte de câmera, e ninguém entra até a bola rolar, nem o humano; `tools/tiro-de-meta-test.mjs`;
  a IA espera os zagueiros abrirem e só o time de pressão alta (estilo ≥ 0,7) põe os atacantes na beira da área — com todos
  prontos ali a saída curta era roubada bem mais que na versão antiga; medir a saída com o painel, linha "após tiro de meta" —,
  lateral com 3 opções, escanteio
  com zona + individual; `match.js` handsPoint: a bola fica NAS mãos no lateral e com o goleiro; `tools/bola-parada-test.mjs`,
  prints `tools/bola-parada-prints.mjs`); disputa pelo alto perto das áreas (`ai.js` pontoAereo, `match.js` doHeader com duelo
  por altura/impulsão/força; `tools/disputa-aerea-test.mjs`); dividida que vale de lado (perna sai do quadril; `match.js`
  ajustaBote; `tools/dividida-test.mjs --alvo` e `--natural --alvo`); troca automática NO PASSE do adversário e com o marcador
  batido (`human.js` autoSwitch; `tools/troca-auto-test.mjs`); intensidade enxuta (bloco estreito pela forma, meio sobe 2 m e
  ataque recua 4 m, 1º marcador arranca a 3 m; a pressão a dois nos gatilhos saiu — custava ~1 chute por partida;
  `tools/intensidade-jogo-test.mjs`); goleiro na bissetriz e IA mirando
  longe dele, chute de longe menos preciso (`tools/defesas-test.mjs`: ~67% de defesas, ~2/3 espalmadas). Equilíbrio recalibrado
  com tudo isso (versão realista entregue, 8 rodadas = 192 partidas: 2,48 gols, 10,5%, 77,1% de passe, 1,75
  impedimento; o de 24 reprova ~1 em 3 por sorteio — falta volume de ataque, ver a fila). Bola parada com o time todo
  atordoado não trava mais (`tools/cobrador-test.mjs`). `tools/fase1-test.mjs` espera a bola rolar antes de medir a
  interpolação (com falta/lateral logo no começo, ~15% das partidas, reprovava por sorteio).

### Testes (rodar antes de todo commit do futebol3d)
```bash
cd futebol3d
node tools/test-ball.mjs && node tools/sim-test.mjs 3 none && node tools/sim-test.mjs 3 home \
  && node tools/shootout-test.mjs && node tools/pen-test.mjs && node tools/offside-test.mjs \
  && node tools/tournament-test.mjs && node tools/troca-test.mjs
# Fase 1 da auditoria (navegador): node tools/fase1-test.mjs && node tools/piscada-test.mjs
# Fase 2 (Node): node tools/patinacao-test.mjs && node tools/giro-test.mjs && node tools/inclinacao-test.mjs \
#   && node tools/velocidades-test.mjs 3 && node tools/ima-test.mjs 600
# Fase 3 (Node): node tools/equilibrio-test.mjs 24 --par 4 && node tools/linha-test.mjs && node tools/espalmada-test.mjs
# Pedidos de 08/10 (Node): node tools/dividida-test.mjs 200 --alvo && node tools/dividida-test.mjs 400 --natural --alvo \
#   && node tools/troca-auto-test.mjs && node tools/intensidade-jogo-test.mjs && node tools/defesas-test.mjs 36 --par 3 \
#   && node tools/goleiro-sai-test.mjs && node tools/bola-parada-test.mjs && node tools/disputa-aerea-test.mjs \
#   && node tools/cobrador-test.mjs && node tools/conducao-org-test.mjs && node tools/tiro-de-meta-test.mjs
#   (navegador, celular: node tools/goleiro-botao-test.mjs)
# navegador (servidor: python3 -m http.server 8790 em futebol3d/):
node tools/load-check.mjs && node tools/game-shot.mjs --advance 20
```
O Chromium headless não passa pelo proxy: os testes usam `tools/cdn-route.mjs`
(cache via curl) para o jsdelivr e o Google Fonts.

## TOTAL MATCH (`legacy-total-match/`) — jogo de gestão (JS puro, sem build)
- Identidade **verde e preto, profissional, sem emoji** (pedido do dono): emoji NÃO é ícone. O
  conversor de `js/icones.js` troca qualquer emoji da interface pelo ícone (Lucide, ISC) ou tira;
  emoji só fica em conteúdo (post, comentário, chat — `MANTER`). Para mudar o mapa:
  `ferramentas/gerar-icones.py`. Ícone direto no código: `TM.ic("nome")`.
- Fonte Inter em `assets/fontes/` (OFL). Cores pelas variáveis de `:root` em `css/styles.css`
  (`--gold*` = verde da marca; `--ok/--erro/--alerta` só para estado).
- **Cenas com a cara do jogo**: recortes das capas dos modos (artes do dono, originais em
  `ferramentas/capas-originais/`) feitos por `ferramentas/gerar-cenas.py` → `b-*.jpg`, só no topo das telas
  (`js/cenas.js`, `TOPO`). **Todos os atalhos (menu "Mais modos", início da carreira, "Todas as seções") ficam
  com ícone + nome** — o dono não gostou das mini imagens neles e pediu o jeito de antes (sem emoji).
  Pôsteres: próximo jogo no início da carreira (`TM.coachUI.posterJogo`) e fim de jogo nas telas de resultado
  (`TM.ui.posterFim`).
- **Cartas do Total Ultimate** (`ultimate.js` cardEl, CSS "A CARTA (Total Match)"): estilo da referência do
  dono — moldura chanfrada e brilho na cor da raridade (Base = bronze, Elite = prata, Craque = ouro, Lenda =
  **verde**; versões especiais com cor própria), nota/nome em Barlow Condensed (`assets/fontes`, OFL), faixa com
  bandeira (`assets/bandeiras`, flag-icons MIT, `ferramentas/gerar-bandeiras.mjs`) e escudo, triângulos e marca
  TM (`assets/cartas`, `ferramentas/gerar-cartas.py`), silhueta quando o jogador não tem foto real.
- **Modo claro vale também na tela inicial** (vitrine; bloco "MENU no tema claro" no CSS). **Avisos**
  (`TM.ui.toast(msg, tipo?)`) aparecem no MEIO da tela, um por vez, com selo ok/erro/alerta — o dono não quer
  aviso escondido lá embaixo.
- **Rumo ao Estrelato — mercado** (`js/rae-mercado.js`, estado em `c.mercado`; ganchos em `rae.js`: `aposRodada`
  no fim de cada jogo, cartão "Seu futuro" no centro, travas no fim de temporada/sem clube): temporada com fim
  (`(clubes-1)*2` rodadas, 30–38) e 2 janelas (4 primeiras rodadas e meio); olheiros/rumores; empresário com
  estilo; propostas de compra/empréstimo/fim de contrato/renovação com negociação; clube pode segurar (pedir para
  sair = −15 de confiança); apresentação em 5 passos (exames, assinatura, camisa, coletiva, boas-vindas);
  trajetória. O clube mais fraco do jogo tem força ~62: a faixa de clubes alarga até ter opções.
- **Total Ultimate 2.0** (pedido do dono: "algo profissional, nível muito maior", inspirado no Ultimate Team atual):
  núcleo em `js/ultimate.js` (cartas, química, pacotes, loja, escalação, clube) + módulos que conversam pela API interna
  `TM.ut._i` e pelos eventos `TM.ut._i.on/emit` ("partida", "pacote", "venda", "compra", "dme", "item", "evolucao",
  "divisao", "nivel"): `ut-modos.js` (executor de partida, elencos CPU, Rivais com prêmios da semana, Batalhas de Elenco,
  Champions, recompensas e escolha de jogador), `ut-temporada.js` (passe de 40 níveis + objetivos diários/semanais/
  temporada/Fundamentos), `ut-dme.js` (DME por categorias, melhorias repetíveis, DME de jogador, "montar com as mais
  baratas"), `ut-draft.js`, `ut-evolucoes.js`, `ut-mercado.js` (leilão, observação, lista de transferências).
  **Química** do modelo atual: 0–3 por jogador, 33 no time; clube 2/4/7, liga 3/5/8, país 2/5/8 (Pitch Notes da EA); fora de posição = 0;
  posições alternativas fixas por jogador; Ícone/Herói entram com 3 (Ícone: 2 no país e 1 em cada liga; Herói: 2 na liga). **Nota da equipe** com a correção de quem está acima
  da média (`notaEquipe`). Escudo do clube é desenhado (forma + símbolo + sigla), sem emoji. Teste de ponta a ponta:
  `node ferramentas/testar-ultimate.mjs http://localhost:8207 <pasta>` (servidor na pasta do jogo).
- **Nada sobre nada** (pedido do dono): nenhum botão/cartão pode encostar em outro nem ficar cortado na borda, em
  celular, tablet e PC. Tela de início: celular = carrossel com vão fixo (ui.js `geo`/`poe`); >= 760 px = os 7 modos
  lado a lado (grade, `.vit-palco.grade`). Campos de escalação usam `separaCampo` (afasta cartas que encostariam);
  "fora de posição" fica DENTRO da carta (`.ut-card.fora`). Conferir com `node ferramentas/testar-sobreposicao.mjs <pasta> [rota]`
  (7 larguras; tem que dar 0).
- Antes de publicar: `python3 ferramentas/conferir-estilos.py` (botão sem estilo = visual padrão do
  navegador) e versão nova em `index.html` (`?v=NNN`) + `sw.js` (`total-match-vNNN`).
- **As copas com o logo e o nome real** (dono, 22/12, com o print: "cadê img, não pode isso"; TM v412, PR #702): o Modo Competição
  → Copas de Clubes listava uma copa por LIGA, inclusive as divisões de baixo (br2, br3, en2, it2, es2, fr2, de2), que não existem
  de verdade: o emblema gerado e nomes como "Copa" e "Copa Brasil". Agora uma copa nacional por país (a da 1ª divisão com copa
  registrada), o mesmo nome dentro e fora (`TM.comp.cupName`), o save antigo de divisão de baixo abre com o nome e o logo do país,
  a carreira numa divisão de baixo com a copa e a região do país, e o logo real (`compImg` marca `comp-real`, só na pro) com a
  plaquinha branca no hub, na tela de título e na legenda das zonas. Teste `ferramentas/testar-copas.mjs` (Node N1–N5 e `--tela`
  T0–T8, no `tm-testes.yml`); `testar-sobreposicao.mjs` aceita rota com parâmetro.
  **A copa da carreira** (PR #703, TM v413): todas as divisões do país (`competitions.js cupDivs`, pelo `DIV_DOWN`; fr e de com 16 + 16)
  e as datas pelo tamanho da chave (`cupSlots`: 10 na de 32, 8 na de 16) — com 8 fixas, em br/en/it/es a final nunca vinha; a chave
  sempre potência de 2 (Suíça e Paraguai, 12 clubes → 8: a temporada não acabava). O save no meio da temporada fica com a chave e
  ganha as datas que faltam (`completaCopa`). `testar-copas` N6–N11 e T9. Lição: chave maior pede mais datas — jogar a temporada
  inteira até a final em toda liga, ganhando e perdendo em cada fase.
  **A temporada inteira em todo modo** (PR #704, TM v414): a continental II com grupos cheios (`competitions.js cont2Size`; os EUA e o
  México tinham 8 grupos para 30 clubes e a temporada não acabava; `completaCont2` refaz o sorteio do save), a seleção numa liga
  curta (as datas dela são fixas e os dias andam com os jogos do clube: `nationNextDay` e o cartão do fim da temporada) e o campeão
  continental só na região dele. `testar-copas` N12–N16 e T10. Lição: mundo NOVO por carreira simulada (os jogadores se aposentam
  no mundo dividido e "faltava time").
- **A carreira longa** (item 150, PR #706, TM v416): assumir um clube depois do fim da temporada começa a SEGUINTE — a virada do mundo
  passa uma vez só (`competitions.js switchUserClub` → `newSeason(c, {saindo: true})`) —, também no jogo salvo (`consertaRepetida`). Toda
  saída do clube passa pelo `leaveClub`; campo novo que é do CLUBE entra na lista `DO_CLUBE`; os títulos saem só do `titulosDe`; a lista
  de seleções é a `TM.comp.selecoes()` (das 109 nacionalidades do mundo, só 73 na pro e 58 na pública têm time). Teste
  `ferramentas/testar-carreira.mjs` (`--partes N`; o TM inteiro em Node pelo `lib/tm-node.mjs`). Lições: contador por número do jogo ou por
  dia zera na virada (`zeraRelogios`); lista de jogadores que só perde gente (o elenco, a seleção) precisa de reposição — jogar 10+
  temporadas acha o que uma não acha; adversário sorteado de uma lista do mundo precisa ter time.
- **Os outros modos longos** (itens 155–158, PR #706, TM v417): quem está sem clube vira a temporada uma vez por ano (`desempregado.js
  advance`); o Rumo ao Estrelato, o Ultimate e a SAF jogados do começo ao fim em Node, recarregando a página no meio: `testar-estrelato`,
  `testar-ultimate-temporada`, `testar-clube` (o técnico de mentira em `lib/tecnico.mjs`; no CI, a matriz "modos longos" em 3 máquinas).
  Regras: prazo por dia ou por número do jogo entra no `competitions.js zeraRelogios`; o que é da temporada que acabou se confere ANTES do
  `season++` (`saf.js fechaConta`); semana, dia e temporada do Ultimate trocam só pelo `trocaPeriodo` (nunca zerar direto: o prêmio e o
  relógio que volta); o mundo envelhecido é só da carreira (`mundoDaRota`;
  tela de modo novo entra no `DE_FABRICA`: o E5 do `testar-estrelato` cobra). Lições: id só pela hora se repete no mesmo milissegundo; lista
  cortada nos N primeiros esconde o item que importa (os contratos do Ultimate); decisão sorteada ao desenhar a tela muda a cada volta.
- **As imagens da edição pro** (dono, 22/12: "cadê img, não pode isso"; 23/12: "já faz os próximos"; item 153 da FILA, PR #705, TM v415;
  as escolhas no "Depende do dono" 83): jogadores com foto 4.949 → 5.905 de 16.037, 17 estádios e 4 escudos; só Commons, só licença
  livre. O `assets/photo-index.js` é GERADO (`ferramentas/fotos/indice.mjs`: as listas por clube, metade do tamanho; a mesma
  `TM_PHOTO_INDEX`). Foto nova: `ferramentas/fotos/` (`recorte.py`, `creditos.py`, `nitidez.py`, `indice.mjs`), a linha no
  `CREDITOS-imagens.md`, as cores, o quadro e o cabelo do 3D, e o `testar-creditos` K1–K17: o autor de verdade, todo clube e todo jogador
  de nível 78 ou mais com imagem ou com o motivo no `ferramentas/dados/imagens-faltando.json`, a nitidez do rosto medida e olhada, e a
  foto recusada (`fotos-recusadas.json`) que não volta. **2ª entrega** (PR #707, TM v418): as 667 fotos antigas borradas olhadas, a busca por
  nome de 472 jogadores (só 10 fotos certas), o K17 (o título que cita outro jogador só com a conferência em `dados/fotos-dois-nomes.json`) e
  **cada jogador num clube só** (item 154: `x: "<liga>/<clube atual>"` na linha do clube em que ele não está mais, no `js/data.js`; os mesmos
  sorteios e ids; a carreira de antes abre como era, `reviveRepetidos` DEPOIS do `mundoDestaCarreira`; `testar-um-clube` U1–U8,
  `dados/homonimos.json`). Com foto 5.823 de 15.923; os rostos reais do Brasileirão, 123 (o Bruno Henrique, o Carlos Cuesta e o Luiz
  Gustavo eram de outra pessoa). Fica: ~2.770 fotos antigas por conferir contra o arquivo creditado; as idades (item 160). Lições:
  - **A P18 contra a foto do jogo** (SFace < 0,30) acha o homônimo também nas nítidas; o mesmo item em dois clubes é foto errada ou o mesmo
    jogador duas vezes; o crédito pode ser de outro arquivo com a pessoa certa: comparar a imagem.
  - **Junção de duas entregas que mexem no mundo da página**: a que põe algo no mundo vem depois da que o refaz (o repetido sumia da
    carreira antiga aberta depois de uma nova; o U8 cobra).
  - **Regravar os robôs do Leilão pede as regras 5** (a main de hoje, sem elas, decide pelos robôs novos).
  - **A P18 é da pessoa certa, o RECORTE não.** As 14 fotos erradas da 1ª versão vieram da P18 com mais de uma pessoa: o maior rosto era
    o do outro. Com dois rostos ou outro nome na página (título, legenda, categoria), olhar uma a uma; na dúvida, sem foto.
  - **Foto que já saiu volta pelo mesmo caminho** (o Oppegård, pela P18): a lista das recusadas é uma prova, não uma nota.
  - **Estar no Commons não prova a licença nem que a página ainda existe**: 22 fotos estavam com a página apagada, e captura de tela ou
    rede social na fonte é sinal de cópia.
  - **"Busca ocupada" não é "nenhum resultado"**: a página de erro guardada no cache virava zero candidatas.
  - **Estádio e jogador homônimos pegam o país errado** (o Etihad de Melbourne): conferir o país e a cidade do item.
  - **User-Agent sem o nome do jogo nem do dono**, em toda ferramenta que consulta sites.
- **A negociação de compra com concorrência** (dono, 20/12, com o print: "NÃO FAZ SENTIDO" — o vendedor fechava por € 660 mil
  com a Chapecoense oferecendo € 690 mil; TM v411, PR #700): o vendedor NUNCA fecha com você por menos que a melhor proposta viva de
  um concorrente (`js/disputa.js respostaCompra`/`melhorProposta`/`cobertura`; `coach.js renderBuy/doOffer`): com um concorrente igual
  ou acima e no pedido, ele manda cobrir (o botão "Cobrir: <o próximo valor acima NA TELA>"); o concorrente cobre de novo até o
  teto; quem não entra em leilão dá a oferta final UMA vez e cobri-la fecha; cobrir não gasta paciência; perder o jogador segue em
  1,15× o seu lance; o "Igualar pedido" leva ao valor que fecha; depois do "Fechado" os adoçantes, as parcelas e a troca travam.
  Na venda: a oferta final não sobe nem repete, "cobriu" só acima da proposta da mesa, o "Aceitar" avisa quem paga mais (a escolha
  é sua). A tela: o tipo de negócio com uma opção vira texto, o pagamento numa linha, a fala do clube sem itálico e com o nome dele;
  o seletor segmentado (`.seg-btn`) e os adoçantes ≥ 4,5:1 no tema claro em todo o TM. Teste `ferramentas/testar-negociacao.mjs`
  (Node N1–N8 e `--tela` T0–T7, no `tm-testes.yml`; o `dado` da disputa trocável); `testar-sobreposicao.mjs` com a rota `nego`.
  Fica: o empréstimo não foi revisto; a recusa do rival no `Math.random`.
- **Viverde FC** (dono, 15/10; `js/viverde.js`): time especial nas duas edições, com o elenco do dono (17 jogadores; posições
  declaradas sem perder nota — `posicoes`/`notaPos`/`todas`, lidas em `competitions.js`), no jogo rápido (seção "Especiais"
  do seletor) e na carreira (botão na entrada da Master League; entra no lugar de um clube da liga — customClub com
  `fixo: "viverde"`). Para jogar com ele: SENHA (só o SHA-256 no código; nunca escrever a senha em arquivo/commit; o aparelho
  lembra). O clube do jogo rápido fica fora das ligas, do mercado e das convocações (`especial`). Escudo provisório em
  `assets/viverde/escudo.svg` até a logo do dono chegar.
- **Partidas em 3D** (`js/tm3d.js`; dono, 09/10: o GOLAÇO vira o motor 3D do TM, tudo num jogo só; 15/10: o motor passa a
  ser o GOLAÇO NOVO, `golaco/`): o "Jogar" de toda partida do seu time (matchview com `pauseSide`;
  também a Partida de Base com ≥ 11 e o Rumo ao Estrelato titular) abre o 3D direto na TELA ANTES DO JOGO — Jogar partida ou
  Simular partida (o 3D fecha com `tm3d:sair {motivo: 'simular', titulares}` e o TM simula lance a lance com os titulares da
  tela);
  desde o item 106 (v380) a tela aparece ENQUANTO o 3D monta: o recado `tm3d:tela` tira o aviso "Abrindo o estádio 3D…", o X e o
  aviso de demora; a porta do Online 3D continua no `tm3d:pronto`. Ao sair, o quadro some da vista na hora (`fecha3d(true)`) e o
  `remove()` (o desmonte do WebGL, no mesmo fio do TM) vem depois de o TM pintar;
  a janela "Jogar em 3D / Simular" saiu no item 124 (dono, 05/11: "essa tela pré jogo é no lugar daqueles dois botões de
  jogar 3d ou simular; quando clica em jogar, já entra essa tela, e é em todos os modos"). Config → "Partidas do seu time": Tela
  antes do jogo / Sempre simular (`settings.partidasTela`; o `partidas3d` antigo é ignorado: a migração foi única). Sem WebGL 2,
  simula com um aviso por sessão. Fora do 3D: o Leilão (o gol de ouro e os pênaltis simulados), o
  Estrelato no banco o jogo todo, o "só pênaltis" das salas e a Base com < 11 (desde o PR #671 o Online de salas, o Duelo, o Estrelato que
  entra do banco e o Palpite, este para ASSISTIR, são 3D; desde o PR #672 a prorrogação e os pênaltis do mata-mata também; `ferramentas/auditar-jogavel.mjs`, no CI do TM, reprova partida do usuário sem 3D) (contrato "Ponte com o Total Match", parte "A tela no
  lugar da janela"); para ficar fora do 3D, `sem3d: true` (a Base com < 11; na Partida rápida o "Jogar" abre a tela — item 130, dono, 10/11:
  o "Simular direto" sem a tela saiu); mexeu no fluxo?
  `testar-3d` (e `--publica`). O 3D (`golaco/index.html?tm=<id>`,
  mesmo site e mesmo localStorage) recebe o pedido v2: os dois times com 18 jogadores, a vaga de cada titular na prancheta,
  os uniformes do TM (inclusive o do pré-jogo da carreira) e a identidade de cada time (`identidade`: o MESMO escudo do
  `TM.img.clubImg/nationImg` em endereço absoluto — Ultimate: `TM.ut._i.escudoSvg`, o escudo desenhado —, bandeira, liga,
  técnico, estádio com nome/capacidade/foto) e a `partida` (neutro, público, clássico, pelo `cfg.simOpts`). Devolve placar,
  gols (autor, minuto, pênalti, contra, assistência), cartões e estatísticas, aplicados no MESMO `result` — o modo segue o
  fluxo normal (desde o PR #672 o mata-mata vai no pedido e a prorrogação e os pênaltis saem do 3D: `result.mata3d`, `shootout {em3d}`; o
  Leilão segue com o gol de ouro simulado). Rumo ao Estrelato: titular joga controlando só o próprio jogador
  (`rae.js` preparaPartida/timesDaPartida; nota, gols e assistências vêm do 3D). O service worker não guarda nada de
  `golaco/` nem de `futebol3d/`. Teste de ponta a ponta: `node ferramentas/testar-3d.mjs` (como montar o site no topo do
  arquivo; `--publica` para a edição pública).
  Modos só em 3D em "Mais modos": **Pênaltis 3D** (`js/penaltis3d.js`, `jogarPenaltis`, o resultado com as cobranças) e
  **Modo Livre 3D** (`js/livre3d.js`, `jogarLivre`, treino N contra M que não conta em nada); os dois com o seletor do jogo
  rápido (Viverde em Especiais, com a senha). Testes: `ferramentas/testar-penaltis.mjs` e `ferramentas/testar-livre.mjs`.
  **Online 3D** (`js/online3d.js`, `jogarOnline`; dono, 16/10): sala privada por código/link (`?online3d=`), o anfitrião
  aceita ou recusa, cada um escolhe o SEU time, o anfitrião monta o pedido `modo: "online"`, só o anfitrião grava h2h e
  ranking, sair no meio = W.O. (fair play). Teste `ferramentas/testar-online3d.mjs [--golaco]`.
- **Físico real dos jogadores** (dono, 30/11: "o físico dos jogadores tem que ser mais real, e baseado na real e parecido";
  PR #665; `ferramentas/fisico/README.md`): os jogadores REAIS da edição pro levam a altura e o peso do Wikidata (CC0;
  P2048/P2067) — `assets/fisico.js` (`window.TM_FISICO`, 174 KB, 76 KB com gzip, um script logo depois do `photo-index.js`;
  a chave é a da foto: `"<liga>-<clube>"` + o nome pelo slug do `placeholders.js`). Cobertura (30/11): altura real em 8 602 dos
  15 884 reais (54,2%; en 94%, it 85%, es 83%, br 60%, br3 13%), peso real em 2 354 (14,8%). Achados por `ferramentas/fisico/`
  (`listar.mjs` → `buscar.py` → `gerar.py`): o QID dos créditos das fotos ou a busca por nome entre os jogadores de futebol,
  decidida pela idade (±1 ano em 1º/10/2026), o clube (P54) e a nacionalidade; precisão medida contra os QIDs conhecidos de
  99,1% a 100% por regra. Quem não tem o dado real (a edição pública inteira, os elencos gerados, o peso que falta) sorteia pela
  distribuição REAL da posição: `data.js FISICO_POS` (altura média ± dp e IMC por posição, medidos nos reais do arquivo — GOL
  189,4 ± 4,5, ZAG 186,8, CA 183,5, VOL 181,0, MC 179,0, LD/LE 178,7, MEI 177,4, ME/MD 177,0, PE/PD 176,5; IMC 22,4–23,0 ± 1,3–1,5;
  batem com o CIES e com Bongiovanni et al. 2023) + `FISICO_LIGA` (it +2,5 cm … mx −3,1). **A conta usa os MESMOS dois sorteios do
  rng do mundo** (eram `R.int(168, 196)` e `R.int(62, 92)`): o resto do mundo sai igual, número por número (o leilão, os
  atributos, as idades). Peça nova que sorteia no `generateWorld` NUNCA muda o número de chamadas ao `rng`. Fora: a base e os
  newgens da carreira (`competitions.js`, `scouting.js`: adolescentes, `Math.random`) e o Viverde (altura fixa do dono).
  Teste: `ferramentas/testar-fisico.mjs` (no job node do `tm-testes.yml`; F6 = o mundo igual à referência gravada `ferramentas/dados/mundo-ref.json`; mudou os elencos de propósito: `node
  ferramentas/testar-fisico.mjs --gravar-mundo` e dizer no PR). Refazer quando o `PRO_SQUADS` mudar: o F2 acusa as entradas órfãs.
  Lições: a API da Wikipedia (e a do Commons) dá 429 a esta máquina — o SPARQL do Wikidata responde; o nome igual não basta
  (homônimos da mesma idade): validar cada regra de casamento contra um conjunto de identidade conhecida (os QIDs dos créditos)
  antes de usar; a idade do TM às vezes não é a real (o mesmo nome no mesmo clube com 2–8 anos de diferença).
- **Modo Leilão** (dono, 14/11; plano `PLANO-LEILAO.md`, as decisões na §7, o que o código pediu de diferente na §8): "Leilão"
  (ícone `gavel`) em "Mais modos". **PR 1 (v382): o TREINO num aparelho** — você + 1 a 7 bots (nomes "Bot Arrojado",
  "Bot Paciente"…, clubes inventados, escudo desenhado do Ultimate, cores sem repetir), os jogadores da liga escolhida no
  MUNDO-BASE (`TM.data.mundoBase()`: sem Editor, clube criado nem Viverde/`especial`), 20 lotes por técnico pela cota de
  posição (dono, 15/11; eram 13: `LOTES_POR_TEC`; as salas de regras 1 e 2 seguem com 13, `lotesPorTec(regras)`; a cota não
  come a reserva de `fora`, e a Suíça A e a Paraguai A públicas ficam com 135 e 120 lotes com 7 e 8 técnicos; os robôs
  passam no lote abaixo do nível de reposição; PLANO-LEILAO.md §8 "Lotes por técnico (15/11)"), R$ 100 cada (dinheiro do
  jogo), 10 s por lote (lance com menos de 8 s volta a 8 s), +1/+5/+10 sobre o valor visto, Tudo de dois toques, outro
  valor, Passar, repescagem de 6 s e o completar de graça com os de fora; a escalação no
  campinho (só as formações em que o time cabe, troca de vagas, −1/−2); o Campeonato "em breve". Arquivos: `js/leilao.js`
  (PURO, `TM.leilao`: lotes, a máquina do lote, robôs, emparelhamento das 6 formações, escalação pelo húngaro e a
  conferência — também com o seq pulando, pelos limites da janela, e depois do fim, quando nada muda e o `f` é o completar
  refeito), `js/leilao-rede.js` (o transporte, `TM.leilaoRede`: `memoria()` com gravação no localStorage; o `firebase()` do
  PR 2 segue a mesma interface), `js/leilao-sessao.js` (`TM.leilaoSessao`, sem DOM: relógios, robôs e transações
  idempotentes; `ver()` para as telas; o relógio do treino PARA com a página escondida ou com a pessoa fora das telas da
  sala, `segurar`; recarregar volta ao mesmo lote), `js/leilao-tela.js` (rotas `leilao`, `leilao-criar`, `leilao-lote`,
  `leilao-escalacao`, `leilao-camp`; a barra de lance PRÓPRIA, fixa embaixo e à vista também em 844×390; a região ao vivo
  `#lei-vivo` no `index.html`; Wake Lock; sons curtos), o bloco LEILÃO do `css/styles.css` (tema claro incluído) e
  `TM.rng.hashStr/comSemente`. "Mais modos" com 13 atalhos: 7 + 6 a partir de 790 px (medido com a barra de rolagem do PC),
  5 + 5 + 3 de 760 a 789 e 3 + 3 + 3 + 3 + 1 no celular (mexeu na grade? `testar-online3d`, `testar-livre` e
  `testar-penaltis` conferem). Ícones novos só pelo `EXTRA` do `ferramentas/gerar-icones.py` (a `semEmoji` mora no MODELO
  do gerador: regenerar não a apaga). Testes: `ferramentas/testar-leilao.mjs` (Node, L1–L10 + R + S, ~30 s; no CI pelo
  `.github/workflows/tm-testes.yml`, com o `conferir-estilos.py`) e `testar-leilao.mjs --tela` (navegador, 38 itens: a
  grade, o treino inteiro pela tela, recarregar no meio, nada sobre nada nos 8 tamanhos — por cima, ENCOSTADO (< 2 px entre
  clicáveis) ou texto saindo do botão — com a barra fixa numa camada própria e os blocos abertos, o tema claro com contraste
  ≥ 4,5:1, as folhas modais (tela inerte, Tab preso), o foco nunca atrás da barra (scroll-padding), o que fica escrito na
  `#lei-vivo` (falas juntas, ≥ 1 s cada); ~3 min). Lições: teste de regra confere contra a conta feita no próprio teste
  (as cotas, o completar), nunca contra a função testada; a região ao vivo trocada no mesmo quadro cala a fala anterior.
  **PR 2 (v383): COM OS AMIGOS ONLINE** — a sala privada por código de 6 letras (sem I, O, 0 e 1; nasce por transação de
  null) ou pelo link `?leilao=CÓDIGO` (`app.js` → a Entrada, que entra sozinha uma vez por carga); o PEDIDO que o dono
  aceita ou recusa (tirar = recusado: não pede de novo); 2 a 8 técnicos contando os bots (os bots sempre depois das
  pessoas); a edição do dono para todos (a pública troca sozinha, a pro só com a chave); as `regras` do `leilao.js` (quem
  é da sala sempre volta, também depois de um deploy; com outras regras, só olha); o Saguão (o código atrás do olho, Copiar
  convite, Compartilhar só com `navigator.share`, o QR do Online 3D, pedidos, participantes, a configuração que zera os
  Pronto, o Meu clube com o seletor de escudo do Ultimate, o Pronto e o Começar por transação; depois do Começar, o dono
  passa o clube de quem trocou de aparelho); presença por conexão e o batimento de 5 s, que é a TESTEMUNHA da hora (toda
  decisão por prazo pela hora do servidor; o relógio de nenhum aparelho decide); as ações escalonadas (o k-ésimo presente
  espera 1,5 s × k); quem some (12 s sem batimento ou "Sair da sala") passa sozinho e não gasta; "Conferindo…" do ack
  perdido; outra aba ("Usar aqui"); a limpeza (30 min no saguão, 24 h sem atividade); as Minhas salas online; a sala
  adulterada congela ("A sala foi alterada fora das regras"). Arquivos: `leilao-rede.js` `firebase(codigo)` (a mesma
  interface da `memoria()`: a transação OUVE o caminho e espera o 1º valor do servidor antes de rodar; a `ouvir` entrega
  sempre depois e na ordem; os erros com `codigo`; `horaServidor` = o relógio monótono + a testemunha de menor ida e volta;
  `salto()`), a sessão online no `leilao-sessao.js` (`criarSala`, `entrar`, `abrir`, `conferirSalas`, `esquecer`; na sessão
  `aceitar`, `recusar`, `tirar`, `configurar`, `pronto`, `meuClube`, `comecar`, `passarClube`, `encerrar`, `assumir`,
  `reconectar`), as telas no `leilao-tela.js` (a Entrada pela conta do TM, a Criar sala `{ online: true }`, a aba Saguão, a
  faixa da sala com a rede: sem internet, Reconectando…, Atualizando…, "Servidor cheio"; ganchos de teste no topo), o
  bloco LEILÃO do `styles.css` e o bloco `.validate` OPCIONAL (`firebase/regras-leilao-validate.json` +
  `LEIA-ME-leilao.md`: o dono publica no console se quiser; as regras de hoje NÃO mudaram; não protege o lance em nome de
  outro técnico). Testes: o banco falso como o SDK compat 10.12.5 (`ferramentas/lib/banco-falso.mjs`, também o do
  `testar-online3d`; o topo diz o que ele imita e o que não; `relogioAcelerado`, com `window.__relogioPula(ms)` na página);
  o `testar-leilao.mjs` ganhou o F (a `firebase()` sobre o banco falso) e o O (o leilão online pela sessão em 2, 4 e 8
  aparelhos em Node, ~8 s; ~40 s o arquivo inteiro); `ferramentas/testar-leilao-online.mjs` (navegador: cada página um
  aparelho contra o banco falso, o relógio ×6 nas páginas e no servidor, o servidor confere CADA gravação do vivo — nenhum
  lote fecha antes do fim; lance depois do fim só até 1,5 s de jogo, o caminho da mensagem —, as pessoas por um piloto
  na página que decide como um robô e age pelos BOTÕES ou pela API; `--so dois,quatro,oito`: D1–D14 a sala e o leilão
  inteiro pela tela — criar, convite, o link, aceitar, recusar, as recusas, Pronto, Começar, a corrida, o ack perdido, o
  lance velho, recarregar pelo link e pelas Minhas salas depois do deploy, a escalação —, Q1–Q6 4 páginas + 2 bots com os
  relógios ±5 s, o pulo de +60 s, quem some, passar o clube e a queda do dono, O1–O3 8 páginas e os bytes, G0–G2 a guarda
  do Firebase de verdade e nenhum erro; ~1 + 2 + 3 min; o nada sobre nada do Saguão e do Leilão em 360×740, 844×390 e
  1280×800, escuro e claro). CI (`.github/workflows/tm-testes.yml`): o Node, o `--tela`, os casos do online e o
  `testar-online3d` (sem a senha, o Viverde sai como "pulado") em jobs paralelos; o check `tm-testes` só passa com todos.
  Rodar: `NODE_PATH=<playwright> node ferramentas/testar-leilao-online.mjs [--so telas,dois,quatro,oito] [--fator 6]`.
  Lições: a 1ª rodada da transação do SDK é com o CACHE local (`null` num caminho que ninguém ouve: aborta sem perguntar
  ao servidor) — ouvir antes; `set`/`update` cancelam as transações do mesmo lugar, de cima e de baixo; o
  teste do online com o relógio acelerado separa o que é estrito (fechar cedo) do que tem o caminho da mensagem (o lance
  tarde); a tela que só aparece num estado (o aviso de outra versão depois do Começar) só se acha pelo fluxo de verdade.
  **Revisão do PR 2** (PLANO §8, "A revisão do PR 2"): o vivo apagado congela (não recomeça o leilão); o Começar usa a
  edição DA SALA e só mantém lotes IGUAIS aos do mundo-base; quem vê a sala sumir apaga de novo pelo mesmo socket
  (`rede.varrer()`: o bate a caminho não recria a sala); o `goOffline()/goOnline()` só com o socket PRESO e nenhuma outra
  sala online do TM aberta (ele vale para o TM inteiro: o servidor rodava o `onDisconnect` da sala do Online 3D e dos
  outros modos — regressão achada); o `.validate` opcional com regras nos PAIS (apagar antes não desfaz mais as recusas);
  a conta vinculada em dois aparelhos com o bloco publicado fica sem remédio dentro da sala (PENDENTE). Telas: o nome
  antes do número, os botões do pedido pela largura da coluna, o Salvar do clube pelo `limpaClube`, o foco depois de
  Aceitar, "Sala parada", "Atualizando a sala…". Testes O7, O8 e o caso `telas` (T1–T8; um job a mais no CI). Lições:
  mexer na conexão global do SDK (goOffline) derruba as salas dos outros modos pelo `onDisconnect`; o `.validate` não
  vale para `null` — a regra que protege um nó de ser apagado mora no PAI; o Firebase devolve as chaves em outra ordem
  (comparar pelo mesmo canal, nunca o texto cru); o botão que fica apagado durante a ação perde o foco para o BODY.
  **PR 3 (v384): O CAMPEONATO** (PLANO §1.7, §1.8, §2.6, §3.1–§3.3, §3.6 só a simulação; o que mudou na §8, "Durante o
  PR 3"): todos os jogos SIMULADOS, no treino e online pelo MESMO código (a interface da rede). `js/leilao-camp.js`
  (`TM.leilaoCamp`, PURO): os 3 formatos (`mata` o padrão, com as folgas espalhadas pela chave; `pontos` turno e returno
  pelo método do círculo, 3/1/0, o desempate pontos → saldo → gols pró → confronto direto recursivo → sorteio pela
  semente → técnico; `misto` com os classificados), a vista montada SÓ dos jogos gravados (`montar`: rodadas, tabela,
  chave, o campeão, a classificação, a artilharia, o melhor time pela soma das notas), `timeDoTecnico` (os 11 nas vagas,
  a camisa pela vaga, `colors` e `escudoUT`), `simularJogo` (o motor com `semLesao` dentro de `comSemente`, realismo 3,
  mando neutro; no mata-mata empatado os 91'–120' cortados no 1º gol — o gol de ouro sem mexer no motor — e os pênaltis
  sem os expulsos), a semente `"leilao:"+código+":"+jogo+":"+trava` e a MÁQUINA de cada jogo em `jogos/{id}` (aberto →
  reservado → feito, uma transação por passo; a trava = a hora do SERVIDOR gravada ao reservar; o prazo de 2 min do jogo
  de uma pessoa contra um bot só corre com ela presente — `pausar`/`retomar`; bot × bot e, nas salas de regras 1 a 3, pessoa
  × pessoa simulados ao abrir a rodada; `proximaAcao`, `conferirJogo`; ids `r{rodada}j{k}` e `m{rodada}j{par}`). `js/engine.js`:
  a opção `semLesao` (sem ela, o motor igual à main: o C7 confere com a `ferramentas/dados/motor-ref.json`; mudança de
  propósito no motor = `--gravar-motor` e dizer no PR). A sessão: o campeonato nasce numa transação (`meta.camp`), quem
  age é escalonado com a testemunha da hora, `simular(id?)` (grava e só então responde), `simularPendentes()` (o dono),
  `partida(id)` (os times pelas escalações GRAVADAS), `ver().camp`; a escalação mudada vale no próximo jogo que não
  começou; QUEM SOME: os jogos dele esperam (o prazo parado) até ele voltar ou o dono simular os pendentes — também quando
  ninguém viu ele sumir (sozinho na sala, todos de celular travado: o bate leva a presença contínua, `ant`/`cont`/`falta`,
  e o prazo para no último bate antes do buraco); "Simular os pendentes" só nos jogos de quem NÃO está aqui (nunca o do
  dono nem o de quem está presente) e, com o dono fora há mais de 5 min, de qualquer técnico presente (motivo
  `pendentes`); a limpeza não apaga o campeonato em andamento com alguém na sala; quem sai da sala conta como bot; todo resultado simulado é recalculado UMA vez por aparelho (a conferência; qualquer diferença
  congela a sala). As telas: o Formato na Criar e no Saguão (com a duração estimada), a aba Campeonato (Seu jogo com o
  prazo e o Simular partida, a rodada com ‹ ›, a tabela, a chave, a artilharia; o "Simular os pendentes" só online e 8 s
  depois de a rodada abrir; o fim no pôster do TM), o "Ver o jogo" (rota `leilao-jogo`: o `TM.matchview.play` com o
  resultado GRAVADO e `pauseSide` null — sem a pausa, que sortearia o resto de novo —, depois a prorrogação com o gol de
  ouro e os pênaltis gravados). Fora do leilão (§3.7): `TM.ui.escudoUT` no pôster, no `crestOf` do 2D e nos pênaltis; o
  `pickColors` lê `t.colors` (o 2D do Ultimate passou a mostrar o escudo desenhado e as cores do clube); a `prorrogacao`
  com `golDeOuro`. O `.validate` opcional ganhou `jogos/$j` e `meta.camp`/`fimCamp`. Não conta no ranking nem no h2h e
  não usa Total Coins. Testes: `testar-leilao.mjs` C1–C8 (o núcleo e o motor), K (o campeonato no treino pela sessão),
  KO (online no banco falso: dois, limpeza, passar, quatro, oito; as regras opcionais em cada gravação) — ~60 s o
  arquivo inteiro; `--tela` T11–T13 (o treino até o campeão nos 3 formatos pela tela, o 2D conferido contra o gravado,
  nada sobre nada em 96 telas); `testar-leilao-online.mjs` com o campeonato nos casos: `dois` o misto com 2, `quatro` os
  pontos corridos com 6 pela tela (o Simular de cada página e o 2D só com o jogo gravado, o prazo com o relógio +5 s, a
  página que cai e volta, recarregar, o dono "Simular os pendentes", nada sobre nada no meio e no fim), `oito` o
  mata-mata com 8 e os bytes; em todo caso a história de cada jogo no servidor (uma reserva e um resultado, o prazo pela
  hora do servidor) e o G3 (as regras opcionais em cada gravação das páginas, pela `ferramentas/lib/regras-leilao.mjs`).
  Os testes acharam e corrigiram: o 2D que não abria depois do Simular (a resposta da transação antes do dado pelo
  ouvinte: a tela espera o jogo na vista e abre também se ele chega depois dos 8 s) e, com o `.validate` publicado, o
  aparelho que perdeu o clube preso em "Reconectando…" (a recusa por permissão do batimento não é queda de conexão). A
  revisão do PR 3 (PLANO §8, "A revisão do PR 3"): o prazo que corria sem ninguém presente, o dono ausente que travava e
  apagava o campeonato, o "Simular os pendentes" que pegava jogos de quem estava presente, os clubes de mesmo nome (o
  técnico junto do clube na aba e no 2D), a fala com os pênaltis, o Campo 2D (o condutor nulo depois do chute e o laço que
  não parava fora da tela; `pitch2d.js`, já na main) e o T7 instável do `--tela`; KO `sozinho`, `dormem`, `semdono`,
  `pendentes` e Q16 no `quatro`. **PR 4 (v385; PLANO §8 "Durante o PR 4")**: SÓ o jogo de uma pessoa contra um BOT
  ganha o 3D (pessoa × pessoa e bot × bot seguem simulados). O "Jogar" reserva no modo `'3d'` (a trava = o `inicio`,
  pela hora do servidor; no online, a trava lida do nó que chega pelos ouvintes — `_reservaNoServidor`: o fim da
  transação traz a estimativa do TIMESTAMP) e abre a rota `leilao-jogar` (fora das rotas da sala: o relógio do treino
  para) com o gancho `cfg.gravar(origem, dados)`/`cfg.aoAbrir` do `tm3d.js` (sem ele, nada muda nos outros modos): o
  `abriu` na 1ª tela do 3D; o fim do 3D grava ANTES do 2D (`resDo3d`; o empate do mata-mata com o gol de ouro e os
  pênaltis simulados com a semente); o "Simular partida" da tela e o 3D que nem abriu gravam o simulado; o 2D mostra só o
  gravado, sem pausa. Prazos: sem o `abriu`, 2 min → o simulado (`naoAbriu`); com ele, 2 × duração × 1,3 + 8 min → o W.O.
  de quem reservou (`wo`), por qualquer aparelho. A conferência aceita o 3D pela forma (`res3dValido`). A sala:
  `duracao3d` (3–10, padrão 4) e `dificuldade3d` (padrão Normal) na Criar e no Saguão ("Partidas em 3D"; zera os Pronto).
  Revisão do PR 4 (PLANO §8, "A revisão do PR 4"): `REGRAS` 2 (o aparelho de antes só olha as salas novas; as de regras 1
  seguem valendo, sem o Jogar: `regrasAceitas`, `_com3d`); o resultado do 3D gravado no APITO (o `tm3d.js` olha o
  `localStorage["tm3d:resultado:<id>"]` com o quadro aberto: `cfg.aoResultado`; a guarda `tm3d:guarda:<id>` contra o
  `limpaSobras`); a caixa `leilao:3d:<código>` no aparelho (o abriu, o pedido e o resultado do 3D) com que o MOTOR insiste no
  abriu e no resultado até o jogo ser decidido (`gravar3d`/`abriu` no `_acaoJogo`); a reserva sem resposta lê o nó do
  servidor; o X e a demora do TM pedem o simulado (`dados.doTM`); a vigia da `leilao-jogar` fecha o 3D se o jogo é decidido
  por outro caminho; "Aceitar o W.O. agora" (`desistir`, `desistiu: true`) e "Simular agora" (o 3D que nem abriu); a
  conferência e o `.validate` com o `por`, o `motivo` e o `inicio` iguais no abriu.
  Testes: TD (Node; TD10–TD14 da revisão), `--tela` T14 (o treino com 6 pela página de ensaio do 3D,
  `ferramentas/lib/ensaio-3d.mjs` — modos `apito` e `tardio` da revisão: o fim do 3D, o Simular da tela, o 3D fechado = W.O.,
  "Sempre simular", recarregar no meio, o "Aceitar o W.O. agora", o apito, o X depois de abrir, a vigia; nada sobre nada;
  `--so3d`), o caso `tresd`
  do `testar-leilao-online.mjs` (a outra página vê o mesmo resultado; o W.O. gravado pela outra página) e a seção 7 do
  `testar-3d.mjs` (o GOLAÇO de verdade com o time de 11 sem banco: o `golaco/` não mudou). **PR 5 (o par; PLANO §8 "Durante
  o PR 5")**: `REGRAS` 4 (aceitas 1 a 4; `REGRAS_PAR` 4, `_comPar`; o 3 são os 20 lotes por técnico, `REGRAS_20`: sem o par). `TM.online3d.confronto(o)` = a sessão de partida tirada do
  `online3d.js` (o sinal POR NÓ — `sinalRef`; o par em `leiloes/{c}/rtc/{jogo}` pelo `rede.refBruta` —, a ligação, o lobby
  técnico, o pedido, o quadro e a porta; `auto`, `partida`/`online` por cima do pedido, `rodada0`, `aoAbrir`/`aoResultado`); a
  sala do Online 3D usa a MESMA. A máquina do par (`leilao-camp.js`, só com `c.par`): `reservarPar` (o 1º Jogar; `par`,
  `vem0`/`vem1`), `entrarPar` (o 2º), `naoVeio` (2 min sem o 2º toque: W.O. de quem não veio), `marcarAbriu` (com os dois),
  `naoAbriu` (com os dois, sem abrir em 2 min ou sem resultado no prazo da partida: o simulado), `woPar` (quem saiu); o jogo de
  duas pessoas antes do toque tem o prazo de 2 min correndo com UMA delas presente (`_acaoPar`). A sessão: `jogarPar`, `par(id)`,
  `woPar`; o `simular` vale no par antes de abrir; o `desistir3d` no par = o meu W.O. A tela (`leilao-tela.js`, o controlador
  `PAR`): o lado 0 do jogo é o anfitrião; o par liga sozinho com os dois no Jogar (`olhaPar`); o fim grava o do 3D (o do apito
  1,5 s depois), o W.O. de quem saiu (`online.wo`), o simulado (dessincronia, `motivo: 'simular'`, a ligação que não dá); os
  dois aparelhos gravam (fica o primeiro); o jogo decidido por outro caminho fecha o 3D; depois o 2D do gravado (`leilao-jogo
  {rapido}`). GOLAÇO (só página; fecho 0, hashes iguais): com `online.simular` as abas do online são Pronto · Simular partida ·
  Visão tática, o bit `E_SIMULAR` 128 no byte 19 + `{tipo:'simular'}` pelo canal confiável e os dois saem com `tm3d:sair
  {motivo: 'simular'}`. Testes: `testar-leilao.mjs` PAR e KO `--caso par`; `testar-leilao-online.mjs --so par3d` (o WebRTC de
  verdade no loopback, o `ensaio-3d.mjs` no modo online; no CI); `golaco` `teste-prepartida-tela` O8 e `teste-online` O16.
  **A revisão do PR 5** (PLANO §8): o `jogarPar` escolhe entrar/reservar DENTRO da transação (os dois juntos); o `naoVeio`
  vencido com quem não tocou fora da sala ou com buraco desde o chamado = o simulado (`_viuChamado`, `naoAbriu` com um toque);
  `S.fimPar(id, trava, perdedor, motivo)`: só o `'saiu'` (o "Sair da partida") é W.O., e só com o `abriu` (o `woPar` e o `'3d'`
  do par exigem o `abriu`; a conferência, o toque do outro > `inicio` e `ts ≥ abriu`; as regras, o `vemN` pela conta de
  `ab[N]`); o prazo da partida do par + 6 min (`prazoPar`); o pedido no `aoAbrir` e o r3 do apito já na caixa; a faixa
  `.lei-chamado` + o selo da aba + o aviso a cada 25 s fora das abas; o Ver o jogo some com o par esperando; o 3D da sala
  também sem bots (só a duração). GOLAÇO (só página): `woDe` ('saiu' / nada depois do apito / 'caiu' / 'sumiu') e
  `textosQueda`, o Simular desligado depois do Pronto e o E_SIMULAR pendente até a tela abrir. Testes: KO `--caso
  revsim,revoculto,revcaiu,revforja`, PAR2 (17 adulterações), `par3d` P8–P9, `teste-online` O17, `teste-prepartida-tela`
  O8b/O8c.
  **PR 6 (as notas escondidas; PLANO §8 "Durante o PR 6")**: `REGRAS` 5 (aceitas 1 a 5, `REGRAS_OCULTAS` 5; o aparelho de antes
  só olha toda sala nova), `cfg.overall` 'mostra' | 'escondido' (`criarTreino`/`criarSala` com `overall`, `configurar({ overall })`
  só nas salas de regras 5, zera os Pronto; `leilao.js ocultasNaSala`). Os robôs pela NOTA PERCEBIDA (`notaPercebida(semente, id,
  overall)` = a nota + ⌊r × 7⌋ − 3 pelo mulberry32 do FNV-1a de "leilao:{semente}:percebida:{id}"; o `contexto({ notasOcultas })`
  guarda `ctx.ov` e o robô só usa ela — o mercado, o p80 e a ordem por nota; à mostra, o leilão bit a bit igual: L7 1 000 leilões
  igual à main; escondido, depois da revisão, 100,0% completos, preço R$ 7,56 → 7,61, sobra R$ 16,8 → 16,2, nota média do time
  74,78 → 74,42). A
  revelação: `REVELA_NOTAS` "campeonato" (a alternativa "partida": `leilao-camp.js revelados`), `ver().overall/notasOcultas/revelados`;
  a tela (`notaOcultaDe(t)`) sem a fala da nota, a Média, o "Nota N" das Vendas; o fim com "Quem comprou
  melhor" (`leilao-camp.js compraram`: a nota de cada compra contra a reta nota × preço da sala; a soma menos o gasto premiava quem
  não comprava nada; quem não comprou vai para o fim, "sem compras") e "As notas, reveladas" (a soma das notas de cada time; o
  toque abre o time com as notas). **Revisão do PR 6** (PLANO §8 "A revisão do PR 6"): escondido, o húngaro da escalação pelo
  hash da semente + o id (`leilao.js embaralhaTime`: a vaga e a camisa entregavam a ordem das notas em ~85% dos pares → ~50%) e a
  fila sorteada sem as faixas de nota (`ordem(…, semFaixas)`; à mostra tudo bit a bit igual à main); o Overall gravado com os
  lotes no Começar (`lotes.ov`; o `ctx`/`ver()` usam esse; o `cfg.overall` ou o `meta.regras` mudados depois congelam a sala,
  "overall"; nas regras opcionais o `cfg/overall` só muda no saguão e o `meta/regras` nunca); o "−1/−2" fica; o Overall no Saguão
  no mesmo lugar da Criar; no GOLAÇO o `?notasOcultas=0` não desliga o pedido. O 3D: `simOpts.notasOcultas` / o `partida` do par
  → `tm3d.js partidaDe` põe `partida.notasOcultas` → o GOLAÇO (`ajustes-partida.js notasOcultasDoPedido`, `?notasOcultas=1`) esconde
  na tela antes do jogo (`prepartida.js dadosDaPartida({notasOcultas})`: "?", a raridade grafite `r-n`, sem o GERAL) e no Editar
  time (`criarEditorTime({notasOcultas})`); o `elenco.js notaExibida` NÃO muda (é do fecho: fecho 0, hashes IGUAIS). Testes:
  `testar-leilao.mjs` NO (NO3 a fila, NO8 os pares empatados, NO9 o Overall travado; e o L7 com `--ocultas`), O1, O7 (f), PAR4,
  `--tela` T15 (`--soOcultas`: nenhuma nota em 54 telas, o fim que revela em 72, com o 667×375), `testar-leilao-online.mjs` D6f
  (o Saguão nos 8 tamanhos), `testar-3d.mjs` seção 8; golaco `teste-ponte-tm` P15, `teste-prepartida-tela` E27 e E27b,
  `teste-editor-tela` 17, `teste-pausa-tela` P14 (`--so notas`).
  **Os robôs inteligentes (dono, 30/11: "o leilão tem que melhorar, principalmente a inteligência dos bots, a quantidade de
  jogadores no time deles e o dinheiro"; PR #667, TM v392; PLANO §3.5 item 10 e §8 "Os robôs inteligentes (30/11)")**: `REGRAS`
  6 (aceitas 1 a 6, `REGRAS_ROBOS` 6): o `contexto({ regras })` escolhe os robôs (`leilao.js robosDe`: os de antes,
  `limiteRobo1`, nas salas de regras 1 a 5, intocados; os de `limiteRobo2` nas de 6) e a sessão passa as regras da sala
  (`_montaCtx`). O que os novos fazem: a demanda de cada posição pela formação de cada técnico (antes um 4-4-2 para todos), o
  valor do lote pela nota efetiva na vaga do time do PRÓPRIO robô (o −1/−2 pelo húngaro da escalação), nada no nível da
  reposição antes de 60% da fila (sai a R$ 1 no fim: ~45% dos lotes sobram), o orçamento por vaga (o dinheiro do robô por vaga
  contra o da sala, a inflação da fila, mais lance com 3 ou menos rivais comprando e, dos 35% aos 85% da fila, a parte do lote
  no plano das vagas que faltam), o teto do perfil só com muitas vagas, nunca acima do maior máximo legal dos rivais + 1, ruído
  de ±15% e saltos de lance (constantes em `ROBO2`, congeladas). Medido (`testar-leilao.mjs --so LB --robos`, 300 leilões por
  cenário, as mesmas sementes): sobra por robô R$ 16,7 → 4,2 (p90 37 → 11; com R$ 10+ parados 61% → 13%), no treino com 1 bot
  contra a pessoa esperta R$ 59 → 22 e a vantagem dela +0,53 → −0,16; compras a R$ 1 27% → 12%; −1/−2 por time 8,1 → 6,2;
  estrelas a R$ 2 ou sem dono 5,0% → 3,4% (com quem espera as estrelas do fim 18,5% → 9,6%); os 11 sempre comprados (0 de graça,
  antes e depois); a duração igual (12,8 min); nenhuma pessoa de teste (`ferramentas/lib/robos-leilao.mjs`: esperta, estrelas,
  parada, a que espera, a que sobe o preço e larga, o oráculo que sabe os limites) leva vantagem sobre os novos. Testes:
  `testar-leilao.mjs` LB (17 metas; os de antes reprovam em 13), L7 (os novos com as metas de sempre e os de antes bit a bit
  contra `ferramentas/dados/robos-ref.json`, gravada da main 929e1bd4 — `--gravar-robos` regrava, `--com-main` compara pelo git;
  o CI não tem a main). Lições: com 20 lotes por técnico o jogador do nível da reposição sai a R$ 1 na repescagem — comprá-lo
  cedo enche a vaga e deixa o dinheiro parado (o robô de antes fazia isso em 27% das compras); a força do time sozinha separa
  pouco (as notas de uma liga cabem em ~6 pontos): medir o dinheiro, a função e as estrelas; mais inflação com poucos rivais só
  adianta o gasto (o lote sem disputa sai barato de qualquer jeito); mudança nos robôs troca o leilão inteiro dos testes que
  pilotam com eles (o L10 escolhia o lance pelo valor e, com os saltos, caía num 1º lance).
  Lições: o resultado que todos veem é gravado UMA vez e ninguém recalcula para mostrar; a ação que abre uma
  tela a partir da resposta de uma transação espera o dado chegar à vista (o ouvinte entrega depois); no teste online, o
  acontecimento que depende do sorteio do calendário se procura no servidor e o piloto segura o toque até ele (sem
  deadlock: o prazo simula o jogo se ele não vier).

## LANCE A LANCE (`simulador/`) — simulador de partidas (a "bolinha")
- Canvas 2D, ES modules, **sem build e sem dependências externas**. Identidade: grafite + verde-limão.
- `js/engine.js` (motor), `teams.js`, `league.js`, `rng.js`, `commentary.js` **não podem depender de DOM** —
  rodam nos testes em Node. Motor determinístico: toda aleatoriedade pelo RNG com semente.
- Coordenadas: x = comprimento (±52,5), y = largura (±34); cada time tem `dir` ±1 (u = x·dir).
- Ao mexer no motor, rodar `node tools/stats-report.mjs 200` e comparar com a tabela do README.

### Testes (rodar antes de todo commit do simulador)
```bash
cd simulador
node tools/engine-test.mjs
# navegador (servidor: python3 -m http.server 8791 em simulador/):
node tools/ui-shot.mjs --out /tmp/lal && node tools/e2e.mjs
```

## LIFE OS (`life-os/`) — sistema operacional pessoal (privado, servidor próprio)
Pedido do dono (17/11): painel de vida "estilo Tony Stark" com 15 módulos (água, hábitos, agenda, saúde, treinos/futebol,
sono, bem-estar, estudos, alimentação, metas, finanças, projetos, IA, analytics) em 4 fases; acesso só dele (iPhone,
computador, tablet); identidade preto `#080B12`, azul-elétrico `#2563EB`, violeta `#7C3AED`, branco, cinza `#94A3B8`,
detalhes holográficos. O plano dele pode ser de um adolescente (fala em adolescência e "passar direto"): **nada de
diagnóstico, dieta restritiva, contagem obsessiva de calorias nem incentivo a excesso de exercício**; metas são dele e
ajustáveis (não recomendação médica); sequências só motivacionais (perder um dia não pune).
- **Fase 1 (Fundação) ENTREGUE** (PR #649): Central de Comando, Hydro Track, Habit Tracker,
  Life Calendar (planejamento automático + modo foco), Registrar (botão central), segurança (conta única por
  `LIFEOS_SETUP_TOKEN`, scrypt, sessões revogáveis no banco, TOTP + códigos de recuperação, limite de tentativas,
  registro de acessos), exportação JSON/CSV/ICS, PWA, Docker Compose com backup diário.
- **Fase 2 (Saúde e rotina) ENTREGUE** (PR #652; dono, 18/11: "já faz isso aqui tudo de uma vez"): Fitness Center (`/treinos`:
  musculação com fichas/sessões/cronômetro/evolução da carga, futebol por temporada, cardio, recuperação com ALERTAS de
  esforço sem descanso — regras puras em `lib/treinos.ts`), Health Center (`/saude/central`: consultas que vão para a
  agenda, vacinas, exames, medicamentos, alergias, lesões, sintomas, documentos CIFRADOS no banco por `/api/documentos`,
  emergência, diário de saúde), Sleep Lab (`/sono`: virada da meia-noite no fuso, média CIRCULAR dos horários, aula ×
  fim de semana, sono × energia), Mind Center (`/mente`: check-in, padrões de estresse, diário sempre cifrado com senha
  extra opcional — chave por scrypt, cookie `lifeos_diario` de 15 min cifrado com a chave do servidor —, respiração,
  CVV 188), Nutrition Hub (`/alimentacao`: SEM calorias), Study Center (`/estudos`: provas na agenda com checklist,
  Pomodoro, revisões espaçadas, Leitner, notas e "quanto falta", "Planejar a semana" cria tarefas da agenda) e Goals
  Center (`/metas`: etapas ou número, prazo na agenda, conquistas). O check-in do dia (`DailyCheckin`,
  `components/checkin`) é COMUM à saúde e à mente. Cada módulo entrega `CartaoPainel<Nome>`, `RegistroRapido…` +
  `dadosRegistroRapido<Nome>`, `insights<Nome>` e `exportar<Nome>` (contrato em `life-os/README.md`); o e2e carrega um
  arquivo por módulo de `tests/e2e/modulos/` (`E2E_MODULOS`, `E2E_PORTA`). Preferências por chave em
  `lib/servidor/prefs.ts` (`salvarPref` nunca apaga as outras). Lições: worktree de agente NASCE NA `main`, não no
  commit atual (avançar com `merge --ff-only` antes); link do menu para rota que ainda não existe deixa o
  pré-carregamento pendurado e o `networkidle` do e2e nunca chega — juntar as rotas antes do e2e completo.
  **Próximas (esperam o dono):** Fase 3 (Analytics, Web Push, Finance, Project Hub, IA opcional só com o que ele
  autorizar) → Fase 4 (voz, widgets, Google Calendar, cofre, diário com fotos). O mapa está em
  `life-os/src/lib/modulos.ts` (a tela "Todos os módulos").
- Técnica: Next.js 16 (App Router, `output: standalone`, `src/proxy.ts`), TypeScript estrito, Tailwind 4 (tokens no
  `globals.css` `@theme`), Prisma 7 (`prisma.config.ts`, cliente gerado em `src/generated`, driver `@prisma/adapter-pg`;
  o `db` é preguiçoso: o build roda sem banco), Recharts, lucide-react. Auth PRÓPRIA (não Auth.js: as sessões JWT do
  provedor de senha não se revogam). Regras puras e testadas em `src/lib/*.ts` (sem DOM nem banco); toda server action
  chama `exigirUsuario()`; dias pela data LOCAL do fuso do usuário (`lib/datas.ts`), horários em UTC.
- Interface: componentes à mão no estilo shadcn/ui (`components/ui.tsx`, `cliente.tsx`); toda grade leva coluna
  `grid-cols-1` (minmax(0,1fr)) — uma grade sem coluna explícita deixou um nome longo alargar a página do iPhone para 433
  px; formulários com `useActionState` usam `onReset={manterValores}` (o React 19 limpa o formulário depois da ação e a
  pessoa perdia o que digitou quando dava erro). Gráficos pela skill dataviz (azul `#3987e5` + água `#199e70`, validados
  no fundo escuro). Nada de CDN, rastreador nem IA externa (CSP só `'self'`).
- Testes (rodar antes de todo commit do LIFE OS; o CI `.github/workflows/life-os-testes.yml` roda em todo PR que mexe em
  `life-os/`): `npm run typecheck && npm test && npm run build && node tests/e2e/fluxo.mjs` (o e2e APAGA o banco
  `E2E_DATABASE_URL`, padrão `postgresql://postgres@127.0.0.1:5544/lifeos_e2e`; 61 verificações, também no celular).
  Postgres local: `/usr/lib/postgresql/16/bin` com `runuser -u postgres` (dados em `/var/tmp`, não no scratchpad). O
  Docker sobe com `dockerd &`; para construir a imagem AQUI (proxy com certificado próprio) use um Dockerfile de teste no
  scratchpad com `--build-context certs=/root/.ccr` + `NODE_EXTRA_CA_CERTS` e `--network host` — o Dockerfile real
  fica limpo. Servidores Next mudam o nome do processo para `next-server`: pare com `pkill -f next-server`.
- **Na nuvem (dono, 17/11: "cria um link e me manda")**: Railway da conta DELE (gui.drodrigues21, onde está o
  `gideon-n8n`), projeto `life-os` (Postgres + serviço `life-os`). Essa conta NÃO tem acesso ao repositório (é do
  MauricioSUprir): o serviço roda a IMAGEM `ghcr.io/mauriciosuprir/life-os:latest`, montada pelo
  `.github/workflows/life-os-imagem.yml` a cada mudança em `life-os/` na `main` (tags `latest` e o SHA do commit);
  atualizar o site = depois do workflow, `connect-service-source` do Railway MCP com a imagem
  `ghcr.io/mauriciosuprir/life-os:<sha do merge>` (a tag fixa força a imagem nova; o redeploy da `latest` pode reusar a
  que está em cache). Projeto `79b78278-…`, serviço `life-os` `1a026877-…`. O pré-deploy `sh /migrar/migrar.sh` (o migrador enxuto
  vai DENTRO da imagem do app, em `/migrar`), o healthcheck `/api/saude` e o start ficam nas configurações do serviço; o
  `life-os/railway.json` vale se um dia o serviço for ligado ao repositório (sem ele o Railway leria o `railway.json` da
  RAIZ, o do CreateFlow). Docker Hub dá 429 nesta máquina: no Dockerfile de TESTE troque a base por
  `mirror.gcr.io/library/node:22-bookworm-slim`.

## INFILTRATED (`infiltrated/`) — dedução social multiplayer (dono, 29–30/12)
Jogo original 2D visto de cima, PC + celular, servidor próprio; no GitHub Pages (`/infiltrated/`)
vai a versão só com robôs, montada pelo `infiltrated/publicar-estatico.mjs` (teste `tests/estatico.mjs`). O estado contra a especificação
(pronto × falta) está em `infiltrated/docs/ESTADO.md` e as fases em `docs/PLANO.md`: atualizar os dois a cada entrega, sem
cortar escopo em silêncio nem fingir função que não existe (no menu, "Em breve").
- **Restrições definitivas do dono**: sem funções neutras, Vidente, Hipnotizador, Mímico separado, presets de partida, voz,
  joystick, botões fixos de movimento, pay-to-win, caixas aleatórias, apostas, compra com dinheiro real nem mensagens
  privadas; sem os mapas Trem, Estádio de futebol, Estúdio de cinema e Base vulcânica. As 12 regras do Copiador e o nome não
  mudam sem consultar.
- **Identidade visual** (quadro do dono, 30/12: "quero o jogo assim, essa é a id visual"): `docs/IDENTIDADE.md`. Peça nova de
  tela usa as variáveis do `client/estilo.css`, Rajdhani em títulos e Inter em textos; personagem só pelo `client/js/arte.js`.
- Técnica: Node ≥ 22, sem build; `shared/` (regras) não usa DOM nem rede: roda no servidor e no navegador (robôs sem internet).
  O servidor nunca envia a função nem a posição que a pessoa não pode saber (`docs/MULTIPLAYER.md`). Arquivo novo do cliente
  entra na lista `BASE` do `client/sw.js`; mudou algo visível: subir a `VERSAO` do `shared/config.js` e o nome do cache no
  `sw.js`. Texto novo: linha `chave|pt|en|es` no `shared/i18n.js`.
- Testes antes de todo commit (CI `.github/workflows/infiltrated-testes.yml`): `npm test` e, com `NODE_PATH=$(npm root -g)`,
  `npm run test:navegador`, `test:robos` e `test:minijogos` (rodar em paralelo; ~1–2 min cada).
- Publicação: Render (plano grátis, `rootDir` infiltrated, `PROXY=1`, saúde em `/api/saude`), combinada para 1º de janeiro.
  Sem `DATABASE_URL` as contas somem a cada reinício; o dono autorizou (30/12) guardar num projeto do Supabase que já existe, em
  tabelas separadas, e reduzir o despertador do MindTrack (13h–22h).
