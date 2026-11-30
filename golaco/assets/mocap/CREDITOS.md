# Créditos dos dados de captura de movimento (`locomocao.js` e `cenas.js`)

`locomocao.js` guarda só ROTAÇÕES de 13 ossos (pelve, coluna, cabeça, clavículas, braços e antebraços), 32 amostras por
passada, tiradas das capturas abaixo e modificadas (redirecionadas para o esqueleto do jogo, cortadas em passadas pelos
contatos dos pés, com a média das passadas, espelhadas, com a postura média tirada e codificadas em 32 bits).

`cenas.js` (os clipes das cenas, Etapa 5.3c) guarda as rotações dos mesmos 13 ossos e o deslocamento do meio dos quadris,
quadro a quadro (10 ou 30 por segundo), de 9 capturas do Microsoft Rocketbox (abaixo), modificadas (redirecionadas para o
esqueleto do jogo, com a postura do 1º quadro tirada, cortadas em trechos, com os laços emendados e codificadas em 32 bits).

Nenhum arquivo das fontes vai para o site. Como refazer: `golaco/tools/mocap/README.md`.

## Microsoft Rocketbox (MIT)

Andar, corrida rápida e parado respirando: `m_walk_neutral`, `m_run_fast_01` (pasta
`Assets/Animations/all_animations_max_motextr_xy`) e `m_idle_breathe_01` (`all_animations_max_motextr_static`) do
repositório <https://github.com/microsoft/Microsoft-Rocketbox>, commit `0943055db6ec570bcef9f2c8b41c9e5467c808f9`.

Os clipes das cenas (`cenas.js`), da pasta `Assets/Animations/all_animations_max_motextr_static` do mesmo commit: o parado
(`m_idle_neutral_01`, `m_idle_neutral_02`, `m_idle_breathe_02`), a festa (`m_cheer_01`, `m_cheer_03`, `m_cheer_04`,
`m_cheer_05`), as palmas (`m_claphands_01`, `m_claphands_02`), o aceno (`m_wave_01`) e os ombros (`m_gestic_shrug_02`).

```
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## CMU Graphics Lab Motion Capture Database ("free for all uses")

Andares, trotes e corridas dos sujeitos 02 (`02_03`), 09 (`09_01` a `09_06`), 16 (`16_15`, `16_35`, `16_36`, `16_45`,
`16_46`, `16_55`), 35 (`35_01`, `35_17`, `35_18`, `35_22`, `35_24`), 127 (`127_06`) e 143 (`143_01`), em ASF/AMC, de
<http://mocap.cs.cmu.edu/>.

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

(Os termos da base: "This dataset of motions is free for all uses"; os dados podem ir num produto vendido, mas não podem
ser revendidos diretamente, nem convertidos. Aqui eles só dão as rotações do desenho, dentro do jogo.)

## 100STYLE (CC BY 4.0)

Andar e correr de costas e de lado (`Neutral_BW`, `Neutral_BR`, `Neutral_SW`, `Neutral_SR`, com os cortes do
`Frame_Cuts.csv`) do conjunto **The 100STYLE Dataset — Ian Mason, Sebastian Starke e Taku Komura**,
<https://www.ianxmason.com/100style/>, Zenodo <https://doi.org/10.5281/zenodo.8127870> (registro 8127870), licença
Creative Commons Atribuição 4.0 Internacional (<https://creativecommons.org/licenses/by/4.0/>). Modificado (como acima).

Artigo: I. Mason, S. Starke e T. Komura, "Real-Time Style Modelling of Human Locomotion via Feature-Wise
Transformations and Local Motion Phases", Proc. ACM Comput. Graph. Interact. Tech. 5(1), 2022, doi:10.1145/3522618.
