# Rostos reais (Etapas 5.2 e 5.2c) — a versão de teste da edição pro do Total Match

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
5. **`avaliar_sface.py`: a medida.** O SFace entre o render de frente da cabeça com o rosto (e a forma) e a foto do TM; a
   confusão contra a galeria de todas as fotos do TM da liga. `--sem-forma` mede a cabeça única.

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
```

Para conferir: `teste-rostos-reais` (Node: R1–R7 e a forma F1–F7) e `teste-corpo-tela` C4/C5 e C12–C14 (navegador).
