# A FORMA da cabeça de cada jogador (processo v3 dos rostos reais): os 478 marcos 3D do MediaPipe na foto dele, alinhados
# aos do molde (molde.py) por Procrustes (rotação, escala única, translação), viram o deslocamento de cada marco; um campo
# suave em 3D (RBF poliarmônica φ(r) = r, a do menor "dobrar" em 3D, com a parte afim, regularizada nos marcos) leva o
# deslocamento aos vértices da cabeça (LOD0 e LOD1), multiplicado pelo peso do molde (ZERO no crânio-base: o cabelo, as
# orelhas, a nuca e a costura do pescoço). Como o vértice leva a UV junto, a textura do rosto (os marcos da foto na UV dos
# marcos do molde) cai certa na forma nova.
#   - o contorno do rosto (o oval) entra só no plano da foto (y, z): a profundidade dele é tangente ao raio;
#   - a profundidade (x) de dentro vale `PROF` (o z do MediaPipe de uma foto só é uma estimativa);
#   - simetria: `SIM` do deslocamento é a média com o espelho do par (o erro de uma foto de lado é assimétrico);
#   - os OLHOS: a pálpebra (a pele a ≤ 6 mm do globo) e o globo vão juntos, por uma semelhança (translação + escala
#     ±`ESC_OLHO`) — sem fresta entre a pálpebra e o olho nem a pele entrando no globo;
#   - a BOCA vai em bloco: os lábios e a pele a ≤ 7 mm deles por uma afim (translação, a largura pelos cantos ±`ESC_BOCA`,
#     a altura pelos lábios de fora ±`ALT_BOCA`) — os 40 marcos dos lábios, cada um com o seu alvo, esticavam os triângulos
#     finos dos lábios até 3× e abriam a fenda da boca;
#   - limite de `LIM` por marco.
# Normais: as do repouso + a diferença das normais da malha deformada e da original (soldadas pela posição e pelo ângulo,
# como a exportação do corpo: na fenda da boca os dois lábios ficam com a sua).
import numpy as np
from cabeca_jogo import normais, grupos_normais

OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150,
        136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
OLHO_E = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]          # o olho do lado +z (direito do jogador)
OLHO_D = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]
# as linhas de dentro dos lábios: (de cima, de baixo)
LABIO_FORA = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
LABIO_DENTRO = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191]
PARAM = {'GANHO': 0.9, 'PROF': 0.5, 'SIM': 0.7, 'LIM': 0.014, 'ESC_OLHO': 0.08, 'ESC_BOCA': 0.15, 'ALT_BOCA': 0.15, 'LAMBDA': 3e-4,
         'BOCA_R': 0.007, 'PERTO': 0.006}


def para_jogo(Lf):
    """Os marcos da foto (x, y em px, z do MediaPipe na escala do x) no referencial do jogo (x frente, y cima, z direita
    do jogador), em px: a imagem x → −z, a imagem y → −y, o z do MediaPipe (cresce para longe da câmera) → −x."""
    return np.stack([-Lf[:, 2], -Lf[:, 1], -Lf[:, 0]], 1)


def umeyama(X, Y, w=None):
    """A semelhança (s, R, t) que leva X a Y (mínimos quadrados com pesos)."""
    w = np.ones(len(X)) if w is None else w
    w = w / w.sum()
    mx, my = w @ X, w @ Y
    A, B = X - mx, Y - my
    C = (A * w[:, None]).T @ B
    U, S, Vt = np.linalg.svd(C)
    D = np.eye(3); D[2, 2] = np.sign(np.linalg.det(U @ Vt))
    Rm = U @ D @ Vt
    s = (S * np.diag(D)).sum() / (w @ (A ** 2).sum(1))
    return s, Rm, my - s * mx @ Rm


def rbf_ajusta(C, V, lam):
    """φ(r) = r com a parte afim: os pesos (a, b) tais que f(C_i) ≈ V_i (lam_i na diagonal)."""
    n = len(C)
    K = np.sqrt(((C[:, None] - C[None]) ** 2).sum(-1)) + np.diag(lam)
    Pm = np.hstack([np.ones((n, 1)), C])
    A = np.zeros((n + 4, n + 4)); A[:n, :n] = K; A[:n, n:] = Pm; A[n:, :n] = Pm.T
    b = np.zeros(n + 4); b[:n] = V
    x = np.linalg.solve(A, b)
    return x[:n], x[n:]


