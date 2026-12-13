# Rostos reais (Etapas 5.2, 5.2c, 5.2d e o v5) — a versão de teste da edição pro do Total Match

Cada jogador da edição **pro** (a "Season Update", trancada por chave no TM) ganha o rosto dele na pele da cabeça do corpo
humano (Rocketbox `Sports_Male_02`, a UV da própria cabeça) e, desde o processo v3 (28/11), a **forma** da cabeça dele (a
largura do rosto, a mandíbula, o queixo, as maçãs, o nariz, os olhos e a boca pelos marcos 3D da foto; zero no crânio-base,
onde o cabelo 3D encaixa). A foto é a **livre mais recente e neutra** do Wikimedia Commons ou, sem ela, a própria foto do
TM quando é de frente e neutra. A textura é obra derivada da foto, então os créditos vão em `assets/rostos-reais/CREDITOS-<liga>.md`. Na edição
pública e sem o TM nada disso é baixado (`main.js ligarRostosReais`). Uma liga por PR.

## As etapas

1. **`fotos_html.py`: a foto de cada jogador.**
   - **Identidade:** o Wikidata, que o TM já guarda em `legacy-total-match/assets/CREDITOS-imagens.md`.
   - **Candidatas:** vêm da foto principal (P18), da categoria do Commons e das subcategorias dela (P373). Vêm também da
     **busca de imagens** do Commons (`Special:MediaSearch`, pela PÁGINA), com o nome do Wikidata e o nome de nascimento.
     Daqui, a API e o `upload.wikimedia.org` dão 429. As miniaturas vêm de `thumb.wikimedia.org`, pelo md5 do nome.
   - **Ordem:** da mais nova para a mais velha. Fica a 1ª que passa em três filtros:
     - (a) de frente e com o rosto **neutro**, pelo MediaPipe Face Landmarker: |yaw| ≤ 18°, pitch −12…15°, |roll| ≤ 14°,
       sorriso ≤ 0,5, boca ≤ 0,12, bico ≤ 0,4, olhos abertos, olhos a ≥ 45 px. Uma foto com sorriso aberto, boné,
       língua de fora ou cabeça inclinada deixava a expressão gravada na pele.
     - (b) a **pessoa certa**: a busca traz companheiros, técnicos e políticos. O rosto é comparado ao da foto que o TM
       já mostra pelo SFace do OpenCV Zoo, com cosseno ≥ 0,40. Na conferência deu 0,68–0,95 para a mesma pessoa e
       ≤ 0,2 para outras.
     - (c) **licença livre**: CC0, CC BY, CC BY-SA ou domínio público.
   - `FOTO_SEGUNDA=1` com `FOTO_YAW`/`FOTO_SORRISO` mais largos refaz só quem ficou sem foto.
2. **`escolher_fotos.py`: o manifesto do processo v3.** A foto de cada jogador, na ordem: a escolhida antes (o `<liga>.json`
   publicado, baixada de novo pela miniatura), a nova do `fotos_html.py` e, sem as duas, a **foto do TM** quando é de frente
   e neutra (|yaw| ≤ 21°, pitch −13…16°, |roll| ≤ 15°, boca ≤ 0,15, sorriso ≤ 0,6, bico ≤ 0,45, olhos abertos, olhos a ≥ 28 px:
   a foto do TM tem 220²). Ela já é livre (o `legacy-total-match/assets/CREDITOS-imagens.md` dá o autor, a licença e a página)
   e é a própria referência de identidade. Documento (passaporte, pedido de visto) fica de fora sempre.
3. **`molde.py`: o molde (uma vez).** A cabeça do JOGO (`cabeca_jogo.py` lê `assets/jogador/corpo.bin` como o
   `corpo-dados.js`: o espaço de repouso, x frente, y cima, z direita; nada do Blender nem do FBX):
   - os 478 marcos do MediaPipe no render de frente (ortográfico, 1024², `cabeca-rb.webp`), SIMÉTRICOS (cada marco com o
     espelho do par), levados à pele por raio (o da frente na janela de 7 × 7 px: no canto da boca o raio passava pela
     fenda dos lábios) → o ponto 3D (`Q3`) e a UV (`UVr`) de cada um. A textura usa a UV, a forma usa o ponto 3D;
   - o **crânio-base** (a forma é ZERO nele: o contrato com o cabelo 3D): o cabelo pintado na `cabeca-rb.webp` (L* < 38 acima
     das sobrancelhas e atrás das têmporas) alargado 1 cm, tudo atrás da frente da orelha (x < 0,035 m) e a 1,2 cm da
     costura do pescoço; o peso sobe numa rampa (smoothstep de 4 a 30 mm);
   - `assets/rostos-reais/forma-molde.json`: por LOD (0 e 1) os vértices que a forma mexe (`mexem`) e os do crânio-base
     (`cranio`).
4. **`processar_liga.py` → `rosto_na_cabeca.py` + `forma.py`: a textura e a forma.**
   - **Marcos:** os 468 da foto e os do molde. Os 898 triângulos da malha canônica do MediaPipe levam a foto para a UV. O
     lado escondido do rosto sai do lado visível espelhado.
   - **Portão de qualidade:** o resíduo de Procrustes dos marcos estáveis é ≤ 0,165 da distância entre os olhos.
   - **Exposição:** primeiro pela esclera, só quando ela é ≥ 12 L* mais clara que a pele (v3: senão só a cor) e no máximo
     1,4×. Depois é conferida pela PELE, com L* entre 24 e 72. O olho escuro ou apertado clareava o rosto até o branco (a
     pele escura saía clara).
   - **Tom:** a média do tom da foto com o da foto do TM (`ROSTO_FOTOS_TM`: outra foto, outra luz). Depois vai para a faixa de
     cor de pele (a* 9–24, b* 10–30, matiz 35–66°).
   - **Luz de lado (v3):** com as bochechas da foto a mais de 8 L* uma da outra (sol duro, refletor), o lado da sombra vem do
     lado da luz espelhado (pela diferença local do brilho). Era a mancha preta em volta do olho de quem tinha metade do
     rosto na sombra.
   - **Tirar a luz da foto:** a média local da pele (σ 3,5% da textura) sai — 85% do brilho, 90% da cor — e o tom fica. O
     brilho acima do tom vai a 35%. Tirar 100% deu o SFace igual e o rosto mais chapado (`ROSTO_LUZ_L`, `ROSTO_LUZ_C`,
     `ROSTO_BRILHO` e `ROSTO_ESPELHA=0` para comparar).
   - **Íris (v3):** a íris do Rocketbox era cinza-esverdeada clara (L* ~55): todo jogador tinha olho claro. Ela passa ao tom
     da foto pela metade ESCURA do disco da íris (o brilho e a esclera puxavam para o cinza), o L* entre 16 e 48; a escura de
     pouco croma fica castanha. A esclera fica 8% mais escura.
   - **Cabelo (v3):** a cor do cabelo da foto vai para o matiz dos cabelos de verdade (a* 0–18, b* 0–32; o escuro com
     pouco croma): a luz azul do estádio deixava o cabelo azulado.
   - **Cabelo, costura da UV, borda e margem:** como antes (a cor do cabelo da foto só fora do rosto; os dois lados da costura
     na média; a borda escura das ilhas refeita de dentro; 24 px de margem).
   - **A forma (`forma.py`):** os marcos 3D da foto (o x e o y da imagem e o z do MediaPipe, no referencial do jogo) alinhados
     aos do molde por Procrustes (rotação, escala única, translação); o deslocamento de cada marco a 90% (a profundidade a
     50%, 70% simétrico, ≤ 14 mm) vira um campo suave em 3D (RBF φ(r) = r com a parte afim, regularizada nos marcos) nos
     vértices das LOD0–1, vezes o peso do molde. O contorno do rosto entra só no plano da foto. Os OLHOS (a pálpebra e o
     globo) e a BOCA (os lábios e a pele a ≤ 7 mm deles) vão em bloco (semelhança; afim com a largura ±15% e a altura ±15%) e
     os marcos a < 6 mm deles saem do campo. Normais: as do repouso + a diferença das normais da malha deformada.
   - **Saída:** `<liga>/<chave>.webp` (512², WebP 86), `<liga>/<chave>.forma.bin` ('FRM1', n0, n1 em uint16 e, por vértice
     que mexe, o deslocamento em int8 de 0,125 mm e a diferença da normal em int8 ÷ 127: ~10 KB), `<liga>.json` (nome,
     pele, foto com título/data/autor/licença/página/pose/expressão/identidade/fonte e a forma: o erro do Procrustes e a
     escala dos olhos) e `CREDITOS-<liga>.md`.
