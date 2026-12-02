# Itens 26 e 27 (categoria E, o volume de ataque; PESQUISA-ETAPA4.md §20): os chutes de verdade pela StatsBomb Open Data,
# com as MESMAS contas da ferramenta do jogo (tools/volume-ataque.mjs):
#  - os chutes por partida e o desfecho (no alvo = Goal, Saved, Saved to Post; bloqueado = Blocked; o resto, fora), a conversão
#    e o xG por chute, sem os pênaltis; o desfecho pela pressão (under_pressure) e de primeira (first_time);
#  - de onde (a distância ao centro do gol em m: SB 120 × 80 jardas, 1 jarda = 0,9144 m) e dentro/fora da área;
#  - o FIM DA POSSE INDIVIDUAL na bola rolando por faixa de distância: o que o jogador com a bola no pé fez por último (chute,
#    passe/cruzamento, perdeu: Dispossessed, Miscontrol, drible errado) — a fração de chutes em cada faixa é a decisão do
#    condutor, comparável com a do jogo sem depender de quanto tempo dura a partida;
#  - o rebote (um chute do mesmo time ≤ 5 s depois de outro) e o padrão de jogo (play_pattern).
# Só a biblioteca padrão. Uso: python3 -I tools/pesquisa/chutes_sb.py <pasta com os events/<id>.json> [saida.json]
import json, glob, math, sys, os

PASTA = sys.argv[1]
SAIDA = sys.argv[2] if len(sys.argv) > 2 else None
J = 0.9144
FAIXAS = [0, 6, 11, 16.5, 20, 25, 30, 35, 45]
NO_ALVO = {'Goal', 'Saved', 'Saved to Post'}
PARADAS = {'Corner', 'Free Kick', 'Throw-in', 'Goal Kick', 'Kick Off'}


def dist(loc):
    return math.hypot(120 - loc[0], 40 - loc[1]) * J


def area(loc):
    return loc[0] >= 102 and 18 <= loc[1] <= 62


def faixa(d):
    for k in range(len(FAIXAS) - 1):
        if d < FAIXAS[k + 1]:
            return k
    return None


def seg(e):
    h, m, s = e['timestamp'].split(':')
    return (e['period'] - 1) * 10000 + int(h) * 3600 + int(m) * 60 + float(s)


def novo():
    return {'n': 0, 'gol': 0, 'alvo': 0, 'bloq': 0, 'xg': 0.0}


DPERTO = []
ch = {'perto2': novo(), 'longe2': novo(), 'todos': novo(), 'pressao': novo(), 'livre': novo(), 'primeira': novo(), 'dominado': novo(),
      'dentro': novo(), 'fora': novo(), 'longe25': novo(), 'rebote': novo()}
