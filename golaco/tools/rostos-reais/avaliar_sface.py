# A medida objetiva dos rostos reais (processo v3): o SFace (OpenCV Zoo: YuNet + face_recognition_sface_2021dec) entre o
# RENDER de frente da cabeça 3D com o rosto (cabeca_jogo.py: a cabeça do jogo, a textura e — se houver — a forma) e a FOTO
# do jogador no TM (legacy-total-match/assets/jogadores: a referência de identidade, a mesma do portão do fotos_html.py).
# Também a CONFUSÃO: a galeria são TODAS as fotos do TM da liga; o render de cada um não pode ficar mais parecido com outro
# jogador do que com ele mesmo.
# Uso: python -I avaliar_sface.py <golaco> <pasta com <liga>.json e <liga>/> <modelos> <saida.json> [--sem-forma] [--liga br]
#   (a pasta pode ser a de outra versão: o índice e as texturas de lá; --sem-forma = a cabeça única, a de antes)
import sys, os, json, glob, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cabeca_jogo import ler_corpo, render, camera
G, pasta, modelos, saida = sys.argv[1:5]
SEM_FORMA = '--sem-forma' in sys.argv
LIGA = sys.argv[sys.argv.index('--liga') + 1] if '--liga' in sys.argv else 'br'
lods = ler_corpo(G + '/assets/jogador'); h = lods[0]['cabeca']
molde = json.load(open(os.path.join(pasta, 'forma-molde.json'))) if os.path.exists(os.path.join(pasta, 'forma-molde.json')) else None
yn = cv2.FaceDetectorYN.create(modelos + '/face_detection_yunet_2023mar.onnx', '', (320, 320), 0.5)
sf = cv2.FaceRecognizerSF.create(modelos + '/face_recognition_sface_2021dec.onnx', '')


def vetor(img):
    if img.dtype != np.uint8: img = np.uint8(np.clip(img, 0, 1) * 255)
    hh, ww = img.shape[:2]; s = min(1.0, 1024 / max(hh, ww))
    im = cv2.resize(img, None, fx=s, fy=s) if s < 1 else img
    yn.setInputSize((im.shape[1], im.shape[0])); _, f = yn.detect(im)
    if f is None: return None
    f = max(f, key=lambda r: r[2] * r[3])
    v = sf.feature(sf.alignCrop(im, f)).ravel().astype(np.float64)
    return v / np.linalg.norm(v)


def forma_de(chave):
    """O deslocamento e a normal da LOD0 (a mesma conta do shader: int8 × 0,125 mm; int8 ÷ 127)."""
    arq = os.path.join(pasta, LIGA, chave + '.forma.bin')
    if SEM_FORMA or not molde or not os.path.exists(arq): return None
    b = open(arq, 'rb').read(); n0 = int(np.frombuffer(b[4:6], '<u2')[0])
    q = np.frombuffer(b[8:], np.int8).reshape(-1, 6).astype(np.float64)
    L = np.array(molde['lods'][0]['mexem'])
    dp = np.zeros_like(h['pos']); dn = np.zeros_like(h['pos'])
    dp[L] = q[:n0, :3] * 0.000125; dn[L] = q[:n0, 3:] / 127
    return dp, dn


fotos = sorted(glob.glob(os.path.join(G, '..', 'legacy-total-match', 'assets', 'jogadores', LIGA + '-*.jpg')))
gal = {}
for f in fotos:
    v = vetor(cv2.imread(f))
    if v is not None: gal[os.path.basename(f)[:-4]] = v
idx = json.load(open(os.path.join(pasta, LIGA + '.json')))
res = {}
# a câmera: de frente, a 0,75 m, 24° de campo; a luz de frente e um pouco de cima e do lado (o render que o portão do
# fotos_html.py e o MediaPipe veem bem)
CAM = camera([0.75, 1.655, 0.0], [0.03, 1.645, 0.0])
for k in sorted(idx):
    tex = cv2.imread(os.path.join(pasta, LIGA, k + '.webp')).astype(np.float32) / 255
    P, N = h['pos'], h['nor']
    fm = forma_de(k)
    if fm is not None:
        P = P + fm[0]; N = N + fm[1]; N = N / np.linalg.norm(N, axis=1, keepdims=True)
    r = render(P, N, h['uv'], h['idx'], tex, CAM, W=400, H=400, fov=24, luz=[1.0, 0.35, 0.25], amb=0.45)
    v = vetor(r['img'])
    if v is None or k not in gal: res[k] = {'s': None}; continue
    s = {g: float(v @ gv) for g, gv in gal.items()}
    outros = sorted(((x, g) for g, x in s.items() if g != k), reverse=True)
    res[k] = {'s': s[k], 'outro': outros[0][0], 'quem': outros[0][1], 'rank': 1 + sum(1 for x, _ in outros if x > s[k]), 'forma': fm is not None,
              'fonte': idx[k].get('foto', {}).get('fonte', 'commons')}
vals = np.array([r['s'] for r in res.values() if r['s'] is not None])
conf = sum(1 for r in res.values() if r['s'] is not None and r['outro'] > r['s'])
resumo = {'n': int(len(vals)), 'sem_deteccao': sum(1 for r in res.values() if r['s'] is None), 'mediana': float(np.median(vals)), 'p10': float(np.percentile(vals, 10)),
          'frac_040': float(np.mean(vals >= 0.40)), 'confusao': int(conf), 'galeria': len(gal)}
json.dump({'resumo': resumo, 'jogadores': res}, open(saida, 'w'), indent=0)
print(json.dumps(resumo))
