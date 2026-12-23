"""O AUTOR das imagens do Wikimedia Commons e a linha de crédito do assets/CREDITOS-imagens.md. Sem rede.

A API do Commons (prop=imageinfo&iiprop=extmetadata) devolve o autor em HTML ("Artist"). Tirar só as tags deixava, nas páginas com
o modelo Creator, a folha de estilos dele no lugar do nome (".mw-parser-output …": 65 linhas até 12/2026) e, nas de autor
desconhecido, o texto repetido ("Unknown authorUnknown author"). `autor()` lê o nome de dentro do modelo.

  autor(artist_html, credito_html="", usuario="") -> str       o nome limpo, até 120 letras, sem " — " (o separador da linha)
  linha(arquivo, o_que, autor, licenca, titulo, extras=())     a linha pronta
  LIVRE                                                        as licenças aceitas (as mesmas do ferramentas/testar-creditos.mjs)
"""
import html
import re
import urllib.parse

LIVRE = re.compile(r"^(CC0|CC BY(-SA)? [0-9]\.[0-9]( [a-zA-Z]{2})?|Public domain|PDM-owner|GFDL( 1\.[0-9])?|Attribution|Copyrighted free use)$")
DESCONHECIDO = "autor desconhecido"


def _texto(h):
    h = re.sub(r"<(style|script)\b.*?</\1\s*>", " ", h or "", flags=re.S | re.I)
    h = re.sub(r"<span[^>]*display:\s*none[^>]*>.*?</span>", " ", h, flags=re.S | re.I)
    t = html.unescape(re.sub(r"<[^>]+>", " ", h))
    t = re.sub(r"\.mw-parser-output[^}]*}", " ", t)
    return re.sub(r"\s+([,;:.)])", r"\1", re.sub(r"\s+", " ", t)).strip(" \t\n\r;,·|")


def autor(artist_html, credito_html="", usuario=""):
    """o nome do autor como a página do arquivo o dá"""
    m = re.search(r'<(\w+)[^>]*\bid="creator"[^>]*>(.*?)</\1>', artist_html or "", flags=re.S | re.I)
    t = _texto(m.group(2)) if m else ""
    t = t or _texto(artist_html)
    if re.fullmatch(r"(unknown( author)?|unknown photographer|desconhecido|anonymous|n/?a|-|\?)( \1)?", t, re.I) or re.fullmatch(r"(Unknown author ?)+", t, re.I):
        t = DESCONHECIDO
    t = re.sub(r"\s*[.;,]?\s*(This (file|work|image|photo) is licensed|Licensed under|Lizenz|Permission is|Feel free to)\b.*$", "", t, flags=re.I)
    m = re.fullmatch(r"https?://(?:www\.)?([^/\s]+)(/\S*)?", t)
    if m:                                               # só o endereço no lugar do nome: a conta ou o site
        c = [x for x in (m.group(2) or "").split("/") if x and x not in ("photos", "people", "c", "channel", "user")]
        onde = "Flickr" if "flickr" in m.group(1) else "YouTube" if "youtube" in m.group(1) else ""
        t = "%s (conta do %s)" % (c[0].lstrip("@"), onde) if onde and c else m.group(1)
    if not t:
        c = _texto(credito_html)
        t = c if c and not re.search(r"own work|obra pr[oó]pria|https?:|licen[cs]e", c, re.I) and len(c) <= 80 else ""
    if not t:
        t = "enviada ao Commons por %s" % usuario if usuario else DESCONHECIDO
    t = re.sub(r"\s+[—–]\s+", " - ", t)
    if len(t) > 120:                                    # corta numa palavra inteira
        t = t[:119].rsplit(" ", 1)[0].rstrip(" ,;:(-") + "…"
    return t


def pagina(titulo):
    """o endereço da página do arquivo no Commons, sem parênteses soltos nem espaços"""
    return "https://commons.wikimedia.org/wiki/File:" + urllib.parse.quote(titulo.replace(" ", "_"), safe="-_.~,!*'()")


def linha(arquivo, o_que, quem, licenca, titulo, extras=()):
    assert LIVRE.match(licenca), "licença não livre: %r (%s)" % (licenca, titulo)
    return " — ".join(["- `%s` (%s)" % (arquivo, o_que), quem, licenca, pagina(titulo), *extras])


if __name__ == "__main__":                              # as formas que já apareceram (python3 creditos.py)
    casos = [('<a href="//x">John <b>Doe</b></a>', "John Doe"),
             ('<style data-mw="x">.mw-parser-output .c{color:red}</style><div class="fn"><span id="creator"><bdi><a href="x">Real Name</a></bdi></span></div> (1950–)', "Real Name"),
             ("Unknown authorUnknown author", DESCONHECIDO), ('<span class="fn"><span title="x">Unknown author</span></span><span style="display: none;">Unknown author</span>', DESCONHECIDO),
             ("https://www.flickr.com/photos/fulano/", "fulano (conta do Flickr)"), ("http://www.oufc.co.uk/", "oufc.co.uk"),
             ("Fulano de Tal . This file is licensed under the Creative Commons Attribution 4.0", "Fulano de Tal"), ("A — B", "A - B"), ("", "enviada ao Commons por Fulano")]
    for h, quer in casos:
        assert autor(h, "", "Fulano") == quer, (h, autor(h, "", "Fulano"), quer)
    print("creditos.py: %d casos certos" % len(casos))