4b. **O processo v4, "copia e cola" (29/11; dono: "pega uma foto do jogador, tenta fazer um copia e cola, se não conseguir,
   faz o mais próximo POSSÍVEL").** O que mudou do v3, na ordem do que mais pesava nos closes:
   - **A luz do jogo** (não é da textura: `render/humano3d.js`, o PISO DE LUZ da cabeça). De dia, o time de costas para o sol
     tinha o rosto só com o céu (~0,2 da cor e azulado): L* 9–16 no close contra 37–45 da foto. A luz difusa da cabeça não fica
     abaixo de 0,75 × o brilho do céu (luz branca). A conta: o ACES do three (`ACESFilmicToneMapping`, exposição 1) devolve a
     cor da textura com a irradiância ~0,83 (ΔL* −1, nos 127 tons de pele do índice); 0,75 deixa o rosto ao sol um pouco abaixo
     do teto. É um mínimo, não uma luz a mais; só na cabeça (some no pescoço e no cabelo do couro) e só na edição pro.
   - **A resolução**: a textura de trabalho em 2048² (era 1024²) e o RETÂNGULO DO ROSTO (`forma-molde.json` `rosto.ret`: u
     0,29–0,71, v 0,465–0,865) recortado dela em 512² à parte (`<chave>.rosto.webp`). No jogo, a cabeça em 384² (Alta) ou 128²
     (Média e Baixa) e o rosto em 512² ou 256²: ~2,4× os pixels do rosto de antes.
   - **O ruído da foto** sai antes (NL-means, a força pelo tamanho do rosto; a cor mais que o brilho).
   - **Tirar a luz da foto pela SIMETRIA** do rosto: a média local da pele se divide, pelo par espelhado de cada ponto na UV, em
     a parte assimétrica (a luz de lado: sai 85% do brilho e 90% da cor, como antes) e a simétrica (o sombreado que dá a forma
     do nariz, das órbitas e das maçãs, e o tom real: sai só 30% do brilho e 50% da cor). O brilho só é comprimido acima de 12
     L* da pele em volta, à metade. `ROSTO_LUZ_LS`, `ROSTO_LUZ_CS`, `ROSTO_BRILHO`, `ROSTO_BRILHO_LIM` para comparar (o v3:
     0,85, 0,9, 0,35 e −1).
   - **O tom é o da própria foto** (`ROSTO_TOM_TM`: o peso da foto do TM; v3 0,5, v4 0).
   - **O cabelo na testa sai**: onde o segmentador vê cabelo (ou o que fica ≥ 14 L* abaixo da pele em volta) no polígono da
     testa e na glabela, a pele vem da pele limpa da própria testa (Telea). Era o "V" escuro do cacho molhado do Gustavo Gómez.
   - **As fendas finas** (a boca e as pálpebras) não são borda de ilha: em 2048 elas abriam e o inpaint da margem borrava os
     lábios.
   - **A foto**: a nitidez do rosto (a variância do Laplaciano com os olhos a 64 px) vai para o índice (`foto.qualidade`). A do
     Emiliano Martínez (a coletiva, tremida, a mão no queixo: nitidez 97) foi trocada pela do treino de ago/2025 da mesma
     categoria do Commons (324). O `fotos_html.py` escolhe pela data; as que estão abaixo da nitidez 60 ficam listadas para uma
     busca nova (o Commons dá 429 daqui: as páginas pela `WebFetch`, as miniaturas por `thumb.wikimedia.org`).
   - **O detector de manchas** (`tools/lib/manchas-rosto.mjs`, a conta usada pelo `teste-corpo-tela` C20): na testa e nas
     maçãs do molde (`rosto.testa`, `rosto.macas`), o que fica ≥ 18 L* abaixo da média local, junto, em ≥ 0,6% da região.
4c. **O processo v5, as manchas e as cores (30/11; dono: "nas faces dos jogadores, tem algumas manchas ... as cores e rostos tem que
   ser iguais, capriche").** As manchas eram da TEXTURA (a medida no próprio arquivo e nos closes do jogo concordam), de quatro
   tipos, e cada um tinha a sua causa:
   - Os 127 (antes → depois): manchas v2 na textura (C34) mediana 3,11 → 2,76%, p90 9,38 → 7,81%; só a cor (a medida em Python)
     mediana 0,48 → 0,19%, p90 4,2 → 2,8%; nos closes do jogo 8,35 → 7,38% (só a cor 1,77 → 1,51%); a cor rosto × corpo (C35) ΔE00
     2,91 → 0,57 (pior 8,64 → 1,13); o pescoço da cabeça × o corpo 5,18 → 0,47; SFace PAREADO (cada um contra ele mesmo) no render
     −0,001 (IC95 −0,003 a +0,001; a mediana 0,405 → 0,402, a confusão 36 → 33) e no jogo −0,001 (IC95 −0,003 a +0,002; a mediana
     0,462 → 0,460, a confusão 21 → 22 de 127).
   - **O lado errado no espelho:** no rosto virado, a malha do lado escondido passa da silhueta e cai no fundo; a luz de lado
     escolhia o lado claro e a GRAMA (clara) ganhava — a mancha verde na bochecha do Danilo Pereira; a borda dura do `a` virava a
     linha escura ao lado do nariz (o Walter Kannemann). Agora cada ponto da foto vale pelo segmentador (pele 1, cabelo 0,35, o
     resto 0) × a cor perto do tom da pele, o lado que é pele ganha e a mistura é suavizada (`ROSTO_V5_ESPELHO`).
   - **O que ficava longe do tom não era corrigido:** o 6a (a luz pela média local) só pesava os pixels "perto do tom"; o reflexo
     estourado nas maçãs e no nariz, a bochecha vermelha, a sombra funda ficavam como estavam. O 6a' leva a pele à referência
     local ROBUSTA (repesada contra o que fica longe; Retinex, Land e McCann 1971) pelo JOELHO: a referência até +7 L* igual
     (além, comprimida; o ESCURO dela fica) e a COR até 2,5 (a pele de verdade: testa × bochecha ΔE*ab 1–4, Xiao et al. 2017), também a cor da faixa
     do meio (σ 2,5% da distância entre os olhos) e o grão de cor (`ROSTO_V5_TETO`, `ROSTO_V5_FAIXAS`, `ROSTO_V5_JOELHOS`). Fora:
     os olhos com as pálpebras, as sobrancelhas, a boca, as narinas e a BARBA (abaixo da linha da orelha à base do nariz, o
     escuro e a cor do que é bem mais escuro).
   - **A semelhança manda no quanto** (medido parte a parte, cada uma desligada; 26 rostos e os 8 que mais perdiam): comprimir
     também o BRILHO da pele (a faixa do meio e a fina) tirava as manchas TODAS e a semelhança junto — desde o zero, SFace 0,403
     → 0,332 no render e 0,461 → 0,339 no jogo; com joelhos de 7 a 10 L*, ainda −0,02 a −0,04 nos de barba e de pele escura (o
     bigode fino, a barba rala, a sobrancelha e o sombreado das órbitas são o rosto da pessoa); levar o rosto ao tom da foto
     −0,027 e levar a cabeça toda ao tom do rosto −0,019; o teto do ESCURO da referência (a sombra funda da órbita, do nariz e da
     barba) em 10 L* custava −0,003 nos 127 e −0,03 nos 8 que mais perdiam (em 12, 16 e 20 L* ainda −0,03 a −0,02): saiu. Ficaram
     o teto do claro, a cor e o espelho. O brilho da pele com mancha é da FOTO (a luz dura de cima, o flash, a foto pequena): a
     troca de foto, não o processo.
   - **A cor:** o rosto saía até 10 L* mais claro que o corpo (o corpo ia ao tom da foto; a luz de lado espelha o lado claro e o
     6a guarda o sombreado). Agora o CORPO vai ao tom do ROSTO: a mediana da pele de cima do rosto na textura (`tom_pele.py
     regiao_cor`) vira o `pele` do índice (`rosto.json` `tom_lab_pele`), e o PESCOÇO da cabeça (o Rocketbox tem o pescoço ~6 L*
     mais escuro que as bochechas) vai a ele na costura com o corpo (`pescoco.py`) (`ROSTO_V5_TOM`). O tom da foto (`tf`: a
     cabeça fora do rosto) com luz fria vai para ~55° de matiz (`ROSTO_V5_MATIZ`); o matiz do ROSTO continua o da foto (o Jhon
     Arias segue rosado-acinzentado: levar o rosto ao tom custava a semelhança). `ROSTO_V5=0` refaz o v4 (o SFace igual ao da
     árvore).
   - **A medida das manchas v2** (`tools/lib/manchas-rosto.mjs` `manchasRosto2`, o `teste-corpo-tela` C34; os marcos do molde que
     ela usa em `forma-molde.json` `rosto.marcos`, gravados pelo `molde.py`): na pele LISA do retângulo do rosto (o oval sem olhos e a borda deles até 9%, sobrancelhas, boca e o
     nariz inteiro), o L*a*b* suavizado (σ 1,2% da distância entre os olhos), a referência local robusta (σ 12%) e mancha = ΔE*ab
     > 8 em pedaço ≥ 4 mm; embaixo da base do nariz só o claro e a cor que se afastam também do tom de cima. E a cor: `corDaPele`
     (a mediana da pele de cima) × o `pele` do índice em ΔE00 (C35).
   - **As cores das fotos de quem não tem rosto real** (`cores_fotos.py`): a pele (a mesma conta do tom, `tom_pele.py`) e o cabelo
     de cada foto do TM (`legacy-total-match/assets/jogadores`), offline, em `legacy-total-match/assets/cores-jogadores.json`; o
     `tm3d.js` (`aparencia`) põe a pele e o cabelo da foto no `look` (`skinFoto`, `hairFoto`) e o 3D pinta o corpo e a cabeça com
     ela (`render/cabelos-dados.js peleDoLook`).
   - O resto das manchas é a FOTO (a luz dura de cima, o flash, o rosto pequeno): o Pablo Maia, o Lucas Ramon, o Neto Moura.
4d. **As fotos melhores (01/12; dono: "o caminho é buscar fotos melhores desses jogadores"; item 135).** O brilho com mancha que o
   v5 deixou é da FOTO; a troca é de foto, escolhida pela MEDIDA, não pela data:
   - **`fotos_candidatas.py`: todas as candidatas boas** de cada jogador (o `fotos_html.py` fica com a 1ª, a mais nova), com as
     mesmas regras e o mesmo caminho. O que mudou na leitura da foto: o rosto PEQUENO da foto de jogo (o detector do Face
     Landmarker é o de perto: na foto de 1280 com o rosto de ~60 px ele não acha nada) vai pelo YuNet — o rosto que mais parece o
     jogador é recortado (3,2× a caixa) e o recorte vai ao MediaPipe —; a identidade sai do recorte em volta do rosto avaliado
     (antes, o maior rosto da foto inteira); só as miniaturas de 1280 e menores (a de 2560 que não está pronta dá 429 da geração
     de miniatura: era o 429 "frequente"); cada pedido num cache em disco (rodar de novo não pede nada outra vez).
   - **O Wikidata pela página** (`commons_paginas.py entidade_html`): o `Special:EntityData` passou a dar 429 daqui; a página da
     entidade responde e dá o rótulo, P18, P373, P1477, P106 e P641. O `fotos_html.py` usa o mesmo.
   - **O autor do modelo Creator** (`commons_paginas.py autor_da_celula`): o modelo põe um `<style>` dentro da célula "Author" e o
     crédito virava o CSS (o Vitinho e o Vitor Bueno nos créditos até 01/12).
   - **`avaliar_candidatas.py`: a escolha.** Cada candidata pelo `processar_liga.py` num manifesto de 1 jogador (o mesmo código dá
     os mesmos bytes da rodada da liga inteira: conferido no Pablo Maia) e medida como o jogo mede: as manchas v2 e a cor (a conta
     do `teste-corpo-tela` C34/C35, no Node), o SFace do render × a foto do TM (`avaliar_sface.py`) e a nitidez da foto. TROCA =
     manchas v2 menores, SFace ≥ o de hoje − 0,005 e nitidez ≥ 60 (a foto BORRADA "tira" as manchas da medida junto com o rosto:
     o Braithwaite de 2020, nitidez 31, ia de 12,5% a 3,0% com o SFace igual e os olhos borrados); ROSTO NOVO = nitidez ≥ 60,
     manchas ≤ 8%, SFace ≥ 0,25 (o p10 dos 127) e o 1º lugar na galeria (a nitidez sobe com o grão da foto pequena: o Luiz Gustavo de 2018 saía o 9º), a de maior SFace, e depois olhar a textura e o close (o Fagner de 2022, de cabeça baixa: as órbitas pretas). Nos dois, o C20 (a mancha escura na testa e nas maçãs da
     textura da cabeça) tem de ficar em zero: a foto do Thomazella de 2019 tirava as manchas v2 (10,1 → 3,6%) e subia o SFace
     (0,237 → 0,331), mas a barba alta na bochecha virava mancha na maçã direita (2,9%).
   - **A medida no jogo confere** (`closes-jogo.mjs` + `medir_jogo.py`, o antes e o depois na MESMA rodada: o close do goleiro
     muda de um processo para outro — o Weverton deu 0,317 e 0,376 com a mesma textura): a troca que desce no jogo fica de fora
     (a mesma foto do Arrascaeta em resolução maior: 0,429 → 0,446 no render e 0,527 → 0,508 no jogo).
   - **A mesma foto em resolução maior**: 16 rostos saíam da foto do TM (220², olhos a 34–77 px). A mesma foto do Commons pela
     miniatura de 1280 (olhos a 140–360 px) passa pela mesma régua; a pose e a expressão são medidas de novo na foto grande (o
     bico do Lucas Ramon e do Neto Moura passa de 0,45 nela: fica a de antes).
   - **O resultado de 01/12** (o item 135): dos 15 piores, 2 trocados (o Anthony Valencia e o Weverton, fotos de jun/2026) e,
     dos 16 da foto do TM, 3 com a mesma foto grande (o Jhon Arias, o Luiz Gustavo e o Adson); rosto novo nenhum: dos 148 sem
     rosto, 11 com a busca inteira (2 candidatas, recusadas) e todos com a própria foto do TM grande (2 passam nos limites da
     foto do TM, recusadas olhando: os olhos borrados do JPEG antigo e a nitidez 34). As fotos de jogo do Commons saem quase
     todas de lado, de cima ou com a boca aberta: em 148 fotos do TM grandes, yaw 71, pitch 48, sorriso 28, boca 22.
4e. **As outras ligas (02/12–10/12; item 54: "os rostos reais das outras ligas na pro, uma liga por PR"; a 1ª: a Premier League,
   `en`).** O processo é o mesmo do br (v5, a escolha pela medida do 4d); o que muda numa liga NOVA:
   - **A 1ª passada é a foto do TM em resolução maior** (`fotos_candidatas.py` com `BUSCA_SO_TM=1`: só o arquivo do Commons que o
     TM já mostra — o mesmo jogador por construção, a licença lida na página —, pela miniatura de 1280 e, sem ela, a própria foto
     de 220²), pela régua da foto do TM (`neutra_tm`: |yaw| ≤ 21°, pitch −13…16°, |roll| ≤ 15°, boca ≤ 0,15, sorriso ≤ 0,6, bico
     ≤ 0,45, olhos abertos; os olhos a ≥ 45 px na grande e ≥ 28 px na de 220²). ~1,5 pedido por jogador: na en, 445 jogadores em
     ~25 min, 130 com candidata (102 pela grande, 28 pela de 220²).
   - **A 2ª passada é a busca inteira** (o Wikidata, a categoria, a busca de imagens; `BUSCA_TM=1`, `BUSCA_N=20`, `BUSCA_OK=3`)
     para quem ficou sem candidata, os clubes alternados (todo clube anda junto), num laço que retoma depois dos 429 (o cache em
     disco guarda tudo). Na en: 291 de 315 vistos (o resto fica para o próximo PR), 82 com candidata (130 candidatas).
   - **A identidade da PRÓPRIA foto do TM** (`identidade_tm.py`): ela é a referência de todo o processo, então a foto do TM de
     outra pessoa passa em tudo. A foto principal do item do Wikidata (P18) contra a do TM (o mesmo arquivo em 311 de 444; nas
     outras, o SFace entre as duas; abaixo de 0,25, olhadas lado a lado) e as fotos parecidas demais entre jogadores diferentes
     (`--pares`). Na en eram QUATRO fotos erradas, tiradas do TM: o Shea Charles (o general "Charles W. Shea"), o Ao Tanaka (o
     recorte do Wilfried Gnonto), o Charly Alcaraz (o tenista Carlos Alcaraz) e o Mathias Jensen (um homônimo do Brøndby). A do
     Shea Charles passava em todos os filtros da 1ª passada.
   - **A escolha** (`avaliar_candidatas.py --liga en`): a régua do ROSTO NOVO do 4d (nitidez ≥ 60, manchas v2 ≤ 8%, SFace ≥ 0,25,
     o 1º lugar na galeria DA LIGA, o C20 em zero) e, depois, OLHAR a folha das escolhidas (`folha_escolhidas.py`: a foto do TM |
     a candidata | o rosto na textura). Na en a folha recusou 6 que passavam na régua: o sorriso com os dentes (o Altay Bayındır),
     as órbitas pretas da foto escura (o Matt Targett), o meio rosto desencontrado da foto pequena (o Mohamed-Ali Cho), a sombra
     dura ao lado do nariz (o David Brooks), as faixas escuras nos olhos (o Daniel James) e o rosto borrado (o 2º Omar Marmoush).
   - **A liga no jogo**: `main.js LIGAS_ROSTOS` (o `teste-rostos-reais`, o `teste-cabelos` A5 e o `teste-corpo-tela` C20/C34/C35
     leem a lista de lá); a textura de cada chave vem da pasta da liga dela (`humano3d.js definirRostos(indice, base, pastaDe)`:
     antes TODA chave era pedida na pasta do br); a chave sai primeiro da FOTO do pedido (`p.foto`, `assets/jogadores/<chave>.jpg`:
     o transferido leva a foto do clube de origem) e depois do clube e do nome. `MIN_ROSTOS` no `teste-rostos-reais` (F7).
   - **O cabelo da liga** (`tools/humano/cabelos_fotos.py` com as folhas de contato e a curadoria
     `tools/humano/cabelos-curadoria-<liga>.json`, todas as fotos da liga olhadas): `assets/rostos-reais/<liga>-cabelo.json`.
   - **O ambiente de 10/12**: mediapipe 1.2.3 e opencv 5.1 (o molde refeito saiu IGUAL ao publicado, byte a byte no json).
   - **A La Liga (`es`, 11/12; a 2ª liga).** 77 rostos de 255 fotos do TM (as 271 menos as 16 de outras pessoas, tiradas do
     TM): 62 da 1ª passada e 15 da busca inteira (com a categoria) e da 2ª volta de 40 candidatas. A folha recusou 19 que passavam
     na régua (9 da 1ª passada e 10 da busca: o sorriso com os dentes, as órbitas pretas, as faixas escuras nos olhos, a sombra da
     rede no rosto, a sombra dura ao lado do nariz, a foto escura, a foto em preto e branco, o nariz machucado). No render, SFace
     0,072 (a cabeça genérica) → 0,430, ≥ 0,40 0% → 73%, confusão 254/255 → 0/77; no jogo, 0,510 (os 15 de outra foto: 0,495),
     confusão 0. Manchas v2 mediana 2,04% e p90 4,74%; C35 mediana 0,55. O cabelo das 255 fotos olhado (159 mudados).
   - **A L7 da en** (os 24 que a busca de 02/12 não viu, 11/12): 3 rostos novos (o Pedro Porro, o Virgil van Dijk e o Thomas
     Meunier; a folha recusou o Reinildo, borrado, e o Tom Heaton, as órbitas pretas). A en com 119; os 116 de antes saíram com os
     mesmos bytes.
   - **A busca inteira da en de novo, com a categoria** (11/12; os 301 sem rosto e com crédito): 108 com candidata (a de 02/12,
     sem a categoria: 82 de 291), 24 passaram na régua (1 na 2ª volta de 40) e a folha aceitou 8 (o Kai Havertz, o António
     Silva, o Sindre Walle Egeli, o Rúben Dias, o Benjamin Šeško, o Liam Delap, o Dominic Solanke e o Rodrigo Bentancur). Das 16
     recusadas, 6 eram as MESMAS fotos recusadas em 02/12 (o Altay Bayındır, o Daniel James, o Matt Targett, o Mohamed-Ali Cho, o David Brooks, o Omar
     Marmoush do Tottenham): a busca seguinte de uma liga passa as recusadas no `BUSCA_EXCLUI`. A en com 127.
   - **A foto do TM SEM a P18 é a mais perigosa.** Na es, 16 das 271 fotos do TM eram de outras pessoas, e 11 delas eram de
     jogadores sem a P18 no Wikidata (13 sem P18 no total): a conferência da P18 não diz nada nesses casos. A foto sem P18 se
     confere pela PÁGINA do arquivo (a descrição, as categorias e o item do Wikidata da categoria: o Oriol Rey era o jogador de
     handebol, o Javi Hernández o do Cracovia de 2018, o Joaquín Muñoz o chileno do Audax Italiano, o Alfonso Herrero o Míchel do
     Guangzhou R&F) e pela idade (a do `data.js` do TM × a data de nascimento do item do Wikidata dos créditos; o Nacho Pérez tem
     18 anos e a foto era de 2011). As fotos com o rosto parecido demais entre dois jogadores (`identidade_tm.py --pares`) pegaram
     a do Miguel Rodríguez no lugar da do Iván Villar. Olhar as folhas do cabelo (todas as fotos da liga) também pega o óbvio: o
     fuzileiro naval, o ciclista, a foto de 1947, o jogador de beisebol de 1955.
   - **A busca inteira lê a categoria de novo** (11/12): a página do Wikidata passou a mostrar a categoria do Commons (P373) como
     texto, sem o link que o `commons_paginas.py` procurava, e a busca inteira de 02/12 não leu a categoria de NINGUÉM (0 de 315 na
     en: só a P18 e a busca de imagens). Com a categoria, a fila de um jogador famoso tem 150+ arquivos, quase todos fotos do jogo
     com vários jogadores; por isso a fila põe na frente o título com o nome dele e sem outra pessoa ("Sander Berge 09052026", não
     "Dan Burn and Sander Berge 07112026"), e a data dd-mm-aaaa do nome entra (ia para o fim, sem data). E uma 2ª volta com
     `BUSCA_N=40` para quem ficou sem candidata nas 20 primeiras (o cache da 1ª: só as novas são pedidas).
   - **A foto do TM de 220² respeita o `BUSCA_EXCLUI`** (11/12): a foto do TM recusada na folha voltava pela de 220² na busca
     seguinte (o Rodrigo Mendoza, o Matías Dituro e o Abde Ezzalzouli).
   - **O manifesto guarda caminhos absolutos**: a foto do TM de 220² aponta para a worktree em que a liga foi feita. Com a worktree
     apagada, o `processar_liga.py` pula calado quem não acha o arquivo (17 da en na 1ª rodada de 11/12): conferir o "fim: N
     rostos" contra o manifesto, e trocar o caminho antes de refazer.
   - **A licença dupla**: o GFDL com o CC BY-SA na mesma página (o Raúl Moro, o Orel Mangala) vai aos créditos como o CC BY-SA.
     Ainda à mão: o `processar_liga.py` escreve a 1ª licença da página (o Marc-Oliver Kempf, na it, saiu "GFDL"; corrigido no índice
     e nos créditos).
   - **A Serie A (`it`, 11/12; a 3ª das outras ligas).** 60 rostos de 286 fotos do TM (as 291 menos as 5 de outras pessoas, tiradas
     do TM):
     - 49 da 1ª passada: 90 com candidata (70 pela grande, 20 pela de 220²), 68 passaram na régua e a folha recusou 18;
     - 11 da busca inteira com a categoria e da 2ª volta de 40: 55 jogadores com candidata (70 candidatas), 19 passaram na régua e a
       folha recusou 7;
     - depois da folha saíram mais 2: o Yann Bisseck (a forma esticava 2 triângulos da pele 2,6×: o F4 do `teste-rostos-reais`, que a
       escolha não confere) e o Djibril Sow (o tom lavado que a folha deixou passar; o 8º da galeria no jogo).
     No render, SFace 0,074 (a cabeça genérica) → 0,423, ≥ 0,40 0% → 62%, confusão 285/286 → 0/60; no jogo, 0,502 (os 11 de outra
     foto: 0,364), confusão 2/60 (o Kevin De Bruyne 2º por 0,002 e o Jay Idzes 3º, os dois da busca). Manchas v2 mediana 2,13% e p90
     4,53%; C35 mediana 0,51; C20 zero; a pasta `it` com 2,75 MB. O cabelo das 286 fotos olhado (175 mudados).
   - **As 5 fotos erradas da it** (a P18 igual à foto do TM em 230 de 291; 6 sem P18, e 4 DELAS eram de outra pessoa): o Billy
     Gilmour (o jogador de hóquei do Ottawa Hockey Club; SFace 0,057 contra a P18), o Rodrigo Mora (o uruguaio do Peñarol, de 2012),
     o Luis Milla (o pai: a categoria do Commons é a do nascido em 1966), o Thomas Kristensen (o jogador de handebol) e o João Mário
     (o do Benfica, nascido em 1993). Nos homônimos da MESMA profissão a idade não ajuda — o item do Wikidata é o certo e a foto não:
     só a página do arquivo (a descrição, a categoria, a data) separa.
   - **O original do recorte é a mesma foto** (11/12): a foto recusada "X (cropped).jpg" voltava na busca inteira como "X.jpg" (o Koni
     De Winter, o Ché Adams e o Scamacca, recusados de novo na folha). O `BUSCA_EXCLUI` vale também sem o "(cropped…)"
     (`fotos_candidatas.py sem_recorte`), e os outros recortes do mesmo original junto.
   - **O tom lavado** (o rosto da textura bem mais claro que a foto, na pele média ou escura: o Curtis Jones, o Pierre Kalulu e o
     Djibril Sow) só aparece olhando a folha ou no jogo: a régua não compara o tom da textura com a foto do TM (o C35 é o rosto × o
     corpo, os dois tirados da textura).
   - **A Bundesliga (`de`, 11/12; a 4ª das outras ligas).** 49 rostos de 275 fotos do TM (as 282 menos as 7 de outras pessoas,
     tiradas do TM), em 17 dos 18 clubes (o Elversberg sem nenhum):
     - 37 da 1ª passada: 99 com candidata (85 pela grande, 16 pela de 220², antes de tirar as erradas: 101), 76 passaram na régua e
       a folha recusou 39; das 37, só o Götze vem da de 220²;
     - 12 da busca inteira com a categoria e da 2ª volta de 40: 62 jogadores com candidata (89 candidatas), 28 passaram na régua e a
       folha recusou 14;
     - depois da rodada saíram mais 2, olhando os closes do jogo: o Jonathan Tah (o tom lavado, que a folha deixou passar) e o Manuel
       Neuer (a foto na sombra, a pele L* 48: o rosto escuro no jogo e o 2º da galeria).
     No render, SFace 0,075 (a cabeça genérica) → 0,456, ≥ 0,40 0% → 84%, confusão 274/275 → 0/49; no jogo, 0,506 (os 12 de outra
     foto: 0,475; os 37 da foto do TM: 0,524), confusão 2/49 (o Willi Orbán 2º por 0,006 e o Arthur por 0,016). Manchas v2 mediana
     1,63% e p90 4,24%; C35 mediana 0,64; C20 zero; a pasta `de` com 2,26 MB. O cabelo das 275 fotos olhado (186 penteados mudados) e
     13 cores trocadas.
   - **As 7 fotos erradas da de** (todas as 282 com P18; a P18 igual à foto do TM em 208): três RECORTES de uma foto com dois
     jogadores que pegaram o outro (o Vladimír Coufal era o Hamad Al-Qallaf, do Kuwait; o Bilal El Khannouss, o Danilo; o Derrick
     Köhn, o Nicolas Feldhahn), dois homônimos de OUTRA profissão (o Sven Michel era o jogador de curling suíço; o Moussa Sylla, um
     ator francês) e dois da MESMA (o Marin Ljubičić de 1988 e o Hiroki Ito de 1978). As 7 tinham o SFace contra a P18 abaixo de 0,16,
     e a página do arquivo (a descrição e a categoria) confirmou cada uma. O título que cita dois jogadores ("Hamad Al Qallaf,
     Vladimír Coufal …(cropped)") é o sinal: o recorte pode ser do outro.
   - **O olhar de lado** (a íris longe do meio do olho na foto) fica gravado na pele e passa na régua: no jogo o olho parece torto. A
     folha da de recusou 10 por isso (o Stanišić, o Alexander Meyer, o Ryerson, o Stöger, o Matanović, o Ginter, o Undav, o Scally, o
     Olise e o Harry Kane; os quatro primeiros entraram com outra foto da busca); o leve (o Aouchiche, o Götze) ficou.
   - **O cabelo também se confere no jogo.** Os dreads da biblioteca são longos: as tranças nagô rentes (o Tillman, o Agyekum) ficam
     no degradê e os twists curtos (o Tapsoba, o Danny da Costa, o Nkunku, o Junior Adamu) no curto cacheado. A cor do cabelo rente
     pega o fundo claro ou a pele (o Sheraldo Becker saía grisalho): a curadoria troca a cor (`cor`), como no br.
   - **A licença dupla na busca** (11/12): com o GFDL e uma CC na mesma página ("License migration redundant"), o
     `fotos_candidatas.py` passa a escrever a CC (o Götze, o Silas e o Stöger da de; o Kempf da it tinha sido corrigido à mão).
   - **A Liga Portugal (`pt`, 11/12; a 5ª das outras ligas).** 11 rostos de 104 fotos do TM (as 110 menos as 6 de outras pessoas,
     tiradas do TM), em 8 dos 18 clubes. A liga é pequena no TM e quase sem foto livre boa:
     - 8 da 1ª passada: 33 com candidata (25 pela grande, 8 pela de 220²; 31 depois de tirar as erradas), 21 passaram na régua e a
       folha recusou 12; nenhuma das 8 vem da de 220²;
     - 3 da busca inteira com a categoria (95 jogadores procurados: 18 com candidata, 29 candidatas; 7 passaram na régua e a folha
       recusou 4); a 2ª volta de 40 (91 procurados) achou 1 candidata nova, que a régua recusou;
     - depois da rodada saiu o Seko Fofana, olhando o close do jogo: careca e de pele escura, o crânio e a testa saíam bem mais claros
       que o rosto (o tom lavado na cabeça, que a folha da textura não mostra).
     No render, SFace 0,059 (a cabeça genérica) → 0,433, ≥ 0,40 0% → 91%, confusão 103/104 → 0/11; no jogo, 0,510 (os 3 de outra foto:
     0,510; os 8 da foto do TM: 0,490), confusão 0/11. Manchas v2 mediana 1,31% e p90 2,99%; C35 mediana 0,50; C20 zero; a pasta
     `pt` com 0,53 MB. O cabelo das 104 fotos olhado (60 penteados mudados) e 7 cores trocadas.
   - **As 6 fotos erradas da pt** (102 com P18, a P18 igual à foto do TM em 72; 8 SEM P18, e 5 DELAS eram de outra pessoa): o Kevin
     Prieto (um soldado do Exército dos EUA, praticante de taekwondo), o Pedro Pacheco (um dirigente chileno da revista Los Sports, de
     1924), o Victor Andersson (um jogador de floorball, numa foto de 2013), o Diego Rodrigues (o Diego Rigonato, brasileiro de 1988,
     numa foto do Tours de 2012: a categoria do Commons é a dele, o item do Wikidata é o do jogador de 21 anos) e o Borja Sainz (o
     recorte de uma foto do Salzburg × Porto com dois jogadores: era o Stefan Lainer; sem P18, confirmado pelo SFace contra outra foto
     da categoria do Lainer, 0,79); com P18, o Alberto Costa (o retrato oficial do deputado britânico Alberto Costa; SFace 0,07 contra
     a P18). A foto sem P18 continua a mais perigosa: es 11 de 13, it 4 de 6, pt 5 de 8.
   - **O que a folha da pt recusou** (16, além do olhar de lado e das órbitas pretas de sempre): o microfone da coletiva no queixo (o
     Bernardo Schappo: a mancha escura no queixo da textura), o brilho do flash (o Léo Santos), as pálpebras caídas do olhar para baixo
     (o Samuel Dahl, o Abdu Conté, o Bruma, o Sudakov), a boca aberta falando (o Pepê, o Lagerbielke), a luz de lado (o Mincarelli) e a
     foto borrada (o Zé Rafael, o Zaidu Sanusi).
   - **A foto do TM repetida**: a do Diogo Costa do Porto também está no TM como `pt-gil-vicente__diogo-costa` (uma foto órfã: o Gil
     Vicente não tem Diogo Costa). Na galeria, o render dele fica em 2º atrás da própria cópia (0,457 × 0,468 no jogo); o do Porto
     entrou e a cópia ficou sem rosto.
   - **O que a busca não lê e se corrige à mão**: a data "Taken on 2 May 2026" (o Song Min-kyu saía "sem data") e o autor do recorte
     sem o campo Author (o Rafa Silva: a página só diz que veio do Flickr do Beşiktaş JK).
   - **A Ligue 1 (`fr`, 12/12; a 6ª das outras ligas).** 24 rostos de 245 fotos do TM (as 253 menos as 8 de outras pessoas,
     tiradas do TM), em 13 dos 18 clubes (o Angers, o Brest, o Le Havre, o Le Mans e o Marseille sem nenhum):
     - 15 da 1ª passada: 63 com candidata (42 pela grande, 21 pela de 220²), 41 passaram na régua, a folha recusou 25 e, depois da
       rodada, saiu o Lucas Tousart (o tom lavado e a barba acinzentada no jogo); 3 vêm da de 220² (o Senaya, o Talbi e o Pagis);
     - 9 da busca inteira com a categoria: 229 procurados, 44 com candidata (82 candidatas), 20 jogadores na régua, a folha recusou
       9 e, depois da rodada, saíram o Désiré Doué (as manchas escuras nas bochechas no jogo) e o Axel Witsel (o tom lavado); a 2ª
       volta de 40 (47 procurados, os que tinham mais de 20 arquivos) achou 3 com candidata, e a única na régua (o Florian Sotoca)
       a folha recusou (borrada).
     No render, SFace 0,061 (a cabeça genérica) → 0,443, ≥ 0,40 0% → 75%, confusão 244/245 → 0/24; no jogo, 0,489 (os 9 de outra
     foto: 0,452; os 15 da foto do TM: 0,497), confusão 2/24 (o Amadou Haidara 2º por 0,027 e o Hamari Traoré por 0,003). Manchas v2
     mediana 2,24% e p90 4,00%; C35 mediana 0,54; C20 zero; a pasta `fr` com 1,09 MB. O cabelo das 245 fotos olhado (170 penteados
     mudados) e 39 cores trocadas.
   - **As 8 fotos erradas da fr** (245 de 253 com P18; a P18 igual à foto do TM em 185): o Fredrik Oppegård (o recorte de "GAE - Ajax
     - 52787513607" pegou o OUTRO jogador, um do Go Ahead Eagles; a P18 do item é o MESMO recorte, então a conferência da P18 passava:
     só a folha do cabelo pegou — um norueguês loiro com o rosto de outro), o Vincent Marchetti (o arquivo é "Lorenzo Rajot sous les
     couleurs du SM Caen (cropped)"; contra as 4 fotos dele de 2015 e 2019, SFace 0,07–0,28), o Jérémy Le Douaron (o recorte
     "(Claudio Gomes)" de Cesena × Palermo, atrás da rede) e, nas 8 sem P18, cinco (a foto sem P18 de novo a mais perigosa: fr 5
     de 8): o Mamadou Coulibaly de 2004 (a categoria é a do nascido em 1999), o Pape Demba Diop (o Papakouli Diop do Levante, 2013),
     o Karim Coulibaly de 2007 ("Karim coulibaly diaby", enviada em 2012: um adulto), o Mamadou Koné de 2006 (um senhor de beca numa
     universidade de Abidjan) e o Bryan Reynolds (o jogador de beisebol). A idade do TM bate com o nascimento do item em todas as 253: o item é o certo e a foto não.
   - **A P18 igual à foto do TM não prova a identidade** (12/12): quando o recorte errado é a própria P18 (o Oppegård), as duas
     conferências concordam com o erro. O que pegou foi OLHAR as folhas do cabelo (todas as fotos da liga) sabendo quem é o jogador; no
     original, o SFace dos dois rostos contra o recorte (0,89 e 0,18) mostra quem foi recortado.
   - **O tom e o olhar medidos para a folha** (12/12; só na pasta de trabalho, não no repositório): o olhar de lado pela íris do
     MediaPipe (os marcos 468 e 473 entre os cantos do olho; |a média dos dois| ≥ 0,12 recusa, 0,07–0,12 olhar) e o tom da textura (o
     `pele` do índice da candidata) × o da foto do TM (`cores-jogadores.json`): na mesma foto, ΔL* +0,6 a +6,8 (a conta bate); com
     ΔL* acima de +10 na pele média ou escura (o Hakimi +17,7, o Aguerd +15,6, o Balogun +11,2, o Josh Maja +22,4), o tom lavado. Os
     closes do jogo ainda pegaram 3 que a folha deixou passar (o Doué, o Witsel e o Tousart).
   - **A foto do TM apagada do Commons** (12/12): o arquivo da foto do Ethan Mbappé ("Ethan Mbappe.png") foi apagado em 17/09/2026
     por um pedido de apagamento, e a licença não se confere mais. A foto saiu do TM como as de outras pessoas (o jpg, o crédito,
     o índice, a cor e o cabelo: a fr fica com 244 fotos); a alternativa (deixar) está no "Depende do dono" 70, D9.
   - **A Liga Argentina (`ar`, 12/12; a 7ª das outras ligas).** 17 rostos de 119 fotos do TM (as 128 menos as 9 de outras pessoas,
     tiradas do TM), em 12 dos 20 clubes (o Banfield, o Defensa y Justicia, o Gimnasia, o Instituto, o Lanús, o Platense, o San
     Lorenzo e o Tigre sem nenhum):
     - 12 da 1ª passada: 36 com candidata (30 pela grande, 6 pela de 220²; duas delas eram fotos do TM de outra pessoa, tiradas antes
       da escolha), 25 passaram na régua e a folha recusou 13; nenhuma das 12 vem da de 220²;
     - 4 da busca inteira com a categoria: 104 procurados (os 3 de fotos órfãs fora: abaixo), 31 com candidata (44 candidatas), 13
       jogadores na régua e a folha recusou 9; o Leandro Paredes entrou com a 2ª candidata (a 1ª, a de maior SFace, deixava o queixo
       esverdeado);
     - 1 da 2ª volta de 40 (20 procurados, os sem candidata com mais de 20 arquivos): o Julián Fernández;
     - nos closes do jogo nenhum saiu (o tom no jogo × a foto de origem entre −13 e +9,5 L*; o Edwuin Cetré +9,5 na pele escura e o
       Franco Escobar −13 contra uma foto bem clara ficaram).
     No render, SFace 0,086 (a cabeça genérica) → 0,472, ≥ 0,40 0% → 82%, confusão 118/119 → 0/17; no jogo, 0,516 (os 5 de outra
     foto: 0,404; os 12 da foto do TM: 0,573), ≥ 0,40 82%, confusão 0/17 (o Enner Valencia 1º por 0,008). Manchas v2 mediana 1,61% e
     p90 2,63%; C35 mediana 0,56; C20 zero; a pasta `ar` com 0,78 MB. O cabelo das 119 fotos olhado (77 penteados mudados) e 12 cores
     trocadas (os descoloridos e as cores que pegavam o fundo ou o gramado). As 128 páginas dos arquivos das fotos do TM existem no
     Commons (nenhuma apagada, como a do Ethan Mbappé na fr).
   - **As 9 fotos erradas da ar** (118 com P18, a P18 igual à foto do TM em 86; 10 SEM P18, e 6 DELAS eram de outra pessoa): sem P18, o
     Claudio Bravo do Argentinos (o goleiro chileno na final da Copa das Confederações de 2017), o Enzo Martínez do Gimnasia (o
     uruguaio de 1990 da USL), o Santiago Solari do Newell's (o ex-Real Madrid, em 2014), o Tomás Galván do River (um senhor de terno
     nascido na Cidade do México), o Santiago Fernández do Talleres (o jogador de rúgbi do Top 14) e o Alexis González do Lanús (Pedro
     Alexis González, Lima, 1972; o item do Wikidata dos créditos é de um nascido em 2005, e o do TM tem 26 anos); com P18, o Matías
     Pérez do Racing (o Matías Pérez García do San Jose Earthquakes, de 1984), o Gabriel Arias do Newell's (o jogador de beisebol do
     Cleveland) e o Ángel Romero do Boca (Juan Ángel Romero Isasi, numa foto de 1954). A foto sem P18 continua a mais perigosa: es 11
     de 13, it 4 de 6, pt 5 de 8, fr 5 de 8, ar 6 de 10. Duas delas (o Enzo Martínez e o Alexis González) passavam na régua da 1ª
     passada.
   - **O lado a lado até 0,45, não só abaixo de 0,25** (12/12): o `identidade_tm.py` lista para olhar só as fotos com o SFace contra a
     P18 abaixo de 0,25 (na ar, o Giannetti e o Romero). O Matías Pérez (0,272) e o Gabriel Arias (0,284) eram de outra pessoa e
     ficavam fora da lista; a folha lado a lado das 12 abaixo de 0,45 pegou os dois.
   - **A foto antiga em domínio público é um sinal**: o PD-Chile e o PD-Peru-photo da foto do TM (o Romero de 1954 e o Alexis González
     de 1972) são de jogadores de outra época com o mesmo nome; a categoria do arquivo diz o ano.
   - **A data errada no Wikidata não é a foto errada**: o item do Agustín Marchesín diz 1945 (o TM, 38 anos); a P18 é a foto do TM e é
     ele. A idade pega o item errado (o Alexis González) e também o dado errado do item: olhar antes de tirar.
   - **As fotos órfãs** (sem jogador no `data.js` do TM): o Leandro Fernández do Argentinos (os mesmos bytes da foto do Defensa, o clube
     dele no TM), o Emiliano Amor do Defensa (no TM, o San Lorenzo) e o Marcos Portillo do Platense (de costas; nenhum Marcos Portillo
     no TM). Ficam no TM e no cabelo (o A5 cobra toda foto), fora da busca.
   - **Corrigido à mão nos créditos**: a data do Iván Marcone (a descrição da página: "jugando para Elche en 2020") e o autor do recorte
     do González Pírez (a página escreve o original e a obra derivada num campo só).
   - **A Eredivisie (`nl`, 12/12; a 8ª das outras ligas).** 14 rostos de 188 fotos do TM (as 189 menos a do Jerry St. Juste, de outra
     pessoa, tirada do TM), em 10 dos 18 clubes (o ADO Den Haag, o AZ, o Groningen, o Heerenveen, o PEC Zwolle, o Twente, o Utrecht e o
     Willem II sem nenhum):
     - 9 da 1ª passada: 42 com candidata (32 pela grande, 10 pela de 220²), 26 passaram na régua, a folha recusou 14 e, depois da
       rodada, saíram 3: o Armando Obispo (o F4: um triângulo da pele esticado 2,63×), o Thom van Bergen (as manchas cinzas nas
       bochechas no jogo) e o Guus Til (as órbitas escuras no jogo); nenhuma das 9 vem da de 220²;
     - 4 da busca inteira com a categoria: 176 procurados, 27 com candidata (36 candidatas), 11 jogadores na régua, a folha recusou 4
       (e mais 5 candidatas de quem entrou com outra foto) e, depois da rodada, saíram o Davy Klaassen (as órbitas escuras), o Julian
       Brandt e o Gjivai Zechiel (o tom escuro);
     - 1 da 2ª volta de 40 (36 procurados: os 33 sem candidata com mais de 20 arquivos e os 3 que saíram da 1ª passada): 4 com
       candidata, 3 na régua; a folha recusou o Clement Bischoff (a testa franzida) e, depois da rodada, saiu o Joris Kramer (a barba
       rala em manchas cinzas no jogo): entrou o Viktor Tsyhankov.
     No render, SFace 0,096 (a cabeça genérica) → 0,408, ≥ 0,40 0% → 57%, confusão 187/188 → 0/14; no jogo, 0,467 (os 5 de outra
     foto: 0,444; os 9 da foto do TM: 0,492), ≥ 0,40 86%, confusão 0/14. Manchas v2 mediana 1,80% e p90 2,67%; C35 mediana 0,61;
     C20 zero; a pasta `nl` com 0,63 MB. O cabelo das 188 fotos olhado (105 penteados mudados) e 41 cores trocadas.
   - **A foto errada da nl** (187 de 189 com P18; a P18 igual à foto do TM em 153): o Jerry St. Juste era o recorte de "FC Red Bull
     Salzburg gegen Feyenoord Rotterdam (Testspiel 12. Juli 2019) 50": um jogador do Salzburg, o Andreas Ulmer (as categorias da página
     citam os dois; SFace 0,122 contra a P18). As 2 sem P18 (o Jasper Dahlhaus e o Yannick Gerritsen) conferem pela página (a
     categoria dele; a apresentação do elenco do Twente de 2025-26). As páginas dos 189 arquivos existem no Commons (nenhuma apagada
     nem pedida para apagar: `paginas_tm.py`, só na pasta de trabalho). A idade do TM não bate em 2 (o Fabiano Rust e o Noach
     Shenkman: 26 no TM, 2005 e 2006 no item): a foto é a do item, o erro é da idade do TM.
   - **A foto do TM repetida e as órfãs** (12/12): a foto do Mees Hilgers está no TM duas vezes, igual byte a byte
     (`nl-heerenveen__` e `nl-twente__`), e 5 fotos do Twente são de jogadores que não estão mais no elenco do TM (o Arno
     Verschueren, o Issam El Maach, o Mees Hilgers, o Sam Lammers e o Sayfallah Ltaief). Nenhum deles ganhou rosto; na galeria a cópia
     igual empata (não é confusão).
   - **A cor escura do cabelo sai preta no jogo** (12/12): o atlas do cabelo guarda só a luminância dos fios, e uma cor escura (L* abaixo
     de ~40) sai quase preta no close (o Daley Blind, o ter Stegen, o Sulzbacher, o Bas Kuipers e o Joris Kramer, castanhos e loiro-escuros
     na foto). A curadoria clareou a cor de quem tem o rosto real e a de quem saía preto com o cabelo claro.
   - **A data em holandês** (12/12): "11 juli 2023" (o Julius Dirksen, Wikiportret) saía "sem data"; e o autor com a assinatura
     inteira ("Steindy (talk) 13:00, 6 September 2018 (UTC)", o Nicolas Binder). Os dois corrigidos à mão no índice e nos créditos.
