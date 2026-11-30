# As CORES REAIS de cada jogador com foto no Total Match (dono, 30/11: "as cores e rostos tem que ser iguais"): a pele e o
# cabelo tirados da própria foto (legacy-total-match/assets/jogadores/*.jpg, as fotos de licença livre que o TM mostra) para
# os jogadores SEM rosto real — antes o tom do corpo e da cabeça deles era sorteado (tm3d.js aparencia: PELES pelo id).
#  - a PELE: a MESMA conta do tom dos rostos reais (tom_pele.py: o balanço de branco e a exposição pela esclera e pela pele,
#    a mediana das bochechas e da testa, a faixa das peles de verdade) — o jogador com rosto real e o sem ficam na mesma régua;
#    só com o rosto de frente o bastante (|yaw| ≤ 35°), os olhos a ≥ 18 px e ≥ 55% das regiões vistas como pele do rosto
#    pelo segmentador (a mão, o óculos escuro, a sombra do boné ficam de fora: sem cor, o sorteio de antes);
#  - o CABELO: a de tools/humano/cabelos_fotos.py (a mediana da classe "cabelo" do segmentador com confiança ≥ 0,7, sem os
#    15% mais claros), levada ao matiz dos cabelos de verdade (a* 0–18, b* 0–32; o escuro com pouco croma: a mesma faixa do
#    rosto_na_cabeca.py); sem ≥ 30 pixels de cabelo, sem cor (o careca e o raspado: o sorteio).
# Tudo aqui, offline (o MediaPipe e o OpenCV no próprio computador: nenhum rosto vai para serviço nenhum).
# Saída: legacy-total-match/assets/cores-jogadores.json = {"v": 1, "n": N, "clubes": {"<liga>-<clube>": {"<jogador>": "rrggbb"
#   (a pele) ou "rrggbbRRGGBB" (a pele e o cabelo) ou "-RRGGBB" (só o cabelo)}}} — a foto "<liga>-<clube>__<jogador>.jpg"; o TM
#   lê no tm3d.js (aparencia), sob demanda.
# Uso: python -I cores_fotos.py <pasta das fotos do TM> <modelos: face_landmarker.task e selfie_multiclass_256x256.tflite>
#        <saída .json> [--par 4] [--so <prefixo>]
import sys, os, json, glob, math, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tom_pele import normalizar, tom_da_foto, faixa_pele, lab_hex, regiao, BOCH, TESTA

pasta, modelos, saida = sys.argv[1:4]
PAR = int(sys.argv[sys.argv.index('--par') + 1]) if '--par' in sys.argv else 1
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
YAW, IO_MIN, PELE_MIN = 35.0, 18.0, 0.55


def iniciar():
    global det, seg, mp
    import mediapipe as mp_
    from mediapipe.tasks.python import vision, BaseOptions
    mp = mp_
    det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=os.path.join(modelos, 'face_landmarker.task')), num_faces=1,
        output_facial_transformation_matrixes=True))
    seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
        base_options=BaseOptions(model_asset_path=os.path.join(modelos, 'selfie_multiclass_256x256.tflite')),
        output_category_mask=True, output_confidence_masks=True))


def cor_cabelo(rgb, conf):
    mc = conf > 0.7
    if mc.sum() < 30: return None
    px = rgb[mc].astype(np.float32); lum = px @ [0.299, 0.587, 0.114]
    px = px[lum <= np.percentile(lum, 85)]
    c = np.median(px, 0)
    L, a, b = cv2.cvtColor(np.float32([[c[::-1] / 255]]), cv2.COLOR_BGR2Lab)[0, 0]
    a = float(np.clip(a, 0, 18)); b = float(np.clip(b, 0, 32))
    if L < 30:
        cr = math.hypot(a, b)
        if cr > 10: a, b = a * 10 / cr, b * 10 / cr
    return lab_hex((L, a, b))


def medir(arq):
    bgr = cv2.imread(arq)
    if bgr is None: return None, 'ilegível'
    H, W = bgr.shape[:2]
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    im = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
    s = seg.segment(im)
    cat = cv2.resize(s.category_mask.numpy_view().astype(np.uint8), (W, H), interpolation=cv2.INTER_NEAREST)
    cab = cv2.resize(s.confidence_masks[1].numpy_view(), (W, H), interpolation=cv2.INTER_LINEAR)
    cabelo = cor_cabelo(rgb, cab)
    r = det.detect(im)
    if not r.face_landmarks: return ('-' + cabelo[1:]) if cabelo else None, 'sem rosto'
    Lf = np.array([[p.x * W, p.y * H, p.z * W] for p in r.face_landmarks[0]])
    M = np.array(r.facial_transformation_matrixes[0]); R = M[:3, :3] / np.linalg.norm(M[:3, 0])
    yaw = math.degrees(math.atan2(-R[2, 0], math.hypot(R[0, 0], R[1, 0])))
    io = float(np.hypot(*(Lf[33, :2] - Lf[263, :2])))
    F = bgr.astype(np.float32) / 255
    reg = regiao(F, Lf, BOCH) | regiao(F, Lf, TESTA)
    frac_pele = float((cat[reg] == 3).mean()) if reg.any() else 0.0
    if abs(yaw) > YAW or io < IO_MIN or frac_pele < PELE_MIN:
        motivo = 'yaw %.0f' % yaw if abs(yaw) > YAW else ('olhos %.0f px' % io if io < IO_MIN else 'pele %.0f%%' % (100 * frac_pele))
        return ('-' + cabelo[1:]) if cabelo else None, motivo
    import contextlib, io as _io
    with contextlib.redirect_stdout(_io.StringIO()): F = normalizar(F, Lf)
    tf, _ = faixa_pele(tom_da_foto(F, Lf), True)
    pele = lab_hex(tf)
    return pele[1:] + (cabelo[1:] if cabelo else ''), None


def lote(arqs):
    iniciar()
    out = {}
    for a in arqs:
        try: out[os.path.basename(a)[:-4]] = medir(a)
        except Exception as e: out[os.path.basename(a)[:-4]] = (None, 'erro: %s' % e)
    return out


if __name__ == '__main__':
    arqs = sorted(glob.glob(os.path.join(pasta, SO + '*.jpg')))
    if PAR > 1:
        from multiprocessing import Pool
        partes = [arqs[i::PAR] for i in range(PAR)]
        with Pool(PAR) as pool: res = {}; [res.update(x) for x in pool.map(lote, partes)]
    else:
        res = lote(arqs)
    cores = {k: v[0] for k, v in sorted(res.items()) if v[0]}
    fora = {}
    for k, v in res.items():
        if v[1]: fora[v[1].split(' ')[0]] = fora.get(v[1].split(' ')[0], 0) + 1
    com_pele = sum(1 for v in cores.values() if not v.startswith('-'))
    com_cab = sum(1 for v in cores.values() if len(v) == 12 or v.startswith('-'))
    clubes = {}
    for k, v in cores.items():
        c, j = k.split('__', 1); clubes.setdefault(c, {})[j] = v
    json.dump({'v': 1, 'n': len(arqs), 'clubes': clubes}, open(saida, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('fotos %d: com a pele %d (%.1f%%), com o cabelo %d (%.1f%%); sem a pele: %s; %d bytes' % (
        len(arqs), com_pele, 100 * com_pele / max(1, len(arqs)), com_cab, 100 * com_cab / max(1, len(arqs)), fora, os.path.getsize(saida)))
