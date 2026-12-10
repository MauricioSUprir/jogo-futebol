# A PARECENÇA dos rostos reais medida no JOGO (os closes de tools/rostos-reais/closes-jogo.mjs: a página de verdade, o
# corpo humano, a luz do jogo), não no render de Lambert do avaliar_sface.py:
#   (a) IDENTIDADE: o SFace (OpenCV Zoo: YuNet + face_recognition_sface_2021dec) do close de FRENTE contra a foto do jogador
#       no TM; a galeria = TODAS as fotos do TM da liga (278 no br). Separado em NÃO-CIRCULAR (a textura veio de outra foto,
#       a do Commons) e CIRCULAR (a textura veio da própria foto do TM): mediana, p10, % ≥ 0,40, confusão (outro jogador
#       mais parecido) e o 1º no ranking;
#   (b) FIDELIDADE "copia e cola": o close na POSE da foto de origem alinhado à foto (a semelhança pelos marcos do MediaPipe
#       das duas imagens), no oval do rosto (sem o que não é pele nem cabelo na foto: a mão, a gola): o SSIM do brilho
#       (Wang et al. 2004, janela gaussiana σ 1,5 no recorte de 256 px do rosto) e o ΔE2000 da cor mediana da pele (as
#       bochechas e a testa) — o render × a foto;
#   também a pose medida no render × a da foto (confere a câmera do closes-jogo.mjs).
# Uso: python -I medir_jogo.py <golaco> <pasta dos closes> <manifesto.json (a foto de origem: escolhida.arquivo)> <modelos>
#        <saida.json> [--liga br]   (item 54: a liga do índice e da galeria)
import sys, os, json, glob, math, numpy as np, cv2
import mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision

G, pasta, manif, modelos, saida = sys.argv[1:6]
LIGA = sys.argv[sys.argv.index('--liga') + 1] if '--liga' in sys.argv else 'br'
idx = json.load(open(os.path.join(G, 'assets/rostos-reais', LIGA + '.json')))
mapa = json.load(open(os.path.join(pasta, 'mapa.json')))['jogadores']
man = json.load(open(manif))
yn = cv2.FaceDetectorYN.create(modelos + '/face_detection_yunet_2023mar.onnx', '', (320, 320), 0.5)
sf = cv2.FaceRecognizerSF.create(modelos + '/face_recognition_sface_2021dec.onnx', '')
det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=mpt.BaseOptions(model_asset_path=modelos + '/face_landmarker.task'), num_faces=1, output_facial_transformation_matrixes=True))
seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=mpt.BaseOptions(model_asset_path=modelos + '/selfie_multiclass_256x256.tflite'), output_category_mask=True))


def vetor(img):
    hh, ww = img.shape[:2]; s = min(1.0, 1024 / max(hh, ww))
    im = cv2.resize(img, None, fx=s, fy=s) if s < 1 else img
    yn.setInputSize((im.shape[1], im.shape[0])); _, f = yn.detect(im)
    if f is None: return None
    f = max(f, key=lambda r: r[2] * r[3])
    v = sf.feature(sf.alignCrop(im, f)).ravel().astype(np.float64)
    return v / np.linalg.norm(v)


def marcos(img):
    r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(img, cv2.COLOR_BGR2RGB)))
    if not r.face_landmarks: return None, None
    h, w = img.shape[:2]
    L = np.array([[p.x * w, p.y * h] for p in r.face_landmarks[0]])
    M = np.array(r.facial_transformation_matrixes[0]); R = M[:3, :3] / np.linalg.norm(M[:3, 0])
    return L, (math.degrees(math.atan2(-R[2, 0], math.hypot(R[0, 0], R[1, 0]))), math.degrees(math.atan2(R[2, 1], R[2, 2])))


OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150,
        136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
# os marcos estáveis (os cantos dos olhos, o nariz, os cantos da boca, o queixo, as sobrancelhas): a semelhança render → foto
EST = [33, 133, 362, 263, 1, 4, 6, 168, 61, 291, 152, 70, 300, 105, 334, 98, 327]
BOCH = [[116, 117, 118, 119, 100, 142, 203, 206, 216, 192, 213, 147, 123], [345, 346, 347, 348, 329, 371, 423, 426, 436, 416, 433, 376, 352]]
TESTA = [109, 10, 338, 337, 336, 9, 107, 108, 151, 299, 69]
LADO = 256


