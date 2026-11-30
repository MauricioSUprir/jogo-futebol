# O TOM DA PELE de uma foto de rosto (os rostos reais e as cores das fotos do TM: a mesma conta). Puro (numpy + OpenCV):
#  - normalizar(F, Lf): o balanço de branco e a exposição pela esclera e a exposição conferida pela pele (rosto_na_cabeca.py,
#    v3/v4; F = BGR em float 0–1, Lf = os marcos do MediaPipe em px);
#  - tom_da_foto(F, Lf): a mediana L*a*b* das bochechas e da testa;
#  - faixa_pele(tf, v5): a cor levada à faixa das peles de verdade (o L* fica);
#  - lab_hex(lab): '#rrggbb'.
import os, math, numpy as np, cv2

BOCH = [116, 117, 118, 119, 100, 142, 203, 206, 216, 192, 213, 147, 123, 345, 346, 347, 348, 329, 371, 423, 426, 436, 416, 433, 376, 352]
TESTA = [109, 10, 338, 337, 336, 9, 107, 108, 151, 299, 69]


def regiao(img, L, idx):
    m = np.zeros(img.shape[:2], np.uint8)
    for grupo in (idx[:13], idx[13:26]) if len(idx) > 13 else (idx,):
        cv2.fillPoly(m, [cv2.convexHull(L[grupo, :2].astype(np.int32))], 255)
    return m > 0


def lab(img): return cv2.cvtColor(np.clip(img, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)


def normalizar(F, Lf):
    # balanço de branco e exposição pela ESCLERA (o branco dos olhos é quase branco em qualquer pessoa): a foto de estádio,
    # de sombra ou de câmera fria deixava o rosto escuro e cinza no jogo. Os pixels dentro do contorno dos olhos, fora da
    # íris, os 40% mais claros; ganho por canal (no linear) para levar à esclera de referência, limitado
    OLHO_E = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
    OLHO_D = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]
    msc = np.zeros(F.shape[:2], np.uint8)
    for ol in (OLHO_E, OLHO_D): cv2.fillPoly(msc, [Lf[ol, :2].astype(np.int32)], 255)
    for ci in (468, 473):
        raio = np.mean([np.hypot(*(Lf[ci + j, :2] - Lf[ci, :2])) for j in range(1, 5)])
        cv2.circle(msc, tuple(int(x) for x in Lf[ci, :2]), max(1, int(raio * 1.15)), 0, -1)
    px = F[msc > 0]
    if len(px) >= 12:
        lum = px.mean(1); claro = px[lum >= np.percentile(lum, 60)]
        lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
        srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 0), 1 / 2.4) - 0.055)
        alvo = lin(np.array([0.74, 0.76, 0.80]))          # BGR: a esclera de referência, levemente fria
        ganho = np.clip(alvo / np.maximum(lin(claro.mean(0)), 1e-3), 0.8, 1.7)
        # o ganho de exposição comum (média) inteiro, o desvio de cor de cada canal pela metade (a esclera também é amarelada)
        gm = np.exp(np.log(ganho).mean()); ganho = gm * (ganho / gm) ** 0.5
        # v3: a esclera só vale quando ela é de fato mais clara que a pele (≥ 12 L*): no olho apertado ou na sombra da
        # sobrancelha os "40% mais claros" do contorno do olho são pálpebra, o ganho ia ao teto (1,7) e a pele ESCURA virava
        # clara (o Gerson saía com L* 83 antes do teto da pele). Sem esclera confiável, só a cor (o brilho fica); e o brilho
        # nunca sobe mais que 1,4×
        _mp = np.zeros(F.shape[:2], np.uint8)
        for _g in ([116, 117, 118, 119, 100, 142, 203, 206, 216, 192, 213, 147, 123], [345, 346, 347, 348, 329, 371, 423, 426, 436, 416, 433, 376, 352]):
            cv2.fillPoly(_mp, [cv2.convexHull(Lf[_g, :2].astype(np.int32))], 255)
        _lab = lambda x: cv2.cvtColor(np.clip(x, 0, 1).astype(np.float32)[None], cv2.COLOR_BGR2Lab)[0]
        Lpele = float(np.median(_lab(F[_mp > 0])[:, 0])) if (_mp > 0).any() else 50.0
        Lescl = float(_lab(claro.mean(0, keepdims=True))[0, 0])
        if Lescl < Lpele + 12: ganho = ganho / gm; gm = 1.0
        elif gm > 1.4: ganho = ganho * 1.4 / gm; gm = 1.4
        F = np.clip(srgb(lin(F) * ganho), 0, 1).astype(np.float32)
        print('esclera: L* %.1f (pele %.1f), ganho BGR %s' % (Lescl, Lpele, ganho.round(2)))
    # a exposição conferida pela PELE (olho escuro ou apertado mostra pouca esclera e o ganho clareava o rosto até o branco):
    # o L* da pele das bochechas e da testa fica entre 24 e 72 (a faixa das peles de verdade sob luz de jogo)
    _m = np.zeros(F.shape[:2], np.uint8)
    for _g in ([116, 117, 118, 119, 100, 142, 203, 206, 216, 192, 213, 147, 123], [345, 346, 347, 348, 329, 371, 423, 426, 436, 416, 433, 376, 352], [109, 10, 338, 337, 336, 9, 107, 108, 151, 299, 69]):
        cv2.fillPoly(_m, [cv2.convexHull(Lf[_g, :2].astype(np.int32))], 255)
    _L = float(np.median(cv2.cvtColor(np.clip(F, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)[..., 0][_m > 0]))
    _alvoL = min(72.0, max(24.0, _L))
    if abs(_alvoL - _L) > 0.5:
        _lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
        _srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 0), 1 / 2.4) - 0.055)
        _Y = lambda L: ((L + 16) / 116) ** 3
        F = np.clip(_srgb(_lin(F) * (_Y(_alvoL) / _Y(_L))), 0, 1).astype(np.float32)
        print('exposição pela pele: L* %.1f -> %.1f' % (_L, _alvoL))
    return F


