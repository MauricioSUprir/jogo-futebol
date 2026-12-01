// teste-banco-assistir: as partidas do Total Match em que a pessoa NÃO começa jogando (categoria G, itens 38 e 39; contrato
// "Ponte com o Total Match", partes "O Rumo ao Estrelato no banco" e "O Palpite assistido"). Em Node, com os pedidos montados
// aqui (tools/lib/pedidos-tm.mjs): o teste não depende do TM.
//
//  B1  o pedido: controle.entraMin (1–89, arredondado) com um tmId → bancoDoPedido = o minuto; sem tmId, fora da faixa, texto
//      ou no "assistir" → null.
//  B2  timesDoPedido com o banco: o jogador da trava FICA no banco (não está nas vagas; o travadoTitular não o põe no lugar de
//      ninguém), trava null e banco {id, minuto}; o mesmo pedido sem o entraMin = o de sempre (o travado em campo, trava = id,
//      sem as chaves banco/assistir — o objeto de antes).
//  B3  a partida inteira com o banco, como a página (main.js rodarPasso: acaoBanco antes do passo, a ENTRADA_BANCO até ele
//      entrar, depoisDoPassoBanco depois), em N sementes: antes da entrada ele não está em campo, o controlado do time é ele e a
//      partida é IA × IA (iaNaEntrada do time dele em todo passo); a substituição sai no 1º passo com o relógio no minuto do
//      roteiro e acontece na PRÓXIMA PARADA (o evento 'substituicao' com ele entrando, num passo de bola parada ou de intervalo),
//      tirando o titular da MESMA posição de menor nível; depois dela o controle é dele em TODO passo até o fim (com TROCAR e
//      GOLEIRO apertados o tempo todo: a trava recusa); o resultado leva `jogador` com o tmId dele e `entrou` = o minuto da
//      entrada (≥ o do roteiro). Medidas: entradas / partidas, o atraso da entrada (minutos de jogo) médio e máximo.
//  B4  ele não entra (o jogo acaba antes, a troca recusada): resultadoComBanco tira o `jogador` (a nota de quem não jogou) e
//      põe banco {entrou: false}; quem saía expulso antes da parada (a troca desfeita) → ele volta a esperar e entra por outro.
//  A1  o "assistir" (o Palpite da Arena: quem aposta não joga): assistirDoPedido true só com controle.assistir === true;
//      timesDoPedido com ele → assistir true, trava null, sem banco (também com tmId e entraMin no pedido).
//  A2  a partida assistida como a página (a entrada da demo pelos dois: main.js entradaDemoDoMundo): IA × IA em todo passo
//      (iaNaEntrada), nenhum nível jogado (nivelDoPasso null: a dificuldade é a da IA contra a pessoa) e o placar = o da mesma
//      semente com a demo (o mesmo hash a cada 600 passos).
//
// Na versão sem js/banco-tm.js e sem o bancoDoPedido/assistirDoPedido do tm-times.js (a main de 01/12) REPROVA.
//   node tools/teste-banco-assistir.mjs [--js <pasta>] [--sementes 6] [--min 1]
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const N_SEM = +arg('--sementes', 6);
const MIN = +arg('--min', 1);
const imp = f => import(pathToFileURL(path.join(JS, f)).href);

