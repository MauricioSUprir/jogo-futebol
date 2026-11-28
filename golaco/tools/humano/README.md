# Corpo humano (Etapa 5) — como refazer os assets de `golaco/assets/jogador/`

Nada daqui vai para o site. Os programas em Python rodam FORA do repositório, num venv; os arquivos baixados ficam numa
pasta de rascunho (`$E`).

1. Rocketbox (MIT), só o avatar e a licença:
   ```bash
   git clone --depth 1 --filter=blob:none --no-checkout https://github.com/microsoft/Microsoft-Rocketbox $E/dl/rocketbox
   cd $E/dl/rocketbox && git sparse-checkout set --no-cone LICENSE.md 'Assets/Avatars/Professions/Sports_Male_02/*' && git checkout
   ```
2. Python: um venv com o `bpy` 4.5 (`pip install bpy==4.5.*`, ~950 MB) para o Blender sem janela, e outro com
   `numpy opencv-python-headless pillow` (`-I` sempre: os arquivos baixados não são código).
3. Na ordem:
   ```bash
   B=$E/venv-bpy/bin/python; P=$E/venv/bin/python; H=golaco/tools/humano; T=$E/dl/rocketbox/Assets/Avatars/Professions/Sports_Male_02
   $B -I $H/rocketbox_glb.py $T/Export/Sports_Male_02.fbx $E/out/sm02        # FBX → GLB com 22 ossos (LOD0/LOD1)
   $B -I $H/extrair.py $E/out/sm02_lods.glb $E/enc/rb.npz                      # malhas, UV e pesos em numpy
   $P -I $H/encaixar.py $E/enc/rb.npz $E/enc/enc                              # nas medidas do jogo + repouso.json
   $P -I $H/pesos.py $E/enc/enc.npz $E/enc/enc-repouso.json $E/enc/pesos.npz  # os 6 ajudantes, ≤ 4 influências
   (cd $E && $B -I $H/lods.py $E/enc/pesos.npz $E/enc/lods.npz)              # LOD0–3
   $P -I $H/exportar_bin.py $E/enc/lods.npz $E/enc/enc-repouso.json golaco/assets/jogador
   $P -I $H/regioes.py $E/enc/lods.npz $T/Textures/m301_body_color.tga $T/Textures/m301_body_normal.tga golaco/assets/jogador 512
   ```
   A cabeça (`cabeca-rb.webp`) é a `m301_head_color.tga` em 512² (Pillow, WebP 86).
4. Conferir: `node golaco/tools/teste-ossos.mjs` (juntas, saltos, sola, dobra, assets) e
   `node golaco/tools/teste-corpo-tela.mjs` (no jogo, com `?corpo=humano`).

`repouso-do-jogo.mjs` mede a pose de pé do `anim.js` (as medidas que o `encaixar.py` usa).

## Cabelos 3D (`cabelos.{json,bin}`, `cabelos-2048.webp`, `cabelos-1024.webp`) e o penteado de cada jogador com foto

5. Os avatares de onde saem os penteados (o mesmo clone raso; os FBX e as texturas `head_color`/`opacity_color` de cada um):
   ```bash
   cd $E/dl/rocketbox && git sparse-checkout add \
     'Assets/Avatars/Adults/Male_Adult_0[1-9]/Export/*.fbx' 'Assets/Avatars/Adults/Male_Adult_0[1-9]/Textures/*_head_color.tga' \
     'Assets/Avatars/Adults/Male_Adult_0[1-9]/Textures/*_opacity_color.tga' \
     'Assets/Avatars/Professions/Business_Male_0[23]/*' 'Assets/Avatars/Professions/Sports_Male_0[13]/*'
   ```
   Fontes por penteado (o `ESTILOS` do `cabelos.py`): raspado = o couro do `Sports_Male_01`; degradê `Male_Adult_08`; moicano
   `Male_Adult_07`; curto liso `Business_Male_02`; curto espetado `Male_Adult_05`; topete `Business_Male_03`; curto cacheado
   e black power `Male_Adult_04`; cacheado `Male_Adult_06`; médio `Male_Adult_01`; longo `Male_Adult_02`; longo preso
   `Male_Adult_09`; dreads `Sports_Male_03`. O careca não tem malha nem couro (o shader da cabeça pinta a pele por cima do
   cabelo pintado da textura de origem).
6. Na ordem (o venv `$P` com `numpy opencv-python-headless pillow trimesh scipy rtree`):
   ```bash
   A=$E/dl/rocketbox/Assets/Avatars
   $B -I $H/cabelos_extrair.py $E/ext $A/Adults/Male_Adult_0{1,2,4,5,6,7,8,9}/Export/*.fbx \
     $A/Professions/{Business_Male_02,Business_Male_03,Sports_Male_01,Sports_Male_02,Sports_Male_03}/Export/*.fbx
   $P -I $H/cabelos.py $E/ext $E/dl/rocketbox golaco/assets/jogador [--previa $E/previa]
   ```
   O `cabelos.py` imprime, por penteado, a menor distância à pele (≥ 3 mm), ao corpo (≥ 12 mm) e os triângulos de cada LOD.
7. O penteado e a cor de cada jogador com foto no TM (`golaco/assets/rostos-reais/br-cabelo.json`): o venv com
   `mediapipe opencv-python-headless numpy pillow` e os modelos `selfie_multiclass_256x256.tflite` e `face_landmarker.task`
   (storage.googleapis.com/mediapipe-models):
   ```bash
   $M -I $H/cabelos_fotos.py legacy-total-match/assets/jogadores br $E/modelos golaco/assets/rostos-reais/br-cabelo.json \
     --curadoria $H/cabelos-curadoria-br.json --tudo-conferido [--folhas $E/folhas]
   ```
   A regra dá o 1º palpite; a curadoria (olhando as folhas de contato com as fotos) vale por cima e o motivo fica no JSON.
8. Conferir: `node golaco/tools/teste-cabelos.mjs` (Node: assets, LODs, folga, escolha, cobertura, poses do jogo),
   `node golaco/tools/teste-corpo-tela.mjs --so-cabelo` (no jogo) e as folhas `node golaco/tools/prints-cabelos.mjs <pasta>
   [--clubes a,b]` (a foto do TM ao lado dos closes de frente, perfil, 3/4 atrás e o "antes", sem o cabelo 3D). A
   identidade (SFace, a mesma régua da escolha dos rostos reais): `$P -I $H/sface_cabelos.py <pasta dos closes>
   legacy-total-match/assets/jogadores golaco/assets/rostos-reais/br.json <sface.onnx> <yunet.onnx>`.
