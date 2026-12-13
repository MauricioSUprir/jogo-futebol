// teste-ponte-tm: a ponte com o Total Match em Node (contrato "Ponte com o Total Match" no CONTRATOS.md) — o pedido do
// TM vira elencos e times (tm-times.js), a partida com o humano no lado do usuário e a trava "só o meu jogador"
// (partida.js, acoes.js), a súmula e o resultado no formato do contrato (sumula.js). Os pedidos são montados aqui (o
// formato v2 do tm3d.js, com as vagas da prancheta do TM): o teste não depende do TM nem de arquivo de fora.
//
//  P1  sem recuo: a partida padrão (Golaço × Ventania) tem o MESMO hash a cada 300 passos com e sem as opções novas
//      (humano 0, sem trava) e antes/depois de registrar os elencos do TM; o treino não tem m.trava/m.timeHumano novos.
//  P2  tm-times: ids 1001–1018 e 2001–2018, o mapa id → tmId, a formação do TM → a do GOLAÇO (4-3-3, 4-2-3-1, 3-4-3 →
//      3-5-2, 4-1-2-1-2 → 4-4-2), o goleiro no GOL, 11 vagas distintas, a vaga da prancheta respeitada (o lateral-esquerdo
//      na esquerda, o zagueiro posto na lateral direita joga lá), o nível comprimido (overall 90 → 82, 60 → 67) e a nota
//      na posição = nível ± 1; atributosDe devolve uma CÓPIA do attr; registrar de novo o mesmo elenco substitui.
//  P3  humano no visitante: m.timeHumano 1, humanos [1], o controlado é do time 1 e a entrada vai para ele;
//      entradaDemoPartida joga pelo time 1.
//  P4  trava: o travado (pedido com ele no BANCO entra no lugar do titular mais parecido) é o controlado desde o começo e
//      NUNCA deixa de ser, numa partida inteira com TROCAR/GOLEIRO apertados o tempo todo pelo "humano" (humano 0 e 1);
//      a substituição do travado é recusada (código 4).
//  P5  resultado (§2) de 3 partidas curtas inteiras IA × IA: homeGoals/awayGoals = placar = soma dos gols por lado; posse
//      somando 100; chutes ≥ no alvo ≥ gols (sem contra) por lado; minuto inteiro 1–90; cor 'yellow'|'red'; o tmId de
//      cada gol é do lado certo (o do gol contra, do outro lado), a assistência do mesmo time do autor; `jogador` só com a
//      trava, com a nota em 4,5–10.
//  P6  súmula com eventos montados: assistência, gol contra (lado = beneficiado, autor do outro time, sem assistência),
//      pênalti (evento 'penalti' no mesmo passo), chute desviado (autor = quem chutou, assistência mantida), 2º amarelo =
//      amarelo + vermelho, minuto 46 no começo do 2º tempo, posse 50/50 sem bola rolando.
//  P7  as estatísticas das cenas: escanteios e faltas = contadores independentes, o porTempo no apito do 1º tempo, o
//      resultadoTM com as chaves de antes; P7b o chute aberto no apito do 1º tempo fecha no apito (fica no 1º tempo).
//
//  P7  as estatísticas das cenas (escanteios, faltas, porTempo) contra contadores independentes; o resultadoTM com as chaves
//      de antes.
//  P8  (o pós-jogo, PR 4) o campo OPCIONAL `melhor` do resultadoTM = o argmax independente da nota de quem jogou, com a nota
//      da mesma conta do `jogador` (o travado melhor em campo: as duas iguais); o resto do resultado igual campo a campo ao
//      da versão de antes (--base <pasta js da base>: a súmula da base lida nos mesmos passos; sem ele, ao montado de novo).
//
//  P9  (item 64: o Personalizar da tela antes do jogo) a escalação mudada ANTES do jogo (a edição da tela vira a escalação de
//      criarPartida: prepartida.js edicaoParaTimes) chega ao resultado: o reserva que começou jogou (toques na súmula, entre os
//      candidatos do melhor em campo) e o titular tirado não (nenhum toque, nunca em gols, cartões ou melhor), sem substituição.
//
//  P10 (item 31: a foto do autor na comemoração e nas fichas) as fotos do pedido do TM (js/tm-fotos.js, fora do fecho):
//      P10a o pedido pro com fotos → fotosDoPedido = exatamente as aceitas (http(s) absoluto da MESMA origem e data:image JPEG/PNG/
//      WebP ≤ 48 000), cada uma no id certo pelo TM.mapa — recusa data:text/html, SVG, data: grande, outra origem, relativo,
//      javascript:, número e objeto; P10b o mesmo pedido público (e sem `edicao`) → nenhuma; P10c o Rumo ao Estrelato com o travado
//      vindo do BANCO (o travadoTitular reordena: a foto pelo índice daria a do titular deslocado); P10d o mesmo time dos dois lados
//      (os mesmos tmId; fotos diferentes por lado: só pelo tmId daria a do outro lado); P10e a foto FORA do hash: timesDoPedido com
//      e sem fotos idênticos (JSON) e a partida com o mesmo hash a cada 300 passos. Na versão sem js/tm-fotos.js REPROVA.
//
//  P11 (item 31, revisão R2) o Total Match sem espaço no localStorage (os saves dele moram no mesmo): o tm3d.js grava o pedido
//      sem as fotos importadas (data:) e, se ainda faltar, sem foto nenhuma — a foto sai, o jogo 3D não (antes o setItem falhava e o
//      TM simulava a partida que antes das fotos abria em 3D). Lê o tm3d.js da pasta do TM (--tm, ou ao lado da --js) num vm.
//
//  P12 (item 33: o tempo de jogo e a dificuldade no pedido; js/ajustes-partida.js, fora do fecho) ajustesDoPedido: sem
//      `partida` → nulos; minutosPorTempo 6 → 6 e 7/"abc"/−1 → null; dificuldade 'dificil' → 'dificil' e 'Difícil' → null; o
//      pedido do online (modo 'online') → a duração do anfitrião e NUNCA a dificuldade; ajustesFixos → fixos. A partida do pedido
//      com eles: ticksPorTempo 21 600 (6 min), m.dificuldade 'dificil' ('normal': sem o campo), com a trava (B) a dificuldade vale
//      contra o travado em campo (nivelContra do time da IA não-nulo) e o resultadoComAjustes põe a mais fácil usada e a duração
//      (não no online nem no Livre). A "mais fácil usada" conta só os níveis em que a pessoa jogou um passo (nivelDoPasso: o nível
//      atravessado no ciclo da pausa sem passo não conta; a demo e o online não contam). Na versão sem js/ajustes-partida.js REPROVA.
//
//  P13 (item 35: o clássico no pedido; js/ajustes-partida.js classicoDoPedido, fora do fecho): partida.classico true → true;
//      false, ausente, 'true' (texto) e sem `partida` → false; o pedido do online (modo 'online': o do anfitrião, o mesmo objeto
//      nos dois aparelhos) → true nos dois lados. A partida do pedido (como o main.js: {classico: true} só quando ligado) com
//      m.classico === true; sem ele o campo NÃO existe (fora do hash). Na versão sem classicoDoPedido REPROVA.
//
//  P14 (item 106: a tela cedo) o tm3d.js do TM num vm com um DOM de mentira: o recado 'tm3d:tela' (a tela antes do jogo à vista
//      ANTES do 3D) esconde o aviso "Abrindo o estádio 3D…" e o X, cancela o aviso de demora de 30 s e NÃO chama o fns.pronto (a
//      porta do Online 3D continua no 'tm3d:pronto'); no 'tm3d:sair' a tela do quadro já está fora da vista dentro do fns.sair e o
//      remove() (o desmonte do WebGL do quadro, da mesma origem: 1–9 s no Chromium sem GPU) vem numa tarefa depois; sem o
//      'tm3d:tela' (o motor antigo) o 'tm3d:pronto' tira o aviso e o X como antes; o abre3d com um quadro aberto tira o velho na
//      hora; com a aba escondida (o requestAnimationFrame que não vem), o relógio tira o quadro em ~1 s. Na versão sem
//      TM.tm3d._abre3d REPROVA.
//
//  P15 (o Modo Leilão do TM, PR 6: as notas escondidas no pedido; js/ajustes-partida.js notasOcultasDoPedido, fora do fecho):
//      partida.notasOcultas true → true; false, ausente, 'true' (texto), sem `partida` e nulo → false; o online (o pedido do
//      anfitrião) → true nos dois lados. O tm3d.js do TM (partidaDe) põe partida.notasOcultas SÓ com simOpts.notasOcultas (sem ele,
//      o campo não existe). O campo não chega à simulação: timesDoPedido com e sem ele iguais (JSON) e a partida com o mesmo hash.
//      A tela (prepartida.js dadosDaPartida com notasOcultas): as fichas com nota null e a raridade 'n', o time sem o geral e sem as
//      estrelas; sem ele, as notas de sempre. Na versão sem notasOcultasDoPedido REPROVA.
//
//  P16 (as cores reais das fotos, 30/11: "as cores e rostos tem que ser iguais") o tm3d.js do TM num vm: com as cores da foto
//      (assets/cores-jogadores.json; a pele e o cabelo tirados da foto por tools/rostos-reais/cores_fotos.py) e a edição pro, o
//      look leva a pele (skin + skinFoto) e o cabelo (hairColor + hairFoto) da foto; a altura, o físico e a barba IGUAIS aos de
//      sem as cores (o MESMO número de chamadas ao sorteio); sem as cores, na pública, sem foto ou com a foto importada (data:),
//      o look de antes bit a bit. E o arquivo das cores: ≥ 4000 fotos com a pele, cada cor um '#rrggbb' de pele (L* 15–85, matiz
//      35–75°), ≤ 200 KB. Na versão sem TM.tm3d._aparencia REPROVA.
//
//  P17 (item 108: o nome de camisa) o sobrenome do nome curto com mais de 10 letras não sai mais cortado sem marca
//      ("Evangelista" → "Evangelist"): outra parte do nome completo com até 10 letras, a mais perto do fim, sem inicial nem
//      partícula ("Lucas Evangelista" → "Lucas", "August De Wannemacker" → "August"); sem nenhuma, o sobrenome inteiro
//      ("Richarlison"; cada tela corta pela largura com "…"); com até 10, o de sempre. O nome fora do hash: a partida com os
//      nomes trocados tem o mesmo hash a cada 300 passos. Na versão de antes ("Evangelist", "Richarliso") REPROVA.
//
//  P18 (itens 36 e 37: o mata-mata no mesmo jogo) o pedido com partida.mataMata (ajustes-partida.js mataMataDoPedido: true,
//      {diferenca, prorrogacao, fora?}; também no online — a sala do TM —; null nos Pênaltis, no Livre e com valores inválidos) e o tm3d.js do TM num vm: o
//      partidaDe põe o campo só com o cfg.mataMata do modo e o empate que continua na forma casa − fora = d (sondado de 0×0 a
//      9×9: o jogo único d = 0, a volta d = o agregado, o gol fora da volta como um placar só {d, fora}; dois placares soltos e o
//      "nunca" não vão), o aplicaResultado com a prorrogação e os pênaltis (os minutos 91–120, o 'et' aos 90, o 'half' aos 105,
//      o 'full' aos 120, score90, shootout no formato do TM.engine.shootout) e sem eles o de antes; uma partida de verdade do pedido (os times iguais com e sem o
//      campo; o resultado com penaltis coerente com o mundo) levada pelo aplicaResultado. Na base REPROVA.
//
//  P19 (item 118: o TM lê a dificuldade e a duração que o 3D devolve) o tm3d.js, o ut-modos.js e o ut-temporada.js do TM num vm:
//      o resultado do GOLAÇO (ajustes-partida.js resultadoComAjustes de uma partida de 6 min no Difícil) → o aplicaResultado põe
//      result.dificuldade3d 'dificil' e minutos3d 6 e a última linha "Fim de jogo! (partida jogada em 3D: Difícil, 2 × 6 min)";
//      sem os campos (o result reaproveitado) eles saem e a linha é a de antes; fora da lista (0,4 min, 'extremo', 'LENDA', '6')
//      não entram; o online só com a duração. As recompensas: fatorRecompensa 0,75 / 1 / 1,25 / 1,5 (nulo = 1), o maisFacil, as
//      Batalhas pelo nível delas que o 3D só baixa (batDifUsada; os pontos pelo DIFS do nível usado), o fatorNivel das moedas de
//      Rivais e da Champions e o XP da temporada (310 → 233 no Fácil, 465 no Lenda; o W.O. 30). Sem nenhum passo jogado pela pessoa
//      (a demo pela pessoa no Lenda: o Simular o resto logo no começo) o resultadoComAjustes vai SEM a dificuldade e o TM fica com o
//      nível do modo (a Batalha Lendário paga o Lendário, o Rivais × 1; antes ia 'normal' e a Batalha pagava o Profissional). Na
//      base REPROVA (e o P12, com o golaço da base: o resultado sem passo jogado dizia 'normal').
//
//   node tools/teste-ponte-tm.mjs [--js <pasta>] [--tm <pasta do TM>] [--min 0.5] [--base <pasta js>]   (minutos por tempo: P3 com --min, P4 com
//      2×, P5-A com 4×)
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const MIN = +arg('--min', 0.5);
const imp = f => import(pathToFileURL(path.join(JS, f)).href);

const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; };
function fim() {
  const larg = linhas[0].map((_, c) => Math.max(...linhas.map(l => String(l[c]).length)));
  console.log(linhas.map(l => l.map((x, c) => String(x).padEnd(larg[c])).join(' | ')).join('\n'));
  console.log(falhas ? `\nteste-ponte-tm: REPROVOU (${falhas})` : '\nteste-ponte-tm: PASSOU');
  process.exit(falhas ? 1 : 0);
}

const t0 = Date.now();
const P = await imp('partida.js');
const SIM = await imp('sim.js');
const E = await imp('elenco.js');
const C = await imp('config.js');
let TT, SU;
try { TT = await imp('tm-times.js'); SU = await imp('sumula.js'); } catch (e) {
  reg('módulos da ponte', `faltam: ${e.message.slice(0, 80)}`, 'tm-times.js e sumula.js', false);
  fim();
}

// ------------------------------------------------------------------ pedidos (tools/lib/pedidos-tm.mjs)
const { AZUL, VERDE, ROXO, PED_A, PED_B, PED_C, comFotos, urlFoto, FOTO_DATA, FOTOS_RECUSADAS } = await import(pathToFileURL(path.join(AQUI, 'lib/pedidos-tm.mjs')).href);

// ------------------------------------------------------------------ P1 sem recuo (ANTES de registrar qualquer elenco)
function hashes(opc, n = 1500) {
  const m = P.criarPartida({ semente: 7, minutosPorTempo: 2, ...opc });
  const hs = [];
  for (let i = 0; i < n; i++) { P.passoPartida(m, P.entradaDemoPartida(m)); if (i % 300 === 299) hs.push(SIM.hashMundo(m).toString(16)); }
  return { hs, m };
}
const antes = hashes({});
const comOpcoes = hashes({ humano: 0, trava: null });
{
  const Ttmp = TT.timesDoPedido(PED_A);
  for (const el of Ttmp.elencos) E.registrarElenco(el);
}
const depois = hashes({});
const igual = (a, b) => a.hs.length === b.hs.length && a.hs.every((h, i) => h === b.hs[i]);
reg('P1 partida padrão: mesmo hash com humano 0 / sem trava e depois de registrar os elencos do TM',
  `${antes.hs.length} hashes: ${igual(antes, comOpcoes) ? 'iguais' : 'DIFERENTES'} (opções) · ${igual(antes, depois) ? 'iguais' : 'DIFERENTES'} (registro)`,
  'iguais', igual(antes, comOpcoes) && igual(antes, depois));
