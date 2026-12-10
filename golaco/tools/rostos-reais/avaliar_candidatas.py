# A ESCOLHA pela medida entre as candidatas do fotos_candidatas.py (01/12; dono: "o caminho é buscar fotos melhores desses
# jogadores"). Cada candidata passa pelo processo da árvore (processar_liga.py num manifesto de 1 jogador: o mesmo código dá os
# mesmos bytes que a rodada da liga inteira) e é medida como o jogo mede:
#   - as MANCHAS v2 no retângulo do rosto (tools/lib/manchas-rosto.mjs manchasRosto2: a conta do teste-corpo-tela C34, no Node;
#     a textura decodificada aqui) e a cor rosto × corpo (corDaPele × o pele do índice, o C35);
#   - o SFace do render de frente × a foto do TM e o lugar na galeria (avaliar_sface.py);
#   - a NITIDEZ da foto (processar_liga.py qualidade: a variância do Laplaciano com os olhos a 64 px);
#   - o C20 (manchasRosto: a mancha escura na testa e nas maçãs da textura da cabeça): a escolhida não pode ter (a barba alta do
#     Thomazella de 2019 contava na maçã: 2,9%).
# A regra:
#   - TROCA (o jogador já tem rosto): manchas v2 MENORES, SFace ≥ o de hoje − 0,005 (igual: a variação de uma textura para outra
#     da mesma foto) e nitidez ≥ 60 (a foto borrada "tira" as manchas da medida junto com o rosto: o Braithwaite de 2020,
#     nitidez 31, ia de 12,5% para 3,0% com o SFace igual e o rosto sem olhos). Entre as que passam, a de menos manchas.
#   - ROSTO NOVO: nitidez ≥ 60, manchas v2 ≤ 8% (o p90 da meta do C34), SFace ≥ 0,25 (o p10 dos 127 de 30/11: o rosto novo não
#     pode puxar a liga para baixo) e o 1º da galeria (o render mais parecido com a foto dele que com a de qualquer outro: a
#     nitidez do Laplaciano sobe com o GRÃO da foto pequena — o Luiz Gustavo de 2018, nitidez 306, saía o 9º); entre as que
#     passam, a de maior SFace. Depois, OLHAR a textura e o close (o Fagner de 2022, de cabeça baixa: as órbitas pretas).
# Uso: python -I avaliar_candidatas.py <golaco> <busca.json> <pasta do índice publicado (assets/rostos-reais)> <modelos> <trabalho>
#        <saida.json> [--par 3] [--liga br]   (item 54: a liga das candidatas; a do índice publicado e da galeria do SFace)
#   (o processo da textura precisa do molde: ROSTO_MOLDE=<molde.npz> — o mesmo do processar_liga.py; ROSTO_FOTOS_TM = a pasta
#   das fotos do TM; a saída lista cada candidata medida e a escolha de cada jogador, com o manifesto pronto para a liga)
import sys, os, json, subprocess, shutil, glob
from concurrent.futures import ThreadPoolExecutor
import numpy as np, cv2
G, busca, pub, modelos, trab, saida = [os.path.abspath(x) for x in sys.argv[1:7]]
PAR = int(sys.argv[sys.argv.index('--par') + 1]) if '--par' in sys.argv else 3
LIGA = sys.argv[sys.argv.index('--liga') + 1] if '--liga' in sys.argv else 'br'
AQUI = os.path.dirname(os.path.abspath(__file__)); PY = sys.executable
MOLDE = os.path.abspath(os.environ['ROSTO_MOLDE']); FOTOS_TM = os.path.abspath(os.environ['ROSTO_FOTOS_TM'])
TOL_SFACE, NITIDEZ, MANCHA_NOVO, SFACE_NOVO = 0.005, 60, 0.08, 0.25
B = json.load(open(busca)); idx = json.load(open(os.path.join(pub, LIGA + '.json'))) if os.path.exists(os.path.join(pub, LIGA + '.json')) else {}
os.makedirs(trab, exist_ok=True)
MEDE = r'''
import fs from 'node:fs'; import path from 'node:path';
const [G, raw, rawCab, pele] = process.argv.slice(1);
const L = await import(path.resolve(G, 'tools/lib/manchas-rosto.mjs'));
const molde = JSON.parse(fs.readFileSync(path.join(G, 'assets/rostos-reais/forma-molde.json')));
const mk = L.marcosNoRetangulo(molde.rosto.marcos, molde.rosto.ret, 512), px = new Uint8ClampedArray(fs.readFileSync(raw));
const m = L.manchasRosto2(px, 512, mk), cor = L.corDaPele(px, 512, mk);
// o C20 (as manchas escuras na testa e nas maçãs, na textura da cabeça): a troca não pode criar uma
const v1 = L.manchasRosto(new Uint8ClampedArray(fs.readFileSync(rawCab)), 512, molde.rosto);
console.log(JSON.stringify({ frac: m.frac, salp: m.salpicado, de: L.deltaE00(cor, L.hexLab(pele)), c20: v1.pior }));
'''


