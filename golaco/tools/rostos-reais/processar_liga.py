# Rostos REAIS de uma liga (a versão de teste do dono: edição pro do Total Match, trancada por chave) — processo v3 (28/11).
# A foto de cada jogador (fotos_html.py: a livre mais recente e neutra do Wikimedia Commons; ou, sem ela, a própria foto do
# TM quando é de frente e neutra — escolher_fotos.py) vira:
#   - a TEXTURA da cabeça (rosto_na_cabeca.py: os marcos do MediaPipe na foto e os do MOLDE — molde.py, a cabeça do jogo —,
#     a malha canônica, o lado escondido espelhado, a luz da foto tirada, o tom passado à cabeça, a íris no tom da foto);
#   - a FORMA da cabeça (forma.py: os marcos 3D alinhados aos do molde, o campo suave nos vértices do rosto, zero no
#     crânio-base).
# Saída, para o jogo (golaco/assets/rostos-reais/):
#   <liga>/<chave>.webp        a textura da cabeça (512²) com o rosto; <chave> = o nome da foto do TM sem a extensão
#   <liga>/<chave>.forma.bin   a forma (forma.py quantiza: 'FRM1', n0, n1, Δp e Δn em int8 por vértice que mexe)
#   <liga>.json                {chave: {nome, pele '#rrggbb' (o tom da foto, para o corpo), foto {titulo, data, autor,
#                               licenca, pagina, av, id, fonte}, forma {res, olhos}}}
#   CREDITOS-<liga>.md         autor, licença e página de cada foto (a textura é obra derivada da foto)
# Uso: python -I processar_liga.py <manifesto.json> <liga> <molde.npz> <golaco> <canonical_face_model.obj>
#        <face_landmarker.task> <selfie_multiclass.tflite> <rascunho_dir> <saida assets/rostos-reais> [max]
#   (ambiente: ROSTO_FOTOS_TM = a pasta das fotos do TM, legacy-total-match/assets/jogadores: o tom da pele pela média)
import sys, os, json, subprocess, numpy as np, cv2
(man_arq, liga, moldef, G, obj, modelo, seg, rasc, saida) = sys.argv[1:10]
MAX = int(sys.argv[10]) if len(sys.argv) > 10 else 10 ** 9
SO_FORMA = os.environ.get('ROSTO_SO_FORMA') == '1'
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from cabeca_jogo import ler_corpo
from forma import forma, quantiza
PY = sys.executable
man = json.load(open(man_arq))
os.makedirs(os.path.join(saida, liga), exist_ok=True); os.makedirs(rasc, exist_ok=True)
itens = [(k, v) for k, v in sorted(man.items()) if v.get('escolhida') and os.path.exists(v['escolhida']['arquivo'])][:MAX]
fotos = [v['escolhida']['arquivo'] for _, v in itens]
# a foto do TM de cada um (o tom da pele pela média das duas: rosto_na_cabeca.py)
TM_FOTOS = os.environ.get('ROSTO_FOTOS_TM')
tm_de = {k: os.path.join(TM_FOTOS, k) for k, _ in itens if TM_FOTOS and os.path.exists(os.path.join(TM_FOTOS, k))}
marcos = os.path.join(rasc, 'marcos.json')
subprocess.run([PY, '-I', os.path.join(AQUI, 'marcos_fotos.py'), modelo, marcos, *fotos, *[f for f in tm_de.values() if f not in fotos]], check=True,
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
MK = json.load(open(marcos))
MO = dict(np.load(moldef))
# o render de frente do molde mora ao lado dele (molde.py grava <molde>_frente.png): o tom da cabeça base sai dele
if not os.path.exists(os.path.splitext(moldef)[0] + '_frente.png'): sys.exit('falta ' + os.path.splitext(moldef)[0] + '_frente.png (molde.py)')
LODS = ler_corpo(G + '/assets/jogador')
tab = {}

def lab_hex(lab):
    L, a, b = lab
    px = np.array([[[L * 255 / 100, a + 128, b + 128]]], np.float32).astype(np.uint8)
    r, g, bb = cv2.cvtColor(px, cv2.COLOR_Lab2RGB)[0, 0]
    return '#%02x%02x%02x' % (int(r), int(g), int(bb))

# portão de qualidade: a foto torta (de lado, de cima, com a cabeça inclinada ou a expressão forte) deforma o rosto na
# textura. Os marcos estáveis da foto alinhados (Procrustes) aos do molde de frente: o erro médio ÷ a distância entre os
# olhos ≤ RESID e o giro |yaw| ≤ YAW
RESID, YAW = 0.165, 21
IDX = [33, 133, 362, 263, 1, 4, 61, 291, 152, 10, 234, 454, 168, 6, 13, 14, 70, 300, 105, 334, 127, 356, 172, 397]
def residuo(L):
    A = np.array(L)[:468, :2][IDX]; B = MO['Ls'][:468, :2][IDX]
    a = A - A.mean(0); b = B - B.mean(0)
    U, Sg, Vt = np.linalg.svd(a.T @ b); sc = Sg.sum() / (a ** 2).sum()
    return float(np.linalg.norm(a @ (U @ Vt) * sc - b, axis=1).mean() / np.linalg.norm(B[3] - B[0]))
feitos = 0
rejeitadas = {}
for n, (k, v) in enumerate(itens):
    chave = k.rsplit('.', 1)[0]
    foto = v['escolhida']['arquivo']
    if not MK.get(foto):
        print(f'{n + 1}/{len(itens)} {v["jogador"]}: sem marcos na foto', flush=True); continue
    res, yaw = residuo(MK[foto]['L']), MK[foto]['yaw']
    if res > RESID or abs(yaw) > YAW:
        rejeitadas[chave] = {'nome': v['jogador'], 'residuo': round(res, 3), 'yaw': round(yaw, 1)}
        print(f'{n + 1}/{len(itens)} {v["jogador"]}: foto torta (resíduo {res:.3f}, yaw {yaw:.0f}°) — fica sem rosto real', flush=True); continue
    pasta = os.path.join(rasc, chave)
    cab = os.path.join(pasta, 'cabeca_cor.png')
    if SO_FORMA and os.path.exists(cab) and os.path.exists(os.path.join(pasta, 'rosto.json')):
        r = None  # ROSTO_SO_FORMA=1: a textura da rodada anterior (no rascunho) fica; só a forma é refeita
    else:
        r = subprocess.run([PY, '-I', os.path.join(AQUI, 'rosto_na_cabeca.py'), marcos, foto, moldef, G, obj, pasta, seg, *([tm_de[k]] if k in tm_de else [])],
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    if r is not None and (r.returncode != 0 or not os.path.exists(cab)):
        print(f'{n + 1}/{len(itens)} {v["jogador"]}: FALHOU ({r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.returncode})', flush=True); continue
    img = cv2.resize(cv2.imread(cab), (512, 512), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(saida, liga, chave + '.webp'), img, [cv2.IMWRITE_WEBP_QUALITY, 86])
    out, info, olhos = forma(np.array(MK[foto]['L']), MO, LODS)
    open(os.path.join(saida, liga, chave + '.forma.bin'), 'wb').write(quantiza(out, MO))
    tom = json.load(open(os.path.join(pasta, 'rosto.json')))
    e = v['escolhida']
    tab[chave] = {'nome': v['jogador'], 'pele': lab_hex(tom['tom_lab_foto']),
                  'foto': {'titulo': e['titulo'], 'data': e['data'], 'autor': e.get('autor', ''), 'licenca': e.get('licenca', ''), 'pagina': e.get('pagina', ''),
                           # a pose e a expressão da foto (MediaPipe; o teste-rostos-reais confere)
                           'av': {x: e.get('av', {}).get(x) for x in ('yaw', 'pitch', 'roll', 'sorriso', 'boca', 'bico', 'piscada', 'io')},
                           'id': e.get('id'), 'fonte': e.get('fonte', 'commons')},
                  # a forma: o erro do Procrustes (÷ a escala do molde, em m) e a escala de cada olho
                  'forma': {'res': round(info['res'], 4), 'olhos': [round(o[2], 3) for o in olhos]}}
    feitos += 1
    print(f'{n + 1}/{len(itens)} {v["jogador"]}: ok ({e["data"][0]}, {e.get("fonte", "commons")}) pele {tab[chave]["pele"]}', flush=True)
# créditos
linhas = [f'# Rostos reais — {liga} (versão de teste: edição pro do Total Match)', '',
          'Cada textura em `' + liga + '/` (e a forma da cabeça, `.forma.bin`) é obra DERIVADA da foto abaixo (o rosto levado à',
          'pele e à forma da cabeça 3D por `golaco/tools/rostos-reais/`, processo v3); vale a licença da foto (CC BY-SA: a',
          'derivada sai na mesma licença). "Foto do TM" = a mesma foto que o Total Match mostra (legacy-total-match/assets/',
          'CREDITOS-imagens.md).', '']
for chave, t in sorted(tab.items()):
    f = t['foto']
    linhas.append(f"- `{chave}` ({t['nome']}) — {f['autor'] or 'autor na página'} — {f['licenca']} — {f['pagina']} — {f['data'][0] or 'sem data'}"
                  + (' — foto do TM' if f.get('fonte') == 'tm' else ''))
open(os.path.join(saida, f'CREDITOS-{liga}.md'), 'w').write('\n'.join(linhas) + '\n')
json.dump(rejeitadas, open(os.path.join(rasc, 'rejeitadas.json'), 'w'), ensure_ascii=False, indent=0)
json.dump(tab, open(os.path.join(saida, liga + '.json'), 'w'), ensure_ascii=False, indent=0)
print(f'fim: {feitos} rostos, {len(rejeitadas)} fotos tortas', flush=True)
