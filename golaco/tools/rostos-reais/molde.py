# O MOLDE da forma do rosto (processo v3 dos rostos reais): a cabeça do jogo (cabeca_jogo.py, o espaço de repouso) e o que
# vale para todos os jogadores:
#   - os 478 marcos do MediaPipe no render de frente da cabeça base, SIMÉTRICOS (a média de cada marco com o espelho do par)
#     e levados à pele por raio (a frente da janela de 7 × 7 px: no canto da boca o raio passava pela fenda dos lábios), com
#     o ponto 3D (Q3) e a UV (UVr) de cada um — a UV é a mesma da textura do rosto (rosto_na_cabeca.py), o ponto 3D é o que a
#     forma desloca (forma.py): a textura cai certa na forma nova porque o vértice leva a UV junto;
#   - o CRÂNIO-BASE (Z0), onde a forma é ZERO (o contrato com o cabelo 3D): o cabelo pintado na textura base
#     (cabeca-rb.webp: L* < 38 acima das sobrancelhas e atrás das têmporas), alargado 1 cm; tudo atrás da frente da orelha
#     (x < 0,035 m: as orelhas, a nuca e o topo de trás); e a costura do pescoço (a 1,2 cm da borda de baixo da malha). Do
#     crânio-base para o rosto, o peso sobe numa rampa suave (smoothstep de 4 a 30 mm de distância);
#   - os vértices que mexem em cada LOD (0 e 1): os de peso > 0, os vizinhos deles (a normal muda) e os dois globos dos
#     olhos. O jogo lê só esses (assets/rostos-reais/forma-molde.json).
# Uso: python -I molde.py <golaco> <face_landmarker.task> <canonical_face_model.obj> <saida.npz> [<forma-molde.json>]
import sys, os, json, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cabeca_jogo import ler_corpo, pele_e_globos, render, camera, amostra
from canon import carregar
import mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision

G, modelo, obj, saida = sys.argv[1:5]
json_jogo = sys.argv[5] if len(sys.argv) > 5 else None
lods = ler_corpo(G + '/assets/jogador')
h0 = lods[0]['cabeca']
P, T = h0['pos'], h0['idx']
pele, globos = pele_e_globos(P, T)
Tp = T[pele[T[:, 0]]]
tex = cv2.imread(G + '/assets/jogador/cabeca-rb.webp').astype(np.float32) / 255

# 1) os marcos no render de frente (ortográfico, 1024², 30 cm de quadro: 0,29 mm por pixel)
R, ORTO, CY = 1024, 0.30, 1.64
cam = camera([1.0, CY, 0.0], [0.0, CY, 0.0])
rA = render(P, h0['nor'], h0['uv'], T, tex, cam, W=R, H=R, orto=ORTO, luz=[1, 0.3, 0], amb=0.55)
img = np.uint8(np.clip(rA['img'], 0, 1) * 255)
rB = render(P, h0['nor'], h0['uv'], Tp, tex, cam, W=R, H=R, orto=ORTO, luz=[1, 0.3, 0], amb=0.55, atributos=P)
det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=mpt.BaseOptions(model_asset_path=modelo), num_faces=1, output_face_blendshapes=True, output_facial_transformation_matrixes=True))
res = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(img, cv2.COLOR_BGR2RGB)))
L = np.array([[p.x * R, p.y * R, p.z * R] for p in res.face_landmarks[0]])
V, _, _, _ = carregar(obj)
par = np.array([int(np.argmin(np.linalg.norm(V - np.array([-v[0], v[1], v[2]]), axis=1))) for v in V])
par = np.concatenate([par, [473, 476, 475, 474, 477, 468, 471, 470, 469, 472]])  # íris: 468–472 ↔ 473–477
assert (par[par] == np.arange(478)).all()
# simétricos: o eixo do rosto é z = 0 (x = R/2 na imagem)
Lm = L[par].copy(); Lm[:, 0] = R - Lm[:, 0]
Ls = L.copy(); Ls[:, :2] = (L[:, :2] + Lm[:, :2]) / 2
ok = rB['ok']; yy, xx = np.nonzero(ok)
Q3 = np.zeros((478, 3)); UVr = np.zeros((478, 2)); fora = np.zeros(478)
for i in range(478):
    xi, yi = int(round(Ls[i, 0] - 0.5)), int(round(Ls[i, 1] - 0.5))
    cand = [(dx * dx + dy * dy, xi + dx, yi + dy, rB['attr'][yi + dy, xi + dx][0])
            for dy in range(-3, 4) for dx in range(-3, 4) if 0 <= xi + dx < R and 0 <= yi + dy < R and ok[yi + dy, xi + dx]]
    if cand:
        xm = max(c[3] for c in cand)
        _, X, Y, _ = min(c for c in cand if c[3] >= xm - 0.003)
    else:
        k = int(np.argmin((xx - xi) ** 2 + (yy - yi) ** 2)); X, Y = xx[k], yy[k]
    fora[i] = np.hypot(X - xi, Y - yi)
    Q3[i] = rB['attr'][Y, X]; UVr[i] = rB['uv'][Y, X]
