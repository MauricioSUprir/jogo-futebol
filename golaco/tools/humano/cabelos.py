# Biblioteca de cabelos 3D do corpo humano (Etapa 5): dos avatares masculinos do Rocketbox (MIT) para
# golaco/assets/jogador/cabelos.{json,bin} + cabelos-2048.webp (Alta) + cabelos-1024.webp (Baixa e Média).
#
# O que cada penteado tem:
#  - CARDS: as tiras com transparência do material "opacity" do avatar de origem (cabelos_extrair.py);
#  - CASCO: os triângulos da cabeça do avatar de origem na região do cabelo que ficam INFLADOS acima do nosso crânio (o
#    black power, o cacheado e o médio do Rocketbox são um casco na forma do penteado, pintado com o cabelo, e os cards por
#    cima);
#  - COURO: a pintura do cabelo na UV da cabeça (a mesma UV em todos os avatares do pacote), que o shader da cabeça põe por
#    cima da textura do rosto (render/humano3d.js): a máscara H (onde há cabelo, com a borda macia da linha do cabelo) e a
#    luminância (os fios), tirados da textura da cabeça do avatar de origem.
# O cabelo é rígido no osso da cabeça: tudo fica no espaço de REPOUSO do jogo (x frente, y cima, z direita), o mesmo da
# cabeça de corpo.bin. Como todos os avatares têm o mesmo esqueleto, o cabelo do avatar de origem cai no lugar do nosso com
# a mesma translação da cabeça (encaixar.py: a cabeça é rígida). Ajuste: a altura de cada vértice acima do NOSSO crânio
# (pelo raio a partir do centro do crânio) fica ≥ FOLGA (3 mm; o crânio do avatar de origem difere do nosso em ±5 mm), e
# os "curtos" de um volumoso encolhem a altura (escala).
# A cor é por jogador (no jogo); as texturas guardam só a LUMINÂNCIA (normalizada pela mediana: 0,5 = a cor do jogador) e
# o alfa. As duas mesmas texturas servem aos cards, ao casco (na BatchedMesh) e ao couro (no shader da cabeça).
#
# Uso (o venv com numpy, opencv-python-headless, pillow, trimesh, scipy e rtree; sempre com -I):
#   python -I cabelos.py <pasta dos .npz de cabelos_extrair.py> <raiz do Rocketbox> <pasta assets/jogador> [--previa <pasta>]
import sys, os, json, glob, hashlib, numpy as np, cv2, trimesh
from PIL import Image

ext, raiz_rb, pasta = sys.argv[1], sys.argv[2], sys.argv[3]
PREVIA = sys.argv[sys.argv.index('--previa') + 1] if '--previa' in sys.argv else None

# ---------------------------------------------------------------------------------------------------------- penteados
# (o nome, a fonte dos cards e do casco, a fonte do couro, escala da altura, densidade do couro)
ESTILOS = [
    {'id': 'careca'},
    {'id': 'raspado', 'couro': 'Sports_Male_01', 'densidade': 0.72},
    {'id': 'degrade', 'fonte': 'Male_Adult_08'},
    {'id': 'moicano', 'fonte': 'Male_Adult_07'},
    {'id': 'curto_liso', 'fonte': 'Business_Male_02'},
    {'id': 'curto_espetado', 'fonte': 'Male_Adult_05'},
    {'id': 'topete', 'fonte': 'Business_Male_03'},
    {'id': 'curto_cacheado', 'fonte': 'Male_Adult_04', 'escala': 0.38, 'nuca': True},
    {'id': 'cacheado', 'fonte': 'Male_Adult_06', 'nuca': True},
    {'id': 'black_power', 'fonte': 'Male_Adult_04', 'nuca': True},
    {'id': 'medio', 'fonte': 'Male_Adult_01', 'nuca': True},
    {'id': 'longo', 'fonte': 'Male_Adult_02', 'corte': (1.575, 0.55), 'nuca': True},
    {'id': 'longo_preso', 'fonte': 'Male_Adult_09', 'corte': (1.58, 0.42), 'tira_abaixo': 1.565},
    {'id': 'dreads', 'fonte': 'Sports_Male_03', 'corte': (1.60, 0.55), 'nuca': True},
]
for e in ESTILOS:
    e.setdefault('couro', e.get('fonte'))
FOLGA = 0.003          # a menor distância do cabelo à pele (m)
FOLGA_CORPO = 0.012    # e ao corpo (a gola, o trapézio) no repouso
# 'nuca': o casco desce pela nuca (os volumosos: sem ele os cards de lá ficavam soltos, como uma faixa em volta da cabeça;
# nos curtos o "inflado" da nuca é o pescoço mais grosso do avatar de origem e vira aba)
# 'tira_abaixo' y: os cards inteiros abaixo de y saem (o rabo de cavalo: encolhido virava fios soltos esticados nas costas)
# 'corte' (y, k): o que desce abaixo de y encolhe para k na vertical (o cabelo é rígido na cabeça: comprido até o ombro
# atravessaria as costas no cabeceio; os longos ficam até a base do pescoço)
INFLADO = 0.006        # o casco: os triângulos da cabeça de origem a mais de 6 mm acima do nosso crânio
VCOURO = 0.4375        # o couro cobre a UV da cabeça de v = VCOURO a 1 (o rosto e o pescoço ficam abaixo)
TETO_LOD = [None, 650, 160, 60]   # triângulos de cada penteado por LOD (LOD0 inteiro)
LOD3_SO_VOLUME = 0.012            # na LOD3 (a TV do celular) só os penteados com volume ≥ 12 mm (p75 da altura)

