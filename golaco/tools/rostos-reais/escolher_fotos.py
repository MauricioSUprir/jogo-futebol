# A FOTO de cada jogador para o processo v3 (o manifesto que o processar_liga.py lê), na ordem:
#   1. a escolhida antes (o <liga>.json da versão publicada: a foto do Commons já conferida), baixada de novo pela miniatura;
#   2. a nova do fotos_html.py (a livre mais recente e neutra do Commons, com a identidade pelo SFace);
#   3. a FOTO DO TM (legacy-total-match/assets/jogadores: já é livre — o CREDITOS-imagens.md dá o autor, a licença e a
#      página —, e é a referência de identidade) quando é de frente e neutra: |yaw| ≤ 21°, pitch −13…16°, |roll| ≤ 15°,
#      boca ≤ 0,15, sorriso ≤ 0,6, bico ≤ 0,45, olhos abertos, olhos a ≥ 28 px (a foto do TM tem 220²).
# Fora sempre: documento (passaporte, pedido de visto: o holograma e o carimbo no rosto) e foto sem rosto.
# Uso: python -I escolher_fotos.py <liga> <índice antigo .json> <pasta das antigas baixadas> <manifesto do fotos_html.py | ->
#        <marcos das fotos do TM .json> <CREDITOS-imagens.md> <pasta das fotos do TM> <saida manifesto.json>
import sys, os, re, json
liga, idx_ant, pasta_ant, man_novo, marcos_tm, cred, pasta_tm, saida = sys.argv[1:9]
DOC = re.compile(r'passaporte|passport|visa\b|application|documento|carteira|identidade', re.I)
ant = json.load(open(idx_ant))
novo = json.load(open(man_novo)) if man_novo != '-' and os.path.exists(man_novo) else {}
mk = {os.path.basename(k): v for k, v in json.load(open(marcos_tm)).items()}
linhas = {re.search(r'`([^`]+)`', l).group(1): l for l in open(cred, encoding='utf-8') if l.startswith('- `' + liga + '-')}


def av_de(v):
    bs = v['bs']
    return {'yaw': round(v['yaw'], 1), 'pitch': round(v['pitch'], 1), 'roll': round(v['roll'], 1), 'io': round(v['io'], 1),
            'boca': round(bs.get('jawOpen', 0), 2), 'piscada': round(max(bs.get('eyeBlinkLeft', 0), bs.get('eyeBlinkRight', 0)), 2),
            'sorriso': round((bs.get('mouthSmileLeft', 0) + bs.get('mouthSmileRight', 0)) / 2, 2), 'bico': round(bs.get('mouthPucker', 0), 2)}


def neutra_tm(a):
    return (abs(a['yaw']) <= 21 and -13 <= a['pitch'] <= 16 and abs(a['roll']) <= 15 and a['boca'] <= 0.15 and a['sorriso'] <= 0.6
            and a['bico'] <= 0.45 and a['piscada'] < 0.5 and a['io'] >= 28)


def data_do_titulo(t):
    m = re.search(r'(20[012]\d)[-_ .]?([01]\d)[-_ .]?([0-3]\d)', t)
    if m and 1 <= int(m.group(2)) <= 12 and 1 <= int(m.group(3)) <= 31: return [int(m.group(1)), int(m.group(2)), int(m.group(3))]
    m = re.search(r'\b(20[012]\d|19\d\d)\b', t)
    return [int(m.group(1)), 0, 0] if m else [0, 0, 0]


man = {}; cont = {'antiga': 0, 'nova': 0, 'tm': 0, 'documento': 0, 'nenhuma': 0}
for arq, l in sorted(linhas.items()):
    chave = arq[:-4]
    mn = re.search(r'\(([^,]+),', l)
    if not mn: continue  # foto de estádio (sem jogador)
    nome = mn.group(1)
    esc = None
    if chave in ant and not DOC.search(ant[chave]['foto']['titulo']):
        f = os.path.join(pasta_ant, chave + '.jpg')
        if os.path.exists(f):
            esc = {**ant[chave]['foto'], 'arquivo': f, 'fonte': 'commons'}; cont['antiga'] += 1
    elif chave in ant: cont['documento'] += 1
    if not esc and novo.get(arq, {}).get('escolhida') and not DOC.search(novo[arq]['escolhida']['titulo']):
        e = novo[arq]['escolhida']
        esc = {**e, 'data': list(e['data']), 'fonte': 'commons'}; cont['nova'] += 1
    if not esc and mk.get(arq):
        a = av_de(mk[arq])
        m = re.search(r'— ([^—]+) — ([^—]+) — (https://commons\.wikimedia\.org/wiki/File\S+)', l)
        if neutra_tm(a) and m and not DOC.search(m.group(3)):
            titulo = 'File:' + re.sub(r'^.*?/wiki/File(:|%3A)', '', m.group(3))
            from urllib.parse import unquote
            titulo = unquote(titulo).replace('_', ' ')
            esc = {'titulo': titulo, 'data': data_do_titulo(titulo), 'autor': m.group(1).strip(), 'licenca': m.group(2).strip(),
                   'pagina': m.group(3), 'av': a, 'id': 1.0, 'fonte': 'tm', 'arquivo': os.path.join(pasta_tm, arq)}
            cont['tm'] += 1
    if not esc: cont['nenhuma'] += 1
    man[arq] = {'jogador': nome, 'escolhida': esc}
json.dump(man, open(saida, 'w'), ensure_ascii=False, indent=0)
print(cont, 'com foto:', sum(1 for v in man.values() if v['escolhida']))