reg('P1 padrão: timeHumano 0, sem trava, controlado só do time 0', `timeHumano ${antes.m.timeHumano} · trava ${antes.m.trava ?? 'nenhuma'} · humanos [${antes.m.humanos}]`,
  '0 · nenhuma · [0]', antes.m.timeHumano === 0 && antes.m.trava == null && antes.m.humanos.length === 1 && antes.m.humanos[0] === 0);

// ------------------------------------------------------------------ P2 tm-times
const TA = TT.timesDoPedido(PED_A), TB = TT.timesDoPedido(PED_B), TC = TT.timesDoPedido(PED_C);
{
  const ids0 = TA.elencos[0].jogadores.map(j => j.id), ids1 = TA.elencos[1].jogadores.map(j => j.id);
  const okIds = ids0.join() === Array.from({ length: 18 }, (_, i) => 1001 + i).join() && ids1.join() === Array.from({ length: 18 }, (_, i) => 2001 + i).join();
  const okMapa = ids0.every((id, i) => TA.mapa[id]?.tmId === AZUL.players[i].tmId && TA.mapa[id].lado === 0 && TA.mapa[id].nome === AZUL.players[i].name)
    && ids1.every((id, i) => TA.mapa[id]?.tmId === VERDE.players[i].tmId && TA.mapa[id].lado === 1);
  reg('P2 ids 1001–1018 / 2001–2018 e o mapa id → {tmId, nome, lado}', `${okIds ? 'ids ok' : 'ids errados'} · ${okMapa ? 'mapa ok' : 'mapa errado'}`, 'ok · ok', okIds && okMapa);
  const forms = [TA.times[0].formacao, TA.times[1].formacao, TC.times[0].formacao, TC.times[1].formacao];
  reg('P2 formação do TM → GOLAÇO (4-3-3, 4-2-3-1, 3-4-3, 4-1-2-1-2)', forms.join(', '), '4-3-3, 4-2-3-1, 3-5-2, 4-4-2', forms.join() === '4-3-3,4-2-3-1,3-5-2,4-4-2');
  let okVagas = true, det = '';
  for (const T of [TA, TB, TC]) for (const t of [0, 1]) {
    const v = T.times[t].vagas, ids = Object.values(v);
    const el = T.elencos[t];
    const ficha = id => el.jogadores.find(j => j.id === id);
    if (ids.length !== 11 || new Set(ids).size !== 11 || ids.some(id => !ficha(id))) { okVagas = false; det = `${el.sigla}: vagas ${ids.length}`; }
    if (ficha(v.GOL)?.pos !== 'GOL') { okVagas = false; det = `${el.sigla}: GOL = ${ficha(v.GOL)?.pos}`; }
  }
  reg('P2 11 vagas distintas e o goleiro no GOL (6 times)', det || 'ok', 'ok', okVagas);
  // a vaga da prancheta: o LE (slot x 16) na esquerda; no Verde o ZAGUEIRO posto na lateral direita (slot 84) joga de LD
  const vA = TA.times[0].vagas, vV = TA.times[1].vagas;
  const leA = 1002, zagLd = 2005;
  reg('P2 a vaga da prancheta manda (LE na LE; o zagueiro da lateral direita na LD)', `Azul LE = ${vA.LE === leA ? 'o LE' : vA.LE} · Verde LD = ${vV.LD === zagLd ? 'o ZAG da direita' : vV.LD}`,
    'o LE · o ZAG da direita', vA.LE === leA && vV.LD === zagLd);
  const n90 = TT.nivelDoOverall(90), n60 = TT.nivelDoOverall(60), n74 = TT.nivelDoOverall(74);
  reg('P2 nível comprimido (overall 90, 74, 60)', `${n90}, ${n74}, ${n60}`, '82, 74, 67', n90 === 82 && n74 === 74 && n60 === 67);
  let pior = 0;
  for (const el of [...TA.elencos, ...TC.elencos]) for (const j of el.jogadores) pior = Math.max(pior, Math.abs(E.notaNaPosicao(j.attr, j.pos) - j.nivel));
  reg('P2 nota na posição = nível ± 1 (72 jogadores)', `pior ${pior}`, '≤ 1', pior <= 1);
  const j0 = TA.elencos[0].jogadores[9];
  const c1 = E.atributosDe(j0); c1.velocidade = -1;
  const c2 = E.atributosDe(j0);
  reg('P2 atributosDe da ficha com attr: cópia (mexer nela não muda a ficha)', `${c2.velocidade === j0.attr.velocidade && c2.velocidade !== -1 ? 'cópia' : 'mesma referência'}`, 'cópia', c2.velocidade === j0.attr.velocidade && c2.velocidade !== -1);
  // registrar de novo o mesmo id substitui (as fichas antigas saem)
  E.registrarElenco({ ...TA.elencos[0], jogadores: TA.elencos[0].jogadores.slice(0, 5) });
  const sumiu = E.fichaDe(1010) == null && E.fichaDe(1003) != null && E.ELENCOS.tmcasa.jogadores.length === 5;
  E.registrarElenco(TA.elencos[0]);
  reg('P2 registrar de novo o mesmo elenco substitui', sumiu && E.fichaDe(1010) ? 'substituiu' : 'não substituiu', 'substituiu', sumiu && !!E.fichaDe(1010));
}

// ------------------------------------------------------------------ P3 humano no visitante (B sem a trava)
function registrar(T) { for (const el of T.elencos) E.registrarElenco(el); }
function partidaDo(T, opc = {}) {
  registrar(T);
  return P.criarPartida({ semente: opc.semente ?? 3, minutosPorTempo: opc.min ?? MIN, elencos: TT.ELENCOS_TM, times: T.times, humano: T.humano, trava: opc.semTrava ? null : T.trava });
}
{
  const m = partidaDo(TB, { semTrava: true });
  const c1 = m.controlado[1], c0 = m.controlado[0];
  const jc = SIM.jogadorPorId(m, c1);
  // a entrada da pessoa vai para o controlado do time 1: depois da saída, o analógico para +z move ele para +z
  let i = 0;
  while (m.partida.estado !== 'jogo' && i++ < 600) P.passoPartida(m, { x: 0, z: 0, botoes: 0 });
  const id1 = m.controlado[1], j1 = SIM.jogadorPorId(m, id1), z0 = j1.z;
  for (let k = 0; k < 60; k++) P.passoPartida(m, { x: 0, z: 1, botoes: 0 });
  const andou = SIM.jogadorPorId(m, id1).z - z0;
  const demo = P.entradaDemoPartida(m);
  reg('P3 humano no visitante: timeHumano 1, humanos [1], controlado do time 1', `timeHumano ${m.timeHumano} · humanos [${m.humanos}] · controlado[1] ${c1} (time ${jc?.time}) · controlado[0] ${c0 ?? 'nenhum'}`,
    '1 · [1] · do time 1 · nenhum', m.timeHumano === 1 && m.humanos.join() === '1' && jc?.time === 1 && c0 == null);
  reg('P3 a entrada da pessoa move o controlado do time 1; a demo joga por ele', `${andou.toFixed(1).replace('.', ',')} m para +z em 1 s · demo ${demo.ia ? 'ia' : demo.iaCobra ? 'cobra' : 'neutra'}`,
    '> 2 m · ia', andou > 2 && !!(demo.ia || demo.iaCobra));
}

// ------------------------------------------------------------------ P4 trava (B: humano 1, travado do banco; C: humano 0)
const res = [];
function partidaInteira(T, opc) {
  const m = partidaDo(T, opc);
  const s = SU.criarSumula();
  let soltou = 0, passos = 0, sem = 99;
  const r = () => { sem ^= sem << 13; sem >>>= 0; sem ^= sem >>> 17; sem ^= sem << 5; sem >>>= 0; return sem / 4294967296; };
  const B = C.BOTAO;
  while (m.partida.estado !== 'fim' && passos < 200000) {
    let e = P.entradaDemoPartida(m);
    // "humano" apertando TROCAR/GOLEIRO o tempo todo (sem a marca `ia`: são os botões da pessoa)
    if (opc.apertos) e = { x: e.x, z: e.z, botoes: (e.botoes | (r() < 0.3 ? B.TROCAR : 0) | (r() < 0.1 ? B.GOLEIRO : 0)) };
    const ev = P.passoPartida(m, e);
    SU.sumulaPasso(s, m, ev);
    passos++;
    if (m.trava) {
      const h = m.timeHumano, tv = m.trava[h];
      if (m.controlado[h] !== tv && !m.partida.expulsos.includes(tv)) soltou++;
    }
  }
  return { m, s, soltou, passos, r: SU.resultadoTM(s, m, T.mapa), T };
}
{
  const tvB = TB.trava, fB = TB.elencos[1].jogadores.find(j => j.id === tvB);
  reg('P4 B: o travado do banco vira titular (no lugar do CA) e o humano é o visitante',
    `trava ${tvB} (${fB?.tmId}, ${fB?.pos}) em campo: ${Object.values(TB.times[1].vagas).includes(tvB)} · humano ${TB.humano}`,
    `${VERDE.players[17].tmId}, em campo, 1`, fB?.tmId === VERDE.players[17].tmId && Object.values(TB.times[1].vagas).includes(tvB) && TB.humano === 1);
  for (const [nome, T, sem] of [['B', TB, 5], ['C', TC, 9]]) {
    const x = partidaInteira(T, { semente: sem, apertos: true, min: 2 * MIN });
    res.push([nome, x]);
    const ini = x.m.trava?.[x.m.timeHumano];
    reg(`P4 ${nome}: a trava nunca solta (partida inteira com TROCAR/GOLEIRO apertados)`, `${x.passos} passos · trocas ${x.soltou} · travado ${ini === T.trava ? 'o do pedido' : ini}`,
      '0 trocas · o do pedido', x.soltou === 0 && ini === T.trava && x.m.partida.estado === 'fim');
  }
  // a substituição do travado é recusada
  const m = partidaDo(TC, { semente: 2 });
  const t = m.timesHumano ?? m.timeHumano, s = m.times[t], tv = m.trava[t];
  const res0 = s.saiu.length;
  const entra = TC.elencos[t].jogadores[16].id;
  const vagas = { ...s.vagas };
  for (const k in vagas) if (vagas[k] === tv) vagas[k] = entra;
  const ev = P.passoPartida(m, { x: 0, z: 0, botoes: 0 }, [{ tipo: 'editarTime', time: t, base: s.versao, formacao: s.formacao, vagas, substituicoes: [{ sai: tv, entra }], tatica: { ...s.tatica } }]);
  const rec = ev.find(e => e.tipo === 'edicaoRecusada');
  reg('P4 a substituição do travado é recusada', rec ? `recusada (código ${rec.codigo}: ${rec.motivo})` : 'aceita', 'recusada (código 4)', !!rec && rec.codigo === 4 && m.times[t].saiu.length === res0);
}

// ------------------------------------------------------------------ P4b travado expulso (a falta montada como a do
// __golaco.faltaDeTeste: o travado faz a falta, vermelho direto)
{
  const F = await imp('faltas.js');
  const m = partidaDo(TC, { semente: 6 });
  const h = m.timeHumano, tv = m.trava[h];
  for (let i = 0; i < 400; i++) P.passoPartida(m, P.entradaDemoPartida(m));
  const c = SIM.jogadorPorId(m, tv);
  let d = null, dm = Infinity;
  for (const o of m.jogadores) { if (o.time === h || o.posicao === 'GOL') continue; const q = Math.hypot(o.x - c.x, o.z - c.z); if (q < dm) { dm = q; d = o; } }
  const lado = m.ataca[d.time];
  P.teleportar(c, d.x - lado * 1.1, d.z + 0.3, lado > 0 ? 0 : Math.PI);
  m.bola.p.x = d.x + lado * 0.4; m.bola.p.z = d.z; m.bola.p.y = C.BOLA.raio;
  m.posse = d.id; m.naMao = null; m.voo = null; m.parada = null; m.partida.estado = 'jogo'; m.golTick = null; m.foraDesde = null;
  const f = F.montarFalta(m, c, d, 'bote', true);
  f.cartao = 'vermelho'; f.motivo = 'forcaExcessiva';
  const s = SU.criarSumula();
  m.eventos = []; m.faltaPendente = f;
  P.regrasPartida(m);
  SU.sumulaPasso(s, m, m.eventos);
  const expulso = m.partida.expulsos.includes(tv) && !m.jogadores.some(j => j.id === tv);
  let erro = null, controlados = 0;
  try {
    for (let i = 0; i < 1200 && m.partida.estado !== 'fim'; i++) {
      const ev = P.passoPartida(m, P.entradaDemoPartida(m));
      SU.sumulaPasso(s, m, ev);
      controlados += m.jogadores.filter(j => SIM.ehControlado(m, j)).length;
    }
  } catch (e) { erro = e.message; }
  const r = SU.resultadoTM(s, m, TC.mapa);
  const verm = r.cartoes.filter(q => q.tmId === TC.mapa[tv].tmId && q.cor === 'red').length;
  reg('P4b travado expulso: sai do campo, ninguém mais é controlado (o time joga com a IA), a partida segue, súmula com o vermelho e a nota',
    `${expulso ? 'expulso' : 'NÃO expulso'} · controlado[${h}] ${m.controlado[h] === tv ? 'ainda o travado (fora do campo)' : m.controlado[h]} · ${controlados} passos com alguém controlado · ${erro ? 'ERRO ' + erro : '1200 passos sem erro'} · vermelhos dele ${verm} · nota ${r.jogador?.nota}`,
    'expulso · 0 · sem erro · 1 · nota', expulso && m.controlado[h] === tv && controlados === 0 && !erro && verm === 1 && r.jogador && r.jogador.nota >= 4.5 && r.jogador.nota <= 10);
}

// ------------------------------------------------------------------ P5 resultado de partidas inteiras
{
  const x = partidaInteira(TA, { semente: +arg('--sem-a', 2), min: 4 * MIN });
  res.unshift(['A', x]);
  for (const [nome, { m, r, T }] of res) {
    const erros = [];
    const chaves = ['homeGoals', 'awayGoals', 'gols', 'cartoes', 'stats'];
    for (const k of chaves) if (!(k in r)) erros.push(`sem ${k}`);
    const pl = [m.placar[0], m.placar[1]];
    if (r.homeGoals !== pl[0] || r.awayGoals !== pl[1]) erros.push('placar ≠ mundo');
    for (const l of [0, 1]) if (r.gols.filter(g => g.lado === l).length !== pl[l]) erros.push(`gols do lado ${l} ≠ placar`);
    const st = r.stats;
    if (st.possession[0] + st.possession[1] !== 100) erros.push('posse ≠ 100');
    for (const l of [0, 1]) {
      const g = r.gols.filter(q => q.lado === l && !q.contra).length;
      if (!(st.shots[l] >= st.onTarget[l] && st.onTarget[l] >= g)) erros.push(`chutes/no alvo/gols do lado ${l}`);
    }
    const ladoDo = tmId => { for (const id in T.mapa) if (T.mapa[id].tmId === tmId) return T.mapa[id].lado; return null; };
    for (const g of r.gols) {
      if (!Number.isInteger(g.minuto) || g.minuto < 1 || g.minuto > 90) erros.push(`minuto ${g.minuto}`);
      const la = ladoDo(g.tmId);
      if (g.contra ? la !== 1 - g.lado : la !== g.lado) erros.push(`autor do lado errado (${g.tmId})`);
      if (g.assist && ladoDo(g.assist.tmId) !== g.lado) erros.push('assistência de outro time');
      if (typeof g.penalti !== 'boolean' || typeof g.contra !== 'boolean') erros.push('penalti/contra');
    }
    for (const c of r.cartoes) {
      if (c.cor !== 'yellow' && c.cor !== 'red') erros.push(`cor ${c.cor}`);
      if (ladoDo(c.tmId) !== c.lado) erros.push('cartão do lado errado');
      if (!Number.isInteger(c.minuto) || c.minuto < 1 || c.minuto > 90) erros.push(`minuto do cartão ${c.minuto}`);
    }
    const temTrava = T.trava != null;
    if (temTrava !== !!r.jogador) erros.push(temTrava ? 'sem jogador' : 'jogador sem trava');
    if (r.jogador) {
      const pj = temTrava ? T.mapa[T.trava].tmId : null;
      if (r.jogador.tmId !== pj) erros.push('jogador.tmId');
      if (!(r.jogador.nota >= 4.5 && r.jogador.nota <= 10)) erros.push(`nota ${r.jogador.nota}`);
      for (const k of ['gols', 'assist', 'toques', 'passes']) if (!Number.isInteger(r.jogador[k])) erros.push(`jogador.${k}`);
    }
    reg(`P5 ${nome}: resultado no formato do contrato`,
      `${pl[0]} × ${pl[1]} · ${r.gols.length} gols (${r.gols.filter(g => g.assist).length} assist.) · ${r.cartoes.length} cartões · posse ${st.possession.join('/')} · chutes ${st.shots.join('/')} · no alvo ${st.onTarget.join('/')}${r.jogador ? ` · nota ${String(r.jogador.nota).replace('.', ',')}` : ''}${erros.length ? ' · ' + [...new Set(erros)].join('; ') : ''}`,
      'coerente', erros.length === 0);
  }
}

