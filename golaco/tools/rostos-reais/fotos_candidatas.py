# TODAS as candidatas boas de uma lista de jogadores (não só a mais nova, como o fotos_html.py), para TROCAR a foto de um rosto
# pela medida ou dar rosto a quem não tem (01/12; dono: "o caminho é buscar fotos melhores desses jogadores"). O mesmo caminho e
# as mesmas regras do fotos_html.py: o Wikidata (pela página da entidade quando o Special:EntityData dá 429), a categoria do
# Commons e as subcategorias, a busca de imagens pela PÁGINA, as miniaturas de 1280 por thumb.wikimedia.org; de frente e
# neutra pelo MediaPipe; a identidade pelo SFace contra a foto do TM ≥ 0,40 (com outro rosto ou outro jogador citado, ≥ 0,6);
# a licença livre lida na página do arquivo; documento nunca. O que mudou na leitura da foto:
#   - o rosto PEQUENO da foto de jogo: o detector do Face Landmarker é o de perto e não acha o rosto de ~60 px numa foto de
#     1280; sem rosto, o YuNet acha os rostos, o que mais parece o jogador (SFace contra a foto do TM) é recortado (3,2× a
#     caixa) e o recorte vai ao MediaPipe;
#   - a IDENTIDADE sai do recorte em volta do rosto avaliado (antes, o maior rosto da foto inteira: na foto de jogo, outro);
#   - só a miniatura de 1280 (e as menores): a de 2560 que não está pronta dá 429 da geração de miniatura (BUSCA_GRANDE=1 liga);
#   - um cache em disco de cada pedido (<saida>/cache): rodar de novo não pede nada outra vez; 6 respostas 429 seguidas param.
# A saída (<saida>/busca.json) tem, por jogador, as 'boas' (no formato da 'escolhida' do manifesto do processar_liga.py, com o
# recorte em <saida>/<chave>/NN.jpg) e as 'vistos'. Quem escolhe entre elas é a medida (README, 4d).
# Uso: python -I fotos_candidatas.py <CREDITOS-imagens.md> <face_landmarker.task> <pasta das fotos do TM> <saida_dir> <arquivo_tm>...
#   ambiente: FOTO_SFACE, FOTO_YUNET (os .onnx do OpenCV Zoo); BUSCA_N (candidatas avaliadas por jogador, 40); BUSCA_OK (para
#   depois de N boas, 6); BUSCA_EXCLUI (títulos a pular, separados por |: as fotos já usadas; o original e os outros
#   recortes de um "(cropped)" também); FOTO_YAW/FOTO_SORRISO como no
#   fotos_html.py; BUSCA_TM=1 põe a FOTO DO TM (o arquivo do Commons do CREDITOS-imagens.md) em resolução maior na frente da fila
#   e, sem ela, a própria foto do TM (220²; README, 4d e 4e) — as duas pela régua da foto do TM (escolher_fotos.py neutra_tm);
#   BUSCA_SO_TM=1 = só ela (sem o Wikidata, a categoria nem a busca: a 1ª passada de uma liga nova, item 54)
# A liga sai do nome dos arquivos pedidos (br-…, en-…): os nomes da liga (cita_outro) são os dela.
import sys, os, re, json, time, math, html, hashlib, urllib.parse, urllib.request, unicodedata
import numpy as np, cv2, mediapipe as mp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commons_paginas import autor_da_celula, entidade_html
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
cred, modelo, REF, saida = sys.argv[1:5]
ALVOS = sys.argv[5:]
os.makedirs(os.path.join(saida, 'cache'), exist_ok=True)
UA = 'GolacoRostos/1.0 (busca de fotos livres; python-urllib)'
CW = 'https://commons.wikimedia.org/wiki/'
LIVRES = re.compile(r'^(cc0|cc[ -]by(-sa)?( \d\.\d)?( [a-z]{2,3})?|public domain|pd.*|attribution.*|gfdl.*|fal)$', re.I)
DOC = re.compile(r'passaporte|passport|visa\b|application|documento|carteira|identidade', re.I)
det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=mpt.BaseOptions(model_asset_path=modelo), num_faces=3, output_face_blendshapes=True,
    output_facial_transformation_matrixes=True))
