# O mocap (Etapa 5.3): como refazer `assets/mocap/locomocao.js` e `assets/mocap/cenas.js`

Os dados da locomoção (só rotações, ~23 KB) saem de três fontes livres; os clipes das cenas (`cenas.js`, ~111 KB, Etapa 5.3c),
só do Rocketbox. Os créditos e as licenças estão em `golaco/assets/mocap/CREDITOS.md`. Nada daqui vai para o site. Proibido
trazer Mixamo, LAFAN1, Bandai Namco, SMPL/AMASS, OmniContact, SMGDiff ou qualquer fonte paga, NC ou ND.

## 1. Os downloads (numa pasta própria, fora do repositório; nunca rodar código de dentro dela)

```
DL=<pasta dos downloads>
mkdir -p $DL/rb-anim $DL/cmu $DL/100style
```

- **Rocketbox** (MIT; commit `0943055db6ec570bcef9f2c8b41c9e5467c808f9`): clone raso SEM os blobs e só os arquivos usados
  (o repositório inteiro tem ~460 MB; `git ls-tree -r -l` num clone sem blobs baixa todos — não usar):
  ```
  git clone --depth 1 --filter=blob:none --no-checkout https://github.com/microsoft/Microsoft-Rocketbox rb && cd rb
  git sparse-checkout set --no-cone LICENSE.md README.md \
    'Assets/Animations/all_animations_max_motextr_xy/m_walk_neutral.max.fbx' \
    'Assets/Animations/all_animations_max_motextr_xy/m_run_fast_01.max.fbx' \
    'Assets/Animations/all_animations_max_motextr_static/m_idle_breathe_01.max.fbx'
  git checkout && cp LICENSE.md README.md Assets/Animations/*/m_*.fbx $DL/rb-anim/ && git rev-parse HEAD > $DL/rb-anim/COMMIT
  ```
  Para os clipes das cenas, mais estes da pasta `all_animations_max_motextr_static` (o mesmo `sparse-checkout`, um
  `git sparse-checkout add` por arquivo): `m_idle_neutral_01`, `m_idle_neutral_02`, `m_idle_breathe_02`, `m_cheer_01`,
  `m_cheer_03`, `m_cheer_04`, `m_cheer_05`, `m_claphands_01`, `m_claphands_02`, `m_wave_01` e `m_gestic_shrug_02`
  (`.max.fbx`), copiados para `$DL/rb-anim/`.
- **CMU** ("free for all uses"): `http://mocap.cs.cmu.edu/subjects/NN/NN.asf` e `.../NN/NN_KK.amc` dos sujeitos e clipes da
  lista do `CREDITOS.md` (02, 09, 16, 35, 127, 143), em `$DL/cmu/`.
- **100STYLE** (CC BY 4.0, Zenodo 8127870): o zip tem ~4 GB; só os arquivos `100STYLE/Neutral/Neutral_{BW,BR,SW,SR}.bvh`
  e `Frame_Cuts.csv` interessam — pedidos por faixa de bytes (HTTP Range) a
  `https://zenodo.org/api/records/8127870/files/100STYLE.zip/content`, pelo diretório central do zip (lido com Python `-I`,
  só a biblioteca padrão), em `$DL/100style/`, com o `record.json` do registro (a licença).

## 2. Gerar

```
node golaco/tools/mocap/gerar.mjs $DL                # grava golaco/assets/mocap/locomocao.js
node golaco/tools/mocap/gerar.mjs $DL --medir        # + a tabela das medidas da captura (tools/lib/mocap-medidas.mjs)
```

```
node golaco/tools/mocap/gerar-cenas.mjs $DL          # grava golaco/assets/mocap/cenas.js (os clipes das cenas)
```

O dos clipes (`gerar-cenas.mjs`) usa os mesmos leitores e o mesmo redirecionamento do `gerar.mjs`; a lista `CLIPES` diz de
onde vem cada clipe (o arquivo, o trecho em s, os quadros por segundo e o laço: o clipe inteiro ou um trecho `[a, b]` que
repete). Rodado duas vezes, o arquivo sai igual bit a bit (o md5 de hoje: `44fd96583beb7eeacbdb0a6b15a65dd7`).

O gerador (`gerar.mjs`) lê cada fonte pelos leitores de `fontes.mjs` (FBX binário, ASF/AMC, BVH; sem bibliotecas de fora),
acha os contatos dos pés (Zeni e outros 2008, refinado pelo pé no chão), corta e faz a média das passadas, espelha, tira a
postura média e codifica cada rotação em 32 bits ("smallest three"; `js/mocap.js codificarQ`). A lista dos ciclos (`CICLOS`)
diz de onde vem cada um e por que algumas capturas ficaram de fora.

## 3. Conferir

```
node golaco/tools/teste-mocap.mjs        # os dados (D), as metas na pose desenhada (M) e as garantias (G)
node golaco/tools/teste-marcha.mjs       # as cenas com a camada (o tranco da mão, a coxa, o 1º quadro)
node golaco/tools/teste-mocap-cenas.mjs  # os clipes nas cenas (a festa, o parado, as palmas, o aceno, os treinadores, a fila)
```