def ssim(a, b, m):
    """O SSIM (Wang 2004; C1 = (0,01·255)², C2 = (0,03·255)², janela gaussiana σ 1,5) médio na máscara."""
    a = a.astype(np.float64); b = b.astype(np.float64)
    g = lambda x: cv2.GaussianBlur(x, (0, 0), 1.5)
    ma, mb = g(a), g(b); va = g(a * a) - ma * ma; vb = g(b * b) - mb * mb; cab = g(a * b) - ma * mb
    C1, C2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    s = ((2 * ma * mb + C1) * (2 * cab + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2))
    return float(s[m].mean())


def de2000(l1, l2):
    L1, a1, b1 = l1; L2, a2, b2 = l2
    C1, C2 = math.hypot(a1, b1), math.hypot(a2, b2); Cm = (C1 + C2) / 2
    G_ = 0.5 * (1 - math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)))
    a1p, a2p = a1 * (1 + G_), a2 * (1 + G_)
    C1p, C2p = math.hypot(a1p, b1), math.hypot(a2p, b2)
    h1p = math.degrees(math.atan2(b1, a1p)) % 360; h2p = math.degrees(math.atan2(b2, a2p)) % 360
    dL, dC = L2 - L1, C2p - C1p
    dh = h2p - h1p
    if C1p * C2p == 0: dh = 0
    elif dh > 180: dh -= 360
    elif dh < -180: dh += 360
    dH = 2 * math.sqrt(C1p * C2p) * math.sin(math.radians(dh / 2))
    Lm, Cmp = (L1 + L2) / 2, (C1p + C2p) / 2
    hm = (h1p + h2p) / 2 if abs(h1p - h2p) <= 180 else (h1p + h2p + 360) / 2
    if C1p * C2p == 0: hm = h1p + h2p
    T = 1 - 0.17 * math.cos(math.radians(hm - 30)) + 0.24 * math.cos(math.radians(2 * hm)) + 0.32 * math.cos(math.radians(3 * hm + 6)) - 0.20 * math.cos(math.radians(4 * hm - 63))
    dth = 30 * math.exp(-(((hm - 275) / 25) ** 2)); Rc = 2 * math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7))
    SL = 1 + 0.015 * (Lm - 50) ** 2 / math.sqrt(20 + (Lm - 50) ** 2); SC = 1 + 0.045 * Cmp; SH = 1 + 0.015 * Cmp * T
    RT = -math.sin(math.radians(2 * dth)) * Rc
    return math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH))


def lab(img): return cv2.cvtColor(np.clip(img.astype(np.float32) / 255, 0, 1), cv2.COLOR_BGR2Lab)


def pele_lab(img, L):
    m = np.zeros(img.shape[:2], np.uint8)
    for g in BOCH + [TESTA]: cv2.fillPoly(m, [cv2.convexHull(L[g].astype(np.int32))], 255)
    return np.median(lab(img)[m > 0], 0)


# (a) a galeria das fotos do TM
fotos_tm = sorted(glob.glob(os.path.join(G, '..', 'legacy-total-match', 'assets', 'jogadores', LIGA + '-*.jpg')))
gal = {}
for f in fotos_tm:
    v = vetor(cv2.imread(f))
    if v is not None: gal[os.path.basename(f)[:-4]] = v