def rbf_avalia(C, a, b, Q):
    return np.sqrt(((Q[:, None] - C[None]) ** 2).sum(-1)) @ a + b[0] + Q @ b[1:]


def deslocamentos(Lf, M, p=None):
    """Os deslocamentos dos marcos do molde (478, 3) em m e o que mais a forma usa."""
    p = {**PARAM, **(p or {})}
    Q3, par = M['Q3'], M['par']
    X = para_jogo(Lf)[:478]
    dentro = np.ones(478, bool); dentro[OVAL] = False; dentro[468:] = False
    s, Rm, t = umeyama(X[dentro], Q3[dentro])
    A = s * X @ Rm + t
    d = A - Q3
    # simetria parcial: a média com o espelho do par (o par espelhado: z troca de sinal)
    esp = d[par] * [1, 1, -1]
    d = (1 - p['SIM']) * d + p['SIM'] * (d + esp) / 2
    d[:, 0] *= p['PROF']
    d *= p['GANHO']
    n = np.linalg.norm(d, axis=1, keepdims=True)
    d = d * np.minimum(1, p['LIM'] / np.maximum(n, 1e-12))
    # os olhos: semelhança pelo contorno do olho (o do molde × o da foto alinhada)
    olhos = []
    for ol in (OLHO_E, OLHO_D):
        a0 = Q3[ol]; a1 = Q3[ol] + d[ol]
        c0, c1 = a0.mean(0), a1.mean(0)
        e = np.linalg.norm(a1[:, 1:] - c1[1:], axis=1).mean() / max(np.linalg.norm(a0[:, 1:] - c0[1:], axis=1).mean(), 1e-9)
        e = float(np.clip(e, 1 - p['ESC_OLHO'], 1 + p['ESC_OLHO']))
        olhos.append((c0, c1 - c0, e))
    # a boca: a afim pelos lábios de fora (o centro, a largura pelos cantos 61–291 em z, a altura 0–17 em y)
    a0 = Q3[LABIO_FORA]; a1 = a0 + d[LABIO_FORA]
    c0, c1 = a0.mean(0), a1.mean(0)
    lb0 = abs(Q3[61, 2] - Q3[291, 2]); lb1 = abs(Q3[61, 2] + d[61, 2] - Q3[291, 2] - d[291, 2])
    al0 = Q3[0, 1] - Q3[17, 1]; al1 = Q3[0, 1] + d[0, 1] - Q3[17, 1] - d[17, 1]
    ez = float(np.clip(lb1 / max(lb0, 1e-9), 1 - p['ESC_BOCA'], 1 + p['ESC_BOCA']))
    ey = float(np.clip(al1 / max(al0, 1e-9), 1 - p['ALT_BOCA'], 1 + p['ALT_BOCA']))
    boca = (c0, c1 - c0, np.array([1.0, ey, ez]))
    return d, olhos, {'s': s, 'R': Rm, 'res': float(np.linalg.norm(A[dentro] - Q3[dentro], axis=1).mean()), 'boca': boca}