const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([nome, String(medido), meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; };
function fim() {
  const larg = linhas[0].map((_, c) => Math.max(...linhas.map(l => String(l[c]).length)));
  console.log(linhas.map(l => l.map((x, c) => String(x).padEnd(larg[c])).join(' | ')).join('\n'));
  console.log(falhas ? `\nteste-banco-assistir: REPROVOU (${falhas})` : '\nteste-banco-assistir: PASSOU');
  process.exit(falhas ? 1 : 0);
}

const P = await imp('partida.js');
const SIM = await imp('sim.js');
const E = await imp('elenco.js');
const C = await imp('config.js');
const TT = await imp('tm-times.js');
const SU = await imp('sumula.js');
const AJ = await imp('ajustes-partida.js');
let B = null;
try { B = await imp('banco-tm.js'); } catch (e) { reg('o módulo do banco (js/banco-tm.js)', 'falta', 'existe', false); }
if (typeof TT.bancoDoPedido !== 'function' || typeof TT.assistirDoPedido !== 'function') reg('tm-times.js: bancoDoPedido e assistirDoPedido', 'faltam', 'existem', false);
if (!B || typeof TT.bancoDoPedido !== 'function' || typeof TT.assistirDoPedido !== 'function') fim();

const { VERDE, AZUL, PED_A, PED_B } = await import(pathToFileURL(path.join(AQUI, 'lib/pedidos-tm.mjs')).href);
const { BOTAO } = C;
const comControle = (ped, controle) => ({ ...ped, controle });
const TMID_BANCO = VERDE.players[17].tmId;     // o centroavante reserva (índice 17) do visitante — o usuário é o visitante

// ------------------------------------------------------------------ B1 o pedido
{
  const ok = [
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 63 })), 63],
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 62.6 })), 63],
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 1 })), 1],
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 89 })), 89],
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 0 })), null],
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 90 })), null],
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 'x' })), null],
    [TT.bancoDoPedido(comControle(PED_B, { entraMin: 63 })), null],
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO })), null],
    [TT.bancoDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 63, assistir: true })), null],
    [TT.bancoDoPedido(PED_A), null],
  ];
  const ruins = ok.filter(([a, b]) => a !== b);
  reg('B1 entraMin → o minuto do banco (1–89; sem tmId, fora, texto, assistir → null)', `${ok.length - ruins.length}/${ok.length}`, 'todos', !ruins.length);
}

// ------------------------------------------------------------------ B2 timesDoPedido
function registrar(T) { for (const el of T.elencos) E.registrarElenco(el); }
{
  const pedBanco = comControle(PED_B, { tmId: TMID_BANCO, entraMin: 63 });
  const T = TT.timesDoPedido(pedBanco);
  const emCampo = new Set(Object.values(T.times[1].vagas));
  const id = T.elencos[1].jogadores.find(j => j.tmId === TMID_BANCO)?.id;
  const Ts = TT.timesDoPedido(PED_B);
  const idS = Ts.elencos[1].jogadores.find(j => j.tmId === TMID_BANCO)?.id;
  const ok = id != null && !emCampo.has(id) && T.trava === null && T.banco && T.banco.id === id && T.banco.minuto === 63 && !('assistir' in T);
  reg('B2 com o banco: ele fica no banco (fora das vagas), trava null, banco {id, minuto}', JSON.stringify({ id, emCampo: emCampo.has(id), trava: T.trava, banco: T.banco }), 'no banco', ok);
  const okS = Ts.trava === idS && Object.values(Ts.times[1].vagas).includes(idS) && !('banco' in Ts) && !('assistir' in Ts);
  reg('B2 sem o entraMin: o de sempre (o travado em campo desde o começo; sem as chaves novas)', JSON.stringify({ trava: Ts.trava, chaves: Object.keys(Ts) }), 'travado em campo', okS);
}