# ------------------------------------------------------------------------------------------------------------ corpo
def ler_corpo(p):
    ind = json.load(open(os.path.join(p, 'corpo.json'))); b = open(os.path.join(p, 'corpo.bin'), 'rb').read()
    lods = []
    for l in ind['lods']:
        partes = {}
        for nome, q in l['partes'].items():
            nv = q['nv']
            qp = np.frombuffer(b, np.int16, nv * 3, q['pos']['off']).reshape(-1, 3).astype(np.float64)
            mn, mx = np.array(q['min']), np.array(q['max'])
            partes[nome] = dict(
                pos=mn + (qp + 32767) / 65534 * (mx - mn),
                uv=np.frombuffer(b, np.uint16, nv * 2, q['uv']['off']).reshape(-1, 2) / 65535.0,
                ossos=np.frombuffer(b, np.uint8, nv * 4, q['ossos']['off']).reshape(-1, 4),
                pesos=np.frombuffer(b, np.uint8, nv * 4, q['pesos']['off']).reshape(-1, 4),
                idx=np.frombuffer(b, np.uint16, q['ntri'] * 3, q['idx']['off']).reshape(-1, 3).astype(np.int64))
        lods.append(partes)
    return lods

def g(p):  # Blender (de frente para −Y, esquerda = +X, Z cima) → jogo (x frente, y cima, z direita)
    p = np.asarray(p, float)
    return np.stack([-p[..., 1], p[..., 2], -p[..., 0]], -1)

lods = ler_corpo(pasta)
CAB = lods[0]['cabeca']
alvo = trimesh.Trimesh(CAB['pos'], CAB['idx'], process=False)
corpo0 = trimesh.Trimesh(lods[0]['corpo']['pos'], lods[0]['corpo']['idx'], process=False)
# o centro do crânio: a esfera dos vértices do alto da cabeça
_t = CAB['pos'][CAB['pos'][:, 1] > CAB['pos'][:, 1].max() - 0.075]
_s = np.linalg.lstsq(np.c_[2 * _t, np.ones(len(_t))], (_t ** 2).sum(1), rcond=None)[0]
C = _s[:3]
# a translação do avatar de origem para o repouso do jogo: a da cabeça do Sports_Male_02 (o nosso), achada pelos vértices
# de mesma UV (a ordem é a mesma; a cabeça é rígida no encaixar.py)
_sm = np.load(os.path.join(ext, 'Sports_Male_02.npz'))
_tr = trimesh.Trimesh(np.c_[_sm['cabeca_uv'], np.zeros(len(_sm['cabeca_uv']))], process=False)
from scipy.spatial import cKDTree
_d, _i = cKDTree(_sm['cabeca_uv']).query(CAB['uv'])
_dif = CAB['pos'] - g(_sm['cabeca_pos'])[_i]
_ok = (_d < 1e-4) & (((CAB['ossos'] == 4) * CAB['pesos']).sum(1) >= 254)   # só o osso da cabeça (rígido)
T = np.median(_dif[_ok], 0)
assert np.abs(_dif[_ok] - T).max() < 1e-4, 'a cabeça do jogo não é a do Sports_Male_02 transladada'
print('centro do crânio', C.round(4), 'translação', T.round(5))

def raio_pele(dirs):
    """A distância do centro do crânio à pele mais de fora da NOSSA cabeça em cada direção (nan: o raio sai pelo pescoço)."""
    loc, ir, _ = alvo.ray.intersects_location(np.repeat(C[None], len(dirs), 0), dirs, multiple_hits=True)
    r = np.full(len(dirs), np.nan)
    if len(loc):
        d = np.linalg.norm(loc - C, axis=1)
        np.fmax.at(r, ir, d)
    return r

def dist_assinada(malha, p):
    q, dist, tri = trimesh.proximity.closest_point(malha, p)
    s = np.sign(((p - q) * malha.face_normals[tri]).sum(1)); s[s == 0] = 1
    return s * dist

# ------------------------------------------------------------------------------------------------- máscaras do couro
N = 2048
def textura(avatar, tipo):
    a = glob.glob(os.path.join(raiz_rb, f'Assets/Avatars/*/{avatar}/Textures/*{tipo}.tga'))
    return np.array(Image.open(a[0]).convert('RGBA' if tipo == 'opacity_color' else 'RGB')) if a else None

# o RETO (onde o cabelo nunca vale): na frente abaixo de 1,708 m (as sobrancelhas a ~1,69) e o pescoço
_rel = CAB['pos'] - C
_frente = _rel[:, 0] / (np.linalg.norm(_rel[:, [0, 2]], axis=1) + 1e-9)
_rosto_v = (((_frente > 0.45) & (CAB['pos'][:, 1] < 1.708)) | (CAB['pos'][:, 1] < 1.575)).astype(np.float32)
def rasterizar_uv(valores, n):
    img = np.zeros((n, n), np.float32); cnt = np.zeros((n, n), np.float32)
    for t in CAB['idx']:
        pts = np.round(np.c_[CAB['uv'][t, 0] * (n - 1), (1 - CAB['uv'][t, 1]) * (n - 1)]).astype(np.int32)
        m = np.zeros((n, n), np.uint8); cv2.fillConvexPoly(m, pts, 1)
        img[m > 0] += valores[t].mean(); cnt[m > 0] += 1
    return np.where(cnt > 0, img / np.maximum(cnt, 1), 0), cnt > 0
