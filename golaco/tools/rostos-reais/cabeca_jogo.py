# A cabeça do corpo humano COMO O JOGO A DESENHA: lida de golaco/assets/jogador/corpo.json + corpo.bin (a mesma conta de
# js/render/corpo-dados.js: posição int16 na caixa, normal int8, UV uint16), no espaço de REPOUSO do jogo (x frente, y cima,
# z direita do jogador). Substitui o render do Blender (rb_cabeca.py) no processo v3: o molde, a forma de cada jogador e a
# conferência pelo SFace saem daqui, sem o FBX do Rocketbox. Também um rasterizador simples (numpy, z-buffer, UV e normal
# interpoladas, textura bilinear, Lambert) para o render de frente da cabeça.
import json, math, numpy as np


def ler_corpo(pasta):
    """{nivel: {'corpo': {...}, 'cabeca': {...}}} com pos (n, 3), nor (n, 3), uv (n, 2), idx (m, 3)."""
    ind = json.load(open(pasta + '/corpo.json'))
    b = open(pasta + '/corpo.bin', 'rb').read()
    lods = []
    for l in ind['lods']:
        partes = {}
        for nome, p in l['partes'].items():
            nv = p['nv']
            q = np.frombuffer(b, np.int16, nv * 3, p['pos']['off']).reshape(-1, 3).astype(np.float64)
            mn, mx = np.array(p['min']), np.array(p['max'])
            # a MESMA conta do lerCorpo (em double, guardada num Float32Array: o que o shader recebe)
            pos = (mn + ((q + 32767) / 65534) * (mx - mn)).astype(np.float32).astype(np.float64)
            qn = np.frombuffer(b, np.int8, nv * 3, p['nor']['off']).reshape(-1, 3) / 127.0
            nor = qn / np.maximum(np.linalg.norm(qn, axis=1, keepdims=True), 1e-9)
            uv = np.frombuffer(b, np.uint16, nv * 2, p['uv']['off']).reshape(-1, 2) / 65535.0
            idx = np.frombuffer(b, np.uint16, p['ntri'] * 3, p['idx']['off']).reshape(-1, 3).astype(np.int64)
            partes[nome] = {'nv': nv, 'pos': pos, 'nor': nor, 'uv': uv, 'idx': idx}
        lods.append(partes)
    return lods


def componentes(P, T, tol=1e-5):
    """O componente de cada vértice, soldando pela posição (a costura da UV duplica o vértice)."""
    n = len(P); pai = np.arange(n)

    def raiz(i):
        while pai[i] != i:
            pai[i] = pai[pai[i]]; i = pai[i]
        return i

    def une(a, b):
        a, b = raiz(a), raiz(b)
        if a != b: pai[a] = b
    for t in T:
        une(t[0], t[1]); une(t[1], t[2])
    visto = {}
    for i, k in enumerate(map(tuple, np.round(P / tol).astype(np.int64))):
        if k in visto: une(i, visto[k])
        else: visto[k] = i
    return np.array([raiz(i) for i in range(n)])


def pele_e_globos(P, T):
    """(pele: bool por vértice — a maior superfície —, [os vértices de cada globo do olho, o do lado +z primeiro])."""
    c = componentes(P, T)
    u, cnt = np.unique(c, return_counts=True)
    pele = c == u[np.argmax(cnt)]
    globos = [np.flatnonzero(c == k) for k in u if k != u[np.argmax(cnt)]]
    globos.sort(key=lambda v: -P[v, 2].mean())
    return pele, globos


def grupos_normais(P, T, tol=2e-4, ang=60):
    """Os grupos da SOLDA das normais (a mesma regra do tools/humano/exportar_bin.py soldar_normais): os vértices no mesmo
    lugar (a costura da UV duplica o vértice) com as normais do repouso a menos de `ang` graus ficam juntos; superfícies
    diferentes que se encostam (os lábios na fenda da boca, a pálpebra) ficam separadas. Devolve o grupo de cada vértice."""
    n = _normais_brutas(P, T)
    nn = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    _, g = np.unique(np.round(P / tol).astype(np.int64), axis=0, return_inverse=True)
    g = g.ravel(); out = np.arange(len(P)); c = np.cos(np.radians(ang))
    ordem = np.argsort(g, kind='stable'); cortes = np.flatnonzero(np.diff(g[ordem])) + 1
    for membros in np.split(ordem, cortes):
        resto = list(membros)
        while resto:
            base = resto[0]; junto = [v for v in resto if nn[v] @ nn[base] >= c]
            out[junto] = base; resto = [v for v in resto if v not in junto]
    return out


def _normais_brutas(P, T):
    n = np.zeros_like(P)
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], f)
    return n


