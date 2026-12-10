# Item 28 (categoria E, as faltas que o jogo ainda não tem; PESQUISA-ETAPA4.md §21): as faltas de verdade pela StatsBomb
# Open Data, nas situações que o jogo ainda não apita:
#  - a falta no DUELO PELO ALTO: a 'Foul Committed' (fora das de mão, mergulho e as técnicas: 6 s, recuo) com a última bola
#    antes dela sendo um passe ALTO ('High Pass', também o cruzamento, o escanteio e o tiro de meta) que começou ≤ 4 s antes e
#    cujo fim fica a ≤ 8 m da falta (a disputa onde a bola desce), sem nenhum toque no chão (recepção, condução) no meio; os
#    duelos pelo alto = os 'Duel' do tipo 'Aerial Lost' (um por duelo: quem perdeu) + as faltas do alto;
#  - a falta no ESCANTEIO: a 'Foul Committed' até 6 s depois do escanteio ('Corner'), dentro da área de quem defende,
#    separando a de quem defende (o pênalti: `penalty`) e a de quem ataca (`offensive`: a falta no goleiro ou no zagueiro);
#  - o cartão dessas faltas.
# As coordenadas da SB são do time do evento (120 × 80 jardas; o gol de quem age em x = 0); 1 jarda = 0,9144 m.
# Só a biblioteca padrão. Uso: python3 -I tools/pesquisa/faltas_sb.py <pasta com os events/<id>.json>
import json, glob, math, sys, os

PASTA = sys.argv[1]
J = 0.9144
TECNICAS = {'6 Seconds', 'Backpass Pick', 'Dive', 'Handball', 'Foul Out'}
TOQUE_CHAO = {'Ball Receipt*', 'Carry', 'Dribble', 'Miscontrol', 'Dispossessed', 'Shot', 'Clearance', 'Block',
              'Interception', 'Ball Recovery', 'Goal Keeper', 'Duel'}


def seg(e):
    h, m, s = e['timestamp'].split(':')
    return (e['period'] - 1) * 10000 + int(h) * 3600 + int(m) * 60 + float(s)


def espelho(loc):
    return [120 - loc[0], 80 - loc[1]]


tot = {'partidas': 0, 'pen': 0, 'altoMinhaArea': 0, 'altoPen': 0, 'altoAreaLa': 0, 'faltas': 0, 'alto': 0, 'altoCartao': 0, 'duelosAlto': 0, 'escanteios': 0, 'escDef': 0,
       'escAtq': 0, 'escPen': 0, 'escCartao': 0, 'faltasArea': 0, 'altoLarga': 0, 'escDisputa': 0, 'escLonge': 0}