5. **`avaliar_sface.py`: a medida.** O SFace entre o render de frente da cabeça com o rosto (e a forma) e a foto do TM; a
   confusão contra a galeria de todas as fotos do TM da liga. `--sem-forma` mede a cabeça única.
6. **`quadro_fotos.py`: o quadro do rosto das fotos do TM (item 112; fora dos rostos reais).** A caixa do rosto de CADA foto de
   `legacy-total-match/assets/jogadores` pelo YuNet (confiança ≥ 0,8; com mais de um rosto, o maior pesado pelo centro) em
   `golaco/assets/tm/fotos-quadro/<liga>.json` ("xxqqww": o centro do rosto em x, o queixo em y e a largura, 0–255 do lado da foto);
   o 3D enquadra a foto do cartão do autor e das fichas da tela antes do jogo por ele (`js/tm-fotos.js enquadrar`). ~12 s as 5.017
   fotos. Refazer quando o TM trocar ou acrescentar fotos (o `teste-foto-quadro` Q1 cobra ≥ 98% com o quadro).

## Como refazer uma liga

O ambiente precisa do venv com `mediapipe`, `opencv-python-headless`, `numpy` e `scipy` (o processo v3 não usa mais o
Blender). Na 1ª vez, o MediaPipe precisou de `apt-get install libegl1 libgles2`.