por_faixa_ch = [novo() for _ in FAIXAS[:-1]]
fim = [{'chute': 0, 'passe': 0, 'cruz': 0, 'perdeu': 0} for _ in FAIXAS[:-1]]
padrao = {}
ENT = {}
PAS = {'terco': 0, 'tercoOk': 0, 'zona': 0, 'zonaOk': 0}
POS = {'n': 0, 'terco': 0, 'chute': 0, 'tercoChute': 0, 'zona': 0, 'zonaChute': 0}
partidas = 0
penaltis = 0
arquivos = sorted(glob.glob(os.path.join(PASTA, '*.json')))
for f in arquivos:
    try:
        E = json.load(open(f))
    except Exception:
        continue
    partidas += 1
    ult = {}
    # as posses (o 'possession' da StatsBomb, com o time da posse): chegou ao último terço (um evento do time da posse a
    # x ≥ 80 jardas) e terminou em chute (um chute dele na posse; sem pênalti)
    pos = {}
    for e in E:
        k = e.get('possession')
        if k is None or 'possession_team' not in e:
            continue
        p = pos.setdefault(k, {'terco': False, 'chute': False, 'zona': False})
        if e['team']['name'] == e['possession_team']['name'] and e.get('location') and e['location'][0] >= 80:
            p['terco'] = True
        # a zona de chute: a bola no pé de alguém do time da posse a ≤ 25 m do gol (recebeu, conduziu, passou, chutou)
        if e['team']['name'] == e['possession_team']['name'] and e.get('location') and dist(e['location']) <= 25 \
                and e['type']['name'] in ('Ball Receipt*', 'Carry', 'Pass', 'Shot', 'Dribble'):
            p['zona'] = True
        if e['type']['name'] == 'Shot' and e['shot']['type']['name'] != 'Penalty' and e['team']['name'] == e['possession_team']['name']:
            p['chute'] = True
    # como a posse chega à zona (o 1º toque do time da posse a ≤ 25 m): 'conduziu' (Carry que começa fora e termina dentro),
    # 'passe'/'cruzamento' (Ball Receipt* dentro, do passe anterior do time), 'retomada' (o 1º evento da posse já é dentro)
    vistos = set()
    ant = {}
    for e in E:
        k = e.get('possession')
        if k is None or 'possession_team' not in e or k in vistos or e['team']['name'] != e['possession_team']['name']:
            continue
        t = e['type']['name']
        loc = e.get('location')
        if not loc:
            continue
        if t == 'Pass':
            ant[k] = 'cruzamento' if e['pass'].get('cross') else 'passe'
        como = None
        if t == 'Carry' and dist(loc) > 25 and dist(e['carry']['end_location']) <= 25:
            como = 'conduziu'
        elif dist(loc) <= 25 and t in ('Ball Receipt*', 'Carry', 'Pass', 'Shot', 'Dribble'):
            como = ant.get(k, 'retomada') if t == 'Ball Receipt*' else ('retomada' if k not in ant else 'conduziu')
        if como:
            vistos.add(k)
            ENT[como] = ENT.get(como, 0) + 1
    POS['n'] += len(pos)
    POS['terco'] += sum(1 for p in pos.values() if p['terco'])
    POS['chute'] += sum(1 for p in pos.values() if p['chute'])
    POS['tercoChute'] += sum(1 for p in pos.values() if p['terco'] and p['chute'])
    POS['zona'] += sum(1 for p in pos.values() if p['zona'])
    POS['zonaChute'] += sum(1 for p in pos.values() if p['zona'] and p['chute'])
    for e in E:
        t = e['type']['name']
        if t == 'Shot':
            s = e['shot']
            if s['type']['name'] == 'Penalty':
                penaltis += 1
                continue
            loc = e['location']
            d = dist(loc)
            o = s['outcome']['name']
            g = o == 'Goal'
            al = o in NO_ALVO
            bl = o == 'Blocked'
            xg = s.get('statsbomb_xg', 0) or 0
            tm = e['team']['name']
            reb = tm in ult and seg(e) - ult[tm] <= 5
            ult[tm] = seg(e)
            gs = ['todos', 'pressao' if e.get('under_pressure') else 'livre',
                  'primeira' if s.get('first_time') else 'dominado',
                  'dentro' if area(loc) else 'fora']
            if d >= 25:
                gs.append('longe25')
            if reb:
                gs.append('rebote')
            # o adversário de linha mais perto de quem chuta (o freeze_frame; 1 jarda = 0,9144 m): ≤ 2 m é a pressão do jogo
            ff = s.get('freeze_frame')
            if ff:
                dm = min([math.hypot(q['location'][0] - loc[0], q['location'][1] - loc[1]) * J for q in ff
                          if not q['teammate'] and q.get('position', {}).get('name') != 'Goalkeeper'] or [99])
                gs.append('perto2' if dm <= 2 else 'longe2')
                DPERTO.append(dm)
            k = faixa(d)
            alvos = [ch[x] for x in gs] + ([por_faixa_ch[k]] if k is not None else [])
            for c in alvos:
                c['n'] += 1; c['gol'] += g; c['alvo'] += al; c['bloq'] += bl; c['xg'] += xg
            pp = e['play_pattern']['name']
            padrao[pp] = padrao.get(pp, 0) + 1
            if s['type']['name'] == 'Open Play' and k is not None:
                fim[k]['chute'] += 1
        elif t == 'Pass':
            p = e['pass']
            if p.get('type', {}).get('name') in PARADAS:
                continue
            # os passes do último terço (x ≥ 80 jardas) e os que vão de fora para a zona de chute (≤ 25 m do gol): certos =
            # sem 'outcome' (a StatsBomb só marca o passe errado)
            ok = 'outcome' not in p
            if e['location'][0] >= 80:
                PAS['terco'] += 1; PAS['tercoOk'] += ok
            if dist(e['location']) > 25 and dist(p['end_location']) <= 25:
                PAS['zona'] += 1; PAS['zonaOk'] += ok
            k = faixa(dist(e['location']))
            if k is None:
                continue
            if p.get('cross'):
                fim[k]['cruz'] += 1
            else:
                fim[k]['passe'] += 1
        elif t in ('Dispossessed', 'Miscontrol') or (t == 'Dribble' and e['dribble']['outcome']['name'] == 'Incomplete'):
            k = faixa(dist(e['location']))
            if k is not None:
                fim[k]['perdeu'] += 1


