# A IDENTIDADE da própria foto do TM (item 54, 02/12): a foto do TM é a referência de identidade de todo o processo (o SFace
# das candidatas é contra ela), então uma foto do TM de OUTRA pessoa passa em tudo — na Premier League eram quatro: o Shea
# Charles (um general homônimo, "Charles W. Shea"), o Ao Tanaka (o recorte do Wilfried Gnonto), o Charly Alcaraz (o tenista
# Carlos Alcaraz) e o Mathias Jensen (um homônimo do Brøndby). Duas conferências:
#   1. a foto principal do item do Wikidata do jogador (P18, pela PÁGINA da entidade: commons_paginas.py) contra a foto do TM:
#      o mesmo arquivo = confirmada; outro arquivo = o SFace entre as duas (a miniatura de 500 por thumb.wikimedia.org);
#   2. --pares: as fotos do TM da liga parecidas demais entre jogadores DIFERENTES (SFace ≥ 0,5: a foto de um no lugar da de outro).
# O SFace baixo NÃO prova a troca (a P18 com o rosto pequeno, de lado ou com outra pessoa maior na foto): as abaixo de 0,25 se
# olham lado a lado (a foto do TM e a P18) antes de tirar.
# Uso: python -I identidade_tm.py <CREDITOS-imagens.md> <pasta das fotos do TM> <modelos> <cache> <saida.json> <liga> [--pares]
import sys, os, re, json, time, glob, hashlib, urllib.parse, urllib.request, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commons_paginas import entidade_html
cred, tm, mod, cache, saida, liga = sys.argv[1:7]
os.makedirs(cache, exist_ok=True)
yn = cv2.FaceDetectorYN.create(mod + '/face_detection_yunet_2023mar.onnx', '', (320, 320), 0.5)
sf = cv2.FaceRecognizerSF.create(mod + '/face_recognition_sface_2021dec.onnx', '')
def vet(im):
    if im is None: return None
    s = min(1.0, 1024 / max(im.shape[:2])); im = cv2.resize(im, None, fx=s, fy=s) if s < 1 else im
    yn.setInputSize((im.shape[1], im.shape[0])); _, r = yn.detect(im)
    if r is None: return None
    r = max(r, key=lambda x: x[2] * x[3]); v = sf.feature(sf.alignCrop(im, r)).ravel(); return v / np.linalg.norm(v)
if '--pares' in sys.argv:
    V = {}
    for f in sorted(glob.glob(os.path.join(tm, liga + '-*.jpg'))):
        v = vet(cv2.imread(f))
        if v is not None: V[os.path.basename(f)[:-4]] = v
    ks = list(V); M = np.array([V[k] for k in ks]); S = M @ M.T
    for i in range(len(ks)):
        for j in range(i + 1, len(ks)):
            if S[i, j] >= 0.5: print(f'{S[i, j]:.3f} {ks[i]} {ks[j]}')
    sys.exit(0)
def pegar(url):
    ch = os.path.join(cache, hashlib.sha1(url.encode()).hexdigest())
    if os.path.exists(ch): d = open(ch, 'rb').read(); return None if d == b'__404__' else d
    for k in range(4):
        time.sleep(1.0)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'GolacoRostos/1.0 (busca de fotos livres; python-urllib)'}), timeout=60) as r: d = r.read()
            open(ch, 'wb').write(d); return d
        except urllib.error.HTTPError as e:
            if e.code in (404, 400): open(ch, 'wb').write(b'__404__'); return None
            time.sleep(10 * (k + 1))
        except Exception: time.sleep(3)
    return None
def mini(t, w):
    n = t.replace(' ', '_'); h = hashlib.md5(n.encode()).hexdigest(); q = urllib.parse.quote(n)
    return f'https://thumb.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{w}px-{q}'
L = {}
for l in open(cred, encoding='utf-8'):
    m = re.match(r'- `(' + re.escape(liga) + r'-[^`]+__[^`]+)\.jpg`', l)
    if m and os.path.exists(os.path.join(tm, m.group(1) + '.jpg')): L[m.group(1)] = l
res = json.load(open(saida)) if os.path.exists(saida) else {}
for k, l in L.items():
    if k in res: continue
    q = re.search(r'wikidata\.org/wiki/(Q\d+)', l); mt = re.search(r'wiki/File(?::|%3A)(\S+)', l)
    tmf = urllib.parse.unquote(mt.group(1)).replace('_', ' ') if mt else ''
    b = pegar(f'https://www.wikidata.org/wiki/{q.group(1)}') if q else None
    d = entidade_html(b.decode('utf-8', 'replace'), q.group(1)) if b else None
    p18 = [x['mainsnak']['datavalue']['value'] for x in (d['entities'][q.group(1)]['claims'].get('P18', []) if d else [])]
    r = {'p18': p18[0] if p18 else None, 'igual': bool(p18) and p18[0] == tmf}
    if p18 and not r['igual']:
        im = None
        for w in (500, 330):
            bb = pegar(mini(p18[0], w))
            if bb: im = cv2.imdecode(np.frombuffer(bb, np.uint8), cv2.IMREAD_COLOR); break
        a, v = vet(cv2.imread(os.path.join(tm, k + '.jpg'))), vet(im)
        r['s'] = None if a is None or v is None else round(float(a @ v), 3)
    res[k] = r; json.dump(res, open(saida, 'w'), indent=0)
duv = sorted((v.get('s') if v.get('s') is not None else -1, k) for k, v in res.items() if k in L and v['p18'] and not v['igual'] and (v.get('s') is None or v['s'] < 0.25))
print(f'{len(L)} fotos; a P18 é a própria foto em {sum(1 for k in L if res[k]["igual"])}; para olhar (SFace < 0,25 ou sem rosto): {len(duv)}')
for s, k in duv: print(f'  {s:.3f} {k} | P18: {res[k]["p18"]}')
