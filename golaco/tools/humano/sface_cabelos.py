# A identidade do rosto 3D com e sem o cabelo 3D (Etapa 5): o cosseno do SFace (OpenCV Zoo, Apache 2.0; o detector YuNet, MIT)
# entre o close de FRENTE da cabeça no jogo (tools/prints-cabelos.mjs: <chave>-frente.png com o cabelo, <chave>-antes.png sem)
# e a foto do jogador no TM (legacy-total-match/assets/jogadores/<chave>.jpg) — o mesmo critério da escolha das fotos dos rostos
# reais (tools/rostos-reais/README.md: a mesma pessoa deu 0,68–0,95; outras, ≤ 0,2). Só os jogadores com rosto real (o índice
# <liga>.json): sem ele a cabeça é a do Rocketbox e não há o que comparar.
# Uso (o venv com opencv-python-headless e numpy; -I): python -I sface_cabelos.py <pasta dos closes> <pasta das fotos do TM>
#   <índice dos rostos reais .json> <face_recognition_sface_2021dec.onnx> <face_detection_yunet_2023mar.onnx> [--json <saída>]
import sys, os, glob, json, numpy as np, cv2

pasta, fotos, indice, m_sface, m_yunet = sys.argv[1:6]
SAIDA = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
idx = json.load(open(indice))
rec = cv2.FaceRecognizerSF.create(m_sface, '')

def embutir(arq):
    im = cv2.imread(arq)
    if im is None: return None
    h, w = im.shape[:2]
    det = cv2.FaceDetectorYN.create(m_yunet, '', (w, h), 0.6, 0.3, 5000)
    _, faces = det.detect(im)
    if faces is None or not len(faces): return None
    f = faces[np.argmax(faces[:, 14])]          # o de maior confiança
    return rec.feature(rec.alignCrop(im, f))

res = {}
for arq in sorted(glob.glob(os.path.join(pasta, '*-frente.png'))):
    k = os.path.basename(arq)[:-len('-frente.png')]
    if k not in idx: continue
    ref = embutir(os.path.join(fotos, k + '.jpg'))
    if ref is None: continue
    r = {}
    for nome, a in (('antes', os.path.join(pasta, k + '-antes.png')), ('depois', arq)):
        e = embutir(a)
        r[nome] = None if e is None else round(float(rec.match(ref, e, cv2.FaceRecognizerSF_FR_COSINE)), 4)
    res[k] = r
pares = [(v['antes'], v['depois']) for v in res.values() if v['antes'] is not None and v['depois'] is not None]
a = np.array([p[0] for p in pares]); d = np.array([p[1] for p in pares])
resumo = {
    'n': len(pares), 'sem_rosto_no_render': sum(1 for v in res.values() if v['antes'] is None or v['depois'] is None),
    'antes': {'mediana': round(float(np.median(a)), 4), 'p10': round(float(np.percentile(a, 10)), 4)} if len(a) else None,
    'depois': {'mediana': round(float(np.median(d)), 4), 'p10': round(float(np.percentile(d, 10)), 4)} if len(d) else None,
    'depois_menos_antes': {'mediana': round(float(np.median(d - a)), 4), 'p10': round(float(np.percentile(d - a, 10)), 4)} if len(d) else None,
}
print(json.dumps(resumo, ensure_ascii=False))
for k, v in res.items(): print(k, v)
if SAIDA: json.dump({'resumo': resumo, 'jogadores': res}, open(SAIDA, 'w'), ensure_ascii=False, indent=1)
