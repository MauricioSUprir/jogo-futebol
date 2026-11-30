"""Físico real: casa cada jogador real do TM com um item do Wikidata — o QID dos créditos das fotos (a identidade já
conferida) ou a busca por nome, decidida pela idade, pelo clube e pela nacionalidade. As regras e a precisão medida
contra os QIDs dos créditos estão no README.md desta pasta."""
import json, os, collections, re, unicodedata
from wd import qid
from escolhe import escolher

# palavras que não identificam um clube ("FC", "Clube", "de"…)
GEN = set(("fc cf sc ac cd ca club clube de del la los las el the fk sk if bk afc cfc sv vfl tsv rc rcd ud sd as ss us ssc "
           "calcio futebol futbol football fussball sport sporting sociedad esporte associacao asociacion atletica athletic "
           "deportivo deportiva e y and do da dos das di ec ce se ad 1 1899 1900 1904 1909 1910 92 04 05 96 98 09 sad kv krc "
           "rsc sint saint st").split())
# a data em que as idades do TM batem com o nascimento (medida nos QIDs dos créditos: ~93% com diferença 0)
REF = (2026, 10, 1)
UK = ["United Kingdom", "United Kingdom of Great Britain and Ireland"]
ALIAS_NAT = {"England": UK, "Scotland": UK, "Wales": UK, "Northern Ireland": UK, "Bosnia": ["Bosnia and Herzegovina"],
             "China": ["People's Republic of China"], "Congo": ["Republic of the Congo"],
             "DR Congo": ["Democratic Republic of the Congo"], "Denmark": ["Kingdom of Denmark"],
             "Netherlands": ["Kingdom of the Netherlands"], "USA": ["United States"], "Ireland": ["Republic of Ireland"],
             "Curaçao": ["Kingdom of the Netherlands"]}
NATS = collections.defaultdict(set)
APROX = collections.defaultdict(set)


def norm(s):
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def toks(s):
    return [t for t in norm(s).split() if t not in GEN and len(t) > 1]


def idade(nasc):
    try:
        y, m, d = int(nasc[:4]), int(nasc[5:7]), int(nasc[8:10])
    except Exception:
        return None
    return REF[0] - y - ((REF[1], REF[2]) < (m, d))


def nat_bate(x, q):
    ns = NATS.get(q)
    if not ns or not x.get("natEn"):
        return None
    alvo = [x["natEn"]] + ALIAS_NAT.get(x["natEn"], [])
    return any(a in ns for a in alvo)


def clube_bate(clube_tm, labels):
    """a fração das palavras do nome do clube do TM que aparecem num rótulo de um clube do candidato (P54)"""
    tt = toks(clube_tm) or norm(clube_tm).split()
    best = 0
    for l in labels:
        lt = set(toks(l)) | set(norm(l).split())
        best = max(best, sum(1 for t in tt if t in lt) / len(tt))
    return best


def carregar(com_aprox=True):
    """lê o que o buscar.py gravou no diretório atual"""
    NATS.clear(); APROX.clear()
    js = json.load(open("jogadores-pro.json"))
    cand = collections.defaultdict(set); nasc = {}
    clubs = collections.defaultdict(set); fis = collections.defaultdict(list)
    for r in json.load(open("etapa2.json")):
        cand[r["nome"]].add(qid(r["p"]))
        if r.get("nasc"):
            nasc.setdefault(qid(r["p"]), r["nasc"][:10])
    blocos = [json.load(open("etapa3.json"))]
    if com_aprox:
        for arq in ("etapa4.json", "etapa4b.json", "etapa4v.json"):
            if os.path.exists(arq):
                b = json.load(open(arq))
                blocos.append({"busca": b} if isinstance(b, list) else b)
    vistos = set()
    for b in blocos:
        for r in b.get("busca", []):
            APROX[r["nome"]].add(qid(r["item"]))
        for r in b.get("fis", []):
            k = json.dumps(r, sort_keys=True)
            if k not in vistos:
                vistos.add(k); fis[qid(r["p"])].append(r)
        for r in b.get("clubes", []):
            clubs[qid(r["p"])].add(r["lab"])
        for r in b.get("nat", []):
            NATS[qid(r["p"])].add(r["l"])
    return js, cand, nasc, clubs, fis