for f in sorted(glob.glob(os.path.join(PASTA, '*.json'))):
    try:
        E = json.load(open(f))
    except Exception:
        continue
    tot['partidas'] += 1
    E.sort(key=lambda e: e['index'])
    ultimoPasse = None    # (t, time, fim no referencial do passe, alto?, tipo)
    tocouChao = False
    ultimoAlto = None     # (t, time, local) do corte ou do soco
    ultimoDuelo = -99
    for e in E:
        tn = e['type']['name']
        t = seg(e)
        if tn == 'Duel' and e.get('duel', {}).get('type', {}).get('name') == 'Aerial Lost':
            tot['duelosAlto'] += 1
        if tn == 'Pass':
            p = e['pass']
            ultimoPasse = (t, e['team']['id'], p.get('end_location'), p.get('height', {}).get('name') == 'High Pass',
                           p.get('type', {}).get('name'), e.get('duration') or 0)
            tocouChao = False
            if p.get('type', {}).get('name') == 'Corner':
                tot['escanteios'] += 1
            continue
        # a bola que sobe sem ser passe: o corte (de cabeça quase sempre) e o soco do goleiro — o duelo seguinte é pelo alto
        # (a variante larga; a estrita só conta o passe alto)
        if tn == 'Clearance' or (tn == 'Goal Keeper' and e.get('goalkeeper', {}).get('type', {}).get('name') == 'Punch'):
            ultimoAlto = (t, e['team']['id'], e.get('location'))
        if tn == 'Duel' and e.get('duel', {}).get('type', {}).get('name') == 'Aerial Lost':
            ultimoDuelo = t
        if tn in TOQUE_CHAO and tn != 'Duel':
            tocouChao = True
            if tn not in ('Clearance', 'Goal Keeper'):
                ultimoAlto = None
        if tn != 'Foul Committed':
            continue
        fc = e.get('foul_committed', {})
        tipo = fc.get('type', {}).get('name')
        if tipo in TECNICAS:
            continue
        tot['faltas'] += 1
        if fc.get('penalty'):
            tot['pen'] += 1
        loc = e.get('location') or [60, 40]
        cart = fc.get('card', {}).get('name')
        # o duelo pelo alto: o passe alto chegando, sem toque no chão no meio, a falta perto de onde a bola desce
        if ultimoPasse and ultimoPasse[3] and t - ultimoPasse[0] <= 4 and not tocouChao and ultimoPasse[2]:
            fim = ultimoPasse[2] if ultimoPasse[1] == e['team']['id'] else espelho(ultimoPasse[2])
            if math.hypot(fim[0] - loc[0], fim[1] - loc[1]) * J <= 8:
                tot['alto'] += 1
                if cart:
                    tot['altoCartao'] += 1
                # na PRÓPRIA área de quem fez (o pênalti) e na área de lá (a falta de ataque)
                if loc[0] <= 18 and 18 <= loc[1] <= 62:
                    tot['altoMinhaArea'] += 1
                    if fc.get('penalty'):
                        tot['altoPen'] += 1
                elif loc[0] >= 102 and 18 <= loc[1] <= 62:
                    tot['altoAreaLa'] += 1
        # a variante larga: a falta até 3 s depois de um corte/soco (a bola subiu) ou até 1,5 s depois de um duelo pelo alto
        # (o árbitro apita depois do cabeceio), sem passe alto na estrita
        elif (ultimoAlto and t - ultimoAlto[0] <= 3) or t - ultimoDuelo <= 1.5:
            tot['altoLarga'] += 1
        # o escanteio: a falta até 6 s depois dele, dentro da área de quem defende
        if ultimoPasse and ultimoPasse[4] == 'Corner' and t - ultimoPasse[0] <= 6:
            defende = ultimoPasse[1] != e['team']['id']
            # (a área de quem defende: no referencial do evento, perto do PRÓPRIO gol (x ≤ 18) para quem defende; para quem
            # ataca, perto do gol de lá (x ≥ 102))
            na = (loc[0] <= 18 if defende else loc[0] >= 102) and 18 <= loc[1] <= 62
            if na:
                if defende:
                    tot['escDef'] += 1
                    if fc.get('penalty'):
                        tot['escPen'] += 1
                else:
                    tot['escAtq'] += 1
                if cart:
                    tot['escCartao'] += 1
                # na disputa (a ≤ 4 m de onde a bola desce, a ≤ 0,7 s da chegada) ou longe dela (o segurar, o empurrar antes)
                fim = ultimoPasse[2] if ultimoPasse[1] == e['team']['id'] else espelho(ultimoPasse[2])
                chega = ultimoPasse[0] + ultimoPasse[5]
                if fim and math.hypot(fim[0] - loc[0], fim[1] - loc[1]) * J <= 4 and abs(t - chega) <= 0.7:
                    tot['escDisputa'] += 1
                else:
                    tot['escLonge'] += 1

n = tot['partidas']
print(f"partidas: {n}")
print(f"faltas por partida (sem mão, mergulho e as técnicas): {tot['faltas'] / n:.2f}")
print(f"falta no duelo pelo alto: {tot['alto'] / n:.2f} por partida = {100 * tot['alto'] / tot['faltas']:.1f}% das faltas; "
      f"cartão em {100 * tot['altoCartao'] / max(1, tot['alto']):.1f}%")
print(f"  na própria área de quem fez: {tot['altoMinhaArea']} ({tot['altoPen']} com pênalti marcado); na área de lá (de ataque): "
      f"{tot['altoAreaLa']}; pênaltis no total: {tot['pen']} ({tot['pen'] / n:.2f} por partida)")
la = tot['alto'] + tot['altoLarga']
print(f"  (a variante larga, com o corte, o soco e o duelo logo antes: {la / n:.2f} por partida = {100 * la / tot['faltas']:.1f}%)")
dd = tot['duelosAlto'] + tot['alto']
print(f"duelos pelo alto por partida: {dd / n:.1f}; a falta em {100 * tot['alto'] / max(1, dd):.1f}% deles "
      f"(larga: {100 * la / max(1, tot['duelosAlto'] + la):.1f}%)")
ne = tot['escanteios']
print(f"escanteios por partida: {ne / n:.2f}; falta na área em ≤ 6 s: de quem defende {100 * tot['escDef'] / ne:.2f}% "
      f"(pênalti {100 * tot['escPen'] / ne:.2f}%), de quem ataca {100 * tot['escAtq'] / ne:.2f}%; cartão {tot['escCartao']} de "
      f"{tot['escDef'] + tot['escAtq']}")
print(f"  as faltas na área do escanteio: na disputa da bola {tot['escDisputa']}, longe dela (segurar, empurrar antes) {tot['escLonge']}")
