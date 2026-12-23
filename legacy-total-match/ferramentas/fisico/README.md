# O físico real dos jogadores (altura e peso)

Pedido do dono (30/11): "o físico dos jogadores tem que ser mais real, e baseado na real e parecido". Esta pasta gera o
`assets/fisico.js` (a altura e o peso REAIS dos jogadores reais da edição pro), que o `js/data.js` lê ao gerar o mundo.
Quem não tem o dado real sorteia pela distribuição real da posição (`js/data.js`, `FISICO_POS` e `FISICO_LIGA`). O 3D
recebe os dois no pedido (`js/tm3d.js aparencia`: `look.height` = altura/100, `look.build` = (IMC − 20)/6).

## Fonte

**Wikidata** (CC0 1.0), pelo SPARQL público (`query.wikidata.org`): altura (P2048), massa (P2067), nascimento (P569),
clubes (P54), nacionalidade (P27) e "ocupação: jogador de futebol" (P106 = Q937857). Fica a declaração de rank
preferido; sem ela, a mediana das normais (as depreciadas nunca). Unidades: cm, m, pé e polegada; kg e libra (o valor
normalizado do Wikidata quando existe). Os QIDs que os créditos das fotos já conferiram (`assets/CREDITOS-imagens.md`)
entram direto.

Fora (30/11): a API da Wikipedia (as fichas dos artigos) responde 429 a esta máquina — não insistimos; o Transfermarkt não
(termos de uso).

## Como refazer (quando os elencos do `PRO_SQUADS` mudarem: o `testar-fisico.mjs` F2 acusa as entradas órfãs)

```bash
cd legacy-total-match
node ferramentas/fisico/listar.mjs <pasta de trabalho>              # os jogadores reais do mundo pro + os QIDs dos créditos
python3 ferramentas/fisico/buscar.py <pasta de trabalho> --validar  # o Wikidata (~20 min da 1ª vez; as respostas ficam em <pasta>/bruto)
python3 ferramentas/fisico/gerar.py <pasta de trabalho>             # grava assets/fisico.js e mostra cobertura e precisão
node ferramentas/testar-fisico.mjs --gravar-mundo                   # a referência do mundo (F6), que mudou de propósito
node ferramentas/testar-fisico.mjs                                  # o teste
```

Toda mudança de propósito no mundo do TM (um jogador corrigido no `PRO_SQUADS`, este arquivo refeito) regrava a referência
`ferramentas/dados/mundo-ref.json` com o `--gravar-mundo`, que diz as ligas que mudaram: contar no PR. Dois PRs que mexem no
mundo: regravar de novo depois da junção.

O `buscar.py` faz lotes (150 nomes, 400 itens, 25 buscas) com 1,5 s entre eles, User-Agent genérico (nenhum nome nem
e-mail de ninguém) e PARA no 403/407/429, sem repetir. As respostas ficam em cache: rodar de novo não baixa outra vez.

## Como cada jogador é achado (`casa.py`)

1. **O QID dos créditos das fotos** (4 963 jogadores): a identidade já conferida.
2. **A busca exata por nome**: rótulo ou apelido igual ao nome do TM, em 8 línguas, só entre jogadores de futebol. Entre os
   candidatos, decide (a idade do TM bate com o nascimento em 1º/10/2026 — ~93% dos QIDs dos créditos com diferença 0):
   - idade ±1 ano **e** o clube (todas as palavras do nome do clube do TM num clube do candidato) → um só;
   - idade ±1 e metade das palavras do clube → um só;
   - idade ±1, nome de 2+ palavras, nenhum outro homônimo a até 3 anos da idade (com ou sem a nacionalidade batendo);
   - o mesmo nome no mesmo clube, até 3 anos de diferença (a idade do TM às vezes não é a real), um só candidato assim;
   - itens duplicados da mesma pessoa (o mesmo nascimento) contam como um.
3. **A busca aproximada** (o serviço de busca do Wikidata: hífen, acento, transliteração) para quem não foi achado,
   mais estrita: idade ±1 e o clube, ou idade ±1 e a nacionalidade com o nome de 2+ palavras e um só candidato perto.

**Precisão medida** (as regras aplicadas aos jogadores de QID conhecido, como se não o tivessem; `gerar.py`):

| regra | certos |
|---|---|
| nome + idade + clube | 2 021 de 2 022 (99,95%) |
| nome + idade + clube parcial | 72 de 72 |
| nome + idade + nacionalidade | 2 246 de 2 251 (99,8%) |
| nome + idade (único) | 213 de 215 (99,1%) |
| nome + clube (idade diferente) | 9 de 9 |
| aproximado + idade + clube | 161 de 161 |
| aproximado + idade + nacionalidade | 193 de 194 (99,5%) |

Os erros são homônimos da mesma idade (Bruno Duarte, Julio González, João Pedro): no pior caso, a altura de outro
jogador da mesma idade.

**Filtros de sanidade**: altura 155–210 cm (3 fora), massa 50–110 kg (3 fora), IMC 18–30 (7 fora: fica só a altura).

## Cobertura (30/11)

