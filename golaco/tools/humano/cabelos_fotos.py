# O penteado e a cor do cabelo de cada jogador com FOTO (a edição pro do Total Match: legacy-total-match/assets/jogadores/
# <liga>-*.jpg) → golaco/assets/rostos-reais/<liga>-cabelo.json (por chave da foto, a mesma do <liga>.json dos rostos reais).
#  - a COR: a mediana dos pixels da classe "cabelo" do segmentador selfie_multiclass do MediaPipe (confiança ≥ 0,7), sem os
#    15% mais claros (o brilho do flash e do sol no cabelo não é a cor);
#  - o PENTEADO: medidas da máscara do cabelo em relação ao rosto (o Face Landmarker do MediaPipe: a testa 10, o queixo 152, os
#    lados 234/454, os olhos 33/263): a altura do cabelo acima da testa, o volume dos lados, o cabelo abaixo da linha das
#    orelhas, a cobertura do alto da cabeça (o careca) e a textura (a energia de alta frequência dentro da máscara: o
#    cacheado); uma regra dá o 1º palpite e a CURADORIA (o arquivo de curadoria, olhando as folhas de contato com as fotos)
#    decide — a curadoria vale por cima da regra e o motivo fica no JSON.
# Uso (o venv com mediapipe, opencv-python-headless, numpy e pillow; sempre com -I):
#   python -I cabelos_fotos.py <pasta das fotos do TM> <liga> <modelos: selfie_multiclass_256x256.tflite e face_landmarker.task>
#     <saída .json> [--curadoria <json {chave: {estilo?, motivo?, cor?}}>] [--tudo-conferido] [--folhas <pasta>]
#   --tudo-conferido: todas as fotos foram olhadas nas folhas (a regra que ficou foi conferida); a curadoria do Brasileirão
#   mora em tools/humano/cabelos-curadoria-br.json
import sys, os, json, glob, numpy as np, cv2
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
from PIL import Image, ImageDraw

pasta, liga, modelos, saida = sys.argv[1:5]
CUR = json.load(open(sys.argv[sys.argv.index('--curadoria') + 1])) if '--curadoria' in sys.argv else {}
FOLHAS = sys.argv[sys.argv.index('--folhas') + 1] if '--folhas' in sys.argv else None
TUDO = '--tudo-conferido' in sys.argv

seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=BaseOptions(model_asset_path=os.path.join(modelos, 'selfie_multiclass_256x256.tflite')),
    output_category_mask=True, output_confidence_masks=True))
rosto = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=os.path.join(modelos, 'face_landmarker.task')), num_faces=1))

