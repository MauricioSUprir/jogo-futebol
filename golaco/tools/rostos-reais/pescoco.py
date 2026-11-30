# O PESCOÇO da cabeça no tom do corpo (v5, 30/11: "as cores e rostos tem que ser iguais"). A pele da cabeça fora do rosto é a
# textura do Rocketbox deslocada para o tom da foto pela média das bochechas e da testa (rosto_na_cabeca.py, passo 5); o pescoço
# do Rocketbox é ~6 L* mais escuro que as bochechas dele (o sombreado do queixo pintado na textura) e o deslocamento guardava
# isso: na costura com o corpo (a borda de baixo da malha da cabeça, que encosta no pescoço do corpo, pintado no 'pele' do
# índice) havia um degrau de ΔE00 ~5 (a cabeça mais escura). Aqui o pescoço da cabeça vai ao tom: a diferença medida na
# costura (a mediana nos vértices a ≤ 2 cm da borda de baixo) é somada com um peso pela ALTURA do vértice (1 até 2 cm da borda,
# 0 a partir de 9 cm: o queixo e a nuca não mudam), levado à UV pelos triângulos (com a margem de fora da ilha: o mipmap), e só
# na pele (o mais escuro que a costura − 15 L*, o cabelo da nuca, fica).
# Uso (biblioteca): corrigir_pescoco(img BGR float 0–1 de lado S, G = a pasta golaco, tf = o tom L*a*b* da foto) → img
#   (python -I pescoco.py <golaco> <rascunho> [--de-novo] refaz os cabeca_cor.png de um rascunho pelo rosto.json de cada um)
import os, sys, json, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cabeca_jogo import ler_corpo

_CACHE = {}


def peso_uv(G, S):
    """o peso do pescoço na UV (S × S) e os pixels da costura (os vértices da borda de baixo)."""
    if S in _CACHE: return _CACHE[S]
    h = ler_corpo(G + '/assets/jogador')[0]['cabeca']
    P, UV, T = h['pos'], h['uv'], h['idx']
    y0 = P[:, 1].min()
    wv = np.clip(1 - (P[:, 1] - y0 - 0.02) / 0.07, 0, 1)
    # (a malha por triângulo, no peso médio dos 3 vértices; em 1/4 da resolução e suavizado: o campo é suave)
    q = S // 4
    W = np.zeros((q, q), np.float32); C = np.zeros((q, q), np.float32)
    for t in T:
        uv = UV[t]
        if not np.isfinite(uv).all(): continue
        pts = np.round(np.stack([uv[:, 0] * q, (1 - uv[:, 1]) * q], 1) * 4).astype(np.int32)
        m = np.zeros((q, q), np.uint8); cv2.fillConvexPoly(m, pts, 1, lineType=cv2.LINE_8, shift=2)
        W[m > 0] += float(wv[t].mean()); C[m > 0] += 1
    W = np.where(C > 0, W / np.maximum(C, 1), 0).astype(np.float32)
    # a margem de fora da ilha (24 px em 2048: rosto_na_cabeca.py) com o valor de dentro, e suave
    dil = cv2.dilate(W, np.ones((5, 5), np.uint8)); W = np.where(C > 0, W, dil)
    W = cv2.resize(cv2.GaussianBlur(W, (0, 0), 1.5), (S, S), interpolation=cv2.INTER_LINEAR)
    sel = P[:, 1] < y0 + 0.02
    px = np.stack([np.clip((UV[sel, 0] * S).astype(int), 0, S - 1), np.clip(((1 - UV[sel, 1]) * S).astype(int), 0, S - 1)], 1)
    _CACHE[S] = (W, px)
    return W, px


def corrigir_pescoco(img, G, tf):
    S = img.shape[0]
    W, px = peso_uv(G, S)
    lab = cv2.cvtColor(np.clip(img, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)
    med = np.median(lab[px[:, 1], px[:, 0]], 0)
    d = np.array(tf, np.float32) - med
    pele = np.clip(1 - (float(med[0]) - lab[..., 0] - 15) / 10, 0, 1)   # (o cabelo da nuca: bem mais escuro que a costura)
    w = W * pele
    lab = lab + d[None, None, :] * w[..., None]
    print('pescoço: a costura %s → o tom %s' % (med.round(1), np.round(tf, 1)))
    novo = np.clip(cv2.cvtColor(lab.astype(np.float32), cv2.COLOR_Lab2BGR), 0, 1)
    return np.where((w > 1e-3)[..., None], novo, img)   # (fora do pescoço, os pixels de antes: sem a volta pelo L*a*b*)


if __name__ == '__main__':
    G, rasc = sys.argv[1:3]
    for k in sorted(os.listdir(rasc)):
        f = os.path.join(rasc, k, 'cabeca_cor.png'); j = os.path.join(rasc, k, 'rosto.json')
        if not (os.path.exists(f) and os.path.exists(j)): continue
        r = json.load(open(j))
        if r.get('pescoco') and '--de-novo' not in sys.argv: continue
        img = cv2.imread(f).astype(np.float32) / 255
        cv2.imwrite(f, np.uint8(np.clip(corrigir_pescoco(img, G, r.get('tom_lab_pele', r['tom_lab_foto'])), 0, 1) * 255))
        r['pescoco'] = True; json.dump(r, open(j, 'w'))