def manchas(webp, pele):
    """webp = o <chave>.rosto.webp; a textura da cabeça (<chave>.webp) ao lado dele dá o C20."""
    raws = []
    for f in (webp, webp.replace('.rosto.webp', '.webp')):
        im = cv2.resize(cv2.imread(f, cv2.IMREAD_COLOR), (512, 512)); raws.append(f + '.rgba')
        open(raws[-1], 'wb').write(cv2.cvtColor(im, cv2.COLOR_BGR2RGBA).tobytes())
    r = subprocess.run(['node', '--input-type=module', '-e', MEDE, G, *raws, pele], capture_output=True, text=True, check=True)
    for f in raws: os.remove(f)
    return json.loads(r.stdout)


def sface(pasta, out=None):
    out = out or os.path.join(pasta, 'sface.json')
    subprocess.run([PY, '-I', os.path.join(AQUI, 'avaliar_sface.py'), G, pasta, modelos, out, '--liga', LIGA], check=True, capture_output=True)
    return json.load(open(out))['jogadores']


def medir(arq, n, cand):
    chave = arq[:-4]; d = os.path.join(trab, '%s__%02d' % (chave, n)); m = os.path.join(d, 'medida.json')
    if os.path.exists(m): return json.load(open(m))
    out = os.path.join(d, 'out'); os.makedirs(out, exist_ok=True)
    shutil.copy(os.path.join(G, 'assets/rostos-reais/forma-molde.json'), out)
    man = os.path.join(d, 'manifesto.json'); json.dump({arq: {'jogador': B[arq]['jogador'], 'escolhida': cand}}, open(man, 'w'), ensure_ascii=False)
    subprocess.run([PY, '-I', os.path.join(AQUI, 'processar_liga.py'), man, LIGA, MOLDE, G, os.path.join(modelos, 'canonical_face_model.obj'),
                    os.path.join(modelos, 'face_landmarker.task'), os.path.join(modelos, 'selfie_multiclass_256x256.tflite'), os.path.join(d, 'rasc'), out],
                   env={**os.environ, 'ROSTO_FOTOS_TM': FOTOS_TM, 'ROSTO_PAR': '1'}, capture_output=True, check=True, cwd=os.path.dirname(G))
    ind = json.load(open(os.path.join(out, LIGA + '.json')))
    if chave not in ind: r = {'erro': 'a foto não passou no portão do processar_liga.py (torta ou sem marcos)'}
    else:
        # (o render sem rosto achado, ou a foto do TM que saiu: o avaliar_sface.py não tem a quem comparar — a candidata fica de fora)
        try: sf = sface(out)[chave]
        except (subprocess.CalledProcessError, KeyError): sf = {'s': None}
    if chave in ind and sf.get('s') is None: r = {'erro': 'o SFace não mediu (sem rosto no render ou sem a foto do TM)'}
    elif chave in ind:
        r = {**manchas(os.path.join(out, LIGA, chave + '.rosto.webp'), ind[chave]['pele']), 's': sf.get('s'), 'rank': sf.get('rank'),
             'qualidade': ind[chave]['foto']['qualidade']}
    r.update({'titulo': cand['titulo'], 'n': n}); json.dump(r, open(m, 'w'))
    return r


def base(chave):
    if chave not in idx: return None
    m = manchas(os.path.join(pub, LIGA, chave + '.rosto.webp'), idx[chave]['pele'])
    return {**m, 's': sface_pub.get(chave, {}).get('s'), 'qualidade': idx[chave]['foto']['qualidade']}


sface_pub = sface(pub, os.path.join(trab, 'sface-publicado.json')) if idx else {}  # (nunca dentro da pasta publicada; liga nova: nada publicado)
tarefas = [(arq, n, c) for arq, e in B.items() for n, c in enumerate(e.get('boas', []))]
with ThreadPoolExecutor(PAR) as ex: medidas = list(ex.map(lambda t: medir(*t), tarefas))
res = {}
for (arq, n, c), m in zip(tarefas, medidas):
    res.setdefault(arq, {'candidatas': []})['candidatas'].append(m)
for arq, e in res.items():
    b = base(arq[:-4]); e['base'] = b
    boas = [m for m in e['candidatas'] if 'erro' not in m and m['s'] is not None and m['qualidade']['nitidez'] >= NITIDEZ]
    boas = [m for m in boas if m['c20'] == 0]  # o C20 do teste-corpo-tela: nenhuma mancha escura na testa e nas maçãs (a barba alta na bochecha conta)
    if b: ok = sorted((m for m in boas if m['frac'] < b['frac'] and m['s'] >= b['s'] - TOL_SFACE), key=lambda m: m['frac'])
    else: ok = sorted((m for m in boas if m['frac'] <= MANCHA_NOVO and m['s'] >= SFACE_NOVO and m.get('rank') == 1), key=lambda m: -m['s'])
    e['escolha'] = ok[0]['n'] if ok else None
    if ok: e['manifesto'] = {arq: {'jogador': B[arq]['jogador'], 'escolhida': B[arq]['boas'][ok[0]['n']]}}
    print('%-45s %s %s' % (arq[3:-4], 'troca' if b else 'novo ', ('→ %02d (mancha %.2f%% SFace %.3f)' % (ok[0]['n'], 100 * ok[0]['frac'], ok[0]['s'])) if ok else 'fica'))
json.dump(res, open(saida, 'w'), ensure_ascii=False, indent=1)