def tom_da_foto(F, Lf):
    """a mediana L*a*b* das bochechas e da testa (a foto já normalizada)."""
    return np.median(lab(F)[regiao(F, Lf, BOCH) | regiao(F, Lf, TESTA)], 0)


def faixa_pele(tf, v5=True):
    """o tom de PELE de verdade fica numa faixa de cor (a* 9–24, b* 10–30, matiz 35–66°, croma 15–32; v5: matiz 42–66° puxado a
    55° quando a foto está longe da faixa): a luz verde do gramado, o casaco ou a sombra azulada da foto puxavam o tom para o
    cinza-esverdeado; a cor vai para o ponto mais perto dentro da faixa (o L* fica: a exposição já foi conferida pela pele)."""
    tf = np.array(tf, np.float64)
    _c = float(np.hypot(tf[1], tf[2])); _h = math.degrees(math.atan2(tf[2], tf[1]))
    _h2 = min(66.0, max(35.0, _h)); _c2 = min(32.0, max(15.0, _c))
    if v5:
        # v5: a foto com luz fria ou verde (o b* da pele perto de 0) saía no matiz MÍNIMO da faixa (35°): a pele escura ficava
        # rosa-acinzentada (o Jhon Arias, b* −1 na foto: o rosto lilás no jogo). O matiz da pele de verdade fica em ~50–60° em
        # todas as etnias (Xiao et al. 2017: a* 10–12, b* 14–18 na testa e na bochecha); quanto mais longe da faixa (42–66°) a
        # foto está, mais o matiz vai para 55° (a 30° de distância, todo)
        _h2 = min(66.0, max(42.0, _h)); _h2 = _h2 + (55.0 - _h2) * min(1.0, abs(_h - _h2) / 30.0)
    _a, _b = _c2 * math.cos(math.radians(_h2)), _c2 * math.sin(math.radians(_h2))
    _a, _b = min(24.0, max(9.0, _a)), min(30.0, max(10.0, _b))
    if abs(_a - tf[1]) + abs(_b - tf[2]) > 0.5: return np.array([tf[0], _a, _b]), True
    return tf, False


def lab_hex(lab_):
    L, a, b = lab_
    px = np.array([[[L * 255 / 100, a + 128, b + 128]]], np.float32).astype(np.uint8)
    r, g, bb = cv2.cvtColor(px, cv2.COLOR_Lab2RGB)[0, 0]
    return '#%02x%02x%02x' % (int(r), int(g), int(bb))