// ------------------------------------------------------------------ P6 súmula com eventos montados
{
  const T = TA;
  registrar(T);
  const js = [];
  for (const t of [0, 1]) for (const id of Object.values(T.times[t].vagas)) js.push({ id, time: t, posicao: id === T.times[t].vagas.GOL ? 'GOL' : 'MEI' });
  const m = {
    tick: 0, jogadores: js, expulsos: [], voo: null, posse: null, naMao: null, parada: null, foraDesde: null, golTick: null,
    placar: { 0: 0, 1: 0 }, timeHumano: 0, partida: { estado: 'parada', tempo: 1, tick0Tempo: 0, ticksPorTempo: 14400 },
  };
  const s = SU.criarSumula();
  const passo = (tick, evs) => { m.tick = tick; for (const e of evs) if (e.tipo === 'gol') m.placar[e.time]++; SU.sumulaPasso(s, m, evs); };
  const v0 = T.times[0].vagas, v1 = T.times[1].vagas;
  const A1 = v0.MCE, A2 = v0.ATA, A3 = v0.MCD, A4 = v0.PE, B1 = v1.ZE, B2 = v1.ATA, B3 = v1.VOLE;
  const posse0 = SU.posseEmPct(s).join('/');
  // 1) assistência: A1 passa, A2 domina e chuta, gol
  passo(100, [{ tipo: 'passe', id: A1, modo: 'rasteiro' }]);
  passo(130, [{ tipo: 'toque', id: A2, modo: 'dominio' }]);
  passo(150, [{ tipo: 'chute', id: A2 }]);
  passo(170, [{ tipo: 'gol', time: 0, autor: A2 }]);
  // 2) gol contra: o zagueiro do time 1 toca por último, gol para o time 0
  passo(400, [{ tipo: 'toque', id: B1 }]);
  passo(410, [{ tipo: 'gol', time: 0, autor: B1 }]);
  // 3) pênalti do time 1 (o 'penalti' no mesmo passo do gol)
  passo(700, [{ tipo: 'cobranca', parada: 'penalti', id: B2 }, { tipo: 'chute', id: B2 }]);
  passo(720, [{ tipo: 'penalti', time: 1, id: B2, resultado: 'gol' }, { tipo: 'gol', time: 1, autor: B2 }]);
  // 4) chute desviado: A3 passa, A4 chuta, bate no corpo de B3, gol de A4 com a assistência de A3
  passo(900, [{ tipo: 'passe', id: A3, modo: 'rasteiro' }]);
  passo(920, [{ tipo: 'toque', id: A4 }]);
  passo(930, [{ tipo: 'chute', id: A4 }]);
  passo(935, [{ tipo: 'bateuCorpo', id: B3 }]);
  passo(940, [{ tipo: 'gol', time: 0, autor: B3 }]);
  // 5) 2º amarelo no começo do 2º tempo
  passo(1000, [{ tipo: 'cartao', id: B3, time: 1, cor: 'amarelo', motivo: 'imprudente', segundo: false }]);
  m.partida.tempo = 2; m.partida.tick0Tempo = 1100;
  passo(1110, [{ tipo: 'cartao', id: B3, time: 1, cor: 'amarelo', motivo: 'imprudente', segundo: true }, { tipo: 'cartao', id: B3, time: 1, cor: 'vermelho', motivo: 'segundoAmarelo', segundo: true }]);
  const r = SU.resultadoTM(s, m, T.mapa);
  const tm = id => T.mapa[id].tmId;
  const [g1, g2, g3, g4] = r.gols;
  const ok1 = g1 && g1.lado === 0 && g1.tmId === tm(A2) && g1.assist?.tmId === tm(A1) && !g1.contra && !g1.penalti;
  const ok2 = g2 && g2.lado === 0 && g2.tmId === tm(B1) && g2.contra && g2.assist === null;
  const ok3 = g3 && g3.lado === 1 && g3.tmId === tm(B2) && g3.penalti && !g3.contra;
  const ok4 = g4 && g4.lado === 0 && g4.tmId === tm(A4) && !g4.contra && g4.assist?.tmId === tm(A3);
  const cs = r.cartoes.map(c => `${c.cor}@${c.minuto}`).join(' ');
  const ok5 = cs === 'yellow@3 yellow@46 red@46' && r.cartoes.every(c => c.tmId === tm(B3) && c.lado === 1);
  reg('P6 assistência (passe que chegou → gol)', ok1 ? 'ok' : JSON.stringify(g1), 'autor A2, assist A1', !!ok1);
  reg('P6 gol contra: lado = beneficiado, autor do outro time, sem assistência', ok2 ? 'ok' : JSON.stringify(g2), 'lado 0, autor B1, contra', !!ok2);
  reg('P6 pênalti pelo evento do mesmo passo', ok3 ? 'ok' : JSON.stringify(g3), 'lado 1, pênalti', !!ok3);
  reg('P6 chute desviado: o gol é de quem chutou, com a assistência', ok4 ? 'ok' : JSON.stringify(g4), 'autor A4, assist A3', !!ok4);
  reg('P6 2º amarelo = amarelo + vermelho; minuto 46 no começo do 2º tempo', cs, 'yellow@3 yellow@46 red@46', ok5);
  const st = r.stats;
  reg('P6 placar, chutes e no alvo coerentes; posse 50/50 sem bola rolando', `${r.homeGoals} × ${r.awayGoals} · chutes ${st.shots.join('/')} · no alvo ${st.onTarget.join('/')} · posse ${posse0}`,
    '3 × 1 · 2/1 · 2/1 · 50/50', r.homeGoals === 3 && r.awayGoals === 1 && st.shots.join() === '2,1' && st.onTarget.join() === '2,1' && posse0 === '50/50');
}

linhas.push(['tempo', `${((Date.now() - t0) / 1000).toFixed(1).replace('.', ',')} s`, '< 60 s', '']);
// ------------------------------------------------------------------ P7 as estatísticas das cenas (escanteios, faltas, porTempo)
// (PLANO-CENAS.md §4.2, R17) contadores INDEPENDENTES contra a súmula numa partida inteira IA × IA: o escanteio pela troca do
// OBJETO m.parada (nova, de tipo 'escanteio', para o time de quem cobra) e as faltas cometidas pelo lado do `def` no mapa do
// TM; o porTempo aparece no apito do 1º tempo com os números até ali; o resultadoTM continua só com as chaves de antes.
if (typeof SU.estatisticas === 'function') {
  // (a premissa "a partida tem escanteio ou falta" é condição do próprio teste — 10/12, #675: com o carrinho da IA e as faltas novas
  // a partida da semente 5 com os times do TM acabou 2 gols, 0 escanteio e 0 falta, ~0,5% das partidas —: a próxima semente até
  // ter algum, no máximo 6)
  let m, s, esc, fal, prAnt, escNoApito, passos, semP7 = +arg('--sem-p7', 5);
  for (let tent = 0; tent < 6; tent++, semP7++) {
    m = partidaDo(TA, { semente: semP7, min: Math.max(4, 4 * MIN) });
    s = SU.criarSumula();
    esc = [0, 0]; fal = [0, 0]; prAnt = null; escNoApito = null; passos = 0;
    while (m.partida.estado !== 'fim' && passos < 200000) {
      const ev = P.passoPartida(m, P.entradaDemoPartida(m));
      SU.sumulaPasso(s, m, ev);
      passos++;
      const pr = m.parada;
      if (pr && pr !== prAnt && pr.tipo === 'escanteio' && (pr.time === 0 || pr.time === 1)) esc[pr.time]++;
      prAnt = pr;
      for (const e of ev) if (e.tipo === 'falta' && e.def != null && TA.mapa[e.def]) fal[TA.mapa[e.def].lado]++;
      if (ev.some(e => e.tipo === 'intervalo')) escNoApito = [...esc];
    }
    if (esc[0] + esc[1] + fal[0] + fal[1] > 0) break;
  }
  const pt = s.porTempo?.[1];
  const r = SU.resultadoTM(s, m, TA.mapa);
  // (o pós-jogo, PR 4: o campo OPCIONAL `melhor` — conferido no P8; o resto com as chaves de antes)
  const chaves = Object.keys(r).filter(k => k !== 'jogador' && k !== 'melhor').sort().join(',');
  const chavesSt = Object.keys(r.stats).sort().join(',');
  reg('P7 escanteios e faltas por time = contadores independentes (partida inteira)',
    `escanteios ${s.escanteios.join('/')} × ${esc.join('/')} · faltas ${s.faltas.join('/')} × ${fal.join('/')} (semente ${semP7})`, 'iguais',
    s.escanteios[0] === esc[0] && s.escanteios[1] === esc[1] && s.faltas[0] === fal[0] && s.faltas[1] === fal[1] && esc[0] + esc[1] + fal[0] + fal[1] > 0);
  reg('P7 porTempo no apito do 1º tempo (os escanteios até ali)', pt ? `escanteios ${pt.escanteios?.join('/')} × ${escNoApito?.join('/')}` : 'sem porTempo',
    'iguais', !!pt && !!escNoApito && pt.escanteios?.[0] === escNoApito[0] && pt.escanteios?.[1] === escNoApito[1]);
  reg('P7 o resultadoTM com as chaves de antes (além do `melhor` opcional do P8)', `${chaves} · stats ${chavesSt}`, 'awayGoals,cartoes,gols,homeGoals,stats · stats onTarget,possession,shots',
    chaves === 'awayGoals,cartoes,gols,homeGoals,stats' && chavesSt === 'onTarget,possession,shots');
} else reg('P7 as estatísticas das cenas na súmula', 'sumula.js sem estatisticas (versão de antes)', 'existe', false);
// P7b o chute ainda aberto no apito do 1º tempo fica no 1º tempo: o apito o fecha (no alvo se o goleiro já tocou) ANTES da
// cópia do porTempo — antes ele fechava no 2º tempo pela JANELA_CHUTE e o "No alvo" dele saía do painel do intervalo e
// contava no 2º tempo. Procura a 1ª semente (a partir de --sem-p7b, 123) com um chute aberto no passo do apito.
if (typeof SU.estatisticas === 'function') {
  let achou = null;
  // (até 120 sementes, D5: o chute no ar no passo do apito é raro — na partida do D5 nenhuma das 24 primeiras tinha; a busca
  // para na 1ª que tiver)
  for (let k = 0; k < 120 && !achou; k++) {
    const sem = +arg('--sem-p7b', 123) + k;
    const m = P.criarPartida({ semente: sem, minutosPorTempo: 4 });
    const s = SU.criarSumula();
    let passos = 0;
    while (m.partida.tempo === 1 && m.partida.estado !== 'fim' && passos < 60000) {
      const ev = P.passoPartida(m, P.entradaDemoPartida(m));
      passos++;
      const apito = ev.some(e => e.tipo === 'intervalo');
      const aberto = apito && s.aberto ? { ...s.aberto } : null, alvoAntes = [...s.noAlvo];
      SU.sumulaPasso(s, m, ev);
      if (!apito) continue;
      if (aberto) achou = { sem, aberto, alvoAntes, depois: s.aberto, t1: SU.estatisticas(s, 1).noAlvo };
      break;
    }
  }
  const a = achou;
  const esperado = a ? a.alvoAntes.map((v, t) => v + (t === a.aberto.time && a.aberto.defendido != null ? 1 : 0)) : null;
  reg('P7b o chute aberto no apito do 1º tempo fecha no apito (o "No alvo" dele no painel do intervalo)',
    a ? `semente ${a.sem}: chute do time ${a.aberto.time} (tick ${a.aberto.tick}, goleiro ${a.aberto.defendido ?? '-'}); depois do apito ${a.depois ? 'AINDA ABERTO' : 'fechado'}; no alvo 1º T ${a.t1.join('/')} × ${esperado.join('/')}` : 'nenhuma semente com chute aberto no apito',
    'fechado; iguais', !!a && !a.depois && a.t1[0] === esperado[0] && a.t1[1] === esperado[1]);
}