yunet = cv2.FaceDetectorYN.create(os.environ['FOTO_YUNET'], '', (320, 320), 0.6)
sface = cv2.FaceRecognizerSF.create(os.environ['FOTO_SFACE'], '')
def identidade(img):
    if img is None: return None
    h, w = img.shape[:2]; s = min(1.0, 1024 / max(h, w))
    im = cv2.resize(img, None, fx=s, fy=s) if s < 1 else img
    yunet.setInputSize((im.shape[1], im.shape[0])); _, f = yunet.detect(im)
    if f is None: return None
    f = max(f, key=lambda r: r[2] * r[3])
    return sface.feature(sface.alignCrop(im, f))
_ult = {}; N429 = [0]; NPED = [0]; SEG429 = [0]
def pegar(url, binario=True, tent=3):
    ch = os.path.join(saida, 'cache', hashlib.sha1(url.encode()).hexdigest())
    if os.path.exists(ch):
        d = open(ch, 'rb').read()
        if d == b'__404__': return None
        return d if binario else json.loads(d)
    host = urllib.parse.urlparse(url).netloc
    passo = 0.5 if 'thumb' in host else 1.2
    for k in range(tent):
        espera = passo - (time.time() - _ult.get(host, 0.0))
        if espera > 0: time.sleep(espera)
        _ult[host] = time.time(); NPED[0] += 1
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r: dado = r.read()
            open(ch, 'wb').write(dado); SEG429[0] = 0
            return dado if binario else json.loads(dado)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                N429[0] += 1; SEG429[0] += 1
                print('429', host, SEG429[0], url[:110], flush=True)
                # 429 seguidos: espera mais (30, 60, 90 s); 6 seguidos = para (o cache guarda o que veio: rodar de novo retoma)
                if SEG429[0] >= 6: print('429 demais: parando', flush=True); json.dump(RES, open(os.path.join(saida, 'busca.json'), 'w'), ensure_ascii=False, indent=1); os._exit(3)
                # (a miniatura: o 1º pedido dispara a geração e o 429 é do limite dela — alguns segundos depois ela já está pronta)
                time.sleep((8 if 'thumb' in host else 30) * min(3, SEG429[0])); continue
            if e.code in (404, 400): open(ch, 'wb').write(b'__404__'); return None
            time.sleep(2)
        except Exception:
            time.sleep(2)
    return None
def pagina(titulo):
    b = pegar(CW + urllib.parse.quote(titulo.replace(' ', '_'), safe='/:(),\'!'))
    return b.decode('utf-8', 'replace') if b else ''
nome_arq = lambda href: urllib.parse.unquote(href).replace('_', ' ')
IMG = re.compile(r'\.(jpe?g|png)$', re.I)
def arquivos_de(s, ano, arquivos):
    i1 = s.find('id="mw-category-media"')
    for href in re.findall(r'href="/wiki/(File:[^"#?]+)"', s[i1:] if i1 >= 0 else ''):
        t = nome_arq(href)
        if IMG.search(t) and t not in arquivos: arquivos[t] = ano
def categoria(cat, prof, base, vistos, arquivos):
    if cat in vistos or len(vistos) >= 20: return
    vistos.add(cat)
    m = re.search(r'\bin (\d{4})\b', cat); ano = int(m.group(1)) if m else 0
    s1 = s = pagina('Category:' + cat)
    if not s: return
    arquivos_de(s, ano, arquivos)
    for _ in range(4):
        prox = re.search(r'href="(/w/index\.php\?title=Category:[^"]*filefrom=[^"]*)"[^>]*>next page', s)
        if not prox: break
        b = pegar('https://commons.wikimedia.org' + html.unescape(prox.group(1)))
        if not b: break
        s = b.decode('utf-8', 'replace'); arquivos_de(s, ano, arquivos)
    if prof >= 3: return
    i0 = s1.find('id="mw-subcategories"'); i1 = s1.find('id="mw-category-media"')
    sub = s1[i0:i1 if i1 > i0 else len(s1)] if i0 >= 0 else ''
    for href in re.findall(r'href="/wiki/Category:([^"#?]+)"', sub):
        c = nome_arq(href)
        if c.lower().startswith(base.lower()): categoria(c, prof + 1, base, vistos, arquivos)