def forma(Lf, M, lods, p=None):
    """Os deslocamentos (Δp) e as normais novas (Δn) por LOD: {nivel: (dp (n, 3), dn (n, 3))} nos vértices `mexem`."""
    p = {**PARAM, **(p or {})}
    d, olhos, info = deslocamentos(Lf, M, p)
    Q3 = M['Q3']
    oval = np.zeros(478, bool); oval[OVAL] = True
    usar = np.ones(478, bool); usar[468:] = False
    for ol in (OLHO_E, OLHO_D): usar[ol] = False
    usar[LABIO_FORA] = False; usar[LABIO_DENTRO] = False
    bc0, btr, besc = info['boca']
    labios = Q3[LABIO_FORA + LABIO_DENTRO]

    def zona_boca(P):
        dd = np.sqrt(((P[:, None] - labios[None]) ** 2).sum(-1)).min(1)
        return np.flatnonzero(dd <= p['BOCA_R'])
    # os dados do campo: os marcos (o oval sem a profundidade), a pálpebra de cada olho (a semelhança) e os zeros da
    # fronteira do crânio-base
    dados = []
    for k in range(3):
        m = usar & (~oval if k == 0 else True)
        C = [Q3[m]]; V = [d[m, k]]; lam = [np.full(m.sum(), p['LAMBDA'])]
        for g in (0, 1):
            anel = M[f'anel0_{g}']
            c0, tr, e = olhos[g]
            P0 = lods[0]['cabeca']['pos'][anel]
            sub = P0
            C.append(sub); V.append((tr + (e - 1) * (sub - c0))[:, k]); lam.append(np.zeros(len(sub)))
        zb = lods[0]['cabeca']['pos'][zona_boca(lods[0]['cabeca']['pos'])]
        C.append(zb); V.append((btr + (besc - 1) * (zb - bc0))[:, k]); lam.append(np.zeros(len(zb)))
        C.append(M['fronteira']); V.append(np.zeros(len(M['fronteira']))); lam.append(np.zeros(len(M['fronteira'])))
        C, V, lam = np.vstack(C), np.concatenate(V), np.concatenate(lam)
        # os marcos a < `PERTO` de uma restrição dura (a pálpebra, a boca) saem: o alvo de cada um brigava com o bloco (a escala
        # do olho e da boca é limitada) e esticava a faixa entre os dois (embaixo do olho, em cima do lábio)
        nm = int(m.sum()); duro = C[nm:][lam[nm:] == 0]
        if len(duro):
            perto = np.sqrt(((C[:nm, None] - duro[None]) ** 2).sum(-1)).min(1) < p['PERTO']
            keep = np.concatenate([~perto, np.ones(len(C) - nm, bool)])
            C, V, lam = C[keep], V[keep], lam[keep]
        # sem pontos repetidos (a costura da UV duplica o vértice: a matriz ficava singular) nem dois a < 1 mm (o primeiro
        # fica: os marcos vêm antes das restrições)
        fica = []
        for i in range(len(C)):
            if not fica or np.sqrt(((C[fica] - C[i]) ** 2).sum(1)).min() >= 0.001: fica.append(i)
        dados.append((C[fica], V[fica], lam[fica]))
    pesos = [rbf_ajusta(C, V, lam) for C, V, lam in dados]
    out = {}
    for nv in (0, 1):
        h = lods[nv]['cabeca']; P = h['pos']; T = h['idx']
        w = M[f'w{nv}']
        dp = np.zeros_like(P)
        for k in range(3):
            C = dados[k][0]; a, b = pesos[k]
            dp[:, k] = rbf_avalia(C, a, b, P) * w
        # a pálpebra e o globo: a semelhança inteira, no peso do centro do olho (sem fresta)
        for g in (0, 1):
            c0, tr, e = olhos[g]
            anel, globo = M[f'anel{nv}_{g}'], M[f'globo{nv}_{g}']
            wo = float(w[anel].mean())
            for vv in (anel, globo):
                dp[vv] = wo * (tr + (e - 1) * (P[vv] - c0))
        # a boca em bloco (a afim; no peso dela)
        zb = zona_boca(P)
        dp[zb] = float(w[zb].mean()) * (btr + (besc - 1) * (P[zb] - bc0))
        lista = M[f'lista{nv}']
        fora = np.ones(len(P), bool); fora[lista] = False
        dp[fora] = 0
        gr = grupos_normais(P, T)
        n0 = normais(P, T, gr); n1 = normais(P + dp, T, gr)
        dn = n1 - n0
        dn[fora] = 0
        out[nv] = (dp, dn)
    return out, info, olhos


def quantiza(out, M, passo=0.000125):
    """Os bytes do arquivo .forma: 'FRM1', n0, n1 (uint16) e, para cada vértice que mexe (LOD0 e depois LOD1), Δp em int8
    (passo de 0,125 mm: ±15,9 mm) e Δn em int8 (×127)."""
    blocos = [b'FRM1', np.array([len(M['lista0']), len(M['lista1'])], '<u2').tobytes()]
    for nv in (0, 1):
        dp, dn = out[nv]; L = M[f'lista{nv}']
        q = np.clip(np.round(dp[L] / passo), -127, 127).astype(np.int8)
        qn = np.clip(np.round(dn[L] * 127), -127, 127).astype(np.int8)
        blocos.append(np.hstack([q, qn]).tobytes())
    return b''.join(blocos)