// ------------------------------------------------------------------ P8 o melhor em campo no resultado (o pós-jogo, PR 4)
// (PLANO-CENAS.md §5.2, R18) o resultadoTM ganha SÓ o campo opcional `melhor: {lado, tmId, nome, nota}`: o de maior nota entre
// quem jogou (os de agora e os substituídos, sem os expulsos) — conferido contra um argmax INDEPENDENTE (a nota de cada um
// pela fórmula do notaDoJogador, escrita de novo aqui) —, o tmId e o nome do mapa do TM, e a nota pela MESMA conta do
// `jogador` (com o travado melhor em campo, as duas notas iguais). O resto do resultado igual campo a campo ao de antes (o
// resultado sem o `melhor` = o de uma súmula idêntica sem a função nova).
if (typeof SU.melhorEmCampo === 'function') {
  const zero = { toques: 0, passes: 0, passesCertos: 0, chutes: 0, noAlvo: 0, gols: 0, assist: 0, roubadas: 0, desarmes: 0, perdas: 0, defesas: 0, faltas: 0, amarelos: 0, vermelhos: 0, contra: 0 };
  const nota = (n, pos, sof, sal) => {
    const e = Math.max(0, n.passes - n.passesCertos);
    let v = 6 + n.gols + 0.6 * n.assist + 0.15 * Math.max(0, n.noAlvo - n.gols) - 0.05 * Math.max(0, n.chutes - n.noAlvo)
      + Math.min(0.6, 0.025 * n.passesCertos) - 0.08 * e + Math.min(0.6, 0.12 * (n.roubadas + n.desarmes)) - 0.12 * n.perdas
      + 0.3 * n.defesas - 0.3 * n.amarelos - 1.5 * n.vermelhos - 0.1 * n.faltas - 0.8 * n.contra;
    if (pos === 'GOL') v -= 0.3 * sof; else if (pos === 'ZAG' || pos === 'LAT') v -= 0.15 * sof;
    if (sal > 0) v += 0.3; else if (sal < 0) v -= 0.3;
    return Math.round(Math.min(10, Math.max(4.5, v)) * 10) / 10;
  };
  const indep = (s, m) => {
    const exp = new Set((m.expulsos ?? []).map(j => j.id)), lista = [];
    for (const j of m.jogadores) if (!exp.has(j.id)) lista.push({ id: j.id, time: j.time, pos: j.posicao });
    for (const t of [0, 1]) for (const id of m.times[t].saiu) if (!exp.has(id) && !lista.some(q => q.id === id)) lista.push({ id, time: t, pos: null });
    let b = null;
    for (const q of lista) {
      const n = s.jog[q.id] ?? zero, x = { id: q.id, time: q.time, nota: nota(n, q.pos, m.placar[1 - q.time], m.placar[q.time] - m.placar[1 - q.time]), gols: n.gols, assist: n.assist };
      if (!b || x.nota > b.nota || (x.nota === b.nota && (x.gols > b.gols || (x.gols === b.gols && (x.assist > b.assist || (x.assist === b.assist && x.id < b.id)))))) b = x;
    }
    return b;
  };
  const casos = [];
  // (--base: a súmula da versão de antes lida nos MESMOS passos — o resto do resultado comparado campo a campo com ela)
  const BASE = arg('--base', null);
  const SB = BASE ? await import(pathToFileURL(path.join(path.resolve(BASE), 'sumula.js')).href) : null;
  // 3 partidas IA × IA do pedido A (o mapa do TM)
  for (const [ped, sem] of [[TA, 21], [TA, 22], [TA, 23]]) {
    const m = partidaDo(ped, { semente: sem, min: Math.max(1, MIN) });
    const s = SU.criarSumula(), sb = SB ? SB.criarSumula() : null;
    let n = 0;
    while (m.partida.estado !== 'fim' && n < 200000) { const ev = P.passoPartida(m, P.entradaDemoPartida(m)); SU.sumulaPasso(s, m, ev); if (sb) SB.sumulaPasso(sb, m, ev); n++; }
    casos.push({ m, s, sb, mapa: ped.mapa });
  }
  let ok = 0, okNota = 0, okMapa = 0, okResto = 0;
  const ex = [];
  for (const { m, s, sb, mapa } of casos) {
    const r = SU.resultadoTM(s, m, mapa), b = indep(s, m), mc = SU.melhorEmCampo(s, m);
    const certo = r.melhor && b && r.melhor.lado === b.time && r.melhor.nota === b.nota && mc.id === b.id;
    if (certo) ok++; else ex.push(`${JSON.stringify(r.melhor)} × ${JSON.stringify(b)}`);
    if (r.melhor && r.melhor.nota === SU.notaDe(s, m, mc.id, mc.time)) okNota++;
    if (r.melhor && mapa[mc.id] && r.melhor.tmId === mapa[mc.id].tmId && r.melhor.nome === mapa[mc.id].nome) okMapa++;
    // o resto: o resultado sem o `melhor` = o mesmo objeto montado de novo campo a campo (nenhum campo de antes mudou)
    const { melhor, ...resto } = r;
    const r2 = sb ? SB.resultadoTM(sb, m, mapa) : SU.resultadoTM(structuredClone(s), m, mapa);
    delete r2.melhor;
    if (JSON.stringify(resto) === JSON.stringify(r2) && Object.keys(resto).filter(k => k !== 'jogador').sort().join(',') === 'awayGoals,cartoes,gols,homeGoals,stats') okResto++;
    void melhor;
  }
  reg('P8 resultadoTM.melhor = o argmax independente (quem jogou, sem expulsos; desempate gols → assistências → menor id)', `${ok}/${casos.length}${ex.length ? ` (ex.: ${ex[0]})` : ''}`, `todos (${casos.length})`, ok === casos.length);
  reg('P8 a nota do melhor = notaDe (a conta do `jogador`); tmId e nome do mapa do TM', `nota ${okNota}/${casos.length} · mapa ${okMapa}/${casos.length}`, 'todos · todos', okNota === casos.length && okMapa === casos.length);
  reg(`P8 o resto do resultado igual (as chaves de antes, campo a campo${SB ? ' com a versão de antes: --base' : ''})`, `${okResto}/${casos.length}`, 'todos', okResto === casos.length);
  // o travado melhor em campo: as duas notas iguais (a da tarja = a do TM)
  {
    const m = partidaDo(TB, { semente: 31, min: Math.max(1, MIN) });
    const s = SU.criarSumula();
    let n = 0;
    while (m.partida.estado !== 'fim' && n < 200000) { const ev = P.passoPartida(m, P.entradaDemoPartida(m)); SU.sumulaPasso(s, m, ev); n++; }
    const h = m.timeHumano ?? 0, tv = m.trava?.[h];
    // (força o travado a ser o melhor: muitos gols na súmula dele — só a súmula do teste)
    const nt = s.jog[tv] ?? (s.jog[tv] = { ...zero });
    nt.gols += 5;
    const r = SU.resultadoTM(s, m, TB.mapa);
    reg('P8 o travado melhor em campo: melhor.nota = jogador.nota (a tarja = o TM)', `travado ${tv} · melhor ${JSON.stringify(r.melhor)} · jogador.nota ${r.jogador?.nota}`, 'o travado; notas iguais',
      !!r.melhor && !!r.jogador && r.melhor.tmId === r.jogador.tmId && r.melhor.nota === r.jogador.nota);
  }
} else reg('P8 o melhor em campo no resultado (o pós-jogo)', 'sumula.js sem melhorEmCampo (versão de antes)', 'existe', false);

// ------------------------------------------------------------------ P9 a escalação mudada antes do jogo (item 64)
{
  const PP = await imp('prepartida.js').catch(() => null);
  const ESC = await imp('escalacao.js');
  if (!PP) reg('P9 a escalação da tela antes do jogo no resultado do TM', 'js/prepartida.js não existe (versão de antes)', 'existe', false);
  else {
    registrar(TA);
    const m0 = partidaDo(TA, { semente: 41 });
    const h = m0.timeHumano ?? 0, t0 = m0.times[h];
    // o titular tirado: o centroavante (ou o último de linha); o reserva: o 1º do banco que não é goleiro
    const vagaTit = Object.keys(t0.vagas).find(v => v === 'ATA' || v === 'ATE') ?? Object.keys(t0.vagas).at(-1);
    const tit = t0.vagas[vagaTit];
    const banco = E.ELENCOS[t0.elenco].jogadores.map(j => j.id).filter(id => !Object.values(t0.vagas).includes(id) && E.fichaDe(id)?.pos !== 'GOL');
    const res0 = banco[0];
    let r = ESC.rascunhoDe(structuredClone(t0), null, h);
    r = ESC.tocar(r, tit).rasc; r = ESC.tocar(r, res0).rasc;
    const ed = ESC.edicaoDe(r);
    const times = { ...TA.times, [h]: PP.edicaoParaTimes(ed) };
    const m = P.criarPartida({ semente: 41, minutosPorTempo: Math.max(1, MIN), elencos: TT.ELENCOS_TM, times, humano: TA.humano, trava: TA.trava });
    const s = SU.criarSumula();
    let n = 0;
    while (m.partida.estado !== 'fim' && n < 200000) { const ev = P.passoPartida(m, P.entradaDemoPartida(m)); SU.sumulaPasso(s, m, ev); n++; }
    const rr = SU.resultadoTM(s, m, TA.mapa);
    const tmTit = TA.mapa[tit]?.tmId, tmRes = TA.mapa[res0]?.tmId;
    const citaTit = [...rr.gols.flatMap(g => [g.tmId, g.assist?.tmId]), ...rr.cartoes.map(c => c.tmId), rr.melhor?.tmId].includes(tmTit);
    const toquesRes = s.jog[res0]?.toques ?? 0, toquesTit = s.jog[tit]?.toques ?? 0;
    const naoSub = m.times[h].subs.feitas === 0 || !m.times[h].saiu.includes(tit);
    reg('P9 a escalação mudada antes do jogo: o reserva que começou jogou e o titular tirado não (sem substituição)',
      `${E.fichaDe(res0)?.camisa ?? res0} no lugar de ${E.fichaDe(tit)?.camisa ?? tit} (${vagaTit}): toques ${toquesRes} × ${toquesTit}; o titular no resultado ${citaTit}; saiu [${m.times[h].saiu}]; ${tmRes ? 'no mapa' : 'fora do mapa'}`,
      'toques > 0 × 0; false; o titular nunca saiu', toquesRes > 0 && toquesTit === 0 && !citaTit && naoSub && !!tmRes);
  }
}

// ------------------------------------------------------------------ P10 as fotos do pedido do TM (item 31)
{
  const TF = await imp('tm-fotos.js').catch(() => null);
  if (!TF) reg('P10 as fotos do pedido do TM (js/tm-fotos.js)', 'js/tm-fotos.js não existe (versão de antes)', 'existe', false);
  else {
    const ORIGEM = 'https://golaco.exemplo';
    // a régua independente do teste: o que o TM manda e a página pode mostrar
    const aceitavel = u => typeof u === 'string' && ((/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(u) && u.length <= 48000) || u.startsWith(ORIGEM + '/'));
    const esperado = (ped, T) => {
      const out = new Map();
      for (const [id, e] of Object.entries(T.mapa)) {
        const t = e.lado === 1 ? ped.away : ped.home;
        const p = t.players.find(q => q.tmId === e.tmId);
        if (aceitavel(p?.foto)) out.set(+id, p.foto);
      }
      return out;
    };
    const igualMapa = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
    // P10a
    const pa = comFotos(PED_A, ORIGEM, { recusadas: true });
    const Ta = TT.timesDoPedido(pa);
    const fa = TF.fotosDoPedido(pa, Ta.mapa, ORIGEM), ea = esperado(pa, Ta);
    const recusou = FOTOS_RECUSADAS.every(u => ![...fa.values()].includes(u));
    const datas = [...fa.values()].filter(u => u === FOTO_DATA).length;
    reg('P10a pro: as fotos aceitas, cada uma no id certo; as recusadas de fora', `${fa.size} fotos (esperadas ${ea.size}; ${datas} data:); recusadas fora: ${recusou}; ${igualMapa(fa, ea) ? 'ids certos' : 'DIFERENTE'}`,
      '28 (2 data:); true; ids certos', igualMapa(fa, ea) && fa.size === 36 - FOTOS_RECUSADAS.length && datas === 2 && recusou);
    const ac = [['mesma origem', `${ORIGEM}/a.jpg`, true], ['outra porta', 'https://golaco.exemplo:8443/a.jpg', false], ['http × https', 'http://golaco.exemplo/a.jpg', false],
      ['blob:', `blob:${ORIGEM}/x`, false], ['data:image/png', 'data:image/png;base64,iVBORw0KGgo=', true], ['data:image/webp', 'data:image/webp;base64,UklGRg==', true],
      ['data: com espaço', 'data:image/jpeg;base64,AAA AAA', false], ['vazio', '', false], ['nulo', null, false]];
    const erradas = ac.filter(([, u, sim]) => !!TF.fotoAceita(u, ORIGEM) !== sim).map(([n]) => n);
    reg('P10a fotoAceita: 9 casos de borda (porta, esquema, blob:, PNG/WebP, base64 com espaço, vazio, nulo)', erradas.join(', ') || 'todos certos', 'todos certos', erradas.length === 0);
    // P10b
    const pub = comFotos(PED_A, ORIGEM, { edicao: 'public' }), sem = comFotos(PED_A, ORIGEM, { edicao: null });
    const nPub = TF.fotosDoPedido(pub, TT.timesDoPedido(pub).mapa, ORIGEM).size, nSem = TF.fotosDoPedido(sem, TT.timesDoPedido(sem).mapa, ORIGEM).size;
    reg('P10b o pedido público (e sem `edicao`): nenhuma foto', `pública ${nPub} · sem edição ${nSem}`, '0 · 0', nPub === 0 && nSem === 0);
    // P10c o travado vindo do banco (PED_B: o centroavante reserva do visitante)
    const pb = comFotos(PED_B, ORIGEM);
    const Tb = TT.timesDoPedido(pb);
    const fb = TF.fotosDoPedido(pb, Tb.mapa, ORIGEM);
    const tmTrava = PED_B.controle.tmId;
    const idxTrava = Tb.trava - 2001;
    const deslocado = Object.entries(Tb.mapa).find(([id, e]) => e.lado === 1 && +id !== Tb.trava && e.tmId === PED_B.away.players[idxTrava].tmId);
    const okC = fb.get(Tb.trava) === urlFoto(ORIGEM, 'away', tmTrava) && idxTrava < 11 && !!deslocado && fb.get(+deslocado[0]) === urlFoto(ORIGEM, 'away', deslocado[1].tmId)
      && igualMapa(fb, esperado(pb, Tb));
    reg('P10c Rumo ao Estrelato, o travado vindo do banco: a foto dele no id que ganhou; a do titular deslocado no id dele', `travado ${Tb.trava} (índice ${idxTrava}) → ${String(fb.get(Tb.trava)).split('/').slice(-2).join('/')}; deslocado ${deslocado?.[0]} → ${String(fb.get(+deslocado?.[0])).split('/').slice(-2).join('/')}`,
      `away/${tmTrava}.jpg; o do deslocado`, okC);
    // P10d o mesmo time nos dois lados
    const pd = comFotos({ ...PED_A, away: structuredClone(AZUL) }, ORIGEM);
    const Td = TT.timesDoPedido(pd);
    const fd = TF.fotosDoPedido(pd, Td.mapa, ORIGEM);
    const ruins = Object.entries(Td.mapa).filter(([id, e]) => fd.get(+id) !== urlFoto(ORIGEM, e.lado === 1 ? 'away' : 'home', e.tmId));
    reg('P10d o mesmo time nos dois lados (tmId repetido): cada lado com a sua foto', `${fd.size} fotos; ${ruins.length} no lado errado`, '36; 0', fd.size === 36 && ruins.length === 0);
    // P10e fora do hash
    const semF = TT.timesDoPedido(PED_A), comF = TT.timesDoPedido(comFotos(PED_A, ORIGEM, { recusadas: true }));
    const jsonIgual = JSON.stringify(semF) === JSON.stringify(comF);
    const hs = T => {
      registrar(T);
      const m = P.criarPartida({ semente: 13, minutosPorTempo: MIN, elencos: TT.ELENCOS_TM, times: T.times, humano: T.humano, trava: T.trava });
      const out = [];
      for (let i = 0; i < 1500; i++) { P.passoPartida(m, P.entradaDemoPartida(m)); if (i % 300 === 299) out.push(SIM.hashMundo(m).toString(16)); }
      return out;
    };
    const h1 = hs(semF), h2 = hs(comF);
    reg('P10e a foto fora do hash: timesDoPedido igual com e sem fotos; a partida com o mesmo hash a cada 300 passos', `JSON ${jsonIgual ? 'igual' : 'DIFERENTE'} · ${h1.length} hashes ${h1.join() === h2.join() ? 'iguais' : 'DIFERENTES'}`,
      'igual · iguais', jsonIgual && h1.length === 5 && h1.join() === h2.join());
  }
}