def data_do_nome(t):
    m = re.search(r'(20[012]\d)[-_ .]?([01]\d)[-_ .]?([0-3]\d)', t)
    if m and 1 <= int(m.group(2)) <= 12 and 1 <= int(m.group(3)) <= 31: return (int(m.group(1)), int(m.group(2)), int(m.group(3)))
    # (11/12) o dia, o mês e o ano ("Sander Berge 09052026", "13.11.2025"): sem isto a foto ia para o fim da fila, sem data
    m = re.search(r'(?<!\d)([0-3]\d)[-_ .]?([01]\d)[-_ .]?(20[012]\d)(?!\d)', t)
    if m and 1 <= int(m.group(2)) <= 12 and 1 <= int(m.group(1)) <= 31: return (int(m.group(3)), int(m.group(2)), int(m.group(1)))
    m = re.search(r'\b(20[012]\d)\b', t)
    return (int(m.group(1)), 0, 0) if m else None
MESES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
def info_arquivo(titulo):
    s = pagina(titulo)
    if not s or 'mw-imagepage-nofile' in s: return None
    r = {'pagina': CW + urllib.parse.quote(titulo.replace(' ', '_'))}
    m = re.search(r'fileinfotpl(?:_|&#95;)date"[^>]*>[^<]*</td>\s*<td[^>]*>(.*?)</td>', s, re.S)
    if m:
        md = re.search(r'datetime="(\d{4})-(\d\d)-(\d\d)', m.group(1)) or re.search(r'(\d{4})-(\d\d)-(\d\d)', m.group(1))
        if md: r['data'] = (int(md.group(1)), int(md.group(2)), int(md.group(3))); r['fonte_data'] = 'Date'
        else:
            my = re.search(r'\b(19|20)(\d\d)\b', re.sub(r'<[^>]+>', ' ', m.group(1)))
            if my: r['data'] = (int(my.group(1) + my.group(2)), 0, 0); r['fonte_data'] = 'Date (ano)'
    if 'data' not in r:
        m = re.search(r'exif-datetimeoriginal"><th>[^<]*</th><td>[^<]*?(\d{1,2}) (\w+) (\d{4})', s)
        if m and m.group(2).lower() in MESES:
            r['data'] = (int(m.group(3)), MESES.index(m.group(2).lower()) + 1, int(m.group(1))); r['fonte_data'] = 'EXIF'
    # a licença dupla (o GFDL com uma CC na mesma página, "License migration redundant"): vale a CC (o Kempf na it e o Götze, o
    # Silas e o Stöger na de saíam "GFDL" e eram corrigidos à mão nos créditos)
    lics = [html.unescape(x).strip() for x in re.findall(r'licensetpl(?:_|&#95;)short"[^>]*>([^<]*)<', s)]
    r['licenca'] = next((x for x in lics if re.match(r'cc', x, re.I)), lics[0] if lics else '')
    m = re.search(r'fileinfotpl(?:_|&#95;)aut"[^>]*>[^<]*</td>\s*<td[^>]*>(.*?)</td>', s, re.S)
    r['autor'] = autor_da_celula(m.group(1)) if m else ''
    return r
def miniatura(titulo, largura):
    n = titulo[5:].replace(' ', '_'); h = hashlib.md5(n.encode('utf-8')).hexdigest(); q = urllib.parse.quote(n)
    return f'https://thumb.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{largura}px-{q}'
def avaliar(img):
    h, w = img.shape[:2]
    r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(img, cv2.COLOR_BGR2RGB)))
    if not r.face_landmarks: return None
    k = max(range(len(r.face_landmarks)), key=lambda i: max(p.x for p in r.face_landmarks[i]) - min(p.x for p in r.face_landmarks[i]))
    L = np.array([[p.x * w, p.y * h, p.z * w] for p in r.face_landmarks[k]])
    M = np.array(r.facial_transformation_matrixes[k]); R = M[:3, :3] / np.linalg.norm(M[:3, 0])
    yaw = math.degrees(math.atan2(-R[2, 0], math.hypot(R[0, 0], R[1, 0])))
    pitch = math.degrees(math.atan2(R[2, 1], R[2, 2]))
    bs = {c.category_name: c.score for c in r.face_blendshapes[k]}
    io = float(np.hypot(*(L[33, :2] - L[263, :2])))
    return {'yaw': round(yaw, 1), 'pitch': round(pitch, 1), 'io': round(io, 1), 'rostos': len(r.face_landmarks),
            'boca': round(bs.get('jawOpen', 0), 2), 'piscada': round(max(bs.get('eyeBlinkLeft', 0), bs.get('eyeBlinkRight', 0)), 2),
            'sorriso': round((bs.get('mouthSmileLeft', 0) + bs.get('mouthSmileRight', 0)) / 2, 2), 'bico': round(bs.get('mouthPucker', 0), 2),
            'roll': round(math.degrees(math.atan2(R[1, 0], R[0, 0])), 1),
            'caixa': [float(L[:, 0].min()), float(L[:, 1].min()), float(L[:, 0].max()), float(L[:, 1].max())]}