# a profundidade dos pares fica igual (o contorno do rosto é tangente ao raio: 1 px muda o x em cm)
Q3[:, 0] = (Q3[:, 0] + Q3[par, 0]) / 2
print('marcos: io %.0f px; fora da pele %d (máx %.1f px)' % (np.hypot(*(L[33, :2] - L[263, :2])), (fora > 0).sum(), fora.max()))

# 2) o crânio-base (Z0) e o peso
cor = amostra(tex, h0['uv'][:, 0], h0['uv'][:, 1])
Lst = cv2.cvtColor(cor[None].astype(np.float32), cv2.COLOR_BGR2Lab)[0][:, 0]
cab = pele & (Lst < 38) & ((P[:, 1] > 1.69) | ((P[:, 0] < 0.06) & (P[:, 1] > 1.6)))
# a borda de baixo (a costura do pescoço com o corpo): as arestas da pele com um triângulo só, abaixo dos olhos
from collections import Counter
cq = {i: tuple(k) for i, k in enumerate(np.round(P / 1e-5).astype(np.int64))}
ar = Counter()
for t in Tp:
    for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): ar[tuple(sorted((cq[a], cq[b])))] += 1
# (cada aresta da borda em 11 pontos: a distância à costura é à ARESTA, não só aos vértices dela)
borda_pts = np.array([np.array(e[0]) * 1e-5 + (np.array(e[1]) - np.array(e[0])) * 1e-5 * s for e, c in ar.items() if c == 1 for s in np.linspace(0, 1, 11)])
costura = borda_pts[borda_pts[:, 1] < 1.56]
print('cabelo pintado: %d vértices; costura do pescoço: %d pontos (y %.3f–%.3f)' % (cab.sum(), len(costura), costura[:, 1].min(), costura[:, 1].max()))


def dist_min(A, B, bloco=2048):
    out = np.empty(len(A))
    for i in range(0, len(A), bloco):
        out[i:i + bloco] = np.sqrt(((A[i:i + bloco, None, :] - B[None]) ** 2).sum(-1)).min(1)
    return out
CAB = P[cab]
ATRAS_X, CAB_ALARGA, COSTURA_D = 0.035, 0.010, 0.012
RAMPA = (0.004, 0.030)


def em_z0(Q):
    """O crânio-base: True onde a forma é zero (Q: pontos do repouso)."""
    return (Q[:, 0] < ATRAS_X) | (dist_min(Q, CAB) < CAB_ALARGA) | (dist_min(Q, costura) < COSTURA_D)
z0_0 = em_z0(P) | ~pele
Z0P = P[z0_0 & pele]


def peso(Q):
    d = dist_min(Q, Z0P)
    t = np.clip((d - RAMPA[0]) / (RAMPA[1] - RAMPA[0]), 0, 1)
    return np.where(em_z0(Q), 0.0, t * t * (3 - 2 * t))
w0 = np.where(pele, peso(P), 0.0)
print('LOD0: %d de %d vértices da pele com peso > 0 (%d com peso 1)' % ((w0 > 0).sum(), pele.sum(), (w0 >= 0.999).sum()))