// ------------------------------------------------------------------ P11 o TM sem espaço no localStorage (item 31, revisão R2)
// o tm3d.js do Total Match (a pasta ao lado: --tm, ou a da --js) num contexto do vm com um localStorage de mentira com cota em
// caracteres (como o do navegador: chave + valor); o pedido com as fotos importadas (data:) grandes não cabe, o sem elas cabe
{
  const vm = await import('node:vm');
  const fs = await import('node:fs');
  const TMJS = path.join(path.resolve(arg('--tm', path.join(JS, '../../legacy-total-match'))), 'js/tm3d.js');
  const armazem = cota => {
    const m = new Map();
    const usado = () => { let n = 0; for (const [k, v] of m) n += k.length + v.length; return n; };
    return {
      m, setItem(k, v) {
        v = String(v); const a = m.get(k);
        if (usado() - (a != null ? k.length + a.length : 0) + k.length + v.length > cota) { const e = new Error('cota'); e.name = 'QuotaExceededError'; throw e; }
        m.set(k, v);
      },
      getItem(k) { return m.has(k) ? m.get(k) : null; }, removeItem(k) { m.delete(k); }, get length() { return m.size; }, key(i) { return [...m.keys()][i] ?? null; },
    };
  };
  let grava = null;
  try {
    const ctx = { TM: { ui: { el() { return null; } } }, console };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(TMJS, 'utf8'), ctx, { filename: TMJS });
    grava = ctx.TM.tm3d && ctx.TM.tm3d._gravaPedido ? (cota, ped) => { ctx.localStorage = armazem(cota); const ok = ctx.TM.tm3d._gravaPedido(ped); return { ok, txt: ctx.localStorage.getItem('tm3d:pedido:' + ped.id) }; } : null;
  } catch (e) { grava = null; }
  if (!grava) reg('P11 o TM sem espaço: o pedido grava sem as fotos importadas', `${path.relative(process.cwd(), TMJS)}: sem TM.tm3d._gravaPedido (versão de antes: o setItem falhava e o TM simulava a partida)`, 'existe', false);
  else {
    const { PED_A: PA } = await import('./lib/pedidos-tm.mjs');
    // a carreira pro com as fotos reais (endereço) em todos e 4 importadas grandes por time (~40 mil caracteres cada: o JPEG de
    // 256 px do editor); a foto do estádio (fora dos jogadores) fica sempre
    const monta = () => {
      const p = structuredClone(PA); p.id = 'p11'; p.edicao = 'pro';
      p.home.identidade = { ...(p.home.identidade ?? {}), estadio: { nome: 'Arena', foto: 'https://x.exemplo/estadio.jpg' } };
      for (const [lado, t] of [['home', p.home], ['away', p.away]]) t.players.forEach((j, i) => { j.foto = i < 4 ? 'data:image/jpeg;base64,' + 'A'.repeat(40000) : `https://x.exemplo/assets/jogadores/${lado}-${i}.jpg`; });
      return p;
    };
    const tam = p => 'tm3d:pedido:p11'.length + JSON.stringify(p).length;
    const semData = monta(); for (const t of [semData.home, semData.away]) for (const j of t.players) if (/^data:/.test(j.foto)) delete j.foto;
    const semNada = monta(); for (const t of [semNada.home, semNada.away]) for (const j of t.players) delete j.foto;
    const nCom = tam(monta()), nSemData = tam(semData), nSemNada = tam(semNada);
    const conta = txt => { const p = txt ? JSON.parse(txt) : null; const js = p ? [...p.home.players, ...p.away.players] : []; return { data: js.filter(j => /^data:/.test(j.foto ?? '')).length, url: js.filter(j => /^https:/.test(j.foto ?? '')).length, estadio: p?.home?.identidade?.estadio?.foto ?? null }; };
    const casos = [
      ['com espaço: o pedido inteiro, igual', nCom + 10, r => r.ok && r.txt === JSON.stringify(monta())],
      ['sem espaço para as importadas: sem as data:, com as de endereço', nCom - 1000, r => { const c = conta(r.txt); return r.ok && c.data === 0 && c.url === 28 && !!c.estadio; }],
      ['nem para as de endereço: sem foto nenhuma (a do estádio fica)', nSemData - 10, r => { const c = conta(r.txt); return r.ok && c.data === 0 && c.url === 0 && !!c.estadio; }],
      ['nem sem foto: não grava (o TM simula, como antes)', nSemNada - 10, r => !r.ok && r.txt == null],
    ];
    const ruins = [];
    for (const [nome, cota, ok] of casos) { const r = grava(cota, monta()); if (!ok(r)) ruins.push(`${nome} (${r.ok ? 'gravou' : 'não gravou'}; ${JSON.stringify(conta(r.txt))})`); }
    reg('P11 o TM sem espaço no localStorage: o pedido grava sem as fotos importadas e, se faltar, sem foto nenhuma (4 cotas)', `${nCom} → ${nSemData} → ${nSemNada} caracteres; ${ruins.join('; ') || 'os 4 casos certos'}`, 'os 4 casos certos', ruins.length === 0);
  }
}

// ------------------------------------------------------------------ P12 o tempo de jogo e a dificuldade do pedido (item 33)
{
  let AJ = null;
  try { AJ = await imp('ajustes-partida.js'); } catch (_) { AJ = null; }
  if (!AJ || typeof P.definirDificuldade !== 'function') {
    reg('P12 o tempo de jogo e a dificuldade no pedido (item 33)', 'sem js/ajustes-partida.js ou sem a dificuldade no partida.js', 'existe', false);
  } else {
    const comP = (ped, partida) => ({ ...ped, partida: { ...ped.partida, ...partida } });
    const casos = [
      ['sem partida', { v: 2 }, { minutosPorTempo: null, dificuldade: null, fixos: false }],
      ['6 min', comP(PED_A, { minutosPorTempo: 6 }), { minutosPorTempo: 6, dificuldade: null, fixos: false }],
      ['7 min', comP(PED_A, { minutosPorTempo: 7 }), { minutosPorTempo: null, dificuldade: null, fixos: false }],
      ['"abc"', comP(PED_A, { minutosPorTempo: 'abc' }), { minutosPorTempo: null, dificuldade: null, fixos: false }],
      ['−1', comP(PED_A, { minutosPorTempo: -1 }), { minutosPorTempo: null, dificuldade: null, fixos: false }],
      ['dificil', comP(PED_A, { dificuldade: 'dificil' }), { minutosPorTempo: null, dificuldade: 'dificil', fixos: false }],
      ['"Difícil"', comP(PED_A, { dificuldade: 'Difícil' }), { minutosPorTempo: null, dificuldade: null, fixos: false }],
      ['online', { ...comP(PED_A, { minutosPorTempo: 8, dificuldade: 'lenda' }), modo: 'online' }, { minutosPorTempo: 8, dificuldade: null, fixos: false }],
      ['fixos', comP(PED_A, { minutosPorTempo: 4, dificuldade: 'lenda', ajustesFixos: true }), { minutosPorTempo: 4, dificuldade: 'lenda', fixos: true }],
    ];
    const ruins = casos.filter(([, ped, quer]) => JSON.stringify(AJ.ajustesDoPedido(ped)) !== JSON.stringify(quer)).map(([n, ped]) => `${n} → ${JSON.stringify(AJ.ajustesDoPedido(ped))}`);
    reg('P12 ajustesDoPedido: a lista das durações, os 4 níveis, o online sem dificuldade, a trava', ruins.length ? ruins.join('; ') : `os ${casos.length} casos certos`, `os ${casos.length} casos certos`, !ruins.length);
    // a partida do pedido com eles (como o main.js: os ajustes do pedido no criarPartida)
    const T = (() => { const t = TT.timesDoPedido(comP(PED_A, { minutosPorTempo: 6, dificuldade: 'dificil' })); registrar(t); return t; })();
    const aj = AJ.ajustesDoPedido(comP(PED_A, { minutosPorTempo: 6, dificuldade: 'dificil' }));
    const m6 = P.criarPartida({ semente: 3, elencos: TT.ELENCOS_TM, times: T.times, humano: T.humano, trava: T.trava, minutosPorTempo: aj.minutosPorTempo, dificuldade: aj.dificuldade });
    const mN = P.criarPartida({ semente: 3, elencos: TT.ELENCOS_TM, times: T.times, humano: T.humano, trava: T.trava, dificuldade: 'normal' });
    // a trava (B): o travado em campo; a pessoa joga (a entrada vazia da página, sem a marca da IA) → a dificuldade vale no time da IA
    const TBd = TT.timesDoPedido(comP(PED_B, { dificuldade: 'lenda' }));
    registrar(TBd);
    const mB = P.criarPartida({ semente: 3, minutosPorTempo: MIN, elencos: TT.ELENCOS_TM, times: TBd.times, humano: TBd.humano, trava: TBd.trava, dificuldade: 'lenda' });
    const T_ = await imp('tatica.js');
    let liga = 0;
    for (let i = 0; i < 300; i++) { P.passoPartida(mB, { x: 0, z: 0, botoes: 0 }); if (T_.nivelContra(mB, 1 - mB.timeHumano) && !T_.nivelContra(mB, mB.timeHumano)) liga++; }
    reg('P12 a partida do pedido: 6 min = 21 600 ticks, m.dificuldade "dificil", o Normal sem o campo, a trava (B) com o Lenda valendo contra o travado',
      `ticks ${m6.partida.ticksPorTempo}; dificuldade ${m6.dificuldade ?? '—'}; Normal ${'dificuldade' in mN ? 'COM o campo' : 'sem o campo'}; trava ${mB.trava ? 'em campo' : 'sem trava'}, ${liga}/300 passos ligados`,
      '21600; dificil; sem o campo; em campo, 300/300', m6.partida.ticksPorTempo === 21600 && m6.dificuldade === 'dificil' && !('dificuldade' in mN) && !!mB.trava && liga === 300);
    // o resultado ao TM: a mais fácil usada e a duração no apito (só na partida; o online sem a dificuldade)
    const r0 = { homeGoals: 1, awayGoals: 0 };
    const rA = AJ.resultadoComAjustes(r0, { maisFacil: 'facil' }, m6);
    const mOn = P.criarPartida({ semente: 3, humanos: [0, 1] }); mOn.online = true;
    const rOn = AJ.resultadoComAjustes(r0, { maisFacil: 'lenda' }, mOn);
    const L = await imp('livre.js');
    const rLv = AJ.resultadoComAjustes(r0, { maisFacil: 'lenda' }, L.criarLivre({ semente: 3 }));
    const okR = rA.dificuldade === 'facil' && rA.minutosPorTempo === 6 && rA.homeGoals === 1 && !('dificuldade' in r0) && !('dificuldade' in rOn) && rOn.minutosPorTempo === 4 && rLv === r0
      && AJ.maisFacil('lenda', 'dificil') === 'dificil' && AJ.maisFacil('facil', 'normal') === 'facil';
    reg('P12 resultadoComAjustes: a dificuldade mais fácil usada e a duração no apito; o online sem a dificuldade; o Livre igual',
      `partida ${JSON.stringify(rA)}; online ${JSON.stringify(rOn)}; Livre ${rLv === r0 ? 'igual' : JSON.stringify(rLv)}`, 'facil/6; sem dificuldade/4; igual', okR);
    // revisão A3: a "mais fácil usada" conta só o nível em que a pessoa JOGOU um passo (como o main.js rodarPasso: nivelDoPasso
    // depois de cada passo). Lenda 600 passos → no ciclo da pausa Difícil → Lenda → Fácil → Normal SEM passo → 60 passos no
    // Normal: o resultado diz 'normal' (antes, 'facil': o Fácil só atravessado contava). A demo (a IA pela pessoa, o Simular o
    // resto) e o online não contam; sem nenhum passo jogado, o resultado vai SEM a dificuldade (item 118: antes ia 'normal', e a
    // Batalha Craque Mundial ou Lendário do TM pagava o Profissional; sem o campo o TM fica com o nível do modo).
    if (typeof AJ.nivelDoPasso !== 'function') {
      reg('P12 a dificuldade usada = só a dos passos jogados pela pessoa (revisão A3)', 'sem ajustes-partida.js nivelDoPasso', 'existe', false);
    } else {
      const a = { maisFacil: null }, vistos = [];
      const passo = (m, e) => { P.passoPartida(m, e); const nv = AJ.nivelDoPasso(m); if (nv) a.maisFacil = AJ.maisFacil(a.maisFacil, nv); };
      const NEU = { x: 0, z: 0, botoes: 0 };
      const mC = P.criarPartida({ semente: 4, minutosPorTempo: 1, dificuldade: 'lenda' });
      for (let i = 0; i < 600; i++) passo(mC, NEU);
      vistos.push(a.maisFacil);
      for (const n of ['dificil', 'lenda', 'facil', 'normal']) P.definirDificuldade(mC, n);
      vistos.push(a.maisFacil);
      for (let i = 0; i < 60; i++) passo(mC, NEU);
      vistos.push(a.maisFacil);
      const rC = AJ.resultadoComAjustes(r0, a, mC);
      // a demo (a IA jogando pela pessoa) e o online não contam; sem passo jogado → sem a dificuldade (item 118)
      const aD = { maisFacil: null };
      const mD = P.criarPartida({ semente: 4, minutosPorTempo: 1, dificuldade: 'facil' });
      for (let i = 0; i < 300; i++) { P.passoPartida(mD, P.entradaDemoPartida(mD)); const nv = AJ.nivelDoPasso(mD); if (nv) aD.maisFacil = AJ.maisFacil(aD.maisFacil, nv); }
      const rD = AJ.resultadoComAjustes(r0, aD, mD);
      const mO = P.criarPartida({ semente: 4, humanos: [0, 1] }); mO.online = true;
      P.passoPartida(mO, { 0: NEU, 1: NEU });
      const okC = vistos.join(',') === 'lenda,lenda,normal' && rC.dificuldade === 'normal' && aD.maisFacil === null && !('dificuldade' in rD) && rD.minutosPorTempo === 1 && AJ.nivelDoPasso(mO) === null;
      reg('P12 a dificuldade usada = só a dos passos jogados pela pessoa (revisão A3: o nível só atravessado no ciclo não conta)',
        `Lenda 600 passos → ${vistos[0]}; o ciclo sem passo → ${vistos[1]}; 60 no Normal → ${vistos[2]}; resultado ${rC.dificuldade}; a demo no Fácil → ${aD.maisFacil ?? 'nada'} (resultado ${'dificuldade' in rD ? rD.dificuldade : 'sem o campo'}, ${rD.minutosPorTempo} min); online ${AJ.nivelDoPasso(mO) ?? 'nada'}`,
        'lenda, lenda, normal; normal; nada (sem o campo, 1 min); nada', okC);
    }
  }
}

// ------------------------------------------------------------------ P13 o clássico do pedido (item 35)
{
  let AJ = null;
  try { AJ = await imp('ajustes-partida.js'); } catch (_) { AJ = null; }
  if (!AJ || typeof AJ.classicoDoPedido !== 'function') {
    reg('P13 o clássico no pedido (item 35)', 'sem ajustes-partida.js classicoDoPedido', 'existe', false);
  } else {
    const comP = (ped, partida) => ({ ...ped, partida: { ...ped.partida, ...partida } });
    const semClassico = (() => { const pt = { ...PED_A.partida }; delete pt.classico; return { ...PED_A, partida: pt }; })();
    const online = { ...comP(PED_A, { classico: true, nomeClassico: 'Clássico de teste' }), modo: 'online' };
    // (o online: o anfitrião monta o pedido e o convidado recebe o MESMO objeto clonado — os dois lados leem igual)
    const convidado = JSON.parse(JSON.stringify(online));
    const casos = [
      ['true', comP(PED_A, { classico: true }), true], ['false', PED_A, false], ['ausente', semClassico, false],
      ['"true"', comP(PED_A, { classico: 'true' }), false], ['sem partida', { v: 2 }, false], ['nulo', null, false],
      ['online anfitrião', online, true], ['online convidado', convidado, true],
    ];
    const ruins = casos.filter(([, ped, quer]) => AJ.classicoDoPedido(ped) !== quer).map(([n, ped]) => `${n} → ${AJ.classicoDoPedido(ped)}`);
    // a partida do pedido como o main.js monta: {classico: true} só quando ligado
    const pedC = comP(PED_A, { classico: true });
    const T = (() => { const t = TT.timesDoPedido(pedC); registrar(t); return t; })();
    const opc = c => ({ semente: 3, elencos: TT.ELENCOS_TM, times: T.times, humano: T.humano, trava: T.trava, ...(c ? { classico: true } : {}) });
    const mC = P.criarPartida(opc(AJ.classicoDoPedido(pedC))), mS = P.criarPartida(opc(AJ.classicoDoPedido(PED_A)));
    const ok = !ruins.length && mC.classico === true && !('classico' in mS);
    reg('P13 classicoDoPedido: true só com partida.classico === true (o online: o pedido do anfitrião nos dois lados); a partida do pedido com m.classico só quando ligado',
      `${ruins.length ? ruins.join('; ') : `os ${casos.length} casos certos`}; ligado ${mC.classico === true ? 'm.classico true' : 'SEM'}; desligado ${'classico' in mS ? 'COM o campo' : 'sem o campo'}`,
      `os ${casos.length} casos certos; true; sem o campo`, ok);
  }
}