def recorte(img, caixa, f=2.4):
    x0, y0, x1, y1 = caixa; cxx, cyy = (x0 + x1) / 2, (y0 + y1) / 2; lado = max(x1 - x0, y1 - y0) * f
    X0, Y0 = int(max(0, cxx - lado / 2)), int(max(0, cyy - lado * 0.55)); X1, Y1 = int(min(img.shape[1], cxx + lado / 2)), int(min(img.shape[0], cyy + lado * 0.45))
    return X0, Y0, X1, Y1
def avaliar2(img, ref_id):
    """(av, identidade) do rosto do jogador na foto: o MediaPipe na foto inteira; sem rosto, pelo YuNet (o rosto que mais se
    parece com a foto do TM) recortado. A identidade sai do recorte em volta do rosto avaliado (não do maior rosto da foto)."""
    av = avaliar(img)
    if av is None:
        h, w = img.shape[:2]; yunet.setInputSize((w, h)); _, fs = yunet.detect(img)
        if fs is None: return None, None
        fs = sorted(fs, key=lambda r: -r[2] * r[3])[:6]
        def sim(f):
            try: return float(sface.match(ref_id, sface.feature(sface.alignCrop(img, f)), cv2.FaceRecognizerSF_FR_COSINE))
            except Exception: return -1
        f = max(fs, key=sim) if ref_id is not None else fs[0]
        X0, Y0, X1, Y1 = recorte(img, [f[0], f[1], f[0] + f[2], f[1] + f[3]], 3.2)
        sub = img[Y0:Y1, X0:X1]
        if min(sub.shape[:2]) < 32: return None, None
        av = avaliar(sub)
        if av is None: return None, None
        c = av['caixa']; av['caixa'] = [c[0] + X0, c[1] + Y0, c[2] + X0, c[3] + Y0]; av['yunet'] = True
    if ref_id is None: return av, None
    X0, Y0, X1, Y1 = recorte(img, av['caixa'])
    e2 = identidade(img[Y0:Y1, X0:X1])
    return av, (None if e2 is None else round(float(sface.match(ref_id, e2, cv2.FaceRecognizerSF_FR_COSINE)), 3))
YAW, IO = float(os.environ.get('FOTO_YAW', 18)), float(os.environ.get('FOTO_IO', 45))
SORRISO = float(os.environ.get('FOTO_SORRISO', 0.5))
bom = lambda av: (av and abs(av['yaw']) <= YAW and -12 <= av['pitch'] <= 15 and av['io'] >= IO and av['boca'] <= 0.12
                  and av['piscada'] < 0.45 and av.get('sorriso', 1) <= SORRISO and av.get('bico', 1) <= 0.4 and abs(av.get('roll', 99)) <= 14)
# a régua da FOTO DO TM (escolher_fotos.py neutra_tm; o teste-rostos-reais R7 aceita até yaw 22, sorriso 0,65, boca 0,15, bico 0,45):
# a mesma foto que o TM mostra, em resolução maior — olhos a ≥ 45 px na grande, ≥ 28 px na de 220²
neutra_tm = lambda av, io=45: (av and abs(av['yaw']) <= 21 and -13 <= av['pitch'] <= 16 and abs(av.get('roll', 99)) <= 15 and av['boca'] <= 0.15
                               and av.get('sorriso', 1) <= 0.6 and av.get('bico', 1) <= 0.45 and av['piscada'] < 0.5 and av['io'] >= io)