def avaliar(x, cs, nasc, clubs, fis):
    av = []
    for q in cs:
        n = nasc.get(q) or escolher(fis.get(q, []))[2]
        i = idade(n) if n else None
        av.append((q, i is not None and abs(i - x["idade"]) <= 1, clube_bate(x["clube"], clubs.get(q, ())), i, nat_bate(x, q)))
    return av


def casar_exato(x, cs, nasc, clubs, fis):
    if not cs:
        return None, "sem candidato"
    av = avaliar(x, cs, nasc, clubs, fis)
    # a idade (±1 ano) e o clube (todas as palavras do nome do clube do TM num clube do candidato)
    forte = [a for a in av if a[1] and a[2] >= 0.99]
    if len(forte) == 1:
        return forte[0][0], "nome+idade+clube"
    if len(forte) > 1:
        return None, "ambíguo (idade+clube)"
    idd = [a for a in av if a[1]]
    # itens duplicados da mesma pessoa (o mesmo nascimento): fica um só, o de mais dados
    if len(idd) > 1:
        ns = {(nasc.get(a[0]) or "") for a in idd}
        if len(ns) == 1 and "" not in ns:
            idd = [max(idd, key=lambda a: (a[2], len(fis.get(a[0], []))))]
    if len(idd) == 1 and idd[0][2] >= 0.5:
        return idd[0][0], "nome+idade+clube parcial"
    # sem o clube: nome de 2+ palavras e nenhum outro homônimo a até 3 anos da idade (com a nacionalidade, melhor)
    perto = [a for a in av if a[3] is not None and abs(a[3] - x["idade"]) <= 3]
    dois = len(norm(x["nome"]).split()) >= 2
    if len(idd) == 1 and idd[0][4] and dois and len(perto) == 1:
        return idd[0][0], "nome+idade+nacionalidade"
    if len(idd) == 1 and dois and len(perto) == 1:
        return idd[0][0], "nome+idade (único)"
    if len(idd) == 1:
        return None, "nome+idade sem clube nem nacionalidade"
    if len(idd) > 1:
        return None, "ambíguo (idade)"
    # a idade do TM às vezes não é a real: o mesmo nome no mesmo clube, até 3 anos de diferença, um só candidato assim
    semi = [a for a in av if a[2] >= 0.99 and (a[3] is None or abs(a[3] - x["idade"]) <= 3)]
    if len(semi) == 1:
        return semi[0][0], "nome+clube (idade diferente)"
    return None, "idade não bate"


def casar(x, cand, nasc, clubs, fis, aprox=True, so_aprox=False):
    """(qid, como) ou (None, motivo)"""
    if not so_aprox:
        q, como = casar_exato(x, cand.get(x["nome"], set()), nasc, clubs, fis)
        if q or not aprox:
            return q, como
    else:
        como = "só aproximada"
    # a busca aproximada (rótulo parecido): mais estrita — a idade e o clube, ou a idade e a nacionalidade com o nome de
    # 2+ palavras e nenhum outro candidato perto da idade
    cs = APROX.get(x["nome"], set()) - (set() if so_aprox else cand.get(x["nome"], set()))
    if not cs:
        return None, como
    av = avaliar(x, cs, nasc, clubs, fis)
    forte = [a for a in av if a[1] and a[2] >= 0.99]
    if len(forte) == 1:
        return forte[0][0], "aproximado+idade+clube"
    idd = [a for a in av if a[1]]
    perto = [a for a in av if a[3] is not None and abs(a[3] - x["idade"]) <= 3]
    if len(idd) == 1 and idd[0][4] and len(norm(x["nome"]).split()) >= 2 and len(perto) == 1:
        return idd[0][0], "aproximado+idade+nacionalidade"
    return None, como