# ---------------------------------------------------------------------------- a cor da pele do rosto = a do corpo (v5)
# A região da COR (a mesma de tools/lib/manchas-rosto.mjs corDaPele, o teste-corpo-tela C35): a pele de cima do rosto — o oval
# dos marcos encolhido 6% da distância entre os cantos de fora dos olhos, sem os olhos (até 9%), as sobrancelhas (até 6%) e o
# nariz (até 5%), acima da base do nariz (a reta pelo marco 2 paralela à dos olhos). A mediana dela vai ao tom da foto.
OVAL_M = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58,
          132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
OLHOS_M = [[33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]]
SOBR_M = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]]
NARIZ_M = [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 98, 327, 64, 294, 129, 358, 49, 279, 48, 278, 115, 344, 220, 440, 45, 275, 131, 360, 102, 331,
           240, 460, 75, 305, 193, 417, 122, 351, 245, 465, 188, 412, 174, 399, 217, 437, 198, 420]


def regiao_cor(uvr, S):
    """a máscara (S × S, a linha 0 em cima: v para cima) da pele de cima do rosto, pelos marcos do molde na UV."""
    P = np.stack([uvr[:, 0] * S, (1 - uvr[:, 1]) * S], 1)
    io = float(np.hypot(*(P[33] - P[263])))
    def poli(idx, conv=True):
        Q = P[idx].astype(np.float32)
        if conv: Q = cv2.convexHull(Q)[:, 0]
        m = np.zeros((S, S), np.uint8); cv2.fillPoly(m, [np.round(Q * 4).astype(np.int32)], 1, lineType=cv2.LINE_8, shift=2); return m
    def dt_fora(m): return cv2.distanceTransform((1 - m).astype(np.uint8), cv2.DIST_L2, 5)
    oval = cv2.distanceTransform(poli(OVAL_M, False), cv2.DIST_L2, 5) > 0.06 * io
    fora = (dt_fora(poli(OLHOS_M[0]) | poli(OLHOS_M[1])) <= 0.09 * io) | (dt_fora(poli(SOBR_M[0]) | poli(SOBR_M[1])) <= 0.06 * io) \
        | (dt_fora(poli(NARIZ_M)) <= 0.05 * io)
    d = P[263] - P[33]; n = np.array([-d[1], d[0]]) / (np.hypot(*d) + 1e-9)
    if n[1] < 0: n = -n
    yy, xx = np.mgrid[0:S, 0:S]
    cima = (xx - P[2, 0]) * n[0] + (yy - P[2, 1]) * n[1] < 0
    return oval & ~fora & cima


_lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
_srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 0), 1 / 2.4) - 0.055)


def lab_bgr(lab_):
    """um L*a*b* → BGR float 0–1 (sRGB)."""
    return np.clip(cv2.cvtColor(np.float32([[lab_]]), cv2.COLOR_Lab2BGR)[0, 0], 1e-4, 1)


def ganho_para_tom(img, de, para, peso, teto=(0.5, 2.0)):
    """a imagem (BGR 0–1) com um GANHO por canal no linear (von Kries: a exposição e o balanço de branco — o escuro fica escuro)
    que leva a cor `de` (L*a*b*) à `para`, vezes o peso (S × S)."""
    g = np.clip(_lin(lab_bgr(para)) / np.maximum(_lin(lab_bgr(de)), 1e-5), *teto).astype(np.float32)
    k = (1 + (g[None, None, :] - 1) * peso[..., None]).astype(np.float32)
    novo = np.clip(_srgb(_lin(np.clip(img, 0, 1)) * k), 0, 1).astype(np.float32)
    return np.where((peso > 1e-3)[..., None], novo, img)


def levar_ao_tom(img, uvr, tf, peso):
    """a pele de cima do rosto (regiao_cor) com a mediana no tom tf (L*a*b*), por ganho em cada canal no linear (ganho_para_tom),
    vezes o peso (S × S: 1 no rosto, 0 fora). Devolve (img, a mediana de antes)."""
    S = img.shape[0]
    lab = cv2.cvtColor(np.clip(img, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)
    md = np.median(lab[regiao_cor(uvr, S)], 0)
    return ganho_para_tom(img, md, tf, peso, (0.6, 1.7)), md