ROSTO, COBRE = rasterizar_uv(_rosto_v, 512)
COBRE = cv2.dilate(COBRE.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0   # (1 texel: a rasterização da cobertura a 512)
ROSTO = cv2.resize(cv2.GaussianBlur(ROSTO, (0, 0), 1.5), (N, N), interpolation=cv2.INTER_LINEAR)
COBRE = cv2.resize(COBRE.astype(np.float32), (N, N), interpolation=cv2.INTER_LINEAR) > 0.5

def estender(img, cobre):
    """Os texels fora de `cobre` levam a média ponderada dos de dentro mais perto (push-pull em escalas crescentes)."""
    out = img.astype(np.float32).copy(); w = cobre.astype(np.float32)
    num, falta = out * w, ~cobre
    for s in (1, 2, 4, 8, 16, 32, 64):
        if not falta.any(): break
        n2 = cv2.GaussianBlur(num, (0, 0), s); d2 = cv2.GaussianBlur(w, (0, 0), s)
        ok = falta & (d2 > 1e-3)
        out[ok] = n2[ok] / d2[ok]; falta &= ~ok
    return out

def srgb_lin(x): return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
_mascaras = {}
def mascara(avatar):
    """H (0–1, onde há cabelo) e a luminância linear da textura da cabeça do avatar, em N × N (linha 0 = v 1)."""
    if avatar in _mascaras: return _mascaras[avatar]
    im = textura(avatar, 'head_color')
    if im.shape[0] != N: im = cv2.resize(im, (N, N), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(im, cv2.COLOR_RGB2LAB).astype(np.float32)
    lab[..., 0] *= 100 / 255; lab[..., 1] -= 128; lab[..., 2] -= 128
    y0, y1 = int(0.40 * N), int(0.47 * N)
    bo = np.concatenate([lab[y0:y1, int(0.37 * N):int(0.44 * N)].reshape(-1, 3), lab[y0:y1, int(0.56 * N):int(0.63 * N)].reshape(-1, 3)])
    pele = np.median(bo, 0)
    s = 0.6 * np.linalg.norm(lab - pele, axis=2) + 0.6 * (pele[0] - lab[..., 0])
    H = 1 / (1 + np.exp(-(s - 14) / 4))
    H = cv2.GaussianBlur(H.astype(np.float32), (0, 0), 2.4) * (1 - ROSTO)
    # fora das ilhas da UV (o "V" entre os lóbulos no alto da cabeça, a costura u 0/1): o valor da borda estendido — com 0 ali,
    # o filtro do lado de dentro puxava o zero e a costura virava uma linha clara no cabelo
    H = estender(H, COBRE)
    rgb = srgb_lin(im.astype(np.float32) / 255)
    lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    _mascaras[avatar] = (H.astype(np.float32), lum.astype(np.float32))
    return _mascaras[avatar]

def amostra(img, uv):
    n = img.shape[0]
    x = np.clip(uv[:, 0] * (n - 1), 0, n - 1); y = np.clip((1 - uv[:, 1]) * (n - 1), 0, n - 1)
    return cv2.remap(img, x.astype(np.float32)[:, None], y.astype(np.float32)[:, None], cv2.INTER_LINEAR)[:, 0]

# ------------------------------------------------------------------------------------------------------- geometria
def ilhas(tri, nv):
    """Componentes conexas por vértice compartilhado (cada card é uma ilha)."""
    pai = np.arange(nv)
    def raiz(a):
        while pai[a] != a:
            pai[a] = pai[pai[a]]; a = pai[a]
        return a
    for t in tri:
        a, b, c = raiz(t[0]), raiz(t[1]), raiz(t[2])
        pai[b] = a; pai[c] = a
    rz = np.array([raiz(v) for v in range(nv)])
    return rz[tri[:, 0]]

def ajustar(pos, escala, fator=None):
    """A altura de cada ponto acima do nosso crânio (pelo raio) × escala (× fator: a borda do casco desce até a pele), com a
    folga; fora do alcance do crânio, no lugar."""
    v = pos - C; r = np.linalg.norm(v, axis=1); dirs = v / r[:, None]
    rt = raio_pele(dirs)
    ok = ~np.isnan(rt)
    alt = r - np.where(ok, rt, r)
    alt2 = np.where(alt > 0, alt * escala, alt)
    if fator is not None: alt2 = np.where(alt2 > FOLGA, FOLGA + (alt2 - FOLGA) * fator, alt2)
    r2 = np.where(ok, rt + np.maximum(alt2, FOLGA), r)
    return afastar(C + dirs * r2[:, None], ok), np.where(ok, alt2, np.nan)

def afastar(novo, ok=None):
    """A folga pela distância de verdade (a superfície inclinada fica mais perto que o raio): empurra pelo raio, no máximo
    4 mm por passo (o ponto já está fora pelo raio; o sinal pela normal do triângulo mais perto engana na borda aberta do
    pescoço). Também nas LODs: o agrupamento põe o vértice na média do grupo, que numa superfície curva cai para dentro."""
    v = novo - C; r2 = np.linalg.norm(v, axis=1); dirs = v / r2[:, None]
    if ok is None: ok = ~np.isnan(raio_pele(dirs))
    for _ in range(24):
        _, dist, _ = trimesh.proximity.closest_point(alvo, novo)
        ruim = ok & (dist < FOLGA - 1e-5)
        if not ruim.any(): break
        r2[ruim] += np.minimum(FOLGA - dist[ruim] + 2e-4, 0.004)
        novo = C + dirs * r2[:, None]
    return novo

def normal_radial(pos, nor, k):
    """A normal de iluminação: o raio do crânio misturado à da superfície (o volume liso dos cards; Rocketbox e jogos de
    cards de cabelo: a normal 'esférica' tira o recorte de luz de cada tira)."""
    rad = pos - C; rad /= np.linalg.norm(rad, axis=1, keepdims=True)
    s = np.sign((nor * rad).sum(1, keepdims=True)); s[s == 0] = 1
    n = rad + k * nor * s
    return n / np.linalg.norm(n, axis=1, keepdims=True)

GEO = {}
for e in ESTILOS:
    if not e.get('fonte'): continue
    d = np.load(os.path.join(ext, e['fonte'] + '.npz'))
    esc = e.get('escala', 1.0)
    partes = []
    # o casco inflado (da cabeça de origem): triângulos na região do cabelo com algum vértice a mais de INFLADO
    Hm, _ = mascara(e['couro'])
    def cortar(p):
        if 'corte' not in e: return p
        yc, kc = e['corte']; p = p.copy(); b = p[:, 1] < yc
        p[b, 1] = yc - (yc - p[b, 1]) * kc
        return p
    def longe_do_corpo(p):
        for _ in range(8):
            q, dist, tri = trimesh.proximity.closest_point(corpo0, p)
            s_ = np.sign(((p - q) * corpo0.face_normals[tri]).sum(1)); s_[s_ == 0] = 1
            ruim = s_ * dist < FOLGA_CORPO
            if not ruim.any(): break
            n_ = corpo0.face_normals[tri[ruim]]
            p[ruim] += n_ * (FOLGA_CORPO - s_[ruim] * dist[ruim] + 5e-4)[:, None]
        return p
    hp = cortar(g(d['cabeca_pos']) + T)
    v = hp - C; r = np.linalg.norm(v, axis=1); rt = raio_pele(v / r[:, None])
    alt = r - rt
    tri = d['cabeca_tri']; uvh = d['cabeca_uv']
    hc = amostra(Hm, uvh[tri].mean(1))
    # fora da orelha e do pescoço: ali a cabeça de origem difere da nossa por outro motivo (a orelha em outro lugar, o pescoço
    # mais grosso) e o "inflado" virava abas escuras saindo da pele
    rel = hp - C
    orelha = (np.abs(hp[:, 2]) > 0.062) & (hp[:, 1] > 1.60) & (hp[:, 1] < 1.715) & (rel[:, 0] > -0.035) & (rel[:, 0] < 0.045)
    fora = orelha | ((hp[:, 1] < 1.585) & (not e.get('nuca')))
    sel = (hc > 0.3) & (np.nan_to_num(alt, nan=0)[tri].max(1) > INFLADO) & ~fora[tri].any(1)
    if os.environ.get('SEM_CASCO'): sel[:] = False
    if sel.any():
        usados = np.unique(tri[sel]); mapa = -np.ones(len(hp), int); mapa[usados] = np.arange(len(usados))
        # a borda do casco desce até a pele em 2 anéis de triângulos (sem o degrau de 3–10 mm entre o casco e a pintura)
        ts = mapa[tri[sel]]
        ar = np.sort(np.vstack([ts[:, [0, 1]], ts[:, [1, 2]], ts[:, [2, 0]]]), 1)
        ue, ce = np.unique(ar, axis=0, return_counts=True)
        anel = np.full(len(usados), 99); anel[np.unique(ue[ce == 1])] = 0
        viz = [[] for _ in usados]
        for a, b in ue: viz[a].append(b); viz[b].append(a)
        for k in range(1, 3):
            for v in np.flatnonzero(anel == k - 1):
                for w in viz[v]:
                    if anel[w] > k: anel[w] = k
        fator = np.clip(anel / 2.0, 0, 1) ** 0.8
        p2, _alt = ajustar(hp[usados], esc, fator); p2 = longe_do_corpo(p2)
        partes.append(dict(tipo='casco', pos=p2, nor=normal_radial(p2, g(d['cabeca_nor'])[usados], 0.6), uv=uvh[usados], tri=mapa[tri[sel]]))
    if 'cards_pos' in d and not os.environ.get('SEM_CARDS'):
        cp0 = g(d['cards_pos']) + T; ctri = d['cards_tri']
        # os cards da costeleta abaixo da orelha (a orelha do avatar de origem fica em outro lugar: ficavam soltos ao lado do rosto)
        il = ilhas(ctri, len(cp0)); fica = np.ones(len(ctri), bool)
        for k in np.unique(il):
            q = cp0[np.unique(ctri[il == k])]; rq = q - C
            na_orelha = (np.abs(q[:, 2]) > 0.06) & (q[:, 1] < 1.665) & (rq[:, 0] > -0.04) & (rq[:, 0] < 0.05)
            if na_orelha.mean() > 0.5: fica[il == k] = False
        ctri = ctri[fica]
        if 'tira_abaixo' in e:
            il = ilhas(ctri, len(cp0))
            ymax = {k: cp0[np.unique(ctri[il == k])][:, 1].max() for k in np.unique(il)}
            ctri = ctri[np.array([ymax[k] >= e['tira_abaixo'] for k in il])]
            ctri = ctri[cp0[ctri][:, :, 1].mean(1) >= e['tira_abaixo'] - 0.01]
        cp = cortar(cp0)
        p2, _alt = ajustar(cp, esc); p2 = longe_do_corpo(p2)
        us = np.unique(ctri); mp = -np.ones(len(cp0), int); mp[us] = np.arange(len(us))   # (só os vértices usados)
        partes.append(dict(tipo='cards', pos=p2[us], nor=normal_radial(p2, g(d['cards_nor']), 0.35)[us], uv=d['cards_uv'][us], tri=mp[ctri]))
    GEO[e['id']] = partes
    tc = sum(len(p['tri']) for p in partes if p['tipo'] == 'casco'); tk = sum(len(p['tri']) for p in partes if p['tipo'] == 'cards')
    todos = np.vstack([p['pos'] for p in partes])
    sd = trimesh.proximity.closest_point(alvo, todos)[1]; sc = dist_assinada(corpo0, todos)
    print(f"{e['id']:15s} casco {tc:4d} tri, cards {tk:4d} tri | pele: mín {sd.min()*1000:5.1f} mm, p50 {np.median(sd)*1000:5.1f} | corpo: mín {sc.min()*1000:6.1f} mm | y mín {todos[:,1].min():.3f}")

# ------------------------------------------------------------------------------------------------------------- LODs
def agrupar(parte, celula):
    """Decimação por agrupamento de vértices numa grade (o casco nas LODs de longe): a chave leva o lado da costura da UV."""
    p, uv, tri = parte['pos'], parte['uv'], parte['tri']
    ch = np.c_[np.floor(p / celula).astype(np.int64), np.floor(uv[:, 0] * 2.0).astype(np.int64)]
    _, grupo, cnt = np.unique(ch, axis=0, return_inverse=True, return_counts=True)
    grupo = grupo.ravel(); ng = grupo.max() + 1
    soma = lambda a: np.add.at(z := np.zeros((ng,) + a.shape[1:]), grupo, a) or z
    p2 = soma(p) / cnt[:, None]; uv2 = soma(uv) / cnt[:, None]; n2 = soma(parte['nor'])
    n2 /= np.linalg.norm(n2, axis=1, keepdims=True) + 1e-12
    t2 = grupo[tri]
    t2 = t2[(t2[:, 0] != t2[:, 1]) & (t2[:, 1] != t2[:, 2]) & (t2[:, 0] != t2[:, 2])]   # sem os degenerados
    _, ui = np.unique(np.sort(t2, 1), axis=0, return_index=True)                       # nem os repetidos
    t2 = t2[np.sort(ui)]
    usados = np.unique(t2); mapa = -np.ones(ng, int); mapa[usados] = np.arange(len(usados))
    return dict(tipo=parte['tipo'], pos=afastar(p2[usados]), uv=uv2[usados], nor=n2[usados], tri=mapa[t2])

def podar_cards(parte, teto):
    """Os cards maiores (pela área) até o teto de triângulos."""
    p, tri = parte['pos'], parte['tri']
    il = ilhas(tri, len(p))
    area = 0.5 * np.linalg.norm(np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]), axis=1)
    ids, inv = np.unique(il, return_inverse=True)
    a_il = np.bincount(inv, area); n_il = np.bincount(inv)
    fica = np.zeros(len(ids), bool); total = 0
    for k in np.argsort(-a_il):
        if total + n_il[k] > teto: continue
        fica[k] = True; total += n_il[k]
    t2 = tri[fica[inv]]
    usados = np.unique(t2); mapa = -np.ones(len(p), int); mapa[usados] = np.arange(len(usados))
    return dict(tipo='cards', pos=p[usados], uv=parte['uv'][usados], nor=parte['nor'][usados], tri=mapa[t2])

