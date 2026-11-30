# A foto do jogador na pele da cabeça do Rocketbox (UV da própria cabeça). Processo v3 (28/11): os marcos e a UV de cada
# marco vêm do MOLDE (molde.py: a cabeça do JOGO, lida de assets/jogador/corpo.bin, sem o Blender), os mesmos que a FORMA
# da cabeça usa (forma.py) — a textura cai certa na forma nova. Os 898 triângulos da malha canônica do MediaPipe levam a
# foto para a UV. O lado escondido do rosto sai do lado visível ESPELHADO (o par simétrico de cada marco); a borda do rosto
# se mistura com a pele da cabeça, que ganha o tom da foto.
# Uso: python -I rosto_na_cabeca.py <marcos.json> <foto> <molde.npz> <golaco> <canonical.obj> <saida_dir> <selfie_multiclass.tflite>
#        [<foto do TM> (o tom da pele pela média das duas)]
import sys, os, json, math, functools, numpy as np, cv2
print = functools.partial(print, flush=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from canon import carregar
from cabeca_jogo import ler_corpo
marcos, foto, moldef, G, obj, saida, segmod = sys.argv[1:8]
GOLACO = G  # (o G vira a média local no 6a)
fototm = sys.argv[8] if len(sys.argv) > 8 else None
os.makedirs(saida, exist_ok=True)
D = json.load(open(marcos))
Lf = np.array(D[foto]['L'])
MO = np.load(moldef)
Lr = MO['Ls']; uvr = MO['UVr'][:468]
V, cuv, tri, _ = carregar(obj)
_h = ler_corpo(G + '/assets/jogador')[0]['cabeca']
P, T3 = _h['pos'], _h['idx']; TUV = _h['uv'][T3]
rend = os.path.splitext(moldef)[0] + '_frente.png'
headtex = G + '/assets/jogador/cabeca-rb.webp'

# 2) a textura da cabeça (2048²) e a da foto
# v4 (29/11, "copia e cola"): a textura de trabalho em 2048² (a da cabeça do Rocketbox, sem reamostrar): o jogo recebe a
# cabeça em 512² e o RETÂNGULO DO ROSTO em 512² à parte (processar_liga.py: <chave>.rosto.webp) — ~2,4× os pixels do rosto
# de antes. ROSTO_S=1024 refaz na resolução do v3. KP: os tamanhos em pixel do v3 (pensados em 1024) na escala nova
S = int(os.environ.get('ROSTO_S', 2048)); KP = S / 1024
H = cv2.resize(cv2.imread(headtex)[:, :, :3], (S, S), interpolation=cv2.INTER_CUBIC if S > 2048 else cv2.INTER_AREA).astype(np.float32) / 255
F = cv2.imread(foto).astype(np.float32) / 255
from tom_pele import normalizar, faixa_pele  # (o tom da pele: a mesma conta das cores das fotos do TM, cores_fotos.py)

# v4: o RUÍDO da foto (ISO alto do estádio, compressão) sai antes de virar textura: o NL-means (Buades, Coll e Morel 2005) com
# a força pelo tamanho do rosto (os olhos a ~200 px), a cor mais que o brilho (as franjas roxas e verdes em volta dos olhos)
if os.environ.get('ROSTO_RUIDO', '1') == '1':
    _io = float(np.hypot(*(Lf[33, :2] - Lf[263, :2])))
    _h = float(np.clip(_io / 60, 2, 5))
    F = cv2.fastNlMeansDenoisingColored(np.uint8(np.clip(F, 0, 1) * 255), None, _h, _h * 2, 5, 15).astype(np.float32) / 255
F = normalizar(F, Lf)
# v3: o TOM da pele pela média com a foto do TM (outra foto, outra luz: o tom de uma foto só era o tom da luz dela)
F2 = None
if fototm and D.get(fototm):
    F2 = normalizar(cv2.imread(fototm).astype(np.float32) / 255, np.array(D[fototm]['L']))

def rasterizar(uvp, S):
    """triângulo e baricêntricas de cada pixel da textura (y = (1 - v) * S)."""
    Pp = np.stack([uvp[:, 0] * S, (1 - uvp[:, 1]) * S], 1)
    tid = np.full((S, S), -1, np.int32); bar = np.zeros((S, S, 3), np.float32)
    ys, xs = np.mgrid[0:S, 0:S].astype(np.float32); xs += 0.5; ys += 0.5
    for k, (a, b, c) in enumerate(tri):
        if np.isnan(Pp[[a, b, c]]).any(): continue
        A, B, C = Pp[a], Pp[b], Pp[c]
        x0, x1 = int(max(0, math.floor(min(A[0], B[0], C[0])))), int(min(S - 1, math.ceil(max(A[0], B[0], C[0]))))
        y0, y1 = int(max(0, math.floor(min(A[1], B[1], C[1])))), int(min(S - 1, math.ceil(max(A[1], B[1], C[1]))))
        if x1 < x0 or y1 < y0 or (x1 - x0) * (y1 - y0) > S * S / 16: continue
        X, Y = xs[y0:y1 + 1, x0:x1 + 1], ys[y0:y1 + 1, x0:x1 + 1]
        d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
        if abs(d) < 1e-9: continue
        l1 = ((B[1] - C[1]) * (X - C[0]) + (C[0] - B[0]) * (Y - C[1])) / d
        l2 = ((C[1] - A[1]) * (X - C[0]) + (A[0] - C[0]) * (Y - C[1])) / d
        l3 = 1 - l1 - l2
        dentro = (l1 >= -1e-4) & (l2 >= -1e-4) & (l3 >= -1e-4)
        sub = tid[y0:y1 + 1, x0:x1 + 1]; sb = bar[y0:y1 + 1, x0:x1 + 1]
        sub[dentro] = k; sb[dentro] = np.stack([l1, l2, l3], -1)[dentro]
    return tid, bar
tid, bar = rasterizar(uvr, S)
cobre = tid >= 0
tt = np.where(cobre, tid, 0)
def interp(val):  # val por vértice (468, c) -> por pixel
    return bar[..., 0:1] * val[tri[tt, 0]] + bar[..., 1:2] * val[tri[tt, 1]] + bar[..., 2:3] * val[tri[tt, 2]]

# 3) o par simétrico de cada marco (a malha canônica é simétrica em x) e a visibilidade de cada vértice na foto
par = np.array([int(np.argmin(np.linalg.norm(V - np.array([-v[0], v[1], v[2]]), axis=1))) for v in V])
P3 = np.stack([Lf[:468, 0], -Lf[:468, 1], -Lf[:468, 2]], 1)
N = np.zeros_like(P3)
for a, b, c in tri:
    n = np.cross(P3[b] - P3[a], P3[c] - P3[a]); N[a] += n; N[b] += n; N[c] += n
N /= np.linalg.norm(N, axis=1, keepdims=True)
if N[:, 2].mean() < 0: N = -N
vis = np.clip(N[:, 2], 0, 1)
# a foto amostrada pelos marcos (o lado de cada pixel) e ESPELHADA (os marcos do par do outro lado)
src = interp(Lf[:468, :2]); srcm = interp(Lf[par, :2])
Fx = cv2.remap(F, src[..., 0].astype(np.float32) - 0.5, src[..., 1].astype(np.float32) - 0.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
Fm = cv2.remap(F, srcm[..., 0].astype(np.float32) - 0.5, srcm[..., 1].astype(np.float32) - 0.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
vp = interp(vis[:, None])[..., 0]; vm = interp(vis[par][:, None])[..., 0]
# onde o lado da foto está pouco visível e o simétrico está bem visível, entra o espelhado
a = np.clip((vp - 0.10) / 0.18, 0, 1)
a = np.where(vp >= vm, 1.0, a)
# v3: a LUZ DE LADO (sol duro, refletor do estádio: metade do rosto 20–40 L* mais escura) — com as bochechas da foto
# diferentes em mais de 8 L*, o lado de SOMBRA vem do lado de luz espelhado (a mistura pela diferença local do brilho, em
# 8 L*), e o tirar da luz (6a) cuida do resto. Sem isso a sombra ficava gravada na pele e o jogo punha a dele por cima
_BE = [116, 117, 118, 119, 100, 142, 203, 206, 216, 192, 213, 147, 123]; _BD = [345, 346, 347, 348, 329, 371, 423, 426, 436, 416, 433, 376, 352]
def _medL(g):
    m = np.zeros(F.shape[:2], np.uint8); cv2.fillPoly(m, [cv2.convexHull(Lf[g, :2].astype(np.int32))], 255)
    return float(np.median(cv2.cvtColor(np.clip(F, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)[..., 0][m > 0]))
_LE, _LD = _medL(_BE), _medL(_BD)
ASSIM = abs(_LE - _LD)
# v4: o lado BOM é o mais perto de uma exposição normal (L* 58), não sempre o mais claro: com o sol estourando metade do rosto
# (o Vitor Bueno: as bochechas a 53 e 90 L*), o lado claro é o estragado — o espelhado dele virava manchas brancas e vermelhas
CLARO_BOM = abs(max(_LE, _LD) - 58) <= abs(min(_LE, _LD) - 58)
peso_luz = float(np.clip((ASSIM - 8) / 8, 0, 1)) if os.environ.get('ROSTO_ESPELHA', '1') == '1' else 0.0
if peso_luz > 0:
    _sg = S * 0.02
    _lx = cv2.GaussianBlur(cv2.cvtColor(np.clip(Fx, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)[..., 0], (0, 0), _sg)
    _lm = cv2.GaussianBlur(cv2.cvtColor(np.clip(Fm, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)[..., 0], (0, 0), _sg)
    al = np.clip(0.5 + (_lx - _lm) / 16 * (1 if CLARO_BOM else -1), 0, 1)
    a = a * (1 - peso_luz * (1 - al))
print('luz de lado: bochechas %.1f L* de diferença, peso %.2f, o lado bom: o %s' % (ASSIM, peso_luz, 'claro' if CLARO_BOM else 'escuro'))
# v5 (30/11, as manchas; dono: "nas faces dos jogadores, tem algumas manchas ... as cores e rostos tem que ser iguais"): o lado
# que NÃO é pele na foto perde para o outro. No rosto virado, a malha do lado escondido passa da silhueta e cai no fundo (a
# grama, a arquibancada, a camisa): a mancha VERDE na bochecha do Danilo Pereira era a grama atrás do rosto, escolhida pela luz
# de lado (a grama clara "ganhava" do lado da sombra). A validade de cada ponto da foto = o segmentador (pele do rosto ou do
# corpo 1; cabelo 0,35; o resto 0) × a cor perto do tom da pele da foto (a grama e a camisa colorida ficam longe); cada pixel da
# UV fica com o lado que é pele, na proporção de antes quando os dois são. Depois a mistura é suavizada (σ 0,6% da textura:
# o "a" de antes tinha quinas — a linha escura ao lado do nariz do Walter Kannemann era a borda dura entre os dois lados).
V5 = os.environ.get('ROSTO_V5', '1') == '1'
# (as partes do v5 uma a uma, para medir: ROSTO_V5_ESPELHO, _TETO, _FAIXAS, _TOM, _MATIZ = 0 desliga a parte)
V5P = {p: V5 and os.environ.get('ROSTO_V5_' + p, '1') == '1' for p in ('ESPELHO', 'TETO', 'FAIXAS', 'TOM', 'MATIZ')}
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
seg0 = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(base_options=BaseOptions(model_asset_path=segmod), output_category_mask=True))
cat0 = seg0.segment(mp.Image.create_from_file(foto)).category_mask.numpy_view().astype(np.uint8)
cat0 = cv2.resize(cat0, (F.shape[1], F.shape[0]), interpolation=cv2.INTER_NEAREST)
IO_F = float(np.hypot(*(Lf[33, :2] - Lf[263, :2])))   # a distância entre os cantos de fora dos olhos na foto (px)
if V5P['ESPELHO']:
    _labF = cv2.cvtColor(np.clip(F, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)
    _ov = np.zeros(F.shape[:2], np.uint8)
    _OV = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
    _cen = Lf[_OV, :2].mean(0); cv2.fillPoly(_ov, [((Lf[_OV, :2] - _cen) * 0.8 + _cen).astype(np.int32)], 1)
    _pp = (_ov > 0) & (cat0 == 3)
    _tom0 = np.median(_labF[_pp], 0) if _pp.sum() > 50 else np.median(_labF[_ov > 0], 0)
    _dab = np.hypot(_labF[..., 1] - _tom0[1], _labF[..., 2] - _tom0[2])
    val = np.where(np.isin(cat0, (2, 3)), 1.0, np.where(cat0 == 1, 0.35, 0.0)).astype(np.float32) * np.exp(-(_dab / 14.0) ** 2).astype(np.float32)
    val = cv2.GaussianBlur(val, (0, 0), max(1.0, IO_F * 0.01))
    vx = cv2.remap(val, src[..., 0].astype(np.float32) - 0.5, src[..., 1].astype(np.float32) - 0.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    vmv = cv2.remap(val, srcm[..., 0].astype(np.float32) - 0.5, srcm[..., 1].astype(np.float32) - 0.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    _num = a * vx; _den = _num + (1 - a) * vmv
    a = np.where(_den > 0.05, _num / np.maximum(_den, 1e-6), a).astype(np.float32)
    a = np.where(cobre, cv2.GaussianBlur(a, (0, 0), S * 0.006), a)
    print('v5: lado sem pele trocado em %.1f%% do rosto' % (100 * float(((vx < 0.3) & (vmv >= 0.3) & cobre).sum()) / max(1, cobre.sum())))
face = Fx * a[..., None] + Fm * (1 - a[..., None])
print('espelhado (pixels com < 50% da foto):', int(((a < 0.5) & cobre).sum()))

# 4) o tom da pele: mediana da foto nas bochechas e na testa; a mesma região no render da cabeça
BOCH = [116, 117, 118, 119, 100, 142, 203, 206, 216, 192, 213, 147, 123, 345, 346, 347, 348, 329, 371, 423, 426, 436, 416, 433, 376, 352]
TESTA = [109, 10, 338, 337, 336, 9, 107, 108, 151, 299, 69]
def regiao(img, L, idx):
    m = np.zeros(img.shape[:2], np.uint8)
    for grupo in (idx[:13], idx[13:26]) if len(idx) > 13 else (idx,):
        cv2.fillPoly(m, [cv2.convexHull(L[grupo, :2].astype(np.int32))], 255)
    return m > 0
def lab(img): return cv2.cvtColor(np.clip(img, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)
Rimg = cv2.imread(rend).astype(np.float32) / 255
mf = regiao(F, Lf, BOCH) | regiao(F, Lf, TESTA); mr = regiao(Rimg, Lr, BOCH) | regiao(Rimg, Lr, TESTA)
tf = np.median(lab(F)[mf], 0); tr = np.median(lab(Rimg)[mr], 0)
if F2 is not None and fototm != foto:
    _L2 = np.array(D[fototm]['L'])
    tf2 = np.median(lab(F2)[regiao(F2, _L2, BOCH) | regiao(F2, _L2, TESTA)], 0)
    # v4: o tom é o da PRÓPRIA foto (o dono: "o tom real de pele dela"); ROSTO_TOM_TM = o peso da foto do TM (v3: 0,5)
    _wtm = float(os.environ.get('ROSTO_TOM_TM', 0.0))
    print('tom da foto do TM Lab', tf2.round(1), 'peso', _wtm); tf = (1 - _wtm) * tf + _wtm * tf2
print('tom foto Lab', tf.round(1), 'cabeça', tr.round(1))
# o tom de PELE de verdade fica numa faixa de cor (a* 7–24, b* 9–30, matiz 35–72°): a luz verde do gramado, o casaco ou a
# sombra azulada da foto puxavam o tom para o cinza-esverdeado; a cor vai para o ponto mais perto dentro da faixa (o L*
# fica: a exposição já foi conferida pela pele)
tf, _mudou = faixa_pele(tf, V5P['MATIZ'])
if _mudou: print('tom levado à faixa de pele:', tf.round(1))

# 5) a pele da cabeça (fora do rosto) ganha o tom da foto: deslocamento em Lab só onde é pele (perto do tom da cabeça)
HL = lab(H)
dist = np.sqrt(((HL[..., 1] - tr[1]) ** 2 + (HL[..., 2] - tr[2]) ** 2)) + np.maximum(0, (tr[0] - 25) - HL[..., 0]) * 0.6
pele = np.clip(1 - (dist - 10) / 12, 0, 1)
pele = cv2.GaussianBlur(pele.astype(np.float32), (0, 0), 3 * KP)
HL2 = HL.copy()
cont0, _ = cv2.findContours(cobre.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
ch0 = np.zeros((S, S), np.uint8); cv2.drawContours(ch0, cont0, -1, 1, -1)
pele = np.maximum(pele, cv2.GaussianBlur(ch0.astype(np.float32), (0, 0), S * 0.01))
for c in range(3): HL2[..., c] = HL[..., c] + (tf[c] - tr[c]) * pele
H2 = cv2.cvtColor(HL2.astype(np.float32), cv2.COLOR_Lab2BGR)
HL2 = lab(H2)

# o contorno de fora da malha do rosto na UV (sem os buracos dos olhos e da boca)
cont, _ = cv2.findContours(cobre.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cheio = np.zeros((S, S), np.uint8); cv2.drawContours(cheio, cont, -1, 1, -1)
perto_rosto = cv2.dilate(cheio, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(S * 0.06) | 1,) * 2)) > 0
# 5b) o cabelo: a cor do cabelo da foto (segmentador, classe 1) no cabelo da cabeça (o que não é pele, na metade de cima,
# FORA do rosto: os olhos, as sobrancelhas e a boca da textura não são pele e ganhavam a cor do cabelo — as manchas
# marrons em volta dos olhos)
# (a segmentação da foto: cat0, feita antes do espelho)
cab_px = cv2.erode((cat0 == 1).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
if cab_px.sum() > 200:
    # o brilho do sol no cabelo puxava a mediana para o cinza: o L de um tom mais escuro (30%) e a cor da metade escura
    LF = lab(F)[cab_px]
    l30, l50 = np.percentile(LF[:, 0], 30), np.percentile(LF[:, 0], 50)
    esc = LF[LF[:, 0] <= l50]
    cor_cab = np.array([l30, np.median(esc[:, 1]), np.median(esc[:, 2])])
    # v3: a cor do cabelo no matiz dos cabelos de verdade (do preto ao loiro: a* 0–18, b* 0–32; o escuro com pouco croma): a
    # luz azul do estádio ou do telão e o fundo verde que vazavam no recorte deixavam o cabelo azulado ou esverdeado
    cor_cab[1] = float(np.clip(cor_cab[1], 0, 18)); cor_cab[2] = float(np.clip(cor_cab[2], 0, 32))
    if cor_cab[0] < 30:
        _c = float(np.hypot(cor_cab[1], cor_cab[2]))
        if _c > 10: cor_cab[1:] *= 10 / _c
    yy0 = np.arange(S)[:, None] / S
    m_cab = (1 - pele) * (yy0 < 0.5) * (HL2[..., 0] > 3) * (~perto_rosto)
    m_cab = cv2.GaussianBlur(m_cab.astype(np.float32), (0, 0), 2 * KP)
    cab_tex = np.median(HL2[(m_cab > 0.8)], 0) if (m_cab > 0.8).sum() > 100 else cor_cab
    for c in range(3): HL2[..., c] = HL2[..., c] + (cor_cab[c] - cab_tex[c]) * m_cab * (0.9 if c == 0 else 0.8)
    H2 = cv2.cvtColor(HL2.astype(np.float32), cv2.COLOR_Lab2BGR)
    print('cabelo foto Lab', cor_cab.round(1), 'textura', np.round(cab_tex, 1))

# 6) o rosto por cima. A borda da malha do MediaPipe passa rente ao contorno do rosto (pega fundo e gola da foto): a
# mistura começa 1% para dentro e sobe em 3,5%; e só onde o segmentador vê pele do rosto, cabelo ou barba na foto
cat = cat0  # (a mesma segmentação)
ok_px = (~np.isin(cat, (0, 4))).astype(np.float32)
ok_px = cv2.erode(ok_px, np.ones((5, 5), np.uint8))
# o miolo do rosto (sobrancelhas, olhos, nariz, boca, queixo) vem sempre da foto: o contorno do rosto encolhido 18%
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
cen = Lf[OVAL, :2].mean(0); miolo = np.zeros(F.shape[:2], np.uint8)
cv2.fillPoly(miolo, [((Lf[OVAL, :2] - cen) * 0.82 + cen).astype(np.int32)], 255)
miolo = cv2.GaussianBlur(miolo.astype(np.float32) / 255, (0, 0), 6)
ok_px = np.maximum(ok_px, miolo)
okuv = cv2.remap(ok_px, src[..., 0].astype(np.float32) - 0.5, src[..., 1].astype(np.float32) - 0.5, cv2.INTER_LINEAR)
# a malha do MediaPipe tem buracos nos olhos e na boca: o contorno de fora fechado (sem os buracos) manda na mistura, e o
# miolo dos buracos (pálpebras, lábios) é preenchido com a própria foto em volta (inpaint)
buraco = (cheio > 0) & ~cobre
f8 = np.uint8(np.clip(face, 0, 1) * 255)
f8 = cv2.inpaint(f8, buraco.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)
face = np.where(buraco[..., None], f8.astype(np.float32) / 255, face)
okuv = np.where(buraco, 1.0, okuv)
# 5c) v4: o CABELO NA TESTA não é pele (o cacho molhado do Gustavo Gómez virava um "V" escuro no meio da testa; a franja de
# quem tem cabelo comprido, uma faixa escura). Onde o segmentador vê cabelo (classe 1) na TESTA — o polígono da linha de
# cima do rosto até o alto das sobrancelhas, na UV —, a pele vem da pele LIMPA da própria testa (inpaint de Telea a partir
# só dela, em 1/4 da resolução: a cor e o degradê da testa, sem puxar a sobrancelha nem o fundo de fora da malha). O cabelo
# 3D cobre a linha do cabelo; o couro pinta o resto
TESTA_POL = [21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251, 300, 293, 334, 296, 336, 9, 107, 66, 105, 63, 70]
_uvt = uvr[TESTA_POL].copy()
# a linha de baixo (o alto das sobrancelhas) sobe 20% para a de cima: os pelos de cima da sobrancelha ficam de fora
_uvt[11:] = _uvt[11:] + 0.2 * (_uvt[10::-1][:11] - _uvt[11:])
_uvt[16] = uvr[9]  # o 9 (o meio, sem sobrancelha) não sobe
_pol = np.stack([_uvt[:, 0] * S, (1 - _uvt[:, 1]) * S], 1)
mtesta = np.zeros((S, S), np.uint8); cv2.fillPoly(mtesta, [np.round(_pol).astype(np.int32)], 1)
# e a glabela (entre as sobrancelhas, até o 8)
_gl = np.stack([uvr[[107, 9, 336, 8], 0] * S, (1 - uvr[[107, 9, 336, 8], 1]) * S], 1)
cv2.fillPoly(mtesta, [np.round(_gl).astype(np.int32)], 1)
_cabf = cv2.dilate((cat0 == 1).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32)
cabuv = a * cv2.remap(_cabf, src[..., 0].astype(np.float32) - 0.5, src[..., 1].astype(np.float32) - 0.5, cv2.INTER_LINEAR) \
    + (1 - a) * cv2.remap(_cabf, srcm[..., 0].astype(np.float32) - 0.5, srcm[..., 1].astype(np.float32) - 0.5, cv2.INTER_LINEAR)
# e os fios que o segmentador (256²) não pega: na testa, o que fica ≥ LIM L* abaixo da mediana local da pele (21% da testa).
# Duas passadas: na 1ª a franja escurece a mediana (a ponta dos fios escapava: a mancha no meio da testa do Maurício); na 2ª,
# com a franja já trocada pela pele, o que sobrou de escuro sai
def escuros(face, lim):
    _Lf = lab(face)[..., 0]; _q = S // 8
    _Lq = cv2.resize(np.where(mtesta > 0, _Lf, np.nan).astype(np.float32), (_q, _q), interpolation=cv2.INTER_AREA)
    _med = np.nanmedian(_Lf[mtesta > 0]) if (mtesta > 0).any() else 50.0
    _Lq = np.where(np.isfinite(_Lq), _Lq, _med).astype(np.float32)
    _loc = cv2.resize(cv2.medianBlur(np.clip(_Lq * 2.55, 0, 255).astype(np.uint8), int(_q * 0.21) | 1).astype(np.float32) / 2.55, (S, S), interpolation=cv2.INTER_LINEAR)
    return (_Lf < _loc - lim) & (mtesta > 0)
def limpar_testa(face, marca, regiao=None):
    regiao = mtesta if regiao is None else regiao
    _d = int(S * 0.010) | 1
    marca = cv2.dilate(marca.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (_d, _d))).astype(bool) & (regiao > 0)
    frac = float(marca.sum() / max(1, regiao.sum()))
    if frac <= 0.002 or os.environ.get('ROSTO_TESTA', '1') != '1': return face, frac
    limpa = (regiao > 0) & ~marca & cobre
    q = S // 4
    f8q = cv2.resize(np.uint8(np.clip(face, 0, 1) * 255), (q, q), interpolation=cv2.INTER_AREA)
    kq = cv2.erode(cv2.resize(limpa.astype(np.uint8), (q, q), interpolation=cv2.INTER_NEAREST), np.ones((3, 3), np.uint8))
    if kq.sum() >= 0.03 * max(1, cv2.resize(regiao.astype(np.uint8), (q, q), interpolation=cv2.INTER_NEAREST).sum()):
        ench = cv2.resize(cv2.inpaint(f8q, (1 - kq) * 255, 5, cv2.INPAINT_TELEA), (S, S), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255
    else:  # quase toda a testa coberta: o tom da pele
        ench = np.broadcast_to(cv2.cvtColor(np.float32([[tf]]), cv2.COLOR_Lab2BGR)[0, 0], face.shape).astype(np.float32)
    wc = cv2.GaussianBlur(marca.astype(np.float32), (0, 0), S * 0.003)
    return face * (1 - wc[..., None]) + ench * wc[..., None], frac
# o cabelo comprido que cai pelos LADOS do rosto (o Cássio: as faixas escuras nas bochechas) também sai — no rosto inteiro, só
# pelo segmentador: a barba e as sobrancelhas são "pele do rosto" para ele (a classe 3), o cabelo é a 1
face, FRAC_CAB_LADOS = limpar_testa(face, (cabuv > 0.5) & (cheio > 0) & (mtesta == 0), (cheio > 0).astype(np.uint8))
print('cabelo pelos lados do rosto: %.1f%% do rosto' % (100 * FRAC_CAB_LADOS))
face, FRAC_CAB_TESTA = limpar_testa(face, ((cabuv > 0.2) | escuros(face, 14)) & (mtesta > 0))
face, _f2 = limpar_testa(face, escuros(face, 12))
FRAC_CAB_TESTA += _f2
print('cabelo na testa: %.1f%% da testa' % (100 * FRAC_CAB_TESTA))
dt = cv2.distanceTransform(cheio, cv2.DIST_L2, 5)
alfa = np.clip((dt - S * 0.01) / (S * 0.035), 0, 1) * np.clip(okuv * 1.5 - 0.25, 0, 1)
alfa = cv2.GaussianBlur(alfa.astype(np.float32), (0, 0), 2.0 * KP)
# 6a) TIRAR A LUZ DA FOTO (a luz do jogo vem por cima: sombra, brilho do flash e a cor do ambiente da foto ficavam
# gravados na pele — o rosto com metade escura, o nariz brilhando, manchas cinza-esverdeadas). A pele de verdade varia
# devagar: a média LOCAL da pele (só os pixels de pele perto do tom do rosto: a barba, os olhos, as sobrancelhas e a boca
# ficam de fora e ficam como estão) é a luz; ela sai e o tom do rosto fica. O brilho acima do tom é comprimido.
catuv = cv2.remap((cat == 3).astype(np.float32), src[..., 0].astype(np.float32) - 0.5, src[..., 1].astype(np.float32) - 0.5, cv2.INTER_LINEAR)
FL = lab(face)
Lm, am, bm = float(tf[0]), float(tf[1]), float(tf[2])
w = (catuv > 0.5) * (cheio > 0) * (FL[..., 0] > Lm - 32) * np.exp(-((FL[..., 0] - Lm) / 30) ** 2) * np.exp(-((FL[..., 1] - am) ** 2 + (FL[..., 2] - bm) ** 2) / 18 ** 2)
PEQ = 512
# o quanto da luz da foto sai. v3: 85% do brilho e 90% da cor da média local, o brilho acima do tom a 35% — o rosto ficava
# chapado (sem o sombreado do nariz e das maçãs) e mais escuro que a foto. v4 ("copia e cola", dono 29/11): a média local
# se divide pela SIMETRIA do rosto (o par espelhado de cada ponto na UV: a mesma conta dos marcos do lado escondido) em
# a) a parte ASSIMÉTRICA — a luz de lado, que no jogo viraria uma sombra fixa do lado errado — que sai como antes (85% do
#    brilho, 90% da cor), e
# b) a parte SIMÉTRICA — o sombreado que dá a forma (as órbitas, os lados do nariz, a maçã, embaixo do queixo) e o tom real
#    da pele —, que FICA quase toda (sai 30% do brilho e 50% da cor);
# o brilho é comprimido acima de 8 L* da pele em volta (o reflexo do flash, do sol e do suor), a 30% (Zhao e Chellappa 2001: a
# simetria do rosto separa a luz da forma; Wang et al. 2007, o "self-quotient": a pele dividida pela média local).
# ROSTO_LUZ_L/_C (a assimétrica), ROSTO_LUZ_LS/_CS (a simétrica), ROSTO_BRILHO, ROSTO_BRILHO_LIM; o v3 = LUZ_LS 0,85,
# LUZ_CS 0,9, BRILHO 0,35 e BRILHO_LIM −1 (o limite pelo tom + 9)
LUZ_L, LUZ_C = float(os.environ.get('ROSTO_LUZ_L', 0.85)), float(os.environ.get('ROSTO_LUZ_C', 0.9))
LUZ_LS, LUZ_CS = float(os.environ.get('ROSTO_LUZ_LS', 0.3)), float(os.environ.get('ROSTO_LUZ_CS', 0.5))
BRILHO, BR_LIM = float(os.environ.get('ROSTO_BRILHO', 0.3)), float(os.environ.get('ROSTO_BRILHO_LIM', 8))
wp = cv2.resize(w.astype(np.float32), (PEQ, PEQ), interpolation=cv2.INTER_AREA)
sg = PEQ * 0.035
bw = cv2.GaussianBlur(wp, (0, 0), sg) + 1e-4
G = np.zeros_like(FL)
for c in range(3):
    fc = cv2.resize((FL[..., c] * w).astype(np.float32), (PEQ, PEQ), interpolation=cv2.INTER_AREA)
    G[..., c] = cv2.resize(cv2.GaussianBlur(fc, (0, 0), sg) / bw, (S, S), interpolation=cv2.INTER_LINEAR)
cob = cv2.resize(np.clip(cv2.GaussianBlur(wp, (0, 0), sg) / 0.05, 0, 1), (S, S), interpolation=cv2.INTER_LINEAR)
# o espelho na UV: o ponto simétrico de cada pixel do rosto (as baricêntricas do pixel nos marcos do par)
uvm = interp(uvr[par])
_mx = (uvm[..., 0] * S - 0.5).astype(np.float32); _my = ((1 - uvm[..., 1]) * S - 0.5).astype(np.float32)
Gm = np.stack([cv2.remap(G[..., c].astype(np.float32), _mx, _my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for c in range(3)], -1)
cobm = cv2.remap(cob.astype(np.float32), _mx, _my, cv2.INTER_LINEAR)
vm = (cobre & (cobm > 0.5))[..., None]
As = np.where(vm, (G - Gm) / 2, 0); Gs = np.where(vm, (G + Gm) / 2, G)
# perto do CONTORNO do rosto (os 5% de fora da malha) a simétrica sai como a de lado: o escurecer da borda (a bochecha que vira
# e a sombra do cabelo comprido — as faixas escuras do Cássio) o jogo já faz com a luz dele
_borda = np.clip(1 - dt / (S * 0.05), 0, 1)
KLS = LUZ_LS + (LUZ_L - LUZ_LS) * _borda; KCS = LUZ_CS + (LUZ_C - LUZ_CS) * _borda
FL[..., 0] -= (LUZ_L * As[..., 0] + KLS * (Gs[..., 0] - Lm)) * cob
FL[..., 1] -= (LUZ_C * As[..., 1] + KCS * (Gs[..., 1] - am)) * cob
FL[..., 2] -= (LUZ_C * As[..., 2] + KCS * (Gs[..., 2] - bm)) * cob
ref = Lm + (1 - KLS) * (Gs[..., 0] - Lm) * cob if BR_LIM >= 0 else Lm
lim = (BR_LIM if BR_LIM >= 0 else 9)
acima = FL[..., 0] - (ref + lim)
FL[..., 0] = np.where(acima > 0, ref + lim + acima * BRILHO, FL[..., 0])
if BR_LIM >= 0:
    # o reflexo é BRANCO (sem a cor da pele: o suor do Hulk virava manchas cinza-claras): a cor dele vai para a da pele em volta
    _h = (np.clip(acima / 10, 0, 1) * cob * 0.8)[..., None]
    _ab = np.stack([am + (1 - KCS) * (Gs[..., 1] - am), bm + (1 - KCS) * (Gs[..., 2] - bm)], -1)
    FL[..., 1:] = FL[..., 1:] * (1 - _h) + _ab * _h
print('luz de lado na pele: %.1f L* (p95 |assimétrica|)' % np.percentile(np.abs(As[..., 0])[cob > 0.5], 95))
face = cv2.cvtColor(FL.astype(np.float32), cv2.COLOR_Lab2BGR)
print('luz tirada: L local da pele %.1f–%.1f (tom %.1f)' % (np.percentile(G[..., 0][cob > 0.5], 5), np.percentile(G[..., 0][cob > 0.5], 95), Lm))
# 6a') v5 (30/11, as MANCHAS; dono: "nas faces dos jogadores, tem algumas manchas ... as cores e rostos tem que ser iguais").
# O 6a tira a luz pela média local só dos pixels "perto do tom" (o peso w): o que ficava LONGE do tom — o reflexo estourado nas
# maçãs e no nariz, a grama verde, a bochecha vermelha da foto, a sombra funda da órbita — não entrava na média nem era
# corrigido, e ficava na pele como estava. A pele de verdade quase não muda de cor de uma região do rosto para outra: testa ×
# bochecha ΔE*ab ~1–4 (Xiao et al. 2017, 4 etnias, colorímetro). Então, na PELE (fora dos olhos com as pálpebras, das
# sobrancelhas, da boca e das narinas: os marcos do molde, a borda suave):
#  - a referência LOCAL robusta (a média gaussiana de σ 0,2 da distância entre os olhos, repesada 3× contra o que fica longe
#    dela: Retinex, Land e McCann 1971 — a luz e a forma variam devagar; a mancha não entra na média que a julga);
#  - a referência vai ao tom da pele pelo JOELHO (até 7 L* mais clara igual; além disso, comprimida em 3), a cor até 2,5 igual:
#    o sombreado da forma fica, o reflexo e a cor da foto não. O ESCURO da referência fica (o joelho do escuro em 99): a sombra
#    funda da órbita, do nariz e da barba é o rosto da pessoa — com ele em 10 L*, os 8 que mais perdiam iam de SFace 0,402 a 0,370
#    (em 12 0,372, 16 0,378, 20 0,384, sem ele 0,390) e os 127 caíam 0,003 em média, no render e no jogo;
#  - a COR do que sobra em volta dela em duas faixas ("frequency separation" do retoque de pele): a do meio (σ 2,5% da distância
#    entre os olhos: as manchas de 3 mm a 3 cm) pelo joelho em 2,5 e a fina (o grão de cor do ruído) × 0,4;
#  - a BARBA fica (abaixo da linha da orelha à base do nariz o escuro e a cor do que é bem mais escuro não são tocados).
# MEDIDO (a medida das manchas v2 e o SFace de tools/rostos-reais/avaliar_sface.py, parte a parte desligada; 26 rostos e os 8
# que mais perdiam): comprimir também o BRILHO na pele (a faixa do meio e a fina) tirava as manchas todas e a SEMELHANÇA junto —
# desde o zero, SFace 0,403 → 0,332 (no jogo 0,461 → 0,339); com joelhos de 7 a 10 L*, ainda −0,02 a −0,04 nos de barba e pele
# escura (o bigode fino, a barba rala, a sobrancelha e o sombreado da foto são o rosto da pessoa). Ficaram a cor, o teto do CLARO
# e o espelho (os 127: SFace no render, a média pareada −0,001, IC95 −0,003 a +0,001; a confusão 36 → 33); o resto das manchas é
# a FOTO (a luz dura de cima, o flash, a foto pequena).
# ROSTO_V5=0 desliga (o v4); ROSTO_V5_<PARTE>=0 desliga uma parte (ESPELHO, TETO, FAIXAS, TOM, MATIZ); ROSTO_V5_JOELHOS os joelhos.
OLHO_E_ = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
OLHO_D_ = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]
SOBR_E_ = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46]
SOBR_D_ = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]
LABIOS_ = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
NARINAS_ = [64, 98, 97, 2, 326, 327, 294, 240, 460, 79, 309, 166, 392, 75, 305]
def _suave(x, t): return t * np.tanh(x / t)
BARBA_ = [234, 205, 2, 425, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93]
# o JOELHO: até k igual (a variação natural e o sombreado moderado da forma ficam — a semelhança, SFace, cai quando eles saem),
# além de k comprimido até k + t
def _joelho(x, k, t): ax = np.abs(x); return np.where(ax <= k, x, np.sign(x) * (k + t * np.tanh((ax - k) / t)))
# os joelhos (L* e a*b*): o teto da referência (escuro, claro), a faixa do meio (escuro, claro), a fina, a cor; ROSTO_V5_JOELHOS
# troca (para medir)
JO = dict(zip(('tE', 'tC', 'mE', 'mC', 'h', 'cor'), (float(x) for x in os.environ.get('ROSTO_V5_JOELHOS', '99,7,99,99,99,2.5').split(','))))
if V5:
    def _pol(idx):
        P = cv2.convexHull(np.stack([uvr[idx, 0] * S, (1 - uvr[idx, 1]) * S], 1).astype(np.float32))[:, 0]
        m = np.zeros((S, S), np.uint8); cv2.fillPoly(m, [np.round(P * 4).astype(np.int32)], 1, lineType=cv2.LINE_8, shift=2); return m
    IO_UV = float(np.hypot(*((uvr[33] - uvr[263]) * S)))
    def _dil(m, r): k = int(r) * 2 + 1; return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    feat = (_dil(_pol(OLHO_E_) | _pol(OLHO_D_), 0.06 * IO_UV) | _dil(_pol(SOBR_E_) | _pol(SOBR_D_), 0.07 * IO_UV)
            | _dil(_pol(LABIOS_), 0.035 * IO_UV) | _dil(_pol(NARINAS_), 0.02 * IO_UV)).astype(np.float32)
    feat = np.clip(cv2.GaussianBlur(feat, (0, 0), 0.02 * IO_UV) * 1.5, 0, 1)
    ws = (cheio > 0).astype(np.float32) * (1 - feat)
    ws = ws * np.clip(dt / (S * 0.012), 0, 1)                 # (a borda de fora do rosto: a mistura com a cabeça cuida)
    wface = (cheio > 0).astype(np.float32) * np.clip(dt / (S * 0.012), 0, 1)
    FL = lab(face)
    PQ = 512; kq = PQ / S
    FLq = cv2.resize(FL, (PQ, PQ), interpolation=cv2.INTER_AREA); wq = cv2.resize(ws, (PQ, PQ), interpolation=cv2.INTER_AREA)
    sr = 0.2 * IO_UV * kq
    # o tom: a média robusta da pele de CIMA (acima da base do nariz: sem barba)
    yb = (1 - uvr[2, 1]) * PQ
    alta = (np.arange(PQ)[:, None] < yb).astype(np.float32) * np.ones((1, PQ), np.float32)
    wr = wq.copy()
    for _it in range(3):
        den = cv2.GaussianBlur(wr, (0, 0), sr) + 1e-5
        ref = np.stack([cv2.GaussianBlur(FLq[..., c] * wr, (0, 0), sr) / den for c in range(3)], -1)
        wr = wq * np.exp(-(np.sqrt(((FLq - ref) ** 2).sum(-1)) / 10.0) ** 2)
    _wt = wr * alta
    tom5 = (FLq * _wt[..., None]).sum((0, 1)) / max(1e-6, _wt.sum())
    # a BARBA (o bigode, o cavanhaque, a barba rala, e a sombra do queixo): embaixo da base do nariz o ESCURO fica como está — só
    # a cor e o claro saem. Medido: com o escuro comprimido também ali (a barba só pela referência 6–14 L* abaixo do tom), o
    # bigode fino e a barba rala clareavam (o Gilberto Moraes, o Gustavo Henrique) e a semelhança caía (SFace no jogo −0,12)
    # a zona da barba: o rosto abaixo da linha da orelha (234/454) à base do nariz passando pela bochecha ao lado da narina
    # (205/425) — a barba cheia sobe pelas bochechas até ali (o Lucas Silva, o Jadson); com só a reta da base do nariz, a barba das
    # bochechas era "pele" e clareava
    _Pb = np.stack([uvr[BARBA_, 0] * PQ, (1 - uvr[BARBA_, 1]) * PQ], 1)
    _mb = np.zeros((PQ, PQ), np.uint8); cv2.fillPoly(_mb, [np.round(_Pb * 4).astype(np.int32)], 1, lineType=cv2.LINE_8, shift=2)
    pb = np.clip(cv2.GaussianBlur(_mb.astype(np.float32), (0, 0), 0.05 * IO_UV * kq), 0, 1)
    dref = ref - tom5
    ref2 = ref.copy()
    ref2[..., 0] = tom5[0] + np.where(dref[..., 0] < 0, _joelho(dref[..., 0], JO['tE'], 4.0), _joelho(dref[..., 0], JO['tC'], 3.0))
    ref2[..., 1:] = tom5[1:] + _joelho(dref[..., 1:], JO['cor'], 2.0)
    # (na barba, a COR da barba fica: o que é bem mais escuro que o tom não vai para a cor da pele — a barba ficava marrom)
    _esc_r = pb * np.clip((tom5[0] - ref[..., 0] - 4) / 8, 0, 1)
    ref2[..., 1:] = ref2[..., 1:] + (ref[..., 1:] - ref2[..., 1:]) * _esc_r[..., None]
    ref2[..., 0] = ref2[..., 0] + (np.maximum(ref2[..., 0], ref[..., 0]) - ref2[..., 0]) * pb   # (na barba, o escuro da referência fica)
    if not V5P['TETO']: ref2 = ref.copy()
    REF = cv2.resize(ref, (S, S), interpolation=cv2.INTER_LINEAR); REF2 = cv2.resize(ref2, (S, S), interpolation=cv2.INTER_LINEAR)
    PB = cv2.resize(pb, (S, S), interpolation=cv2.INTER_LINEAR)
    # (i) a LUZ local (a referência levada ao teto) vale no rosto inteiro, também nos olhos e nas sobrancelhas — o Retinex: a
    # luz é um campo suave por cima de tudo
    FL1 = FL + (REF2 - REF) * wface[..., None]
    # (ii) as manchas e o salpicado: só na pele
    Dv = FL - REF
    Dm = cv2.GaussianBlur(Dv, (0, 0), 0.025 * IO_UV); Dh = Dv - Dm
    Dm2 = Dm.copy(); Dh2 = Dh.copy()
    Dm2[..., 0] = np.where(Dm[..., 0] < 0, _joelho(Dm[..., 0], JO['mE'], 3.0), _joelho(Dm[..., 0], JO['mC'], 2.5))
    Dm2[..., 1:] = _joelho(Dm[..., 1:], JO['cor'], 1.5)
    Dh2[..., 0] = _joelho(Dh[..., 0], JO['h'], 2.5); Dh2[..., 1:] = Dh[..., 1:] * 0.4
    _esc = (PB * np.clip((-Dv[..., 0] - 4) / 8, 0, 1))[..., None]
    Dm2[..., 1:] = Dm2[..., 1:] + (Dm[..., 1:] - Dm2[..., 1:]) * _esc; Dh2[..., 1:] = Dh2[..., 1:] + (Dh[..., 1:] - Dh2[..., 1:]) * _esc
    # na barba: o ESCURO de antes (a barba e a sombra dela); o claro e a cor como no resto
    Dm2[..., 0] = Dm2[..., 0] + (np.minimum(Dm[..., 0], Dm2[..., 0]) - Dm2[..., 0]) * PB; Dh2[..., 0] = Dh2[..., 0] + (np.minimum(Dh[..., 0], Dh2[..., 0]) - Dh2[..., 0]) * PB
    FL2 = REF2 + Dm2 + Dh2
    if not V5P['FAIXAS']: FL2 = FL1
    FL = FL1 + (FL2 - FL1) * ws[..., None]
    face = cv2.cvtColor(np.clip(FL, [0, -127, -127], [100, 127, 127]).astype(np.float32), cv2.COLOR_Lab2BGR)
    _bx = (wq > 0.5) & (alta < 0.5)
    print('v5: pele limpa — tom do rosto', tom5.round(1), 'barba %.0f%% da pele de baixo' % (100 * float((pb[_bx] > 0.5).mean()) if _bx.any() else 0))
# a cor do rosto casa com a pele da cabeça no anel da emenda (a luz da foto x o albedo da textura): deslocamento em Lab
FL = lab(face); anel = cobre & (alfa > 0.15) & (alfa < 0.7) & (dt < S * 0.05)
dif = np.median(HL2[anel], 0) - np.median(FL[anel], 0)
print('ajuste do rosto (Lab) na emenda:', dif.round(1))
FL2 = FL.copy(); FL2[..., 0] += dif[0] * 0.25; FL2[..., 1] += dif[1] * 0.2; FL2[..., 2] += dif[2] * 0.2
face = cv2.cvtColor(FL2.astype(np.float32), cv2.COLOR_Lab2BGR)
TOM_PELE = tf
# (iii) v5, a COR: o rosto saía até 10 L* mais claro que o corpo (ΔE00 rosto × corpo mediana 2,8, máx 9,4: o Patrick) — o corpo
# e a cabeça iam ao tom da foto (tf: a mediana das duas bochechas e da testa) e o rosto não (a luz de lado espelha o lado
# claro; o 6a guarda o sombreado). Levar o ROSTO ao tf custava a semelhança (os 8 piores: SFace 0,432 → 0,377), e levar a
# cabeça inteira ao tom do rosto também (−0,019: o contraste do rosto com a testa e as têmporas é dele); então o CORPO vai ao
# tom do rosto — a mediana da pele de cima do rosto (tom_pele.py regiao_cor: a mesma região da medida da cor,
# manchas-rosto.mjs corDaPele, o teste-corpo-tela C35) vira o 'pele' do índice — e o PESCOÇO da cabeça vai a ele na
# costura com o corpo (pescoco.py)
# (a mediana é tirada no FIM, na textura pronta — com a mistura do rosto com a cabeça na borda, como o jogo e o teste a veem)
out = H2 * (1 - alfa[..., None]) + face * alfa[..., None]
if os.environ.get('ROSTO_DBG'):  # (v5: só com ROSTO_DBG — 2 PNGs de 2048² por jogador enchiam o disco)
    cv2.imwrite(os.path.join(saida, 'dbg_face.png'), np.uint8(np.clip(face, 0, 1) * 255))
    cv2.imwrite(os.path.join(saida, 'dbg_alfa.png'), np.uint8(np.clip(alfa, 0, 1) * 255))
# a íris: a cor da íris da foto (marcos 468–477) no olho da textura (a ilha do olho embaixo: o círculo escuro no meio)
iris = np.zeros(F.shape[:2], np.uint8)
for ci in (468, 473):
    raio = np.mean([np.hypot(*(Lf[ci + j, :2] - Lf[ci, :2])) for j in range(1, 5)])
    cv2.circle(iris, tuple(int(x) for x in Lf[ci, :2]), max(1, int(raio * 0.75)), 255, -1)
_pi = lab(F)[iris > 0]
# v3: a íris pela metade ESCURA do disco (o brilho do flash e a esclera que vaza puxavam a mediana para o cinza)
_esc = _pi[_pi[:, 0] <= np.percentile(_pi[:, 0], 50)] if len(_pi) >= 4 else _pi
cor_iris = np.array([np.percentile(_pi[:, 0], 35), np.median(_esc[:, 1]), np.median(_esc[:, 2])]) if len(_pi) else np.array([30.0, 8.0, 14.0])
print('íris da foto (Lab):', cor_iris.round(1))
y0, y1, x0, x1 = int(S * 0.82), S, int(S * 0.19), int(S * 0.37)
ilha = lab(out[y0:y1, x0:x1])
# a íris: o disco mais escuro e mais saturado da ilha, em volta do centro dela
Ly = ilha[..., 0]; croma = np.hypot(ilha[..., 1], ilha[..., 2])
# o olho do Rocketbox (a ilha embaixo à esquerda da textura da cabeça): a íris em (0,263; 0,931) da textura
cyx = (int(S * 0.931) - y0, int(S * 0.263) - x0)
yy, xx = np.mgrid[0:ilha.shape[0], 0:ilha.shape[1]]
rr = np.hypot(yy - cyx[0], xx - cyx[1]) / (S * 0.0165)
m_iris = np.clip((1.0 - rr) * 6, 0, 1) * np.clip((rr - 0.30) * 8, 0, 1)
# v3: a íris do Rocketbox é cinza-esverdeada clara (L* ~55): todo jogador ficava de olho claro. A íris passa ao TOM da foto
# (o L* da foto, entre 18 e 50 — a íris da foto está na sombra da sobrancelha —, a cor da foto com 1,3× o croma), com o
# desenho da íris de antes por cima pela metade (o relevo); a esclera fica 8% mais escura (o branco puro "arregalava" o olho)
Lalvo = float(np.clip(cor_iris[0], 16, 48))
# a íris escura de pouco croma (a foto de longe) fica castanha: o croma mínimo no matiz do castanho
_cr = float(np.hypot(cor_iris[1], cor_iris[2]))
if Lalvo < 38 and _cr < 11:
    cor_iris = np.array([cor_iris[0], 11 * np.cos(np.radians(62)), 11 * np.sin(np.radians(62))])
med_t = float(np.median(ilha[..., 0][(rr > 0.35) & (rr < 0.9)]))
ilha2 = ilha.copy()
ilha2[..., 0] = ilha[..., 0] * (1 - m_iris) + (Lalvo + np.clip((ilha[..., 0] - med_t) * 0.5, -6, 6)) * m_iris
for c in (1, 2): ilha2[..., c] = ilha[..., c] * (1 - m_iris) + cor_iris[c] * 1.2 * m_iris
esclera = np.clip((rr - 1.05) * 4, 0, 1) * (rr < 3.2)
ilha2[..., 0] = ilha2[..., 0] * (1 - 0.08 * esclera)
out[y0:y1, x0:x1] = cv2.cvtColor(ilha2.astype(np.float32), cv2.COLOR_Lab2BGR)
print('íris (Lab):', cor_iris.round(1), 'centro na ilha', cyx)
# margem de 24 px em volta das ilhas da UV (a cor da borda para fora): sem ela o mipmap do jogo puxava o preto de fora da
# ilha e aparecia uma linha escura na costura (no meio da testa, no alto da cabeça)
ilhas = np.zeros((S, S), np.uint8)
for k in range(len(TUV)):
    q = np.stack([TUV[k, :, 0] * S, (1 - TUV[k, :, 1]) * S], 1)
    if np.isfinite(q).all(): cv2.fillConvexPoly(ilhas, np.round(q * 4).astype(np.int32), 1, lineType=cv2.LINE_8, shift=2)
# v4: as fendas finas DENTRO da ilha (a fenda da boca e a das pálpebras: ~1 px em 1024, que a rasterização fechava) não são
# borda — em 2048 elas abriam e a faixa de 3% em volta virava o borrão do inpaint em cima dos lábios
_fe = int(5 * KP) | 1
ilhas = cv2.morphologyEx(ilhas, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (_fe, _fe)))
# a borda da ilha da cabeça na textura original é escura (até ~30 px no alto da cabeça): ela também é refeita a partir de dentro — era a
# linha no meio da testa, onde a borda de um lado encosta na do outro
borda = (ilhas > 0) & (cv2.erode(ilhas, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(S * 0.03) | 1,) * 2)) == 0)
ilhas |= (H.max(2) > 0.02).astype(np.uint8)  # as outras ilhas da textura (olhos, dentes) também ficam
desconhecido = (ilhas == 0) | borda
o8 = np.uint8(np.clip(out, 0, 1) * 255)
_fx = int(49 * KP) | 1
faixa = ((cv2.dilate(ilhas, np.ones((_fx, _fx), np.uint8)) > 0) & (ilhas == 0)) | borda
pq = cv2.resize(o8, (S // 4, S // 4), interpolation=cv2.INTER_AREA)
mq = cv2.dilate(cv2.resize(desconhecido.astype(np.uint8), (S // 4, S // 4), interpolation=cv2.INTER_NEAREST), np.ones((3, 3), np.uint8))
pq = cv2.inpaint(pq, mq * 255, 3, cv2.INPAINT_TELEA)
cheia = cv2.resize(pq, (S, S), interpolation=cv2.INTER_LINEAR)
o8[faixa] = cheia[faixa]
out = o8.astype(np.float32) / 255
if os.environ.get('ROSTO_DBG'): cv2.imwrite(os.path.join(saida, 'dbg_faixa.png'), np.uint8(faixa) * 255); cv2.imwrite(os.path.join(saida, 'dbg_pre_costura.png'), o8)
# 6b) a COSTURA: o mesmo ponto da cabeça aparece em duas ilhas da UV (o alto da cabeça e o meio da testa); cada lado
# saía com um tom (a luz tirada, a mistura com a cabeça e o espelhado são contas na UV, com vizinhos diferentes) e a
# linha aparecia no jogo. Ao longo de cada aresta da costura, os dois lados vão para a média, a correção sumindo em ~10 px
_uvv = np.zeros((len(P), 2)); _uvv[T3.ravel()] = TUV.reshape(-1, 2)
_pai = np.arange(len(P))
def _raiz(i):
    while _pai[i] != i: _pai[i] = _pai[_pai[i]]; i = _pai[i]
    return i
for a0, b0, c0 in T3:
    for x0, y0 in ((a0, b0), (b0, c0)):
        ra, rb = _raiz(x0), _raiz(y0)
        if ra != rb: _pai[ra] = rb
ilha_v = np.array([_raiz(i) for i in range(len(P))])
_pk = {}
for i, q in enumerate(np.round(P / 2e-4).astype(np.int64)): _pk.setdefault(tuple(q), []).append(i)
irmaos = {i: [j for j in g if j != i and ilha_v[j] != ilha_v[i]] for g in _pk.values() if len(g) > 1 for i in g}
arestas = {}
for t in T3:
    for x0, y0 in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
        if x0 in irmaos and y0 in irmaos: arestas[(min(x0, y0), max(x0, y0))] = t
pares = []
for (x0, y0), t in arestas.items():
    for x1 in irmaos[x0]:
        for y1 in irmaos[y0]:
            if ilha_v[x1] == ilha_v[y1] and (min(x1, y1), max(x1, y1)) in arestas: pares.append(((x0, y0, t), (x1, y1, arestas[(min(x1, y1), max(x1, y1))])))
idmap = np.zeros((S, S), np.int32)
_ids = {r: k + 1 for k, r in enumerate(sorted(set(ilha_v.tolist())))}
for t in T3:
    q = np.stack([_uvv[t, 0] * S, (1 - _uvv[t, 1]) * S], 1)
    cv2.fillConvexPoly(idmap, np.round(q * 4).astype(np.int32), _ids[ilha_v[t[0]]], lineType=cv2.LINE_8, shift=2)
def _px(v): return np.array([_uvv[v, 0] * S, (1 - _uvv[v, 1]) * S])
def _amostra(img, x, y):
    return cv2.getRectSubPix(img, (1, 1), (float(x), float(y)))[0, 0]
corr = {k: [np.zeros((S, S, 3), np.float32), np.zeros((S, S), np.float32)] for k in _ids.values()}
out32 = out.astype(np.float32)
for (x0, y0, t0), (x1, y1, t1) in pares:
    A0, B0, A1, B1 = _px(x0), _px(y0), _px(x1), _px(y1)
    c0 = np.array([_px(v) for v in t0]).mean(0); c1 = np.array([_px(v) for v in t1]).mean(0)
    n = int(max(2, np.hypot(*(B0 - A0)) / (2 * KP)))
    for u in np.linspace(0, 1, n):
        p0 = A0 + (B0 - A0) * u; p1 = A1 + (B1 - A1) * u
        p0 = p0 + (c0 - p0) / (np.linalg.norm(c0 - p0) + 1e-9) * 2.0 * KP; p1 = p1 + (c1 - p1) / (np.linalg.norm(c1 - p1) + 1e-9) * 2.0 * KP
        if not (0 <= p0[0] < S and 0 <= p0[1] < S and 0 <= p1[0] < S and 0 <= p1[1] < S): continue
        k0 = _ids[ilha_v[x0]]; k1 = _ids[ilha_v[x1]]
        v0 = _amostra(out32, *p0); v1 = _amostra(out32, *p1); m = (v0 + v1) / 2
        for k, pp, dv in ((k0, p0, m - v0), (k1, p1, m - v1)):
            ix, iy = int(pp[0]), int(pp[1])
            corr[k][0][iy, ix] += dv; corr[k][1][iy, ix] += 1
SG = S * 0.005
for k, (Dc, Wc) in corr.items():
    if Wc.sum() == 0: continue
    Db = cv2.GaussianBlur(Dc, (0, 0), SG); Wb = cv2.GaussianBlur(Wc, (0, 0), SG)
    pico = 1 / (2 * math.pi * SG * SG) * 1.0
    cc = Db / np.maximum(Wb, pico)[..., None]
    out32 = np.where((idmap == k)[..., None], out32 + cc, out32)
out = np.clip(out32, 0, 1)
print('costura: %d pares de arestas igualados' % len(pares))
# v5: o pescoço da cabeça no tom do corpo (pescoco.py: o degrau de ΔE00 ~5 na costura com o corpo)
if V5P['TOM']:
    from tom_pele import regiao_cor
    TOM_PELE = np.median(lab(out)[regiao_cor(uvr, S)], 0)
    print('v5: o tom da pele do rosto %s (o da foto %s): o corpo e o pescoço vão a ele' % (TOM_PELE.round(1), np.round(tf, 1)))
    from pescoco import corrigir_pescoco
    out = corrigir_pescoco(out, GOLACO, TOM_PELE)
cv2.imwrite(os.path.join(saida, 'cabeca_cor.png'), np.uint8(np.clip(out, 0, 1) * 255))

json.dump({'tom_lab_foto': tf.tolist(), 'tom_lab_cabeca': tr.tolist(), 'tom_lab_pele': np.asarray(TOM_PELE, float).tolist(), 'yaw': D[foto]['yaw'], 'pescoco': bool(V5P['TOM'])}, open(os.path.join(saida, 'rosto.json'), 'w'))
print('ok')
os._exit(0)