def normais(P, T, grupos):
    """Normais por vértice pela área, soldadas pelos `grupos` (grupos_normais, calculados no REPOUSO: a mesma solda na malha
    deformada)."""
    n = _normais_brutas(P, T)
    s = np.zeros_like(P); np.add.at(s, grupos, n)
    n = s[grupos]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def amostra(tex, u, v):
    """Leitura bilinear da textura (H, W, c) na UV (v para cima, a linha 0 da imagem em cima)."""
    H, W = tex.shape[:2]
    x = u * W - 0.5; y = (1 - v) * H - 0.5
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    x0c, x1c = np.clip(x0, 0, W - 1), np.clip(x0 + 1, 0, W - 1)
    y0c, y1c = np.clip(y0, 0, H - 1), np.clip(y0 + 1, 0, H - 1)
    return (tex[y0c, x0c] * (1 - fx) + tex[y0c, x1c] * fx) * (1 - fy) + (tex[y1c, x0c] * (1 - fx) + tex[y1c, x1c] * fx) * fy


def camera(olho, alvo, cima=(0, 1, 0)):
    olho, alvo = np.array(olho, float), np.array(alvo, float)
    f = alvo - olho; f /= np.linalg.norm(f)
    r = np.cross(f, cima); r /= np.linalg.norm(r)
    return olho, r, np.cross(r, f), f


def render(P, N, UV, T, tex, cam, W=512, H=512, fov=None, orto=None, luz=(1, 0.3, 0.2), amb=0.4, fundo=(0.85, 0.85, 0.85), atributos=None):
    """Render da malha: perspectiva (fov em graus) ou ortográfico (orto = a largura do quadro em m). Devolve {img (H, W, 3)
    na ordem de canais da textura, ok, uv, tid, bar, attr}."""
    o, r, u, f = cam
    d = P - o
    xc, yc, zc = d @ r, d @ u, d @ f
    if orto is not None:
        sx = xc / orto * W + W / 2; sy = -yc / orto * W + H / 2
    else:
        k = (W / 2) / math.tan(math.radians(fov) / 2)
        sx = xc / zc * k + W / 2; sy = -yc / zc * k + H / 2
    img = np.empty((H, W, 3), np.float32); img[:] = fundo
    zb = np.full((H, W), np.inf, np.float32); tid = np.full((H, W), -1, np.int32); bar = np.zeros((H, W, 3), np.float32)
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32) + 0.5
    for k_, (a, b, c) in enumerate(T):
        A, B, C = (sx[a], sy[a]), (sx[b], sy[b]), (sx[c], sy[c])
        dd = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
        if dd >= 0: continue  # de costas
        x0 = max(0, int(math.floor(min(A[0], B[0], C[0])))); x1 = min(W - 1, int(math.ceil(max(A[0], B[0], C[0]))))
        y0 = max(0, int(math.floor(min(A[1], B[1], C[1])))); y1 = min(H - 1, int(math.ceil(max(A[1], B[1], C[1]))))
        if x1 < x0 or y1 < y0: continue
        X = xs[y0:y1 + 1, x0:x1 + 1]; Y = ys[y0:y1 + 1, x0:x1 + 1]
        l1 = ((B[1] - C[1]) * (X - C[0]) + (C[0] - B[0]) * (Y - C[1])) / dd
        l2 = ((C[1] - A[1]) * (X - C[0]) + (A[0] - C[0]) * (Y - C[1])) / dd
        l3 = 1 - l1 - l2
        den = (l1 >= 0) & (l2 >= 0) & (l3 >= 0)
        if not den.any(): continue
        z = l1 * zc[a] + l2 * zc[b] + l3 * zc[c]
        sub = zb[y0:y1 + 1, x0:x1 + 1]
        m = den & (z < sub)
        sub[m] = z[m]
        tid[y0:y1 + 1, x0:x1 + 1][m] = k_
        bar[y0:y1 + 1, x0:x1 + 1][m] = np.stack([l1, l2, l3], -1)[m]
    ok = tid >= 0
    t = np.where(ok, tid, 0)
    ia, ib, ic = T[t, 0], T[t, 1], T[t, 2]

    def interp(V):
        if orto is not None: return bar[..., 0:1] * V[ia] + bar[..., 1:2] * V[ib] + bar[..., 2:3] * V[ic]
        w0, w1, w2 = bar[..., 0] / zc[ia], bar[..., 1] / zc[ib], bar[..., 2] / zc[ic]; s = np.maximum(w0 + w1 + w2, 1e-12)
        return (w0[..., None] * V[ia] + w1[..., None] * V[ib] + w2[..., None] * V[ic]) / s[..., None]
    uv = interp(UV); n = interp(N); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
    cor = amostra(tex, uv[..., 0], uv[..., 1])
    L = np.array(luz, float); L /= np.linalg.norm(L)
    sh = amb + (1 - amb) * np.clip(n @ L, 0, 1)
    img[ok] = (cor * sh[..., None])[ok]
    out = {'img': img, 'ok': ok, 'uv': uv, 'tid': tid, 'bar': bar}
    if atributos is not None: out['attr'] = interp(atributos)
    return out