BUSCA_TM, SO_TM = os.environ.get('BUSCA_TM') == '1' or os.environ.get('BUSCA_SO_TM') == '1', os.environ.get('BUSCA_SO_TM') == '1'
IDENT = 0.40
NCAND, NOK = int(os.environ.get('BUSCA_N', 40)), int(os.environ.get('BUSCA_OK', 6))
EXCLUI = set(x for x in os.environ.get('BUSCA_EXCLUI', '').split('|') if x)
# (11/12, a Serie A) o original de um recorte é a MESMA foto: a recusada "X (cropped).jpg" voltava como "X.jpg" na busca
# inteira (o Koni De Winter, o Ché Adams e o Scamacca); um título vale também sem o "(cropped…)" — e os outros recortes dele
sem_recorte = lambda t: re.sub(r' \(cropped[^)]*\)', '', t)
EXCLUI_BASE = {sem_recorte(x) for x in EXCLUI}
sem_acento = lambda x: unicodedata.normalize('NFD', x).encode('ascii', 'ignore').decode().lower()
def busca_imagens(q, fichas):
    b = pegar('https://commons.wikimedia.org/w/index.php?' + urllib.parse.urlencode({'search': q, 'title': 'Special:MediaSearch', 'type': 'image'}))
    if not b: return []
    out = []
    for t in re.findall(r'(File:[^"&<>]+?\.(?:jpe?g|png))', b.decode('utf-8', 'replace'), re.I):
        t = nome_arq(t)
        if any(f in sem_acento(t) for f in fichas) and t not in out: out.append(t)
    return out
# (item 54: a liga de cada arquivo pedido — br, en, …; antes só o br)
LIGAS = sorted({a.split('-', 1)[0] for a in ALVOS}) or ['br']
linhas = {re.search(r'`([^`]+)`', l).group(1): l for l in open(cred, encoding='utf-8') if any(l.startswith('- `' + lg + '-') for lg in LIGAS)}
NOMES_LIGA = [sem_acento(m.group(1)) for m in (re.search(r'\(([^,]+),', l) for l in linhas.values()) if m and ' ' in m.group(1).strip()]
def cita_outro(titulo, nome):
    t = sem_acento(titulo).replace('-', ' ').replace('_', ' '); n0 = sem_acento(nome)
    return any(re.search(r'\b' + re.escape(n) + r'\b', t) for n in NOMES_LIGA if n not in n0 and n0 not in n)