res = {}
for k in sorted(mapa):
    r = {'fonte': idx.get(k, {}).get('foto', {}).get('fonte', 'commons')}
    fr = os.path.join(pasta, k + '-frente.png')
    v = vetor(cv2.imread(fr)) if os.path.exists(fr) else None
    if v is not None and k in gal:
        s = {g: float(v @ gv) for g, gv in gal.items()}
        outros = sorted(((x, g) for g, x in s.items() if g != k), reverse=True)
        r.update({'s': s[k], 'outro': outros[0][0], 'quem': outros[0][1], 'rank': 1 + sum(1 for x, _ in outros if x > s[k])})
    # (b) a fidelidade na pose da foto
    fo = os.path.join(pasta, k + '-foto.png')
    orig = (man.get(k + '.jpg') or {}).get('escolhida', {}).get('arquivo')
    if orig and not os.path.exists(orig) and r['fonte'] == 'tm':  # a foto do TM: a desta árvore
        orig = os.path.join(G, '..', 'legacy-total-match', 'assets', 'jogadores', os.path.basename(orig))
    if os.path.exists(fo) and orig and os.path.exists(orig):
        A, B = cv2.imread(fo), cv2.imread(orig)
        La, pa = marcos(A); Lb, pb = marcos(B)
        if La is not None and Lb is not None:
            M_, _ = cv2.estimateAffinePartial2D(La[EST].astype(np.float32), Lb[EST].astype(np.float32), method=cv2.LMEDS)
            # o recorte do rosto na foto: a caixa do oval com 8% de margem, levada a LADO × LADO
            x0, y0 = Lb[OVAL].min(0); x1, y1 = Lb[OVAL].max(0); mg = 0.08 * max(x1 - x0, y1 - y0)
            x0, y0, x1, y1 = x0 - mg, y0 - mg, x1 + mg, y1 + mg
            Sc = np.array([[LADO / (x1 - x0), 0, -x0 * LADO / (x1 - x0)], [0, LADO / (y1 - y0), -y0 * LADO / (y1 - y0)]])
            Mr = (np.vstack([Sc, [0, 0, 1]]) @ np.vstack([M_, [0, 0, 1]]))[:2]
            Ra = cv2.warpAffine(A, Mr, (LADO, LADO), flags=cv2.INTER_AREA if Mr[0, 0] < 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            Fb = cv2.warpAffine(B, Sc, (LADO, LADO), flags=cv2.INTER_AREA if Sc[0, 0] < 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            Lb2 = Lb @ Sc[:, :2].T + Sc[:, 2]
            m = np.zeros((LADO, LADO), np.uint8); cv2.fillPoly(m, [Lb2[OVAL].astype(np.int32)], 1)
            cat = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(Fb, cv2.COLOR_BGR2RGB))).category_mask.numpy_view()
            m = (m > 0) & np.isin(cv2.resize(cat, (LADO, LADO), interpolation=cv2.INTER_NEAREST), (1, 3))
            m = cv2.erode(m.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            ya, yb = lab(Ra)[..., 0] * 2.55, lab(Fb)[..., 0] * 2.55
            pr, pf = pele_lab(Ra, Lb2), pele_lab(Fb, Lb2)
            r.update({'ssim': ssim(ya, yb, m), 'de_pele': de2000(pf, pr), 'pele_foto': [round(float(x), 1) for x in pf], 'pele_jogo': [round(float(x), 1) for x in pr],
                      'pose_jogo': [round(x, 1) for x in pa], 'pose_foto': [round(x, 1) for x in pb], 'area': int(m.sum())})
            cv2.imwrite(os.path.join(pasta, k + '-alinhado.png'), np.hstack([Fb, Ra]))
    res[k] = r


def resumo(sel):
    vs = np.array([r['s'] for r in sel if 's' in r])
    if not len(vs): return {}
    conf = sum(1 for r in sel if 's' in r and r['outro'] > r['s'])
    out = {'n': int(len(vs)), 'mediana': round(float(np.median(vs)), 3), 'p10': round(float(np.percentile(vs, 10)), 3),
           'frac_040': round(float(np.mean(vs >= 0.40)), 3), 'confusao': round(conf / len(vs), 3), 'primeiro': round(float(np.mean([r['rank'] == 1 for r in sel if 's' in r])), 3)}
    ss = [r['ssim'] for r in sel if 'ssim' in r]; de = [r['de_pele'] for r in sel if 'de_pele' in r]
    if ss: out.update({'ssim_med': round(float(np.median(ss)), 3), 'de_pele_med': round(float(np.median(de)), 2), 'n_fid': len(ss)})
    return out


tudo = list(res.values())
R = {'todos': resumo(tudo), 'nao_circular': resumo([r for r in tudo if r['fonte'] != 'tm']), 'circular': resumo([r for r in tudo if r['fonte'] == 'tm']),
     'sem_deteccao': sum(1 for r in tudo if 's' not in r), 'galeria': len(gal)}
json.dump({'resumo': R, 'jogadores': res}, open(saida, 'w'), indent=0)
print(json.dumps(R, indent=1))