Os modelos:
- `face_landmarker.task` e `selfie_multiclass_256x256.tflite` (MediaPipe, Apache 2.0);
- `canonical_face_model.obj` (MediaPipe, Apache 2.0);
- `face_recognition_sface_2021dec.onnx` (Apache 2.0) e `face_detection_yunet_2023mar.onnx` (MIT), do OpenCV Zoo, pelo
  Hugging Face `opencv/face_recognition_sface` e `opencv/face_detection_yunet`. O `github.com/opencv` não está liberado
  nesta máquina.

```bash
E=<pasta de trabalho>; H=golaco/tools/rostos-reais; M=$E/modelos; R=$E/reais; TM=legacy-total-match/assets
# o molde (uma vez; o mesmo render dá o mesmo molde: o MediaPipe é determinístico)
$P -I $H/molde.py golaco $M/face_landmarker.task $M/canonical_face_model.obj $R/molde.npz golaco/assets/rostos-reais/forma-molde.json
# as fotos (≈ 15–25 s por jogador; retoma de onde parou; o Commons dá 429 com frequência)
FOTO_SFACE=$M/face_recognition_sface_2021dec.onnx FOTO_YUNET=$M/face_detection_yunet_2023mar.onnx \
  FOTO_REF=$TM/jogadores FOTO_N=20 $P -I $H/fotos_html.py $TM/CREDITOS-imagens.md br $M/face_landmarker.task $R/br3
# os marcos das fotos do TM e o manifesto (a escolhida antes, a nova, a foto do TM)
$P -I $H/marcos_fotos.py $M/face_landmarker.task $R/marcos_tm.json $TM/jogadores/br-*.jpg
$P -I $H/escolher_fotos.py br <br.json publicado> <pasta das antigas> $R/br3/manifesto.json $R/marcos_tm.json \
  $TM/CREDITOS-imagens.md $(pwd)/$TM/jogadores $R/manifesto-v3.json
# as texturas e as formas (ROSTO_SO_FORMA=1 refaz só as formas, com as texturas do rascunho)
ROSTO_FOTOS_TM=$(pwd)/$TM/jogadores $P -I $H/processar_liga.py $R/manifesto-v3.json br $R/molde.npz golaco \
  $M/canonical_face_model.obj $M/face_landmarker.task $M/selfie_multiclass_256x256.tflite $E/rasc golaco/assets/rostos-reais
# a medida e os testes
$P -I $H/avaliar_sface.py golaco golaco/assets/rostos-reais $M $E/sface.json
node golaco/tools/teste-rostos-reais.mjs --liga br
# (item 112) o quadro do rosto de todas as fotos do TM, para o cartão do autor e as fichas (só o YuNet)
$P -I $H/quadro_fotos.py $TM/jogadores $M/face_detection_yunet_2023mar.onnx golaco/assets/tm/fotos-quadro
node golaco/tools/teste-foto-quadro.mjs
```

