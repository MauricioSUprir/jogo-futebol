"""Físico real (2/3): busca no Wikidata (CC0) a altura (P2048) e a massa (P2067) dos jogadores reais do mundo pro.
Uso: python3 ferramentas/fisico/buscar.py <pasta de trabalho> [--validar]
  1. busca EXATA por nome: rótulo ou apelido igual ao nome do TM (8 línguas), só entre jogadores de futebol (P106 Q937857),
     com o nascimento e a nacionalidade de cada candidato;
  2. altura, massa, nascimento e clubes (P54, rótulos) dos candidatos e dos QIDs dos créditos das fotos;
  3. os rótulos das nacionalidades;
  4. busca APROXIMADA (o serviço de busca do Wikidata: hífen, acento, transliteração) para quem o casa.py não resolveu.
  --validar: a busca aproximada também para 400 jogadores de QID conhecido (a precisão das regras dela).
Lotes com pausa de 1,5 s; 403/407/429 param tudo (sem repetir); as respostas ficam em <pasta>/bruto (cache)."""
import json, os, sys, random, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wd import sparql, linhas, qid, Parar

LANGS = ["en", "mul", "es", "pt", "fr", "de", "it", "nl"]
Q_FIS = """SELECT ?p ?hn ?hv ?hu ?hr ?mn ?mv ?mu ?mr ?nasc WHERE { VALUES ?p { %s }
 OPTIONAL { ?p p:P2048 ?sh . ?sh wikibase:rank ?hr . ?sh psv:P2048 [ wikibase:quantityAmount ?hv; wikibase:quantityUnit ?hu ] .
            OPTIONAL { ?sh psn:P2048/wikibase:quantityAmount ?hn } }
 OPTIONAL { ?p p:P2067 ?sm . ?sm wikibase:rank ?mr . ?sm psv:P2067 [ wikibase:quantityAmount ?mv; wikibase:quantityUnit ?mu ] .
            OPTIONAL { ?sm psn:P2067/wikibase:quantityAmount ?mn } }
 OPTIONAL { ?p wdt:P569 ?nasc } }"""
Q_CLUBES = """SELECT DISTINCT ?p ?club ?lab WHERE { VALUES ?p { %s } ?p wdt:P54 ?club . ?club rdfs:label ?lab .
 FILTER(LANG(?lab) IN ("en","mul","es","pt","fr","de","it","nl","tr","ru","ja","ar")) }"""
Q_NATP = "SELECT ?p ?nat ?l WHERE { VALUES ?p { %s } ?p wdt:P27 ?nat . ?nat rdfs:label ?l FILTER(LANG(?l)=\"en\") }"
Q_BUSCA = """SELECT ?nome ?item WHERE { VALUES ?nome { %s }
 SERVICE wikibase:mwapi { bd:serviceParam wikibase:endpoint "www.wikidata.org"; wikibase:api "EntitySearch"; mwapi:search ?nome; mwapi:language "en"; mwapi:limit "10" . ?item wikibase:apiOutputItem mwapi:item. }
 ?item wdt:P106 wd:Q937857 . }"""


def lit(s, l=None):
    t = '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'
    return t + "@" + l if l else t


def dados_de(qs):
    """altura/massa/nascimento, clubes e nacionalidades de uma lista de QIDs (lotes de 400)."""
    fis, clubes, nat = [], [], []
    for i in range(0, len(qs), 400):
        vals = " ".join("wd:" + q for q in qs[i:i + 400])
        fis += linhas(sparql(Q_FIS % vals, "fis"))
        clubes += linhas(sparql(Q_CLUBES % vals, "clubes"))
        nat += linhas(sparql(Q_NATP % vals, "natp"))
    return fis, clubes, nat


def busca_aprox(nomes):
    out = []
    for i in range(0, len(nomes), 25):
        out += linhas(sparql(Q_BUSCA % " ".join(lit(n) for n in nomes[i:i + 25]), "busca"))
    return out


def main():
    os.chdir(sys.argv[1])
    t0 = time.time()
    js = json.load(open("jogadores-pro.json"))
    try:
        # 1. a busca exata por nome
        nomes = sorted({x["nome"] for x in js if x["real"]})
        e2 = []
        for i in range(0, len(nomes), 150):
            vals = " ".join(lit(n, l) for n in nomes[i:i + 150] for l in LANGS)
            e2 += linhas(sparql("""SELECT DISTINCT ?nome ?p ?nasc ?nat WHERE { VALUES ?nome { %s }
 { ?p rdfs:label ?nome } UNION { ?p skos:altLabel ?nome }
 ?p wdt:P106 wd:Q937857 .
 OPTIONAL { ?p wdt:P569 ?nasc } OPTIONAL { ?p wdt:P27 ?nat } }""" % vals, "nome"))
        json.dump(e2, open("etapa2.json", "w"))
        print("1. busca exata: %d linhas (%.0f s)" % (len(e2), time.time() - t0), flush=True)
        # 2. o físico e os clubes dos candidatos e dos QIDs dos créditos
        qs = sorted({qid(r["p"]) for r in e2} | {x["qid"] for x in js if x.get("qid")})
        fis, clubes, nat = dados_de(qs)
        json.dump({"fis": fis, "clubes": clubes, "nat": nat}, open("etapa3.json", "w"))
        print("2. candidatos: %d itens (%.0f s)" % (len(qs), time.time() - t0), flush=True)
        # 3. a busca aproximada para quem a exata não resolveu
        from casa import carregar, casar
        js, cand, nasc, clubs, fis_ = carregar(com_aprox=False)
        pend = sorted({x["nome"] for x in js if x["real"] and not x.get("qid") and casar(x, cand, nasc, clubs, fis_, aprox=False)[0] is None})
        e4 = busca_aprox(pend)
        json.dump(e4, open("etapa4.json", "w"))
        novos = sorted({qid(r["item"]) for r in e4} - set(qs))
        f4, c4, n4 = dados_de(novos)
        json.dump({"fis": f4, "clubes": c4, "nat": n4}, open("etapa4b.json", "w"))
        print("3. busca aproximada: %d nomes, %d candidatos novos (%.0f s)" % (len(pend), len(novos), time.time() - t0), flush=True)
        if "--validar" in sys.argv:
            random.seed(11)
            amostra = sorted(random.sample(sorted({x["nome"] for x in js if x["real"] and x.get("qid")}), 400))
            v = busca_aprox(amostra)
            fv, cv, nv = dados_de(sorted({qid(r["item"]) for r in v}))
            json.dump({"busca": v, "fis": fv, "clubes": cv, "nat": nv}, open("etapa4v.json", "w"))
            print("validação: %d linhas" % len(v), flush=True)
    except Parar as e:
        print("PAROU:", e)
        sys.exit(1)


if __name__ == "__main__":
    main()