def ntri(partes): return sum(len(p['tri']) for p in partes)

LODS = {}
for e in ESTILOS:
    if e['id'] not in GEO: continue
    base = GEO[e['id']]
    volume = np.percentile(np.concatenate([trimesh.proximity.closest_point(alvo, p['pos'])[1] for p in base]), 75)
    niveis = [base]
    for l in (1, 2, 3):
        teto = TETO_LOD[l]
        if l == 3 and volume < LOD3_SO_VOLUME:
            niveis.append([]); continue
        casco = [p for p in base if p['tipo'] == 'casco']
        cards = [p for p in base if p['tipo'] == 'cards']
        # o casco por agrupamento até ~45% do teto; os cards maiores no resto
        cel = 0.004 * (1.6 ** (l - 1))
        while casco and ntri(casco) > 0.45 * teto and cel < 0.2:
            casco = [agrupar(p, cel) for p in [q for q in base if q['tipo'] == 'casco']]
            cel *= 1.25
        resto = max(0, teto - ntri(casco))
        cards = [podar_cards(p, resto) for p in cards] if resto else []
        niveis.append([p for p in casco + cards if len(p['tri'])])
    LODS[e['id']] = niveis
    print(f"{e['id']:15s} volume p75 {volume*1000:4.1f} mm · LODs {[ntri(n) for n in niveis]}")

