# O mocap da locomoção (Etapa 5.3a): como refazer `assets/mocap/locomocao.js`

Os dados (só rotações, ~23 KB) saem de três fontes livres; os créditos e as licenças estão em
`golaco/assets/mocap/CREDITOS.md`. Nada daqui vai para o site. Proibido trazer Mixamo, LAFAN1, Bandai Namco, OmniContact,
SMGDiff ou qualquer fonte paga, NC ou ND.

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

O gerador (`gerar.mjs`) lê cada fonte pelos leitores de `fontes.mjs` (FBX binário, ASF/AMC, BVH; sem bibliotecas de fora),
acha os contatos dos pés (Zeni e outros 2008, refinado pelo pé no chão), corta e faz a média das passadas, espelha, tira a
postura média e codifica cada rotação em 32 bits ("smallest three"; `js/mocap.js codificarQ`). A lista dos ciclos (`CICLOS`)
diz de onde vem cada um e por que algumas capturas ficaram de fora.

## 3. Conferir

```
node golaco/tools/teste-mocap.mjs        # os dados (D), as metas na pose desenhada (M) e as garantias (G)
node golaco/tools/teste-marcha.mjs       # as cenas com a camada (o tranco da mão, a coxa, o 1º quadro)
```