// ------------------------------------------------------------------ P14 o recado tm3d:tela e o quadro que some já (item 106)
// o tm3d.js do Total Match num vm com um DOM de mentira mínimo (TM.ui.el devolve objetos com style, classList, appendChild, remove
// contado e contentWindow; document.body; o ouvinte de 'message'; relógios de mentira que o teste avança): o abre3d (api._abre3d)
// com um pedido e as funções do modo; as mensagens chegam pelo ouvinte como as do quadro
{
  const vm = await import('node:vm');
  const fs = await import('node:fs');
  const TMJS = path.join(path.resolve(arg('--tm', path.join(JS, '../../legacy-total-match'))), 'js/tm3d.js');
  const ORIGEM = 'https://tm.exemplo';
  const novoCtx = () => {
    let agora = 0, seq = 0;
    const timers = new Map();
    const agenda = (fn, ms, rep) => { const id = ++seq; timers.set(id, { fn, t: agora + Math.max(0, +ms || 0), rep: rep ? Math.max(1, +ms || 1) : 0 }); return id; };
    const avancar = ms => {
      const fimT = agora + ms;
      for (;;) {
        let prox = null;
        for (const [id, x] of timers) if (x.t <= fimT && (!prox || x.t < prox[1].t || (x.t === prox[1].t && id < prox[0]))) prox = [id, x];
        if (!prox) break;
        const [id, x] = prox;
        agora = Math.max(agora, x.t);
        if (x.rep) x.t += x.rep; else timers.delete(id);
        x.fn();
      }
      agora = fimT;
    };
    const lista = (el) => ({ s: new Set(), add(...c) { for (const k of c) this.s.add(k); }, remove(...c) { for (const k of c) this.s.delete(k); }, contains(k) { return this.s.has(k); }, toggle(k, v) { if (v ?? !this.s.has(k)) this.s.add(k); else this.s.delete(k); } });
    const criados = [];
    const el = (tag, at = {}, filhos = []) => {
      const e = { tag, at, style: {}, filhos: [], pai: null, removido: 0, textContent: at.text ?? '', hidden: false, ouvintes: at.on ?? {},
        appendChild(c) { if (c && typeof c === 'object') { c.pai = this; this.filhos.push(c); } return c; },
        remove() { this.removido++; if (this.pai) { const i = this.pai.filhos.indexOf(this); if (i >= 0) this.pai.filhos.splice(i, 1); this.pai = null; } },
        get isConnected() { let x = this; while (x) { if (x === corpo) return true; x = x.pai; } return false; },
        setAttribute(k, v) { this.at[k] = v; }, getAttribute(k) { return this.at[k] ?? null; }, addEventListener() {}, removeEventListener() {} };
      e.classList = lista(e);
      for (const c of String(at.class ?? '').split(/\s+/).filter(Boolean)) e.classList.add(c);
      if (tag === 'iframe') { e.contentWindow = { quadro: true }; e.contentDocument = { getElementById: () => null }; }
      for (const f of filhos) e.appendChild(f);
      criados.push(e);
      return e;
    };
    const corpo = el('body');
    const ouvintes = [];
    const ctx = {
      TM: { ui: { el, toast() {}, confirm() {}, current: () => '' }, ic: n => el('i', { class: 'ic-' + n }), storage: { edition: () => 'public', settings: () => ({}) } },
      document: { body: corpo, createElement: t => el(t) },
      location: { origin: ORIGEM },
      localStorage: (() => { const m = new Map(); return { setItem(k, v) { m.set(k, String(v)); }, getItem(k) { return m.has(k) ? m.get(k) : null; }, removeItem(k) { m.delete(k); }, get length() { return m.size; }, key(i) { return [...m.keys()][i] ?? null; } }; })(),
      setTimeout: (f, ms) => agenda(f, ms, false), clearTimeout: id => timers.delete(id), setInterval: (f, ms) => agenda(f, ms, true), clearInterval: id => timers.delete(id),
      requestAnimationFrame: f => agenda(() => f(agora), 16, false),
      addEventListener(t, f) { if (t === 'message') ouvintes.push(f); }, removeEventListener(t, f) { const i = ouvintes.indexOf(f); if (i >= 0) ouvintes.splice(i, 1); },
      console,
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(TMJS, 'utf8'), ctx, { filename: TMJS });
    const tela = () => corpo.filhos.find(x => x.classList.contains('tm3d-tela')) ?? null;
    return { ctx, corpo, criados, avancar, ouvintes, tela, timers };
  };
  let C = null;
  try { C = novoCtx(); } catch (e) { C = null; }
  const abre = C?.ctx.TM.tm3d?._abre3d;
  if (!abre) reg('P14 o recado tm3d:tela e o quadro que some já (item 106)', `${path.relative(process.cwd(), TMJS)}: sem TM.tm3d._abre3d (a versão de antes: sem o recado tm3d:tela; o quadro só saía no remove() síncrono)`, 'existe', false);
  else {
    const PED = { v: 2, id: 'p14', titulo: 'P14', home: { players: [] }, away: { players: [] } };
    const ruins = [];
    // (a)(b) o tm3d:tela tira o aviso e o X, cancela o aviso de demora e NÃO entrega a porta (o fns.pronto do Online 3D)
    {
      const f = { pronto: 0, sair: 0, fim: 0 };
      abre({ ...PED }, { pronto: () => { f.pronto++; }, sair: () => { f.sair++; }, fim: () => { f.fim++; }, falhou: () => {} });
      const T = C.tela(), aviso = T?.filhos.find(x => x.classList.contains('tm3d-aviso')), q = T?.filhos.find(x => x.tag === 'iframe'), x = T?.filhos.find(x => x.classList.contains('tm3d-sair'));
      const manda = d => { for (const o of [...C.ouvintes]) o({ origin: ORIGEM, data: { id: 'p14', ...d }, source: q.contentWindow }); };
      manda({ tipo: 'tm3d:tela' });
      const dep = { aviso: aviso.style.display, x: x.style.display, pronto: f.pronto };
      C.avancar(31000);
      const demora = { texto: aviso.textContent, classe: aviso.classList.contains('demora'), vis: aviso.style.display };
      if (dep.aviso !== 'none' || dep.x !== 'none') ruins.push(`(a) depois do tm3d:tela o aviso "${dep.aviso}" e o X "${dep.x}" à vista`);
      if (demora.classe || /demorando/.test(demora.texto) || demora.vis !== 'none') ruins.push(`(a) 31 s depois da tela, o aviso de demora apareceu (${JSON.stringify(demora)})`);
      if (dep.pronto !== 0) ruins.push(`(b) o tm3d:tela chamou o fns.pronto (${dep.pronto}×: a porta do Online 3D só no tm3d:pronto)`);
      // (d) o tm3d:pronto depois: a porta (fns.pronto) uma vez
      manda({ tipo: 'tm3d:pronto' });
      if (f.pronto !== 1) ruins.push(`(d) o tm3d:pronto depois da tela chamou o fns.pronto ${f.pronto}×`);
      // (c) o tm3d:sair: dentro do fns.sair a tela já fora da vista e sem o tm3d-aberto, o remove() ainda não; depois dos relógios, 1×
      let dentro = null;
      C.ctx.TM.tm3d._abre3d === abre;
      const T0 = T;
      // (o fns.sair desta abertura é o de cima: confere por fora, logo depois da mensagem — o termina chama o fns.sair na mesma pilha)
      manda({ tipo: 'tm3d:sair', motivo: 'simular' });
      dentro = { display: T0.style.display, vis: T0.style.visibility, hidden: T0.hidden, aberto: C.corpo.classList.contains('tm3d-aberto'), removido: T0.removido, sair: f.sair };
      C.avancar(2000);
      const fora = { removido: T0.removido, ligado: T0.isConnected };
      const escondida = dentro.display === 'none' || dentro.vis === 'hidden' || dentro.hidden === true;
      if (dentro.sair !== 1 || !escondida || dentro.aberto || dentro.removido !== 0) ruins.push(`(c) no tm3d:sair: ${JSON.stringify(dentro)} (a tela fora da vista, sem tm3d-aberto e o remove() ainda não)`);
      if (fora.removido !== 1 || fora.ligado) ruins.push(`(c) depois dos relógios o remove() ${fora.removido}× (ligada ${fora.ligado})`);
    }
    // (c') dentro do fns.sair (a tela de jogo do TM monta nele): a tela já fora da vista; e (d') sem o tm3d:tela (o motor antigo,
    // futebol3d/, não manda), o tm3d:pronto continua tirando o aviso e o X
    {
      let visto = null;
      abre({ ...PED, id: 'p14b' }, { pronto: () => {}, fim: () => {}, falhou: () => {},
        sair: () => { const T = C.tela() ?? C.criados.filter(x => x.classList.contains('tm3d-tela')).pop(); visto = { display: T.style.display, aberto: C.corpo.classList.contains('tm3d-aberto'), removido: T.removido }; } });
      const T = C.tela(), aviso = T.filhos.find(x => x.classList.contains('tm3d-aviso')), q = T.filhos.find(x => x.tag === 'iframe'), x = T.filhos.find(x => x.classList.contains('tm3d-sair'));
      const manda = d => { for (const o of [...C.ouvintes]) o({ origin: ORIGEM, data: { id: 'p14b', ...d }, source: q.contentWindow }); };
      manda({ tipo: 'tm3d:pronto' });
      if (aviso.style.display !== 'none' || x.style.display !== 'none') ruins.push(`(d') sem o tm3d:tela, o tm3d:pronto deixou o aviso "${aviso.style.display}" / o X "${x.style.display}"`);
      manda({ tipo: 'tm3d:sair', motivo: 'simular' });
      if (!visto || visto.display !== 'none' || visto.aberto || visto.removido !== 0) ruins.push(`(c') dentro do fns.sair: ${JSON.stringify(visto)}`);
      C.avancar(2000);
      if (T.removido !== 1) ruins.push(`(c') o remove() ${T.removido}× depois`);
    }
    // (f) a aba escondida (o requestAnimationFrame não vem): o tm3d:sair tira a tela da vista e o relógio garante o remove() em ~1 s
    // (revisão do item 106: tirar o setTimeout(tira, 1000) do fecha3d passava no P14 — o quadro ficava no DOM até a aba voltar)
    {
      abre({ ...PED, id: 'p14f' }, { pronto() {}, sair() {}, fim() {}, falhou() {} });
      const T = C.tela(), q = T.filhos.find(x => x.tag === 'iframe');
      const manda = d => { for (const o of [...C.ouvintes]) o({ origin: ORIGEM, data: { id: 'p14f', ...d }, source: q.contentWindow }); };
      const raf = C.ctx.requestAnimationFrame;
      C.ctx.requestAnimationFrame = () => 0;
      manda({ tipo: 'tm3d:sair', motivo: 'simular' });
      const ja = { display: T.style.display, removido: T.removido };
      C.avancar(1500);
      C.ctx.requestAnimationFrame = raf;
      if (ja.display !== 'none' || ja.removido !== 0) ruins.push(`(f) sem o quadro seguinte, no tm3d:sair: ${JSON.stringify(ja)} (fora da vista, o remove() ainda não)`);
      if (T.removido !== 1 || T.isConnected) ruins.push(`(f) sem o quadro seguinte (a aba escondida), 1,5 s depois o remove() ${T.removido}× (ligada ${T.isConnected})`);
    }
    // (e) o abre3d com um quadro ainda aberto tira o velho na hora (como antes)
    {
      abre({ ...PED, id: 'p14c' }, { pronto() {}, sair() {}, fim() {}, falhou() {} });
      const velho = C.tela();
      abre({ ...PED, id: 'p14d' }, { pronto() {}, sair() {}, fim() {}, falhou() {} });
      const novo = C.tela();
      if (velho.removido !== 1 || velho.isConnected || novo === velho) ruins.push(`(e) o abre3d com um aberto: o velho removido ${velho.removido}×`);
      C.ctx.TM.tm3d.fechar();
      C.avancar(2000);
    }
    reg('P14 o tm3d:tela (item 106): esconde o aviso e o X, cancela a demora de 30 s e não entrega a porta; o tm3d:sair tira a tela da vista JÁ (no fns.sair ela já está fora) e o remove() vem depois — também com a aba escondida (sem o quadro seguinte, pelo relógio); sem o tm3d:tela o tm3d:pronto continua; o abre3d tira o velho na hora',
      ruins.join('; ') || 'os 7 casos certos', 'os 7 casos certos', ruins.length === 0);
  }
}

// ------------------------------------------------------------------ P15 as notas escondidas do Modo Leilão do TM (PR 6)
{
  let AJ = null, PP = null;
  try { AJ = await imp('ajustes-partida.js'); } catch (_) { AJ = null; }
  try { PP = await imp('prepartida.js'); } catch (_) { PP = null; }
  if (!AJ || typeof AJ.notasOcultasDoPedido !== 'function') {
    reg('P15 as notas escondidas no pedido (o Modo Leilão do TM, PR 6)', 'sem ajustes-partida.js notasOcultasDoPedido', 'existe', false);
  } else {
    const ruins = [];
    const comP = (ped, partida) => ({ ...ped, partida: { ...ped.partida, ...partida } });
    const online = { ...comP(PED_A, { notasOcultas: true }), modo: 'online' };
    const casos = [
      ['true', comP(PED_A, { notasOcultas: true }), true], ['false', comP(PED_A, { notasOcultas: false }), false], ['ausente', PED_A, false],
      ['"true"', comP(PED_A, { notasOcultas: 'true' }), false], ['sem partida', { v: 2 }, false], ['nulo', null, false],
      ['online anfitrião', online, true], ['online convidado', JSON.parse(JSON.stringify(online)), true],
    ];
    casos.forEach(([n, ped, quer]) => { if (AJ.notasOcultasDoPedido(ped) !== quer) ruins.push(`${n} → ${AJ.notasOcultasDoPedido(ped)}`); });
    // o tm3d.js do TM: partidaDe põe o campo só com simOpts.notasOcultas
    {
      const vm = await import('node:vm');
      const fs = await import('node:fs');
      const TMJS = path.join(path.resolve(arg('--tm', path.join(JS, '../../legacy-total-match'))), 'js/tm3d.js');
      let pd = null;
      try {
        const ctx = { TM: { ui: { el() { return null; } }, storage: { settings: () => ({}) } }, console };
        ctx.window = ctx;
        vm.createContext(ctx);
        vm.runInContext(fs.readFileSync(TMJS, 'utf8'), ctx, { filename: TMJS });
        pd = ctx.TM.tm3d && ctx.TM.tm3d._partidaDe;
      } catch (_) { pd = null; }
      if (!pd) ruins.push('o tm3d.js sem TM.tm3d._partidaDe');
      else {
        const com = pd({ simOpts: { neutral: true, notasOcultas: true } }, {}, {}), sem = pd({ simOpts: { neutral: true } }, {}, {}), falso = pd({ simOpts: { notasOcultas: false } }, {}, {});
        if (com.notasOcultas !== true) ruins.push('tm3d partidaDe com simOpts.notasOcultas → ' + com.notasOcultas);
        if ('notasOcultas' in sem || 'notasOcultas' in falso) ruins.push('tm3d partidaDe sem simOpts.notasOcultas com o campo');
      }
    }
    // a simulação não vê o campo: os times do pedido iguais e a partida com o mesmo hash
    const pedO = comP(PED_A, { notasOcultas: true });
    const T0 = TT.timesDoPedido(PED_A), T1 = TT.timesDoPedido(pedO);
    if (JSON.stringify(T0) !== JSON.stringify(T1)) ruins.push('timesDoPedido muda com partida.notasOcultas');
    registrar(T0); registrar(T1);
    const opc = T => ({ semente: 5, elencos: TT.ELENCOS_TM, times: T.times, humano: T.humano, trava: T.trava });
    const m0 = P.criarPartida(opc(T0)), m1 = P.criarPartida(opc(T1));
    let difHash = 0;
    for (let k = 0; k < 600; k++) { P.passoPartida(m0, P.entradaDemoPartida(m0)); P.passoPartida(m1, P.entradaDemoPartida(m1)); if (k % 300 === 299 && SIM.hashMundo(m0) !== SIM.hashMundo(m1)) difHash++; }
    if (difHash) ruins.push(`a partida com o pedido escondido diverge (${difHash} hashes)`);
    // a tela (prepartida.js dadosDaPartida): sem nota, sem a cor da raridade, sem o geral e as estrelas
    if (!PP || typeof PP.dadosDaPartida !== 'function') ruins.push('sem prepartida.js dadosDaPartida');
    else {
      const m = P.criarPartida(opc(T1));
      const dO = PP.dadosDaPartida(m, { notasOcultas: true }), dM = PP.dadosDaPartida(m, {});
      const fO = dO.times.flatMap(t => t.fichas), fM = dM.times.flatMap(t => t.fichas);
      if (fO.length < 22 || fO.some(f => f.nota !== null || f.raridade !== 'n')) ruins.push('as fichas escondidas com nota ou raridade: ' + JSON.stringify(fO.slice(0, 2)));
      if (dO.times.some(t => t.geral !== null || t.estrelas !== null)) ruins.push('o time escondido com o geral/estrelas: ' + JSON.stringify(dO.times.map(t => [t.geral, t.estrelas])));
      if (fM.some(f => !(f.nota > 0) || !/^[bsgl]$/.test(f.raridade)) || dM.times.some(t => !(t.geral > 0) || !(t.estrelas > 0))) ruins.push('sem o campo, as notas sumiram');
      if (JSON.stringify(fO.map(f => [f.vaga, f.id, f.nome])) !== JSON.stringify(fM.map(f => [f.vaga, f.id, f.nome]))) ruins.push('as fichas mudam além da nota');
    }
    reg('P15 notasOcultasDoPedido: true só com partida.notasOcultas === true (o online nos dois lados); o tm3d.js põe o campo só com simOpts.notasOcultas; a simulação igual (times e hash); a tela sem nota, raridade, geral e estrelas',
      ruins.join('; ') || `os ${casos.length} casos certos, o tm3d, a simulação igual e a tela`, `os ${casos.length} casos certos, o tm3d, a simulação igual e a tela`, ruins.length === 0);
  }
}

