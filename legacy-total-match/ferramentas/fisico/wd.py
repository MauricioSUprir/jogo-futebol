"""Físico real: consultas ao Wikidata (SPARQL em query.wikidata.org), com cache em disco (<trabalho>/bruto), pausa entre
lotes e PARADA em 403/407/429 (nunca repete em laço). User-Agent genérico, sem nome nem e-mail de ninguém."""
import json, os, time, hashlib, urllib.request, urllib.parse, urllib.error

UA = "TotalMatchDados/1.0 (ferramenta de dados de jogo; consulta em lotes)"
PAUSA = 1.5
_ultima = [0.0]


class Parar(Exception):
    pass


def sparql(q, nome=None):
    """Roda a consulta (ou lê do cache, pela soma do texto). A pasta 'bruto' fica no diretório atual (o de trabalho)."""
    os.makedirs("bruto", exist_ok=True)
    h = hashlib.sha1(q.encode()).hexdigest()[:16]
    arq = os.path.join("bruto", (nome or "q") + "-" + h + ".json")
    if os.path.exists(arq):
        with open(arq) as f:
            return json.load(f)
    espera = PAUSA - (time.time() - _ultima[0])
    if espera > 0:
        time.sleep(espera)
    dados = urllib.parse.urlencode({"query": q}).encode()
    req = urllib.request.Request("https://query.wikidata.org/sparql", data=dados, headers={
        "User-Agent": UA, "Accept": "application/sparql-results+json",
        "Content-Type": "application/x-www-form-urlencoded"})
    corpo = None
    for tentativa in range(3):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                corpo = json.load(r)
            break
        except urllib.error.HTTPError as e:
            _ultima[0] = time.time()
            if e.code in (403, 407, 429):
                raise Parar("HTTP %d (Retry-After %s): parando, sem repetir" % (e.code, e.headers.get("Retry-After")))
            if tentativa == 2:
                raise
            time.sleep(10 * (tentativa + 1))
        except (urllib.error.URLError, TimeoutError):
            _ultima[0] = time.time()
            if tentativa == 2:
                raise
            time.sleep(10 * (tentativa + 1))
    _ultima[0] = time.time()
    with open(arq, "w") as f:
        json.dump(corpo, f)
    return corpo


def linhas(corpo):
    return [{k: v["value"] for k, v in b.items()} for b in corpo["results"]["bindings"]]


def qid(uri):
    return uri.rsplit("/", 1)[-1]