// ------------------------------------------------------------------ B3 a partida inteira com o banco
const ehParada = m => !!(m.parada && !m.parada.rolou) || ['parada', 'gol', 'intervalo'].includes(m.partida.estado);
function partidaComBanco(sem, minuto) {
  const T = TT.timesDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: minuto }));
  registrar(T);
  const m = P.criarPartida({ semente: sem, minutosPorTempo: MIN, times: T.times, elencos: TT.ELENCOS_TM, humano: T.humano, trava: T.trava ?? T.banco?.id });
  const b = B.prepararBanco(m, T.banco);
  const h = T.humano, s = SU.criarSumula();
  const r = { sem, minuto, antes: { passos: 0, fora: 0, ctrl: 0, ia: 0 }, fila: null, sub: null, depois: { passos: 0, ctrl: 0 }, nivelAntes: 0, sai: null,
    montagensAntes: 0, montagemNaEntrada: false };
  if (!b) return { r, b, T, m };
  const mLiga = P.minutoDeJogo;
  let tickMinuto = null, cobAntes = m.parada?.cobrador ?? null, parAntes = m.parada;
  while (m.partida.estado !== 'fim' && m.tick < 400000) {
    let ac = null;
    if (tickMinuto == null && b.fase === 'banco' && m.partida.estado !== 'intervalo' && mLiga(m) >= minuto) tickMinuto = m.tick;
    const ed = B.acaoBanco(m, b);
    if (ed) { ac = [ed]; r.fila = { tick: m.tick, minuto: mLiga(m) }; r.sai = b.sai; }
    let e;
    if (B.noBanco(b)) e = B.ENTRADA_BANCO;
    else {
      // a pessoa jogando (a decisão da IA SEM a marca `ia`) e apertando TROCAR e GOLEIRO o tempo todo: a trava segura
      const d = P.entradaDemoPartida(m);
      e = { x: d.x, z: d.z, botoes: (d.botoes | 0) | ((m.tick % 30) < 15 ? BOTAO.TROCAR | BOTAO.GOLEIRO : 0) };
    }
    const noBancoAntes = B.noBanco(b);
    const ev = P.passoPartida(m, e, ac);
    SU.sumulaPasso(s, m, ev);
    // a montagem de uma bola parada (o cobrador escolhido: as trocas pendentes entram logo antes dela) ou o intervalo
    const montou = (m.parada && m.parada.cobrador != null && (m.parada !== parAntes || cobAntes == null)) || ev.some(x => x.tipo === 'intervalo');
    cobAntes = m.parada?.cobrador ?? null; parAntes = m.parada;
    if (noBancoAntes) {
      r.antes.passos++;
      if (!SIM.jogadorPorId(m, b.id) || ev.some(x => x.tipo === 'substituicao' && x.entra === b.id)) r.antes.fora++;
      if (m.controlado[h] === b.id) r.antes.ctrl++;
      if (m.iaNaEntrada?.[h]) r.antes.ia++;
      if (AJ.nivelDoPasso(m)) r.nivelAntes++;
      if (montou && r.fila && m.tick > r.fila.tick && !ev.some(x => x.tipo === 'substituicao' && x.entra === b.id)) r.montagensAntes++;
    }
    const antesFase = b.fase;
    B.depoisDoPassoBanco(m, b, ev);
    if (antesFase !== 'campo' && b.fase === 'campo') {
      const evS = ev.find(x => x.tipo === 'substituicao' && x.entra === b.id);
      r.sub = { tick: m.tick, minuto: b.entrouMin, sai: evS?.sai ?? null, parada: ehParada(m), estado: m.partida.estado };
      r.montagemNaEntrada = montou;
    } else if (b.fase === 'campo') {
      r.depois.passos++;
      if (m.controlado[h] === b.id) r.depois.ctrl++;
    }
  }
  r.tickMinuto = tickMinuto;
  r.res = B.resultadoComBanco(SU.resultadoTM(s, m, T.mapa), b);
  return { r, b, T, m };
}
{
  // (os minutos do roteiro do Rumo ao Estrelato: o alternativo entra de 51' a 72', o reserva de 73' a 84')
  const minutos = [55, 63, 70, 78, 84, 51, 66, 75];
  const res = [];
  for (let k = 0; k < N_SEM; k++) res.push(partidaComBanco(9101 + k * 7, minutos[k % minutos.length]));
  const entraram = res.filter(x => x.b && x.b.fase === 'campo');
  // ele entra em toda partida que teve uma parada depois do minuto; nas outras (o apito final antes de qualquer bola morta), não
  // entra e o resultado sai sem a nota (B4)
  const semParada = res.filter(x => x.b && x.b.fase !== 'campo');
  const okEntra = entraram.length >= 1 && semParada.every(x => x.r.fila && !x.r.res.jogador && x.r.res.banco?.entrou === false);
  reg('B3 ele entra na 1ª parada depois do minuto; sem parada até o apito, não entra (sem a nota)', `${entraram.length}/${res.length} entraram; ${semParada.map(x => x.r.minuto + "'").join(' ') || 'todos'}`, 'entrou ou sem parada', okEntra);
  const primeira = entraram.every(x => x.r.montagensAntes === 0 && x.r.montagemNaEntrada);
  reg('B3 a troca entra na PRIMEIRA montagem de bola parada (ou intervalo) depois da fila — nenhuma passou sem ele', entraram.map(x => `${x.r.montagensAntes}${x.r.montagemNaEntrada ? '' : '!'}`).join(' '), '0 em todas', primeira);
  const antesOk = res.every(x => x.r.antes.passos > 0 && x.r.antes.fora === x.r.antes.passos && x.r.antes.ctrl === x.r.antes.passos && x.r.antes.ia === x.r.antes.passos && x.r.nivelAntes === 0);
  reg('B3 antes de entrar: fora de campo, o controlado é ele, IA × IA (iaNaEntrada) e nenhum nível jogado, em todo passo',
    res.map(x => `${x.r.antes.fora}/${x.r.antes.ctrl}/${x.r.antes.ia}/${x.r.antes.passos}`).join(' '), 'todos os passos', antesOk);
  const filaOk = res.every(x => x.r.fila && x.r.tickMinuto != null && x.r.fila.tick === x.r.tickMinuto);
  reg('B3 a troca vai na fila no 1º passo com o relógio no minuto do roteiro', res.map(x => x.r.fila ? `${x.r.fila.minuto}'` : '—').join(' '), 'o passo do minuto', filaOk);
  const paradaOk = entraram.every(x => x.r.sub && x.r.sub.parada && x.r.sub.tick >= x.r.fila.tick);
  reg('B3 ele entra na PRÓXIMA PARADA depois do minuto (o evento num passo de bola parada, gol ou intervalo)', entraram.map(x => `${x.r.sub.estado}${x.r.sub.parada ? '' : '!'}`).join(' '), 'parada', paradaOk);
  // quem sai: o titular da MESMA posição (o CA) do time dele, o de menor nível entre os em campo
  const saiOk = entraram.every(x => {
    const f = E.fichaDe(x.r.sub.sai), eu = E.fichaDe(x.b.id);
    return f && eu && f.pos === eu.pos && x.r.sub.sai === x.r.sai;
  });
  reg('B3 sai o titular da mesma posição dele (o caminho do Editar time: tocar quem sai, tocar ele)', entraram.map(x => `${E.fichaDe(x.r.sub.sai)?.pos}→${E.fichaDe(x.b.id)?.pos}`).join(' '), 'mesma posição', saiOk);
  // o atraso em SEGUNDOS de bola (a parada é do jogo, não do relógio: com 4 min por tempo, 1 minuto do placar = 5,3 s)
  const atrasos = entraram.map(x => (x.r.sub.tick - x.r.fila.tick) * C.PASSO);
  const med = atrasos.reduce((a, v) => a + v, 0) / Math.max(1, atrasos.length), max = Math.max(0, ...atrasos);
  reg('B3 o atraso da entrada (segundos de jogo entre o minuto e a parada; informativo)', `média ${med.toFixed(1)} s, máx ${max.toFixed(1)} s`, 'informativo', true);
  const depOk = entraram.every(x => x.r.depois.passos > 0 && x.r.depois.ctrl === x.r.depois.passos);
  reg('B3 depois da entrada o controle é dele em todo passo (TROCAR e GOLEIRO apertados o tempo todo)', entraram.map(x => `${x.r.depois.ctrl}/${x.r.depois.passos}`).join(' '), 'todos', depOk);
  const resOk = entraram.every(x => x.r.res.jogador && x.r.res.jogador.tmId === TMID_BANCO && x.r.res.jogador.entrou === x.r.sub.minuto
    && x.r.sub.minuto >= x.r.fila.minuto && x.r.sub.minuto <= 90 && !x.r.res.banco);
  reg('B3 o resultado: jogador com o tmId dele, entrou = o minuto da entrada (≥ o do roteiro)', entraram.map(x => `${x.r.res.jogador?.entrou}'/${x.r.res.jogador?.nota}`).join(' '), 'entrou e nota', resOk);
}

