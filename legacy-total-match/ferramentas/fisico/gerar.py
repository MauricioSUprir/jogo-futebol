"""Físico real (3/3): casa cada jogador real com o Wikidata (casa.py), aplica os filtros de sanidade e grava
assets/fisico.js (window.TM_FISICO), que o js/data.js lê ao gerar o mundo da edição pro.
Uso: python3 ferramentas/fisico/gerar.py <pasta de trabalho> [--data AAAA-MM-DD]
Também mostra a cobertura (por liga e por regra), a precisão das regras contra os QIDs dos créditos e as distribuições
reais por posição (as que o data.js usa para quem não tem o dado real: FISICO_POS)."""
import json, os, sys, collections, statistics as st, datetime
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from casa import carregar, casar
from escolhe import escolher

H_MIN, H_MAX, M_MIN, M_MAX, IMC_MIN, IMC_MAX = 155, 210, 50, 110, 18, 30
SAIDA = os.path.join(AQUI, "..", "..", "assets", "fisico.js")


def main():
    os.chdir(sys.argv[1])
    data = sys.argv[sys.argv.index("--data") + 1] if "--data" in sys.argv else datetime.date.today().isoformat()
    js, cand, nasc, clubs, fis = carregar()
    # a precisão das regras: os jogadores de QID conhecido, como se não o tivessem
    certo, total = collections.Counter(), collections.Counter()
    nomes_v = {r["nome"] for r in json.load(open("etapa4v.json"))["busca"]} if os.path.exists("etapa4v.json") else set()
    for x in js:
        if not x["real"] or not x.get("qid"):
            continue
        q, como = casar(x, cand, nasc, clubs, fis, aprox=False)
        if q:
            total[como] += 1; certo[como] += q == x["qid"]
        if x["nome"] in nomes_v:
            q, como = casar(x, cand, nasc, clubs, fis, so_aprox=True)
            if q:
                total[como] += 1; certo[como] += q == x["qid"]
    print("precisão das regras (contra os QIDs dos créditos):")
    for k in sorted(total, key=lambda k: -total[k]):
        print("  %-34s %5d de %5d (%.1f%%)" % (k, certo[k], total[k], 100 * certo[k] / total[k]))

    como_ct, filtro = collections.Counter(), collections.Counter()
    saida = collections.defaultdict(dict)
    reais = [x for x in js if x["real"]]
    lin = []
    for x in reais:
        if x.get("qid"):
            q, como = x["qid"], "créditos das fotos"
        else:
            q, como = casar(x, cand, nasc, clubs, fis)
        como_ct[como if q else "sem item: " + como] += 1
        if not q:
            continue
        h, m, _ = escolher(fis.get(q, []))
        if h is not None and not (H_MIN <= h <= H_MAX):
            filtro["altura fora de %d–%d cm" % (H_MIN, H_MAX)] += 1; h = None
        if m is not None and not (M_MIN <= m <= M_MAX):
            filtro["massa fora de %d–%d kg" % (M_MIN, M_MAX)] += 1; m = None
        if h is not None and m is not None and not (IMC_MIN <= m / (h / 100) ** 2 <= IMC_MAX):
            filtro["IMC fora de %d–%d (fica só a altura)" % (IMC_MIN, IMC_MAX)] += 1; m = None
        if h is None and m is None:
            continue
        h = int(round(h)) if h is not None else None
        m = int(round(m)) if m is not None else None
        clube, nome = x["chave"].split("__", 1)
        saida[clube][nome] = (h, m)
        lin.append((x, h, m, q))
    json.dump([{"chave": x["chave"], "liga": x["liga"], "pos2": x["pos2"], "qid": q, "h": h, "m": m} for x, h, m, q in lin],
              open("fisico-real.json", "w"), ensure_ascii=False)

    print("como cada jogador real foi casado:")
    for k, v in como_ct.most_common():
        print("  %-48s %5d" % (k, v))
    print("filtros de sanidade:", dict(filtro))
    nh = sum(1 for _, h, _, _ in lin if h); nm = sum(1 for _, _, m, _ in lin if m)
    print("jogadores reais %d: altura real %d (%.1f%%), massa real %d (%.1f%%)" % (len(reais), nh, 100 * nh / len(reais), nm, 100 * nm / len(reais)))
    tot, ch, cm = collections.Counter(x["liga"] for x in reais), collections.Counter(), collections.Counter()
    for x, h, m, _ in lin:
        ch[x["liga"]] += bool(h); cm[x["liga"]] += bool(m)
    print("por liga (reais, altura, massa):", ", ".join("%s %d/%d/%d" % (l, tot[l], ch[l], cm[l]) for l in sorted(tot, key=lambda l: -ch[l] / tot[l])))

    # as distribuições reais por posição (descontada a liga) e o desvio de cada liga (com encolhimento: n/(n+50))
    g = collections.defaultdict(list)
    for x, h, m, _ in lin:
        if h: g[x["pos2"]].append(h)
    media = {k: st.mean(v) for k, v in g.items()}
    res = collections.defaultdict(list)
    for x, h, m, _ in lin:
        if h: res[x["liga"]].append(h - media[x["pos2"]])
    liga = {l: round(sum(v) / (len(v) + 50), 1) for l, v in sorted(res.items())}
    print("desvio de altura por liga (cm):", json.dumps(liga))
    GR = {"LD": "LD/LE", "LE": "LD/LE", "ME": "ME/MD", "MD": "ME/MD", "PE": "PE/PD", "PD": "PE/PD"}
    gh, gi = collections.defaultdict(list), collections.defaultdict(list)
    for x, h, m, _ in lin:
        k = GR.get(x["pos2"], x["pos2"])
        if h: gh[k].append(h - liga.get(x["liga"], 0))
        if h and m: gi[k].append(m / (h / 100) ** 2)
    print("por posição (altura descontada a liga; IMC): n, média ± dp")
    for k in sorted(gh, key=lambda k: -st.mean(gh[k])):
        print("  %-6s altura %4d %.1f ± %.1f   IMC %4d %.2f ± %.2f" % (k, len(gh[k]), st.mean(gh[k]), st.pstdev(gh[k]), len(gi[k]), st.mean(gi[k]) if gi[k] else 0, st.pstdev(gi[k]) if len(gi[k]) > 1 else 0))

    # o arquivo do TM: uma linha por clube, os jogadores em ordem; "nome:cm:kg" (sem o kg = só a altura; sem o cm = só o peso)
    def val(v): return "" if v is None else str(v)
    linhas = []
    for clube in sorted(saida):
        ent = ",".join("%s:%s%s" % (n, val(h), (":" + val(m)) if m is not None else "") for n, (h, m) in sorted(saida[clube].items()))
        linhas.append('"%s":"%s"' % (clube, ent))
    txt = ("/* Total Match — altura e peso REAIS dos jogadores reais da edição pro (gerado por ferramentas/fisico/gerar.py em %s;\n"
           "   não editar à mão). Fonte: Wikidata (CC0 1.0), propriedades P2048 (altura) e P2067 (massa); como cada jogador foi\n"
           "   achado e a cobertura: ferramentas/fisico/README.md. Chave: \"<liga>-<clube>\" (a da foto, pelo slug) → \"<nome>:<cm>:<kg>\"\n"
           "   separados por vírgula (sem o kg = só a altura real). Lido pelo js/data.js (fisicoReal) ao gerar o mundo. */\n"
           "window.TM_FISICO = {\"v\":1,\"c\":{\n%s\n}};\n") % (data, ",\n".join(linhas))
    with open(SAIDA, "w", encoding="utf-8") as f:
        f.write(txt)
    print("gravado %s: %d bytes, %d clubes, %d jogadores" % (os.path.normpath(SAIDA), len(txt.encode()), len(saida), sum(len(v) for v in saida.values())))


if __name__ == "__main__":
    main()
