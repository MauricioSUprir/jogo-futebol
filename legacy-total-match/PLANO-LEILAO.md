# Modo Leilão do Total Match — plano

Pedido do dono, 14/11/2026: "consegue criar um modo de leilão? com os jogadores da liga escolhida?". As respostas dele:

| Pergunta | Resposta |
|---|---|
| Quem disputa | Amigos, online |
| O que vem depois do leilão | Leilão e mata-mata. Na tela antes do jogo cada um escolhe Jogar ou Simular |
| Como são os lances | Cada um dá os seus lances: +1, +5, +10 ou Tudo. Todos começam com R$ 100 (dinheiro do jogo) |
| Quando | Agora, no branch `claude/leilao` |

Base: as 7 fotos de modelo (prints de um site de terceiros; o pedido fala em 8, chegaram 7, e nenhuma mostra as abas
Escalação e Campeonato), os relatórios dos leitores do código, a pesquisa e duas críticas adversariais (sincronia e
segurança; produto e código), conferidas no código (commit e41aa791) e aplicadas. O que mudou com elas está na seção 8.
Todo caminho de arquivo é relativo a `legacy-total-match/`, a não ser que diga outra coisa.

As fotos dão a MECÂNICA e o fluxo. Nada do site de referência entra: nem o nome, nem a arte (a nota de R$ 100 com o
bicho), nem o amarelo, nem os nomes dos bots (técnicos reais), nem o banner de doação/Pix, nem a sala pública.

---

## 0. Resumo para o dono

**O que você vai ter:**

1. Em **Mais modos**, o atalho **Leilão** (ícone de martelo).
2. Você cria uma **sala privada** e manda o convite (código ou link). Quem entra pede, e **você aceita**. Sem chat,
   sem sala pública, sem desconhecidos.
3. Na sala você escolhe a liga, o formato (mata-mata, pontos corridos ou os dois), de 2 a 8 técnicos, os bots de
   treino e a sua formação. O time é de **11 em campo** (o 5 em campo fica para depois, jogável: decisão 3).
4. Cada técnico entra com **R$ 100** (dinheiro do jogo) e um clube com escudo desenhado. Vão a leilão os melhores da
   liga **por posição**: tem goleiro para todo mundo.
5. Cada jogador fica **10 s** no martelo. Botões **+1, +5, +10, Tudo** e outro valor; dá para **passar**. O **Tudo**
   guarda R$ 1 para cada vaga que falta e pede um 2º toque para confirmar.
6. Lance nos últimos segundos devolve o relógio a 8 s. Quando todos passam, o lote fecha na hora.
7. Depois, a **escalação** no campinho e o **campeonato**.
8. Em cada jogo seu, um botão **Jogar**, como em todo jogo do TM: abre a **tela antes do jogo** do 3D, com **Jogar
   partida** ou **Simular partida**. Contra um amigo, a mesma tela no Online 3D, com o "Simular partida" novo ao lado
   do "Pronto" (decisão 7).
9. Todos veem o mesmo resultado: ele é gravado uma vez e ninguém calcula de novo. Ninguém joga de novo até ganhar.
10. Dá para **treinar sozinho contra bots** (o 1º PR).

**A ordem e as horas** (detalhe na seção 5):

| PR | O que chega | Horas | Somadas |
|---|---|---|---|
| 1 | O leilão inteiro contra os bots, num aparelho, e a escalação | ~28 | 28 |
| 2 | **Com os amigos online:** a sala privada, o saguão e o leilão ao vivo | ~28 | 56 |
| 3 | O campeonato (os 3 formatos), no treino e online, com os jogos simulados | ~20 | 76 |
| 4 | Os seus jogos contra bots em **3D** (Jogar/Simular na tela antes do jogo) | ~10 | 86 |
| 5 | Você contra um amigo em **3D ao vivo** | ~17 | 103 |
| 6 | Notas escondidas ("leilão no olho") | ~8 | 111 |

**Estimativa:** ~111 h; conte com 110–125 h. Cada merge que mexe em `legacy-total-match/` também roda a bateria do
GOLAÇO no deploy (~25 min).

**Decisões que dependem de você:** seção 7 (cada uma com a recomendada). As novas desta revisão são a 3 (sem 5 em campo
na v1), a 6 (quem some passa, sem piloto que gasta), a 7 (Jogar/Simular na tela antes do jogo também contra amigo), a
15 (o 3D fechado no meio = W.O.) e a 16 (você aceita quem entra).

---

## 1. As regras do modo

### 1.1 A sala

- **Só privada.** Entra quem tem o código (6 letras) ou o link `?leilao=CÓDIGO` **e é aceito pelo dono da sala**
  (como o aceitar/recusar do Online 3D). Sem chat, sem lista de salas.
- **O nome** de cada um é o do perfil do TM (`TM.net.me.name`); o número `#1234-5678` desempata nomes iguais.
- **O dono da sala** aceita ou recusa os pedidos, muda a configuração no saguão (isso zera os "Pronto"), tira alguém
  antes de começar e começa o leilão. Depois do Começar ninguém novo entra; o dono só pode **passar o clube** de quem
  trocou de aparelho ou limpou os dados para o pedido de entrada dessa pessoa.
- **Técnicos:** de 2 a 8 vagas, contando os bots; dá para começar com dois. A sala só com você e bots é o **Treino**.
- **Pronto:** cada pessoa marca "Pronto"; a barra mostra "X de N prontos. Falta confirmar: …". O Começar só passa com
  todas prontas (conferido na mesma transação).
- **Edição:** a sala usa a do dono (pública ou pro). Quem entra na pública troca sozinho, como no Ultimate; na pro, só
  quem destrancou a chave (`TM.storage.suUnlocked()`).
- **Versão:** a sala grava `regras` (uma constante do `leilao.js` que só muda quando a regra muda) e a versão do TM
  (só para avisar). Na 1ª entrada vale edição + `regras`. Quem já é da sala sempre volta, mesmo depois de um deploy;
  com `regras` diferentes, fica só olhando, com o aviso para atualizar a página.
- **Fair play:** a entrada passa por `TM.fairplay.gate`, como no Online 3D.
- **Sem Total Coins** e sem dinheiro de verdade: a tela diz "dinheiro do jogo".
- **Limpeza:** a sala some quando o dono a encerra, depois de 30 min parada no saguão ou de 24 h sem atividade (o prazo
  é conferido pela hora do servidor, seção 3.3). "Minhas salas" lista as salas em que você está.

### 1.2 A liga e os lotes

**Fonte:** os clubes da liga no **mundo-base** da edição em uso: `TM.data.mundoBase()` (o `generateWorld` de
`data.js` sem o `applyCustomClub` e sem o `applyEdits`, fora do cache). Assim o leilão da mesma liga tem os mesmos
jogadores em todo aparelho, sem o Editor nem o clube criado ou o Viverde de uma carreira. Fica de fora clube ou jogador
`especial`. (Se o `mundoBase` passar de 1 s no celular, a reserva é a Criar sala recusar a liga com edições.)

