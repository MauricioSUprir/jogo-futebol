#!/usr/bin/env python3
"""A marca do Total Match em WebP (item 136): assets/tm/logo.png e simbolo.png -> logo.webp e simbolo.webp.

Os PNGs vieram de uma fonte com perda (o logo do dono): o branco e o verde têm um ruído de ±1–2 em cada canal (6.025 cores no
logo, quase todas o mesmo branco e o mesmo verde), e é ele que pesa (114 KB). Aqui:
  1. as duas cores da marca (a moda dos claros e a dos verdes opacos) e todo pixel OPACO a até TOL (2/255 em cada canal) de uma delas
     vira ela — o alfa NUNCA muda e as bordas suavizadas (0 < alfa < 255) ficam bit a bit como estão: desenhada pré-multiplicada e
     lida de volta (o atlas do Estádio TM, o mipmap da GPU), uma diferença de ±2 num pixel de alfa baixo viraria ±255/alfa;
  2. o RGB dos pixels de alfa 0 vai a 0 (não aparecem: o navegador desenha em pré-multiplicado);
  3. WebP SEM PERDA (o decodificador devolve estes bits exatos), método 6.
O mesmo tamanho (480 × 341 e 200 × 109): a nitidez é a mesma em toda densidade de tela. Diferença na tela, por construção: ≤ 2/255
em cada canal (sobre qualquer fundo) e o alfa igual; o tools/teste-marca-tm.mjs confere no navegador.
Os PNGs ficam como a reserva (o css/tm.css por image-set(); o render/identidade-pagina.js se o WebP não carregar).

  python3.13 -I tools/marca-tm-webp.py        (precisa do Pillow com WebP e do numpy)
"""
import io
import os
import sys

import numpy as np
from PIL import Image, features

AQUI = os.path.dirname(os.path.abspath(__file__))
TM = os.path.join(AQUI, '..', 'assets', 'tm')
TOL = 2


def cores_da_marca(a):
    """A moda dos claros (o branco do "T") e a dos verdes (o "M") entre os pixels opacos."""
    op = a[a[..., 3] == 255][:, :3]
    u, n = np.unique(op, axis=0, return_counts=True)
    claros = u.min(1) > 200
    verdes = (u[:, 1] > 150) & (u[:, 0] < 60)
    return u[claros][np.argmax(n[claros])], u[verdes][np.argmax(n[verdes])]


def limpar(a):
    r = a.copy()
    rgb = r[..., :3]
    opaco = r[..., 3] == 255
    for c in cores_da_marca(a):
        rgb[opaco & (np.abs(rgb - c).max(-1) <= TOL)] = c
    r[r[..., 3] == 0, :3] = 0
    return r


def composto(a, fundo):
    al = a[..., 3:4] / 255.0
    return a[..., :3] * al + np.array(fundo, float) * (1 - al)


def main():
    if not features.check('webp'):
        sys.exit('o Pillow daqui não tem WebP')
    for nome in ('logo', 'simbolo'):
        png = os.path.join(TM, nome + '.png')
        a = np.array(Image.open(png).convert('RGBA')).astype(int)
        r = limpar(a)
        b = io.BytesIO()
        Image.fromarray(r.astype(np.uint8), 'RGBA').save(b, 'WEBP', lossless=True, quality=100, method=6, exact=True)
        dados = b.getvalue()
        # confere o que o decodificador devolve: o alfa igual e ≤ TOL sobre o preto do TM e sobre o branco
        d = np.array(Image.open(io.BytesIO(dados)).convert('RGBA')).astype(int)
        assert d.shape == a.shape and (d[..., 3] == a[..., 3]).all(), nome + ': o alfa mudou'
        erro = max(np.abs(composto(a, f) - composto(d, f)).max() for f in ((5, 8, 7), (255, 255, 255)))
        assert erro <= TOL + 1e-9, f'{nome}: erro {erro}'
        with open(os.path.join(TM, nome + '.webp'), 'wb') as f:
            f.write(dados)
        print(f'{nome}: {os.path.getsize(png)} B (PNG) -> {len(dados)} B (WebP), {a.shape[1]} x {a.shape[0]}, '
              f'erro máximo {erro:.1f}/255, alfa igual')


if __name__ == '__main__':
    main()