res_arq = os.path.join(saida, 'busca.json')
RES = json.load(open(res_arq)) if os.path.exists(res_arq) else {}
t0 = time.time()
for arq in ALVOS:
    if arq in RES and RES[arq].get('fim'): continue
    l = linhas[arq]; nome = re.search(r'\(([^,]+),', l).group(1)
    q = re.search(r'wikidata\.org/wiki/(Q\d+)', l)
    ent = {'jogador': nome, 'wikidata': q.group(1) if q else None, 'boas': [], 'vistos': []}
    # a foto do TM (o arquivo do Commons que o TM mostra; o mesmo jogador por construção): BUSCA_TM, na frente da fila
    mt = re.search(r'https://commons\.wikimedia\.org/wiki/File(?::|%3A)(\S+)', l)
    tm_tit = ('File:' + urllib.parse.unquote(mt.group(1)).replace('_', ' ')) if mt else None
    arquivos = {}; fichas = []
    if BUSCA_TM and tm_tit and IMG.search(tm_tit) and tm_tit not in EXCLUI and not DOC.search(tm_tit): arquivos[tm_tit] = 0
    if not SO_TM:
        if not q: ent['erro'] = 'sem wikidata'; ent['fim'] = True; RES[arq] = ent; continue
        # o Special:EntityData dá 429 daqui desde 01/12: o JSON só do cache; senão a PÁGINA da entidade (commons_paginas.py)
        uj = f'https://www.wikidata.org/wiki/Special:EntityData/{q.group(1)}.json'
        if os.path.exists(os.path.join(saida, 'cache', hashlib.sha1(uj.encode()).hexdigest())): d = pegar(uj, binario=False)
        else:
            bh = pegar(f'https://www.wikidata.org/wiki/{q.group(1)}')
            d = entidade_html(bh.decode('utf-8', 'replace'), q.group(1)) if bh else None
        if not d: ent['erro'] = 'wikidata não respondeu'; RES[arq] = ent; continue
        e = next(iter(d['entities'].values())); c = e.get('claims', {})
        val = lambda p: [x['mainsnak'].get('datavalue', {}).get('value') for x in c.get(p, [])]
        for f in val('P18'):
            if isinstance(f, str) and IMG.search(f): arquivos['File:' + f] = 0
        cats = [v for v in val('P373') if isinstance(v, str)]
        ent['categoria'] = cats[0] if cats else None
        if cats: categoria(cats[0], 0, cats[0], set(), arquivos)
        rotulo = (e.get('labels', {}).get('pt') or e.get('labels', {}).get('en') or {}).get('value') or nome
        nasc = [v.get('text') for v in val('P1477') if isinstance(v, dict) and v.get('text')]
        fichas = [f for f in sem_acento(rotulo + ' ' + ' '.join(nasc)).split() if len(f) >= 4 and f not in ('silva', 'santos', 'souza', 'junior', 'filho', 'oliveira', 'pereira', 'costa', 'lima')] or [sem_acento(rotulo)]
        for qq in dict.fromkeys([rotulo] + nasc[:1]):
            for t in busca_imagens(qq, fichas):
                if t not in arquivos: arquivos[t] = 0
    ref_id = identidade(cv2.imread(os.path.join(REF, arq)))
    cands = []
    for t, ano in arquivos.items():
        if t in EXCLUI or sem_recorte(t) in EXCLUI_BASE or DOC.search(t): continue
        dn = data_do_nome(t)
        dt = dn if dn and (not ano or dn[0] == ano) else ((ano, 0, 0) if ano else None)
        cands.append({'titulo': t, 'data': dt})
    # sem data no nome nem na subcategoria: vai para o fim da fila sem ler a página (a página do arquivo só da que passa nos
    # filtros, para a licença, o autor e a data: as páginas do Commons dão 429 bem antes das miniaturas)
    for x in cands:
        if not x['data']: x['data'] = (0, 0, 0)
    # (11/12) com a categoria (P373) lida de novo, a fila de um jogador famoso tem 150+ arquivos, quase todos fotos do jogo com
    # vários jogadores e o rosto pequeno ou de lado ("Dan Burn and Sander Berge 07112026"); as BUSCA_N avaliadas iam nas mais
    # novas delas e as fotos dele sozinho ficavam de fora (o Sander Berge perdeu as 3 de antes). Na frente, o título com o
    # NOME dele e sem outra pessoa (sem "and", vírgula, "&", " e ", " y ", " und ", " et "); depois o nome; depois a data
    nomeado = lambda t: bool(fichas) and any(f in sem_acento(t) for f in fichas)
    sozinho = lambda t: nomeado(t) and not re.search(r'\b(and|e|y|und|et)\b|,|&', re.sub(r'\.[a-z]+$', '', t[5:].lower()))
    cands.sort(key=lambda x: (x['titulo'] == tm_tit and BUSCA_TM, sozinho(x['titulo']), nomeado(x['titulo']), tuple(x['data'])), reverse=True)
    ent['candidatos'] = len(arquivos); ent['com_data'] = len(cands)
    os.makedirs(os.path.join(saida, arq[:-4]), exist_ok=True)
    for cnd in cands[:NCAND]:
        # v2 da busca: a miniatura de 1280; o MediaPipe na foto inteira e, sem rosto (o rosto pequeno da foto de jogo: o
        # detector dele é o de perto), o YuNet acha os rostos e o recorte em volta do que mais parece o jogador vai ao
        # MediaPipe; rosto pequeno (olhos < 45 px) → 2560 e depois 3840
        av = None; img = None; idv = None; fila = [1280, 960, 500]
        while fila:
            larg = fila.pop(0)
            b = pegar(miniatura(cnd['titulo'], larg))
            if not b: continue
            img = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
            if img is None: break
            av, idv = avaliar2(img, ref_id)
            # (só 1280 e menores: as larguras fora das de sempre dão 429 da geração de miniatura — o 429 frequente de antes)
            prox = {1280: 2560, 2560: 3840}.get(larg) if os.environ.get('BUSCA_GRANDE') == '1' else None
            fila = [prox] if prox and av and av['io'] < 45 and img.shape[1] >= larg else []
        ent['vistos'].append({'titulo': cnd['titulo'], 'data': cnd['data'], 'av': av, 'id': idv})
        if not (neutra_tm(av) if cnd['titulo'] == tm_tit else bom(av)): continue
        if idv is None or idv < IDENT: continue
        if idv < 0.6 and (av.get('rostos', 1) > 1 or cita_outro(cnd['titulo'], nome)): continue
        inf = cnd.get('info') or info_arquivo(cnd['titulo'])
        if not inf:
            # a página não veio (429): a candidata fica PENDENTE com o recorte (a licença conferida depois, na página)
            X0, Y0, X1, Y1 = recorte(img, av['caixa']); dp = os.path.join(saida, arq[:-4], 'pendente-%02d.jpg' % len(ent.setdefault('pendentes', [])))
            cv2.imwrite(dp, img[Y0:Y1, X0:X1], [cv2.IMWRITE_JPEG_QUALITY, 92])
            ent['pendentes'].append({'titulo': cnd['titulo'], 'data': list(cnd['data']), 'id': idv, 'av': av, 'arquivo': dp}); continue
        if inf.get('data') and inf.get('fonte_data') == 'Date': cnd['data'] = inf['data']
        if not LIVRES.match(inf.get('licenca', '')): ent['vistos'][-1]['licenca'] = inf.get('licenca'); continue
        X0, Y0, X1, Y1 = recorte(img, av['caixa'])
        rec = img[Y0:Y1, X0:X1]
        if max(rec.shape[:2]) > 1024: rec = cv2.resize(rec, None, fx=1024 / max(rec.shape[:2]), fy=1024 / max(rec.shape[:2]), interpolation=cv2.INTER_AREA)
        destino = os.path.join(saida, arq[:-4], '%02d.jpg' % len(ent['boas']))
        cv2.imwrite(destino, rec, [cv2.IMWRITE_JPEG_QUALITY, 92])
        ent['boas'].append({'titulo': cnd['titulo'], 'data': list(cnd['data']), 'licenca': inf['licenca'], 'autor': inf['autor'], 'passada': 3, 'id': idv,
                            'pagina': inf['pagina'], 'av': av, 'arquivo': destino, 'fonte': 'commons'})
        if len(ent['boas']) >= NOK: break
    # (11/12) a de 220² também respeita o BUSCA_EXCLUI: a foto do TM recusada na folha voltava pela de 220²
    if BUSCA_TM and tm_tit and tm_tit not in EXCLUI and not any(b['titulo'] == tm_tit for b in ent['boas']) and len(ent['boas']) < NOK:
        img = cv2.imread(os.path.join(REF, arq)); av = avaliar(img) if img is not None else None
        ent['vistos'].append({'titulo': tm_tit + ' (220² do TM)', 'data': (0, 0, 0), 'av': av, 'id': 1.0})
        inf = info_arquivo(tm_tit) if neutra_tm(av, 28) and not DOC.search(tm_tit) else None
        if inf and LIVRES.match(inf.get('licenca', '')):
            dn = data_do_nome(tm_tit); dt = inf['data'] if inf.get('data') and inf.get('fonte_data') == 'Date' else (dn or (0, 0, 0))
            ent['boas'].append({'titulo': tm_tit, 'data': list(dt), 'licenca': inf['licenca'], 'autor': inf['autor'], 'passada': 3, 'id': 1.0,
                                'pagina': inf['pagina'], 'av': av, 'arquivo': os.path.join(REF, arq), 'fonte': 'tm'})
        elif inf: ent['vistos'][-1]['licenca'] = inf.get('licenca')
    ent['fim'] = True
    RES[arq] = ent
    json.dump(RES, open(res_arq, 'w'), ensure_ascii=False, indent=1)
    print(f'[{time.time() - t0:.0f} s, pedidos {NPED[0]}, 429 {N429[0]}] {nome}: {len(arquivos)} arquivos, {len(cands)} com data, '
          f'{len(ent["vistos"])} vistas, {len(ent["boas"])} boas: ' + '; '.join(f'{b["data"][0]} id {b["id"]} {b["titulo"][5:50]}' for b in ent['boas']), flush=True)
json.dump(RES, open(res_arq, 'w'), ensure_ascii=False, indent=1)
print('fim', 'pedidos', NPED[0], '429', N429[0], flush=True)
os._exit(0)
