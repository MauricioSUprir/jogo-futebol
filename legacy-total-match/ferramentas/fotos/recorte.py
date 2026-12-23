"""O recorte das fotos dos jogadores (assets/jogadores/*.jpg): acha o rosto com o YuNet do OpenCV Zoo (offline, MIT) e corta um
quadrado de 220 px no enquadramento das fotos do TM — o rosto a 0,30 da largura e o queixo a 0,655 da altura, as medianas das
5.017 de 12/2026. Em foto do time inteiro, --ver grava a imagem com os rostos numerados e --rosto escolhe um deles (a legenda da
página do arquivo diz quem é quem). Recusa o rosto menor que 24 px: ampliado, ele não é ninguém.

Uso (o venv com opencv-python-headless e numpy; sempre com -I):
  python -I recorte.py <imagem> <saída.jpg> --modelo <face_detection_yunet_2023mar.onnx> [--rosto n] [--ver <numerada.jpg>]
"""
import math
import sys

import cv2
import numpy as np

LARGURA, QUEIXO, LADO, MINIMO = 0.30, 0.655, 220, 24


def ler(arq):
    b = np.fromfile(arq, np.uint8)
    im = cv2.imdecode(b, cv2.IMREAD_UNCHANGED)
    if im is None:
        return None
    if im.ndim == 3 and im.shape[2] == 4:                       # o fundo transparente vira cinza-claro
        a = im[:, :, 3:4].astype(np.float32) / 255
        return (im[:, :, :3] * a + 235 * (1 - a)).astype(np.uint8)
    return cv2.imdecode(b, cv2.IMREAD_COLOR)                    # com a orientação do EXIF


def rostos(det, img, conf=0.6):
    """as caixas (x, y, w, h, 5 pontos, confiança), do maior para o menor; em 640 e 1280 px, para o rosto pequeno da foto do time"""
    H, W = img.shape[:2]
    out = []
    for lado in (640, 1280):
        k = min(1.0, lado / max(H, W))
        im = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else img
        det.setInputSize((im.shape[1], im.shape[0]))
        _, fs = det.detect(im)
        for f in (fs if fs is not None else []):
            if f[-1] < conf:
                continue
            f = f.copy()
            f[:14] /= k
            if not any(abs(f[0] + f[2] / 2 - g[0] - g[2] / 2) < 0.5 * max(f[2], g[2]) and abs(f[1] + f[3] / 2 - g[1] - g[3] / 2) < 0.5 * max(f[3], g[3]) for g in out):
                out.append(f)
        if k == 1.0:
            break
    return sorted(out, key=lambda f: -f[2] * f[3])


def principal(img, fs):
    """o maior, pesado pelo centro"""
    H, W = img.shape[:2]
    nota = lambda f: f[2] * f[3] * math.exp(-(((f[0] + f[2] / 2) / W - 0.5) ** 2 + ((f[1] + f[3] / 2) / H - 0.4) ** 2) / (2 * 0.35 ** 2))
    return max(fs, key=nota)


def recortar(img, f):
    H, W = img.shape[:2]
    x, y, w, h = [float(v) for v in f[:4]]
    larg = max(w, h / 1.38)                                     # de perfil a caixa estreita: vale a altura
    lado = min(larg / LARGURA, H, W)
    x0 = min(max(0, x + w / 2 - lado / 2), W - lado)
    y0 = y + h - QUEIXO * lado
    if lado < larg / LARGURA - 1:                               # foto apertada: o alto da cabeça tem de caber
        y0 = min(y0, y - 0.32 * h)
    y0 = min(max(0, y0), H - lado)
    c = img[int(round(y0)):int(round(y0 + lado)), int(round(x0)):int(round(x0 + lado))]
    return cv2.resize(c, (LADO, LADO), interpolation=cv2.INTER_AREA if c.shape[0] >= LADO else cv2.INTER_CUBIC)


if __name__ == "__main__":
    if len(sys.argv) < 3 or "--modelo" not in sys.argv:
        sys.exit(__doc__)
    op = lambda n: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else None
    det = cv2.FaceDetectorYN.create(op("--modelo"), "", (320, 320), 0.6, 0.3, 200)
    img = ler(sys.argv[1])
    if img is None:
        sys.exit("imagem ilegível")
    fs = rostos(det, img)
    if op("--ver"):
        im = img.copy()
        for i, f in enumerate(fs):
            x, y, w, h = [int(v) for v in f[:4]]
            e = max(2, im.shape[0] // 250)
            cv2.rectangle(im, (x, y), (x + w, y + h), (0, 255, 0), e)
            cv2.putText(im, str(i), (x, max(20, y - 5)), 0, im.shape[0] / 500, (0, 0, 255), e)
        cv2.imwrite(op("--ver"), im)
    if not fs:
        sys.exit("sem rosto")
    f = fs[int(op("--rosto"))] if op("--rosto") else principal(img, fs)
    if f[2] < MINIMO:
        sys.exit("rosto de %.0f px: pequeno demais" % f[2])
    cv2.imwrite(sys.argv[2], recortar(img, f), [cv2.IMWRITE_JPEG_QUALITY, 88, cv2.IMWRITE_JPEG_OPTIMIZE, 1])
    print("%d rosto(s); recortado o de %.0f px" % (len(fs), f[2]))
