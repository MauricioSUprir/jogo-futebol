"""A nitidez do ROSTO de cada foto de jogador (assets/jogadores/*.jpg), não a da foto inteira: a pele borrada, de longe ou de costas
não diz quem é. O rosto (YuNet) vai a 96 × 96 px com o mesmo contraste e a nota junta dois sinais: quanto detalhe some com um borrão
de 1 px (em oitavas) e a norma do vetor do SFace, que cai no rosto de costas, coberto ou desfigurado. Só ordena: quem decide é o
olho, com a foto a 64 px (dá para reconhecer a pessoa?). Olhos fechados, de lado ou comemorando podem ficar.

Grava ferramentas/dados/nitidez-fotos.json, que o testar-creditos.mjs confere (K15): toda foto com a medida em dia e a nota no limite
ou acima, ou na lista das olhadas uma a uma. Foto nova: rodar este arquivo, olhar a folha do que ficou abaixo e, se ela servir,
repetir com --aceitar.

Uso (o venv com opencv-python-headless e numpy; sempre com -I):
  python -I nitidez.py <pasta dos modelos> [--folha <saída.jpg>] [--aceitar <nome> …]
  modelos: face_detection_yunet_2023mar.onnx e face_recognition_sface_2021dec.onnx (OpenCV Zoo)
"""
import glob
import hashlib
import json
import math
import os
import sys

import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
FOTOS = os.path.join(AQUI, "../../assets/jogadores")
DADOS = os.path.join(AQUI, "../dados/nitidez-fotos.json")
LIMITE = 2.8


def rosto(det, im):
    """o rosto da foto (o maior e mais no meio), em 440 px; None = nenhum"""
    det.setInputSize((440, 440))
    fs = det.detect(im)[1]
    nota = lambda f: f[2] * f[3] * f[-1] * math.exp(-(((f[0] + f[2] / 2) / 440 - 0.5) ** 2 + ((f[1] + f[3] / 2) / 440 - 0.45) ** 2) / 0.16)
    return None if fs is None or not len(fs) else max(fs, key=nota)


def medir(det, sface, arq):
    """a nota da nitidez do rosto; −9 sem rosto nenhum"""
    im = cv2.resize(cv2.imread(arq), (440, 440), interpolation=cv2.INTER_CUBIC)
    f = rosto(det, im)
    if f is None:
        return -9.0
    x, y, w, h = [float(v) for v in f[:4]]
    q, cx, cy = max(w, h * 0.8) * 1.15, x + w / 2 + 200, y + h / 2 + 200
    b = cv2.copyMakeBorder(im, 200, 200, 200, 200, cv2.BORDER_REPLICATE)
    c = b[max(0, int(round(cy - q / 2))):int(round(cy + q / 2)), max(0, int(round(cx - q / 2))):int(round(cx + q / 2))]
    g = cv2.resize(c, (96, 96), interpolation=cv2.INTER_AREA if c.shape[0] > 96 else cv2.INTER_CUBIC)
    g = cv2.cvtColor(g, cv2.COLOR_BGR2GRAY).astype(np.float32)
    g = (g - g.mean()) / (float(g.std()) + 1e-6) * 50
    fino = float((g - cv2.GaussianBlur(g, (0, 0), 1.0)).std())
    norma = float(np.linalg.norm(sface.feature(sface.alignCrop(im, f))))
    return round(math.log2(max(fino, 0.3)) + 0.35 * (norma - 9), 2)


