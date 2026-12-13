# O ENQUADRAMENTO FOTO A FOTO das fotos dos jogadores do Total Match (item 112; revisão V2 do item 31): a caixa do rosto de
# cada foto do TM (legacy-total-match/assets/jogadores/*.jpg, as de licença livre que a edição pro mostra), tirada aqui, offline,
# pelo YuNet do OpenCV Zoo (face_detection_yunet_2023mar.onnx, MIT; nenhum rosto vai para serviço nenhum). O 3D (js/tm-fotos.js
# enquadrar) põe cada foto no cartão do autor do gol e nas fichas da tela antes do jogo com o rosto a QUADRO.largura da largura e
# o queixo a QUADRO.queixo da altura — o "cabeça e pescoço" das cartas da EA —, sem a camisa (muitas fotos do Commons são de jogos
# por OUTRO clube).
#  - a caixa: a do YuNet (das bochechas ao queixo: o fundo da caixa fica no queixo do MediaPipe, mediana 1,00 da altura dela em
#    300 fotos; a largura é ~0,94 da do MediaPipe e ~1/1,24 da do Haar do OpenCV — a régua da pesquisa da FILA, 0,33–0,55);
#  - com mais de um rosto (~6% das fotos: o companheiro, o adversário, o torcedor), o MAIOR pesado pelo CENTRO (as fotos do TM são
#    recortes centrados no jogador): área × exp(−d² / (2 · 0,22²)), d = a distância do centro do rosto ao (0,5; 0,45);
#  - fica de fora (o 3D enquadra como antes) a foto sem rosto com confiança ≥ 0,8 (abaixo dela, na folha das 13 de 0,6–0,8: a
#    nuca, o perfil cortado, o rosto de outro de costas) ou com o rosto < 0,10 da largura.
# Saída: <saída>/<liga>.json = {"v": 1, "n": N, "clubes": {"<clube>": {"<jogador>": "xxqqww"}}} pela foto
#   "<liga>-<clube>__<jogador>.jpg": xx o centro do rosto em x, qq o queixo em y e ww a largura do rosto, cada um em 2 dígitos
#   hexadecimais (0–255 = 0–1 do lado da foto; todas as fotos do TM são quadradas). Uma liga por arquivo: a partida baixa só as
#   ligas das fotos dela (main.js agendarFotosTM), ~1–5 KB com gzip cada.
# Uso: python -I quadro_fotos.py <pasta das fotos do TM> <face_detection_yunet_2023mar.onnx> <pasta de saída>
#        [--medidas <arquivo .json com a caixa inteira de cada foto, para as medidas antes → depois>]
import sys, os, json, glob, math, numpy as np, cv2

pasta, modelo, saida = sys.argv[1:4]
MEDIDAS = sys.argv[sys.argv.index('--medidas') + 1] if '--medidas' in sys.argv else None
CONF, W_MIN, SIGMA, CENTRO = 0.8, 0.10, 0.22, (0.5, 0.45)

det = cv2.FaceDetectorYN.create(modelo, '', (220, 220), 0.5, 0.3, 50)


def caixa(arq):
    bgr = cv2.imread(arq)
    if bgr is None: return None, 'ilegível'
    H, W = bgr.shape[:2]
    det.setInputSize((W, H))
    _, faces = det.detect(bgr)
    if faces is None or not len(faces): return None, 'sem rosto'
    melhor, nota = None, -1.0
    for f in faces:
        x, y, w, h, s = float(f[0]), float(f[1]), float(f[2]), float(f[3]), float(f[-1])
        if s < CONF: continue
        cx, cy = (x + w / 2) / W, (y + h / 2) / H
        d2 = (cx - CENTRO[0]) ** 2 + (cy - CENTRO[1]) ** 2
        n = (w / W) * (h / H) * math.exp(-d2 / (2 * SIGMA * SIGMA))
        if n > nota: melhor, nota = (x / W, y / H, w / W, h / H, s, len(faces)), n
    if melhor is None: return None, 'confiança baixa'
    if melhor[2] < W_MIN: return None, 'rosto pequeno'
    return melhor, None


def hx(v): return '%02x' % max(0, min(255, int(round(v * 255))))


ligas, medidas, motivos = {}, {}, {}
arqs = sorted(glob.glob(os.path.join(pasta, '*.jpg')))
for arq in arqs:
    nome = os.path.basename(arq)[:-4]
    if '__' not in nome or '-' not in nome.split('__')[0]: continue
    lc, jog = nome.split('__', 1)
    liga, clube = lc.split('-', 1)
    c, porque = caixa(arq)
    if c is None:
        motivos[porque] = motivos.get(porque, 0) + 1
        medidas[nome] = None
        continue
    x, y, w, h, s, n = c
    medidas[nome] = {'x': x, 'y': y, 'w': w, 'h': h, 's': s, 'n': n}
    ligas.setdefault(liga, {}).setdefault(clube, {})[jog] = hx(x + w / 2) + hx(y + h) + hx(w)

os.makedirs(saida, exist_ok=True)
total = 0
for liga in sorted(ligas):
    cl = {k: dict(sorted(v.items())) for k, v in sorted(ligas[liga].items())}
    n = sum(len(v) for v in cl.values())
    total += n
    with open(os.path.join(saida, liga + '.json'), 'w', encoding='utf-8') as f:
        json.dump({'v': 1, 'n': n, 'clubes': cl}, f, ensure_ascii=False, separators=(',', ':'), sort_keys=False)
        f.write('\n')
if MEDIDAS:
    with open(MEDIDAS, 'w', encoding='utf-8') as f: json.dump(medidas, f)
print(f'{len(arqs)} fotos; {total} com o quadro em {len(ligas)} ligas; de fora: {motivos}')