# 3) a pálpebra: a pele a ≤ 6 mm de um globo do olho vai junto com ele (sem fresta entre a pálpebra e o olho)
anel = [np.flatnonzero(pele & (dist_min(P, P[g]) < 0.006)) for g in globos]
centro_olho = [P[g].mean(0) for g in globos]
print('globos:', [len(g) for g in globos], 'anéis:', [len(a) for a in anel], 'centros', np.round(centro_olho, 4).tolist())

# 4) os vértices que mexem por LOD: peso > 0, os vizinhos de quem mexe (a normal muda) e os globos
def mexem(h, pele_h, w_h, globos_h):
    m = (w_h > 0)
    T_ = h['idx']
    viz = m.copy()
    for k in range(3): viz[T_[m[T_[:, k]], (k + 1) % 3]] = True; viz[T_[m[T_[:, k]], (k + 2) % 3]] = True
    m = viz
    for g in globos_h: m[g] = True
    return np.flatnonzero(m)
lista0 = mexem(h0, pele, w0, globos)
h1 = lods[1]['cabeca']
pele1, globos1 = pele_e_globos(h1['pos'], h1['idx'])
w1 = np.where(pele1, peso(h1['pos']), 0.0)
lista1 = mexem(h1, pele1, w1, globos1)
anel1 = [np.flatnonzero(pele1 & (dist_min(h1['pos'], h1['pos'][g]) < 0.006)) for g in globos1]
print('mexem: LOD0 %d de %d, LOD1 %d de %d' % (len(lista0), len(P), len(lista1), len(h1['pos'])))
# a fronteira do crânio-base (os zeros do RBF): os pontos do Z0 a ≤ 25 mm de quem tem peso, ~1 a cada 6 mm
fr = Z0P[dist_min(Z0P, P[w0 > 0]) < 0.025] if (w0 > 0).any() else Z0P[:0]
sel = []
for p in fr:
    if not sel or dist_min(p[None], np.array(sel))[0] > 0.006: sel.append(p)
fronteira = np.array(sel)
print('fronteira: %d pontos' % len(fronteira))
np.savez(saida, L=L, Ls=Ls, Q3=Q3, UVr=UVr, par=par, R=R, ORTO=ORTO, CY=CY,
         pele0=pele, w0=w0, lista0=lista0, pele1=pele1, w1=w1, lista1=lista1, fronteira=fronteira,
         globo0_0=globos[0], globo0_1=globos[1], globo1_0=globos1[0], globo1_1=globos1[1],
         anel0_0=anel[0], anel0_1=anel[1], anel1_0=anel1[0], anel1_1=anel1[1], z0_0=z0_0, cab=cab, costura=costura)
cv2.imwrite(os.path.splitext(saida)[0] + '_frente.png', img)
RET_ROSTO = (0.29, 0.465, 0.42, 0.40)


