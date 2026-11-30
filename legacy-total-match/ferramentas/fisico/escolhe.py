"""Físico real: escolhe a altura (cm) e a massa (kg) de um item a partir das linhas do SPARQL (todas as declarações;
fica o rank preferido, senão a mediana das normais; as depreciadas nunca). Unidades: cm, m, pé, polegada; kg, libra."""
import statistics
CM = {"Q174728": 1.0, "Q11573": 100.0, "Q3710": 30.48, "Q218593": 2.54}
KG = {"Q11570": 1.0, "Q100995": 0.45359237}
RANK = {"PreferredRank": 0, "NormalRank": 1}

def _valor(r, n, v, u, tab, si):
    if n in r:  # normalizado para o SI (m, kg)
        return float(r[n]) * si
    if v not in r: return None
    un = r.get(u, "").rsplit("/", 1)[-1]
    x = float(r[v])
    if un in tab: return x * tab[un]
    if un == "Q199":  # sem unidade: só aceita o que não deixa dúvida
        if si == 100.0:
            if 1.4 <= x <= 2.2: return x * 100
            if 140 <= x <= 220: return x
        else:
            if 40 <= x <= 130: return x
    return None

def escolher(rs):
    """rs: as linhas de UM jogador. Devolve (altura_cm | None, massa_kg | None, nascimento | None)."""
    hs, ms, nasc = {}, {}, None
    for r in rs:
        if "hr" in r and RANK.get(r["hr"].rsplit("#", 1)[-1]) is not None:
            v = _valor(r, "hn", "hv", "hu", CM, 100.0)
            if v is not None: hs.setdefault(RANK[r["hr"].rsplit("#", 1)[-1]], set()).add(round(v, 1))
        if "mr" in r and RANK.get(r["mr"].rsplit("#", 1)[-1]) is not None:
            v = _valor(r, "mn", "mv", "mu", KG, 1.0)
            if v is not None: ms.setdefault(RANK[r["mr"].rsplit("#", 1)[-1]], set()).add(round(v, 1))
        if r.get("nasc") and not nasc: nasc = r["nasc"][:10]
    def um(d):
        if not d: return None
        vs = sorted(d[min(d)])  # o rank preferido, senão os normais
        return statistics.median(vs)
    return um(hs), um(ms), nasc