// ------------------------------------------------------------------ B4 não entra; a troca desfeita
{
  const b = { fase: 'fila', id: 5 }, r = { homeGoals: 1, jogador: { tmId: 'x', nota: 6 } };
  B.resultadoComBanco(r, b);
  reg('B4 sem entrar: o resultado sem `jogador` e com banco {entrou: false}', JSON.stringify(r), 'sem jogador', !r.jogador && r.banco && r.banco.entrou === false);
  // a troca desfeita: a fila montada, e a substituição pendente some (quem saía foi expulso antes da parada)
  const T = TT.timesDoPedido(comControle(PED_B, { tmId: TMID_BANCO, entraMin: 50 }));
  registrar(T);
  const m = P.criarPartida({ semente: 4242, minutosPorTempo: MIN, times: T.times, elencos: TT.ELENCOS_TM, humano: T.humano, trava: T.banco.id });
  const bq = B.prepararBanco(m, T.banco);
  while (P.minutoDeJogo(m) < 50 || m.partida.estado === 'intervalo') P.passoPartida(m, B.ENTRADA_BANCO);
  const ed = B.acaoBanco(m, bq);
  const sai1 = bq.sai;
  P.passoPartida(m, B.ENTRADA_BANCO, [ed]);
  const pend = !!m.times[1].pendente;
  // desfaz como o expulsar() do partida.js: o par sai do pendente
  m.times[1].pendente = null;
  B.depoisDoPassoBanco(m, bq, []);
  const voltou = bq.fase === 'banco';
  const ed2 = B.acaoBanco(m, bq);
  reg('B4 a troca desfeita (quem saía expulso): ele volta a esperar e a próxima volta monta a troca de novo',
    JSON.stringify({ pend, voltou, de2: !!ed2, sai1, sai2: bq.sai }), 'de novo', !!ed && pend && voltou && !!ed2);
}

