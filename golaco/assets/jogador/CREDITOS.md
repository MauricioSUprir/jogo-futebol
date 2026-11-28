# Corpo humano dos jogadores — créditos

- **Malha, esqueleto e texturas de origem:** Microsoft Rocketbox Avatar Library, avatar `Professions/Sports_Male_02`,
  licença MIT (texto completo em `LICENSE-rocketbox.md`, "Copyright (c) 2020 Microsoft"), repositório
  https://github.com/microsoft/Microsoft-Rocketbox, commit `0943055db6ec570bcef9f2c8b41c9e5467c808f9`.
- **O que foi derivado aqui** (golaco/tools/humano/): o esqueleto reduzido a 22 ossos com os pesos somados nos que ficam,
  a malha encaixada nas medidas do jogo (pernas, tronco, ombro e tornozelo do desenho), os 6 ajudantes de meio-giro, os 4
  níveis de detalhe, a máscara de regiões do uniforme (`regioes.png`), o mapa de normais do pano em 512² (`pano-normal.webp`)
  e a textura da cabeça em 512² (`cabeca-rb.webp`).
- **Não se publica a textura de cor do corpo do Rocketbox**: ela traz "FYA MOTORS", "ROCKETBOX", um escudo e o número 18.
  O uniforme do jogo é pintado no shader (cores dos times), e o número das costas é desenhado de um atlas de dígitos.

## Cabelos 3D (`cabelos.json`, `cabelos.bin`, `cabelos-2048.webp`, `cabelos-1024.webp`)

- **Origem:** os mesmos Microsoft Rocketbox Avatar Library (MIT, `LICENSE-rocketbox.md`, o mesmo commit
  `0943055db6ec570bcef9f2c8b41c9e5467c808f9`), avatares `Adults/Male_Adult_01`, `_02`, `_04`, `_05`, `_06`, `_07`, `_08`,
  `_09` e `Professions/Business_Male_02`, `Business_Male_03`, `Sports_Male_01`, `Sports_Male_03`: os cards de cabelo (o
  material de opacidade), a parte inflada da cabeça na região do cabelo (o "casco") e o cabelo pintado na textura da
  cabeça (o "couro").
- **O que foi derivado aqui** (`golaco/tools/humano/cabelos_extrair.py` e `cabelos.py`): a geometria encaixada no crânio
  do jogo com 3 mm de folga, cortada na nuca e na orelha, os 4 níveis de detalhe, e um atlas só com a LUMINÂNCIA dos fios
  (normalizada) e a cobertura — a cor é de cada jogador. Nada da cor nem do rosto dos avatares de origem é publicado.
- **O penteado e a cor de cada jogador com foto** (`golaco/assets/rostos-reais/br-cabelo.json`) são MEDIDAS tiradas das
  fotos que o Total Match já publica (`legacy-total-match/assets/jogadores/`) com o MediaPipe (Apache 2.0; os modelos
  selfie_multiclass e Face Landmarker) e conferidas olhando — nenhuma imagem nova vai para o site.