15 884 jogadores reais (o `PRO_SQUADS`); 11 440 casados com um item; **altura real 8 602 (54,2%)**, **peso real 2 354
(14,8%)** — o Wikidata tem a massa de bem menos jogadores que a altura. Por liga (reais / altura / peso):

en 563/530/175 · it 564/482/144 · es 540/449/150 · de 528/420/122 · en2 702/497/87 · fr 489/345/89 · rus 463/308/74 ·
ar 591/387/122 · nl 498/318/69 · us 583/370/93 · tr 523/320/90 · mx 480/292/61 · br 640/383/144 · es2 553/321/77 ·
pt 531/295/47 · be 552/304/35 · de2 508/269/52 · ch 355/176/47 · it2 597/291/77 · uy 449/205/60 · ru 452/195/68 ·
fr2 493/212/38 · jp 675/267/141 · sa 603/228/80 · py 331/117/30 · br2 667/202/58 · co 619/179/54 · ec 405/104/29 ·
ma 392/66/14 · br3 538/70/27

A edição pública não usa o arquivo (os jogadores dela são fictícios).

## O arquivo (`assets/fisico.js`)

`window.TM_FISICO = {"v":1,"c":{"<liga>-<clube>":"<nome>:<cm>:<kg>,..."}}` — a chave do clube e o nome pelo MESMO slug das
fotos (`placeholders.js stadSlug`), uma linha por clube; sem o kg = só a altura real. 174 KB (76 KB com gzip), carregado
em toda abertura do TM logo depois do `photo-index.js` (o `data.js` só o lê ao gerar o mundo).

## Quem não tem o dado real: a distribuição da posição (`js/data.js`)

A altura normal (média ± dp, mais o desvio da liga) e o IMC normal da posição, medidos nos jogadores reais do arquivo (a
altura descontado o desvio da liga; o desvio da liga com encolhimento n/(n+50)):

| posição | altura (cm) | IMC |
|---|---|---|
| GOL | 189,4 ± 4,5 | 23,0 ± 1,5 |
| ZAG | 186,8 ± 4,5 | 22,8 ± 1,4 |
| CA | 183,5 ± 6,0 | 22,8 ± 1,5 |
| VOL | 181,0 ± 5,7 | 22,5 ± 1,4 |
| MC | 179,0 ± 5,6 | 22,5 ± 1,3 |
| LD/LE | 178,7 ± 5,1 | 22,6 ± 1,3 |
| SA | 178,0 ± 5,6 | 22,4 ± 1,3 |
| MEI | 177,4 ± 5,9 | 22,5 ± 1,5 |
| ME/MD | 177,0 ± 5,3 | 22,4 ± 1,3 |
| PE/PD | 176,5 ± 5,7 | 22,6 ± 1,4 |

Desvio por liga (cm): it +2,5 · de/de2 +1,8 · en +1,7 · en2/it2 +1,0 · pt +0,9 · be/nl/tr +0,8 · rus +0,6 · ch +0,2 ·
es/es2 0 · fr −0,1 · fr2/ru −0,2 · ma −0,3 · us −0,6 · sa −1,0 · br/br3 −1,2 · br2 −1,3 · ec −1,5 · uy −1,9 ·
ar/py −2,1 · co −2,2 · jp −2,5 · mx −3,1.

As médias batem com a literatura:
- CIES Football Observatory, Monthly Report 22 (2017; 31 ligas da UEFA, 2009–2016, 3 762 goleiros e 28 199 de linha):
  goleiros 188,8 cm, meias 179,1 — https://football-observatory.com/IMG/sites/mr/mr22/en/
- CIES Football Observatory, Monthly Report 79 (2022; 12 281 jogadores): goleiros 189,95 cm, meias ofensivos 177,75 —
  https://football-observatory.com/IMG/sites/mr/mr79/en/
- Bongiovanni et al. 2023, *J Funct Morphol Kinesiol* 8(2):80 (Serie A e B, n = 506): GK 189,2 ± 3,5; CB 188,0 ± 3,5;
  FB 181,6 ± 4,0; MID 179,9 ± 4,8; AM 181,8 ± 4,8; SS 177,5 ± 5,1; ES 179,3 ± 5,4; CF 187,7 ± 4,7 —
  https://pmc.ncbi.nlm.nih.gov/articles/PMC10299074/ (a Serie A é das ligas mais altas: +2,5 cm aqui)
- Bloomfield et al. 2005, *J Sports Med Phys Fitness* 45:58–67 (2 085 jogadores das 4 ligas grandes, 2001–02): IMC
  22,8–23,2 ± 1,1 por liga — https://vuir.vu.edu.au/8119/

A conta usa os MESMOS dois sorteios do rng do mundo que o sorteio de antes (`R.int(rng, 168, 196)` e
`R.int(rng, 62, 92)`): o 1º vira a altura pela inversa da normal, o 2º o IMC; o peso = IMC × altura² (52–105 kg). O resto
do mundo (atributos, idades, nomes, o leilão) sai igual, número por número — o `testar-fisico.mjs` F6
confere, e também que o mundo inteiro é o da referência gravada (só muda de propósito).