// ------------------------------------------------------------------ A1 o pedido do "assistir"
{
  const pa = comControle(PED_A, { assistir: true });
  const pa2 = comControle(PED_B, { assistir: true, tmId: TMID_BANCO, entraMin: 60 });
  const ok = TT.assistirDoPedido(pa) === true && TT.assistirDoPedido(PED_A) === false && TT.assistirDoPedido(comControle(PED_A, { assistir: 'true' })) === false
    && TT.assistirDoPedido(comControle(PED_A, { assistir: 1 })) === false;
  reg('A1 assistirDoPedido: só controle.assistir === true', ok ? 'certo' : 'errado', 'certo', ok);
  const T = TT.timesDoPedido(pa), T2 = TT.timesDoPedido(pa2);
  const ok2 = T.assistir === true && T.trava === null && !('banco' in T) && T2.assistir === true && T2.trava === null && !('banco' in T2);
  reg('A1 timesDoPedido com o assistir: assistir true, trava null e sem banco (também com tmId e entraMin)', JSON.stringify({ a: T.assistir, t: T.trava, t2: T2.trava, b2: T2.banco ?? null }), 'sem trava nem banco', ok2);
}

// ------------------------------------------------------------------ A2 a partida assistida
{
  const T = TT.timesDoPedido(comControle(PED_A, { assistir: true }));
  registrar(T);
  const ma = P.criarPartida({ semente: 777, minutosPorTempo: MIN, times: T.times, elencos: TT.ELENCOS_TM, humano: T.humano, trava: null });
  const md = P.criarPartida({ semente: 777, minutosPorTempo: MIN, times: T.times, elencos: TT.ELENCOS_TM, humano: T.humano, trava: null });
  let passos = 0, ia = 0, nivel = 0, iguais = 0, conta = 0;
  while (ma.partida.estado !== 'fim' && ma.tick < 400000) {
    P.passoPartida(ma, P.entradaDemoPartida(ma));
    P.passoPartida(md, P.entradaDemoPartida(md));
    passos++;
    if (ma.iaNaEntrada?.[T.humano] || (ma.parada && !ma.parada.rolou)) ia++;
    if (AJ.nivelDoPasso(ma)) nivel++;
    if (passos % 600 === 0) { conta++; if (SIM.hashMundo(ma) === SIM.hashMundo(md)) iguais++; }
  }
  reg('A2 assistida: IA × IA em todo passo (iaNaEntrada) e nenhum nível jogado', `${ia}/${passos}, nível ${nivel}`, 'todos; 0', ia === passos && nivel === 0);
  reg('A2 assistida = a demo da mesma semente (o hash a cada 600 passos)', `${iguais}/${conta}`, 'todos', conta > 0 && iguais === conta);
}

fim();