def folha(nomes, notas, saida, n=12, lado=132):
    im = np.full((((len(nomes) + n - 1) // n) * (lado + 84), n * lado, 3), 17, np.uint8)
    for i, k in enumerate(nomes):
        a, x, y = cv2.imread(os.path.join(FOTOS, k + ".jpg")), (i % n) * lado, (i // n) * (lado + 84)
        im[y:y + lado - 2, x:x + lado - 2] = cv2.resize(a, (lado - 2, lado - 2), interpolation=cv2.INTER_AREA)
        im[y + lado:y + lado + 64, x:x + 64] = cv2.resize(a, (64, 64), interpolation=cv2.INTER_AREA)
        cv2.putText(im, "%.2f" % notas[k], (x + 68, y + lado + 14), 0, 0.38, (120, 200, 255), 1)
        cv2.putText(im, k.split("__")[1][:19], (x + 1, y + lado + 78), 0, 0.36, (255, 255, 255), 1)
    cv2.imwrite(saida, im, [cv2.IMWRITE_JPEG_QUALITY, 88])


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1].startswith("-"):
        sys.exit(__doc__)
    op = lambda n: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else None
    aceitar = sys.argv[sys.argv.index("--aceitar") + 1:] if "--aceitar" in sys.argv else []
    M = lambda t: glob.glob(os.path.join(sys.argv[1], t))[0]
    cv2.setNumThreads(1)
    det = cv2.FaceDetectorYN.create(M("*yunet*.onnx"), "", (440, 440), 0.2, 0.3, 200)
    sface = cv2.FaceRecognizerSF.create(M("*sface*.onnx"), "")
    velho = json.load(open(DADOS, encoding="utf8")) if os.path.exists(DADOS) else {"medidas": {}, "olhadas": [], "antigas": []}
    med = {}
    for c, s in velho["medidas"].items():                      # "nome sha8 nota nome sha8 nota …" por clube
        p = s.split(" ")
        for i in range(0, len(p), 3):
            med[c + "__" + p[i]] = (p[i + 1], float(p[i + 2]))
    novo, refeitas = {}, 0
    for arq in sorted(glob.glob(os.path.join(FOTOS, "*.jpg"))):
        k = os.path.basename(arq)[:-4]
        sha = hashlib.sha1(open(arq, "rb").read()).hexdigest()[:8]
        if k in med and med[k][0] == sha:
            novo[k] = med[k]
        else:
            novo[k] = (sha, medir(det, sface, arq))
            refeitas += 1
            for l in (velho["olhadas"], velho["antigas"]):     # a foto mudou: olhar de novo
                if k in l:
                    l.remove(k)
    notas = {k: v[1] for k, v in novo.items()}
    falta = [k for k in aceitar if k not in novo]
    if falta:
        sys.exit("não há essas fotos: " + " ".join(falta))
    baixas = {k for k, v in notas.items() if v < LIMITE}
    antigas = sorted(k for k in velho["antigas"] if k in baixas and k not in aceitar)
    olhadas = sorted(baixas & (set(velho["olhadas"]) | set(aceitar)))
    ver = sorted(baixas - set(antigas) - set(olhadas), key=lambda k: notas[k])
    clubes = {}
    for k, (sha, nota) in sorted(novo.items()):
        c, n = k.split("__", 1)
        clubes.setdefault(c, []).append("%s %s %s" % (n, sha, ("%.2f" % nota).rstrip("0").rstrip(".")))
    d = {"_leia": "a nitidez do rosto de cada foto de jogador (ferramentas/fotos/nitidez.py; testar-creditos.mjs K15). medidas: por clube, nome, sha1 "
                  "(8 letras) e nota; olhadas: abaixo do limite, mas dá para reconhecer a pessoa a 64 px; antigas: as de antes de 23/12, ainda por olhar",
         "limite": LIMITE, "olhadas": olhadas, "antigas": antigas, "medidas": {c: " ".join(v) for c, v in clubes.items()}}
    with open(DADOS, "w", encoding="utf8") as f:
        f.write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
    print("%d fotos (%d medidas agora); abaixo de %.1f: %d olhadas, %d antigas, %d POR OLHAR" % (len(novo), refeitas, LIMITE, len(olhadas), len(antigas), len(ver)))
    if ver:
        print("  " + " ".join(ver[:60]))
    if op("--folha") and ver:
        folha(ver, notas, op("--folha"))