def regioes_rosto(UVr):
    """As regiões de PELE LISA do rosto na UV (o detector de manchas: tools/lib/manchas-rosto.mjs, teste-corpo-tela C20 e
    medir_jogo.py): a testa (entre a linha de cima do rosto e o alto das sobrancelhas) e as duas maçãs."""
    TESTA_CIMA = [21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251]
    TESTA_BAIXO = [300, 293, 334, 296, 336, 9, 107, 66, 105, 63, 70]
    cima, baixo = UVr[TESTA_CIMA], UVr[TESTA_BAIXO]
    # a de cima desce 12% (a linha do cabelo pintado), a de baixo sobe 30% no meio (os pelos de cima das sobrancelhas grossas) e as
    # pontas encolhem 22% para o meio (as têmporas com o cabelo e as pontas das sobrancelhas, que sobem)
    # (nas pontas a de baixo sobe 85%: a ponta da sobrancelha sobe e entrava no canto da testa)
    sobe = (0.30 + 0.55 * (np.abs(np.arange(11) - 5) / 5) ** 1.5)[:, None]
    cima, baixo = cima + 0.12 * (baixo[::-1] - cima), baixo + sobe * (cima[::-1] - baixo)
    P = np.vstack([cima, baixo]); c = P.mean(0); P[:, 0] = c[0] + 0.78 * (P[:, 0] - c[0])
    # as maçãs: 80% em volta do meio e 10% da altura para baixo (a olheira fica de fora)
    def maca(ix):
        Q = UVr[ix].copy(); c = Q.mean(0); Q = c + 0.8 * (Q - c); Q[:, 1] -= 0.1 * (Q[:, 1].max() - Q[:, 1].min()); return Q
    r = lambda P: [[round(float(x), 4), round(float(y), 4)] for x, y in P]
    # v5 (30/11): os marcos do molde que a medida das MANCHAS v2 usa (tools/lib/manchas-rosto.mjs manchasRosto2, o oval, os
    # olhos, as sobrancelhas, a boca, as narinas, a base do nariz e os cantos de fora dos olhos), por índice do MediaPipe
    marcos = sorted(set(MARCOS_MANCHAS))
    return {'testa': r(P), 'macas': [r(maca([116, 117, 118, 119, 100, 142, 36, 205, 187, 123])), r(maca([345, 346, 347, 348, 329, 371, 266, 425, 411, 352]))],
            'marcos': {str(i): [round(float(UVr[i, 0]), 4), round(float(UVr[i, 1]), 4)] for i in marcos}}


# os índices do MediaPipe que a medida das manchas v2 usa (tools/lib/manchas-rosto.mjs REGIOES2; o mesmo de rosto_na_cabeca.py v5)
MARCOS_MANCHAS = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150,
                  136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
                  33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246,
                  362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398,
                  70, 63, 105, 66, 107, 55, 65, 52, 53, 46, 300, 293, 334, 296, 336, 285, 295, 282, 283, 276,
                  61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185,
                  64, 98, 97, 2, 326, 327, 294, 240, 460, 79, 309, 166, 392, 75, 305] + [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 98, 327, 64, 294, 129, 358, 49, 279, 48, 278, 115, 344, 220, 440, 45, 275, 131, 360, 102, 331, 240, 460, 75, 305, 193, 417, 122, 351, 245, 465, 188, 412, 174, 399, 217, 437, 198, 420]


assert UVr[:468, 0].min() > RET_ROSTO[0] + 0.012 and UVr[:468, 0].max() < RET_ROSTO[0] + RET_ROSTO[2] - 0.012
assert UVr[:468, 1].min() > RET_ROSTO[1] + 0.012 and UVr[:468, 1].max() < RET_ROSTO[1] + RET_ROSTO[3] - 0.012
if json_jogo:
    json.dump({'versao': 1, 'fonte': 'golaco/tools/rostos-reais/molde.py (o crânio-base e os vértices que a forma mexe)',
               # mexem: os vértices que a forma mexe (o jogo lê só esses); cranio: os do CRÂNIO-BASE (a forma é ZERO neles: o
               # contrato com o cabelo 3D — o cabelo encaixa nesses vértices como estão no repouso)
               'lods': [{'nivel': 0, 'nv': int(len(P)), 'mexem': lista0.tolist(), 'cranio': np.flatnonzero(pele & (w0 == 0)).tolist()},
                        {'nivel': 1, 'nv': int(len(h1['pos'])), 'mexem': lista1.tolist(), 'cranio': np.flatnonzero(pele1 & (w1 == 0)).tolist()}],
               'cranio': {'atrasX': ATRAS_X, 'cabeloL': 38, 'alargaCabelo': CAB_ALARGA, 'costuraPescoco': COSTURA_D, 'rampa': list(RAMPA)},
               # v4: o RETÂNGULO DO ROSTO na UV (u0, v0, largura, altura; v para cima): os 468 marcos do molde (u 0,315–0,685,
               # v 0,499–0,824) com ~2,5 a 4 pontos de margem. A textura do rosto em resolução maior (<chave>.rosto.webp) cobre só ele
               'rosto': {'ret': list(RET_ROSTO), **regioes_rosto(UVr)}},
              open(json_jogo, 'w'), separators=(',', ':'))