// ------------------------------------------------------------------ P16 as cores reais das fotos no look do TM
{
  const vm = await import('node:vm');
  const fs = await import('node:fs');
  const TMD = path.resolve(arg('--tm', path.join(JS, '../../legacy-total-match')));
  const TMJS = path.join(TMD, 'js/tm3d.js');
  const ruins = [];
  let ap = null, usar = null;
  try {
    const ctx = { TM: { ui: { el() { return null; } }, storage: { settings: () => ({}), edition: () => 'pro' },
      img: { playerPhotoUrl: p => p.foto ?? null } }, console, setTimeout() {} };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(TMJS, 'utf8'), ctx, { filename: TMJS });
    ap = ctx.TM.tm3d?._aparencia; usar = ctx.TM.tm3d?._usarCores;
  } catch (e) { ruins.push('o tm3d.js no vm: ' + e.message); }
  if (!ap || !usar) reg('P16 as cores reais das fotos no look do TM', 'o tm3d.js sem TM.tm3d._aparencia (versão de antes: a pele sorteada)', 'existe', false);
  else {
    const jog = [
      { id: 'a1', height: 181, weight: 77, foto: 'assets/jogadores/br-x__a.jpg' },        // a pele e o cabelo da foto
      { id: 'a2', foto: 'https://h.exemplo/legacy-total-match/assets/jogadores/br-x__b.jpg' }, // só a pele (sem altura: os sorteios dela)
      { id: 'a3', foto: 'assets/jogadores/br-x__c.jpg' },                                  // só o cabelo
      { id: 'a4', foto: 'assets/jogadores/br-x__fora.jpg' },                               // a foto sem cor no arquivo
      { id: 'a5', foto: 'data:image/jpeg;base64,AAAA' },                                   // a importada: nada
      { id: 'a6' },                                                                         // sem foto
    ];
    usar(null);
    const antes = jog.map(p => JSON.parse(JSON.stringify(ap(p, true))));
    usar({ 'br-x': { a: '5a3a2a1c1410', b: 'c9a184', c: '-806040' } });
    const depois = jog.map(p => JSON.parse(JSON.stringify(ap(p, true)))), pub = jog.map(p => JSON.parse(JSON.stringify(ap(p, false))));
    const mesmo = (a, b, ks) => ks.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
    if (!(depois[0].skin === '#5a3a2a' && depois[0].skinFoto === true && depois[0].hairColor === '#1c1410' && depois[0].hairFoto === true)) ruins.push('a1: ' + JSON.stringify(depois[0]));
    if (!(depois[1].skin === '#c9a184' && depois[1].skinFoto === true && !depois[1].hairFoto && depois[1].hairColor === antes[1].hairColor)) ruins.push('a2: ' + JSON.stringify(depois[1]));
    if (!(depois[2].hairColor === '#806040' && depois[2].hairFoto === true && !depois[2].skinFoto && depois[2].skin === antes[2].skin)) ruins.push('a3: ' + JSON.stringify(depois[2]));
    for (let i = 0; i < jog.length; i++) {
      if (!mesmo(depois[i], antes[i], ['height', 'build', 'beard'])) ruins.push(`${jog[i].id}: a altura/o físico/a barba mudaram (${JSON.stringify([antes[i].height, antes[i].build, antes[i].beard])} → ${JSON.stringify([depois[i].height, depois[i].build, depois[i].beard])})`);
      if (i >= 3 && JSON.stringify(depois[i]) !== JSON.stringify(antes[i])) ruins.push(`${jog[i].id}: o look mudou sem a cor da foto`);
      if (JSON.stringify(pub[i]) !== JSON.stringify(antes[i])) ruins.push(`${jog[i].id}: na pública o look mudou`);
    }
    // o arquivo das cores
    const arq = path.join(TMD, 'assets/cores-jogadores.json');
    let info = 'sem o arquivo';
    if (!fs.existsSync(arq)) ruins.push('falta assets/cores-jogadores.json');
    else {
      const { hexLab } = await import('./lib/manchas-rosto.mjs');
      const j = JSON.parse(fs.readFileSync(arq, 'utf8')), tam = fs.statSync(arq).size;
      const ent = Object.entries(j.clubes ?? {}).flatMap(([c, js]) => Object.entries(js).map(([n, v]) => [c + '__' + n, v]));
      const peles = ent.filter(([, v]) => /^[0-9a-f]{6}/.test(v));
      const foraDaFaixa = peles.filter(([, v]) => { const [L, a, b] = hexLab('#' + v.slice(0, 6)), h = (Math.atan2(b, a) * 180) / Math.PI; return !(L >= 15 && L <= 85 && h >= 35 && h <= 75); });
      const ruimFmt = ent.filter(([, v]) => !/^([0-9a-f]{6}|[0-9a-f]{12}|-[0-9a-f]{6})$/.test(v));
      const fotos = fs.readdirSync(path.join(TMD, 'assets/jogadores')).filter(f => f.endsWith('.jpg')).map(f => f.slice(0, -4));
      const semFoto = ent.filter(([k]) => !fotos.includes(k));
      info = `${peles.length} de ${fotos.length} fotos com a pele, ${ent.length - ruimFmt.length} entradas, ${(tam / 1024).toFixed(0)} KB`;
      if (peles.length < 4000) ruins.push(`só ${peles.length} fotos com a pele`);
      if (foraDaFaixa.length) ruins.push(`${foraDaFaixa.length} peles fora da faixa (ex.: ${foraDaFaixa.slice(0, 2).map(x => x.join(' ')).join(', ')})`);
      if (ruimFmt.length) ruins.push(`${ruimFmt.length} cores mal escritas`);
      if (semFoto.length) ruins.push(`${semFoto.length} cores sem a foto (ex.: ${semFoto[0][0]})`);
      if (tam > 200 * 1024) ruins.push(`o arquivo com ${(tam / 1024).toFixed(0)} KB`);
    }
    reg('P16 as cores reais das fotos: o look do TM com a pele e o cabelo da foto (skinFoto/hairFoto), o resto do sorteio igual; sem a cor, na pública e sem foto, o de antes; o arquivo das cores',
      ruins.join('; ') || `os 6 jogadores certos; ${info}`, 'os 6 certos; ≥ 4000 com a pele; ≤ 400 KB', ruins.length === 0);
  }
}

// ------------------------------------------------------------------ P17 o nome de camisa com mais de 10 letras (item 108)
{
  // [nome curto do TM (tm3d.js nomeCurto), nome completo, a camisa esperada]
  const CASOS = [
    ['L. Evangelista', 'Lucas Evangelista', 'Lucas'],
    ['L. Bittencourt', 'Leonardo Bittencourt', 'Leonardo'],
    ['A. De Wannemacker', 'August De Wannemacker', 'August'],
    ['C. Chukwuemeka', 'Carney Chukwuemeka', 'Carney'],
    ['T. Alexander-Arnold', 'Trent Alexander-Arnold', 'Trent'],
    ['Richarlison', 'Richarlison', 'Richarlison'],
    ['Fernandinho', 'Fernandinho', 'Fernandinho'],
    ['L. Evangelista', null, 'Evangelista'],
    ['A. Rossi', 'Andrea Rossi', 'Rossi'],
    ['A. Wanderleyy', 'Jogador Wanderleyy', 'Wanderleyy'],
    ['A. Guimarães', 'Jogador Guimarães', 'Guimarães'],
  ];
  const ped = JSON.parse(JSON.stringify(PED_A));
  CASOS.forEach(([curto, completo], i) => { const p = ped.home.players[i]; p.name = curto; if (completo == null) delete p.nomeCompleto; else p.nomeCompleto = completo; });
  const T = TT.timesDoPedido(ped);
  const el = T.elencos[0], ruins = [];
  CASOS.forEach(([curto, completo, quer], i) => {
    const j = el.jogadores[i];
    if (j?.camisa !== quer) ruins.push(`${completo ?? curto} → ${j?.camisa} (queria ${quer})`);
  });
  // o nome fora do hash: a mesma partida com os nomes de antes e os trocados
  const hs = TX => {
    registrar(TX);
    const m = P.criarPartida({ semente: 13, minutosPorTempo: MIN, elencos: TT.ELENCOS_TM, times: TX.times, humano: TX.humano, trava: TX.trava });
    const out = [];
    for (let i = 0; i < 1500; i++) { P.passoPartida(m, P.entradaDemoPartida(m)); if (i % 300 === 299) out.push(SIM.hashMundo(m).toString(16)); }
    return out;
  };
  const h1 = hs(TT.timesDoPedido(PED_A)), h2 = hs(T);
  reg('P17 o nome de camisa com mais de 10 letras (item 108): outra parte do nome com até 10, sem inicial nem partícula; sem nenhuma, inteiro; o nome fora do hash',
    `${ruins.length ? ruins.join('; ') : `os ${CASOS.length} nomes certos`} · ${h1.length} hashes ${h1.join() === h2.join() ? 'iguais' : 'DIFERENTES'}`,
    `os ${CASOS.length} nomes certos · iguais`, !ruins.length && h1.length === 5 && h1.join() === h2.join());
}