def taxa(c):
    n = c['n'] or 1
    return {'n': c['n'], 'porPartida': round(c['n'] / partidas, 2), 'noAlvo': round(100 * c['alvo'] / n, 1),
            'bloqueado': round(100 * c['bloq'] / n, 1), 'fora': round(100 * (c['n'] - c['alvo'] - c['bloq']) / n, 1),
            'conversao': round(100 * c['gol'] / n, 1), 'xgPorChute': round(c['xg'] / n, 3)}


DPERTO.sort()
R = {'partidas': partidas, 'penaltis': penaltis, 'entradaZona': {k: round(v / partidas, 2) for k, v in sorted(ENT.items(), key=lambda x: -x[1])},
     'passes': {'tercoPorPartida': round(PAS['terco'] / partidas, 1), 'tercoCertos': round(100 * PAS['tercoOk'] / PAS['terco'], 1),
                'zonaPorPartida': round(PAS['zona'] / partidas, 1), 'zonaCertos': round(100 * PAS['zonaOk'] / PAS['zona'], 1)},
     'adversarioMaisPerto': {'p25': round(DPERTO[len(DPERTO) // 4], 2), 'mediana': round(DPERTO[len(DPERTO) // 2], 2),
                             'p75': round(DPERTO[3 * len(DPERTO) // 4], 2), 'ate2m': round(100 * sum(1 for d in DPERTO if d <= 2) / len(DPERTO), 1),
                             'ate1m': round(100 * sum(1 for d in DPERTO if d <= 1) / len(DPERTO), 1), 'n': len(DPERTO)},
     'posses': {'porPartida': round(POS['n'] / partidas, 1), 'terco': round(100 * POS['terco'] / POS['n'], 1),
                'chute': round(100 * POS['chute'] / POS['n'], 1), 'chuteDasQueChegam': round(100 * POS['tercoChute'] / max(1, POS['terco']), 1),
                'zona': round(100 * POS['zona'] / POS['n'], 1), 'zonaDasQueChegamAoTerco': round(100 * POS['zona'] / max(1, POS['terco']), 1),
                'chuteDasQueChegamAZona': round(100 * POS['zonaChute'] / max(1, POS['zona']), 1)}, 'chutes': {k: taxa(v) for k, v in ch.items()},
     'faixas': [], 'padrao': {k: round(100 * v / ch['todos']['n'], 1) for k, v in sorted(padrao.items(), key=lambda x: -x[1])}}
for k in range(len(FAIXAS) - 1):
    F = fim[k]
    tot = sum(F.values()) or 1
    R['faixas'].append({'faixa': f'{FAIXAS[k]}–{FAIXAS[k + 1]} m', 'acoes': sum(F.values()),
                        'chute': round(100 * F['chute'] / tot, 1), 'passe': round(100 * F['passe'] / tot, 1),
                        'cruz': round(100 * F['cruz'] / tot, 1), 'perdeu': round(100 * F['perdeu'] / tot, 1),
                        'chutes': taxa(por_faixa_ch[k])})
print(json.dumps(R, ensure_ascii=False, indent=1))
if SAIDA:
    json.dump(R, open(SAIDA, 'w'), ensure_ascii=False, indent=1)