# ------------------------------------------------------------------------------------------------------------ atlas
# Uma textura só (cards, casco e couro de todos os penteados): RGB = a luminância normalizada (0,5 = a mediana dos fios = a
# cor do jogador), A = a cobertura. Cada bloco com 8 px de borda (a 2048: os mips limpos até o nível 3): o couro e o D com a
# borda repetida, os cards com o alfa 0 e a cor estendida.
W_ATLAS, BORDA = 2048, 8
ESC_COURO = 496 / 2048                # o couro: a textura da cabeça de 2048 → 496 de largura (~ a do rosto na Alta, 512)
LADO_CARDS = 384                      # os cards: o lado maior da textura de opacidade → 384 texels

def preencher(gray, peso):
    """A cor dos texels sem cobertura sai dos vizinhos com cobertura (push-pull): sem franja escura no filtro."""
    out = gray.copy(); w = (peso > 0.5).astype(np.float32)
    num, den = gray * w, w.copy()
    falta = w < 0.5
    for s in (1, 2, 4, 8, 16, 32, 64):
        if not falta.any(): break
        n2 = cv2.GaussianBlur(num, (0, 0), s); d2 = cv2.GaussianBlur(den, (0, 0), s)
        ok = falta & (d2 > 1e-3)
        out[ok] = n2[ok] / d2[ok]; falta &= ~ok
    out[falta] = 0.5
    return out