// ------------------------------------------------------------------ P18 o mata-mata no mesmo jogo (itens 36 e 37)
{
  let AJ = null;
  try { AJ = await imp('ajustes-partida.js'); } catch (_) { AJ = null; }
  try { await imp('disputa.js'); } catch (_) { /* a base sem a variante */ }
  const vm = await import('node:vm');
  const fs = await import('node:fs');
  const TMJS = path.join(path.resolve(arg('--tm', path.join(JS, '../../legacy-total-match'))), 'js/tm3d.js');
  let T3 = null;
  try {
    const ctx = { TM: { ui: { el() { return null; } }, storage: { settings: () => ({}) } }, console };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(TMJS, 'utf8'), ctx, { filename: TMJS });
    T3 = ctx.TM.tm3d;
  } catch (_) { T3 = null; }
  const ruins = [];
  if (!AJ || typeof AJ.mataMataDoPedido !== 'function') ruins.push('sem ajustes-partida.js mataMataDoPedido');
  else {
    const comP = (ped, partida, extra = {}) => ({ ...ped, ...extra, partida: { ...ped.partida, ...partida } });
    const casos = [
      ['true', comP(PED_A, { mataMata: true }), { diferenca: 0, prorrogacao: true }],
      ['objeto', comP(PED_A, { mataMata: { diferenca: -2, prorrogacao: false } }), { diferenca: -2, prorrogacao: false }],
      ['só prorrogação', comP(PED_A, { mataMata: { prorrogacao: true } }), { diferenca: 0, prorrogacao: true }],
      ['ausente', PED_A, null], ['false', comP(PED_A, { mataMata: false }), null], ['diferença 1,5', comP(PED_A, { mataMata: { diferenca: 1.5 } }), null],
      ['online (a sala do TM)', comP(PED_A, { mataMata: { prorrogacao: false } }, { modo: 'online' }), { diferenca: 0, prorrogacao: false }], ['pênaltis', comP(PED_A, { mataMata: true }, { modo: 'penaltis' }), null],
      ['livre', comP(PED_A, { mataMata: true }, { modo: 'livre' }), null], ['nulo', null, null],
      ['o gol fora', comP(PED_A, { mataMata: { diferenca: -1, prorrogacao: false, fora: 2 } }), { diferenca: -1, prorrogacao: false, fora: 2 }],
      ['o gol fora inválido', comP(PED_A, { mataMata: { diferenca: 0, fora: -1 } }), null],
    ];
    casos.forEach(([n, ped, quer]) => { const r = AJ.mataMataDoPedido(ped); if (JSON.stringify(r) !== JSON.stringify(quer)) ruins.push(`pedido ${n} → ${JSON.stringify(r)}`); });
  }
  // o tm3d.js: o campo no pedido e o resultado
  if (!T3 || typeof T3._partidaDe !== 'function' || typeof T3.diferencaDoEmpate !== 'function') ruins.push('o tm3d.js sem _partidaDe/diferencaDoEmpate');
  else {
    const pd = o => T3._partidaDe({ simOpts: { neutral: true }, ...o }, {}, {}).mataMata ?? null;
    const unico = (h, a) => h === a, volta = (h, a) => h - a === -1, golFora = (h, a) => h === 1 && a === 2, dois = (h, a) => h === a && (h === 1 || h === 3);
    const ccs = [
      ['jogo único', { mataMata: { prorrogacao: true }, empateContinua: unico }, { diferenca: 0, prorrogacao: true }],
      ['a volta (agregado)', { mataMata: { prorrogacao: true }, empateContinua: volta }, { diferenca: -1, prorrogacao: true }],
      ['direto aos pênaltis (true)', { mataMata: { prorrogacao: false }, empateContinua: true }, { diferenca: 0, prorrogacao: false }],
      ['o gol fora (um placar só)', { mataMata: { prorrogacao: false }, empateContinua: golFora }, { diferenca: -1, prorrogacao: false, fora: 2 }],
      ['dois placares soltos (nem a linha nem um só)', { mataMata: { prorrogacao: false }, empateContinua: dois }, null],
      ['nunca continua', { mataMata: { prorrogacao: true }, empateContinua: false }, null],
      ['sem cfg.mataMata', { empateContinua: unico }, null],
    ];
    ccs.forEach(([n, o, quer]) => { const r = pd(o); if (JSON.stringify(r) !== JSON.stringify(quer)) ruins.push(`tm3d ${n} → ${JSON.stringify(r)}`); });
    // o aplicaResultado: um resultado do 3D com a prorrogação e os pênaltis
    const tA = { name: 'Azul', players: [{ id: 'azu1', name: 'Ana Azul' }, { id: 'azu2', name: 'Bia Azul' }] };
    const tB = { name: 'Verde', players: [{ id: 'ver1', name: 'Caio Verde' }] };
    const r3 = { homeGoals: 2, awayGoals: 2, prorrogacao: true,
      gols: [{ lado: 0, tmId: 'azu1', minuto: 30 }, { lado: 1, tmId: 'ver1', minuto: 80 }, { lado: 0, tmId: 'azu2', minuto: 95 }, { lado: 1, tmId: 'ver1', minuto: 118 }],
      cartoes: [], stats: { possession: [55, 45], shots: [9, 7], onTarget: [4, 3] },
      penaltis: { vencedor: 1, placar: [3, 4], cobrancas: [{ lado: 0, tmId: 'azu1', resultado: 'gol' }, { lado: 1, tmId: 'ver1', resultado: 'defesa' }] } };
    const res = {};
    T3.aplicaResultado(res, r3, tA, tB);
    const ev = res.events.map(e => `${e.minute}${e.type[0]}`).join(',');
    const sh = res.shootout;
    if (JSON.stringify(res.score) !== '[2,2]' || JSON.stringify(res.score90) !== '[1,1]' || res.prorrogacao !== true) ruins.push(`aplicaResultado placar ${JSON.stringify(res.score)} 90 ${JSON.stringify(res.score90)} prorrogacao ${res.prorrogacao}`);
    if (ev !== '30g,45h,80g,90e,95g,105h,118g,120f') ruins.push(`aplicaResultado lances ${ev}`);
    if (!sh || sh.winner !== 1 || JSON.stringify(sh.score) !== '[3,4]' || sh.kicks.length !== 2 || sh.kicks[0].name !== 'Ana Azul' || sh.kicks[0].scored !== true || sh.kicks[1].side !== 1 || sh.kicks[1].scored !== false)
      ruins.push(`aplicaResultado shootout ${JSON.stringify(sh && { w: sh.winner, s: sh.score, k: sh.kicks.map(k => [k.side, k.name, k.scored]) })}`);
    // sem eles, o de antes (e um result reaproveitado perde os campos)
    const r90 = { ...r3, homeGoals: 1, awayGoals: 1, prorrogacao: undefined, penaltis: undefined, gols: r3.gols.slice(0, 2) };
    T3.aplicaResultado(res, r90, tA, tB);
    const ev90 = res.events.map(e => `${e.minute}${e.type[0]}`).join(',');
    if (ev90 !== '30g,45h,80g,90f' || 'prorrogacao' in res || 'shootout' in res || 'score90' in res) ruins.push(`sem a prorrogação: ${ev90} ${Object.keys(res).join(',')}`);
  }
  // uma partida de verdade do pedido com o mata-mata (direto aos pênaltis, curta) e o resultado pelo aplicaResultado
  {
    const ped = { ...PED_A, partida: { ...PED_A.partida, mataMata: { diferenca: 0, prorrogacao: false } } };
    const T0 = TT.timesDoPedido(PED_A), T1 = TT.timesDoPedido(ped);
    if (JSON.stringify(T0) !== JSON.stringify(T1)) ruins.push('timesDoPedido muda com partida.mataMata');
    registrar(T1);
    const mm = AJ && AJ.mataMataDoPedido ? AJ.mataMataDoPedido(ped) : null;
    const m = P.criarPartida({ semente: 3, minutosPorTempo: 0.4, elencos: TT.ELENCOS_TM, times: T1.times, humano: T1.humano, trava: T1.trava, mataMata: mm });
    const s = SU.criarSumula();
    for (let n = 0; n < 60000 && m.partida.estado !== 'fim'; n++) {
      // (a diferença acompanha o placar até o apito: todo jogo do teste vai aos pênaltis)
      if (m.partida.mataMata && m.partida.tempo === 2 && m.partida.estado !== 'intervalo') m.partida.mataMata.diferenca = m.placar[0] - m.placar[1];
      SU.sumulaPasso(s, m, P.passoPartida(m, P.entradaDemoPartida(m)));
    }
    const r = SU.resultadoTM(s, m, T1.mapa), pen = r.penaltis;
    if (!pen || r.homeGoals !== m.placar[0] || r.awayGoals !== m.placar[1] || pen.vencedor !== m.disputa?.vencedor || pen.cobrancas.length !== m.disputa?.cobrancas.length
      || !pen.cobrancas.every(c => /^(azu|ver)\d+$/.test(c.tmId)) || r.prorrogacao) ruins.push(`a partida do pedido: ${JSON.stringify({ h: r.homeGoals, a: r.awayGoals, pen: pen && pen.placar, v: pen && pen.vencedor, pr: r.prorrogacao })}`);
    else if (T3 && T3.aplicaResultado) {
      const teamA = { name: AZUL.name, players: AZUL.players.map(q => ({ id: q.tmId, name: q.nomeCompleto })) };
      const teamB = { name: VERDE.name, players: VERDE.players.map(q => ({ id: q.tmId, name: q.nomeCompleto })) };
      const res = {};
      T3.aplicaResultado(res, r, teamA, teamB);
      if (!res.shootout || res.shootout.winner !== pen.vencedor || res.shootout.kicks.length !== pen.cobrancas.length || res.score[0] !== r.homeGoals || res.score[1] !== r.awayGoals)
        ruins.push('o resultado da partida pelo aplicaResultado: ' + JSON.stringify({ sh: res.shootout && res.shootout.score, s: res.score }));
    }
  }
  reg('P18 o mata-mata no mesmo jogo (itens 36 e 37): mataMataDoPedido; o tm3d.js põe o campo pela forma do empate (d = 0, o agregado, o gol fora como um placar só; nem dois placares soltos nem o nunca); o aplicaResultado com a prorrogação e os pênaltis (e sem eles o de antes); a partida de verdade do pedido',
    ruins.join('; ') || 'tudo certo', 'tudo certo', ruins.length === 0);
}

// ------------------------------------------------------------------ P19 o TM lê a dificuldade e a duração do 3D (item 118)
{
  const vm = await import('node:vm');
  const fs = await import('node:fs');
  const TMD = path.join(path.resolve(arg('--tm', path.join(JS, '../../legacy-total-match'))), 'js');
  // o tm3d.js, o ut-modos.js e o ut-temporada.js num vm (o DOM e o resto do Ultimate de mentira: só as contas puras)
  let T3 = null, UM = null, UT = null, erroVm = '';
  try {
    const ctx = { TM: { ui: { el() { return null; }, register() {} }, storage: { settings: () => ({}) }, ut: { _i: { on() {} } }, ic() { return null; } }, console };
    ctx.window = ctx;
    vm.createContext(ctx);
    for (const f of ['tm3d.js', 'ut-modos.js', 'ut-temporada.js']) vm.runInContext(fs.readFileSync(path.join(TMD, f), 'utf8'), ctx, { filename: f });
    T3 = ctx.TM.tm3d; UM = ctx.TM.utModos; UT = ctx.TM.utTemp;
  } catch (e) { erroVm = String(e.message || e).slice(0, 80); }
  const ruins = [];
  let AJ = null;
  try { AJ = await imp('ajustes-partida.js'); } catch (_) { AJ = null; }
  if (!T3 || typeof T3.ajustesDo3d !== 'function' || typeof T3.fatorRecompensa !== 'function' || typeof T3.maisFacil !== 'function')
    ruins.push(`o tm3d.js sem ajustesDo3d/fatorRecompensa/maisFacil (a versão de antes: o TM não lê os dois campos)${erroVm ? ' · ' + erroVm : ''}`);
  else {
    const tA = { name: 'Azul', players: [{ id: 'azu1', name: 'Ana Azul' }] }, tB = { name: 'Verde', players: [{ id: 'ver1', name: 'Caio Verde' }] };
    const base = { homeGoals: 1, awayGoals: 0, gols: [{ lado: 0, tmId: 'azu1', minuto: 30 }], cartoes: [], stats: { possession: [50, 50], shots: [5, 3], onTarget: [2, 1] } };
    const fimTx = res => (res.events.find(e => e.type === 'full') || {}).text || '';
    // o resultado do GOLAÇO de verdade (o ajustes-partida.js resultadoComAjustes, o lado do 3D): 6 min e Difícil voltam ao TM
    let r3 = { ...base, dificuldade: 'dificil', minutosPorTempo: 6 };
    if (AJ && typeof AJ.resultadoComAjustes === 'function') {
      const m = P.criarPartida({ semente: 5, minutosPorTempo: 6, dificuldade: 'dificil' });
      r3 = AJ.resultadoComAjustes(base, { maisFacil: 'dificil' }, m);
    }
    const res = {};
    T3.aplicaResultado(res, r3, tA, tB);
    if (res.dificuldade3d !== 'dificil' || res.minutos3d !== 6) ruins.push(`o resultado do 3D (${r3.dificuldade}, ${r3.minutosPorTempo}) → dificuldade3d ${res.dificuldade3d}, minutos3d ${res.minutos3d}`);
    if (fimTx(res) !== 'Fim de jogo! (partida jogada em 3D: Difícil, 2 × 6 min)') ruins.push(`a última linha "${fimTx(res)}"`);
    // o mesmo result reaproveitado sem os campos (o 3D de antes, o motor antigo): os campos saem e a linha é a de antes
    T3.aplicaResultado(res, base, tA, tB);
    if ('dificuldade3d' in res || 'minutos3d' in res || fimTx(res) !== 'Fim de jogo! (partida jogada em 3D)') ruins.push(`sem os campos: ${JSON.stringify({ d: res.dificuldade3d, m: res.minutos3d, t: fimTx(res) })}`);
    // fora da lista (o ?min dos testes do golaço, um nível que não existe) e o online (só a duração)
    const cs = [[{ dificuldade: 'extremo', minutosPorTempo: 0.4 }, null, null], [{ dificuldade: 'LENDA', minutosPorTempo: '6' }, null, null],
      [{ minutosPorTempo: 4 }, null, 4], [{ dificuldade: 'facil', minutosPorTempo: 10 }, 'facil', 10], [{ dificuldade: 'lenda' }, 'lenda', null]];
    for (const [x, n, mm] of cs) {
      const o = {};
      T3.aplicaResultado(o, { ...base, ...x }, tA, tB);
      if ((o.dificuldade3d ?? null) !== n || (o.minutos3d ?? null) !== mm) ruins.push(`${JSON.stringify(x)} → ${o.dificuldade3d}, ${o.minutos3d}`);
    }
    // sem nenhum passo jogado pela pessoa (o Simular o resto logo no começo: a demo pela pessoa), o golaço NÃO manda a
    // dificuldade e o TM fica com o nível do modo: a Batalha Lendário paga o Lendário (antes: 'normal' → o Profissional) e o Rivais ×1
    let semPasso = null;
    if (AJ && typeof AJ.resultadoComAjustes === 'function' && typeof AJ.nivelDoPasso === 'function') {
      const mS = P.criarPartida({ semente: 6, minutosPorTempo: 4, dificuldade: 'lenda' });
      const aS = { maisFacil: null };
      for (let i = 0; i < 600; i++) { P.passoPartida(mS, P.entradaDemoPartida(mS)); const nv = AJ.nivelDoPasso(mS); if (nv) aS.maisFacil = AJ.maisFacil(aS.maisFacil, nv); }
      const r3S = AJ.resultadoComAjustes(base, aS, mS), oS = {};
      T3.aplicaResultado(oS, r3S, tA, tB);
      semPasso = { campo: 'dificuldade' in r3S, d3: oS.dificuldade3d ?? null, min: oS.minutos3d ?? null, fim: fimTx(oS) };
      if (semPasso.campo || semPasso.d3 !== null || semPasso.min !== 4 || semPasso.fim !== 'Fim de jogo! (partida jogada em 3D: 2 × 4 min)') ruins.push(`sem passo jogado: ${JSON.stringify(semPasso)}`);
      if (UM && typeof UM.batDifUsada === 'function') {
        const L = UM.DIFS.find(d => d.id === 'lenda'), u = UM.batDifUsada(L, semPasso.d3);
        if (!u || u.id !== 'lenda' || UM.fatorNivel({ nivel3d: semPasso.d3 }) !== 1) ruins.push(`sem passo jogado: a Batalha Lendário paga ${u && u.id}, o Rivais × ${UM.fatorNivel({ nivel3d: semPasso.d3 })}`);
      }
    } else ruins.push('sem ajustes-partida.js resultadoComAjustes/nivelDoPasso');
    // as recompensas (Squad Battles: mais difícil paga mais) e o mais fácil dos dois
    const fs4 = ['facil', 'normal', 'dificil', 'lenda'].map(T3.fatorRecompensa);
    if (fs4.join() !== '0.75,1,1.25,1.5' || T3.fatorRecompensa(null) !== 1 || T3.fatorRecompensa('x') !== 1) ruins.push(`fatorRecompensa ${fs4.join()}`);
    if (T3.maisFacil('lenda', 'facil') !== 'facil' || T3.maisFacil('dificil', null) !== 'dificil' || T3.maisFacil(null, 'normal') !== 'normal' || T3.maisFacil(null, null) !== null) ruins.push('maisFacil');
    // o Ultimate: as Batalhas pelo nível delas, o do 3D só baixa; o fator nas moedas de Rivais e da Champions (fatorNivel) e no XP
    if (!UM || typeof UM.batDifUsada !== 'function' || typeof UM.fatorNivel !== 'function') ruins.push('o ut-modos.js sem batDifUsada/fatorNivel');
    else {
      const D = id => UM.DIFS.find(d => d.id === id);
      const bat = [['lenda', 'lenda', 'lenda'], ['lenda', 'facil', 'amador'], ['mundial', 'normal', 'pro'], ['amador', 'lenda', 'amador'], ['pro', null, 'pro'], ['mundial', 'dificil', 'mundial']];
      for (const [d, n3, quer] of bat) { const u = UM.batDifUsada(D(d), n3); if (!u || u.id !== quer) ruins.push(`Batalha ${d} com o 3D ${n3} → ${u && u.id}`); }
      const vit = { venceu: true, empate: false, gf: 2, ga: 0, wo: false };
      const pts = UM.batPontos(vit, UM.batDifUsada(D('lenda'), 'facil'), false), ptsL = UM.batPontos(vit, UM.batDifUsada(D('lenda'), 'lenda'), false);
      if (pts !== Math.round(140 * D('amador').mult) || ptsL !== Math.round(140 * D('lenda').mult)) ruins.push(`pontos da Batalha ${pts} / ${ptsL}`);
      const fn = ['facil', 'normal', 'dificil', 'lenda', null].map(n => UM.fatorNivel({ nivel3d: n }));
      if (fn.join() !== '0.75,1,1.25,1.5,1') ruins.push(`fatorNivel ${fn.join()}`);
    }
    if (!UT || typeof UT.xpDaPartida !== 'function') ruins.push('o ut-temporada.js sem xpDaPartida');
    else {
      const xp = ['facil', null, 'lenda'].map(n => UT.xpDaPartida({ venceu: true, gf: 2, nivel3d: n })), wo = UT.xpDaPartida({ wo: true, nivel3d: 'lenda' });
      if (xp.join() !== '233,310,465' || wo !== 30) ruins.push(`XP ${xp.join()} · W.O. ${wo}`);
    }
  }
  reg('P19 o TM lê a dificuldade e a duração do 3D (item 118): o aplicaResultado põe dificuldade3d e minutos3d (só os da lista; sem eles, saem) e a última linha diz o nível e a duração; sem passo jogado pela pessoa o golaço não manda a dificuldade e a Batalha Lendário paga o Lendário; as recompensas do Ultimate pelo nível jogado (Fácil ×0,75 … Lenda ×1,5) e as Batalhas pelo nível delas, que o 3D só baixa',
    ruins.join('; ') || 'tudo certo', 'tudo certo', ruins.length === 0);
}

fim();