**Quantos lotes:** 20 por técnico (T = técnicos, contando os bots): 40 com 2, 80 com 4, 160 com 8 (dono, 15/11: "para
sobrar mais opção na hora de montar o time"; eram 13, como nas fotos: 52 com 4, 104 com 8). `LOTES_POR_TEC` no
`leilao.js`; as salas criadas antes (regras 1 e 2) seguem com 13 (`lotesPorTec(regras)`; detalhes no §8, "Lotes por
técnico (15/11)").

**Por posição (cota)**, pela posição principal (`pos`), medida nas 30 ligas e nas duas edições (só pela nota, os 52
melhores da Série B pro têm 0 goleiros). Goleiros e atacantes na proporção das fotos (1,5 e 2,5 de cada 13 lotes), com
n = lotes por técnico × T:

| Goleiros | Defensores | Meias | Atacantes |
|---|---|---|---|
| ⌈3n/26⌉ (⌈30T/13⌉ com 20) | (n − GK − FW)/2, a sobra ímpar no DF | o restante | ⌈5n/26⌉ (⌈50T/13⌉ com 20) |

Exemplo com 4: 10 GK, 27 DF, 27 MF e 16 FW = 80 (com 13 por técnico: 6, 18, 18 e 10 = 52). Dentro do grupo, os
melhores por `overall`, desempate pelo `id`. A cota nunca come a reserva de `fora` (1 GK, 5 DF, 5 MF e 4 FW por técnico:
o máximo de cada grupo numa formação), para qualquer time completar os 11 de graça no fim, compre o que comprar; o que
falta num grupo vai para os outros e, sem folga, a liga fica com menos lotes: só a Liga Suíça A e a Liga Paraguai A da
edição pública (240 jogadores), com 135 lotes com 7 técnicos e 120 com 8.

**Ordem:** sorteio pela semente da sala, em blocos de T com posições e faixas de nota variadas; o 1º goleiro nos
primeiros 20% e nenhum no último bloco. A lista **"Próximos lotes"** (recolhível) mostra os 5 seguintes a todos.

**Retrato do lote** (gravado uma vez; ninguém lê o jogador no próprio `TM.data` para calcular nada): `id`, nome, `pos`,
`pos2`, os **grupos** (`pos` + `playerVersa`), `overall`, `attrs`, `nationId`, `clubId`, `homeClubId` (a foto depois
de transferência, `placeholders.js`), `number`, `height`, `weight`. A altura não aparece na carta (é inventada no TM).

### 1.3 O lote e o lance

| Regra | Valor |
|---|---|
| Saldo inicial | R$ 100 |
| Preço inicial | sem lance; o 1º vale ≥ R$ 1 |
| Pausa entre lotes | 1,5 s ("Vendido para X por R$ Y", botões desligados) |
| Relógio do lote | 10 s |
| Lance com menos de 8 s faltando | o relógio volta a 8 s |
| Repescagem | 6 s por lote |
| Máximo de um lance | saldo − R$ 1 × (vagas que faltam − 1) |
| Botões | +1, +5, +10 (sobre o valor VISTO), **Tudo R$ X** (2 toques: o 1º vira "Confirmar R$ X" por 2 s), outro valor, Dar lance, Passar |

- **Quem pode dar lance:** tem vaga, não passou neste lote, não lidera, tem máximo ≥ valor + 1 e o jogador **cabe**: o
  time com ele ainda encaixa em alguma das 6 formações, cada jogador numa vaga de um dos SEUS grupos (emparelhamento:
  no máximo 11 × 6, barato). Um MEI/ATA cabe como meia ou atacante, como no resto do TM (`playerVersa`, sem perda).
  Toda formação tem 1 goleiro: ninguém compra dois.
- **Botão que não pode:** apagado com o motivo ("acima do seu máximo R$ 90", "você já tem goleiro").
- **Passar** vale só para aquele lote. **Quem não pode** (completo, sem vaga que sirva, sem dinheiro) conta como
  "passou" e aparece "não pode".
- **Fecha antes da hora** quando todos, menos o líder, passaram ou não podem. **Lote que ninguém pode comprar** é
  pulado na hora.
- **Lote sem lance** vai para a **repescagem** no fim (abre a R$ 1 com 6 s); sem lance de novo, sai.
- **O leilão acaba** quando todos completaram ou acabaram os lotes e a repescagem.
- **Quem ainda tem vaga no fim** completa **de graça** com os melhores de FORA dos lotes que cabem; ordem fixa (quem
  tem menos jogadores, depois o técnico). São piores que os dos lotes: não compensa deixar de comprar.
- **Sobra de dinheiro** não vale nada no campeonato.

### 1.4 Quem some e quem sai

| Momento | O que acontece |
|---|---|
| Leilão: a pessoa some (sem batimento por 10 s, aba escondida, queda) | **Passa sozinha** em cada lote (qualquer aparelho grava o passe); não gasta nada; aparece "ausente". Volta ao controle quando volta. O que faltar completa de graça no fim |
| Leilão: "Sair da sala" | Confirma; o clube passa até o fim |
| Trocou de aparelho ou limpou os dados (conta nova) | O dono passa o clube para o pedido de entrada dela |
| Todas as pessoas saíram | O leilão para; quem voltar faz andar de onde parou (os bots são funções puras) |
| Campeonato: ausente | Os jogos dela esperam: o prazo só corre com alguém do jogo presente. O dono tem "Simular os pendentes" |
| 3D contra bot que fica sem resultado (fechou o app no meio) | **W.O. de quem reservou** (decisão 15). O 3D que nem chegou a abrir = simulado |
| Online 3D: sai no meio | W.O. de 3 × 0 e `TM.fairplay.recordAbandon()`, como no Online 3D; quem fica grava |
| Online 3D: a ligação não sobe, dessincroniza ou acaba sem resultado | "Tentar de novo" uma vez; depois, simulado com a semente |

### 1.5 Formação

- As 6 das fotos, que já existem em `TM.comp.FORMATIONS` (`competitions.js:140`): 4-4-2, 4-3-3, 3-5-2, 3-4-3, 5-4-1
  (Retranca) e 4-2-4 (Tudo ou nada).
- **A vaga aceita os grupos do jogador** (`pos` e `playerVersa`). A função dentro do grupo (`pos2`) custa −1/−2 no
  `adjustForSlot` (`specificPenalty`): a carta e o campinho mostram "−1"/"−2" e "fora de posição".
- **Durante o leilão:** a formação escolhida é a preferência; se a compra não cabe mais nela, muda sozinha para a que
  cabe e mais se parece, com aviso. **Durante os jogos:** muda antes de cada partida.
- **Sem reservas:** o elenco são os 11. Cartões não passam de um jogo para o outro e a **lesão fica desligada** no
  leilão (opção nova do motor, `semLesao`; sem ela, ~22% dos jogos teriam um time com um a menos: decisão 12).
- No 3D, 3-4-3 e 5-4-1 viram 3-5-2 e 4-2-4 vira 4-4-2 (`tm3d.js FORM_3D`): a Retranca e o Tudo ou nada ficam
  aproximadas no 3D.

### 1.6 Overall à mostra ou escondido

- **À mostra** (padrão): a carta inteira.
- **Escondido** (só no PR 6): a carta neutra (sem a nota, a cor da raridade, a barra e os atributos); os bots usam a
  "nota percebida" (nota ± 3); no 3D somem a nota, os números da carta e o GERAL. Quem abrir o console vê as notas
  (aceitável entre amigos). Falta saber do dono quando as notas aparecem (decisão 13). Feito no PR 6 (§8, "Durante o PR 6"):
  as notas aparecem só no fim do campeonato, com quem comprou melhor.

### 1.7 Os formatos e as partidas

| Formato | Como é | Rodadas com 4 (com 8) |
|---|---|---|
| Mata-mata (padrão) | Jogo único. Empate = prorrogação com **gol de ouro** (91'–120', o 1º gol acaba); seguindo empatado, pênaltis | 2 (3) |
| Pontos corridos | Turno e returno, 3/1/0. Desempate: pontos, saldo, gols pró, confronto direto, sorteio pela semente, técnico | 6 (14) |
| Pontos corridos + mata-mata | Turno único; até 4 técnicos, os 2 primeiros fazem a final; de 5 a 8, os 4 primeiros (1º × 4º, 2º × 3º) | 4 (9) |

- Mata-mata com T que não é potência de 2: a semente escolhe quem folga. Pontos corridos com T ímpar: uma folga por
  rodada (o `roundRobin` de hoje põe um time contra ele mesmo; o leilão tem o seu rodízio).
- A Criar sala mostra a **duração estimada** do leilão (160 lotes ≈ 20–45 min) e do campeonato (8 técnicos em pontos
  corridos com 3D passam de 3 h).
- **Sala fixa para todos:** realismo 3, mando neutro, a duração do 3D (padrão 4 min por tempo) e a dificuldade dos
  bots no 3D (padrão Normal, travada: `simOpts.dificuldade3d` + `ajustesFixos3d`).

**A partida:** todo jogo tem um botão **Jogar**, como em todo jogo do TM desde o item 124.

| Confronto | Como decide |
|---|---|
| Você × bot | Jogar → a tela antes do jogo do 3D: **Jogar partida** (o 3D) ou **Simular partida**. Com a Config "Sempre simular" ou sem WebGL 2, o simulado direto |
| Você × amigo | Os dois tocam Jogar → o Online 3D do par, com a tela antes do jogo: **Pronto** ou **Simular partida** (nova). Um escolhe Simular, ou a ligação falha → simulado. Antes do PR 5 esses jogos são simulados ao abrir a rodada |
| Bot × bot | Simulado por qualquer aparelho, na hora |

**Como TODOS veem o mesmo resultado e ninguém joga de novo:**
1. **Uma máquina por jogo** em `jogos/{id}` (aberto → reservado → feito), com UMA transação por passo; o resultado mora
   dentro dela e só é gravado uma vez.
2. **Ninguém recalcula para mostrar.** As telas leem o resultado gravado; a tabela e a chave são funções puras.
3. **Simulação com semente:** `comSemente("leilao:"+código+":"+jogo+":"+trava, …)`, onde `trava` é a hora do SERVIDOR
   gravada ao reservar (assim ninguém calcula o simulado antes de escolher). Simulação + gol de ouro + pênaltis, sobre
   os retratos e a escalação gravados. O motor só usa `floor/max/min/round/abs/random`: com o `Math.random` preso à
   semente, dá o mesmo resultado em todo aparelho.
4. **Gravado ANTES de mostrar:** o 3D grava no fim da partida, antes da reprodução em 2D; o "Simular partida" grava o
   simulado e só então mostra, **sem pausa** no 2D (a pausa do 2D sorteia o resto de novo com `Math.random`,
   `matchview.js resimRest`).
5. **Prazos** (pela hora do servidor): 2 min para começar, contados só com alguém do jogo presente; o 3D tem até
   2 × duração × 1,3 + 8 min (18 min com 4 min por tempo). Vencido: o simulado (não começou) ou o W.O. (começou e não
   gravou), gravado por qualquer aparelho.
6. **Não conta** no ranking online nem no h2h, e não usa Total Coins.

### 1.8 O fim

O campeão em destaque (como o `TM.ui.posterFim`, com o escudo desenhado), a classificação final, o artilheiro, o melhor
time pela soma das notas e, com notas escondidas, todas reveladas. "Voltar" e "Criar outra sala". A sala fica para
consulta por 24 h.

---

## 2. As telas

**Cara do TM:** verde e preto pelas variáveis de `css/styles.css :root` (`--gold*` é o verde da marca), Inter,
Barlow Condensed (TM Cond) só na carta; ícones por `TM.ic` (Lucide), sem emoji; **modo claro** em todo bloco novo (o
campinho continua escuro, como o do Ultimate); **nada sobre nada** em 360×740, 390×844, 430×932, 844×390, 820×1180,
1280×800, 1440×900 e 1920×1080. Bots com nomes fictícios ("Bot Arrojado", "Bot Paciente"…). Escudo sempre desenhado,
nunca de clube real; dois técnicos não repetem a cor.

**Barra da sessão** (todas as abas): Sair da sala, Som, Como funciona, Participantes e **Vendas** (quem comprou quem e
por quanto; tocar num técnico abre o campinho dele, para ver de que posição ele ainda precisa).

### 2.1 Entrada (`leilao`)

Topo com cena (`cenas.js TOPO`: `"leilao": ["mesa", "Leilão"]`; não a "moedas", que é a das Total Coins). **Criar
sala**, **Entrar com código** (aceita o link colado, como `online3d.js limpaCodigo`), **Treinar contra bots**, **Minhas
salas** e três linhas explicando o modo. Sem rede: só o Treino (e, no treino sem internet, só o leilão e o simulado: o
3D baixa o three.js do CDN).

### 2.2 Criar sala (`leilao-criar`)

Uma coluna de 620 px (`.panel-narrow`): **Liga** (a lista do Draft, `build.js:378-393`, e "Os N melhores dos clubes
da {liga}"); **Formato** (3 cartões com ícone, a frase e "N rodadas com T técnicos · ~X min"); **Técnicos na sala**
− N + (2–8, "dá para começar com dois"); **Bots de treino** − N + ("Só gente de verdade" com 0); **Sua formação**
(`.segmented` 3 × 2 + o campinho com as vagas e "0/11"); **Mais opções** (fechado: tempo do lote 10/15/20 s, duração e
dificuldade do 3D). Barra fixa embaixo: o resumo + **Criar sala** (ícone `gavel`). Sem "Pública"; o "Escondido" só no
PR 6.

### 2.3 Saguão (aba Saguão)

- Abas `TM.ui.sectorBar`: **Saguão · Leilão · Escalação · Campeonato**; a concluída ganha o "check" (o `sectorBar`
  escreve o `it.ic` como texto: vai o emoji que o `icones.js` converte, ou o `sectorBar` passa a aceitar um nó).
- "Prepare seu clube." e o resumo ("Cada técnico entra com R$ 100… o que sobrar não vale nada") com as etiquetas.
- **Código** escondido (••••••) com o olho (`eye`/`eye-off`), **Copiar convite**, **Compartilhar** (só com
  `navigator.share`) e o QR (`online3d.js qrSvg`).
- **Pedidos de entrada** (só o dono): Aceitar / Recusar. **Participantes:** escudo, nome, papel, estado; o dono tem
  "Tirar".
- **Meu clube:** nome (16), sigla (3) e o escudo, num seletor tirado do Ultimate (forma, símbolo, cor); começa com o
  escudo do seu Ultimate, se houver.
- Barra fixa: "X de N prontos. Falta confirmar: …" + **Pronto / Toque para cancelar**; o dono vê **Começar**.

### 2.4 Leilão (aba Leilão)

**Celular em pé:** "Jogador 3 de 52" (ou "Repescagem 2 de 5") → a carta (`TM.ut.cardEl` `big` montada do retrato) com
nome, função por extenso + clube, bandeira + país, os grupos e o (i) → o anel do relógio → "Fulano lidera / R$ 9" e o
histórico dos últimos lances → meu clube (escudo, nome, "VOCÊ", saldo, a barra e "R$ 100 para 11 vagas · média de
R$ 9 por vaga") → os técnicos e o campinho (recolhíveis) → "Próximos lotes" (recolhível).

**A barra de lance é própria** (não o `.bottom-nav`, que fica com 620 px a partir de 760 px e some com a barra lateral):
fixa embaixo em TODO layout, linha 1 **+1 · +5 · +10 · Tudo R$ X** (≥ 48 px de altura), linha 2 **Outro valor**
(`inputmode="numeric"`), **Dar lance**, **Passar**. Com pouca altura (`max-height: 520px`, o celular deitado) a carta
fica compacta e a barra continua à vista com o relógio rodando.

**PC e tablet (≥ 760 px de largura e altura que caiba):** duas colunas (à esquerda a carta, o relógio, o líder e o
histórico; à direita meu clube, o campinho e os técnicos), a barra embaixo.

**O relógio:** SVG com `stroke-dashoffset` pela hora do servidor; o número muda 1 vez por segundo; alerta nos 3
últimos; sem pulsar com `prefers-reduced-motion`. Os botões desligam no 0 local e aparece "Fechando…" até o lote mudar.

**Retorno do lance:** pendente → aceito; "Alguém chegou antes: R$ X" (o botão reabre na hora com o preço novo: com 2
lances/s, ~60% dos "+1" chegam tarde, e é disputa legítima); "Conferindo…" quando a conexão cai no meio (o lance pode
ter entrado; resolve ao reconectar); "Você foi superado" com um lampejo; sons curtos (Web Audio, liberados no 1º toque)
e vibração no Android.

**Acessibilidade:** anel com `role="timer"` ("Tempo do lote"); UMA região `role="status" aria-live="polite"` no HTML
inicial (o lote novo, o líder no máximo a cada 2 s, "5 segundos" uma vez, "Vendido para você por R$ 12"); botões com o
valor no nome ("Lance de R$ 13").

**Tela acesa:** a Wake Lock durante o leilão, pedida de novo a cada volta à aba.

### 2.5 Escalação (aba Escalação)

O campinho do Ultimate (`.ut-pitch`, `.ut-slot`, `cardEl` `mini`, `TM.ut._i.separaCampo`) com a formação
(`.segmented`); tocar em dois troca as vagas; "fora de posição" e o "−1/−2" marcados. Prazo de 60 s depois do leilão
(ou todos prontos); depois vale a automática, que é função das compras (ninguém precisa gravar). No campeonato a aba
continua aberta: vale a partir do próximo jogo que não começou.

### 2.6 Campeonato (aba Campeonato)

A tabela (pontos corridos), a chave (mata-mata) ou as duas. **"Seu jogo"** (`.next-match`): os escudos, o prazo e um
botão **Jogar** (contra amigo: "esperando o outro tocar em Jogar" e, depois de 2 min, simulado). Os outros jogos:
"Simulado", "Jogando em 3D", "Esperando". Resultados com "Ver o jogo" (o resultado gravado em 2D, sem pausa). O dono
tem "Simular os pendentes". O fim (1.8).

---

## 3. A arquitetura

### 3.1 Arquivos novos

| Arquivo | O que é | DOM? |
|---|---|---|
| `js/leilao.js` | **Puro** (`TM.leilao`): constantes, `regras`, lotes por cota, ordem, a máquina do lote (lance, passar, fechar, repescagem, completar), máximo, emparelhamento das formações, robôs, a conferência de cada estado novo contra o anterior | não |
| `js/leilao-camp.js` | **Puro:** calendário com folga, tabela com desempate total, chave com folgas, time do técnico, simulação com semente, gol de ouro, pênaltis, a máquina do jogo | não |
| `js/leilao-rede.js` | O transporte, a mesma interface nos dois casos: `memoria()` (treino, com gravação no `localStorage`, e testes) e `firebase(codigo)`. `ler`, `ouvir`, `transacao`, `gravar`, `atualizar`, `horaServidor()`, `aoCair`, `conectado` | não |
| `js/leilao-sessao.js` | A sessão, fora das telas (como o `S` do `online3d.js`): ouve a sala, os relógios, os bots, os passes de quem sumiu, os prazos. Só "Sair da sala" a encerra | não |
| `js/leilao-tela.js` | As rotas `leilao`, `leilao-criar`, `leilao-saguao`, `leilao-lote`, `leilao-escalacao`, `leilao-camp` | sim |
| `css/styles.css` | Um bloco "LEILÃO", com tema claro (o `conferir-estilos.py` só lê este arquivo) | — |

Ordem no `index.html`: depois de `ultimate.js`, `online3d.js` e `copa.js`, antes de `app.js`. Os arquivos entram no
`SHELL` do `sw.js`; a versão sobe junto nos `?v=` e no `CACHE`.

**Por que tudo passa pelo transporte:** a sessão chama as MESMAS funções puras dentro de `transacao`, com a memória ou
com o Firebase. O treino do PR 1 já é o caminho do online, e os testes em Node rodam o leilão inteiro pelo protocolo.

### 3.2 Modelo de dados (`leiloes/{CÓDIGO}` no Realtime Database)

Técnicos por índice `t` de 0 a 7 (a ordem de `sala.ordem`).

| Caminho | Conteúdo | Quem escreve |
|---|---|---|
| `sala` | `{meta:{dono, proto, regras, versaoTM, edicao, criada, estado, semente, atividade}, cfg, tec:{uid:{nome, num, papel, pronto, auth, clube, formacao}}, pedidos, recusados, ordem}` | **só por transação**: entrar (pedido), aceitar/recusar/tirar/configurar/começar (o dono), o próprio "Pronto" |
| `pres/{uid}/{chave}` | uma entrada por conexão | o próprio (`onDisconnect().remove()`) |
| `bate/{uid}` | `{ts: TIMESTAMP, sid}` a cada 5 s com a aba à vista | o próprio |
| `lotes` | retratos × L + `fora` (para completar) | o dono, antes do Começar (o Começar confere) |
| `vivo` | o estado do leilão (abaixo) | todos, **só por transação** |
| `vendas/{i}` | registro para a tela; a verdade é o `vivo.d` | qualquer um |
| `escal/{t}` | `{formacao, tit:[índice × 11], pronto}`; índice < L = lote, ≥ L = `fora` | o próprio |
| `jogos/{id}` | `{e:'aberto'\|'reservado'\|'feito', esc, trava:TS, modo, por, inicio:TS, res, ts:TS}` | os do jogo; qualquer um nos prazos; por transação |
| `rtc/{id}` | o sinal WebRTC do par (PR 5), apagado ao ligar e no `onDisconnect` (como o `online3d.js`) | o par |

O calendário, a abertura da rodada (`abre(r) = max ts` da rodada anterior) e a escalação automática são funções puras:
ninguém grava.

**`vivo`** (~0,5–0,8 KB):

```
{ seq, fase: 'lotes'|'rep'|'fim', k: posição na fila, i: índice do lote, abre: TS, n, lider, valor, t: TS,
  h: [[t, v] × ≤5], p: "00100000" (quem passou), d: "ab-c…" (comprador de cada lote; '-' sem dono),
  sem: [lotes sem lance], cx: [[saldo, vagas, gk, df, mf, fw] × T] }
```

O `cx` e o `d` dentro do `vivo` deixam a transação conferir tudo sozinha e fazem do `vivo` a verdade das compras.
`seq` sobe a cada lote aberto (também na repescagem do mesmo `i`). As funções aceitam a falta de `p`, `h`, `sem` (o
Firebase não guarda objeto vazio).

### 3.3 Protocolo

**A sala:**

| Estado | Sai quando |
|---|---|
| `saguao` | o dono toca em Começar: transação em `sala` que confere `estado === 'saguao'`, T ≥ 2, todos prontos e os `lotes`, e grava `estado:'leilao'` e `ordem`; logo depois, o `vivo` inicial (transação de `null`) |
| `leilao` | `vivo.fase === 'fim'` → qualquer aparelho passa a `escalacao` |
| `escalacao` | todos prontos ou 60 s → `camp` |
| `camp` | todos os jogos `feito` → `fim` |
| `fim` | o dono encerra, ou 24 h |

Entrar é um pedido (transação em `sala` que confere o estado, a lotação, `recusados`, edição e `regras`); o dono aceita
noutra transação. Os batimentos e a presença ficam FORA de `sala` (dentro, cada `bate` faria as transações repetirem).

**O lote** (as funções puras de `leilao.js`, sempre dentro de `transacao(vivo)`; `fim = max(abre + espera + dur, t +
ext)`, derivado, ninguém grava):

| Ação | Aceita se | Grava |
|---|---|---|
| `lance(t, alvo, seqVisto)` | `vivo.seq === seqVisto`; o toque tem ≤ 2 s; agora ∈ [abre + espera, fim); pode (1.3); `valor + 1 ≤ alvo ≤ máximo` | `n+1`, `lider`, `valor`, `t: TIMESTAMP`, `h` |
| `passar(t, seqVisto)` | `vivo.seq === seqVisto`, não é o líder | `p[t]`; todos passaram ou não podem → **fecha na mesma transação** |
| `fechar(seqVisto)` | a hora do servidor ≥ fim (testemunha), ou todos passaram | vendido: `cx` e `d`; sem lance: `sem`; o próximo lote (pula os que ninguém pode), `seq+1`, `abre: TIMESTAMP`; sem lotes: `rep`, depois `fim` com o completar de graça |

- **"+1" é sobre o valor VISTO.** Se alguém passou na frente, aborta e a tela mostra o preço novo; nunca sobe sozinho.
- **Sem `applyLocally`** (`transaction(fn, fim, false)`): nada de líder falso piscando.
- **A hora do servidor na transação:** o `ServerValue.TIMESTAMP` vai cru e o servidor resolve (o SDK manda o
  `currentOutputSnapshotRaw`). O `onComplete` recebe a ESTIMATIVA local: a hora certa se lê depois do ack.

**Quem age (sem "martelo"):** fechar o lote, o lance de um bot, o passe de quem sumiu, simular bot × bot, o prazo de um
jogo e apagar a sala vencida são transações **idempotentes** que QUALQUER aparelho roda. Para não brigarem, o k-ésimo
presente (na `ordem`) espera 1,5 s × k depois do momento certo; o 1º age na hora. Dois ao mesmo tempo não estragam nada.
O leilão anda com qualquer um presente.

**Testemunha da hora** (o relógio de nenhum aparelho decide): antes de toda decisão por prazo (fechar, passe de
ausente, prazo de jogo, limpeza), o aparelho grava `TIMESTAMP` no próprio `bate`, espera o ack e lê o valor que o
SERVIDOR resolveu; só age se ele já passou do prazo. Custa uma ida e volta e torna impossível fechar cedo, mesmo com o
relógio do aparelho adiantado ou ajustado no meio.

**Relógio da tela:** `performance.now()` + a diferença para o servidor, recalibrada a cada `bate` (vale a amostra de
menor ida e volta numa janela). A tela nunca é a juíza.

**Presença:**
- `pres/{uid}/{chave}` por conexão, com `onDisconnect().remove()`, rearmado a cada reconexão (remover não recria a
  sala apagada, ao contrário do `set(false)`).
- **Decide-se pelo `bate` fresco** (≤ 12 s pela testemunha); o `pres` só aparece na tela. Duas abas ou dois aparelhos
  da mesma conta são distinguidos pelo `sid` (só a sessão mais recente age).
- Aba escondida para o `bate`. Ao voltar depois de > 5 s escondida: `goOffline()/goOnline()` (o iPhone deixa o socket
  meio aberto), "Atualizando…" até o ack do próximo `bate`; `bate` sem ack em 3 s = "Reconectando…".

**Reconexão:** o SDK refaz os ouvintes; tudo sai do banco, nunca só da memória; `.info/connected` falso desliga os
botões. Recarregar volta à sala por "Minhas salas" e pelo `?leilao=`.

**Conferência pelos aparelhos honestos:** cada `vivo` novo é conferido contra o anterior com as mesmas funções puras
(lance ≤ máximo, saldo só cai no fechamento e pelo valor do líder, nada do nada) e todo resultado simulado é
recalculado. Se algo não bater: "A sala foi alterada fora das regras" e o estado congela.

### 3.4 Regras do Firebase e o que se protege

- **Sem mexer nas regras** (`firebase/regras-database.json`, raiz `.read/.write = auth != null`), o nó `leiloes/`
  funciona. É o nível "entre amigos", como todo o online do TM hoje.
- **O limite real:** qualquer cliente logado que abra o console lê o banco inteiro (os códigos das salas, as notas, a
  semente, a ordem dos lotes) e grava qualquer coisa. "Ninguém de fora entra" vale pela tela: o código e o aceite do
  dono. A conferência (3.3) detecta lance e resultado simulado fora das regras; não impede lance em nome de outro,
  resultado de 3D forjado nem apagar a sala.
- **Opcional (decisão 10):** um bloco SÓ de `.validate` em `leiloes/$c`, aditivo (a raiz e os outros modos não
  mudam): `t`, `abre` e `ts` iguais a `now`, lance só com `now < fim`, valor só sobe, resultados e registros só gravam
  uma vez, autor = `auth.uid` por `tec/$uid/auth` (a conta vinculada tem `net.me.uid` ≠ `auth.uid`). Torna o servidor
  o juiz do tempo. Não protege contra apagar. O arquivo fica pronto no PR 2; o dono publica no console se quiser.
- **Blindar de verdade** exige tirar o `.write` da raiz, e isso mexe em todos os modos online.

### 3.5 Robôs

Função pura `robo(vivo, lotes, bot, semente)`; roda em qualquer aparelho, numa transação idempotente ("se o bot não
lidera e valor + passo ≤ L, dá o lance; senão aborta"). Valores do zer2 e da Rotowire.

1. **Valor do lote:** D_p = vagas abertas da posição p; rep_p = nota do (D_p + 1)-ésimo melhor lote restante de p;
   v = max(0, nota − rep_p)^1,5.
2. **Preço de mercado:** G = Σ (saldo − vagas) da sala; M = 1 + G·v / Σv dos lotes que devem ser comprados,
   recalculado a cada lote.
3. **Necessidade:** 0 se não cabe; × 1,3 com a posição escassa; × 1,5 na última vaga dela com poucos lotes restantes.
4. **Perfil sorteado:** Estrelas (× 1,25 acima do p80, × 0,8 no resto, teto 60% num lote), Equilibrado (× 1, teto
   35%), Paciente (× 0,85 na 1ª metade, × 1,15 na 2ª); agressividade 0,9–1,1 e ruído de ±10% por lote.
5. **Limite** L = min(máximo legal, M × necessidade × perfil × ruído, teto).
6. **Ação:** lance de 0,7 a 2,5 s depois (sorteado pela semente), passo +1 (ou +2 a +5 bem abaixo de L), nunca com
   menos de 0,6 s; acima de L, passa.
7. **Fim de jogo:** com vagas ≥ lotes que cabem e restam, L sobe até o necessário, sempre ≤ o máximo legal.
8. **Notas escondidas:** a nota percebida.
9. **Abaixo do nível de reposição** (15/11, com os 20 lotes por técnico): na fase dos lotes, o lote fora dos D_p melhores
   que restam no grupo → passa (fica para a repescagem e o fim de jogo).
10. **Os robôs de regras 6** (30/11, o pedido do dono: "a inteligência dos bots, a quantidade de jogadores no time deles e o
    dinheiro"; `leilao.js limiteRobo2`, só nas salas de regras ≥ 6 — as de antes seguem com 1 a 9 bit a bit; o porquê e as
    medidas no §8, "Os robôs inteligentes (30/11)"): (a) D_p pela formação de cada técnico (a do perfil do lugar; a que cabe e
    mais se parece), não um 4-4-2 para todos; (b) o valor do lote pela nota efetiva na vaga do time do PRÓPRIO robô (o −1/−2 de
    fora da função pelo húngaro da escalação) e a reposição do grupo dessa vaga; (c) o lote no nível da reposição (valor 0) só da
    reta final (60% da fila) em diante e só se o robô vai precisar dele; (d) L × R^0,75 (R = o dinheiro do robô por vaga contra
    o da sala) × (1 + 0,5 × andamento da fila) × (1 + 0,9 × (4 − rivais ainda comprando)/3 com 3 ou menos) × ruído ±15%;
    (e) do meio da fila em diante (35% → 85%), L ≥ 1 + a parte do lote no plano das vagas que faltam (as melhores que restam e
    cabem para cada vaga, pelo peso (nota − a pior do grupo + 1)^1,5) × o que pode gastar × 1,3; (f) o teto do perfil vale até
    max(teto, o que pode gastar × 2/vagas) (com 2 vagas, tudo); (g) L ≤ o maior máximo legal entre os rivais que podem comprar
    o lote + 1; (h) o salto de lance pelo que falta até L (60% das vezes, +2 a +7), nunca o limite no 1º lance; (i) o lote que
    tira o robô da formação dele × 0,55 (a estrela, × 0,85).

### 3.6 Simulação e 3D

- **O time do técnico** (`leilao-camp.js timeDoTecnico`): `{id: "leilao_"+código+"_"+t, name, short, players,
  formation, colors, escudoUT}`; os `players` na ordem das vagas, com `adjustForSlot`, camisa pela vaga (GK = 1); o id
  é único por técnico (o Online 3D trata o mesmo id como o mesmo clube, `online3d.js escolheUniformes`).
- **O motor:** `TM.engine.simulate(a, b, {realism: 3, neutral: true, semLesao: true})` dentro de `comSemente`.
- **Gol de ouro, sem mexer no motor:** simular 91'–120' (`startMinute: 91, endMinute: 120, startScore`) e cortar no 1º
  gol depois dos 90; empate de novo: `TM.engine.shootout`; tudo na mesma semente (`…:pror`).
- **O 3D contra bot:** o leilão chama `TM.matchview.play` com o `result` simulado com a semente, `pauseSide`,
  `simOpts {realism:3, neutral:true, dificuldade3d, ajustesFixos3d:true, duracao3d}`, `empateContinua: true` no
  mata-mata e o gancho novo `gravar(origem, dados)`:
  - no `fim` do 3D, ANTES do `aplicaResultado` e da reprodução 2D, o `tm3d.js jogarCfg` chama `gravar('3d', r3)` e
    espera (o `termina` já apagou o `tm3d:resultado`, e fechar o app na reprodução perdia o 3D);
  - no "Simular partida", `gravar('simulado', titulares)` faz o simulado com a semente e os titulares da tela (o
    `escalacaoDaTela` de hoje simula de novo SEM semente) e devolve o resultado;
  - com o gancho, o 2D vai sem pausa;
  - com "Sempre simular" ou sem WebGL, o leilão grava antes e chama o 2D com `pauseSide: null`.
- **Time de 11 sem banco no 3D** (`golaco/js/tm-times.js`): conferir no `testar-3d` com um pedido de 11 jogadores.
- **O Online 3D do par** (PR 5): extrair do `online3d.js` a "sessão de partida" (`criarLigacao` + `montaPedido` +
  `abre` + `entregaPorta` + `fimJogo` + `saiuJogo`) para `TM.online3d.confronto({ref, papel, meuTime3d, info,
  duracao, aoFim, aoSair})`, com o sinal em `leiloes/{c}/rtc/{jogo}`; a sala do Online 3D de hoje passa a usar a mesma
  função (o `testar-online3d.mjs` continua verde). No GOLAÇO, a tela antes do jogo do online ganha **Simular partida**
  ao lado do "Pronto" (um bit a mais no pacote da página, `online-pagina.js`/`prepartida-tela.js`): qualquer um escolhe
  Simular e os dois saem com `motivo: 'simular'`. O resultado vai ao `jogos/{id}`, não ao h2h nem ao ranking.
- **Notas escondidas no 3D** (PR 6): `partida.notasOcultas` faz o `elenco.js notaExibida` devolver "sem nota" e esconde
  os `numerosCarta` e o GERAL (`notaTime`/`estrelas`) na tela antes do jogo, no Editar time e na pausa. Sem o campo,
  nada muda (hash igual, fecho 0).

### 3.7 Mudanças fora dos arquivos novos

| Arquivo | O que muda | PR |
|---|---|---|
| `js/rng.js` | `hashStr` e `comSemente` (iguais aos de `copa.js:30-48`; o `TM.rng.make` já é o mulberry32); a `copa.js` não muda | 1 |
| `js/data.js` | `TM.data.mundoBase()`: o `generateWorld` sem as edições, fora do cache | 1 |
| `js/ultimate.js` | exportar `CORES`, `FORMAS`, `SIMBOLOS` e um seletor de escudo reaproveitável (hoje preso ao `st()` da `ut-identidade`) | 1–2 |
| `js/ui.js` | o atalho em `MAIS`; `escudoDe` (pôster) com o `escudoUT` | 1, 3 |
| `css/styles.css` | o bloco LEILÃO; a grade 7 + 6 | 1 |
| `js/cenas.js` | `"leilao": ["mesa", "Leilão"]` | 1 |
| `js/icones.js` + `ferramentas/gerar-icones.py` | `gavel`, `eye-off`, `copy`, `share-2` e o conserto da `semEmoji` (3.8) | 1 |
| `js/app.js` | `?leilao=CÓDIGO` | 2 |
| `js/engine.js` | a opção `semLesao` (sem ela, igual) | 3 |
| `js/matchview.js` | `crestOf` e o placar dos pênaltis com o `escudoUT`; a "prorrogacao" com `golDeOuro` | 3 |
| `js/pitch2d.js` | `pickColors` lê `t.colors` | 3 |
| `js/tm3d.js` | o gancho `gravar` e o 2D sem pausa; `partidaDe` lê `so.duracao3d`; PR 6: `notasOcultas` | 4, 6 |
| `js/online3d.js` | a sessão de partida separada | 5 |
| `golaco/` | "Simular partida" no online (PR 5); notas escondidas (PR 6) | 5, 6 |
| `index.html`, `sw.js` | os arquivos novos e a versão | todos |
| `.github/workflows/tm-testes.yml` | novo (4.4) | 1 |

### 3.8 "Mais modos", ícones, link e licença

- **O atalho:** `{icone: "gavel", nome: "Leilão", rota: "leilao"}` em `MAIS` (`ui.js:869`).
- **A grade com 13 atalhos** (hoje 12 numa linha a partir de 1280 px; 13 dão ~80 px e "Modo Livre 3D" quebraria):
  passa a **7 + 6** a partir da largura em que "Modo Livre 3D" cabe sem quebrar, medida com a barra de rolagem do PC
  (entre 760 e 820 px); no celular, 3 + 3 + 3 + 3 + 1. Mudam junto `testar-online3d.mjs:339-340`,
  `testar-livre.mjs:138-139` e `testar-penaltis.mjs:123`.
- **Ícones** pelo `EXTRA` do `gerar-icones.py`. Antes de rodar o gerador, levar a `semEmoji` (`icones.js:584`) para o
  `MODELO` do gerador (`:358`), senão a regeneração apaga a função que o `tm3d.js` usa. O `git diff js/icones.js` só
  pode mostrar os 4 ícones.
- **Link:** `app.js` ganha `?leilao=CÓDIGO` → `TM.ui.go("leilao", {codigo, auto: true})`, protegido contra reentrar ao
  recarregar (como o `VIEW.autoFeito` do Online 3D).
- **Licença:** como o Online 3D (fora do `PAID_ROUTES`; o cadeado está desligado).
- **Documentação:** um parágrafo "Modo Leilão" na seção TOTAL MATCH do `CLAUDE.md`, atualizado em cada PR.

---

## 4. Os testes

Nenhum teste usa o Firebase de verdade.

### 4.1 Node: `ferramentas/testar-leilao.mjs` (novo; ~20 s)

Carrega num `vm` `rng.js`, `data.js` (com um `TM.storage` falso), `viverde.js`, `competitions.js`, `engine.js` e os
arquivos do leilão (carregar o `data.js` assim é trabalho novo: o `teste-ponte-tm.mjs` só carrega o `tm3d.js`). Roda as
duas edições.

| Bloco | O que prova |
|---|---|
| L1 lotes | Nas 30 ligas × 2 edições × T de 2 a 8: 20T lotes (13T nas salas de regras 1 e 2), cota por grupo, a reserva de `fora`, sem especial, sem repetidos, do mundo-base (com edições e clube criado no armazenamento falso, os lotes não mudam), a mesma semente dá os mesmos lotes |
| L2 ordem | Goleiros espalhados; a mesma semente dá a mesma ordem |
| L3 lance | Mínimo R$ 1; máximo = s − (v − 1); Tudo; não cabe → recusado; completo → recusado; `seq` visto diferente → aborta (também na repescagem do mesmo lote); toque velho → aborta; valor ≤ atual → aborta; líder não passa |
| L4 relógio | fim = max(abre + espera + dur, t + ext); lance depois do fim recusado; com 3 s faltando → 8 s |
| L5 fechar | Vendido desconta o caixa e marca o `d`; sem lance → repescagem; todos passaram → fecha na hora; ninguém pode → pulado; fechar 2× = 1× |
| L6 fim | Todos com 11 que cabem numa formação, 1 goleiro; o completar usa só jogadores de fora |
| L7 robôs | Nunca passam do máximo; 1 000 leilões só de robôs: ≥ 99% completam sem a reposição; o preço cresce com a nota; a mesma semente dá o mesmo leilão; dois robôs não repetem a sequência; o mesmo robô rodado por 3 "aparelhos" dá o mesmo leilão |
| L8 protocolo | O leilão inteiro pela rede em memória (latência, transações concorrentes, ações escalonadas) = a máquina pura |
| L9 formações | O emparelhamento com os grupos (`playerVersa`): o MEI/ATA cabe como atacante; dois goleiros nunca; as vagas = as do `TM.comp.FORMATIONS` |
| L10 conferência | Um `vivo` adulterado (saldo que sobe, lance acima do máximo, venda sem dinheiro) é acusado |
| C1–C8 (PR 3) | Calendário (todos contra todos, ninguém contra si, folga com T ímpar, as rodadas certas), tabela com desempate que não depende da ordem das chaves, chave com folgas, gol de ouro corta no 1º gol, mesma semente = mesmo resultado, classificados do misto, `semLesao` sem lesão e o motor sem a opção igual, a máquina do jogo (aberto → reservado → feito; prazo; W.O.) |

### 4.2 Navegador num aparelho: `testar-leilao.mjs --tela` (PR 1, 3, 4)

Com o `golaco/tools/lib/navegador.mjs` (`abrir`, `rotearCdn`) e o relógio acelerado por gancho de teste.

- "Mais modos" com 13 atalhos: 7 + 6 no PC (com a barra de rolagem) e no tablet, 3·4 + 1 no celular, sem nome quebrado
  e sem emoji.
- O treino inteiro: criar com 3 bots, o leilão até o fim (os botões, os estados apagados com o motivo, o Tudo de dois
  toques, passar), a escalação, o campeonato e o fim; recarregar no meio e voltar ao mesmo ponto.
- Nada sobre nada nas telas nos 8 tamanhos da seção 2 (a `sobreposicao` do `testar-online3d.mjs:282-316`), a barra de
  lance à vista com o relógio rodando (também em 844×390), modo claro, a região ao vivo no HTML inicial.
- PR 4: o jogo contra bot pela página de ensaio do 3D; o 3D fechado no meio = W.O.; o "Simular partida" grava antes de
  mostrar e o 2D vem sem pausa. (Feito: o T14, §8 "Durante o PR 4".)

### 4.3 Navegador com o banco falso: `ferramentas/testar-leilao-online.mjs` (PR 2–5)

**O banco falso vira biblioteca** (`ferramentas/lib/banco-falso.mjs`, tirado do `testar-online3d.mjs:52-200`, que passa
a importá-lo e continua verde), estendido para se comportar como o SDK:
- a transação roda a 1ª vez com o CACHE local (`null` em caminho não ouvido) e repete com o do servidor;
- `TIMESTAMP` resolvido no servidor, com a estimativa local no `onComplete`;
- `.info/serverTimeOffset` por página e um relógio do servidor ÚNICO, ligado ao relógio acelerado das páginas;
- latência por chamada; `.info/connected` que vai a falso; gravação guardada sem conexão e reenviada na volta;
- "gravou e o ack se perdeu" (`disconnect` depois de gravar); `cairPagina` (que hoje existe e nunca é chamada).

**Casos:** 2, 4 e 8 páginas com os mesmos `vivo`, compras e caixas em todas; dois lances no mesmo instante (um vence, o
outro vê "Alguém chegou antes"); o relógio de uma página ±5 s e um pulo do relógio DEPOIS da calibração (os prazos não
mudam, ninguém fecha cedo); o 1º aparelho cai (os outros continuam, os bots também); um técnico some (passa sozinho e
volta); o lance com o ack perdido ("Conferindo…" e o resultado certo); a repescagem com um lance velho guardado (é
recusado); recarregar no meio; recusas (edição, `regras` diferentes, sala cheia, código errado, recusado) e o deploy no
meio (quem é da sala volta); o pedido aceito e o recusado; passar o clube; o convite `?leilao=`; o campeonato (o mesmo
resultado e a mesma tabela em todas as páginas, o prazo vencido, o jogo reaberto que não joga de novo); PR 4 (o caso
`tresd`): o jogo contra um bot pelo ensaio do 3D com a outra página vendo o mesmo resultado gravado, e o W.O. gravado por
outra página quando o 3D fecha sem resultado; PR 5: o par no
Online 3D pela página de ensaio (e com `--golaco` o 3D de verdade), a ligação que falha e vira simulado; os bytes
baixados por página.

### 4.4 Os outros e o CI

- `python3 ferramentas/conferir-estilos.py` = 0 em todo PR.
- `ferramentas/testar-sobreposicao.mjs` nas rotas `leilao` e `leilao-criar` (as da sessão ficam no 4.2/4.3).
- `testar-livre.mjs`, `testar-penaltis.mjs` e `testar-online3d.mjs` no PR 1 (a grade); `testar-3d.mjs` (e
  `--publica`) nos PRs 4 e 6; `testar-online3d.mjs` (e `--golaco`) no PR 5.
- GOLAÇO (PR 5 e 6): `teste-online-tela`, `teste-prepartida-tela` e, no 6, `teste-ponte-tm`, `teste-pausa-tela` e
  `teste-editor-tela`; `hash-igual`/`hash-partida` IGUAIS e `fecho-hash` 0.
- **CI:** hoje um PR só do TM não tem check (o `golaco-testes.yml` só olha `golaco/**`). O PR 1 cria
  `.github/workflows/tm-testes.yml` (`paths: legacy-total-match/**`) com o Node do leilão e o `conferir-estilos.py`; a
  partir do PR 2, também os de navegador (Playwright, como no `golaco-testes.yml`). O deploy não muda.

### 4.5 Reprova antes, passa depois

| PR | Reprova na main | Passa no PR |
|---|---|---|
| 1 | `testar-leilao` (sem `TM.leilao`); a grade de 13 atalhos | L1–L10 e a tela |
| 2 | `testar-leilao-online` (sem a sala) | 2/4/8 páginas, corrida, relógio, quedas, recusas |
| 3 | C1–C8; gol de ouro (a prorrogação de hoje vai a 120'); `semLesao` | idem |
| 4 | O 3D fechado no meio que jogaria de novo; o "Simular partida" que sorteia sem semente; a pausa do 2D que sorteia o resto | idem; `testar-3d` sem recuo |
| 5 | O par no Online 3D com o time do leilão; "Simular partida" no online | idem; `testar-online3d` e `teste-online-tela` sem recuo |
| 6 | A nota visível com `notasOcultas` | idem; sem o campo, o GOLAÇO igual |

---

## 5. Os PRs em ordem

**O 1º PR é o leilão contra os bots num aparelho; o online vem logo no 2º.** O núcleo (regras, relógio, robôs, telas)
é o MESMO código do online, porque passa pelo transporte; o dono sente e ajusta a mecânica cedo; e o pedido é "com
amigos online", que chega no 2º PR em vez do 3º.

| PR | Entrega | O que o dono ganha | Horas |
|---|---|---|---|
| 1 | `leilao.js`, `leilao-rede.js` (memória com gravação), `leilao-sessao.js`; telas Entrada, Criar sala (treino), Leilão, Escalação; `mundoBase`; Mais modos 7 + 6; ícones com o conserto do gerador; `rng.js`; `testar-leilao` (Node + tela); `tm-testes.yml` | O leilão inteiro contra 1–7 bots e a escalação; a aba Campeonato diz "em breve" | ~28 |
| 2 | `leilao-rede.js firebase()`; o nó `sala` (pedido, aceite, Começar por transação); Saguão (código, olho, convite, QR, pedidos, participantes, Pronto, passar o clube); o seletor de escudo; presença por conexão; testemunha da hora; ações escalonadas; ausente passa; edição e `regras`; `?leilao=`; Minhas salas; a conferência; o bloco `.validate` opcional; `lib/banco-falso.mjs`; `testar-leilao-online` | **Com os amigos online:** a sala e o leilão ao vivo | ~28 |
| 3 | `leilao-camp.js`; a aba Campeonato (3 formatos, tabela, chave, a máquina do jogo, prazos, "Simular os pendentes", "Ver o jogo", o fim); `semLesao`; o escudo desenhado no 2D; a "prorrogacao" com gol de ouro | O campeonato no treino e online, com os jogos simulados | ~20 |
| 4 | O gancho `gravar` no `tm3d.js` e o 2D sem pausa; `duracao3d`; o Jogar contra bot no 3D; o W.O. do 3D sem resultado | Os seus jogos contra bots em 3D | ~10 |
| 5 | `TM.online3d.confronto`; o par do leilão no Online 3D; "Simular partida" na tela antes do jogo do online (GOLAÇO); a ligação que falha vira simulado | Você contra um amigo em 3D ao vivo | ~17 |
| 6 | Notas escondidas: a opção, a carta neutra (`cardEl` com `semNota`), os bots com a nota percebida, o fim que revela, `partida.notasOcultas` no GOLAÇO | O "leilão no olho" | ~8 |

**Total: ~111 h** (faixa 110–125 h). Para comparar: o `online3d.js` tem 1 142 linhas e o teste dele 647; o PR 1
sozinho soma ~3 000 linhas entre lógica, robôs, sessão, telas responsivas com tema claro e testes.

Cada PR: branch a partir da main → testes locais só do que muda (modo enxuto) → o CI decide o resto → merge, link e o
parágrafo do `CLAUDE.md` atualizado.

**Depois deste plano** (não entra nas horas): o 5 em campo jogável (decisão 3), os pênaltis do mata-mata no Pênaltis 3D
(`TM.tm3d.jogarPenaltis`) depois de um empate jogado em 3D, um amigo atrasado assumir um bot no meio.

---

## 6. Riscos e o que mitigar

| Risco | Mitigação |
|---|---|
| **Plano grátis do Firebase (Spark):** 100 conexões simultâneas no TM INTEIRO (uma por aba que abriu algo online) e 10 GB/mês baixados | Um leilão de 8 com 104 lotes baixa ~1,0–1,1 MB por página (~9 MB no total; medido no PR 2 em Node e no navegador — a estimativa era ~2 MB e ~16 MB): dá ~1 100 leilões de 8 por mês. O campeonato simulado (PR 3) soma pouco no mata-mata — a escalação e os 7 jogos do mata-mata com 8, ~28–30 KB por página no navegador (o leilão e o campeonato juntos: o maior 1,04–1,10 MB por página, 8,3–8,8 MB as 8, em duas rodadas) — e bem mais nos pontos corridos com 8 (56 jogos de ~3 KB baixados por todos, mais os batimentos: ~0,5 MB por aparelho, no Node com o mesmo banco falso): no pior caso ~1,6 MB por página e ~12,5 MB a sala de 8, ~800 salas assim por mês. Sem conexão: "Servidor cheio, tente em alguns minutos". **Perguntar ao dono** se o projeto está no Spark |
| **Trapaça** (a raiz aberta) | Transações com as regras; tudo deriva do `vivo` e de `jogos`; a conferência pelos aparelhos honestos; o `.validate` opcional (3.4). Entre amigos |
| **Relógio** (hora errada, ajuste no meio, latência) | A testemunha da hora em toda decisão; o fim derivado; a tela nunca é a juíza; teste com ±5 s e com o pulo depois da calibração |
| **Celular que dorme** (o iPhone para o JavaScript; o socket fica meio aberto; com a aba escondida o SDK pode esperar até 5 min para reconectar) | Wake Lock; a decisão pelo `bate`, não pelo `pres`; `goOffline/goOnline` ao voltar; qualquer aparelho age; ausente passa |
| **8 pessoas ao mesmo tempo** (disputa no `vivo`) | O `vivo` pequeno; quem chega tarde aborta e vê o preço novo; teste com 8 páginas |
| **O banco falso não é o Firebase** | O falso com o comportamento do SDK (4.3); o 1º leilão real com o dono e um amigo depois do PR 2 |
| **Resultados iguais entre aparelhos** | O resultado gravado uma vez; o motor só usa contas exatas e o sorteio preso à semente |
| **Jogar de novo até ganhar** | A trava com a hora do servidor; gravar antes de mostrar; 2D sem pausa; o 3D sem resultado = W.O. (decisão 15) |
| **Licença da edição pro** | Mesma edição para todos; na pro, só com a chave |
| **Partidas longas** (8 técnicos em pontos corridos com 3D passam de 3 h) | Padrão mata-mata; a duração na Criar sala; os prazos; "Minhas salas" para voltar outro dia |
| **A grade "Mais modos"** e **o gerador de ícones** | 7 + 6 medido com a barra de rolagem; o conserto da `semEmoji` antes de regenerar |
| **Testes do TM fora do CI** | `tm-testes.yml` no PR 1 |

---

## 7. Decisões do dono (com a recomendada, para aplicar e avisar)

| # | Decisão | Recomendada |
|---|---|---|
| 1 | Treinar sozinho contra bots | **Sim**, no PR 1 (sem internet, só o leilão e o simulado: o 3D baixa do CDN) |
| 2 | O formato padrão | **Mata-mata** (a sua palavra), com os 3 formatos das fotos à escolha |
| 3 | 5 em campo | **Fica para depois, jogável.** A sua direção é "nada novo só para a simulação", e o 2D de hoje desenha 11 contra 11 num jogo de 5. Depois: 5 × 5 no 3D a partir do Modo Livre e no 2D, ~15–20 h. Alternativa: 5 em campo só simulado já na v1 (+~6 h no 2D) |
| 4 | O relógio do lance | **Abre com 10 s; lance com menos de 8 s volta a 8 s; todos passaram → fecha na hora** |
| 5 | O lote sem lance | **Repescagem no fim (6 s); quem ainda tiver vaga completa de graça** com os melhores de fora |
| 6 | Quem some no meio do leilão | **Passa sozinho e não gasta nada;** completa de graça no fim. (Antes: um piloto automático que comprava; atender uma ligação gastaria o dinheiro da pessoa) |
| 7 | Você × amigo: onde escolher Jogar ou Simular | **Na tela antes do jogo, como você disse:** um botão Jogar no cartão (como em todo jogo do TM desde o item 124) e, na tela do Online 3D, "Simular partida" ao lado do "Pronto" (~5 h no GOLAÇO, no PR 5). Alternativa: escolher no cartão do TM (Jogar ao vivo / Simular), sem mexer no GOLAÇO |
| 8 | Prazos da rodada | **2 min para começar** (só correm com alguém do jogo presente) **e 2 × duração × 1,3 + 8 min para o 3D** (18 min com 4 min por tempo); você tem "Simular os pendentes" |
| 9 | Edição da sala | **A do dono para todos;** a pública troca sozinha; a pro só com a chave. Os jogadores vêm do mundo-base (sem Editor nem carreira) |
| 10 | Segurança | **"Entre amigos"** (as regras do Firebase como estão) + a conferência pelos aparelhos. Opcional: o bloco `.validate` só do leilão, que você publica no console (não mexe nos outros modos) |
| 11 | Ranking e moedas | **Não conta no ranking online nem no h2h, e não usa Total Coins** |
| 12 | Elenco | **Só os 11, sem reservas; lesão desligada no leilão;** cartões não passam de um jogo para o outro. Alternativa: 1–3 reservas (mais lotes) |
| 13 | Notas escondidas | **Entram no PR 6.** Pergunta: as notas aparecem no fim de CADA partida (a foto diz "no fim das partidas") ou só no fim do campeonato? **Aplicada no PR 6: só no fim do campeonato** (`leilao.js REVELA_NOTAS` "campeonato"); a alternativa, revelar a cada partida os dois times que jogaram, é trocar a constante para "partida" (§8, "Durante o PR 6") |
| 14 | Classificados do formato misto | **Até 4 técnicos, os 2 primeiros fazem a final; de 5 a 8, os 4 primeiros** |
| 15 | Jogo em 3D que fica sem resultado (fechou o app, o celular travou) | **W.O. de quem reservou**, a mesma regra do Online 3D; o 3D que nem chegou a abrir = simulado. Alternativa: o resto simulado a partir do placar parcial (um recado novo do 3D, +3 h) |
| 16 | Quem entra na sala | **Você aceita cada pedido** (um toque, como no Online 3D) |

**Perguntas:** o projeto do Firebase está no plano grátis (Spark)? Chegaram 7 fotos e nenhuma das abas Escalação e
Campeonato: há mais alguma antes do PR 3?

---

## 8. Revisão (depois das duas críticas)

Cada ponto foi conferido no código (e41aa791) e, na sincronia, no código-fonte do SDK do Firebase.

**Mudou no plano:**
- **Ninguém fecha cedo pelo relógio do próprio aparelho:** toda decisão por prazo passa pela testemunha da hora do
  servidor; o relógio da tela é recalibrado a cada batimento (crítica de sincronia G1).
- **Sem segunda chance:** o 3D grava no fim da partida, antes da reprodução 2D (hoje o `termina` apaga o
  `tm3d:resultado` antes); o 3D sem resultado = W.O.; o simulado grava antes de mostrar e o 2D vem sem pausa (a pausa
  sorteia o resto com `Math.random`, `matchview.js resimRest`); a semente leva a hora da trava (sincronia G2 e leve 7;
  produto M2).
- **O nó `sala`** com entrar, aceitar e começar por transação (a transação em `tec/{uid}` com `if (!cur) return cur`
  nunca deixava ninguém entrar; o Começar por `update` tinha corrida) (sincronia M1).
- **As compras moram no `vivo.d`**; `vendas` é só registro (sincronia M2). **`seq`** e o toque de ≤ 2 s contra o lance
  velho na repescagem (M3). **"Conferindo…"** para o lance com o ack perdido (M4).
- **Presença por conexão e decisão pelo `bate`**; o `sid` separa abas e aparelhos da mesma conta (M5).
- **Sem martelo:** bots, fechamento, passes de ausente, prazos e jogos de bots são transações idempotentes de qualquer
  aparelho, escalonadas; o calendário, a abertura da rodada e a escalação automática são funções puras (M6).
- **Quem some passa e não gasta** (M7; muda a decisão 6).
- **A versão do TM não tranca ninguém fora da própria sala:** vale a constante `regras` do `leilao.js` (sincronia M8;
  produto G2).
- **O campeonato:** uma máquina por jogo com o resultado dentro; prazo do 3D pela duração; quem sobra grava o W.O.; a
  ligação que falha ou dessincroniza vira simulado; o prazo de começar só corre com alguém do jogo presente; "Simular os
  pendentes" (sincronia M9; produto M6 e M7).
- **O dono aceita quem entra**; o limite real das regras escrito; o `rtc` apagado ao ligar (sincronia M10).
- **O banco falso como o SDK:** a transação pelo cache, o ack perdido, a gravação guardada sem conexão, um relógio do
  servidor só (M11). O risco "`Math.exp`/`pow` podem variar" saiu: o `engine.js` só usa contas exatas (M12), o que
  permitiu a conferência dos simulados.
- **Leves de sincronia aplicados:** o `TIMESTAMP` dentro da transação funciona (o risco aberto fechou; ler a hora
  depois do ack); a volta do iPhone com `goOffline/goOnline` e a Wake Lock pedida de novo; presença por `remove()` (o
  `set(false)` recriava a sala apagada); a limpeza pela testemunha; passar o clube; os lotes do mundo-base (o Editor
  mudaria as notas); "Próximos lotes" para todos; o leilão anda com quem voltar; técnicos por índice e o `vivo`
  menor.
- **Jogar/Simular na tela antes do jogo**, um botão Jogar no cartão, também contra amigo (produto G1; decisão 7).
- **Só 11 em campo na v1** (produto G3; decisão 3): saem as formações de 5, a cota de 5 e os 24 lotes.
- **Os grupos do jogador** (`pos` + `playerVersa`) e o emparelhamento no lugar das contagens (produto M1).
- **O escudo desenhado no 2D** (`escudoDe`, `crestOf`, o placar dos pênaltis, `pickColors`) e o seletor tirado do
  Ultimate (produto M3). **A barra da sessão** com Sair, Som, Como funciona, Participantes e Vendas (M4). **A barra de
  lance própria**, sempre à vista (M5). **Minhas salas** e o treino gravado no aparelho (M6). **A edição trocada
  sozinha** na pública (M8). **As horas** refeitas: ~80 → ~111 h (M9). **A lesão desligada** no leilão (M10).
- **Leves de produto aplicados:** a grade 7 + 6 medida com a barra de rolagem; a cena "mesa" no lugar da "moedas"; a
  licença como o Online 3D; o escudo nunca real e sem cores repetidas; a pergunta das notas escondidas; o `rng.js` só
  ganha `hashStr` e `comSemente`; o "check" das abas; mudar a configuração zera os "Pronto"; as aproximações do
  `FORM_3D`; os 8 tamanhos de tela; o Tudo de dois toques; o treino sem internet sem o 3D; os índices da escalação; o
  `homeClubId` no retrato; o deploy de ~25 min por merge.
- **A ordem dos PRs:** o online passou do 3º para o 2º PR.

**Recusado ou mudado, com o motivo:**
- **Herdeiros escalonados de um martelo** (sincronia M5): não precisa, porque o martelo saiu (todos agem, escalonados).
- **O prazo do campeonato só com "os dois do jogo presentes"** (produto M6): com uma pessoa sumida, o jogo do outro
  esperaria para sempre. Ficou "com alguém do jogo presente" + "Simular os pendentes"; sem botão de pausar.
- **W.O. só na 2ª reabertura do 3D** (produto M2): ainda daria uma segunda chance por jogo. Ficou W.O. na 1ª, com a
  exceção do 3D que nem abriu e a alternativa do placar parcial na decisão 15.
- **O `.validate` no lugar da detecção** (sincronia T): fica opcional (decisão 10), porque quem publica é o dono no
  console; a testemunha da hora já protege quem joga limpo sem ele.
- **Pênaltis 3D depois do empate no mata-mata** (produto leve 14): bom, mas fica para depois (a disputa jogada teria
  de gravar como o 3D; a v1 calcula com a semente).
- **Um amigo atrasado assumir um bot no meio** (produto leve 9): fica para depois; na v1, só o "passar o clube" de
  quem trocou de aparelho.

**Durante o PR 1** (o que o código real pediu de diferente do plano):
- **`mundoBase`** gera de novo a cada chamada (~0,2–0,3 s no Node, longe de 1 s: a reserva de recusar a liga com
  edições não precisou). As seleções são do módulo e o `generateWorld` empurra jogadores na lista de antes: o
  `mundoBase` devolve a lista e o técnico de cada seleção ao que eram, no mesmo objeto (sem isso, o mundo da carreira
  ganhava convocados).
- **O `vivo` ganhou o `f`**: no fim, o técnico de cada jogador de `fora` que completou um time de graça (a escalação
  usa índice ≥ L para eles). Sem líder é `lider: -1`, sem lance `valor: 0` e `t: 0`; o `seq` também sobe no fim
  (uma ação velha guardada aborta). Na repescagem `k` é a posição em `sem`, que fica parada (o lote sem lance de novo
  sai).
- **A extensão é `min(8 s, duração)`**: na repescagem (6 s) um lance devolve o relógio a 6 s, não a 8 s (com 8 s o
  lote passaria a durar mais que a própria repescagem). Com o lote de 10/15/20 s, 8 s.
- **O lance não fecha o lote** mesmo quando todos os outros já passaram: quem viu chama o `fechar` logo depois (o
  `passar` fecha na mesma transação, como o plano diz).
- **A conferência aceita estados pulados**: o ouvinte do Firebase pode ver o lote fechar sem ver o último lance (o
  fechamento é conferido pelo preço que saiu do caixa do comprador: ≥ o último lance visto, ≤ o máximo, de quem podia).
  Sem isso, uma sala honesta congelava. A hora não entra na conferência (a testemunha e o `.validate` cuidam dela).
- **`fora`** guarda até 1 GK, 5 DF, 5 MF e 4 FW por técnico (o máximo de cada grupo numa formação). Duas ligas com 8
  técnicos não têm atacantes que sobrem para isso (ch e py: 28 de 32); o mínimo de uma formação (1, 3, 2, 1 por
  técnico) sobra em todas, e o completar com todos passando sempre fecha os 11 (testar-leilao L6).
- **Os robôs** são `robo(vivo, ctx, bot, semente?)`: os lotes vêm no `ctx` (o contexto do leilão) e a semente, se não
  vier, é a da sala. O limite é constante dentro do lote. Nos 1 000 leilões só de robôs, 100% completam sem a
  reposição e o quartil de cima custa mais em 100%; sobram ~R$ 26 por técnico (o preço de mercado vale ~0 para quem
  está no nível da reposição): dá para apertar no ajuste fino com o dono.
- **A ordem** espalha cada grupo em passos iguais com as faixas de nota alternadas: 99% dos blocos de T com 2+
  posições e 82% com notas altas e baixas; o 1º goleiro cai, em média, a 6% da fila.
- O `testar-leilao.mjs` ganhou o bloco **R** (a rede em memória sozinha); o **L8** (o protocolo inteiro pela rede)
  entra com a sessão.
- **A sessão** (`leilao-sessao.js`, `TM.leilaoSessao`): `criarTreino`, `abrir` (o treino guardado e, nos testes, outro
  "aparelho" no mesmo banco), `salas` ("Minhas salas"), `atual`, `textoMotivo` e o gancho `acelerar`; a sessão expõe
  `ver()` (o que as telas mostram), as ações (`lance('+1'|'+5'|'+10'|'tudo'|número)`, `passar`, `mudarFormacao`, `trocar`,
  `prontoEscalacao`, `sair`, `parar`) e os eventos (`lote`, `lance`, `superado`, `vendido`, `semLance`, `formacao`, `fim`,
  `estado`, `alterada`). O treino passa pelo mesmo protocolo do online: a sala nasce no `saguao` e o Começar é uma
  transação; o `vivo` inicial é a transação de `null` do motor. A conferência (§3.3) já roda no treino.
- **O lance aborta se houve QUALQUER lance depois do que a pessoa viu** (o `n` mudou no mesmo lote), não só quando o valor
  passou do alvo: o "+5" com um lance no meio também aborta ("Alguém chegou antes: R$ X"), como diz o §1.3 ("nunca sobe
  sozinho"). Respostas do lance: `aceito`, `antes` (o preço novo), `fechado` (o lote já fechou), `recusado` (o motivo).
- **O relógio do treino é da própria sala:** anda com a página aberta e à vista, PARA com ela fechada ou escondida (a
  pessoa não perde lotes atendendo o telefone) e a hora da última ação vai para o caminho `relogio` da árvore. Recarregar
  no meio volta ao mesmo lote com o tempo que faltava (testar-leilao L8, "recarregar"). No online (PR 2) a hora é a do
  servidor e a página escondida segue a regra do ausente.
- **Os caminhos:** `lotes` = `{ l: retratos, f: fora }`; `vendas/{i}` = `{ t, v (preço), s (seq) }`, gravado por quem fechou o
  lote vendido; `escal/{t}` só leva `tit` quando a pessoa troca vagas à mão (sem `tit`, vale a automática); a sala ganhou
  `meta.treino`, `meta.fimLeilao` (a escalação vai até ele + 60 s), `cfg.ligaNome` e `tec.entrou` (a `ordem` = o dono e
  depois a ordem de entrada).
- **A escalação automática** é `TM.leilao.escalacaoDe` (pura): a formação preferida (ou a que cabe e mais se parece) e os 11
  nas vagas pelo método húngaro, com o menor custo de função (o `specificPenalty` do TM: −1/−2; cada um só numa vaga dos
  SEUS grupos). A troca à mão (`trocarVagas`) só aceita vagas dos grupos de cada um; mudar a formação volta à automática.
  Quando a compra tira a preferida, a sessão grava a nova e avisa (`formacao`).
- **Os bots do treino:** o nome pelo perfil sorteado ("Bot Arrojado/Ousado/Vistoso" para quem compra estrelas, "Bot
  Sereno/Calculista/Prudente", "Bot Paciente/Estrategista/Tranquilo"; avulsos quando acabam) e clubes inventados ("Cometa
  Azul FC", "Granito EC"…), escudo desenhado (forma e símbolo do Ultimate) e cor que não repete a de ninguém.
- **No máximo 3 treinos guardados no aparelho** (cada sala de 8 técnicos tem ~57 KB no `localStorage`, quase tudo os
  retratos dos lotes; o armazenamento é o mesmo das carreiras): o 4º tira o mais antigo. A avisar ao dono.
- **O Ultimate** só exporta pelo `TM.ut._i` as listas do escudo (`CORES`, `FORMAS`, `FORMA_ORDEM`, `SIMBOLOS`) e o
  `escudoCfg`: o `escudoEl(cfg, cor, sigla)` e o `escudoSvg(cfg, cor, sigla)` de hoje já servem a qualquer clube (não leem
  o `st()`), então não precisou de função nova.
- **A rede em memória:** `apagar()` é final (nada que já estava a caminho grava a sala de novo) e `salvarAgora()` grava no
  aparelho sem esperar (a página vai fechar).
- **testar-leilao** L8: 18 leilões pela sessão (en/T6, br/T4, it/T8) — 1 aparelho com 40 ms, 3 escalonados (0; 1,5; 3 s),
  3 ao mesmo tempo, latências sorteadas de 0 a 150 ms, o 1º aparelho caindo no meio e recarregar no meio — com um
  "humano" que age pela API da sessão; o fim e as vendas = a máquina pura nos casos determinísticos. O bloco **S** testa
  a sessão (identidades, botões e motivos, Tudo, antes/fechado, formação com aviso, trocar, Pronto → campeonato, pausa,
  aceleração, só olhar, a sala adulterada que congela, Minhas salas) e o **L9** a escalação (o ótimo contra a força
  bruta e contra qualquer troca de duas vagas).
- **As telas (o passo 3 do PR 1):**
  - O relógio do treino também PARA com a pessoa fora das telas da sala (o menu, a Entrada): `sessão.segurar("tela")`,
    junto com a página escondida (`segurar("pagina")`); a Entrada mostra "Leilão em andamento" com "Voltar à sala".
  - As abas Leilão · Escalação · Campeonato são próprias (`.lei-abas`, `nav` com `aria-current`), não o `TM.ui.sectorBar`
    (que rola de lado): cabem nos 8 tamanhos; a concluída troca o ícone pelo `circle-check`, sem emoji.
  - A barra da sessão: no celular os rótulos curtos ("Sair", "Som", "Regras", "Técnicos", "Vendas"; o nome inteiro no
    `aria-label`), os nomes completos ("Sair da sala", "Como funciona", "Participantes") a partir de 600 px e, no celular
    deitado, só os ícones na mesma linha das abas.
  - A barra de lance tem o valor que cada botão paga embaixo dele ("+5 / R$ 13"); a linha de cima mostra o retorno do
    toque por 2,5 s, senão o motivo do +1 apagado, senão "Seu máximo neste jogador: R$ X". "Conferindo…" (o ack perdido)
    e "passar o clube" só existem online: PR 2.
  - O "Começar o treino" fica no FIM da coluna da Criar, não numa barra fixa: fixa, ela ficava por cima dos campos nas
    larguras de celular (o `testar-sobreposicao` reprova). A Criar do treino não tem o Formato (PR 3) nem a duração e a
    dificuldade do 3D (PR 4); tem o tempo do lote em "Mais opções" e a duração estimada, medida com os robôs: ~0,9 × o
    relógio por lote quando todos passam rápido e relógio + 7 s quando ninguém passa (4 técnicos: 8 a 15 min; 8: 16 a 30).
  - O campinho do leilão tem sempre a proporção do celular (.62) e a carta pela largura dele (`cqw`); a separação das
    cartas (`separaCampo`) roda de novo quando a tela muda de tamanho. Com o .70 do Ultimate no PC, o goleiro encostava no
    zagueiro na 5-4-1 e na 3-5-2 (medido: folga −1,3 px; agora ≥ 8,7 px em todas as formações e tamanhos).
  - "Mais modos": o Leilão entra depois do Online 3D; 7 + 6 a partir de 790 px (o limite medido com a barra de 15 px é
    ~765), 5 + 5 + 3 de 760 a 789 px e 3 + 3 + 3 + 3 + 1 no celular.
  - A Entrada tem o título "Modo Leilão" (o sobretítulo da cena "mesa" já diz "Leilão"); o online aparece "Em breve" com
    os botões desligados. Uma rota da sala aberta sem sessão (depois de recarregar a página) oferece "Continuar o treino".
  - O "nada sobre nada" do `testar-leilao --tela` usa o critério do `testar-online3d` com a barra de lance (fixa) numa
    camada própria: o que rola por baixo dela não conta como encostar; no fim da rolagem, nada fica atrás dela.
- **A revisão do PR 1** (três lentes: regras e robôs, telas e celular, regressões no resto do TM):
  - **A conferência com estados pulados tem limites** (`confereSalto`; o `firebase()` do PR 2 se apoia nela): com o `seq`
    pulando 2 ou mais, a fase e a posição só andam; a `sem` só cresce, nos lotes, com lotes da janela (o lote de `a` e as
    posições depois dele até a de `b`; na repescagem, as da `sem`), na ordem da fila; o `seq` não passa das posições que
    podem ter aberto; cada lote novo é da janela e custou ≥ R$ 1 (o de `a` com líder, ≥ o lance, nunca para quem passou);
    quem não comprou não pagou; o lote da fila que ficou sem dono e fora da `sem` foi pulado, e ninguém pode comprá-lo no
    estado de `b` (o "pode" só diminui: vaga, máximo e "cabe" só caem com as compras). Antes, com o `seq` pulando 2, um
    lote de graça passava. **Depois do fim nada muda** (qualquer diferença é acusada) e todo vivo no fim tem o `f` refeito
    pelo completar a partir do `d` (antes, a troca dos completados com `seq`+1 passava). O `confereSozinho` ganhou as letras
    do `d`/`f`, a `sem` sem repetir, o lote aberto = o da posição `k` e o saldo ≥ as vagas que os lotes não ocuparam.
    L10: 5 935 pares honestos com saltos de qualquer tamanho (749 na repescagem, 123 no fim) e 34 adulterações com o `seq`
    pulando ou depois do fim, acusadas.
  - **Os testes de regra contra a conta feita no teste:** L1 com a fórmula das cotas (e o exemplo de 4 técnicos: 6, 18,
    18, 10), L3 com um caso positivo por formação (o 11º que só fecha cada uma) e os parciais (3º e 4º atacante, 5º
    zagueiro, 5º meia; 'posicao' quando nenhuma serve), L6 com o completar refeito (o melhor de fora que cabe, para quem
    tem menos, empate no menor índice). Cada um reprova a mutação que antes passava.
  - **A região ao vivo junta o que chega junto:** a sessão emite a venda e o lote novo na mesma conferência; trocado no
    mesmo quadro, o leitor de tela nunca ouvia o "Vendido para X por R$ Y". Agora vira uma fala ("Vendido para X por R$ Y.
    Jogador N de 52: …") e cada fala fica ≥ 1,2 s.
  - **Telas:** o retorno e o motivo da barra e o "−N fora da função" com tons escuros no claro (contraste ≥ 4,5:1); "Tudo
    ou nada" quebra em duas linhas e a Escalação tem 3 formações por linha até 1100 px; o foco não fica atrás da barra
    fixa (`scroll-padding-bottom` do documento com a altura dela, tirado ao sair da sala); as folhas deixam a tela inerte
    e prendem o Tab; o aviso da formação curto na barra ("Formação agora é 4-3-3 (não cabia na 4-4-2)", a frase inteira na
    região ao vivo) e o campo "Até R$ X"; 2 px entre o botão do bloco e o 1º item. O `--tela` passou a reprovar ENCOSTADO
    (< 2 px entre clicáveis) e texto fora do botão (o critério do `testar-sobreposicao` só via sobreposição) e mede o lote
    também com os blocos abertos (o padrão do PC).
  - **A tela guarda só os clubes do mundo-base, e só enquanto a pessoa está na sala** (o mundo inteiro ficava no heap até
    recarregar: 13,6 → 9,9 MB depois de sair do treino na pública, 12,4 → 9,3 na pro); a Criar gera o mundo e solta.

**Durante o PR 2** (o que o código real pediu de diferente do plano):
- **O banco falso** (`ferramentas/lib/banco-falso.mjs`, conferido no código do `@firebase/database` 1.0.7, o do firebase
  10.12.5): o servidor no Node e o SDK compat falso na página ou em Node, com o cache, as escritas pendentes, a transação
  pelo cache e o `.info`. O topo do arquivo diz o que ele imita e o que não imita. Três achados no SDK que mudam o código:
  - **A transação que aborta no `null` do cache nem pergunta ao servidor.** A 1ª rodada é na hora, com o cache local
    (`null` num caminho que ninguém ouve); se a função devolve `undefined` ali, o SDK encerra com `committed: false` e o
    `null` local. Por isso a `transacao` da `firebase()` OUVE o caminho e espera o 1º valor do servidor antes de rodar: o
    `feito: false` é sempre sobre um valor que veio do servidor. O "repete com o valor do servidor" do §3.3 só vale para a
    rodada que GRAVA (o servidor confere a base e responde "datastale").
  - **`set`/`update` cancelam as transações do mesmo lugar, de cima e de baixo** (`Error("set")`; a já mandada só se voltar
    "datastale"): ninguém grava com `set`/`update` dentro ou acima de `sala`/`vivo` enquanto transaciona neles.
  - **O ouvinte do SDK é chamado na hora** dentro do `on()` (cache pronto) e dentro do `set` de quem grava; a `ouvir` da
    rede entrega sempre depois, na ordem. E o `val()` devolve como LISTA o nó de chaves 0..n (a sessão já tinha `lista`).
- **A transação com a conexão caindo antes da resposta REJEITA** (`codigo: 'desconectado'`): o SDK cancela a transação já
  mandada (pode ter entrado). É o "Conferindo…" do §2.4: ler de novo depois da volta. A gravação comum (`set`/`update`)
  fica guardada e vai de novo na volta; o pedido de `onDisconnect` que estava no caminho o SDK esquece (rearmar a cada
  volta: `aoVoltar`).
- **A rede ganhou** (nas duas, para continuarem iguais): `testemunha(caminho, extra)` (grava `{...extra, ts: TS, n}` e
  devolve a hora que o servidor pôs; a marca `n` diz se a leitura depois do ack é a nossa — duas abas da mesma conta no
  mesmo `bate` dão `null`; o `.validate` opcional tem de aceitar o `n`), `aoVoltar`, `aoDesconectar(caminho)`
  (`gravar/atualizar/apagar/cancelar`; na memória roda no `_cair`), `reconectar()` e `fechar()`; os erros com `codigo`
  (`desconectado`, `permissao`, `disputa`, `sobrescrita`, `apagada`, `rede`; sem o banco do TM, `indisponivel`).
- **`horaServidor`** é o relógio MONÓTONO (`performance.now`) + a diferença da testemunha de menor ida e volta (janela de
  12); o relógio de parede que pula depois da calibração não mexe nela, e a amostra que não cruza a escolhida (o monótono
  parou com o aparelho dormindo) recomeça a janela. Antes da 1ª testemunha, `Date.now()` + `.info/serverTimeOffset`.
- **testar-leilao** ganhou o bloco **F** (a `firebase()` sobre o banco falso em Node, com o tempo de mentira) e a bateria
  comum do R e do F; o `testar-online3d.mjs` usa a biblioteca (24 ok).
- **A sessão online** (`leilao-sessao.js`: `criarSala`, `entrar`, `abrir` online, `conferirSalas`, `esquecer`, `limpaCodigo`;
  na sessão `aceitar`, `recusar`, `tirar`, `configurar`, `pronto`, `meuClube`, `comecar`, `passarClube`, `encerrar`,
  `assumir`, `reconectar`):
  - **carrega pelos ouvintes** (cada caminho baixa uma vez; os lotes são a maior parte dos bytes) e o motor só anda depois
    do 1º valor de todos: sem os batimentos, todo mundo pareceria ausente;
  - **ausente = sem bate fresco por 12 s** (o número do §3.3; o §1.4 dizia 10 s) ou "Sair da sala" (`tec.saiu`);
  - **os bots da sala online** ficam sempre DEPOIS das pessoas na ordem e são refeitos a cada mudança (o perfil pelo
    índice final, cores que nenhuma pessoa usa); a lotação conta pessoas + bots ≤ vagas; **o dono conta como pronto**;
  - **o Começar** grava os lotes por transação (só mantém os que já estão lá se forem IGUAIS aos deste aparelho; desde a
    revisão, abaixo) e só então a da sala, que
    confere a lotação contra o T dos lotes; **o pedido depois do Começar fica** (`depois: true`) para o passar o clube, e
    aceitar recusa; **tirar** põe em `recusados` (não pede de novo);
  - **a edição** troca antes da transação do pedido (como o Ultimate): se o pedido falhar, a edição fica trocada.
- **Três achados do motor online** (cada um com o teste que reprovava):
  - **o próprio lance a caminho**: o SDK monta a próxima transação do mesmo aparelho POR CIMA da que ainda não teve ack
    (sem `applyLocally`, o ouvinte não a vê); a transação do motor abortava sem rede e o motor tentava de novo no mesmo
    instante (um laço que o tempo de mentira acusou). Agora a ação que não fez nada sem o estado mudar espera o estado novo
    ou 0,5 s (`_abortou`);
  - **o candidato que nunca deixa fechar**: com o relógio adiantado, "passar o ausente" (desmentido pela testemunha:
    "voltou") era escolhido de novo a cada 0,5 s, sempre antes do fechamento; agora ele só volta com um bate novo da pessoa;
  - **o aparelho que dorme**: o relógio monótono para, a hora estimada atrasa e um lance no mesmo instante entrava depois
    do fim. A rede ganhou `salto()` (o relógio de parede × o monótono desde a última testemunha); acima de 1 s a sessão
    não age e pede uma testemunha na hora. Os dois relógios adiantando juntos não dão salto: aí só a testemunha antes de
    fechar segura (o O4 "adiantado" reprova sem ela).
- **A limpeza** vem antes de tudo (a sala vencida aberta fechava o lote atrasado e renovava a atividade); o bate da própria
  aba não conta como atividade, o das outras pessoas conta (a sala com alguém presente não vence).
- **O registro da venda**: quem fechou grava; se ele cai antes, qualquer presente grava o mesmo valor em 3 s.
- **Outra aba**: só cede para a sessão que começou depois (o `desde` no bate: a hora do servidor do 1º bate dela) e volta
  sozinha quando a outra fica 12 s sem bate.
- **"Conferindo…"** dura até o ack do 1º bate depois da volta (o que o servidor mandou antes dele já chegou) e responde
  pelo vivo; os botões online ficam desligados com a rede fora de dia (sem conexão, Atualizando…, Reconectando…, salto).
- **O lance velho guardado** de verdade é o do socket meio aberto: sem conexão a tela nem deixa dar lance (`conexao`); o
  lance que sobe atrasado tem a base conferida pelo servidor, roda de novo com o vivo novo e o `seq` recusa.
- **Os bytes medidos** (testar-leilao O3, por aparelho): 2 técnicos ~88 KB, 4 + 2 bots ~480 KB, 8 técnicos (104 lotes)
  ~1,06 MB; o §6 estimava ~2 MB. Um leilão de 8 baixa ~8,5 MB no total.
- **O `.validate` opcional** (`firebase/regras-leilao-validate.json` + `LEIA-ME-leilao.md`) ficou sem a regra do autor do
  lance: o líder é um número e as regras não o convertem em chave (uma regra que dá erro nega a gravação e pararia o
  leilão de quem publicar). Com o bloco publicado, a conta vinculada aberta em outro aparelho fica sem gravar (ver a
  revisão, abaixo: o "passar o clube" não serve para a mesma conta).
- **O `?leilao=`**: o `app.js` vai à Entrada com o código; a Entrada guarda o convite uma vez por carga da página
  (`TM.leilaoTela.convite()`), para a tela do online entrar sozinha.
- **testar-leilao O** (~8 s; o arquivo inteiro ~35 s, sem `--rapido` no CI): dez mutações da sessão reprovam (sem a
  testemunha, sem o salto, sem o passe do ausente, Começar sem conferir, sem a conferência, sem outra aba, sem o
  Conferindo…, sem a limpeza, sem escalonar). O banco falso só refaz a vista dos ouvintes do caminho mexido (antes, cada
  mensagem clonava e comparava os lotes inteiros de todo ouvinte: o leilão de 4 levava ~10 s de CPU).
- **As telas do online** (`leilao-tela.js`, o bloco LEILÃO do `styles.css`; v383):
  - **A Entrada** pela conta do TM (`TM.net`): sem ela (sem o SDK, sem internet) o cartão "Com os amigos online" fica com
    Criar sala e Entrar com código apagados e o porquê ("Sem conexão com o servidor agora…"); com a conta entrando,
    "Entrando na sua conta online…" (e, depois de 9 s, Tentar de novo); suspenso pelo fair play, o aviso (o
    `TM.fairplay.status`, não o `gate`, que escreve com emoji e volta ao Online). O convite do `?leilao=` entra sozinho uma
    vez, só com a conta pronta (sem ela, fica guardado). As Minhas salas online dizem "Leilão em andamento" (o índice do
    aparelho guarda o estado, não o lote da vez); o X de uma sala online que não está aberta só a tira da lista (`esquecer`:
    a pessoa continua na sala e volta pelo código); o da aberta é o Sair da sala. Voltar a uma sala online troca para a
    edição dela (a pro só com a chave).
  - **O código da sala** só aparece no Saguão, atrás do olho (o topo diz "Sala online"; as Minhas salas também): quem
    compartilha a tela não o mostra. O QR (o do Online 3D, agora exportado: `TM.online3d.qrSvg`) só com o código à
    mostra, porque ele leva o código.
  - **A Criar sala** é a mesma tela do treino com `{ online: true }`: os técnicos na sala são as VAGAS (2–8, contando os
    bots) e os bots de treino 0 a vagas − 1; o resumo e a liga falam "com a sala cheia". O seletor de escudo virou uma peça
    só (`editorClube`), usada na Criar e no Saguão (lá com as cores de outras pessoas apagadas: a sessão recusaria). O − N +
    e o botão da liga se atualizam no lugar (refeitos a cada toque, o mesmo botão tocado várias vezes ficava preso no
    valor velho).
  - **O Saguão** é refeito por SEÇÕES com chave (os batimentos chegam a todo instante: refazer tudo tirava o foco e o
    cursor do Meu clube); o foco do teclado volta ao mesmo botão (`data-foco`) e o cursor ao mesmo lugar. O Meu clube grava
    com "Salvar o clube" (uma transação por letra digitada seria demais); a formação vale no toque. A barra fixa do saguão
    fica à vista como a de lance (o espaço do fim da página e o `scroll-padding` contam com ela). No PC, duas colunas
    (o convite, os pedidos e os participantes; a configuração e o meu clube).
  - **A linha do participante** passa o selo e o Tirar para a linha de baixo quando falta espaço (em 390 px o nome sumia).
  - **A faixa da sala** (uma de cada vez, a mais grave): a sala alterada, as regras de outra versão (com "Atualizar" quando
    a sala é mais nova: o `ver()` ganhou `regrasSala`), outra aba (com "Usar aqui" = `assumir`), sem internet,
    Reconectando…, "Servidor cheio, tente em alguns minutos." (sem conexão por 15 s com a internet do aparelho ligada: o
    plano grátis do Firebase recusa a conexão de quem passa do limite, e o SDK só fica tentando) e Atualizando…. Criar,
    entrar e voltar a uma sala sem resposta em 15 s dizem o mesmo.
  - **Recusado, tirado e a sala encerrada** voltam à Entrada com o recado (os eventos saem ANTES de a sessão parar: a ida à
    Entrada vem no tique seguinte, já sem a sessão). O confirmar do TM (`.sheet-overlay`, camada 120) fica ABAIXO das folhas
    do leilão (130): os botões do dono dentro da folha Participantes fecham a folha antes de perguntar.
  - **A região ao vivo** fala quem entra, quem sai, quem fica pronto, o pedido novo (para o dono), o Pronto zerado pela
    configuração, a conexão (caiu, atualizando, de volta) e o leilão que começou, cada um uma vez (pela diferença do
    saguão, não pelo retorno das ações: assim não repete).
  - **A folha Participantes** só é refeita quando o que ela mostra muda (a chave), não a cada batimento.
  - Ganchos de teste no topo do `leilao-tela.js` (`TM.leilaoTela.estado()`, `TM.leilaoTela.ajustes` com `cheioMs` e
    `contaMs`, os seletores estáveis); o `testar-leilao --tela` T2 passou a conferir a Entrada sem o Firebase ("Sem conexão
    com o servidor"). Conferido num ensaio com o banco falso (dois a quatro aparelhos; não é o teste oficial, que é o
    `testar-leilao-online.mjs` do próximo passo): o fluxo criar → pedido → aceitar → Pronto → Começar, o convite pelo link,
    recusado, tirado, outra aba e Usar aqui, o Pronto zerado pela configuração, a queda (Reconectando… → Servidor cheio →
    de volta), o "Conferindo…" do ack perdido, a sala alterada e as regras mais novas; nada sobre nada (nem encostado, nem
    texto fora do botão, nem atrás da barra fixa) nos 8 tamanhos, no escuro e no claro, e nenhum erro de página.
- **O teste de navegador do online** (`ferramentas/testar-leilao-online.mjs`, o §4.3; o passo 4 do PR 2):
  - **Como é:** cada página do Chromium é um aparelho com o seu armazenamento; o SDK do gstatic é o falso, ligado ao banco
    falso (o mesmo `js/net.js` do TM por cima: login anônimo, nome, número); o servidor e as páginas no MESMO relógio
    acelerado (×6: Date, `performance.now` e os timers da página; cada página com o seu desvio e, no meio, o pulo
    `window.__relogioPula(ms)`, que entrou no `relogioAcelerado`); o servidor falso confere CADA gravação do vivo, como o
    bloco O do Node. As pessoas jogam por um piloto na página (decide como um robô com o perfil do seu índice e age pelos
    BOTÕES de verdade — +1, +5, +10, Tudo de dois toques, Outro valor + Dar lance, Passar — ou pela API da sessão). Os
    endereços do Firebase de verdade são bloqueados e contados, e uma prova (um pedido e um WebSocket a `*.firebaseio.com`)
    mostra que a guarda pega (G0).
  - **Os casos** (`--so dois,quatro,oito`): D1–D14 a sala inteira pela tela (criar, o código atrás do olho, o QR, Copiar
    convite e Compartilhar, o pedido pelo link e o aceite, o pedido pelo código e a recusa, as recusas — código curto, que
    não existe, sala cheia, Season Update sem a chave, regras de outra versão —, Pronto e Começar, a corrida de dois +1, o
    ack perdido, o lance velho, recarregar pelo `?leilao=` e pelas Minhas salas depois do deploy, o leilão até o fim pelos
    botões e a escalação até o "em breve"); Q1–Q6 4 páginas + 2 bots (os relógios +5 s e −5 s, o pulo de +60 s depois da
    calibração, quem some, passar o clube pela tela, a 1ª página que cai na metade e os bots que seguem); O1–O3 8 páginas
    (104 lotes) e os bytes; G0–G2. ~1, 2 e 3 min; no CI um job por caso.
  - **O que mudou do §4.3:** "quem some" é a página ESCONDIDA (`document.hidden` e o `visibilitychange`, o celular
    bloqueado), não a queda: a queda é a 1ª página que fecha (Q5). O "lance depois do fim" tem tolerância de 1,5 s de jogo
    (~0,25 s de verdade: o caminho da mensagem e a fila da página com o relógio ×6; um relógio de aparelho errado em
    segundos passa disso), e o "nenhum lote fecha antes do fim" continua estrito (a testemunha). Nas rodadas, o pior atraso
    foi 0 ms. O campeonato e o par do Online 3D da lista do §4.3 ficam para os PRs 3 e 5; o 3D aqui é só o
    `testar-online3d.mjs` de sempre, agora no CI (sem a senha, o caso do Viverde sai como "pulado").
  - **Achado:** quem voltava à sala DEPOIS do Começar com outra versão do TM (o deploy no meio) não via o aviso: o saguão
    "depois do Começar" saía antes da nota. Agora a nota vem também nele (D11 reprovava antes).
  - **O Voltar** de uma sala online nas Minhas salas, com a conta ainda entrando, pede para tentar de novo em instantes
    (não entra sozinho quando a conta fica pronta): o teste espera a conta. Fica assim (a tela redesenha com a conta pronta).
  - **Os bytes no navegador** (O3): ~1,0–1,1 MB por página no leilão de 8 com 104 lotes (8 a 9 MB no total), o mesmo do
    Node; o §6 foi atualizado.
  - **CI** (`.github/workflows/tm-testes.yml`): o job `node` (o `testar-leilao.mjs` e o `conferir-estilos.py`) e cinco jobs
    de navegador ao mesmo tempo (o `--tela`, os três casos do online e o `testar-online3d` com o TM servido na raiz), com o
    Playwright 1.56.1 como o `golaco-testes.yml`; o check `tm-testes` (o job final) só passa com todos. O workflow também
    roda quando muda o `golaco/tools/lib/navegador.mjs` (os testes do TM usam o servidor e o Playwright dele).
- **A revisão do PR 2** (três lentes: a sincronia, as telas e o resto do TM; cada achado conferido no código e com o
  teste que reprova antes e passa depois):
  - **O vivo apagado** (uma gravação de qualquer conta logada) fazia os aparelhos honestos refazerem o vivo inicial: o
    leilão recomeçava do lote 1, sem acusar nada. Agora o vivo que já existiu e some (ou que falta com vendas gravadas,
    também ao recarregar, e fora do estado `leilao`) congela a sala; antes de congelar, a sessão lê a `sala` (com a sala
    inteira apagada, o evento do vivo pode chegar antes do da sala).
  - **Os lotes do Começar** saíam da edição EM USO (a tela de início troca a edição sem recarregar e a sessão continua
    viva): a Season Update ia para uma sala pública. O Começar volta à edição da sala (como o `entrar()`; a pro só com a
    chave) e o "Voltar à sala" da sessão de agora também. Os lotes levam a edição (`ed`) e a liga; diferentes da sala,
    congela.
  - **Os lotes trocados no saguão** (mesmo T e liga) eram mantidos pelo Começar. Agora ele compara o CONTEÚDO (o texto
    canônico, como o Firebase guarda) e regrava os do mundo-base; no aparelho do dono, lotes diferentes dos que ele gravou
    congelam (a janela entre as duas transações). Os outros aparelhos NÃO refazem os lotes pelo próprio mundo-base: custaria
    o `generateWorld` (~0,2 s em Node, mais no celular) bem na hora em que o leilão começa, e um aparelho com outra versão
    do TM acusaria uma sala honesta; fica no nível "entre amigos" do §3.4.
  - **O bate a caminho** quando a sala é encerrada recriava `leiloes/{código}/bate/{uid}` para sempre. Quem vê a sala
    sumir apaga a sala de novo pelo mesmo socket (`rede.varrer()`; o socket é ordenado: vai depois de tudo o que o aparelho
    ainda tinha a caminho, e apagar não recria nada).
  - **A volta da página escondida derrubava o TM inteiro** (regressão nos outros modos): o `goOffline()/goOnline()` vale
    para a conexão toda, e o servidor rodava o `onDisconnect` da sala do Online 3D do anfitrião, da saída do convidado e das
    salas do Online e da Competição em grupo (quem cria a sala do 3D e vai ao WhatsApp mandar o código fica > 5 s fora).
    Agora a volta só fica "Atualizando…" até o ack do próximo bate; o `reconectar()` só vem com o socket PRESO (o bate sem
    ack em 3 s depois da volta, a conexão de pé) e nenhuma outra sala online do TM aberta (`TM.online3d.estado().fase`, a
    fila do aleatório `TM.net._mmA`; as salas do `online.js`/`groupcomp.js` não expõem estado: com o socket preso elas já
    estão sem conexão). Diferente do §3.3, que mandava reconectar em toda volta.
  - **O `.validate` opcional**: as recusas de uma gravação só caíam apagando antes (o `.validate` não vale para `null`).
    Regras nos PAIS, que valem quando um filho some e o pai continua: em `leiloes/$c` o `vivo`, os `lotes` depois do
    Começar e a `sala` não se apagam sozinhos; `sala` exige `meta`, `cfg` e `tec`; `meta` exige o dono, o estado, as regras
    e a criação; `tec/$uid` não perde a conta sozinho. Conferido com um avaliador das regras ligado em cada gravação do
    bloco O (6 673 gravações): nenhuma honesta recusada além do bate da aba velha (sem efeito) e do bate que chega depois
    de a sala ser encerrada (que deve ser recusado). Ainda passam em duas ou três gravações o registro da venda e o técnico
    inteiro (o LEIA-ME diz).
  - **A conta vinculada em dois aparelhos com o bloco publicado**: o "passar o clube" que o LEIA-ME e este plano
    prometiam não existe para a mesma conta (o 2º aparelho entra direto como o mesmo técnico, sem pedido, e o
    `passarClube` exige outra conta). O LEIA-ME foi corrigido ("jogue no aparelho em que entrou"); trocar só a conta de
    autenticação de um técnico (o pedido com o `auth` novo quando o servidor recusa o bate, o dono aceita e a regra do
    `tec/$uid/auth` deixa) fica PENDENTE, para quando o dono publicar o bloco.
  - **As telas** (o caso `telas` novo no `testar-leilao-online.mjs`, T1–T8, com nomes de 16 letras, o máximo do TM.net):
    o número do perfil e o "VOCÊ" nunca encolhiam e o nome sumia ("M." no pedido em 820×1180 e 844×390): agora o nome tem
    a prioridade e o resto desce; os botões do pedido descem pela largura da COLUNA (container query; no PC a coluna do
    saguão tem ~380 px); o "lidera" do placar fica sempre à vista; o Salvar do clube nunca apagava (o Firebase devolve as
    chaves em outra ordem: compara pelo `limpaClube`); pelo teclado, depois de Aceitar ou Recusar, o foco ia ao BODY (agora
    ao próximo pedido ou ao rótulo da seção, também com os botões apagados durante a ação); a sala congelada aparecia "em
    andamento" na Entrada e nas Minhas salas (agora "Sala parada"/"Parada"); a linha das Minhas salas começa pelo estado e
    quebra em duas no celular; com a conexão de pé e a sala atrasada, a barra diz "Atualizando a sala…"/"Reconectando…"
    (dizia "Sem conexão").
  - **Testes novos**: O7 (o vivo apagado, também ao recarregar; os lotes trocados no saguão; a edição trocada antes do
    Começar; o bate a caminho depois de encerrar) e O8 (a volta com o socket bom não reconecta e a sala de outro modo
    continua; com o socket preso, só sem outra sala aberta) no bloco O; o caso `telas` (um job a mais no CI do TM).

**Durante o PR 3** (o que o código real pediu de diferente do plano):
- **Em resumo** (o que o dono precisa saber; os detalhes nos quatro passos abaixo): todos os jogos SIMULADOS (o 3D contra
  bot é do PR 4, você contra um amigo em 3D é do PR 5); o mata-mata é o padrão; o jogo de uma pessoa contra um bot tem o
  "Simular partida" e o prazo de 2 min, que só corre com ela presente; **quem some não é simulado pelo prazo sozinho**: os
  jogos dele esperam (o prazo parado) até ele voltar ou o dono tocar em "Simular os pendentes" (só online, 8 s depois de a
  rodada abrir; com o dono fora há mais de 5 min, qualquer técnico presente — ver "A revisão do PR 3"); quem sai da sala conta como bot; a prorrogação do mata-mata vai até o 1º gol (gol de ouro) e depois os
  pênaltis, sem os expulsos; o misto com 2 técnicos é um jogo de pontos e a final; o melhor time é a soma das notas dos 11;
  o 2D do Ultimate passou a mostrar o escudo desenhado e as cores do clube. Os testes de navegador
  online acharam e corrigiram dois defeitos: o 2D que não abria depois do "Simular partida" e, com o `.validate` publicado,
  o aparelho que perdeu o clube preso em "Reconectando…".
- **O núcleo e o motor** (o passo 1: `js/engine.js`, `js/leilao-camp.js`, o bloco C do `testar-leilao.mjs`):
  - **O motor sorteia só com `Math.floor/max/min/round/random`** (nem o `abs` do §1.7; nada de `exp/log/pow/sin`) e não
    percorre chaves de objeto; os dois `sort` (as substituições e os batedores dos pênaltis) têm comparador e o `sort` é
    estável em todo navegador desde 2019 (com 11 e sem banco nem há substituição). As contas são em ponto flutuante IEEE (o
    JS não funde operações): o mesmo resultado em todo aparelho, e o C5 confere num TM carregado do zero.
  - **`semLesao`** pula o sorteio da lesão inteiro (`!opts.semLesao && Math.random() < …`): sem a opção, o motor é o de
    antes — 960 casos (60 sementes × 8 conjuntos de opções × elencos de 11 e de 18) iguais aos da main, eventos inclusive.
    O C7 compara com a `origin/main` quando o git a tem e SEMPRE com a referência gravada `ferramentas/dados/motor-ref.json`
    (o CI faz o checkout raso, sem a `origin/main`); mudança de propósito no motor = `--gravar-motor` e dizer no PR.
  - **O gol de ouro não mexe no motor**, que já aceita `startMinute/endMinute/startScore` (e o `excludeIds/yellowIds` do
    `resimRest`): os 91'–120' com os expulsos dos 90' fora e os amarelos valendo, cortados no 1º gol (o lance do gol e um
    "full" no mesmo minuto). A estatística é a dos 90' (a prorrogação guarda só o placar e os lances). Os pênaltis vão sem
    os expulsos (a prorrogação do TM de hoje deixa o expulso bater). Em 1500 jogos de dois times do leilão: 33% vão à
    prorrogação, 59% delas acabam no gol de ouro (em 85% desses a prorrogação do motor seguiria até os 120') e o resto nos
    pênaltis.
  - **O nó `jogos/{id}`** ganhou `ab` (os técnicos), `motivo` ('pedido' = a pessoa tocou em Simular, 'prazo', 'abertura',
    'dono' = Simular os pendentes) e, no `aberto`, um relógio que para: `{ e: 'aberto', ini, resta, parado? }`. O "só corre
    com alguém do jogo presente" é `pausar` (pela hora do último batimento dela, não pela de quem percebeu) e `retomar`. O
    `aberto` só existe no jogo de uma pessoa contra um bot; bot × bot e, até o PR 5, pessoa × pessoa vão direto a
    `reservado` ('abertura'). O reservado simulado qualquer aparelho completa (todos calculam o mesmo; a transação só grava
    sobre o reservado com a MESMA trava). O 3D já tem o `inicio`, o prazo de 2 × duração × 1,3 + 8 min e o W.O. de quem
    reservou nas funções puras; quem os usa é o PR 4.
  - **Os ids** dizem a fase e o lugar: `r{rodada}j{k}` na fase de pontos e `m{rodada do mata-mata}j{par}` no mata-mata (o
    par é o lugar na chave: `m2j0` = o vencedor de `m1j0` × o de `m1j1`). Nenhum nó de chaves 0..n (o Firebase devolveria
    lista).
  - **O resultado gravado** (`res`): o do motor nos 90' (`score`, `events`, `stats`; `sentOff` só se houver; sem
    `injuries`) e, no mata-mata empatado, `pror` (`score`, `events`, `ouro`) e `pen` (`score`, `winner`, `kicks` sem o
    objeto do jogador: `{ side, name, scored, id }`); `placar` (o que conta) e `v` (o vencedor; -1 = empate, só na fase de
    pontos). ~2,6–3,2 KB por jogo: os 56 jogos dos pontos corridos com 8 técnicos somam ~170 KB, baixados por página. A
    conferência recalcula o simulado e compara pelo texto canônico (`canon`: sem vazios, chaves em ordem, como o Firebase
    guarda).
  - **O mando alternado** pelo método do círculo: o mandante é quem está na posição ímpar (cada técnico desce uma posição por
    rodada). Dentro de cada turno ninguém faz 3 jogos seguidos com o mesmo mando; |casa − fora| ≤ 1 no turno único e igual
    no turno e returno. O returno espelha o turno NA MESMA ORDEM (ninguém joga contra o mesmo duas vezes seguidas): entre o
    fim de um turno e o começo do outro pode haver 3 seguidos (o mando é neutro de qualquer jeito). Os técnicos entram nas
    vagas do círculo pela semente.
  - **As folgas do mata-mata** ficam nos pares espalhados pela chave (a inversão dos bits): duas folgas só se encontram na
    2ª rodada quando falta jogo (5 técnicos: 3 folgas e 1 jogo).
  - **O confronto direto é recursivo** (os empatados num grupo menor voltam ao confronto só entre si); o grupo que não
    diminui vai ao sorteio (uma permutação dos técnicos pela semente da sala) e por fim ao técnico. Tudo pela ordem do
    calendário: o C2 embaralha as chaves do objeto e a vista sai igual.
  - **A classificação final** do mata-mata e do misto: até onde cada um chegou; dentro disso, a campanha nos jogos que fez
    (mata-mata) ou a posição na fase de pontos (misto). **O misto com 2 técnicos** é um jogo de pontos e a final entre os
    mesmos dois (a regra "até 4, os 2 primeiros"). **O melhor time** = a soma dos overall dos 11 do leilão (sem o −1/−2
    da função).
  - **O `.validate` opcional** já aceita o fluxo honesto dos jogos (só `jogos/$j/res` grava uma vez). As regras da hora
    (`ini`, `trava`, `inicio` e `ts` iguais a `now`) e das transições (o feito não muda, o reservado só do aberto ou do nada,
    o 'prazo' só com `now ≥ ini + resta`) ficam para o passo da sessão, conferidas com as gravações de verdade.
  - **testar-leilao C** (~5 s; o arquivo inteiro ~52 s): C1 105 calendários, C2 600 tabelas contra a conta do teste (o
    confronto direto decidiu 44 vezes, 1 recursivo, o sorteio 62) e 1800 com as chaves embaralhadas, C3/C6 280 chaves, C4
    1500 jogos, C5 120 jogos iguais noutro aparelho, C7 o motor, C8 a máquina e o campeonato inteiro por 3 aparelhos ao
    mesmo tempo na rede em memória (cada jogo reservado e gravado uma vez, o prazo parando e voltando, a mesma vista em
    todos, as adulterações acusadas). Dez mutações reprovam: sem o corte do gol de ouro, sem o confronto direto, sem o
    recursivo, gravar duas vezes, o motor sem o `semLesao`, o motor mudado sem a opção, pessoa × bot sem o prazo, a camisa
    fora da vaga, sem o mando alternado e as folgas sem espalhar.
- **A sessão** (o passo 2: `js/leilao-sessao.js`, as funções puras novas do `js/leilao-camp.js`, o bloco K e o KO do
  `testar-leilao.mjs`, o `.validate` opcional):
  - **O formato na sala** é `cfg.formato` = `'mata'` (o padrão), `'pontos'` ou `'misto'` (os nomes do núcleo;
    `formatoDe` aceita "mataMata" e "pontosCorridos"). Vem da Criar (treino e online) e do `configurar` no saguão, que zera
    os Pronto como as outras opções. `duracaoEstimada({ T, tempo, formato, tresD?, duracao3d? })` dá o leilão (a régua do
    PR 1), o campeonato por rodada (simulado: 30 s a 2 min; 3D: 2 × duração + 4 a 2 × duração × 1,3 + 5 min; 8 técnicos
    em pontos corridos com 3D: 2,8 a 3,6 h) e o total; `jogosDe(formato, T)` conta os jogos.
  - **O campeonato nasce na transação do `camp`** (só do estado `escalacao`: dois aparelhos ao mesmo tempo = uma vez),
    que grava `meta.camp` = a hora do servidor. O calendário e a chave NÃO são gravados: são função pura do formato, do T
    e da semente (o §3.2); a transação congela o que eles leem. A sala passa a `fim` (`meta.fimCamp`) por outra transação,
    quando a vista diz que todos os jogos estão feitos.
  - **Quem age** nos jogos da rodada da vez: os mesmos candidatos do motor do leilão (`_programa`), escalonados (1,5 s × k)
    e com a testemunha da hora em toda decisão por prazo. Cada aparelho começa por um jogo diferente (o seu lugar entre os
    presentes): menos transações disputadas no mesmo nó. Bot × bot e pessoa × pessoa: reservados e simulados na abertura.
    Pessoa × bot: `abrir` com a pessoa presente; a pausa marcada para 12 s depois do último batimento dela (a testemunha
    confirma que ela sumiu; o prazo guarda o que restava desde esse batimento); `retomar` quando ela volta; vencido, o
    `reservar` pelo prazo. **No treino a pessoa está sempre presente**: o relógio do treino é que para fora das telas da
    sala e com a página escondida. Quem reserva grava na hora; o resultado é calculado DENTRO da transação a partir do nó
    que o servidor tem (a trava e as escalações gravadas; com memória), e só grava sobre o reservado com a mesma trava.
    No treino, uma ação do campeonato que não fez nada espera 50 ms (sem isso, um "cedo" de arredondamento do relógio
    acelerado voltaria na hora); as do leilão continuam iguais à máquina pura.
  - **"Quem some" segue o §1.4 e o §8 ("Recusado")**: os jogos dele ESPERAM (o prazo parado) até ele voltar ou o dono
    tocar em "Simular os pendentes"; os outros jogos da rodada andam. **Quem sai da sala** ("Sair da sala", `tec.saiu`)
    conta como bot nos jogos (`tipos`): contra um bot, simulado na abertura; contra uma pessoa, o prazo é o dela.
  - **As ações da pessoa**: `simular(id?)` (o "Simular partida": reserva com a trava do servidor, motivo `'pedido'`, simula,
    grava e SÓ ENTÃO responde com o nó feito; se outro aparelho chegou antes, responde com o resultado dele),
    `simularPendentes()` (só o dono; motivo `'dono'`; o 3D em andamento fica), `partida(id)` (os dois times pelas
    escalações GRAVADAS no jogo, para o "Ver o jogo" no 2D) e `ver().camp` (rodadas, tabela, chave, artilharia, o fim com
    o campeão, a classificação, o melhor time e as somas; o "seu jogo" com o prazo, `podeSimular` e o motivo; folga,
    eliminado, pendentes e `podePendentes`). Eventos `'jogo'` (gravado) e `'rodada'` (abriu; a 1ª ao chegar ao camp).
  - **A escalação** mudada (formação ou troca à mão) vale no próximo jogo que não começou: a reserva grava a do momento
    (K3: a F2 trocada com o jogo aberto vai nele; a F3, depois de ele começar, vai no próximo).
  - **A conferência dos jogos** (decisão: o §3.3, "todo resultado simulado é recalculado"): cada nó novo ou mudado é
    conferido UMA vez por aparelho (o `conferirJogo`: os times da vez, as escalações só com jogadores do técnico nos
    grupos dele e o simulado RECALCULADO com a semente — de todo jogo simulado, não só bot × bot); a vista nunca
    recalcula (lê o `res` gravado). Mais a máquina só para a frente: o feito não muda; o reservado só vira o feito dele
    (a mesma trava, os mesmos times, escalações e modo; voltar ao aberto daria uma trava nova, o "jogar de novo"); um jogo
    que some, o nó inteiro apagado e um id fora do calendário. Qualquer um congela a sala (`alterada = 'jogos'`,
    `alteradaJogo = { id, motivo }`). O nó com o mesmo texto da última vez não passa de novo pelo texto canônico.
  - **A limpeza** conta os passos dos jogos (e `meta.camp`/`fimCamp`) como atividade: a sala no campeonato com um jogo
    gravado há 2 h e a meta de 25 h atrás fica (antes sumia); a do fim some 24 h depois (KO "limpeza").
  - **Recarregar**: o treino volta pelo armazém com o relógio de onde parou (nunca antes da hora dos jogos); parado no
    meio do prazo do jogo da pessoa, o campeonato inteiro sai igual ao de quem não recarregou (K2: os 18 jogos do misto
    com 6, jogo a jogo). O online volta pela sala (KO "dois": quem fecha e abre de novo vê tudo gravado).
  - **As telas** só ganharam o estado `fim` (as abas, a rota da sala, a caixa da Escalação) e as Minhas salas dizem
    "Campeonato" e "Encerrada"; a aba Campeonato (que ainda diz "em breve") é o próximo passo. O O3 do Node aceita a sala
    já no `fim` (só de pessoas, o campeonato anda sozinho em segundos).
  - **O `.validate` opcional** ganhou `jogos/$j` (o feito não muda; o reservado só do nada ou do aberto; o feito só do
    reservado com a mesma trava; o reservado pelo prazo só com `now ≥ ini + resta`; `resta` até 2 min e sem crescer; `ini`,
    `trava`, `inicio`, `ts` = `now`) e `meta.camp`/`fimCamp` = `now`. O avaliador das regras (a semântica do `.validate`)
    virou parte do KO (`avaliadorRegras`, lendo o próprio JSON): 2 945 gravações do campeonato online, nenhuma recusada;
    10 adulterações recusadas. O LEIA-ME diz o que ainda passa (o resultado inventado, apagar um jogo: os aparelhos
    congelam a sala).
  - **Os bytes**: no campeonato de 8 em pontos corridos (56 jogos), ~500 KB baixados por aparelho no banco falso (os jogos,
    os batimentos e as presenças).
  - **testar-leilao K** (~5 s): K0 a duração e o formato; K1 15 treinos (1 pessoa e 1–7 bots, os 3 formatos) até o campeão,
    219 jogos (37 pelo Simular, 32 pelo prazo); K2; K3; K4 cinco adulterações. **KO** (~10 s): dois, limpeza, quatro (±5 s,
    o pulo de +60 s, quem some e volta, quem some de vez e o dono) e oito (quem sai). O arquivo inteiro: 17 blocos em ~67 s.
    Sete mutações da sessão reprovam: sem os jogos na limpeza, sem a testemunha no prazo do jogo, sem pausar, sem a volta do
    reservado, a escalação de quando a rodada abriu, retomar sem a pessoa e sem a conferência do resultado.
- **As telas** (o passo 3: `js/leilao-tela.js`, o bloco LEILÃO do `css/styles.css`, `js/matchview.js`, `js/pitch2d.js`,
  `js/ui.js`; v384):
  - **O Formato** na Criar (treino e online) e no Saguão (o dono muda; zera os Pronto): 3 cartões com o ícone (`swords`,
    `list`, `layers`), a frase e "N rodadas com T técnicos · ~X a Y min" (`TM.leilaoCamp.duracaoEstimada`, o simulado); o
    resumo da Criar e o Saguão dizem a duração do leilão e a do campeonato. Os cartões ficam em coluna em todo tamanho (a
    frase quebra dentro do botão; em 3 colunas não cabia em 620 px).
  - **A aba Campeonato** lê só o `ver().camp`: o cabeçalho (o formato e "Rodada N de M · 1º turno"), **Seu jogo**
    (`.next-match`: os dois escudos desenhados, o clube e o técnico; contra um bot o prazo "Simulado sozinho em M:SS" pela
    hora da sala, "Prazo parado em M:SS" e o **Simular partida**; contra um amigo "simulado ao abrir a rodada" até o PR 5;
    feito, o placar, "Vitória/Derrota (nos pênaltis, no gol de ouro)" e o Ver o jogo; folga e eliminado dizem isso), **a
    rodada à mostra** (‹ › por todas, começando na da vez; cada jogo com o estado — "Simulado · pênaltis 4 × 3", "Simulado
    · gol de ouro", "Esperando", "Simulando…", "Esperando a rodada", "A definir" — e o Ver o jogo; nada de "Jogando em 3D"
    ainda), **a tabela** (pontos e misto; os classificados do misto marcados; V/E/D somem abaixo de 400 px para a tabela
    não rolar de lado), **a chave** (mata-mata e a fase final do misto; as rodadas uma embaixo da outra, em 3 colunas no
    PC com 3 rodadas; as folgas na própria rodada, o vencedor em verde) e **a artilharia** (os 5 primeiros, com empate na
    posição). No PC e no celular deitado, duas colunas (Seu jogo e a rodada; a tabela, a chave e a artilharia).
  - **Simular os pendentes** só no online e só 8 s depois de a rodada abrir (os jogos dos bots e os de amigo contra amigo
    são simulados na abertura, escalonados: o botão piscava a cada rodada). No treino não aparece: o único jogo que espera
    é o da própria pessoa, que tem o Simular partida.
  - **O fim** (§1.8): o campeão no pôster do fim de jogo do TM (`md-poster fim`, escuro nos dois temas, como o de sempre)
    com a coroa, o escudo desenhado, o técnico, a campanha ("Final: 2 × 1 contra X", "31 pontos em 14 jogos") e a pílula
    "Você é o campeão" ou "Seu lugar: Nº"; a classificação final (até onde cada um foi: Campeão, Vice, Semifinal, Quartas
    de final, "Fase de pontos · Nº", ou os pontos); o artilheiro (com quantos empataram) e o melhor time pela soma das
    notas; Voltar e Criar outra sala. A rodada, a tabela, a chave e a artilharia continuam embaixo para consulta.
  - **O "Ver o jogo"** é a rota `leilao-jogo` ({ id }): o `TM.matchview.play` com o resultado GRAVADO (cópia), `pauseSide`
    null (sem o botão de pausa: o `resimRest` só é chamado pelo "Retomar" da pausa, que só existe com um lado; e sem o 3D: o
    `tm3d.js` só entra com `pauseSide`), depois a `prorrogacao` com `golDeOuro` e os `pen-shootout` com os `kicks` gravados.
    O "Simular partida" chama `simular()` e só abre o 2D com a resposta (o jogo já feito). A rota fica fora das rotas da sala:
    no treino o relógio para enquanto a pessoa vê o jogo. O motor do 2D não sorteia nada no Ver o jogo (o teste conta as
    chamadas do `TM.engine.simulate` que vêm do `matchview.js`: 0); as falas de ambiente do feed continuam com
    `Math.random` (só texto, não mexem no resultado).
  - **Fora do leilão** (§3.7): `TM.ui.escudoUT(t, cls)` desenha o escudo do Ultimate de um time sem clube nem seleção
    (`{ forma, simb, cor }` do Ultimate ou `{ escudo: "forma|simb", cor, sigla }` do leilão) e é usado pelo `escudoDe` do
    pôster, pelo `crestOf` do 2D e pelo dos pênaltis; o `pickColors` do Campo 2D e a cor do lance do gol leem `t.colors`
    depois do clube e da seleção; a `prorrogacao` com `golDeOuro` diz "PRORROGAÇÃO · GOL DE OURO", "o 1º gol acaba o jogo"
    e marca o gol (também o de pênalti). Sem `escudoUT`, `colors` e `golDeOuro`, nada muda — mas **o time do Ultimate (e os
    adversários dele) já tinham `escudoUT` e `colors`**: no 2D do Ultimate passam a aparecer o escudo desenhado e as cores
    do clube (antes, sem escudo e com o azul/vermelho de reserva). A rota `prorrogacao` passou a chamar o `E()` (o `el` do
    módulo era preenchido só pelo `play`).
  - **A região ao vivo** fala a rodada que abre ("Semifinal começou"), o fim do MEU jogo com o placar e o campeão; da
    Escalação, quem já confirmou o Pronto vai sozinho ao Campeonato quando ele começa. O foco do teclado volta ao mesmo
    botão quando a aba se refaz (o ‹ ›, o Simular, o Ver o jogo; o ‹ que apaga passa ao ›).
  - **Ganchos de teste** (no topo do `leilao-tela.js`): `TM.leilaoTela.estado()` ganhou `prazo`, `rodadaVista` e `jogo`;
    seletores estáveis `.lei-fmt[data-fmt]`, `.lei-simular`, `.lei-pend-bt`, `.lei-rodada[data-rodada]`,
    `.lei-jogo[data-jogo][data-e]`, `.lei-jg-ver`, `.lei-ch-jogo[data-jogo]`, `.lei-campeao`, `.lei-class`, `.lei-dest`.
  - **A partida comum no 2D não mudou**: o placar do `matchview` (clubes, seleção e um time sem nada), o cabeçalho do Campo
    2D e a `prorrogacao` sem `golDeOuro` saem com o MESMO HTML na main (c6c39bd6) e no branch (conferido no navegador, com o
    sorteio preso).
  - **testar-leilao --tela** (58 itens em ~324 s; antes 38 em ~224 s): T2 o Formato na Criar; T8 o Pronto leva sozinho ao
    Campeonato; T11 Seu jogo (o prazo andando pelo relógio da sala, os dois escudos), o tema claro, a Escalação que "vale a
    partir do próximo jogo", o Simular partida que só abre o 2D com o jogo JÁ feito (o `TM.ui.go` vigiado), o 2D sem o botão
    de pausa e sem sorteio vindo do `matchview.js` (o `TM.engine.simulate` vigiado pela pilha: a conferência da sessão também
    simula, por outro caminho), o estado de cada jogo e o ‹ › com o foco; T12 o mata-mata de 4 até o campeão pela tela, o fim
    (o pôster, a classificação na ordem da sessão, o artilheiro, o melhor time, Voltar e Criar outra sala) e a região ao vivo;
    T13 Pontos corridos com 8, Pontos + mata-mata com 8 e Mata-mata com 6 até o campeão pela tela — 24 jogos vistos no 2D com
    o placar dos 90' conferido contra o gravado, as prorrogações (o gol de ouro) e os pênaltis também — e nada sobre nada em
    96 telas do Campeonato e do fim (8 tamanhos, escuro e claro; a tabela sem rolar de lado; só escudos desenhados). O
    `testar-sobreposicao` nas rotas `leilao` e `leilao-criar`: 0 nos 7 tamanhos.
  - **testar-leilao-online D14** deixou o "em breve": as duas páginas vão sozinhas ao Campeonato, a Final de amigo contra
    amigo é simulada ao abrir a rodada (motivo `abertura`), o mesmo resultado e o mesmo campeão nas duas; D14b o Ver o jogo
    com o placar gravado, sem pausa e com os escudos desenhados. O campeonato com o prazo vencido e o jogo reaberto no online
    pela tela (o resto do §4.3) ficou para o passo 4 (abaixo).
  - **Achados pelos testes**: o campeão não era falado para quem estava no Ver o jogo quando o campeonato acabou (agora, ao
    voltar ao Campeonato, uma vez por sala); no teste, com o relógio do treino a ×40, os 60 s da escalação passavam antes de a
    tela chegar a ela (o teste volta o relógio ao normal no fim do leilão).
- **O teste online do campeonato e o CI** (o passo 4: `ferramentas/testar-leilao-online.mjs`, `ferramentas/lib/
  regras-leilao.mjs`, `.github/workflows/tm-testes.yml`):
  - **O campeonato entrou nos casos que já fazem o leilão** (do leilão até o campeão, com o banco falso em todas as páginas e
    o relógio ×6), um formato em cada: `dois` o MISTO com 2 (a Criar sala com "Pontos + mata-mata"; a rodada de pontos e a
    Final de amigo contra amigo simuladas ao abrir a rodada; D14, D14b), `quatro` os PONTOS CORRIDOS com 6 (as 4 páginas e
    os 2 bots; 30 jogos) pela tela (Q7–Q15) e `oito` o MATA-MATA com 8 (O4–O8). O misto de verdade (com as semifinais) fica
    com o Node (K1, KO quatro) e o `--tela` (T13: misto com 8): no online com 2 ele é o caso mínimo. O CI continua com um
    job por caso (~1, 3 e 3 min; o `telas` ~15 s).
  - **O que o servidor confere em todo caso**: a história de cada nó `jogos/{id}` (como o KO: uma reserva e um resultado,
    o último, com a mesma trava, os mesmos times e as mesmas escalações; o reservado pelo prazo só com a hora do SERVIDOR
    além do prazo e 2 min correndo) e as regras opcionais em CADA gravação das páginas (G3: o avaliador saiu do
    `testar-leilao.mjs` para a `lib/regras-leilao.mjs`). Todas as páginas veem a mesma vista (rodadas, tabela, chave,
    artilharia, campeão) e os nós dos jogos de cada uma são os do servidor (pelo texto canônico); ninguém congela a sala.
  - **quatro, pela tela** (cada página tem um piloto no Node que toca em "Simular partida" quando a política deixa e passa
    pelo 2D que abre): a escalação (P1 pelo Pronto, as outras pela API, logo no fim do leilão: os 60 s dela são 10 s de
    verdade) e o dono que caiu no leilão volta pelo link `?leilao=` com o relógio −5 s (é da sala: volta, não pede); o
    "Simular partida" em cada página (14 toques) abre o 2D só com o jogo gravado também na vista da página, o placar do 2D
    = o do servidor, sem o botão de pausa, com os escudos desenhados e nenhum sorteio do `matchview.js`; o prazo de 2 min
    com o relógio de P1 +5 s — a tela mostra o prazo pela hora do servidor (0,1 a 1,1 s de diferença em 66 amostras: o
    arredondamento do M:SS) e o jogo é simulado pelo prazo ~0,2 s depois de vencer, com 120 s correndo; a página que CAI
    no meio (P3, `banco.derrubar` com o prazo correndo contra um bot) — as outras seguem (os outros jogos da rodada saem),
    o prazo dela para no servidor e ninguém reserva o jogo enquanto ela está fora; de volta, o prazo corre de novo e ela
    simula pela tela; recarregar no meio (P2b volta pelo `?leilao=` à aba com a mesma vista; o jogo reaberto não joga de
    novo: a história de cada jogo tem uma reserva só); o dono toca em "Simular os pendentes" pela tela com P3 escondida e o
    prazo dela parado; nada sobre nada no meio (o dono, com a caixa dos pendentes) e no fim (a tabela e o pôster) em
    360×740, 844×390 e 1280×800, escuro e claro, com a tabela sem rolar de lado e só escudos desenhados.
  - **oito**: a escalação pela tela em duas páginas e pela API nas outras 6, o campeonato com todos prontos, a mesma
    chave e o mesmo campeão nas 8 e no servidor (os 7 jogos pela abertura), o Ver o jogo (a Final nas duas, as semifinais na
    1ª), nada sobre nada no fim do mata-mata e os **bytes**: a escalação e o mata-mata com 8 baixam ~28–30 KB por página; com
    o leilão, o maior 1,04–1,10 MB por página e 8,3–8,8 MB as 8 em duas rodadas (§6; os pontos corridos com 8, ~0,5 MB por
    aparelho no KO).
  - **Achados e corrigidos**: (1) o "Simular partida" às vezes não abria o 2D (1 toque em 14 no 1º Q10): a resposta da
    transação chegava antes do dado novo pelo ouvinte, a rota do 2D lia a vista, não achava o jogo feito e voltava ao
    Campeonato — agora a tela espera o jogo gravado aparecer na vista (no máximo 8 s; `quandoNaVista`); (2) com o
    `.validate` publicado, o batimento que está a caminho quando o dono passa o clube a outro aparelho é recusado (a conta
    já não é da sala) e a sessão tomava a recusa por queda de conexão: o aparelho velho, que só olha, ficava em
    "Reconectando…" — agora a recusa por permissão (e o ack que falta depois de a conta deixar a sala) não muda o estado da
    conexão (caso `passar` do KO, com as regras VALENDO para o bate e a pres: reprova antes, passa depois). O G3 separa essa
    recusa como esperada (o batimento ou a presença de uma conta que não está mais em `sala/tec`).
  - **Medido** (local, Chromium 141, 4 CPUs): `dois` 20 de 20 em ~53 s; `quatro` 20 de 20 em ~153 s; `oito` 13 de 13 em ~171
    s; `telas` + `dois` 29 de 29 em ~75 s; `oito` + `dois` 29 de 29 em ~226 s; `telas` + `quatro` 29 de 29 em ~165 s; o Node
    inteiro 17 de 17 blocos em ~59 s. Cada caso rodou duas vezes inteiro e verde depois das correções (antes delas, o
    `quatro` reprovou o Q10 — o 2D — numa rodada e o G3 — o batimento — noutra).
  - **Lições**: o piloto pela tela que espera o ESTADO (o jogo aberto no servidor, a página parada na aba) e não um tempo
    fixo aguenta o relógio ×6; o acontecimento que depende do sorteio do calendário (a queda, os pendentes) se procura no
    servidor (o 1º jogo da pessoa contra um bot a partir da 2ª rodada, com o prazo correndo) e a política do piloto segura o
    toque até ele acontecer — sem deadlock: se o acontecimento não vier, o prazo simula o jogo; a ação que abre uma tela a
    partir da resposta de uma transação espera o dado chegar à vista (o ouvinte entrega depois).

**A revisão do PR 3** (três lentes: regras, telas e regressão; os scripts dos revisores sobre o banco falso viraram casos do
KO):
- **O prazo corria sem ninguém do jogo presente** (regras, médio): só parava se OUTRO aparelho visse a pessoa sumir e
  gravasse o `pausar`; sozinha na sala (o outro técnico saiu ou nunca abriu) ou com todos de celular travado, o prazo
  seguia e, na volta, o próprio aparelho simulava o jogo pelo prazo em 0,1–0,3 s. Agora o `bate/{uid}` leva a presença
  contínua: `ant` (o bate anterior desta conta), `cont` (desde quando ela está sem buraco de mais de 12 s) e `falta` (o
  último bate antes do buraco); o 1º bate depois de um buraco se reconhece pelo `ant` (`corridaDe`). Quem vê que a
  presença da pessoa recomeçou DEPOIS de o prazo começar (o aparelho dela primeiro) grava o `pausar` no último bate antes
  do buraco (só no mesmo trecho: o mesmo `ini`) e o prazo volta a correr; o reservar pelo prazo confere de novo depois da
  testemunha (`_semBuraco`); o próprio aparelho com o bate velho (dormiu sem esconder a página) não decide pelo prazo até
  o bate novo. O `.validate` opcional: `ant`/`cont`/`falta` números do passado. KO `sozinho` (antes: simulado 0,1 s
  depois da volta com 5 s de presença; agora o prazo parou com 115 s e venceu 115 s depois da volta) e `dormem` (antes
  0,2–0,3 s; agora o prazo inteiro depois da volta); toda reserva pelo prazo de todo caso do KO confere a presença da
  pessoa pelos batimentos no servidor (≥ 119 s; 120,1 s no pior).
- **O dono ausente travava o campeonato** (regras, médio): só ele tinha o "Simular os pendentes" e, 24 h depois, a
  limpeza feita pelo aparelho de quem esperou apagava a sala. Agora, com o dono fora há mais de 5 min (pelo último bate
  dele; quem saiu da sala está fora), qualquer técnico presente tem o botão (motivo `pendentes`, conferido pela testemunha
  da hora) e a limpeza não apaga o campeonato em andamento com alguém na sala (o bate deste aparelho conta como atividade
  no `camp`). KO `semdono` (antes: a rodada parada 3 h e a sala apagada em 25 h; agora o outro técnico simula depois de 5
  min e o campeonato vai ao fim) e o 3º caso da `limpeza`. Decisão minha (o dono não foi consultado): 5 min.
- **"Simular os pendentes" só nos jogos que esperam por quem NÃO está aqui** (telas, médio): contava e simulava todo jogo
  sem resultado, também o do próprio dono e o de quem está presente com o prazo correndo. Agora só o jogo de uma pessoa
  ausente contra um bot (o prazo parado ou o jogo nem aberto); a caixa lista os jogos e quem não está (KO `pendentes`;
  a corrida do `dois` com o jogo de B esperando por ele e o dono 2 s atrasado; Q14 com o texto novo).
- **Clubes com o mesmo nome** (telas, médio: o "Meu Clube" de quem não tem o Ultimate): a aba Campeonato põe o primeiro
  nome do técnico (ou "você") junto do clube na rodada, na tabela, na chave e na artilharia (o clube encolhe com as
  reticências, o técnico não) e o 2D junta o técnico ao nome quando os dois do jogo se chamam igual (só o que se mostra:
  o resultado gravado e os textos dele não mudam). Q16 no `quatro`. O clube padrão continua "Meu Clube" e o Pronto não é
  barrado por nome repetido.
- **A fala do fim do meu jogo** diz os pênaltis, o gol de ouro e o W.O. (o `resultadoMeu`, como a tela; o evento `jogo`
  leva o `res`).
- **O Campo 2D** (telas; já na main, o leilão só expõe): depois do chute a bola fica sem condutor e o `flowStep` lia
  `carrier.x` (um erro a cada passe cosmético) — agora o mais perto da bola, do time com a posse, vira o condutor; e o laço
  do Campo 2D para quando a tela sai da página (rodava até recarregar, um a mais por jogo visto). O `--tela` liga o Campo 2D
  nos 2 primeiros jogos animados de cada trecho (T11) e o "nenhum erro de página" pega o resto.
- **O Q10** (1 toque em 14 sem o 2D numa rodada): os timers das páginas andam ×6 no teste e os 8 s do `quandoNaVista`
  viram ~1,3 s de verdade; o jogo que chega depois do limite ainda abre o 2D se a pessoa continua no Campeonato (até 2
  min).
- **O T7 do `--tela`** (do PR 1; reprovava por sorteio também na main: de 6 a 90 amostras pelo caminho sorteado): basta
  ≥ 3 amostras, nenhuma errada e um motivo de goleiro/posição/máximo/completo.
- **Medido depois das correções** (local, Chromium 141): o Node inteiro 17 de 17 blocos em ~57 s (o KO com os casos novos
  em ~10 s; 3654 gravações conferidas pelas regras opcionais, 0 recusas); `--tela` 57 de 57 em ~286 s (a base, com o
  teste novo: 56 de 57, 6 erros de página do Campo 2D); `testar-leilao-online.mjs` 55 de 55 (o `quatro` repetido depois
  de acertar o texto do Q14: 21 de 21; Q10 com 14 toques e 14 jogos no 2D; G3 4630 gravações sem recusa honesta; bytes
  por página no mata-mata de 8: 30 KB); `testar-online3d.mjs` 24 ok (o Viverde pulado, sem a senha); os casos novos do
  KO reprovam na base (sozinho, dormem, semdono, pendentes e o 3º da limpeza).
- **Visto e não mudado**: assistir ao próprio jogo no 2D conta como presença (o prazo do jogo seguinte corre; no treino o
  relógio para); a barra de velocidade do Campo 2D encosta nas bordas em 390 px (já na main); o "Simular os pendentes" do
  dono não toca mais no jogo de quem está presente (era o que o teste `dois` tratava como pretendido).

**Durante o PR 4** (o que o código real pediu de diferente do plano; o passo 1, o código: `js/tm3d.js`, `js/leilao-camp.js`,
`js/leilao-sessao.js`, `js/leilao-tela.js`, o bloco LEILÃO do `css/styles.css`, as regras opcionais e o bloco TD; v385):
- **O gancho no `tm3d.js`** é `cfg.gravar(origem, dados)` → Promise(o resultado GRAVADO no formato do motor, ou null) mais
  `cfg.aoAbrir(tipo)` (a 1ª `tm3d:tela` ou `tm3d:pronto`, pelo `fns.abriu` novo do `abre3d`). Com ele: o fim do 3D chama
  `gravar('3d', r3)` ANTES de qualquer reprodução (o `aplicaResultado` não roda: a conversão é do leilão); o "Simular partida"
  da tela, `gravar('simulado', titulares)`; o 3D que nem chegou a abrir (o X "Voltar e simular", o "Simular a partida" da
  demora, o `tm3d:sair` com erro, o pedido sem espaço), `gravar('simulado', null)`; o 3D aberto e fechado sem resultado não
  grava nada (`cfg.onBack`: o W.O. vem pelo prazo). O 2D mostra só o que voltou gravado, sempre com `pauseSide: null` (o do 3D
  na velocidade instantânea, como sem o gancho); nada gravado = `cfg.onBack` (o leilão avisa). "Sempre simular" e sem WebGL 2
  com o gancho também passam pelo `gravar('simulado', null)`. Sem o gancho, nada muda (o `testar-3d` abaixo).
- **Diferente do §3.6**: o `result` que o leilão passa ao `TM.matchview.play` é um marcador (0 × 0 sem lances), não o
  simulado com a semente — o simulado só existe DENTRO da transação que grava (calcular antes seria jogo fora e daria o
  resultado à tela antes da escolha). E o `tm3d.js` ganhou dois consertos que o leilão precisava: o escudo do leilão
  (`{ escudo: "forma|simb" }`) ia ao 3D como o clássico com a estrela (o `identidade` só lia o `{ forma, simb }` do Ultimate;
  agora pelo `escudoCfg`, como o `TM.ui.escudoUT` do 2D) e o `partidaDe` lê `simOpts.duracao3d` antes da Config.
- **A máquina** (`leilao-camp.js`): o "Jogar" reserva no modo `'3d'` (motivo `'pedido'`, `por` = a pessoa, `inicio` = a
  trava, as escalações de agora); `marcarAbriu` grava o `abriu` (a hora do servidor) uma vez, com a mesma trava. O
  `prazoDe` do 3D reservado: sem o `abriu`, `inicio` + 2 min (o prazo de começar) → `naoAbriu` (o simulado com a semente,
  `fim: 'simulado'`, por qualquer aparelho e pela testemunha); com o `abriu`, `inicio` + 2 × duração × 1,3 + 8 min → `wo` (o
  W.O. de quem reservou; sem o `abriu` o `wo` recusa). O `gravar` do 3D exige o `fim` (`'3d'` com o `res.em3d`, ou
  `'simulado'`) e guarda o `escSim` (as escalações da tela, só quando mudaram — sem reservas no leilão o conjunto dos 11 nunca
  muda: na prática nunca é gravado, e o simulado usa as da reserva).
- **O resultado do 3D** (`resDo3d`): como o `aplicaResultado` (o autor pelo `tmId` — o id do retrato —, o gol contra sem
  autor, os cartões e o expulso, o intervalo e o fim, as estatísticas do 3D), com o placar = os gols da lista (os que o
  placar do 3D tiver a mais entram sem autor no 90') e `em3d: true`; no mata-mata empatado, o gol de ouro e os pênaltis
  simulados com a semente do jogo (`completarMata`, tirado do `simularJogo`: o simulado ficou igual — C e K verdes).
- **A conferência**: o resultado do 3D só pela forma (`res3dValido`: os lances só dos tipos do 3D e nos 90', os gols =
  o placar, os autores e os cartões de jogadores do time certo, as estatísticas; o gol de ouro e os pênaltis
  RECALCULADOS); o reservado no 3D só com o motivo `'pedido'` e `por` = um dos dois; o W.O. só do 3D que abriu, de quem
  reservou e gravado com o `ts` ≥ `inicio` + o prazo da partida; o simulado do 3D recalculado (com o `escSim`, se houver).
  A sessão aceita o reservado → o reservado com o `abriu` (uma vez); o `abriu` que some ou muda congela a sala (`volta`: tirar
  o `abriu` trocaria o W.O. pelo simulado). As regras opcionais (`firebase/regras-leilao-validate.json`) aceitam o reservado →
  reservado no 3D só ganhando o `abriu` = `now` com a mesma trava; o W.O. antes do prazo passa por elas (os aparelhos acusam).
- **A sessão**: `jogar3d(id?)` (só o meu jogo contra um bot, nada reservado; a outra aba do mesmo técnico recebe `jogando`),
  `abriu3d(id, trava)`, `gravar3d(id, trava, origem, dados)` (grava UMA vez sobre o meu 3D reservado e responde com o que ficou
  GRAVADO — da transação ou lido do jogo —; com a conexão caindo no meio, espera a sala em dia até 30 s e tenta de novo uma
  vez); o `_acaoJogo` agenda o `wo` ou o `naoAbriu` pelo `abriu`; `ver().camp.meuJogo` ganhou `podeJogar`, `tresD` ({ abriu,
  inicio, fim, restante, porMim, trava }), `modo` e `fim3d`; `ver()` ganhou `duracao3d` e `dificuldade3d`; o `partida(id)` usa
  o `escSim`. A sala: `cfg.duracao3d` (3, 4, 5, 6, 8 ou 10; padrão 4) e `cfg.dificuldade3d` (padrão `'normal'`) no
  `criarTreino`, no `criarSala` e no `configurar` (o dono no saguão; zera os Pronto como o resto).
- **As telas**: no Seu jogo contra um bot, **Jogar** (o 3D; `.lei-jogar`) e, ao lado, o **Simular partida** de hoje
  (`.lei-simular`, agora secundário); com "Sempre simular" ou sem WebGL 2 o Jogar é o Simular. O meu 3D reservado (noutro
  aparelho ou aba, ou o 3D que fechou sem resultado) mostra "Abrindo o 3D · M:SS para abrir." ou "Jogando em 3D · M:SS de
  prazo para o resultado." com a nota do simulado/W.O.; a rodada diz "Jogando em 3D" e "Jogado em 3D". A rota `leilao-jogar`
  (fora das rotas da sala: no treino o relógio para durante o 3D). A Criar sala e o Saguão (o dono) ganharam **Partidas em
  3D** (a duração de cada tempo, 3 + 3 botões; a dificuldade dos bots, 4); o Saguão mostra a etiqueta "3D: N min · Normal"
  a todos; a duração estimada do campeonato vai de tudo simulado até o 3D com a duração da sala quando há jogo de uma pessoa
  contra um bot (o treino, ou o online com bots).
- **testar-leilao TD** (Node, ~1 s): o resultado do 3D convertido (a vitória com gol, pênalti e gol contra, os cartões e o
  expulso, as estatísticas; 40 empates no mata-mata — 21 no gol de ouro, 19 nos pênaltis — iguais noutro "aparelho" e
  diferentes com outra trava; o empate nos pontos), a máquina (o `abriu` e o gravar uma vez, o `naoAbriu` só depois de 2 min
  e só sem o `abriu`), a duração e a dificuldade na sala e no `ver()`, o `gravar('3d')` pela sessão uma vez só (o 2º e o
  `'simulado'` depois devolvem o gravado; outro aparelho confere e vê o mesmo campeão), o Simular da tela do 3D, o W.O. pelo
  relógio do servidor (o reservado 2 s antes do prazo, o W.O. depois), o 3D que não abriu = o simulado (o reservado 1 s antes
  dos 2 min), duas abas (uma reserva) e a conferência (6 honestos aceitos, 11 adulterações acusadas, o `abriu` honesto aceito e
  o que some congelando). O C8 passou a reservar e a marcar o `abriu` antes do W.O. O arquivo inteiro: 18 de 18 blocos em ~58 s.
- **Sem recuo e o time de 11 no 3D**: o `testar-3d.mjs` (a página de ensaio e o GOLAÇO de verdade, a edição pro) passou
  inteiro, 69 itens em ~2 min, nenhum erro de página — sem o gancho os outros modos não mudam; o `testar-penaltis.mjs` (14 ok)
  e o `testar-livre.mjs` (16 ok) também (o `abre3d` deles ganhou só o `fns.abriu`, que eles não usam; o Viverde pulado, sem a senha). O time de 11 sem banco foi
  conferido com o GOLAÇO de verdade num script de fumaça do passo 1 (ainda não é um caso do `testar-3d`; fica para o passo 2):
  o Jogar de um treino abre o 3D com o pedido 11 + 11 (o mundo com 11 × 11), a duração da sala (3 min: 10 800 ticks por
  tempo), a dificuldade dela (Difícil) travada, o escudo desenhado do leilão, o `abriu` marcado, o "Simular o resto" até o
  `tm3d:fim` e o feito `'3d'` gravado e conferido, sem erro de página (duas rodadas). O `golaco/` não mudou.
- **Para o passo 2** (os testes de navegador): o `--tela` (o jogo contra bot pela página de ensaio: o 3D fechado no meio =
  W.O., o "Simular partida" da tela do 3D grava antes de mostrar e o 2D vem sem pausa; nada sobre nada do Jogar e das
  Partidas em 3D nos 8 tamanhos, escuro e claro), o `testar-leilao-online.mjs` com o 3D no banco falso e o caso do pedido
  de 11 no `testar-3d`. As regras opcionais não conferem o prazo do W.O. (os aparelhos conferem).
- **O passo 2** (os testes de navegador, o CI e a documentação):
  - **A página de ensaio do 3D** saiu do `testar-3d.mjs` para `ferramentas/lib/ensaio-3d.mjs` (os modos de antes iguais —
    `simular`, `erro`, `parado` — e os novos: `fim`, o resultado montado do pedido com o placar de
    `localStorage["ensaio3d:placar"]`; `simularTit`, o "Simular partida" com os titulares; `sair`, o 3D aberto e fechado sem
    resultado; `aberto`, só o `tm3d:pronto`) e `ligaEnsaio3d` (o `TM.tm3d.PASTA` de cada página e, sem WebGL 2 no Chromium,
    um contexto de mentira para a sonda do `tm3d.js`, só quando o real falta).
  - **`--tela` T14** (15 itens, ~52 s; sozinho com `--tela --so3d`): um treino de Pontos corridos com 4 (os 6 jogos meus
    contra os bots) com as Partidas em 3D escolhidas na Criar (3 min, Difícil; nada sobre nada da Criar nos 8 tamanhos, escuro
    e claro): o pedido 11 + 11 sem banco, a duração e a dificuldade travadas, mando neutro, os escudos desenhados e o
    `abriu`; o fim do 3D gravado ANTES do 2D (feito `'3d'`, os autores do 3D) e o 2D sem pausa e sem sorteio; o "Simular
    partida" da tela do 3D (o simulado gravado antes de mostrar, sem `escSim` com os mesmos 11); o 3D aberto e fechado sem
    resultado (nada gravado, "Jogando em 3D · M:SS de prazo", nada sobre nada do Seu jogo em 3D, o W.O. contra mim só
    depois do prazo); "Sempre simular" (o Jogar simula sem o quadro); recarregar no meio do 3D aberto (volta com a mesma
    trava e o W.O. depois do prazo) e com o 3D que nem abriu ("Abrindo o 3D" e o simulado em 2 min). O T2 passou a conferir
    o resumo da Criar com "3D: 4 min por tempo, Normal" (o passo 1 o pôs lá). O `treinoAteCamp` virou `treinoAte(p, T,
    formato, antes, fatorCamp)` (o T13 igual).
  - **`testar-leilao-online.mjs`, o caso `tresd`** (9 itens, ~3 min; no CI junto do `telas`): 2 páginas + 1 bot, Pontos
    corridos, 3 min: A joga o seu jogo pelo Jogar até o fim do 3D (os nós `reservado → reservado (abriu) → feito`, todos
    gravados pela página de A; o feito `'3d'`), B vê o MESMO nó, "Jogado em 3D" e o 2D do Ver o jogo sem pausa; B abre o 3D
    (o `abriu` gravado por B) e fecha o app: depois do prazo do 3D (15,8 min do servidor = ~158 s com o fator 6), o W.O.
    contra B gravado pela página de A (o uid de quem grava cada nó `jogos/{id}`, pelo `banco.negar`); B volta pelo link e
    vê o mesmo. O G3 (as regras opcionais em cada gravação) passou com o `abriu` e o W.O.
  - **O que o `tresd` achou**: no online o `jogar3d` devolvia a trava do FIM DA TRANSAÇÃO, que traz a estimativa local do
    TIMESTAMP (como o SDK; a trava de verdade chega pelos ouvintes): o `abriu3d` e o `gravar3d` recusavam por "trava", o
    3D aberto virava o simulado em 2 min e o resultado do 3D se perdia. Conserto: `_reservaNoServidor` espera o nó
    reservado no 3D por mim chegar à vista (o dado do servidor; até 10 s) e devolve a trava dele. No treino nada muda.
  - **`testar-3d.mjs` seção 7** (o GOLAÇO de verdade; 2 itens): um treino de mata-mata com 1 bot pela sessão; o Jogar abre
    o 3D com o pedido 11 + 11 e o MUNDO 11 × 11 (o time de 11 sem banco não quebra o 3D: o `golaco/` não mudou), 10 800
    ticks por tempo (3 min) e Difícil, `ajustesFixos`, neutro, `empateContinua`, os escudos desenhados e o `abriu`; o
    "Simular o resto" leva ao `tm3d:fim` e o feito `'3d'` fica gravado antes de o 2D mostrar o placar, sem pausa. O
    arquivo inteiro: 71 de 71 na pro e 70 de 70 com `--publica`, nenhum erro de página (uma 1ª rodada da pro teve 1 falha
    que não é do leilão: o Estrelato com 7 fotos prontas para a meta ≥ 9, que depende do adversário que a carreira nova
    sorteia; na 2ª passou).
  - **CI**: o `--so telas,tresd` no job das telas do online (nenhum job a mais); o `--tela` ~7 min com o T14. O
    `testar-3d.mjs` continua fora do CI (o GOLAÇO de verdade, à mão).

**A revisão do PR 4** (três lentes: regras e determinismo, telas e produto, regressão; os achados conferidos no código e os
consertos; `js/leilao.js`, `js/leilao-camp.js`, `js/leilao-sessao.js`, `js/leilao-tela.js`, `js/tm3d.js`, as regras opcionais):
- **Grave — o resultado do 3D só chegava no "Voltar ao Total Match"** (confirmado: o golaco grava
  `localStorage["tm3d:resultado:<id>"]` no apito e só manda o `tm3d:fim` no botão da faixa do fim, depois da cena do
  pós-jogo e dos melhores momentos; fechar o app ali dava W.O. de quem jogou a partida inteira). Conserto: com o gancho, o
  `abre3d` olha esse localStorage enquanto o quadro está aberto e chama `cfg.aoResultado(r3)` (o leilão grava já ali, sem
  mostrar; o `tm3d:fim` depois devolve o gravado); a GUARDA `tm3d:guarda:<id>` (posta quando o 3D abre; o
  `limpaSobras` e o `termina` não apagam o resultado guardado; ela vence em 1 h); a CAIXA do aparelho
  (`leilao:3d:<código>` = { id, trava, abriu, pedido, r3 }): o resultado do 3D fica nela ANTES de gravar e o MOTOR grava o
  guardado (a ação `gravar3d` do `_acaoJogo`, também lendo o `tm3d:resultado:<pedido>` depois de recarregar) até o jogo ser
  decidido; decidido, a caixa e a guarda saem (`_confere3d`, `_larga3d` → `TM.tm3d.soltaResultado`). Com o GOLAÇO de
  verdade (`testar-3d` seção 7) o gravar sai 1,7 s antes do `tm3d:fim` no "Simular o resto".
- **Grave — o X confirmado depois de o 3D abrir dava W.O.** (confirmado: o `tm3d:tela` tirava o X mas não a confirmação, e o
  `termina('sair')` sem motivo com o `abriu` não gravava nada). Conserto: o X e o "Simular a partida" da demora mandam
  `dados.doTM` ('x' | 'demora'); com o gancho, eles gravam o simulado também com o `abriu` (é o que a confirmação promete;
  os outros modos ignoram o campo).
- **Médio — versões misturadas na sala** (confirmado nas duas lentes: o PR mudou a máquina de `jogos/` sem subir o
  `REGRAS`). Conserto: `REGRAS` 2; o aparelho de antes (v384) só olha as salas novas (o `regras !== 1` dele); este aceita
  as de regras 1 e 2 (`REGRAS_ACEITAS`, `regrasAceitas`) e, nas de regras 1 (criadas antes do PR 4, com um v384 dentro),
  não tem o Jogar (`_com3d`: `podeJogar` falso, `com3d: false`, o botão some, `jogar3d` → 'sem3d') e congela com um nó do
  3D nelas ('forma') — o treino salvo antes do deploy segue, só com o Simular. (Escolhida a alternativa que não tranca as
  salas em andamento; trancar seria só subir o número.)
- **Médio — o abriu tentado uma vez só e a reserva pela estimativa** (confirmado). Conserto: o `abriu3d(id, trava, pedido)`
  guarda o `abriu` na caixa e, se a transação falha, o motor insiste (a ação `abriu`) até ele ficar gravado ou o jogo ser
  decidido; o `_reservaNoServidor` sem o nó em 10 s LÊ o nó do servidor (`rede.ler`) e, sem ele, o 3D não abre
  ('reservaSemServidor': sem o abriu, o simulado em 2 min).
- **Médio — o 3D aberto num jogo já decidido** (confirmado). Conserto: a vigia da rota `leilao-jogar` (`S.aoMudar` com o
  quadro aberto, `TM.tm3d.aberto()`): o jogo que deixa de ser o reservado com a trava (e não é o MEU feito `'3d'`, que sai
  no apito com o 3D no pós-jogo) fecha o quadro (`TM.tm3d.fechar`) com o aviso e leva ao 2D do gravado (o W.O., ao
  Campeonato).
- **Médio — o gravar3d que desistia perdia o 3D** (confirmado). Conserto: a caixa acima (o resultado guardado antes; o
  motor insiste a cada volta e ao reabrir a sala) e uma gravação por vez para o mesmo 3D (`_grav3d`: o apito, o `tm3d:fim`
  e o motor usam a mesma promessa). O Seu jogo diz "Gravando o resultado do 3D…" com o resultado no aparelho.
- **Médio — preso de 16 a 34 min sem saída** (confirmado; a decisão 15 fica). Conserto: no Seu jogo, para quem reservou e
  sem o 3D aberto nesta página, "Aceitar o W.O. agora" (o 3D abriu; com a confirmação; `desistir3d` → `desistir`: o W.O. de
  quem reservou com `desistiu: true`, que a conferência aceita a qualquer hora depois do `abriu` e só de quem reservou) e
  "Simular agora" (o 3D que nem abriu: o `gravar3d('simulado')` de sempre). Vale no treino e no online. O "Simular os
  pendentes" do dono continua sem o 3D reservado (quem está jogando não perde o jogo para outro).
- **Médio — "Como funciona" sem o Jogar nem o W.O.** e o texto do Campeonato antes dele: reescritos.
- **Leves**: o reservado → reservado (abriu) agora exige o mesmo `por`, `motivo` e `inicio` (a conferência e o `.validate`);
  "W.O." na chave e no pôster do fim ("Final: vitória/derrota por W.O. contra X"); a etiqueta "3D" do Saguão e o bloco
  "Partidas em 3D" (Saguão do dono e Criar sala online) só com bots; a fala "W.O.." sem o ponto repetido.
- **Testes**: TD10 (as regras 2 e a sala de regras 1), TD11 (aceitar o W.O.), TD12 (o `por` trocado no abriu congela), TD13
  (o gravar que falha e o app fechado depois do apito: gravado pelo motor antes do prazo), TD14 (o abriu que falha); o T14
  com 6 técnicos e os jogos 7 (o apito: gravado com o 3D aberto; recarregar não perde nada e nada sobra), 8 (o X depois de
  o 3D abrir = o simulado) e 9 (a vigia), o "Aceitar o W.O. agora" (jogos 3 e 5) e o "Simular agora" (jogo 6); a página de
  ensaio com os modos `apito` e `tardio`. Na base (bc628213) o T14 reprova os jogos 3, 5, 6 e 7 (o 7 fica reservado e o
  8 nem começa) e o TD, no TD10. Rodados: `testar-leilao.mjs` 18/18 blocos (65 s), `--tela` 76/76 (324 s),
  `testar-leilao-online.mjs --so telas,tresd,dois` 34/34, `testar-3d` 71/71 (pro) e 70/70 (`--publica`),
  `testar-online3d` 24/24, `conferir-estilos.py` 0.
- **Lições**: mudança na máquina de um nó compartilhado sobe o `REGRAS` (e decide o que fazer com as salas em andamento:
  aceitar as velhas sem a peça nova); o que o 3D grava no apito é a verdade do jogo — esperar o botão do fim é perder a
  partida quando o app fecha; uma confirmação aberta pode sobreviver ao estado que a criou: o que ela promete tem de ir
  junto como pedido explícito; o que precisa chegar ao servidor fica no aparelho até chegar, e quem insiste é o motor (que
  já volta depois de queda e de recarregar), não um laço solto na tela.

**Lotes por técnico (15/11)** (pedido do dono: 20 jogadores por técnico, contando os bots, "para sobrar mais opção na
hora de montar o time"; eram 13: 2 técnicos 26 → 40, 4 técnicos 52 → 80, 8 técnicos 104 → 160):
- **A constante e as cotas** (`leilao.js`): `LOTES_POR_TEC` 20 e as cotas na mesma proporção das fotos, escritas em função
  dela (GK ⌈3n/26⌉, FW ⌈5n/26⌉, DF e MF o resto, n = lotes por técnico × T; com 13, as de antes exatamente):

  | T | Lotes | GK | DF | MF | FW |
  |---|---|---|---|---|---|
  | 2 | 26 → 40 | 3 → 5 | 9 → 14 | 9 → 13 | 5 → 8 |
  | 4 | 52 → 80 | 6 → 10 | 18 → 27 | 18 → 27 | 10 → 16 |
  | 8 | 104 → 160 | 12 → 19 | 36 → 55 | 36 → 55 | 20 → 31 |

- **As ligas que não fecham:** contadas as 30 ligas nas duas edições, só a Liga Suíça A e a Liga Paraguai A da edição
  pública (240 jogadores cada: 24 GK, 84 DF, 84 MF, 48 FW) não têm gente para 160 lotes com 8 técnicos: sobravam 80
  jogadores para 88 vagas, e com todos passando os 8 times terminavam com 10 (o L6 reprovou assim). Decisão (a mais simples e
  segura): a cota nunca come a reserva de `fora`, que é o máximo de cada grupo numa formação (1 GK, 5 DF, 5 MF e 4 FW por
  técnico): qualquer time completa os 11 de graça no fim, compre o que comprar. O que falta num grupo vai para os outros e,
  sem folga, a liga fica com menos lotes: essas duas, com 7 técnicos, 135 lotes (eram 91) e, com 8, 120 (eram 104). Nas
  outras 58, 20 por técnico em todo T, e `fora` com o máximo inteiro em todos os 420 casos (antes, abaixo do alvo em 2).
  Limitar os técnicos da liga na Criar sala também resolvia, mas mexia na tela que a frente visual está refazendo. A
  Criar sala ainda diz "Os 140/160 melhores" nesses dois casos (o número da conta, sem a liga); o chip "Jogador N de M"
  usa os lotes da sala.
- **As salas misturadas:** `REGRAS` 3 (as de 2, do PR 4, e as de 1 seguem aceitas: `REGRAS_ACEITAS` [1, 2, 3]). O aparelho
  de antes só olha as salas novas (não entra: "atualize a página"); este aparelho joga as antigas com 13 por técnico
  (`lotesPorTec(regras)`): o Começar grava os lotes pelas regras da SALA (`criarLotes(…, { regras })`, a conta de antes,
  sem a reserva: o aparelho de antes, na mesma sala, monta o leilão com exatamente 13T lotes) e a carga confere a lotação
  pelo `T` gravado com os lotes (a liga pequena tem menos que 20T). Sala em andamento: vale o que está gravado. O treino
  guardado no aparelho antes da mudança reabre com os 13T dele e anda até o fim. A conferência e o `.validate` opcional
  não amarravam o 13 (usam o tamanho dos lotes da sala).
- **Os robôs** (§3.5, item 9): com 20 por técnico sobram 9 lotes por técnico, e o robô dava R$ 1 em tudo o que cabia
  (o lote abaixo do nível de reposição vale ~R$ 1): enchia o time cedo de quem não valia nada e sobrava dinheiro. Agora, na
  fase dos lotes, ele passa no lote fora dos D melhores que restam no grupo; na repescagem e no fim de jogo, como antes.
  Nos 1 000 leilões só de robôs do L7 (as mesmas sementes; T de 2 a 8, as duas edições):

  | | 13 por técnico (antes) | 20, os robôs de antes | 20, os robôs novos |
  |---|---|---|---|
  | Lotes (média) | 64 | 98 | 98 |
  | Completam sem a reposição | 100% | 100% | 100% |
  | Preço médio de uma compra | R$ 6,64 | R$ 4,72 | R$ 7,44 |
  | Compras a R$ 1 | 43% | 71% | 28% |
  | Lotes sem dono no fim | 15,4% | 45,0% | 45,0% |
  | Sobra por técnico | R$ 25,9 (p90 48) | R$ 47,5 (p90 85) | R$ 16,9 (p90 37) |
  | Gasto na 1ª metade da fila | 68% | 94% | 60% |
  | Time completo aos (da fila) | 78% | 58% | 89% |
  | Nota média do time | 74,6 | 73,7 | 74,8 |
  | Quartil de cima mais caro | 100% | 100% | 100% |
  | Lotes abertos (repescagem) | 54,4 (0,1) | 54,4 (0,0) | 100,1 (4,0) |
  | Duração só de robôs | 9,1 min (p90 14,3) | 7,2 (p90 11,4) | 12,7 (p90 20,3) |

  Por T (300 leilões cada, antes → depois): com 2, sobra R$ 36,5 → 25,6, preço R$ 5,77 → 6,76, 99,7% → 100% completos,
  3,6 → 4,9 min; com 4, R$ 27,8 → 18,1, R$ 6,56 → 7,44, 7,5 → 10,5 min; com 8, R$ 25,1 → 15,9, R$ 6,81 → 7,64,
  14,5 → 20,5 min. O robô novo nas salas de 13 por técnico: sobra R$ 25,9 → 17,0, nota 74,6 → 74,8, 99,8% completam
  (meta ≥ 99%). Numa sala de regras 2 com um aparelho de antes e um novo, o robô decide pelo aparelho que roda a transação
  (as duas contas são honestas para a conferência; nada congela).
- **A duração estimada** (`leilao-camp.js duracaoEstimada`, agora a única: a tela usava uma cópia): ~0,75 × o relógio por
  lote quando todos passam rápido (medido: 0,73 com 2, 0,79 com 4, 0,77 com 8; era 0,9, a metade com 2) e o relógio + 7 s
  quando ninguém passa. Com 10 s: 2 técnicos 2–7 → 5–11 min, 4 técnicos 8–15 → 10–23, 8 técnicos 16–29 → 20–45. O pior
  caso, uma pessoa que nunca toca em nada (nem Passar) com o resto de robôs, 100 leilões por T: 2 técnicos 6,9 → 11,3 min, 4
  técnicos 15,4 → 24,7, 8 técnicos 29,8 → 48,0 (a repescagem dela, com os lotes que os robôs deixaram, 15 → 29, 19 → 47 e
  27 → 82 lotes; quem toca em Passar fecha cada um na hora).
- **Os bytes**: no Node (testar-leilao O3, por aparelho) 2 aparelhos 91 → 114 KB, 4 + 2 bots ~490 → ~915 KB, 8 técnicos
  ~1,1 → ~2,2 MB; no navegador (`testar-leilao-online --so oito`, O3 e O8) o leilão de 8 com 160 lotes baixa 2,12 MB por
  página (eram 1,0–1,1; teto do teste 3 MB) e 16,9 MB as 8; com o mata-mata, 2,15 MB e 17,1 MB (o `vivo` leva o `d` com um
  caractere por lote e há ~1,5× mais lotes abertos). No plano grátis (Spark, 10 GB/mês): ~590 leilões de 8 por mês
  (eram ~1 100).
- **Testes**: L1 (20T nas 30 ligas × 2 edições × T 2–8, a conta das cotas feita no teste, a reserva de `fora` inteira, as
  ligas com menos lotes, a sala de regras 2 com os mesmos lotes da conta de antes; na base reprova pelo número de lotes e
  pelas cotas), L5 (a montagem do "pulado" com 10 goleiros), L6 (com 20 e sem a reserva, a Paraguai A pública com 8 e todos
  passando reprovava), K0 (as durações novas), K3 (a liga em que o time de graça da pessoa cabe em 2+ formações), TD10
  (regras 3), S (o treino de regras 2 reabre com 39 lotes e anda até o fim; "Minhas salas" com os lotes da sala), O1 (60
  lotes com 3), O2 (o Começar de uma sala de regras 2 grava 26 com 2) e os totais do `--tela` e do online (40, 80, 120,
  160). Rodados: `testar-leilao.mjs` 18/18 blocos (97 s; o L7 com os 1 000 leilões ~30 s), `--tela` 87/87 (519 s),
  `testar-leilao-online.mjs --so telas,dois` 31/31 (95 s) e `--so oito` 13/13 (276 s), `conferir-estilos.py` 0.

**Durante o PR 5** (o que o código real pediu de diferente do plano; `js/online3d.js`, `js/tm3d.js`, `js/leilao.js`,
`js/leilao-camp.js`, `js/leilao-sessao.js`, `js/leilao-rede.js`, `js/leilao-tela.js`, as regras opcionais e, no GOLAÇO,
`golaco/js/online-pagina.js` e `golaco/js/main.js`):
- **Em resumo** (para o dono): nas salas novas, o jogo contra um amigo tem o **Jogar** no Seu jogo, para os dois. O 1º toque
  chama o outro (só com ele na sala); com os dois, os aparelhos se ligam direto (o Online 3D, sem servidor nosso) e abre a tela
  antes do jogo do 3D com **Pronto** e **Simular partida** (qualquer um escolhe: os dois saem e o jogo é simulado). Quem não
  tocar em Jogar em 2 min, ou sair no meio do 3D, perde por **W.O.**; se a ligação não der (sem TURN, comum no 4G), o jogo é
  **simulado**. Antes do toque, o prazo de 2 min de sempre (correndo com um dos dois na sala) e o Simular partida. O
  resultado é gravado uma vez, por qualquer um dos dois aparelhos; nada vai ao ranking nem ao h2h. As salas criadas antes
  (regras 1 a 3) seguem como eram: o jogo contra o amigo simulado ao abrir a rodada.
- **`TM.online3d.confronto(o)`** (a "sessão de partida" do plano): o sinal passou a ser POR NÓ (`sinalRef(ref, papel, aoPede)`;
  a sala do Online 3D usa `salas3d/{c}/rtc`, o par `leiloes/{c}/rtc/{jogo}` pelo `rede.refBruta` novo) e o confronto junta a
  ligação, o lobby técnico do canal ctrl (`ola`, os pings e o D0, o `time`), o pedido, o quadro e a porta. A sala do Online 3D
  usa a MESMA função (ela só cuida do nó dela, do aceite, da escolha do time, do Pronto e do h2h; `testar-online3d` 24/24).
  O que a assinatura do plano não tinha: `eu`/`outro` (o outro pode ser uma função: a sala aprende o convidado depois), `auto`
  (o anfitrião manda o pedido sozinho com os dois times, o `ola` e o D0 — ou 3 s), `partida`/`online`/`titulo`/`origem` (por
  cima do pedido: o mando neutro, a competição, o `empateContinua` do mata-mata e `online.simular`), `rodada0` (a 1ª oferta
  do anfitrião é maior que a de antes: o anfitrião que recarregou no meio da ligação ainda liga), `aceitaOferta` e
  `pedirReligar` (a sala pelo nó dela; o par pelo `rtc/{jogo}/pede`), `aoFase`, `aoSala`, `aoAbrir` e `aoResultado`. O
  `jogarOnline` do `tm3d.js` passou a repassar o `abriu` e o `resultado` (o do apito) — a sala não usa.
- **Quem é o anfitrião:** o técnico do lado 0 do jogo (`ab[0]`) — joga em casa no pedido, que é o lado 0 do resultado do 3D
  (`resDo3d` sem conversão). Cada aparelho monta o SEU time (`time3d(timeDoTecnico(c, t, esc))`, as escalações GRAVADAS na
  reserva) e manda pelo `time`, como na sala.
- **A máquina do par** (`leilao-camp.js`; só com `c.par`, as salas de regras 4): `reservarPar` (o 1º Jogar: modo `'3d'`,
  `par: true`, motivo `'pedido'`, a trava = o `inicio` = a hora do servidor e o lado de quem tocou já em `vem0`/`vem1`),
  `entrarPar` (o 2º: o lado dele, uma vez), `naoVeio` (só um tocou e passaram 2 min do `inicio`: W.O. de quem não veio,
  `woPor: 'naoVeio'`), `marcarAbriu` (o 1º 3D à vista, de qualquer lado, só com os dois), `naoAbriu` (com os dois: o 3D
  que não abriu em 2 min desde o 2º toque OU que abriu e passou de 2 × duração × 1,3 + 8 min desde o `abriu` sem resultado →
  o simulado; de quem é a culpa ninguém sabe), `woPar` (W.O. de quem SAIU, a qualquer hora com os dois; `woPor: 'saiu'`;
  vale também para o "Aceitar o W.O. agora", que no par é o W.O. de quem aceita) e o `gravar` de sempre ('3d' só com os
  dois; o 'simulado' também antes: qualquer um escolhe Simular). O `wo` e o `desistir` do jogo contra um bot recusam o par.
  `proximaAcao`/`_acaoJogo`: o jogo de duas pessoas tem o prazo de 2 min (aberto) correndo com UMA delas presente (a pausa
  pela mesma régua: 12 s depois do último bate da que foi vista por último; `_acaoPar`) e, vencido, o simulado; o par
  reservado, `naoVeio` ou `naoAbriu` pelos prazos acima (pela testemunha da hora, qualquer aparelho). "Simular os pendentes"
  pega também o jogo de duas pessoas com as duas fora.
- **Diferente do plano** (§1.7 e §2.6 diziam "esperando o outro tocar em Jogar e, depois de 2 min, simulado"): o pedido do
  PR 5 diz "um não aparece → W.O. de quem não veio no prazo"; ficou o W.O. — mas só DEPOIS de um dos dois tocar em Jogar, e o
  Jogar só acende com o amigo na sala (com ele fora: "{nome} não está na sala agora: o Jogar volta quando ele voltar."). Antes
  do toque, como sempre: o prazo de 2 min e o simulado. A alternativa (o simulado também depois do 1º toque) é trocar o
  `naoVeio` pelo `naoAbriu` no `proximaAcao`.
- **O resultado** (a tela, `leilao-tela.js`, o controlador `PAR` do módulo): o fim do 3D (`tm3d:fim`): com `online.wo`, o W.O.
  de quem saiu (`woPar`); com `online.dessinc`, o simulado; senão o do 3D (`gravar3d('3d')`). O resultado do APITO (o 3D grava
  `tm3d:resultado:<id>` antes da cena do pós-jogo) é gravado 1,5 s depois — no W.O. do meio o GOLAÇO também grava ali o placar
  parcial e o `tm3d:fim` com o W.O. chega antes. `tm3d:sair` com abandono = o meu W.O.; com `motivo: 'simular'` (de um dos
  dois), o erro do 3D aqui ou sem quadro = o simulado. A ligação que não dá (`falhou`) = o simulado. Os DOIS aparelhos gravam
  (o primeiro fica; o outro recebe o gravado). O jogo decidido por outro caminho fecha o 3D desta página (`parDecidido`),
  menos o feito '3d' com o 3D ainda no pós-jogo. Depois, o 2D do gravado (o do 3D na velocidade instantânea: `leilao-jogo
  {rapido}`), ou, no W.O., o Campeonato com o aviso. O nó do sinal sai ao ligar (como na sala), no `onDisconnect` e no fim.
  O par liga sozinho quando os dois tocaram e o 3D ainda não abriu (o `olhaPar` em toda mudança da sessão, só nas telas da
  sala e com esta aba no comando); o par que já abriu não religa (recarregar no meio = o W.O. pelo outro).
- **No GOLAÇO** (só DOM/página): com `online.simular` (nos testes `&simular=1`), as abas do online são Pronto · Simular partida ·
  Visão tática (o Simular de dois toques, como o do TM); o bit **E_SIMULAR = 128** do byte 19 (o último livre) e a mensagem
  `{tipo:'simular'}` pelo canal confiável; quem recebe qualquer um sai também; os dois com `tm3d:sair {motivo: 'simular'}` meio
  segundo depois; a tela não começa o jogo. Sem `online.simular` (a sala do Online 3D), nada muda. Fecho 0; `hash-partida`
  IGUAL; `hash-igual --ref origin/main` IGUAL (sem o `--ref`, a base padrão 980b0b0 é velha e reprova também na main).
- **Regras 4** (`leilao.js REGRAS` 4, `REGRAS_ACEITAS` [1, 2, 3, 4], `REGRAS_PAR` 4; a sessão `_comPar`; o 3 são os 20 lotes
  por técnico, `REGRAS_20`, do #645, já na main — as salas de regras 3 são como as de 2 para o par): o aparelho de antes só olha
  as salas novas; este joga as de regras 1 (sem o 3D), 2 e 3 (o 3D contra um bot; o amigo simulado ao abrir a rodada) e 4.
  A conferência (`conferirJogo`) conhece o par (o par só com `c.par`, o toque de quem reservou = o `inicio`, o `abriu` só com
  os dois, os dois W.O. do par) e a sessão (a `volta`: os toques e o `abriu` só aparecem, uma vez cada). As regras
  opcionais: o reservado → reservado do par só ganhando o toque do outro lado com `now` e o resto igual; o abriu e o feito
  não mexem nos toques nem no `par` (`vem0`, `vem1`: `now` ou igual).
- **Testes** (Node): `testar-leilao.mjs` PAR (a máquina, 11 adulterações acusadas, a vez em 9 estados, as regras e as salas
  antigas) e o KO `--caso par` (3 aparelhos sobre o banco falso, regras 4, pontos corridos: o 3D gravado uma vez pelos dois,
  o W.O. de quem não veio só depois de 2 min pela hora do servidor, o simulado do 3D que não abriu, o W.O. de quem saiu, o
  Simular de um dos dois, o prazo sem ninguém tocar; a sala de regras 2 sem o par) — os casos de antes do KO seguem nas salas
  de regras 2 (`salaPronta(..., regras = 2)`); o TD10 com as regras 4. Navegador: `testar-leilao-online.mjs --so par3d` (P1–P7,
  3 páginas, o WebRTC DE VERDADE no loopback com o quadro de ensaio no modo online — `ensaio-3d.mjs`: a porta e o fim pelo
  teste —; no CI, mais uma parte do `tm-testes.yml`); `golaco/tools/teste-prepartida-tela.mjs` O8 e `teste-online.mjs` O16.
  Na base (94b6a3d4) o PAR e o KO par reprovam por exceção (sem `reservarPar` nem `_comPar`), o par3d no P2 (sem o Jogar
  contra um amigo) e o O8 (sem a aba Simular no online).
- ~~**Fica para a outra frente (a Criar sala e o Saguão):**~~ feito na revisão do PR 5 (abaixo, item 12): o bloco "Partidas em
  3D" no online também sem bots (só a duração) e o texto da Criar sala.

**A revisão do PR 5** (15/11; duas revisões independentes — as regras e a sincronia; as telas e o GOLAÇO —, os casos de prova
delas em `testar-leilao.mjs` KO `--caso revsim,revoculto,revcaiu,revforja`; as decisões de produto vieram prontas da
coordenação):
- **Em resumo** (para o dono): os dois podem tocar em Jogar ao mesmo tempo (antes, o 2º toque se perdia e ele perdia por W.O.);
  quem não tocou em Jogar só perde por W.O. se estava na sala o tempo todo — fora dela, o jogo é simulado — e o chamado aparece
  em QUALQUER aba da sala ("{nome} chamou você para o jogo em 3D", com o Jogar e um selo na aba Campeonato); a ligação que cai
  no meio do 3D dá o jogo simulado, nunca W.O. (o W.O. é só de quem toca em "Sair da partida", e só com o 3D aberto); depois do
  Pronto, o Simular partida fica apagado (um Pronto e o outro Simular juntos mandavam um para o jogo e o outro para o simulado);
  a duração do 3D aparece na Criar sala e no Saguão também numa sala só de amigos.
- **M1 (os dois no Jogar juntos):** o `jogarPar` escolhia `entrarPar` ou `reservarPar` pelo nó da VISTA; com os dois tocando
  juntos, os dois viam o jogo livre, o 2º `reservarPar` era recusado ("já está sendo jogado") e, sem o toque dele, o `naoVeio`
  dava o W.O. contra ele. Agora a escolha é DENTRO da transação (o par reservado deste jogo sem o meu toque → `entrarPar` com a
  trava do servidor; senão `reservarPar`).
- **M2 (o W.O. de quem não veio sem aviso):** o `naoVeio` vencido vira o simulado (`naoAbriu`, que agora aceita o par com um
  toque só) quando quem não tocou está FORA da sala ou teve um buraco desde o chamado (`_viuChamado`: o bate fresco até a
  testemunha e a presença contínua desde o `inicio` — a régua dos outros prazos do modo); o W.O. só de quem estava na sala e não
  tocou. O chamado na tela: a faixa `.lei-chamado` (no fluxo da página, sob as abas, só nas abas que não são o Campeonato — lá o
  Seu jogo já mostra — com o Jogar), o selo `.lei-aba-selo` na aba Campeonato (com `aria-description`), o som e a região ao vivo;
  fora das abas (o 2D do "Ver o jogo"), o aviso do meio da tela do TM a cada 25 s enquanto o chamado está de pé. O "Ver o jogo"
  some da lista da rodada com o meu par reservado e o 3D sem abrir (item 10: a ligação só liga numa aba da sala).
- **M3 (a ligação que cai não dá W.O.):** no GOLAÇO (só página) o motivo do W.O. separado (`online-pagina.js woDe`, puro): o
  abandono = `'saiu'`, a ligação fechada = `'caiu'` (antes também `'saiu'`), 90 s sem pacote = `'sumiu'`; com `online.simular`
  (o par) os textos da queda dizem que a partida vai ser simulada. No TM, `S.fimPar(id, trava, perdedor, motivo)`: só o `'saiu'`
  é W.O.; o resto, o simulado. A sala comum do Online 3D fica como estava (o W.O. em todos os motivos: o `online3d.js` não olha o
  motivo).
- **M4 (o aparelho adulterado):** a conferência pede o toque de quem não reservou DEPOIS do `inicio` (`vo > inicio`: os dois
  toques na mesma reserva = "forma"); o `woPar` e o resultado `'3d'` do par exigem o `abriu` (a máquina recusa; a conferência
  pede `ts ≥ abriu`); o abandono antes do `tm3d:tela` desta página vira o simulado (`semAbrir`); o W.O. e o 3D esperam o
  `abriu` deste aparelho chegar ao servidor (`X.pAbriu`) e, com o do outro aparelho a caminho, o nó com ele (o SDK roda a
  transação no cache e, abortada, nem pergunta ao servidor). As regras opcionais: o `vemN` novo só pela conta `auth` do técnico
  `ab[N]` (por `sala/ordem` e `sala/tec/{uid}/auth` — deu com a estrutura de hoje; a nota da conversão `'' + número` está no
  LEIA-ME), a reserva nova com um toque só, e o feito `woPor: 'saiu'` ou `fim: '3d'` do par só com o `abriu`.
- **L1** o abandono que chega depois do apito (`ctx.fim`) não vira W.O. (o placar de verdade vale). **L2** o id do pedido vai à
  caixa no `aoAbrir` (o `tm3d:resultado:<id>` do apito é lido pelo motor também depois de recarregar) e o resultado do apito
  fica na caixa JÁ (o 1,5 s de antes era a janela em que o app fechado perdia o 3D); o placar parcial do W.O. (agora com o
  `online.wo` no que o GOLAÇO grava) fica fora (`_r3Guardado`, `aoResultado`); no par o `abriu` que não ficou gravado vai antes
  do `gravar3d`. **L3** o prazo da partida do par soma as pausas combinadas (3 × 60 s × 2 = 6 min: `prazoPar`; 3 min por tempo:
  15,8 → 21,8 min).
- **As telas e o GOLAÇO (8–12):** depois do Pronto (final), o Simular do online fica desligado (`aria-disabled`, nem arma;
  `simularOnlineTela(true)` volta sem agir; o do outro ainda vale); o pacote trata o E_SIMULAR antes da fase; o E_SIMULAR que
  chega antes de a tela abrir fica pendente e vale no 1º quadro dela. `.lei-acoes .btn` com 44 px e, apagado, opacidade ,45 sem
  sombra (como o `.lei-salvar:disabled`). Os textos: o Como funciona (o W.O. só de quem estava na sala ou tocou em Sair; a queda,
  o simulado; o prazo do 3D entre amigos dá o simulado), o "Aceitar o W.O." do par, "os seus, contra os bots e os amigos", a
  Criar sala. A Criar sala e o Saguão: "Partidas em 3D" SEMPRE no online (sem bots, só a duração — `seletor3d({semDif})`; nas
  salas de antes do par, como era), o `criarSala` sem a dificuldade escondida (sem bots, a padrão), a etiqueta "3D: N min" e a
  duração estimada do campeonato com o 3D também entre amigos.
- **Antes → depois** (reprova na base — o merge da `claude/leilao`, 221d3d28, com os ganchos novos simulando o comportamento de
  antes: `prazoPar` = `prazo3d` e o `fimPar` = o `woPar` de qualquer motivo, como a tela fazia —, passa agora):

  | teste | antes | depois |
  |---|---|---|
  | KO revsim (M1) | o 2º toque recusado ("jogando"), um toque gravado, W.O. contra quem tocou junto | os dois toques, o simulado (sem 3D no Node) |
  | KO revoculto (M2) | W.O. contra quem estava fora da sala (120,09 s depois) | o simulado |
  | KO revcaiu (M3/M4) | o W.O. pela queda (a tela gravava o `woPar`) | o simulado, uma vez; o W.O. antes do abriu recusado; o "Sair" com o 3D aberto segue W.O. |
  | KO revforja (M4) | o W.O. sem o 3D aberto gravado, 0 aparelhos acusam, 0 recusas das regras | o W.O. recusado pela máquina, a sala congela ("forma"), as regras recusam |
  | PAR1/PAR2 | 11 adulterações acusadas; 4 itens do PAR1 reprovam | 17 acusadas (6 novas: os toques juntos, o toque antes, o W.O. e o 3D sem o abriu ou antes dele); o PAR1 com o simulado de quem saiu da sala e o prazo + 6 min |
  | as regras opcionais (KO) | deixam passar 5 adulterações do par | recusam todas; 0 gravações honestas recusadas |
  | `teste-online` O17 (GOLAÇO) | sem o `woDe` (a queda e o abandono eram `'saiu'`) | saiu / nada depois do apito / caiu / sumiu; os textos da queda no par |
  | `teste-prepartida-tela` O8b (A pronto → A Simular + B Pronto juntos, 80 ms) | o desencontro: A no simulado, B no jogo (o `corrida.mjs` da revisão na base) | o Simular de A desligado (nem arma), os dois no jogo |
  | `teste-prepartida-tela` O8c (o Simular de A antes da tela de B) | perdido: B nunca sai (`simularRemoto` marcado sem agir) | B sai com o "outro", 0 passos |
  | `testar-leilao-online --so par3d` P9 (o chamado e o Jogar) | sem a faixa nem o selo; o Jogar com 43 px e, apagado, opacidade 1 com a sombra | a faixa com o Jogar (é o 2º toque), o selo, nada sobre nada; 45 px; apagado ,45 sem sombra |
  | `testar-leilao-online --so par3d` P8 (a ligação cai no meio) | na base o par3d cai em cascata desde o P2 (sem a faixa, o 2º toque da rodada 1 não sai): a prova limpa do M3 é o KO revcaiu e o O17 | o simulado, uma vez, nunca o W.O. (47/47 com `telas,dois`) |

  Rodados depois da revisão: `testar-leilao.mjs` 19/19 blocos (102 s; o PAR com 17 adulterações, o KO com os 4 casos da
  revisão), `--tela` 92/92 (o T2 da Criar sala online com o 3D sempre), `testar-leilao-online.mjs --so telas,dois,par3d` 47/47
  (o D1b/D6b com o 3D entre amigos na sala e o D14 com o prazo do par — a claude/leilao foi escrita para as regras 3, em que o
  amigo era simulado ao abrir a rodada), `testar-online3d.mjs` 24/24 e `--golaco` 18/18, o GOLAÇO `teste-online` (O17) e
  `teste-prepartida-tela --so online` 18/18, `hash-partida` IGUAL, `hash-igual --ref origin/main` IGUAL, `fecho-hash --diff
  origin/main` 0, `conferir-estilos.py` sem controle sem estilo.

**Durante o PR 6** (as notas escondidas, o "leilão no olho"; o que o código real pediu de diferente do plano; `js/leilao.js`,
`js/leilao-camp.js`, `js/leilao-sessao.js`, `js/leilao-tela.js`, `js/tm3d.js`, `css/styles.css` e, no GOLAÇO, `js/ajustes-partida.js`,
`js/main.js`, `js/prepartida.js`, `js/prepartida-tela.js`, `js/editor-time.js` e `css/prepartida.css`):
- **Em resumo** (para o dono): na Criar sala e no Saguão (o dono), o "Overall: À mostra · Escondido" (o padrão, à mostra; mudar
  zera os Pronto, como as outras opções; o resumo diz "notas escondidas" e o Saguão a etiqueta "Overall escondido"). Escondido,
  ninguém vê nota nenhuma do leilão ao fim do campeonato — nem no 3D —, e os bots também não: dão lance pela "nota percebida"
  (a nota com até 3 pontos de erro para cima ou para baixo, a mesma em todo aparelho). No fim do campeonato as notas aparecem:
  o time de cada um com as notas, o melhor time pela soma e quem comprou melhor.
- **A opção** (`cfg.overall`, 'mostra' | 'escondido': o campo já existia, sempre 'mostra', desde o PR 1): `criarTreino`/`criarSala`
  com `overall` e `configurar({ overall })` (só o dono, zera os Pronto). Na tela, `segOverall` no segmentado das fotos: na Criar,
  a seção "Overall" depois do tempo de cada jogador; no Saguão, em "Sala e clube", só para o dono (o convidado vê a etiqueta).
- **Regras 5** (`REGRAS` 5, aceitas 1 a 5, `REGRAS_OCULTAS` 5): a regra é uma por versão — o aparelho de antes só olha TODA sala
  nova (a escondida mostraria as notas e daria lances pela nota de verdade). As salas de antes ficam à mostra:
  `ocultasNaSala(sala)` pede `cfg.overall === "escondido"` E regras ≥ 5, e o `configurar` do Overall numa sala de regras 4
  devolve 'regras'.
- **A nota percebida** (`notaPercebida(semente, id, overall)` = a nota + ⌊r × 7⌋ − 3, r = o mulberry32 do `TM.rng` sobre o
  FNV-1a de "leilao:{semente}:percebida:{id}"): uniforme de −3 a +3, igual em todo aparelho e conferível (o teste refaz a conta
  sem o `leilao.js`). O `contexto({ …, notasOcultas })` guarda `ctx.ov` (a percebida, ou a de verdade à mostra) e o robô só usa
  ela: o mercado (o nível de reposição e o valor de cada lote), o p80 do perfil "estrelas" e a ordem por nota (`ctx.rank`). A fila
  dos lotes, o completar e a conferência não mudam (não dependem do robô). À mostra, `ctx.ov` = a nota: o leilão bit a bit igual
  ao de antes (o L7 abaixo).
- **As medidas dos robôs** (`testar-leilao.mjs --so L7`, 1 000 leilões só de robôs, as mesmas sementes; "depois" = `--ocultas`):

  | | main e7124abc | à mostra (PR 6) | escondido (PR 6) |
  |---|---|---|---|
  | Completam sem a reposição | 100,0% | 100,0% | 99,9% |
  | Preço médio de uma compra | R$ 7,56 | R$ 7,56 | R$ 7,67 |
  | Sobra por técnico | R$ 16,8 | R$ 16,8 | R$ 15,6 |
  | Nota média do time (a de verdade) | 74,78 | 74,78 | 74,43 |
  | Quartil de cima mais caro | 100% | 100% | 99% |
  | Duração só de robôs | 12,7 min | 12,7 min | 12,9 min |

  Os robôs compram um pouco pior sem saber a nota (−0,35 na média do time), gastam um pouco mais e quase sempre completam o time.
- **A revelação** (decisão 13, a recomendada): `REVELA_NOTAS` "campeonato" — tudo junto quando o campeonato acaba (a vista diz
  `fim` no último jogo gravado, um instante antes de a sala gravar o estado 'fim'); durante as partidas, inclusive no 3D, ficam
  escondidas. A alternativa "partida" está pronta na mesma constante: `leilao-camp.js revelados(modo, vista, T)` marca os dois
  times de cada jogo feito, e a tela mostra as notas por técnico (`notaOcultaDe(t)`); o 3D continua escondido até o fim. A sessão
  diz `ver().overall`, `notasOcultas` (agora) e `revelados` ([bool × T]).
- **As telas escondidas** (`leilao-tela.js`): o selo "?" no cartão do lote, sem a nota no campinho e nos Próximos lotes, a ficha
  sem a nota e os 6 atributos (já desde o passo 1 do §9); agora também a fala do lote ("Jogador N de M: nome, função", sem
  ", nota N"), a Escalação sem a "Média N" e as Vendas sem "Nota N". O "−1/−2" de fora da função FICA (revisão do PR 6, abaixo:
  ele vem do `specificPenalty`, a posição e os grupos, nunca a nota; a borda âmbar da foto também).
  A posição, o país, o clube, a idade e a altura continuam. Ao jogo: `simOpts.notasOcultas` (contra um bot) e `partida.notasOcultas`
  (o par) — o `tm3d.js partidaDe` põe o `partida.notasOcultas` no pedido.
- **O fim** (`revelacao`): depois dos destaques, "Quem comprou melhor" e "As notas, reveladas" — os técnicos pela conta de quem
  comprou melhor, com a soma das notas dos 11; o toque abre as Vendas do técnico (o campinho com as 11 notas e as vendas com
  "Nota N"). **Quem comprou melhor** = a nota de cada compra contra a nota que o PREÇO pagava no leilão da sala (a reta dos
  mínimos quadrados nota × preço de todas as vendas; `leilao-camp.js compraram`), somado por técnico ("+4 de nota acima do preço
  em 11 compras"). A 1ª conta, a soma das notas menos o gasto, premiava quem não comprava nada (no treino em que a pessoa passou
  tudo, o time de graça "comprou melhor" com R$ 0).
- **No GOLAÇO** (só a tela; `fecho-hash --diff origin/main` 0, `hash-partida` e `hash-igual --ref origin/main` IGUAIS): o
  `partida.notasOcultas` (ou `?notasOcultas=1` nos testes) esconde as notas na tela antes do jogo e no Editar time; a pausa não
  mostra nota. Detalhes no `golaco/CONTRATOS.md` ("Ponte com o Total Match", parte "As notas escondidas do Modo Leilão").
- **Diferente do plano:**
  - **A carta neutra (`cardEl` com `semNota`) não foi preciso:** desde o §9 (as fotos, 15/11) a sala não usa a carta do Ultimate
    (nenhuma `.ut-card`: T4 e T15 conferem); o que havia de nota (o selo, o campinho, os próximos, a ficha) já tinha o
    `notasOcultas` desligado, e o PR 6 o ligou.
  - **O `elenco.js notaExibida` não mudou:** ele é do fecho do hash (mexer nele dá `fecho-hash` ≠ 0). A nota some nas telas que a
    mostram: `prepartida.js dadosDaPartida` (com `notasOcultas`, nota null) e `editor-time.js` (`opc.notasOcultas`).
  - **A raridade no 3D:** escondida, a ficha da tela antes do jogo vai de grafite (`r-n`), não bronze/prata/ouro/verde.
  - **"Quem comprou melhor"** pelo preço (acima), e "o time de cada técnico com as notas" pelo toque na lista (as 88 notas de 8
    técnicos de uma vez não cabem no celular sem rolar muito).
- **Testes** (antes → depois; o antes é a main e7124abc com os testes novos):

  | teste | main e7124abc | PR 6 |
  |---|---|---|
  | `testar-leilao.mjs` NO (as regras, a nota percebida contra a conta do teste, os robôs só com ela, 300 leilões pareados, os 3 aparelhos, revelados/compraram, o treino escondido até o fim) | reprova (regras 4; sem `ocultasNaSala`) | passa |
  | `testar-leilao.mjs` O1 (o Overall pelo `configurar`, zera os Pronto, recusado na sala de regras 4) | reprova (o `configurar` ignora o Overall) | passa |
  | `testar-leilao.mjs --tela` T15 (a opção na Criar; o treino escondido sem nenhuma nota em 48 telas; o fim que revela) | reprova (sem a opção) | passa |
  | `testar-leilao-online.mjs --so telas` D6f (o Overall pelo Saguão) | reprova (sem o segmentado) | passa |
  | golaco `teste-ponte-tm` P15, `teste-prepartida-tela` E27, `teste-editor-tela` 17 | reprovam (as notas à mostra com o pedido escondido; o controle sem o parâmetro também, pela falta do `__golaco.notasOcultas`) | passam |
  | golaco `teste-pausa-tela` P14 (a pausa sem nota e o cartão igual) | passa (a pausa nunca mostrou nota: guarda) | passa |
  | `testar-3d.mjs` seção 8 (o GOLAÇO de verdade com o pedido escondido) | reprova por construção (o pedido sem o campo; não rodado na base) | passa |

  Rodados no fim: `testar-leilao.mjs` 20/20 blocos (103 s), `--tela` 103/103 (517 s), `testar-leilao-online.mjs --so telas,dois`
  39/39, `testar-3d.mjs` (a 1ª rodada inteira achou dois erros do próprio teste novo — a tela mostra um time por vez; com 1 bot o
  jogo é a final e as notas aparecem no fim dele —, corrigidos e a seção 7 + 8 de novo, verde), golaco `teste-ponte-tm`,
  `teste-editor-tela` (49), `teste-prepartida-tela --so ajustes`, `teste-pausa-tela --so notas`, `hash-partida` IGUAL, `hash-igual
  --ref origin/main` IGUAL, `fecho-hash --diff origin/main` 0 e `conferir-estilos.py` sem controle sem estilo.

**A revisão do PR 6** (duas revisões independentes, só de leitura; cada defeito com um teste que reprova antes e passa depois):
- **Em resumo** (para o dono): com as notas escondidas, nada mais entrega a ordem das notas — nem a vaga e a camisa no campinho,
  nem a fila dos lotes —; o Overall escolhido no Começar vale até o fim, mesmo que alguém mexa na sala; o "−1/−2" de fora da
  função volta (ele vem da posição, não da nota); o fim mostra quem comprou melhor com frases claras e, separado, a soma das notas
  de cada time.
- **A vaga e a camisa entregavam a ordem das notas** (médio): os lotes vêm ordenados pela nota (`criarLotes`) e o húngaro da
  escalação automática desempatava pela ordem das linhas — o melhor de dois da mesma função na vaga de índice menor (e na camisa
  menor: `timeDoTecnico`, número = vaga + 1) em ~85% dos pares. Agora, com as notas escondidas, as linhas vão pelo hash da semente
  da sala + o id (`leilao.js embaralhaTime`, dentro do `escalacaoDe`: a mesma em todo aparelho, porque entra na conferência dos
  jogos) e voltam ao índice global. À mostra, a ordem de antes: a escalação, as vendas e o fim de 200 leilões só de robôs iguais
  aos da main, bit a bit (`bitabit` da revisão, com a escalação de cada técnico). A camisa e o campinho das Vendas saem da mesma
  escalação.
- **O Overall e as regras mudados depois do Começar valiam para todos** (médio): o `ver()` lia o `cfg.overall` ao vivo. Agora o
  Começar grava o Overall com os lotes (`lotes.ov`, no online e no treino; os lotes só se gravam no saguão), o `_montaCtx` monta o
  `ctx` com ele e o `ver()` usa o `S.ctx.notasOcultas` depois do Começar. A sala com o Overall (ou as regras) diferente do dos
  lotes congela ("overall"), no `_montaCtx` (quem abre depois) e no `_naSala` (quem já está nela), e a vista continua escondida.
  A transação do Começar recusa ("mudou") o Overall trocado entre os lotes e a sala. Nas regras opcionais
  (`firebase/regras-leilao-validate.json` e o LEIA-ME): o `cfg/overall` só muda com o estado 'saguao' e o `meta/regras` não muda
  depois de criado.
- **O "−1/−2" de fora da função fica** com as notas escondidas: no campinho, no "−N fora da função" da Escalação, no rótulo do
  leitor de tela e na dica ("−1 e −2 marcam quem está fora da função"; a cor é âmbar, não laranja).
- **A fila dos lotes entregava a faixa de nota** (leve): o `ordem` alternava alta, média e baixa dentro de cada grupo (cada trinca
  seguida com uma de cada faixa em ~89%). Escondidas, a fila é sorteada SEM faixas dentro de cada grupo (`ordem(…, semFaixas)`, pela
  semente da sala, igual em todo aparelho; as regras dos goleiros continuam): ~24–26% (o sorteio puro dá ~22%). À mostra, a fila de
  antes.
- **O fim que revela** (leve): "Quem comprou melhor" é uma lista própria — a frase do 1º ("Granito EC levou 10 pontos de nota a
  mais do que pagou (11 compras)"; no negativo, "… a menos do que pagou"), o número de cada um (positivo em verde; o zero, o
  negativo e o "sem compras" em cor neutra) e quem não comprou nada no FIM, com "sem compras" (`compraram`). "As notas,
  reveladas" mostra a soma das notas dos 11 de cada time, da maior para a menor (`somaNotas`, não o ranking de quem comprou
  melhor); o toque abre o time com a nota de cada jogador, e o nome acessível começa pelo texto à vista ("1º Granito EC, Bot
  Estrategista, soma 883. Ver o time de Bot Estrategista com as notas"; no meu, "Ver o seu time": WCAG 2.5.3).
- **As medidas dos robôs depois da revisão** (`testar-leilao.mjs --so L7`, 1 000 leilões, as mesmas sementes; a fila sem faixas
  muda o leilão escondido): à mostra, igual à main (100,0% completos, R$ 7,56, sobra R$ 16,8, nota média 74,78, quartil de cima
  mais caro 100%, 12,7 min); escondido, 100,0% completos, preço médio R$ 7,61, sobra R$ 16,2, nota média do time 74,42, quartil
  de cima mais caro 98%, 12,8 min (antes da revisão: 99,9%, R$ 7,67, R$ 15,6, 74,43, 99%, 12,9 min).
- **A Criar sala e o Saguão**: "notas escondidas" logo depois do formato no resumo (no fim da linha, o "…" cortava); o Overall no
  mesmo lugar nas duas telas (depois do Tempo e antes das Partidas em 3D: no Saguão ele vinha depois do 3D).
- **No GOLAÇO**: o `?notasOcultas=0` não passa mais por cima do pedido do TM que manda esconder (o parâmetro só liga; `main.js`).
  Só página: `hash-partida` e `hash-igual --ref origin/main` IGUAIS e `fecho-hash --diff origin/main` 0.
- **Ficam como estão** (sem conserto no cliente):
  - um aparelho com o TM de antes que JÁ era da sala (entrou antes de atualizar) entra em "só olhar" numa sala de regras 5 e, ali,
    vê as notas: o código velho não sabe escondê-las e não há como mudar o que ele mostra. A v390 encurta a janela (quem atualiza
    passa a jogar a sala escondida);
  - as regras 5 valem também nas salas À mostra: o aparelho de antes não entra em nenhuma sala nova, escondida ou não (a regra é uma
    por versão; separar por sala abriria a porta de uma sala "à mostra" virar escondida depois).
- **Testes** (antes = a branch antes da revisão, com os testes novos; depois = com a revisão):

  | teste | antes | depois |
  |---|---|---|
  | `testar-leilao.mjs` NO3 (a fila: trincas com uma de cada faixa; à mostra = a de antes; as regras dos goleiros e o mesmo em 2 "aparelhos") | reprova (88,9% escondida) | passa (88,9% à mostra → ~26% escondida) |
  | `testar-leilao.mjs` NO6 (quem não comprou nada no fim da lista) | reprova | passa |
  | `testar-leilao.mjs` NO8 (os pares empatados da mesma função: o melhor na vaga de índice menor; 150 leilões, ~750 times; a mesma escalação em 2 "aparelhos", o mesmo custo; à mostra = a de antes) | reprova (84,9%) | passa (81,1% à mostra → 50,3% ± 1,7 escondida) |
  | `testar-leilao.mjs` NO9 (o Overall e as regras mudados depois do Começar no treino: congela, a vista escondida, também em quem abre depois; as regras opcionais recusam as duas gravações e aceitam o fluxo honesto) | reprova | passa |
  | `testar-leilao.mjs` O7 (f) (o mesmo no online, pelo banco falso: os lotes com o `ov`, o Overall e as regras gravados no banco depois do Começar, recarregar) | reprova | passa |
  | `testar-leilao.mjs` PAR4 (a sala de regras 4 mantém o jogo contra um amigo em 3D) | passa (guarda) | passa |
  | `testar-leilao.mjs --tela` T15 (o −1/−2 e a dica, a Criar com o Overall no lugar e o resumo, o fim que revela, também em 667×375) | reprova por construção (não rodado na base: a dica "laranja", o resumo e o fim de antes) | passa |
  | `testar-leilao-online.mjs --so telas` D6f (o Saguão nos 8 tamanhos e o Overall depois do Tempo) | reprova por construção (não rodado na base: o Overall vinha depois do 3D) | passa |
  | golaco `teste-prepartida-tela` E27b (o pedido escondido com `?notasOcultas=0`) | reprova (`--raiz` na base: 4/5 metas) | passa (5/5) |

  Rodados no fim: `testar-leilao.mjs` 20/20 blocos (116 s), o L7 com e sem `--ocultas` (acima), `--tela` 103/103 (547 s; o fim
  que revela com o contraste ≥ 4,8 nos 9 tamanhos, escuro e claro), `testar-leilao-online.mjs --so telas,dois` 39/39,
  `conferir-estilos.py` sem controle sem estilo; golaco `teste-prepartida-tela --so ajustes` 5/5, `teste-ponte-tm`,
  `hash-partida` IGUAL (400 hashes), `hash-igual --ref origin/main` IGUAL e `fecho-hash --diff origin/main` 0. As provas da
  revisão (`hungaro-ordem` 87,1% → 49,6%, `fila-faixas` 89,2% → 23,8%, `cfg-depois`, `bitabit` 200/200 com a escalação) também.

**Os robôs inteligentes (30/11)** (pedido do dono: "o leilão tem que melhorar, principalmente a inteligência dos bots, a quantidade
de jogadores no time deles e o dinheiro"; `js/leilao.js` `limiteRobo2`, `js/leilao-sessao.js`, `ferramentas/lib/robos-leilao.mjs`,
`ferramentas/testar-leilao.mjs` L7 e LB, `ferramentas/dados/robos-ref.json`):
- **Em resumo** (para o dono): nas salas novas os bots gastam o dinheiro (sobravam R$ 16,7 em média por bot e 61% ficavam com
  R$ 10 ou mais; agora R$ 4,2 e 13%; no treino com 1 bot contra quem joga bem, R$ 59 → R$ 22), compram para a formação deles
  (o −1/−2 de fora da função por time 8,1 → 6,2), quase não compram mais "qualquer um a R$ 1" (27% das compras → 12%), deixam
  menos estrela sair barata (5,0% → 3,4%; com quem espera as estrelas do fim, 18,5% → 9,6%) e ninguém do teste — nem quem
  conhece o limite de cada bot — monta time melhor que o deles: no treino com 1 bot, quem jogava bem levava +0,53 de nota média no
  time; agora −0,16. O time deles continua inteiro comprado (os 11, nenhum de graça) e o leilão dura o mesmo (12,8 → 12,8 min só de
  robôs). As salas de antes continuam com os bots de antes.
- **A medida de antes** (`testar-leilao.mjs --so LB --robos`: 300 leilões por cenário, as duas edições, as 30 ligas, T de 2 a 8,
  as mesmas sementes nos dois lados; as "pessoas" de teste em `ferramentas/lib/robos-leilao.mjs`; nas salas de 13 por técnico, as
  de regras 1 e 2, os bots de antes medidos no mesmo instrumento deram o mesmo quadro: sobra R$ 16,4, 0 de graça):
  - **(b) a quantidade de jogadores**: os bots já compravam os 11 em todas as salas (0 completado de graça, também com a pessoa
    parada, a esperta ou a que sobe o preço; o completar só serve a quem não compra: a pessoa parada fica com um time 3,4 pontos
    pior que o dos bots). O que estava errado era QUEM eles compravam: 27% das compras a R$ 1 (o "nível da reposição": com 20 lotes
    por técnico, ~45% dos lotes terminam sem dono, e esse jogador sai a R$ 1 na repescagem de qualquer jeito), a vaga cheia cedo
    (o time completo aos 89% da fila, 2,8 compras por quarto) e fora da função (8,1 pontos de −1/−2 por time; 23% terminavam fora
    da formação do perfil).
  - **(c) o dinheiro**: sobravam R$ 16,7 por bot (p90 R$ 37; 61% com R$ 10 ou mais), R$ 21,4 nas salas de 2 e 3 técnicos e R$ 59
    no treino com 1 bot contra a pessoa esperta; o gasto ia 32/29/26/12% pelos quartos da fila. O "equilibrado" era o pior (R$ 26,1
    de sobra; o "estrelas" R$ 6,8; o "paciente" R$ 19,9): o teto de 35% do saldo num lote valia até a última vaga, e o preço de
    mercado (G·v/V, o "auction calculator") não sobe quando quase não há disputa — com poucos rivais o lote sai pelo limite do 2º.
  - **(a) a inteligência**: a demanda de cada posição era um 4-4-2 para todos (o 3º atacante de quem joga no 4-3-3 não contava;
    a estrela de ataque além de 2 por técnico ficava fora da "demanda" e ia para a repescagem a R$ 1 — 20% dos 10% de cima pela
    nota, contados com os empates no corte, saíam a R$ 2 ou sem dono); o valor do lote não olhava a vaga que ele ocupava no time
    do bot; 5,4% dos lances de R$ 5 ou mais pagavam por alguém pior que um do mesmo grupo vendido a R$ 1 depois.
  - **A exploração**: nenhuma das pessoas de teste ganhava dos bots de antes por mais que +0,2 de nota média no time — a esperta
    (orçamento por vaga), a das estrelas e o resto a R$ 1, a que espera até 65% da fila, a que sobe o preço e larga (Benoit e Krishna
    2001: "raise a rival's costs") e o oráculo (sabe o limite de cada bot no lote) —, menos no treino com 1 bot (+0,53, com o bot
    sobrando R$ 59). As notas da liga são apertadas (no Brasileirão pro, 77 a 83): a diferença entre os times de uma sala é de
    ~1 ponto, e a força sozinha separa pouco — por isso as medidas do dinheiro, da função e das estrelas.
- **O que mudou** (`limiteRobo2`; o §3.5 item 10 tem as contas; as constantes em `ROBO2`, congeladas): a demanda pela formação de
  cada técnico; o valor pela nota efetiva na vaga do time do PRÓPRIO bot (o −1/−2 pelo mesmo húngaro da escalação); o jogador no
  nível da reposição só da reta final (60% da fila) em diante e só se o bot vai precisar dele; o orçamento por vaga (o dinheiro do
  bot por vaga contra o da sala, a inflação da fila, mais lance com 3 ou menos rivais ainda comprando e, dos 35% aos 85% da fila,
  a parte do lote no plano das vagas que faltam); o teto do perfil só enquanto há muitas vagas; nunca acima do maior máximo legal
  dos rivais que podem comprar o lote + 1; o ruído de ±15% e os saltos de lance pelo que falta até o limite. Os perfis seguem dando
  a personalidade (sobra, força e estrelas compradas por perfil depois: estrelas R$ 2,5 · 1,65 estrela · 3,1 na repescagem,
  paciente R$ 4,7 · 1,26, equilibrado R$ 6,4 · 1,03); com as notas escondidas, tudo pela nota percebida (o `ctx.ov`).
- **As fontes**: o valor acima da reposição e o preço inflacionado (dinheiro que resta contra valor que resta) já eram os do zer2 e
  da Rotowire (§3.5); o que entrou agora: o orçamento por vaga e o dinheiro parado como sinal de má gestão (Todd Zola, "The Z
  Files: Money Management and Auction Strategy", Rotowire: "those who leave money on the table, or who overpay just to spend their
  budget, did so because of poor money management"; o plano "realista" que move o dinheiro de uma vaga para outra quando o
  jogador da vaga acaba); a inflação como a razão dinheiro/valor restantes (FanGraphs, "More Discussion of Auction Price
  Inflation"); o máximo de cada rival (saldo − vagas + 1) e o lote que ninguém mais pode cobrir (FantasyPros, "Fantasy Football
  Auction Draft Advice: Spending Strategy" e "Auction Draft Advice: Nomination Strategy"; ESPN, "Strategies and tips for fantasy
  baseball auction drafts"); a reserva para a 2ª metade e o teto de ~1/3 do orçamento num jogador só no começo (FantasyPros, a
  "50/20"); não ser previsível (os guias de leilão: "mix it up, hide your agenda"); o "raise a rival's costs" — subir o preço do
  rival para esvaziar o caixa dele — de Benoit e Krishna, "Multiple-Object Auctions with Budget Constrained Bidders", Review of
  Economic Studies 68 (2001), medido com a pessoa "bomba" e o oráculo (o bot nunca paga acima do próprio valor, e o dinheiro que
  sobra no fim não vale nada para ele).
- **As medidas, antes → depois** (300 leilões por linha; "pessoa" = o técnico 0 com a política de teste, os outros bots):

  | | antes (regras 1 a 5) | depois (regras 6) |
  |---|---|---|
  | Comprados × de graça por bot | 11 × 0 | 11 × 0 |
  | Sobra por bot (média · p90 · com ≥ R$ 10) | R$ 16,7 · 37 · 61% | R$ 4,2 · 11 · 13% |
  | Sobra com 2 técnicos · 4 · 8 | R$ 25,6 · 17,2 · 15,1 | R$ 10,4 · 3,6 · 3,5 |
  | Treino com 1 bot e a pessoa esperta: sobra do bot · vantagem da pessoa | R$ 59,4 · +0,53 | R$ 22,5 · −0,16 |
  | Gasto pelos quartos da fila (o 4º com a repescagem) | 32 / 29 / 26 / 12% | 29 / 27 / 25 / 19% |
  | Compras por quarto (e na repescagem) | 2,8 / 2,8 / 2,8 / 2,3 (0,4) | 2,1 / 2,1 / 2,6 / 2,5 (1,8) |
  | Compras a R$ 1 · preço médio | 27% · R$ 7,57 | 12% · R$ 8,71 |
  | −1/−2 de fora da função por time · fora da formação do perfil | 8,1 · 23% | 6,2 · 15% |
  | Estrelas (acima do 10º percentil) a R$ 2 ou sem dono | 5,0% | 3,4% |
  | R$ 5+ por alguém pior que um do grupo vendido a R$ 1 depois | 5,4% | 1,9% |
  | Preço × nota (Spearman) · força média do time dos bots | 0,72 · 74,55 | 0,73 · 74,72 |
  | Notas escondidas: sobra · Spearman (pela nota de verdade) | R$ 16,3 · 0,39 | R$ 4,4 · 0,43 |
  | Pessoa esperta: vantagem · tem o melhor time | −0,08 · 22% | −0,41 · 10% |
  | A que espera as estrelas: vantagem · estrelas baratas | −0,08 · 18,5% | −0,54 · 9,6% |
  | A que sobe o preço e larga: vantagem · sobra dos bots | −0,24 · R$ 17,9 | −0,34 · R$ 4,4 |
  | O oráculo (sabe o limite de cada bot): vantagem | −0,13 | −0,64 |
  | Estrelas e o resto a R$ 1: vantagem | −0,02 | −0,82 |
  | A pessoa parada (o time todo de graça): vantagem | −3,35 | −3,85 |
  | Duração só de bots | 12,8 min | 12,8 min |

  A "vantagem" é a nota média (menos o −1/−2) do time da pessoa, na melhor formação que cabe, menos a média dos times dos bots da
  mesma sala, cada um na formação dele (a chance justa de ter o melhor time é 24%).
- **O que piorou ou ficou** (medido, sem conserto ainda): o bot compra um pouco mais tarde (4,1 jogadores na metade da fila; antes
  5,6) e 1,8 dos 11 na repescagem (antes 0,4) — é o jogador do nível da reposição, que sai a R$ 1 lá de qualquer jeito; comprá-lo
  cedo era o que enchia a vaga e deixava o dinheiro parado (com o "enche" a 0 a sobra volta a R$ 9,1 e as estrelas baratas a 8,1%).
  Com 2 técnicos só de bots as estrelas baratas ficam iguais (6,4% → 8,5% nesta amostra, ~5% noutra: só um pode comprar o lote com
  frequência) e o preço segue menos a nota (0,62 → 0,57): com um rival só, o dinheiro vai mais cedo. No treino com 1 bot contra a
  pessoa esperta o bot ainda fica com ~R$ 22: sem outro rival, o que ele não gastou é o que ninguém disputou (mais inflação só
  adiantava o gasto — 39% no 1º quarto — sem melhorar o time dele: medido com 2× e 3×).
- **As salas de antes**: `REGRAS` 6 (aceitas 1 a 6, `REGRAS_ROBOS` 6); o `contexto({ regras })` escolhe os robôs
  (`robosDe`: 1 nas salas de regras 1 a 5, 2 nas de 6; sem regras, os deste aparelho) e a sessão passa as regras da sala
  (`_montaCtx`). Os de antes (`limiteRobo1`) não mudaram uma linha: os 1 000 leilões do L7 com as regras 5 dão o mesmo sha256 das
  vendas e do fim que a main (929e1bd4), à mostra e escondidos — conferido contra a origin/main pelo git e gravado em
  `ferramentas/dados/robos-ref.json` (o CI não tem a main: confere contra a referência; `--gravar-robos` a regrava, `--com-main`
  compara de novo pelo git). O treino guardado no aparelho antes da v392 reabre com os bots de antes. O aparelho de antes (v391)
  só olha as salas de regras 6 (os bots dele dariam outros lances: a regra é uma por versão). O `vivo`, a conferência e o
  `.validate` opcional não mudaram (os robôs só escolhem lances legais; o L7 confere cada lance contra o máximo e a conferência em
  60 leilões honestos).
- **Testes**: `testar-leilao.mjs` LB (17 metas com os bots de regras 6; os de antes reprovam em 13 — sobra média, p90, R$ 10+
  parados, salas de 2 e 3, o último quarto do gasto, a função, as compras a R$ 1, as estrelas baratas, o caro por ruim, as notas
  escondidas, a que espera, a bomba e o treino com 1 bot — e passam nas 4 guardas: o time inteiro comprado, nenhum quarto acima de
  35%, o preço segue a nota e a pessoa esperta sem vantagem; mais a força dos bots que não cai, a duração ≤ +10% e os novos não
  mais fáceis de explorar; ~75 s), L7 (os de regras 6 com as metas de sempre e os de antes bit a bit; ~70 s no CI), L10 (o
  "lance que não sobe" num lance que cobre outro: com os saltos, o 1º lance do lote já pode valer 3), NO1, TD10, PAR4 e o T15 do
  `--tela` (as regras 6); `--robos` imprime a tabela acima.

---

## 9. Visual pelas fotos (15/11)

Pedido do dono (15/11), com o print da tela do lote no iPhone: "tem que ser mais organizado e n quero a cartinha do
jogador. qro igual as imagens". "Igual" = a organização, a hierarquia e os componentes das 8 fotos de 14/11; as cores, a
marca e as fontes continuam as do TM. Do site de referência não entra nada (§0: nome, a nota com o bicho, o amarelo, o
Pix, os nomes dos bots das fotos, a sala pública). A especificação inteira, tela a tela e com as medidas na largura de
390, foi feita com os prints das nossas telas (treino e o Saguão pelo banco falso) lado a lado com as fotos.

**A tela do lote** (o 1º passo; o resto do leilão continua igual):
- **Topo:** a marca do TM (com o ‹ de voltar) e 6 ícones sem texto, 44 × 44, com `aria-label` e `title` iguais aos de hoje:
  tema (`sun`/`moon`, grava como a Config), Som, Vendas (`history`, que entra no gerador de ícones), Como funciona
  (`book-open`), Participantes, Sair (vermelho). O olho e o copiar da foto não entram (7 ícones de 44 px não cabem em 360;
  o copiar fica no Saguão). O título e a liga vão para um `h1` do leitor de tela e para a folha "Como funciona".
- **Abas em pílula** centralizadas (36 px de altura, sem ícone; a feita com ✓; a ativa em verde cheio).
- **"Jogador N de 52"** num chip centralizado.
- **Um cartão só, sem a carta do Ultimate:** a foto redonda (na pública, a silhueta da carta), o selo da nota à esquerda da
  foto, o escudo do clube num círculo sobre o canto, o nome grande (até 2 linhas), "função, clube", chips (bandeira +
  país, os grupos, a altura) e o (i) da ficha; embaixo o anel do relógio ("06") e "Fulano lidera / R$ 9" grande; e até 3
  lances anteriores (sem o da frente) com altura fixa.
- **Seu clube** solto na página (escudo, nome, VOCÊ, saldo, a barra, "R$ X para N vagas" · "média de R$ Y por vaga") e o
  **campinho verde** com as vagas em círculo (a sigla quando vazia; a foto ou a silhueta e o sobrenome quando preenchida;
  "4/11"). Saem daqui: a contagem GOL/DEF/MEI/ATA, o "Máximo agora", o bloco Técnicos (a folha Participantes já mostra o
  saldo e o estado, e ganha o toque que abre o time) e o bloco Seu time; os Próximos lotes ficam numa linha recolhível no
  fim.
- **Barra de lance:** a linha do motivo fica; +1 · +5 · +10 em verde cheio (o valor só no `aria-label`) e "Tudo R$ X" em
  destaque com o valor ao lado; "Outro valor" (16 px) · "Dar lance" tonal · "Passar" só texto.
- **Deitado (844 × 390):** o topo numa linha, o cartão deitado à esquerda com o anel à vista, a barra numa linha.
  **PC:** nada de ponta a ponta (a sala em 1000 px, 2 colunas a partir de 1024 px; de 600 a 1023, uma coluna de 560).

**A Criar sala e o Saguão** ficam especificados para um passo depois (seções soltas com cartões de opção e desenhos, o passo
com deslizante, o segmentado da formação com o campinho verde, a barra fixa com o resumo; no Saguão, o título grande, o
código na caixa tracejada, Copiar e Compartilhar lado a lado, o papel e o estado em caixa alta, o resumo num cartão verde
e "Sala e clube" num cartão só). Não entram: o 5 em campo (decisão 3), a sala pública e, antes do PR 6, o "Overall
escondido".

**Pontos em aberto** (com a recomendada): o valor fora dos botões +N (sim, como a foto); o campinho verde nos dois temas (a
Escalação continua com o de hoje até ganhar o desenho novo); a ficha (i) também sem a carta (o cabeçalho do cartão + os 6
atributos em números); os chips de posição neutros no cartão; as pílulas com 36 px (a foto tem 23). Nos testes: o T4 do
`--tela` passa a contar as 11 vagas do campinho novo e a ler o fundo do cartão novo no tema claro, e entra um teste que
reprova com qualquer `.ut-card` na aba Leilão.

**Feito no passo 1 (branch `leilao-visual`, sem a Criar, o Saguão, o Campeonato e a versão: o PR 4 corre junto):**
- `js/leilao-tela.js`: a moldura (a marca `.lei-marca` com o `tb-back`, o `h1.lei-sr`, os 6 `.lei-sb` só de ícone; o tema
  segue o do TM pelo laço), as pílulas, o lote (`fotoBox`, `seloNota`, `infoJogador`, `campinhoVagas`, `notasOcultas` — hoje
  sempre falso: o PR 6 liga pelo `V.notasOcultas`), o relógio em 2 dígitos, a barra (o valor dos +N no `aria-label` e no
  `title`; "Outro valor" sempre, o máximo no rótulo do campo), a folha Participantes com o toque que abre o time e a ficha sem
  a carta. `js/ultimate.js`: só exporta a `silhueta`. `ferramentas/gerar-icones.py`: o `history`.
- Medidas que mudaram de propósito no `--tela`: o T4 lê o cartão `.lei-lote-card` (o Seu clube ficou sem caixa) e a cor dos
  ícones (não o fundo); conta as 11 `.lei-cv-vaga`; os blocos abertos viraram só os Próximos lotes. Entraram: nenhuma
  `.ut-card` na aba, tudo no mesmo cartão, o topo e as pílulas, a barra das fotos e ≤ 1000 px nos 8 tamanhos; o contraste dos
  chips e das pílulas (a inativa no claro ficou em #4a5c50: com o `--text-dim` dava 4,43:1); no T5 o toque nos Participantes e a
  ficha sem a carta; no online (telas) o T6b com as 4 pílulas numa linha em 360 × 740.

**Revisão do passo 1 (15/11; três lentes: fidelidade às fotos, nada sobre nada/claro/acessibilidade e regressão):**
- **Grave:** o 1º toque do Tudo ("Confirmar" e o valor na mesma linha) passava do botão em todo celular em pé (em 360 por cima
  do +10 e cortado na borda). Agora só "Confirmar" (17 px; o valor já está na linha de cima). Novo no T4: o Tudo armado nos 8
  tamanhos e em 667 × 375 e 740 × 360, o texto a ≥ 2 px das bordas.
- **Médios:** a Escalação também no campinho das vagas (a cartinha voltava a um toque; tocar em dois troca, a 1ª com o anel
  branco; o `campinho`/`cartaEl` saíram da sala); o VOCÊ do Saguão e dos Participantes de volta (a regra base tinha saído junto
  com a do seu clube: no claro, branco no branco; T5 e o 6c do online); o campinho com as linhas retas e as vagas à mesma
  distância na linha (no 5-4-1 o nome do zagueiro central encostava na nota do goleiro; o nada sobre nada mede agora a bola, o
  nome, a nota e o −N; T8 em cada formação que cabe); contraste ≥ 4,5:1 nos dois temas (os lances de antes sem opacidade, o
  Tudo e o Dar lance no claro, a grama mais escura com o branco cheio; T4); o deitado de 560 a 799 px numa coluna com o placar
  numa linha (667 × 375: nome quebrado, "M…", "Outro val"; T4 com 667 × 375 e 740 × 360: o anel e o valor acima da barra).
- **Leves:** os lances de antes somem sem nenhum; a faixa Vendido sobre a linha do relógio e com o nome do vendido; as
  pílulas com 30 px (26 deitado) e o alvo de 44 pelo `::after`, o chip com 15 px; o hover só com mouse; o som desligado sem
  apagar; o −N com 11 px; os Próximos lotes à esquerda no PC; a silhueta com a borda e escura na cor clara do clube
  (luminância > 0,3); o nome do clube de 16 letras em 360; "+1: lance de R$ X" e "Ver o seu time: R$ X, N de 11, estado";
  na pausa, "Aguarde o próximo jogador · seu máximo R$ X"; o T5 mede o placeholder de verdade.
- **Fica:** em 568 × 320 (o iPhone SE de 1ª geração deitado) o anel fica 30 px abaixo da barra até rolar (o topo de 44 px e
  as pílulas em 2 linhas); no 5-4-1 e no 3-5-2 em 360–390 os sobrenomes de 9–10 letras da linha de 5 ainda saem com "…".

**Feito no passo 2 (a Criar sala, branch `leilao-visual-b`; o Saguão fica para o passo 3):**
- `js/leilao-tela.js` (rota `leilao-criar`), pelas fotos `a8c8ed5a`, `79d4002b` e `a177cbb4`: seções soltas (`.lei-cs`, o título
  `h2.lei-cs-tit` de 20 px, sem caixa): a **Liga** num cartão grande marcado com o "Trocar" (a folha das 30 ligas fica); o
  **Formato** em 3 cartões com o desenho em SVG (`desenhoFormato`: a tabela, a chave, as duas; `seletorFormato(…, { ilustrado })`),
  marcados pela borda e pelo fundo, sem o check, com "N rodadas com T técnicos · ~X a Y min" (a duração não quebra); os
  **Técnicos na sala** (só no online) e os **Bots de treino** no − e + quadrados tonais com o número de 44 px e o deslizante
  ligado (`passo(…, { deslizante })`; no treino só os bots, 1 a 7); o **Tempo de cada jogador** no segmentado das fotos (saiu do
  "Mais opções", que acabou; a dica diz quanto dura o leilão); as **Partidas em 3D** no mesmo segmentado (`seletor3d(…, { seg })`,
  só com bots); **Sua formação** no segmentado 3 × 2 com o campinho das vagas embaixo (`campinhoVagas(null, −1, { formacao })`: o
  mesmo da aba Leilão, vazio, 62% da largura); **Seu clube** com o nome, a sigla e o "Escolher escudo" tonal com o escudo dentro
  (`editorClube(…, { escolher })`, abre o seletor de hoje); e a nota do dinheiro do jogo. Embaixo a **barra fixa**
  `.lei-criarbar`: o resumo numa linha com "…" ("**Liga Brasil A.** 4 técnicos, mata-mata, 4-4-2, leilão de cerca de …"; o
  texto inteiro no `title`) e o "Começar o treino" / "Criar sala"; a página termina com o espaço da altura dela e o
  scroll-padding (pelo `ResizeObserver`; ao sair, só desfaz o que ela pôs). Lado a lado a partir de 600 px de largura.
- O Saguão continua igual: as peças novas são opções (`deslizante`, `ilustrado`, `seg`, `escolher`) e o CSS delas mora em
  classes novas (`.lei-seg`, `.lei-formatos.ilu`, `.lei-passo.desl`, `.lei-esc-escolher`, `.lei-criar …`).
- Testes: no `--tela` (T2) o treino com só os bots (1–7, o deslizante junto), os cartões do formato (o desenho certo, sem o
  check, o marcado pela borda e pelo fundo e os outros iguais), a formação 3 × 2 com o campinho (as 11 vagas vazias com a
  sigla, "0/11", o toque troca), o contraste ≥ 4,5:1 de todo texto nos dois temas, o claro, a Criar online sem a conta (os
  técnicos 2–8, os bots 0 a T − 1 e presos quando os técnicos descem, o 3D só com bots) e, em 40 telas (treino e online, os 8
  tamanhos e 667 × 375 e 740 × 360, escuro e claro), a barra fixa embaixo com o resumo numa linha, o último campo acima dela no
  fim da rolagem, as seções sem caixa e a coluna ≤ 600 px; o "atrás da barra" do nada sobre nada vale também para ela. No
  online, o D1b (a Criar com a conta: o deslizante 2–8 e 0–1, o cartão marcado, a barra e nada sobre nada nas 3 telas, escuro
  e claro).

**Feito no passo 3 (o Saguão, branch `leilao-visual-b`):**
- `js/leilao-tela.js` (rota `leilao-saguao`), pelas fotos `c0a68c56`, `ec336399`, `16df9adb` e `5a8e090c`: o título "Prepare seu
  clube." (30 px) com a frase do convite e "N/M participantes" com o ícone; o **código** numa caixa tracejada (`.lei-cod-caixa`:
  "Código da sala", o código ou ••••••, o olho e o copiar como ícones de 44 px; o copiar copia só o código, o Copiar convite copia o
  link; o QR continua com o olho); **Copiar convite** (verde cheio) e **Compartilhar** (tonal, só com `navigator.share`) lado a
  lado; os **Pedidos de entrada** (só o dono, um cartão; "Quer entrar" em caixa alta, Aceitar e Recusar com 44 px; sem pedido,
  "Nenhum pedido agora"); os **Participantes** num cartão com "N/M", cada um numa linha-cartão (`.lei-part.sag`): o escudo, o
  nome (quebra em duas linhas em vez de cortar) com o VOCÊ, o papel em caixa alta com o #número e, à direita, o estado numa
  pílula em caixa alta (PRONTO verde, AGUARDANDO no tom — o "Falta confirmar" de antes, no `title` —, BOT, AUSENTE, SAIU) e o
  Tirar do dono num ícone de 44 px; na coluna estreita (o celular em pé; com o Tirar, até 360 px de coluna) a pílula e o Tirar
  descem para baixo do nome, a lista inteira do mesmo jeito; o **resumo** num cartão de destaque verde do TM (`.lei-sag-res`:
  "Cada técnico entra com R$ 100.", a frase, as etiquetas — a liga, até N técnicos, os bots ou "Só gente de verdade", até N
  jogadores, o tempo, o formato, "3D: N min · Dificuldade" com bots e "Sem chat" —, a duração com a sala cheia e "X de N
  prontos"); **Sala e clube** num cartão só (`.lei-sag-sala`): as opções da sala do dono (a liga no cartão da Criar com o Trocar,
  o formato na lista das fotos — `seletorFormato(…, { lista })`, o trilho tonal com o escolhido em relevo —, técnicos e bots no
  passo com o deslizante que grava ao SOLTAR — `passo(…, { soltar })`: a seção é refeita a cada mudança e o arraste perderia o
  dedo —, o tempo e as Partidas em 3D nos segmentados; "Mudar uma opção da sala zera os Pronto de todos"); quem não é o dono só vê
  o formato (`{ soVer }`, sem apagar) e "Só o dono muda as opções da sala"; depois de uma linha, o seu clube (o nome, a sigla, o
  "Escolher escudo" da Criar e o Salvar) e a sua formação no segmentado 3 × 2 com o campinho das vagas; a **barra fixa** com
  "**N de M prontos.** Falta confirmar: …" e o botão de 56 px (Pronto verde cheio; pronto, "Pronto. Toque para cancelar" tonal
  com o check; o dono, "Começar o leilão"); a linha do motivo só com o que importa agora (a conexão, um erro, faltar gente).
  Uma coluna de 560 px; duas (o convite e os participantes | o resumo e Sala e clube) no PC (até 1000 px) e no celular deitado a
  partir de 800 px. Ficam: a tela do pedido esperando, o modo "depois do Começar" (o convite para quem trocou de aparelho, os
  pedidos dele com o Passar o clube), as falas da região ao vivo, o foco que volta ao mesmo botão.
- A moldura: as 4 pílulas do online numa linha até 400 px (em 390 o Campeonato quebrava); deitado de 560 a 799 px, numa linha só
  delas embaixo da marca e dos ícones (quebravam no meio do topo).
- Achado de passagem (já existia): a seção do seu clube refeita no meio de um Aceitar (a cor de quem entrou muda as cores
  usadas) ficava apagada depois dele — a chave dela só olhava as ações "clube" e "forma"; agora qualquer ação a caminho.
- Testes (`testar-leilao-online.mjs`): D1c (a caixa tracejada, o olho e o copiar de 44 px, o copiar só com o código, os dois
  botões do convite lado a lado), D3b (o pedido no cartão e, recusado pela tela, "Nenhum pedido agora"), D6b (o Saguão do dono e
  do convidado: o título, a contagem, o papel e o estado em caixa alta, o VOCÊ, o Tirar só do dono, as etiquetas do resumo,
  Sala e clube do dono e só para ver, o seu clube aceso, a barra), D6e (o contraste ≥ 4,5:1 de todo texto nos dois temas, no dono e
  no convidado; os cartões brancos e o resumo verde claro no claro), D5b (o Pronto pela barra), 3D0 (a etiqueta e as opções do 3D
  com bots) e o T3 com o nada sobre nada do dono e do convidado nos 8 tamanhos, 667 × 375 e 740 × 360, escuro e claro. Mudados
  de propósito: o T2b (o foco no título do cartão) e o T5 (espera o batimento a caminho antes do "Atualizando…").

**Revisão dos passos 2 e 3 (15/11; três lentes: fidelidade às fotos, nada sobre nada/claro/acessibilidade e regressão):**
- **Médios:**
  - Os participantes no celular em pé: a pílula do estado à direita do nome, na mesma linha, como na foto `c0a68c56`. Antes
    ela descia para baixo do nome abaixo de 340 px de coluna, e cada linha tinha 96–114 px; agora tem 61 px com nome curto
    e 83 com nome de duas linhas.
  - O Tirar do dono foi para trás do "Tirar alguém da sala", como o "Editar" de uma lista ("Concluir" volta). Ligado, cada
    técnico mostra o Tirar de 44 px no lugar da pílula.
  - O #número aparece só quando dois participantes têm o mesmo nome. A folha Participantes e o Tirar o dizem sempre.
  - O deslizante ficou dentro da coluna: com 100% de largura mais a margem, o trilho passava 8 px.
  - No celular deitado de 560 a 799 px, com as 4 pílulas, ficam 11 px entre os ícones e as pílulas. O alvo de 44 px das
    pílulas subia 3 px por cima do tema e do som, e um toque ali trocava de aba.
- **Leves:**
  - O resumo do Saguão mais perto da foto (500 → 419 px em 390):
    - as etiquetas dos jogadores, do tempo e do formato; os bots e o 3D só com bots;
    - a liga fica na frase, e os técnicos em "N/M participantes";
    - etiquetas de 13 px e 30 px de altura;
    - "min" colado no número.
  - Os formatos na ordem das fotos (Pontos corridos, Mata-mata, Pontos + mata-mata). O Mata-mata continua o padrão.
  - A duração do formato numa linha só dela: o "·" ficava pendurado.
  - O − e o + na ponta ficam apagados por `aria-disabled`, e o foco do teclado fica neles. Antes caía no BODY na Criar e no
    1º rótulo do cartão no Saguão.
  - O escudo ao lado do nome e o do "Escolher escudo" não entram mais no nome lido pelo leitor de tela (`aria-hidden`).
  - O AGUARDANDO é lido como "Falta confirmar o Pronto" (`.lei-sr`, antes um `title`).
  - Os botões da Criar e do Saguão na Inter: saíam na fonte do navegador.
  - A barra do Saguão numa linha com "…", com o texto inteiro no `title`. O "Só você na sala" fica em duas linhas.
  - A barra da Criar no PC (≥ 1024 px) mostra o resumo inteiro em até duas linhas, com 880 px de largura.
  - O nome do pedido de entrada fica ao lado do escudo (base de 140 px).
  - As pílulas menores de 381 a 400 px só valem para as 4 do online: o treino volta ao da 1ª parte.
  - O campinho da formação: o círculo central menor (13%) e as vagas vazias sem transparência. A linha passava por dentro
    dos meias do meio.
  - O "Salvar o clube" só fica à vista quando há o que salvar.
  - O "Escolher escudo" perdeu a seta.
  - A dica "Jogar em 3D ou Simular" saiu do Formato e foi para as Partidas em 3D.
  - A Criar termina num cartão verde: "Cada técnico entra com R$ 100." e a nota do dinheiro do jogo.
- **Testes:**
  - D6b: a pílula na linha do nome, sem #número, o "Tirar alguém da sala" com o Tirar e o Concluir, as etiquetas novas, a
    liga na frase, a ordem, o deslizante na coluna e o Salvar escondido.
  - D6d, novo: o dono muda tempo, formato, técnicos e bots pela tela. Confere que o Pronto do convidado zera, que o foco
    fica no botão depois do Enter, que o deslizante só grava no change, que as Partidas em 3D e as etiquetas aparecem e
    que a ponta segura o foco.
  - T3: a pílula ao lado do nome nos 8 tamanhos e o nada sobre nada também com o Tirar ligado (60 medidas).
  - T4: o Salvar escondido, à vista e escondido de novo.
  - T6b: o alvo das pílulas a ≥ 2 px dos ícones em 7 tamanhos, com o deitado estreito.
  - No `--tela`, o T2: a ordem, a duração numa linha, o foco na ponta, o deslizante na coluna e o resumo inteiro no PC
    nas 40 telas.
  - `testar-sobreposicao.mjs` passou a comparar só elementos da mesma camada fixa. A barra fixa da Criar dava 15 falsos
    positivos; agora dá 0 em `leilao-criar` e em `leilao`.
- **Ficam** (diferentes das fotos ou de propósito):
  - O deslizante "Técnicos na sala" do Saguão continua com o mínimo móvel (pessoas + bots). O trilho cheio ou vazio depende
    de quem está na sala.
  - As setas do teclado não andam nos segmentados (cada opção é uma parada do Tab).
  - O T4 do "Vendido" mede o círculo de 28 px do (i), não o alvo de 40 px. A faixa tem `pointer-events: none`.
  - O título do resumo do Saguão ocupa duas linhas em 390 (a Inter é ~15% mais larga que a condensada da foto).
  - Com bots, o resumo tem 6 etiquetas em 3 linhas (a foto tem 4 em 2).
  - O dono vê o Tirar só depois de um toque a mais.