def lum_norm(lum, peso, sigma, baixa):
    """A luminância dos fios em relação à cor do jogador: 0,5 × (lum ÷ a média LOCAL dos fios)^0,8 (o detalhe dos fios) × (a
    média local ÷ a mediana)^baixa (só um pouco da variação larga: a luz e a sombra da foto de origem e a pele aparecendo pelo
    cabelo ralo da borda viravam um halo claro na linha do cabelo), entre 0,2 e 0,8 (de ~0,4× a ~1,6× a cor do jogador)."""
    w = (peso > 0.85).astype(np.float32)
    if w.sum() < 50: w = (peso > 0.3).astype(np.float32)
    med = float(np.median(lum[w > 0.5])) if w.sum() > 50 else float(np.median(lum))
    base = cv2.GaussianBlur(lum * w, (0, 0), sigma) / np.maximum(cv2.GaussianBlur(w, (0, 0), sigma), 1e-4)
    base = np.where(cv2.GaussianBlur(w, (0, 0), sigma) > 1e-3, base, med)
    g = 0.5 * np.power(np.maximum(lum, 1e-6) / np.maximum(base, 1e-6), 0.8) * np.power(np.maximum(base, 1e-6) / max(med, 1e-6), baixa)
    return np.clip(g, 0.2, 0.8)

blocos = []   # (chave, rgba uint8, tipo 'repete' | 'cards')
couro_de = {}
for e in ESTILOS:
    c = e.get('couro')
    if not c: continue
    ch = 'couro:' + c + ':' + str(e.get('densidade', 1.0))
    couro_de[e['id']] = ch
    if any(b[0] == ch for b in blocos): continue
    H, lum = mascara(c)
    h0 = int(round((1 - VCOURO) * N))
    Hc, Lc = H[:h0], lum[:h0]
    w, h = int(N * ESC_COURO), int(round(h0 * ESC_COURO))
    Hc = cv2.resize(Hc, (w, h), interpolation=cv2.INTER_AREA); Lc = cv2.resize(Lc, (w, h), interpolation=cv2.INTER_AREA)
    # (a luminância só dos texels de cabelo certo: na borda macia da máscara a pele clara virava um halo claro na linha do cabelo)
    # (na borda da máscara o cabelo é ralo e a pele aparece: a luminância de lá virava um halo claro na linha do cabelo — o
    # detalhe sai só do miolo, H > 0,95, e a borda leva o dos vizinhos, sem passar de 0,55)
    gg = preencher(lum_norm(Lc, Hc, 10, 0.15), (Hc > 0.95).astype(np.float32))
    gg = np.where(Hc > 0.95, gg, np.minimum(gg, 0.55))
    a = np.clip(Hc * e.get('densidade', 1.0), 0, 1)
    rgba = np.dstack([gg, gg, gg, a])
    blocos.append((ch, (rgba * 255 + 0.5).astype(np.uint8), 'repete'))
