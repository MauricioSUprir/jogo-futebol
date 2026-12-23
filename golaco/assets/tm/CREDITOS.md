# Total Match no GOLAÇO (?tm)

Arquivos usados só no modo `?tm` (css/tm.css, js/tm-cara.js); sem `?tm` nada daqui é baixado, menos as fontes da pausa (a Inter TM
400/600/800 e a TM Cond, sob demanda) e o que a tela antes do jogo e a escalação usam.

- `logo.png` e `simbolo.png`: a logo do Total Match (`legacy-total-match/assets/logo.png`, do dono), recortada sem a margem
  (480 px com o "TOTAL MATCH"; 200 px só o "TM").
- `logo.webp` e `simbolo.webp` (item 136): os mesmos dois em WebP sem perda, o mesmo tamanho em px, com o ruído de ±1–2 do branco e
  do verde opacos tirado (o alfa e as bordas suavizadas iguais; ≤ 2/255 na tela): 114 → 32 KB e 21 → 7 KB. Feitos por
  `tools/marca-tm-webp.py` a partir dos PNGs, que ficam de reserva (o `css/tm.css` pelo `image-set()` e o
  `js/render/identidade-pagina.js` se o WebP não carregar). Mudou o PNG? Rodar o script de novo.
- `fontes/inter-var.woff2` (item 152): Inter variável, o eixo do peso (100–900), subconjunto latin (SIL Open Font License 1.1,
  `fontes/LICENCA-Inter-OFL.txt`), do pacote `@fontsource-variable/inter@5.2.5` (`files/inter-latin-wght-normal.woff2`, sem mudança).
  É a mesma versão (4.001) dos 5 arquivos do Total Match (`legacy-total-match/assets/fontes/inter-{400..900}.woff2`) que ficavam
  aqui: as mesmas larguras e os mesmos contornos a ≤ 1/2048 do corpo, 47 KB no lugar de 118.
- `fontes/tmcond-600-latin(-ext).woff2` e `fontes/tmcond-800-latin(-ext).woff2`: Barlow Condensed SemiBold (600) e ExtraBold
  (800), de Jeremy Tribby (SIL Open Font License 1.1, `fontes/OFL-barlow-condensed.txt`), baixadas da API css2 do Google Fonts
  (`fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;800`, subconjuntos latin e latin-ext, sem mudança; o 800 é o
  mesmo arquivo do Total Match, `legacy-total-match/assets/fontes/barlow-condensed-*`). No jogo a família se chama "TM Cond"
  (`css/estilo.css`, o `--f-disp` do item 125: títulos, itens de menu, números, nomes e siglas). A 800 entrou com a escalação do
  pré-jogo (item 29) e a 600 com o sistema tipográfico do item 125; elas valem também sem `?tm` (baixam sob demanda, fora do
  download inicial: `tools/teste-carga.mjs`).