def medir(arq):
    rgb = np.array(Image.open(arq).convert('RGB'))
    H, W = rgb.shape[:2]
    im = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
    s = seg.segment(im)
    conf = [cv2.resize(c.numpy_view(), (W, H), interpolation=cv2.INTER_LINEAR) for c in s.confidence_masks]
    cab = conf[1]; pele_r = conf[3]
    lm = rosto.detect(im).face_landmarks
    if not lm: return None
    P = np.array([[p.x * W, p.y * H] for p in lm[0]])
    testa, queixo, ladoE, ladoD = P[10], P[152], P[234], P[454]
    olhos = (P[33] + P[263]) / 2
    h = np.linalg.norm(queixo - testa); w = np.linalg.norm(ladoD - ladoE)
    m = cab > 0.5
    ys, xs = np.nonzero(m)
    r = {'h': round(float(h), 1)}
    if len(ys) < 20:
        r.update(altura=0.0, lados=-0.2, abaixo=0.0, topo=0.0, textura=0.0, cortado=False, ncab=int(len(ys)))
    else:
        cx = (ladoE[0] + ladoD[0]) / 2
        banda = np.abs(xs - cx) < 0.6 * w
        topo_y = ys[banda].min() if banda.any() else testa[1]
        r['altura'] = round(float((testa[1] - topo_y) / h), 3)
        r['cortado'] = bool(topo_y <= 1)
        faixa = (ys > testa[1] - 0.15 * h) & (ys < olhos[1])
        r['lados'] = round(float(((xs[faixa].max() - xs[faixa].min()) - w) / w), 3) if faixa.sum() > 10 else -0.2
        # o cabelo abaixo da linha dos olhos, fora da largura do rosto ou abaixo do queixo (orelha coberta, longo, dreads)
        baixo = (ys > olhos[1] + 0.1 * h) & ((np.abs(xs - cx) > 0.45 * w) | (ys > queixo[1]))
        r['abaixo'] = round(float(baixo.sum() / (h * w)), 3)
        # a cobertura do alto da cabeça: no arco acima da testa, cabelo ÷ (cabelo + pele)
        yy, xx = np.mgrid[0:H, 0:W]
        cima = (yy < testa[1]) & (yy > testa[1] - 0.35 * h) & (np.abs(xx - cx) < 0.4 * w)
        pc = cab[cima].sum(); pp = pele_r[cima].sum() + conf[2][cima].sum()
        r['topo'] = round(float(pc / max(pc + pp, 1e-6)), 3)
        # a textura: o desvio do laplaciano da luminância dentro da máscara (erodida), pelo tamanho do rosto
        lum = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
        lap = cv2.Laplacian(cv2.GaussianBlur(lum, (0, 0), 0.7), cv2.CV_32F)
        mi = cv2.erode(m.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        r['textura'] = round(float(lap[mi].std() / max(lum[mi].mean(), 8)) if mi.sum() > 30 else 0.0, 3)
        r['ncab'] = int(len(ys))
    # a cor: a mediana dos pixels de cabelo certo (sem os 15% mais claros)
    mc = cab > 0.7
    if mc.sum() >= 30:
        px = rgb[mc].astype(np.float32); lum = px @ [0.299, 0.587, 0.114]
        px = px[lum <= np.percentile(lum, 85)]
        cor = np.median(px, 0)
    else:
        cor = np.array([28, 22, 18], np.float32)   # sem cabelo à vista: o castanho-escuro (o raspado/careca não depende dela)
    r['cor'] = '#%02x%02x%02x' % tuple(int(round(c)) for c in cor)
    return r

def palpite(r):
    """A regra (o 1º palpite; a curadoria decide). A altura conta da testa (o ponto 10 do Face Landmarker, abaixo da linha do
    cabelo) ao alto do cabelo, em alturas do rosto: o crânio sozinho dá ~0,4 (a mediana dos 278 do Brasileirão: 0,48)."""
    if r is None: return 'degrade', 'sem rosto na foto'
    a, l, b, t, x = r['altura'], r['lados'], r['abaixo'], r['topo'], r['textura']
    if t < 0.2 and a < 0.42: return 'careca', 'alto da cabeça sem cabelo'
    if b > 0.05: return ('dreads' if x > 0.3 else 'longo' if b > 0.12 else 'medio'), 'cabelo abaixo das orelhas'
    if a > 0.72 and l > 0.4: return 'black_power', 'alto e largo'
    if x > 0.3 and a > 0.55: return 'cacheado', 'alto e texturizado'
    if x > 0.25: return 'curto_cacheado', 'texturizado'
    if a < 0.36: return 'raspado', 'rente'
    if a > 0.62 and x < 0.2: return 'topete', 'alto na frente'
    if x < 0.1 and l < 0.15: return 'curto_liso', 'liso e assentado'
    return 'degrade', 'curto'

fotos = sorted(glob.glob(os.path.join(pasta, liga + '-*.jpg')))
out = {}
for f in fotos:
    k = os.path.basename(f)[:-4]
    r = medir(f)
    est, motivo = palpite(r)
    ent = {'estilo': est, 'cor': (r or {}).get('cor', '#1c1612'), 'origem': 'regra conferida' if TUDO else 'regra', 'motivo': motivo}
    if k in CUR:
        c = CUR[k]
        if c.get('estilo') and c['estilo'] != est: ent.update(estilo=c['estilo'], origem='curadoria', motivo=c.get('motivo', 'conferido na foto'), regra=est)
        else: ent['origem'] = 'regra conferida'
        if c.get('cor'): ent.update(cor=c['cor'], cor_origem='curadoria')
    if r: ent['medidas'] = {x: r[x] for x in ('altura', 'lados', 'abaixo', 'topo', 'textura') if x in r}
    out[k] = ent
from collections import Counter
cont = Counter(v['estilo'] for v in out.values())
json.dump({
    'versao': 1,
    'conferido': 'todas as fotos, nas folhas de contato' if TUDO else 'só as da curadoria',
    'descricao': 'O penteado (render/cabelos-dados.js ESTILOS_CABELO) e a cor do cabelo (sRGB) de cada jogador com foto no TM, tirados '
                 'da foto (tools/humano/cabelos_fotos.py: a segmentação selfie_multiclass e o Face Landmarker do MediaPipe) e conferidos '
                 'olhando (origem "curadoria" = a escolha mudou na conferência, com o motivo e o palpite da regra).',
    'fotos': f'legacy-total-match/assets/jogadores/{liga}-*.jpg',
    'contagem': dict(sorted(cont.items(), key=lambda kv: -kv[1])),
    'jogadores': out,
}, open(saida, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'jogadores;', dict(cont))

if FOLHAS:
    os.makedirs(FOLHAS, exist_ok=True)
    T = 150; cols = 10; por = 60
    for i0 in range(0, len(fotos), por):
        lote = fotos[i0:i0 + por]; rows = (len(lote) + cols - 1) // cols
        fo = Image.new('RGB', (cols * T, rows * (T + 30)), (25, 25, 25)); d = ImageDraw.Draw(fo)
        for j, f in enumerate(lote):
            k = os.path.basename(f)[:-4]; e = out[k]
            x, y = (j % cols) * T, (j // cols) * (T + 30)
            fo.paste(Image.open(f).convert('RGB').resize((T, T)), (x, y))
            d.rectangle([x + T - 22, y + T + 2, x + T - 2, y + T + 28], fill=e['cor'])
            d.text((x + 2, y + T + 1), f'{i0 + j} {k.split("__")[1][:16]}', fill=(255, 255, 255))
            d.text((x + 2, y + T + 15), e['estilo'] + ('*' if e['origem'] == 'curadoria' else ''), fill=(255, 220, 0))
        fo.save(os.path.join(FOLHAS, f'folha-{i0 // por:02d}.jpg'), quality=88)