# D: a região em que a textura do ROSTO tem cabelo pintado (a da cabeça base, Sports_Male_02, e a dos rostos reais, que pintam
# a cor da foto nessa mesma região — tools/rostos-reais): ali o shader da cabeça troca a textura pela pele do jogador antes de
# pintar o cabelo do penteado (o careca e o raspado sem o cabelo da foto). Só essa região (a união de todos os penteados descia
# pela nuca e deixava uma faixa de pele lisa abaixo da linha do cabelo dos curtos), com a borda larga (~1,5% da UV)
D = np.clip(mascara('Sports_Male_02')[0] * 1.3, 0, 1)
D = cv2.GaussianBlur(cv2.dilate(D, np.ones((41, 41), np.uint8)), (0, 0), 14) * (1 - ROSTO)
D = estender(D, COBRE)
h0 = int(round((1 - VCOURO) * N))
Dt = cv2.resize(D[:h0], (N // 8, int(round(h0 / 8))), interpolation=cv2.INTER_AREA)
blocos.append(('D', (np.dstack([Dt, Dt, Dt, np.ones_like(Dt)]) * 255 + 0.5).astype(np.uint8), 'repete'))
# os cards de cada fonte: a textura de opacidade recortada no alfa, na escala 512 ÷ o lado maior
cards_de = {}
for e in ESTILOS:
    f = e.get('fonte')
    if not f or 'cards' not in [p['tipo'] for p in GEO[e['id']]]: continue
    ch = 'cards:' + f; cards_de[e['id']] = ch
    if any(b[0] == ch for b in blocos): continue
    im = textura(f, 'opacity_color').astype(np.float32) / 255
    Ht, Wt = im.shape[:2]; esc = LADO_CARDS / max(Ht, Wt)
    al = im[..., 3]
    ys, xs = np.nonzero(al > 0.02)
    x0, x1, y0, y1 = max(0, xs.min() - 8), min(Wt, xs.max() + 9), max(0, ys.min() - 8), min(Ht, ys.max() + 9)
    cr = im[y0:y1, x0:x1]
    w, h = max(1, int(round((x1 - x0) * esc))), max(1, int(round((y1 - y0) * esc)))
    rgb = srgb_lin(cr[..., :3]); lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    lum = cv2.resize(lum, (w, h), interpolation=cv2.INTER_AREA); a = cv2.resize(cr[..., 3], (w, h), interpolation=cv2.INTER_AREA)
    gg = preencher(lum_norm(lum, a, 14, 0.35), a)
    blocos.append((ch, (np.dstack([gg, gg, gg, a]) * 255 + 0.5).astype(np.uint8), 'cards', (x0, y0, esc, Wt, Ht)))

# empacotamento pelo horizonte (skyline, o mais baixo e depois o mais à esquerda; os mais altos primeiro), largura W_ATLAS
ordem = sorted(range(len(blocos)), key=lambda i: (-blocos[i][1].shape[0], -blocos[i][1].shape[1]))
ceu = np.zeros(W_ATLAS, int); lugar = {}
for i in ordem:
    h, w = blocos[i][1].shape[:2]
    W2, H2 = w + 2 * BORDA, h + 2 * BORDA
    melhor = None
    for x in range(0, W_ATLAS - W2 + 1, 8):
        yb = ceu[x:x + W2].max()
        if melhor is None or yb < melhor[1]: melhor = (x, yb)
    x, yb = melhor
    ceu[x:x + W2] = yb + H2
    lugar[i] = (x + BORDA, yb + BORDA)
H_ATLAS = int(np.ceil(ceu.max() / 64) * 64)
atlas = np.zeros((H_ATLAS, W_ATLAS, 4), np.uint8); atlas[..., :3] = 128
RET = {}
for i, b in enumerate(blocos):
    ch, img, tipo = b[0], b[1], b[2]
    h, w = img.shape[:2]; px, py = lugar[i]
    if tipo == 'repete':
        bb = cv2.copyMakeBorder(img, BORDA, BORDA, BORDA, BORDA, cv2.BORDER_REPLICATE)
    else:
        bb = cv2.copyMakeBorder(img, BORDA, BORDA, BORDA, BORDA, cv2.BORDER_REPLICATE); bb[..., 3] = 0
        bb[BORDA:BORDA + h, BORDA:BORDA + w, 3] = img[..., 3]
    atlas[py - BORDA:py + h + BORDA, px - BORDA:px + w + BORDA] = bb
    # o retângulo na UV do atlas (v para cima: a linha 0 da imagem é v = 1)
    RET[ch] = [px / W_ATLAS, 1 - (py + h) / H_ATLAS, w / W_ATLAS, h / H_ATLAS]
    if tipo == 'cards': RET[ch + ':orig'] = b[3]
print(f'atlas {W_ATLAS} × {H_ATLAS}: {len(blocos)} blocos, ocupação {sum(b[1].shape[0] * b[1].shape[1] for b in blocos) / (W_ATLAS * H_ATLAS) * 100:.0f}%')

def uv_atlas(parte, eid):
    uv = parte['uv']
    if parte['tipo'] == 'casco':
        r = RET[couro_de[eid]]
        return np.c_[r[0] + np.clip(uv[:, 0], 0, 1) * r[2], r[1] + np.clip((uv[:, 1] - VCOURO) / (1 - VCOURO), 0, 1) * r[3]]
    r = RET[cards_de[eid]]; x0, y0, esc, Wt, Ht = RET[cards_de[eid] + ':orig']
    ix = (uv[:, 0] * Wt - x0) * esc; iy = ((1 - uv[:, 1]) * Ht - y0) * esc   # pixel dentro do bloco (y para baixo)
    w, h = r[2] * W_ATLAS, r[3] * H_ATLAS
    return np.c_[r[0] + np.clip(ix, 0, w) / W_ATLAS, r[1] + (h - np.clip(iy, 0, h)) / H_ATLAS]

# ------------------------------------------------------------------------------------------------------------ saída
# cabelos.bin: por penteado e LOD — pos int16 ×3 (na caixa de todos), uv uint16 ×2 (a UV do atlas), idx uint16 ×3 — cada
# bloco alinhado em 4 bytes; o casco vem primeiro (ncasco vértices). Uma LOD igual à anterior aponta para os mesmos dados.
# As normais saem na carga (render/cabelos3d.js normaisCabelo: o raio do crânio + a da superfície; a mesma conta de
# normal_radial daqui), sem 3 bytes por vértice no arquivo.
todos = np.vstack([p['pos'] for nv in LODS.values() for lv in nv for p in lv])
MN, MX = todos.min(0) - 1e-4, todos.max(0) + 1e-4
partes_bin, off = [], 0
def bloco(arr):
    global off
    b = np.ascontiguousarray(arr).tobytes(); pad = (-len(b)) % 4
    partes_bin.append(b + b'\0' * pad); o = off; off += len(b) + pad
    return o
saida_estilos = []
for e in ESTILOS:
    ent = {'id': e['id']}
    if e['id'] in couro_de: ent['couro'] = [round(v, 6) for v in RET[couro_de[e['id']]]]
    if e['id'] in LODS:
        lods_j, ant = [], None
        for nivel in LODS[e['id']]:
            if not nivel: lods_j.append(None); continue
            pos = np.vstack([p['pos'] for p in nivel]); nor = np.vstack([p['nor'] for p in nivel])
            uv = np.vstack([uv_atlas(p, e['id']) for p in nivel])
            tri, base = [], 0
            for p in nivel: tri.append(p['tri'] + base); base += len(p['pos'])
            tri = np.vstack(tri)
            chave = hashlib.sha1(pos.tobytes() + tri.tobytes()).hexdigest()
            if ant and ant[0] == chave: lods_j.append(ant[1]); continue
            q = np.round((pos - MN) / (MX - MN) * 65534 - 32767).astype(np.int16)
            j = {'nv': int(len(pos)), 'ntri': int(len(tri)), 'ncasco': int(sum(len(p['pos']) for p in nivel if p['tipo'] == 'casco')),
                 'pos': bloco(q),
                 'uv': bloco(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)), 'idx': bloco(tri.astype(np.uint16))}
            # a esfera que envolve (o recorte por instância da BatchedMesh)
            ce = (pos.min(0) + pos.max(0)) / 2
            j['esfera'] = [round(float(v), 5) for v in ce] + [round(float(np.linalg.norm(pos - ce, axis=1).max()), 5)]
            lods_j.append(j); ant = (chave, j)
        ent['lods'] = lods_j
    saida_estilos.append(ent)
binario = b''.join(partes_bin)
open(os.path.join(pasta, 'cabelos.bin'), 'wb').write(binario)
r6 = lambda v: [round(float(x), 6) for x in v]
indice = {
    'versao': 1,
    'fonte': 'Microsoft Rocketbox Avatar Library (MIT), avatares masculinos; tools/humano/cabelos.py',
    'descricao': 'Biblioteca de cabelos 3D (Etapa 5): por penteado, os cards e o casco por LOD (rígidos no osso da cabeça, no '
                 'repouso do jogo: x frente, y cima, z direita) e o couro (a pintura na UV da cabeça). Atlas: RGB = a luminância '
                 '(0,5 = a cor do jogador), A = a cobertura; retângulos na UV do atlas [u0, v0, du, dv], v para cima.',
    'caixa': {'min': r6(MN), 'max': r6(MX)}, 'centro': r6(C), 'folga': FOLGA,
    'vcouro': VCOURO, 'd': [round(v, 6) for v in RET['D']],
    'atlas': {'largura': W_ATLAS, 'altura': H_ATLAS, 'alta': 'cabelos-2048.webp', 'media': 'cabelos-1024.webp'},
    'estilos': saida_estilos,
    'bin': {'bytes': len(binario), 'sha256': hashlib.sha256(binario).hexdigest()},
}
json.dump(indice, open(os.path.join(pasta, 'cabelos.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
img = Image.fromarray(atlas, 'RGBA')
img.save(os.path.join(pasta, 'cabelos-2048.webp'), 'WEBP', quality=75, alpha_quality=70, method=6, exact=True)
img.resize((W_ATLAS // 2, H_ATLAS // 2), Image.LANCZOS).save(os.path.join(pasta, 'cabelos-1024.webp'), 'WEBP', quality=78, alpha_quality=70, method=6, exact=True)
print('cabelos.bin', len(binario), 'B;', {f: os.path.getsize(os.path.join(pasta, f)) for f in ('cabelos.json', 'cabelos-2048.webp', 'cabelos-1024.webp')})
if PREVIA:
    os.makedirs(PREVIA, exist_ok=True)
    np.save(os.path.join(PREVIA, 'atlas.npy'), atlas)
    vis = atlas.astype(np.float32); a = vis[..., 3:] / 255
    Image.fromarray((vis[..., :3] * a + np.array([255, 0, 255]) * (1 - a)).astype(np.uint8)).save(os.path.join(PREVIA, 'atlas.png'))
    np.savez(os.path.join(PREVIA, 'lods.npz'), **{f"{k}_{l}_{n}": np.vstack([p[n] for p in lv]) for k, nv in LODS.items() for l, lv in enumerate(nv) if lv for n in ('pos',)})