As fotos melhores (4d; a busca retoma do cache; 6 respostas 429 seguidas param — rodar de novo depois):

```bash
FOTO_SFACE=$M/face_recognition_sface_2021dec.onnx FOTO_YUNET=$M/face_detection_yunet_2023mar.onnx \
  BUSCA_EXCLUI="$(python3 -c "import json; print('|'.join(v['foto']['titulo'] for v in json.load(open('golaco/assets/rostos-reais/br.json')).values()))")" \
  $P -I $H/fotos_candidatas.py $TM/CREDITOS-imagens.md $M/face_landmarker.task $(pwd)/$TM/jogadores $E/cands br-<clube>__<jogador>.jpg ...
ROSTO_MOLDE=$R/molde.npz ROSTO_FOTOS_TM=$TM/jogadores $P -I $H/avaliar_candidatas.py golaco $E/cands/busca.json \
  golaco/assets/rostos-reais $M $E/aval $E/escolha.json --par 3
# o manifesto da liga com as escolhidas (escolha.json: 'manifesto' de cada jogador) → o processar_liga.py da liga inteira
```

Uma liga NOVA (4e; ex.: `en`): a 1ª passada, a escolha, a identidade da foto do TM, a busca inteira de quem ficou sem e a
liga inteira numa rodada:

