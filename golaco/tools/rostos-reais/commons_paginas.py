# O que o fotos_html.py e o fotos_candidatas.py leem das PÁGINAS do Wikidata e do Commons (01/12):
#   - entidade_html: a entidade do Wikidata pela página https://www.wikidata.org/wiki/Qnnn, no formato do Special:EntityData
#     (só o que a busca usa: o rótulo, P18, P373, P1477, P106, P641). O Special:EntityData passou a dar 429 daqui; a página
#     da entidade responde. A categoria (P373) vem como link ou, desde ~02/12, como texto.
#   - autor_da_celula: o autor da célula "Author" da página do arquivo. Com o modelo Creator, o nome dele (o id="creator");
#     sem tirar o <style> que o modelo põe dentro da célula, o crédito virava o CSS (".mw-parser-output .commons-creator-table…":
#     o Vitinho e o Vitor Bueno nos créditos dos rostos até 01/12).
import re, html, urllib.parse


def autor_da_celula(c):
    mc = re.search(r'id="creator"[^>]*>(.*?)</span>', c, re.S)
    if mc: c = mc.group(1)
    c = re.sub(r'<style[^>]*>.*?</style>', '', c, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', c))).strip()[:120]


def entidade_html(s, q):
    lab = re.search(r'class="wikibase-title-label">([^<]*)<', s)
    claims = {}
    for m in re.finditer(r'data-property-id="(P\d+)"', s):
        p = m.group(1)
        if p in claims or p not in ('P18', 'P373', 'P1477', 'P106', 'P641'): continue
        fim = s.find('data-property-id="', m.end()); b = s[m.end():fim if fim > 0 else len(s)]
        if p == 'P18':
            vals = [urllib.parse.unquote(html.unescape(f)).replace('_', ' ')
                    for f in dict.fromkeys(re.findall(r'href="https://commons\.wikimedia\.org/wiki/File:([^"#?]+)"', b))]
        elif p == 'P373':
            vals = [urllib.parse.unquote(html.unescape(v)).replace('_', ' ')
                    for v in dict.fromkeys(re.findall(r'href="https://commons\.wikimedia\.org/wiki/Category:([^"#?]+)"', b))]
            # (11/12) a página passou a mostrar a categoria como TEXTO, sem o link: sem isto a busca inteira não lia a categoria
            # de ninguém (0 de 315 na Premier League de 02/12)
            vals = vals or [re.sub(r'\s+', ' ', html.unescape(v)).strip() for v in dict.fromkeys(
                re.findall(r'wikibase-snakview-variation-valuesnak">([^<]+)<', b)) if v.strip()]
        elif p == 'P1477':
            vals = [{'text': html.unescape(t)} for t in re.findall(r'class="(?:wikibase|wb)-monolingualtext-value"[^>]*>([^<]*)<', b)]
        else:
            vals = [{'id': x} for x in dict.fromkeys(re.findall(r'href="/wiki/(Q\d+)"', b))]
        claims[p] = [{'mainsnak': {'datavalue': {'value': v}}} for v in vals if v]
    return {'entities': {q: {'labels': {'en': {'value': html.unescape(lab.group(1)) if lab else ''}}, 'claims': claims}}}