```bash
L=en; ls $TM/jogadores/$L-*.jpg | xargs -n1 basename > $E/alvos.txt
FOTO_SFACE=$M/face_recognition_sface_2021dec.onnx FOTO_YUNET=$M/face_detection_yunet_2023mar.onnx BUSCA_SO_TM=1 BUSCA_OK=1 \
  $P -I $H/fotos_candidatas.py $TM/CREDITOS-imagens.md $M/face_landmarker.task $(pwd)/$TM/jogadores $E/cands-tm $(cat $E/alvos.txt)
$P -I $H/identidade_tm.py $TM/CREDITOS-imagens.md $TM/jogadores $M $E/cache-p18 $E/p18.json $L   # e --pares; olhar as duvidosas
ROSTO_MOLDE=$R/molde.npz ROSTO_FOTOS_TM=$(pwd)/$TM/jogadores $P -I $H/avaliar_candidatas.py golaco $E/cands-tm/busca.json \
  golaco/assets/rostos-reais $M $E/aval $E/escolha-tm.json --par 2 --liga $L
$P -I $H/folha_escolhidas.py $E/aval $TM/jogadores $E/folhas   # olhar; as recusadas saem do manifesto
# a busca inteira (BUSCA_TM=1 BUSCA_N=20 BUSCA_OK=3) para quem ficou sem candidata, a escolha e a folha de novo; o manifesto com
# o 'manifesto' das escolhidas → processar_liga.py <manifesto> $L … golaco/assets/rostos-reais (ROSTO_PAR=2)
```

A medida NO JOGO (v4): `closes-jogo.mjs` (os closes de frente, na pose da foto e a 3/4 de todos os rostos, na página de
verdade, Alta e dia; dois clubes por página, mandante e visitante: o sol de frente e de costas) e `medir_jogo.py` (o SFace do
close de frente × a galeria das fotos do TM, separado em circular e não-circular; a fidelidade do close na pose da foto
alinhado à foto: o SSIM do brilho no oval e o ΔE2000 da pele):

```bash
NODE_PATH=<playwright> node golaco/tools/rostos-reais/closes-jogo.mjs $E/closes
$P -I $H/medir_jogo.py golaco $E/closes <manifesto> $M $E/medida.json
```

As cores das fotos do TM (v5; ~2 min com 4 processos):

```bash
$P -I $H/cores_fotos.py $TM/jogadores $M legacy-total-match/assets/cores-jogadores.json --par 4
```

Para conferir: `teste-rostos-reais` (Node: R1–R9 e a forma F1–F7), `teste-corpo-tela` C4/C5, C17–C19, C20–C22 e C34–C35
(navegador; `--so-manchas` só o C20 e o C34–C35), `teste-cabelos` A4 (o `peleDoLook`) e `teste-ponte-tm` P16 (as cores das fotos).
