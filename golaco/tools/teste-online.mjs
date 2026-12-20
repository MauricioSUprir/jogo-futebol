// Online 1×1, etapa 2 (contrato "Online 1×1" no CONTRATOS.md): a sessão de troca de entradas (js/online.js) em Node,
// com dois "aparelhos" — cada um com o seu mundo, a sua sessão e o seu relógio — ligados por uma rede de mentira
// (tools/lib/rede-memoria.mjs: latência, variação, perda, rajada, duplicação, controle confiável). Confere:
//  O1 formato: 100 mil entradas sorteadas + extremos — decodificar(codificar(e)) = a quantização do jogo (1/1024, ±1),
//     também a mira pela tela (C6: mx, mz; sem ela, a do analógico); pacotes inválidos (tipo, tamanho, k > 16, bits
//     reservados, mira fora de −1…1) descartados; O1c o CARRINHO (item 34, bit 8 nos bytes 3–4) por um pacote de verdade:
//     lido, recebido pelo outro aparelho e decodificado igual; O1d a PARADINHA e o PULINHO (bits 15 e 16 do BOTAO, que vão
//     no byte 5) também — antes o entradaValida os tomava por bits reservados e o pacote era descartado: com Espaço ou F
//     apertados (o TECLA_BIT liga os dois sempre) o outro aparelho nunca recebia o passo e o lockstep parava;
//  O2 o MESMO jogo nos dois: em 5 redes (15±10 ms; 40±20 com 2% de perda; 80±40 com 5%; 40±20 com B a 30 qps e o relógio
//     de B 0,5% mais rápido; 40±20 com 10% duplicados, degrau de latência 20 → 120 → 20 ms e rajada de 300 ms sem nada),
//     com "replays" locais (um aparelho para sozinho 2–6 s), menu aberto (bit IA) e edições do time dos dois lados: o hash
//     dos dois a cada 60 passos = o de uma REFERÊNCIA que roda as mesmas entradas sem rede — 0 diferenças;
//  O3 paradas: nas redes que cabem no atraso, ≤ 1 parada a cada 10 s fora dos replays (o outro esperando é parada dele);
//  O7 ação: a edição de cada time entra no mesmo passo nos dois; a de time trocado é recusada;
//  O9 ausência: B some 20 s (aba escondida: nenhum quadro, nenhum pacote) — A mostra "aguardando" em ≤ 5,5 s; B volta e o
//     jogo segue com o hash igual;
//  O10 dessincronia: um bit do mundo de B trocado no passo 1200 — os dois acusam em ≤ 2 × 60 passos;
//  O12 custo: a sessão sem o passo, por quadro (mediana das redes) e a banda por sentido;
//  O13 (item 30) a cena de substituição no online — a regra pura da escolha (online-pagina.js substOnline): a do ANFITRIÃO
//     vale nos dois aparelhos, o convidado sem a mensagem dele fica com "só a faixa"; o bit E_CENA (este lado segura a
//     simulação por uma cena local) não se confunde com os bits do online.js nem com as fases da tela antes do jogo;
//  O14 (item 30) o texto da espera (online-pagina.js textoEspera, puro): com os pacotes do outro chegando nunca "A conexão
//     parou" — a cena dele ("ainda está vendo a cena"), antes do jogo, no pré-jogo ou "ainda não voltou ao jogo"; sem
//     pacote há 5 s, "A conexão parou";
//  O15 (item 30, revisão) o fim da espera pela cena do outro sem piscar e a marca só com a cena andando
//     (online-pagina.js marcaCena e conexaoNoQuadro, puras): a marca E_CENA vale do quadro da cena até o 1º passo rodado
//     depois dela (o quadro em que ela acaba sai sem passo); com a entrada do outro já chegada o aviso de espera sai no
//     mesmo quadro (o `paradoDesde` só zera depois do passo);
//  O16 (o par do Modo Leilão) o bit E_SIMULAR do "Simular partida" da tela antes do jogo: livre e sem mexer na fase.
//  O17 (a revisão do PR 5 do Leilão) o motivo do W.O.: o abandono 'saiu' (nada depois do apito), a ligação fechada 'caiu', 90 s 'sumiu'
//      (online-pagina.js woDe, puro) e os textos da queda no par (a partida simulada) e na sala (o W.O.)
//  R1–R4 (item 44) a volta depois de recarregar a página: o log das entradas (online.js logDaSessao/retomarSessao), o mesmo jogo
//      depois da volta em 6 quedas, a dessincronia pelo log e o tamanho do log (ver blocoVolta, no fim do arquivo);
//      `--so volta` roda só eles
//  O18 (item 42) o sinal da conexão no HUD (online-pagina.js leituraSinal, proximoSinal e criarMedidorSinal, puros; a página usa o
//      mesmo medidor): a) as faixas pela mediana E pelo p95 do RTT (a menor das duas) e a leitura que só sobe depois de 2
//      seguidas (desce na hora; sem pacote, 'instavel' na hora); b) o medidor nas redes do O2, lendo a sessão de verdade 2 vezes
//      por segundo: 15±10 ms (RTT ~30–50) com 3 barras, 40±20 (RTT ~80–120) com 2, 80±40 (RTT ~160–240) com 1 — sem piscar
//      (as trocas do que fica à vista contadas) —; no degrau 20 → 120 → 20 ms, 3 → 1 → 3 barras, e a rajada de 300 ms sem
//      'instavel'; c) na ausência do O9 (B some 20 s), A em 'instavel' em ≤ 1,3 s e de volta às 3 barras em ≤ 4,5 s depois
//  O19 (item 98) a pausa do online (online-pagina.js meioDoSair, TEXTO_SAIR e relogioPausa, puras): o Sair armado pelo meio que
//      armou — o toque ("Toque de novo: sair"), o clique do mouse (detail ≥ 1: "Clique…"), o teclado (detail 0: "Enter…") e o
//      controle (o #menu[data-entrada] 'pad': "Ⓐ de novo: sair") —; o m:ss da pausa combinada (para cima, nunca negativo)
//  O20 (item 107) o acordo do tick 0 — o Personalizar no online (online-pagina.js escalacaoNormal, mesmaEscalacao, conferirTick0 e
//      outroSemAcordo, puras): a) a escalação normal (a de cada time do mundo e a de uma edição pelas regras do editor valem; 12
//      ruins — o elenco do outro, repetido, vaga a menos/a mais, tática fora/não inteira, formação inexistente/herdada, id em texto,
//      sem vagas, texto, elenco inexistente — dão null; igual depois do JSON), o hash do tick 0 e a página de antes (5 s); b) os dois
//      aparelhos (humano 0 e 1) com as DUAS escalações: o mesmo hash do tick 0 e a mesma partida até o passo 1200 com as mesmas
//      entradas; a escalação do outro diferente num lado só (a tática) = outro hash do tick 0. Na base, sem as funções: reprova
//   node tools/teste-online.mjs [--passos 3600]
import { tabelaTexto } from './lib/medidas.mjs';
import { criarRede } from './lib/rede-memoria.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const PASSOS = +arg('--passos', 3600);
const JS = arg('--js', '../js');
const imp = f => import(new URL(`${JS}/${f}`, import.meta.url).href);
const O = await imp('online.js');
const P = await imp('partida.js');
const S = await imp('sim.js');
const { BOTAO } = await imp('config.js');
const FNS = { passoPartida: P.passoPartida, entradaDemoPartida: P.entradaDemoPartida };
// (item 42) a página do online carrega em Node (o DOM só em criarPaginaOnline): o medidor do sinal, se existir (a base não tem)
const OPG = await imp('online-pagina.js');
const PASSO_MS = 1000 / 60;
const t0 = Date.now();
const linhas = [];
let reprovou = 0;
function linha(nome, medido, meta, ok) { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) reprovou++; }

function gerador(sem) {
  let s = (sem * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// (item 44) --so volta: só os itens R da volta depois de recarregar (blocoVolta, no fim do arquivo)
if (arg('--so', null) === 'volta') {
  await blocoVolta();
  console.log(tabelaTexto([['item', 'medido', 'meta', 'resultado'], ...linhas]));
  console.log(`\nteste-online --so volta: ${reprovou ? `REPROVOU (${reprovou} itens)` : 'PASSOU'} em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(reprovou ? 1 : 0);
}

// ------------------------------------------------------------------ O1 formato
{
  const r = gerador(7);
  const q = v => { const k = Math.round(v * 1024); return (k < -1024 ? -1024 : k > 1024 ? 1024 : k) / 1024 + 0; };
  let ruins = 0;
  const b = new Uint8Array(O.BYTES);
  const extremos = [{ x: 1, z: -1, botoes: 0x7fff, repete: true, ia: true, acao: true }, { x: -1.7, z: 3, botoes: 0, repete: false },
    { x: 0, z: 0, botoes: 0 }, { x: -0, z: 1e-9, botoes: BOTAO.CHUTE }, { x: 0.99951171875, z: -0.00048828125, botoes: 1 },
    { x: 0.5, z: 0.5, mx: -1.3, mz: 2, botoes: 0 }, { x: 0.2, z: -0.4, mx: -0, mz: 1e-9, botoes: 3 }, { x: 0.3, z: 0.1, mx: null, mz: null, botoes: 0 }];
  // metade com a mira pela tela (C6), metade sem (a mira volta como a do analógico)
  const casos = extremos.concat(Array.from({ length: 100000 }, () => {
    const e = { x: (r() * 2.4 - 1.2), z: (r() * 2.4 - 1.2), botoes: Math.floor(r() * 0x8000), repete: r() < 0.5, ia: r() < 0.2, acao: r() < 0.1 };
    if (r() < 0.5) { e.mx = r() * 2.4 - 1.2; e.mz = r() * 2.4 - 1.2; }
    return e;
  }));
  for (const e of casos) {
    O.codificar(e, b, 0);
    const d = O.decodificar(b, 0);
    const mx = e.mx == null ? q(e.x) : q(e.mx), mz = e.mx == null ? q(e.z) : q(e.mz);
    if (d.x !== q(e.x) || d.z !== q(e.z) || d.mx !== mx || d.mz !== mz || d.botoes !== (e.botoes & 0x7fff) || d.repete !== !!e.repete || d.ia !== !!e.ia || d.acao !== !!e.acao) ruins++;
    if (!Object.is(d.x, d.x + 0) || !Object.is(d.z, d.z + 0) || !Object.is(d.mx, d.mx + 0) || !Object.is(d.mz, d.mz + 0)) ruins++; // nunca −0
  }
  // pacotes inválidos
  const s = O.criarSessao({ lado: 0, D: 4 });
  const bom = O.pacote(s, 1000);
  const ruimTipo = bom.slice(0); new Uint8Array(ruimTipo)[0] = 9;
  const ruimTam = bom.slice(0, bom.byteLength - 1);
  const ruimBit = bom.slice(0); new Uint8Array(ruimBit)[O.CABECALHO + 5] = 0x80;
  const ruimK = new ArrayBuffer(O.CABECALHO + O.BYTES * 17); new DataView(ruimK).setUint8(0, 1); new DataView(ruimK).setUint8(20, 17);
  // a mira (C6) fora de −1…1: mx com os 12 bits em 4095
  const ruimMira = bom.slice(0); new Uint8Array(ruimMira)[O.CABECALHO + 6] = 0xff; new Uint8Array(ruimMira)[O.CABECALHO + 7] |= 0x0f;
  const invalidos = [ruimTipo, ruimTam, ruimBit, ruimK, ruimMira, new ArrayBuffer(3)].filter(x => O.lerPacote(x) !== null).length;
  linha('O1 formato: decodificar(codificar(e)) = a quantização do jogo (100 mil + extremos)', `${ruins} diferentes de ${casos.length}`, '0', ruins === 0);
  linha('O1 pacotes inválidos (tipo, tamanho, bit reservado, k > 16, mira fora) descartados', `${6 - invalidos} de 6`, '6 de 6', invalidos === 0 && O.lerPacote(bom) !== null);
}

/**
 * Entradas com os botões `lista` (uma por passo) por um pacote de verdade de A para B: lido (lerPacote), recebido
 * (receber: o remSeq de B chega ao fim) e decodificado com os mesmos botões. Devolve {lido, recebido, remSeq, prod, iguais}.
 */
function viajaPeloPacote(lista) {
  const A = O.criarSessao({ lado: 0, D: 4 }), B = O.criarSessao({ lado: 1, D: 4 });
  const ns = lista.map(bt => O.produzir(A, { x: 0.5, z: -0.25, botoes: bt }));
  const ab = O.pacote(A, 1000);
  const lido = O.lerPacote(ab) !== null, recebido = O.receber(B, ab, 1000);
  const iguais = ns.filter((n, i) => O.decodificar(B.rem.buf, n * O.BYTES).botoes === lista[i]).length;
  return { lido, recebido, remSeq: B.remSeq, prod: A.prod, iguais, n: lista.length };
}
// ------------------------------------------------------------------ O1c o CARRINHO pela rede (item 34)
{
  const r = viajaPeloPacote([BOTAO.CARRINHO, BOTAO.CARRINHO | BOTAO.CORRER, BOTAO.CARRINHO | BOTAO.DIVIDIDA, 0]);
  linha('O1c CARRINHO (bit 8) por um pacote de verdade: lido, recebido e decodificado igual',
    `lido ${r.lido}, recebido ${r.recebido}, remSeq ${r.remSeq}/${r.prod}, botões iguais ${r.iguais}/${r.n}`, 'sim, sim, tudo, tudo',
    r.lido && r.recebido && r.remSeq === r.prod && r.iguais === r.n);
}
// ------------------------------------------------------------------ O1d PARADINHA e PULINHO pela rede (o byte 5)
{
  const r = viajaPeloPacote([BOTAO.PULINHO, BOTAO.PARADINHA, BOTAO.PARADINHA | BOTAO.PULINHO | BOTAO.CHUTE, BOTAO.PULINHO | BOTAO.CARRINHO, 0]);
  linha('O1d PARADINHA e PULINHO (bits do byte 5) por um pacote de verdade: lido, recebido e decodificado igual',
    `lido ${r.lido}, recebido ${r.recebido}, remSeq ${r.remSeq}/${r.prod}, botões iguais ${r.iguais}/${r.n}`, 'sim, sim, tudo, tudo',
    r.lido && r.recebido && r.remSeq === r.prod && r.iguais === r.n);
}

// ------------------------------------------------------------------ dois aparelhos
function edicao(m, t, k) {
  // a tática (a escalação como está): sempre válida — a de base velha (o time mudou entre pedir e entrar) é recusada nos dois
  const T = m.times[t];
  return { tipo: 'editarTime', time: t, base: T.versao, formacao: T.formacao, vagas: { ...T.vagas }, substituicoes: [], tatica: { mentalidade: k % 3, pressao: (k + 1) % 3, largura: 1, linha: 1 + (k % 2) } };
}

/** Uma pessoa jogando: analógico e botões sorteados; às vezes o menu aberto (bit IA). */
function criarPessoa(sem, lado) {
  const r = gerador(sem * 13 + lado + 1);
  let e = { x: 0, z: 0, botoes: 0 }, dura = 0, menu = 0;
  // (o CARRINHO, item 34: o deslize roda igual nos dois aparelhos)
  const LISTA = [0, 0, 0, BOTAO.CORRER, BOTAO.PASSE, BOTAO.CHUTE, BOTAO.LANCAMENTO, BOTAO.ENFIADA, BOTAO.TROCAR, BOTAO.CONTER, BOTAO.DIVIDIDA, BOTAO.PRESSAO, BOTAO.CORRER | BOTAO.PASSE, BOTAO.CARRINHO];
  return () => {
    if (menu > 0) { menu--; return { x: 0, z: 0, botoes: 0, ia: true }; }
    if (r() < 0.0008) { menu = 120 + Math.floor(r() * 300); }
    if (dura-- <= 0) {
      const ang = r() * 2 * Math.PI, mag = r() < 0.2 ? 0 : 0.3 + 0.7 * r();
      // a mira pela tela (C6) fora da direção do analógico (até ±0,45 rad, pelo próprio ângulo: sem sortear de novo)
      const am = ang + ((Math.floor(ang * 1000) % 7) - 3) * 0.15;
      e = { x: Math.cos(ang) * mag, z: Math.sin(ang) * mag, mx: Math.cos(am) * mag, mz: Math.sin(am) * mag, botoes: LISTA[Math.floor(r() * LISTA.length)] };
      dura = 10 + Math.floor(r() * 50);
    }
    return e;
  };
}

/**
 * Roda uma rede. cfg: {nome, rede: opções da rede, qpsB, relogioB (fator), sem, ausencia: {de, ate} (ms) de B,
 * dessinc: passo, replays: true}. Devolve as medidas.
 */
function rodar(cfg) {
  const rede = criarRede({ semente: cfg.sem * 31, ...cfg.rede });
  const D = O.atrasoPorRtt(2 * ((cfg.rede.lat ?? 40) + (cfg.rede.var ?? 20)), cfg.qpsB === 30);
  const r = gerador(cfg.sem * 977);
  const mk = (lado, qps, fator) => ({
    lado, m: P.criarPartida({ semente: 300 + cfg.sem, humanos: [0, 1], humano: lado, minutosPorTempo: 2 }),
    s: O.criarSessao({ lado, D }), pessoa: criarPessoa(cfg.sem, lado), qps, fator,
    prox: 0, acum: 0, hashes: [], ent: [], acoes: new Map(), segura: null, edicoes: 0, paradasFora: 0, msSessao: 0, msPasso: 0, quadros: 0, bytes: 0,
    estados: [],
    // (item 42) o medidor do sinal da página, lendo a sessão de verdade: [ms, estado, barras, mediana, p95] a cada leitura
    med: typeof OPG.criarMedidorSinal === 'function' ? OPG.criarMedidorSinal() : null, sinais: [],
  });
  const A = mk(0, 60, 1), B = mk(1, cfg.qpsB ?? 60, cfg.relogioB ?? 1);
  const devs = [A, B];
  const fim = d => d.s.n >= PASSOS || d.m.partida.estado === 'fim';
  let viuAguardando = null, dessincA = null, dessincB = null;
  for (let ms = 0; !(fim(A) && fim(B)) && ms < PASSOS * PASSO_MS * 6; ms++) {
    rede.agora = ms;
    // (o degrau no relógio da rede, uma vez por ms: dentro do laço dos aparelhos ele só valia se um quadro caísse naquele ms
    // exato — a volta para 20 ms nunca acontecia, achado no O18b do item 42)
    if (cfg.degrau) { if (ms === cfg.degrau[0]) rede.definirLatencia(120); if (ms === cfg.degrau[1]) rede.definirLatencia(20); }
    for (const d of devs) {
      // o que chegou
      const tq = performance.now();
      for (const msg of rede.entregar(d.lado)) {
        if (msg.tipo === 'j') O.receber(d.s, msg.dado, ms);
        else if (msg.dado.tipo === 'acao') O.receberAcao(d.s, msg.dado.n, msg.dado.acao);
        else if (msg.dado.tipo === 'hash') O.receberHash(d.s, msg.dado.n, msg.dado.h);
      }
      d.msSessao += performance.now() - tq;
      const oculto = d === B && cfg.ausencia && ms >= cfg.ausencia.de && ms < cfg.ausencia.ate;
      if (oculto || ms < d.prox || fim(d)) continue;
      const dtq = 1000 / d.qps / d.fator;
      d.prox += dtq;
      d.quadros++;
      // "replay" local: o aparelho para sozinho (não roda passo nem produz entrada)
      if (cfg.replays && !d.segura && r() < 0.0006) d.segura = ms + 2000 + r() * 4000;
      if (d.segura && ms >= d.segura) d.segura = null;
      let quer = 0;
      if (!d.segura) { d.acum += dtq * d.fator; quer = O.passosDoQuadro(d.s, Math.min(5, Math.floor(d.acum / PASSO_MS)), ms); }
      let rodou = 0;
      const leitura = d.pessoa(); // uma leitura por quadro (a 30 qps, o 2º passo é a mesma leitura: `repete`)
      for (let i = 0; i < quer; i++) {
        const tp = performance.now();
        if (!O.podePassar(d.s)) { d.msSessao += performance.now() - tp; break; }
        const { e, acoes } = O.entradas(d.s);
        d.msSessao += performance.now() - tp;
        d.ent.push([d.s.n, e, acoes]);
        const tPasso = performance.now();
        O.passoOnline(d.m, e, acoes, FNS);
        const t1 = performance.now();
        d.msPasso += t1 - tPasso;
        O.passou(d.s);
        O.ajustarAtraso(d.s, d.qps === 30);
        const n = d.s.n - 1;
        if (n % O.HASH_CADA === 0) { const h = S.hashMundo(d.m); d.hashes.push([n, h]); O.registrarHash(d.s, n, h); rede.controle(d.lado, { tipo: 'hash', n, h }); }
        // dessincronia de propósito (O10): um bit trocado no mundo de B
        if (cfg.dessinc && d === B && n === cfg.dessinc) d.m.bola.p.x += 1e-9;
        // a minha entrada do passo n + D (e, às vezes, uma edição do meu time)
        let acao = null;
        if (r() < 0.0015 && d.m.partida.estado === 'jogo') { acao = edicao(d.m, d.lado, d.edicoes++); }
        const nProd = O.produzir(d.s, { ...leitura, repete: i > 0 }, acao);
        if (acao) { d.acoes.set(nProd, acao); rede.controle(d.lado, { tipo: 'acao', n: nProd, acao }); }
        d.msSessao += performance.now() - t1;
        rodou++;
      }
      d.acum -= rodou * PASSO_MS;
      // parado esperando o outro: o tempo parado NÃO é recuperado depois (correr para alcançar gasta a folga do atraso D e
      // vira outra parada logo em seguida); só a fração de um passo fica
      if (rodou < quer) d.acum = Math.min(d.acum, PASSO_MS / 2);
      // parada = o quadro sem passo nenhum (o jogo congela na tela); a 30 qps, rodar 1 dos 2 passos não congela nada
      const parado = quer > 0 && rodou === 0;
      O.marcarParado(d.s, parado, ms);
      const outro = devs.find(x => x !== d);
      if (outro.segura) outro.fimSegura = ms;
      const depoisDoOutro = outro.fimSegura != null && ms - outro.fimSegura < 3000;
      if (parado && !outro.segura && !depoisDoOutro && d.s.paradoDesde === ms && !(cfg.ausencia && ms >= cfg.ausencia.de && ms < cfg.ausencia.ate + 3000)) d.paradasFora++;
      const tp = performance.now();
      const ab = O.pacote(d.s, ms, d.qps === 30 ? O.E_30QPS : 0);
      d.bytes += ab.byteLength + 90;
      rede.jogo(d.lado, ab);
      const est = O.estadoConexao(d.s, ms);
      d.msSessao += performance.now() - tp;
      // (a conexão que a página dá ao sinal: a falta de pacote — conexaoDoSinal —, nunca o "parado" do online.js)
      if (d.med && d.med.ler(ms, d.s.rtts, d.s.recebidos, typeof OPG.conexaoDoSinal === 'function' ? OPG.conexaoDoSinal(est.semPacoteMs, false) : est.estado)) d.sinais.push([ms, d.med.sinal.estado, d.med.sinal.barras, d.med.leitura?.mediana ?? null, d.med.leitura?.p95 ?? null]);
      if (d === A && cfg.ausencia && est.estado === 'aguardando' && viuAguardando == null && ms >= cfg.ausencia.de) viuAguardando = ms - cfg.ausencia.de;
      if (d.s.dessinc && d === A && dessincA == null) dessincA = d.s.n;
      if (d.s.dessinc && d === B && dessincB == null) dessincB = d.s.n;
    }
  }
  // a REFERÊNCIA: as mesmas entradas (as que cada um produziu), sem rede
  const ref = P.criarPartida({ semente: 300 + cfg.sem, humanos: [0, 1], humano: 0, minutosPorTempo: 2 });
  const nMax = Math.min(A.s.n, B.s.n);
  const refHash = new Map();
  for (let n = 0; n < nMax; n++) {
    const e0 = O.decodificar(A.s.loc.buf, n * O.BYTES), e1 = O.decodificar(B.s.loc.buf, n * O.BYTES);
    const ac = [];
    if (e0.acao && A.acoes.get(n)) ac.push(A.acoes.get(n));
    if (e1.acao && B.acoes.get(n)) ac.push(B.acoes.get(n));
    O.passoOnline(ref, { 0: e0, 1: e1 }, ac.length ? ac : null, FNS);
    if (n % O.HASH_CADA === 0) refHash.set(n, S.hashMundo(ref));
  }
  let difs = 0, comparados = 0;
  for (const d of devs) for (const [n, h] of d.hashes) { if (!refHash.has(n)) continue; comparados++; if (refHash.get(n) !== h) difs++; }
  const segJogo = nMax / 60;
  const edic = [A.edicoes, B.edicoes];
  const aplic = ref.times[0].versao + ref.times[1].versao;
  if (process.env.DIAG) console.log('DIAG', cfg.nome, 'D', D, '→', A.s.D, B.s.D, 'freios', A.s.freios, B.s.freios, 'vant', A.s.vantagem?.toFixed(2), B.s.vantagem?.toFixed(2), 'rtt', A.s.rtt?.toFixed(0), B.s.rtt?.toFixed(0), 'paradasTot', A.s.paradas, B.s.paradas, 'fora', A.paradasFora, B.paradasFora);
  return { cfg, D, Df: [A.s.D, B.s.D], nA: A.s.n, nB: B.s.n, difs, comparados, paradas: [A.paradasFora, B.paradasFora], segJogo, viuAguardando, dessincA, dessincB,
    dessincEm: cfg.dessinc, msPorQuadro: (A.msSessao + B.msSessao) / (A.quadros + B.quadros), fracPasso: (A.msSessao + B.msSessao) / Math.max(1e-9, A.msPasso + B.msPasso), kbs: A.bytes / 1024 / (A.quadros / A.qps),
    edic, aplic, rtt: A.s.rtt, descartados: A.s.descartados + B.s.descartados, perdidos: rede.perdidos, enviados: rede.enviados,
    sinais: [A.sinais, B.sinais], comMedidor: !!A.med };
}

const REDES = [
  { nome: '15±10 ms', rede: { lat: 15, var: 10 }, sem: 1, replays: true },
  { nome: '40±20 ms, 2% de perda', rede: { lat: 40, var: 20, perda: 0.02 }, sem: 2, replays: true },
  { nome: '80±40 ms, 5% de perda', rede: { lat: 80, var: 40, perda: 0.05 }, sem: 3, replays: true },
  { nome: '40±20 ms, B a 30 qps e relógio de B 0,5% mais rápido', rede: { lat: 40, var: 20, perda: 0.01 }, sem: 4, qpsB: 30, relogioB: 1.005, replays: true },
  { nome: '40±20 ms, 10% duplicados, degrau 20→120→20 ms, rajada de 300 ms', rede: { lat: 20, var: 20, dup: 0.1, rajada: { de: 20000, ate: 20300 } }, sem: 5, degrau: [15000, 30000], replays: true },
];
const res = REDES.map(rodar);
for (const x of res) {
  linha(`O2 o mesmo jogo nos dois = a referência — ${x.cfg.nome} (D ${x.D} → ${x.Df.join('/')})`, `${x.difs} diferentes de ${x.comparados} hashes; ${x.nA}/${x.nB} passos`, '0 e ≥ 30 hashes', x.difs === 0 && x.comparados >= 30);
  const por10 = (x.paradas[0] + x.paradas[1]) / 2 / (x.segJogo / 10);
  if (!x.cfg.degrau) linha(`O3 paradas fora dos replays — ${x.cfg.nome}`, `${x.paradas.join(' / ')} em ${x.segJogo.toFixed(0)} s (${por10.toFixed(2)} a cada 10 s)`, '≤ 1 a cada 10 s', por10 <= 1);
  linha(`O7 edições do time entraram nos dois — ${x.cfg.nome}`, `pedidas ${x.edic.join(' + ')}, aplicadas ${x.aplic}`, '≥ 1 aplicada e hash igual (O2)', x.difs === 0 && x.aplic >= 1);
}
// O7 ação de time trocado: recusada
{
  const s = O.criarSessao({ lado: 0, D: 4 });
  const okOutro = O.receberAcao(s, 10, { tipo: 'editarTime', time: 1 });
  const okMeu = O.receberAcao(s, 10, { tipo: 'editarTime', time: 0 });
  linha('O7 ação do time trocado recusada (a do outro aceita)', `outro ${okOutro} · meu time ${okMeu}`, 'true · false', okOutro === true && okMeu === false);
}
// O9 ausência
let xAusencia = null;
{
  const x = xAusencia = rodar({ nome: 'ausência', rede: { lat: 30, var: 10 }, sem: 6, ausencia: { de: 10000, ate: 30000 } });
  linha('O9 B some 20 s: A mostra "aguardando" e o jogo segue igual depois', `aguardando em ${x.viuAguardando == null ? '—' : (x.viuAguardando / 1000).toFixed(2) + ' s'}; ${x.difs} diferentes de ${x.comparados}; ${x.nA}/${x.nB} passos`, '≤ 5,5 s e 0 diferentes', x.viuAguardando != null && x.viuAguardando <= 5500 && x.difs === 0 && x.comparados >= 30);
}
// O10 dessincronia
{
  const x = rodar({ nome: 'dessincronia', rede: { lat: 30, var: 10 }, sem: 7, dessinc: 1200 });
  const okA = x.dessincA != null && x.dessincA - x.dessincEm <= 2 * O.HASH_CADA + 30, okB = x.dessincB != null && x.dessincB - x.dessincEm <= 2 * O.HASH_CADA + 30;
  linha('O10 um bit trocado no mundo de B no passo 1200: os dois acusam', `A no passo ${x.dessincA ?? '—'} · B no ${x.dessincB ?? '—'}`, `≤ ${1200 + 2 * O.HASH_CADA + 30}`, okA && okB);
}
// O12 custo e banda
{
  // o custo da sessão relativo ao PASSO do jogo na mesma máquina (mediana das redes): a máquina compartilhada do CI é ~2×
  // mais lenta que a daqui e o limite em µs fixos (50) caía fora por ruído (50,7 e 51,7 µs em duas publicações)
  const med = v => v.slice().sort((a, b) => a - b)[v.length >> 1];
  const ms = med(res.map(x => x.msPorQuadro)), frac = med(res.map(x => x.fracPasso)), kbs = Math.max(...res.map(x => x.kbs));
  linha('O12 a sessão (sem o passo) por quadro, mediana das redes', `${(ms * 1000).toFixed(1)} µs = ${(frac * 100).toFixed(1)}% do passo`, '≤ 12% do passo', frac <= 0.12);
  linha('O12 banda por sentido (com ~90 B de cabeçalho do WebRTC por pacote)', `${kbs.toFixed(1)} KB/s`, '≤ 15 KB/s', kbs <= 15);
}

// O13 e O14 (item 30): a parte pura da página do online (online-pagina.js carrega em Node: o DOM só em criarPaginaOnline)
{
  const OP = await imp('online-pagina.js');
  const f = OP.substOnline;
  // [lado, a regra local, o `subst` da mensagem do anfitrião (undefined = ainda não chegou), o esperado]
  const casos = [
    [0, true, undefined, true], [0, false, true, false], [0, true, false, true],
    [1, true, undefined, false], [1, false, true, true], [1, true, false, false], [1, false, false, false], [1, true, 'sim', false],
  ];
  const erradas = typeof f === 'function' ? casos.filter(([l, m, d, ok]) => f(l, m, d) !== ok).map(c => c.slice(0, 3).join('/')) : ['sem a função'];
  const bit = OP.E_CENA;
  const outros = O.E_30QPS | O.E_MENU | O.E_ESCONDIDA | OP.E_TELA | OP.E_PRONTO | OP.E_PREJOGO;
  const bitLivre = Number.isInteger(bit) && bit > 0 && bit < 256 && (bit & (bit - 1)) === 0 && !(bit & outros);
  const fase = typeof OP.faseDoEstado === 'function' && bitLivre ? OP.faseDoEstado(bit | O.E_30QPS | O.E_MENU) : null;
  linha('O13 a cena de substituição no online: a escolha do anfitrião nos dois aparelhos (convidado sem a mensagem = só a faixa); E_CENA um bit livre, na fase do jogo',
    `${casos.length - (typeof f === 'function' ? erradas.length : casos.length)}/${casos.length} casos certos${erradas.length ? ` (erradas: ${erradas.join(', ')})` : ''}; E_CENA ${bit ?? '—'} ${bitLivre ? 'livre' : 'NÃO livre'}, fase ${fase ?? '—'}`,
    `${casos.length}/${casos.length}; livre; fase 3`, typeof f === 'function' && !erradas.length && bitLivre && fase === 3);

  const t = OP.textoEspera;
  const b = { nomeOutro: 'Bia', faseRemota: 3, estadoRemoto: 0, ultimoPacote: 1000, semPacoteMs: 120 };
  const ec = Number.isInteger(bit) ? bit : 0;
  // [o, longa (a espera já passou de AGUARDANDO_MS), o texto esperado]
  const casosT = [
    [{ ...b, estadoRemoto: ec | O.E_30QPS }, true, /^Bia ainda está vendo a cena\.$/],
    [{ ...b, estadoRemoto: ec }, false, /^Bia ainda está vendo a cena\.$/],
    [b, true, /^Bia ainda não voltou ao jogo\.$/],
    [b, false, /^$/],
    [{ ...b, faseRemota: 2 }, true, /^Bia ainda está no pré-jogo\.$/],
    [{ ...b, faseRemota: 1, estadoRemoto: ec }, false, /^Bia ainda está antes do jogo\.$/],
    [{ ...b, semPacoteMs: O.AGUARDANDO_MS, estadoRemoto: ec }, true, /^A conexão parou\. Se não voltar, vocês podem encerrar\.$/],
    [{ ...b, ultimoPacote: null, faseRemota: -1 }, true, /^O outro aparelho ainda está abrindo a partida\.$/],
    [{ ...b, ultimoPacote: null, faseRemota: -1 }, false, /^$/],
  ];
  const errT = typeof t === 'function' ? casosT.filter(([o, longa, re]) => !re.test(t(o, longa) ?? '')).map(([o, longa]) => `"${t(o, longa)}"`) : ['sem a função'];
  const comPacote = typeof t === 'function' ? casosT.filter(([o]) => o.ultimoPacote != null && o.semPacoteMs < O.AGUARDANDO_MS).filter(([o, longa]) => /conexão parou/i.test(t(o, longa) ?? '')).length : -1;
  linha('O14 o texto da espera: com os pacotes do outro chegando nunca "A conexão parou" (a cena dele, antes do jogo, pré-jogo, "não voltou"); sem pacote há 5 s, "A conexão parou"',
    `${casosT.length - (typeof t === 'function' ? errT.length : casosT.length)}/${casosT.length} casos certos${errT.length ? ` (erradas: ${errT.slice(0, 3).join(', ')})` : ''}; "conexão parou" com pacotes ${comPacote < 0 ? '—' : comPacote}`,
    `${casosT.length}/${casosT.length}; 0`, typeof t === 'function' && !errT.length && comPacote === 0);

  // O15 (revisão do item 30): a marca pela sequência de quadros de quem vê a cena [cena no quadro (começo ou fim), passos
  // rodados] e o aviso de quem espera no quadro em que a entrada chega
  const mc = OP.marcaCena, cq = OP.conexaoNoQuadro;
  let errM = ['sem a função'];
  if (typeof mc === 'function') {
    // a cena por 3 quadros; o quadro em que ela acaba (cena no começo dele, 0 passo); 1 quadro sem passo; o 1º com passo; depois
    const seq = [[false, 2, false], [true, 0, true], [true, 0, true], [true, 0, true], [false, 0, true], [false, 2, false], [false, 1, false],
      // uma cena que começa depois de um passo no mesmo quadro (o evento do passo abre a cena: cena no fim)
      [true, 1, true], [false, 0, true], [false, 3, false]];
    let pend = false;
    errM = [];
    seq.forEach(([cena, rodou, ok], i) => { pend = mc(pend, cena, rodou); if (pend !== ok) errM.push(`q${i}`); });
  }
  let errC = ['sem a função'];
  if (typeof cq === 'function') {
    const A = O.AGUARDANDO_MS, I = O.INSTAVEL_MS;
    // [c, pode, estado esperado, parado esperado]
    const cc = [
      [{ estado: 'aguardando', paradoMs: A + 4000, semPacoteMs: 120 }, true, 'ok', 0],
      [{ estado: 'aguardando', paradoMs: A + 4000, semPacoteMs: I + 10 }, true, 'instavel', 0],
      [{ estado: 'aguardando', paradoMs: A + 4000, semPacoteMs: A + 10 }, true, 'aguardando', 0],
      [{ estado: 'aguardando', paradoMs: A + 4000, semPacoteMs: 120 }, false, 'aguardando', A + 4000],
      [{ estado: 'ok', paradoMs: 1200, semPacoteMs: 120 }, false, 'ok', 1200],
      [{ estado: 'ok', paradoMs: 0, semPacoteMs: 120 }, true, 'ok', 0],
    ];
    errC = cc.filter(([c, pode, e, p]) => { const r = cq(c, pode); return r.estado !== e || r.paradoMs !== p; }).map((_, i) => `c${i}`);
    // e o texto: a espera da cena acabando — o pacote novo SEM a marca e a entrada já aqui — não mostra aviso nenhum
    const r = cq({ estado: 'aguardando', paradoMs: A + 4000, semPacoteMs: 80 }, true);
    if (r.estado === 'aguardando' || r.paradoMs >= 900) errC.push('aviso');
  }
  linha('O15 a marca E_CENA até o 1º passo depois da cena; com a entrada do outro já chegada a espera acaba no mesmo quadro (sem piscar "ainda não voltou ao jogo")',
    `marca ${errM.length ? `errada (${errM.join(', ')})` : 'certa nos 10 quadros'}; espera ${errC.length ? `errada (${errC.join(', ')})` : 'certa nos 6 casos + o fim'}`,
    '0 errados', !errM.length && !errC.length);
}

// O16 (o par do Modo Leilão, PR 5 do Leilão): o bit E_SIMULAR ("Simular partida" na tela antes do jogo) é livre — não se confunde com
// os bits do online.js, com as fases da tela nem com o E_CENA — e não muda a fase (tela 0, pronto 1)
{
  const OP = await imp('online-pagina.js');
  const bit = OP.E_SIMULAR;
  const outros = O.E_30QPS | O.E_MENU | O.E_ESCONDIDA | OP.E_TELA | OP.E_PRONTO | OP.E_PREJOGO | OP.E_CENA;
  const livre = Number.isInteger(bit) && bit > 0 && bit < 256 && (bit & (bit - 1)) === 0 && !(bit & outros);
  const f0 = livre ? OP.faseDoEstado(OP.E_TELA | bit) : null, f1 = livre ? OP.faseDoEstado(OP.E_TELA | OP.E_PRONTO | bit | O.E_MENU) : null;
  linha('O16 o bit E_SIMULAR do par do Leilão: livre (fora dos bits do online.js, das fases e do E_CENA) e a fase da tela igual',
    `E_SIMULAR ${bit ?? '—'} ${livre ? 'livre' : 'NÃO livre'}; fase tela ${f0 ?? '—'}, pronto ${f1 ?? '—'}`, 'livre; 0 e 1', livre && f0 === 0 && f1 === 1);
}

// O17 (a revisão do PR 5 do Leilão, M3 e L1): o motivo do W.O. separado (online-pagina.js woDe, puro) — o abandono ("Sair da
// partida") é 'saiu' e, depois do apito, nada (o placar de verdade vale); a ligação fechada é 'caiu' (antes, 'saiu' também: o par do
// Leilão dava o W.O. a quem ficou numa queda de rede) e 90 s sem pacote, 'sumiu'; no par (quedaSimula) os textos da queda dizem que a
// partida vai ser simulada; no Online 3D da sala, os de sempre (o W.O.)
{
  const OP = await imp('online-pagina.js');
  const tem = typeof OP.woDe === 'function' && typeof OP.textosQueda === 'function';
  const m = tem ? [OP.woDe('abandono'), OP.woDe('abandono', { fim: true }), OP.woDe('fechado'), OP.woDe('sumiu'), OP.woDe('outro')] : [];
  const tPar = tem ? OP.textosQueda(true, 'Bia') : [], tSala = tem ? OP.textosQueda(false, 'Bia') : [];
  linha('O17 o motivo do W.O. do online: abandono = saiu (depois do apito, nada); a ligação fechada = caiu; 90 s = sumiu; os textos da queda no par (simulada) e na sala (W.O.)',
    tem ? `${m.map(x => x ?? 'nada').join(', ')}; par "${tPar.slice(0, 2).join(' ')}"; sala "${tSala.slice(0, 2).join(' ')}"` : 'sem woDe/textosQueda',
    'saiu, nada, caiu, sumiu, nada; simulada; W.O.',
    tem && m.join() === 'saiu,,caiu,sumiu,' && /simulada/.test(tPar[1]) && /simular/.test(tPar[2]) && /W\.O\./.test(tSala[1]) && /W\.O\./.test(tSala[2]) && /caiu/.test(tPar[0]));
}

// ------------------------------------------------------------------ R (item 44): a volta depois de recarregar a página
// (os itens R e não O18+: a frente do sinal, do convite e da pausa do online — itens 42, 43 e 98 — usa O18 e O19)
await blocoVolta();

/**
 * R (item 44; contrato "Online 1×1", parte "A volta depois de recarregar"): um aparelho CAI no meio da partida (a página
 * recarregada: o mundo e a sessão somem, as mensagens para ele se perdem) e um aparelho NOVO volta no lugar dele, com um mundo
 * recriado do pedido (a mesma semente) e uma sessão nova. Ele pede o log ('retomar', pelo canal confiável), quem ficou responde
 * com o log (online.js logDaSessao → logParaTexto), o novo refaz os passos SEM desenhar (retomarSessao → passoOnline … →
 * completarVolta), avisa ('retomado') e o jogo segue. Confere:
 *  R1 o log pelo texto: logDoTexto(logParaTexto(log)) = o log (entradas sorteadas e repetidas, ações, hashes) e os logs ruins
 *     recusados (lado errado, bit reservado, tamanho, ação do time trocado, hash fora do marco, base64 e contagem quebrados);
 *  R2 o MESMO jogo depois da volta, em 6 quedas: o hash de quem ficou e o do aparelho novo (os passos refeitos e os jogados
 *     depois) a cada 60 passos = o de uma REFERÊNCIA que roda as entradas e as ações que quem ficou rodou — 0 diferentes, sem
 *     dessincronia, a partida segue até o fim do teste: (a) 15±10 ms; (b) 40±20 ms, 2% de perda e os últimos 150 ms de pacotes
 *     do aparelho que caiu chegando DEPOIS do log (sem o esperaVolta do online.js eles gravariam entradas que o novo produz de
 *     novo); (c) quem fica num replay local na hora da queda (ele tem entradas do outro à frente do passo dele); (d) edições do
 *     time e uma ação do que cai marcada para um passo que ainda não rodou; (e) duas quedas; (f) cai o ANFITRIÃO (lado 0);
 *  R3 dessincronia: um hash trocado no log — o aparelho novo acusa ao refazer o passo daquele marco;
 *  R4 o tamanho do log de uma partida de 2 × 10 min (a mais longa: ~75 mil passos por lado) pela rede: com a pessoa do teste e
 *     com o analógico mudando a cada passo (o pior caso), e o custo do passo refeito;
 *  R5 os avisos da volta (online-pagina.js, puros): a queda com a contagem de 90 s sem W.O., o outro voltando com o andamento e
 *     o texto de quem volta.
 */
async function blocoVolta() {
  const fns = ['logDaSessao', 'logValido', 'retomarSessao', 'completarVolta', 'outroVoltou', 'logParaTexto', 'logDoTexto'];
  const falta = fns.filter(f => typeof O[f] !== 'function');
  if (falta.length) {
    linha('R1–R4 a volta depois de recarregar (item 44): o log no online.js', `sem ${falta.join(', ')}`, 'as funções do log', false);
    return;
  }
  // ---------------------------------------------------------------- R1 o log pelo texto e os logs ruins
  {
    const r = gerador(44);
    const s = O.criarSessao({ lado: 0, D: 4 }), t = O.criarSessao({ lado: 1, D: 4 });
    let e = { x: 0, z: 0, botoes: 0 };
    for (let i = 0; i < 5000; i++) {
      if (r() < 0.1) e = { x: r() * 2 - 1, z: r() * 2 - 1, mx: r() < 0.5 ? r() * 2 - 1 : null, mz: r() * 2 - 1, botoes: Math.floor(r() * 0x8000) | (r() < 0.05 ? BOTAO.PULINHO : 0), ia: r() < 0.1 };
      const acao = i === 700 ? { tipo: 'editarTime', time: 0, base: 1 } : null;
      O.produzir(s, { ...e, repete: r() < 0.3 }, acao);
      O.produzir(t, e);
    }
    // as entradas de t chegam em s em ordem até ~2900 e um pacote depois de um BURACO (o protocolo não faz buraco — cada pacote
    // começa no que o outro confirmou —, mas o log não confia: o que está além do remSeq é esquecido)
    for (let k = 0; k < 180; k++) { t.ackDoOutro = s.remSeq; O.receber(s, O.pacote(t, k), k); }
    const remAntes = s.remSeq;
    t.ackDoOutro = s.remSeq + 5; O.receber(s, O.pacote(t, 999), 999);
    const buraco = s.rem.tem[remAntes + 6] === 1 && s.remSeq === remAntes;
    for (let n = 0; n < 1200; n++) { s.n = n; if (O.podePassar(s)) O.passou(s); }
    O.registrarHash(s, 60, 123456); O.registrarHash(s, 120, 0xffffffff);
    const log = O.logDaSessao(s), txt = JSON.parse(JSON.stringify(O.logParaTexto(log))), de = O.logDoTexto(txt);
    const igual = !!de && de.loc.length === log.loc.length && de.loc.every((v, i) => v === log.loc[i]) && de.rem.every((v, i) => v === log.rem[i])
      && JSON.stringify(de.acoes) === JSON.stringify(log.acoes) && JSON.stringify(de.hashes) === JSON.stringify(log.hashes) && de.n === log.n && de.D === log.D;
    const ok1 = igual && O.logValido(de, 1) && !O.logValido(de, 0) && buraco && log.rem.length / O.BYTES === remAntes && s.rem.tem[remAntes + 6] === 0
      && s.esperaVolta === true && log.acoes.some(([n, tm]) => n === 704 && tm === 0);
    // os ruins
    const ruim = f => { const x = { ...de, loc: de.loc.slice(), rem: de.rem.slice(), acoes: de.acoes.map(a => a.slice()), hashes: de.hashes.map(h => h.slice()) }; f(x); return O.logValido(x, 1); };
    const ruins = [
      ruim(x => { x.lado = 1; }), ruim(x => { x.loc[5] = 0x80; }), ruim(x => { x.rem = x.rem.slice(0, x.rem.length - 1); }),
      ruim(x => { x.acoes.push([10, 0, { tipo: 'editarTime', time: 1 }]); }), ruim(x => { x.hashes.push([61, 5]); }),
      ruim(x => { x.v = 2; }), ruim(x => { x.D = 40; }), ruim(x => { x.acoes.push([x.loc.length, 0, { time: 0 }]); }),
    ].filter(Boolean).length;
    const quebrados = [O.logDoTexto({ ...txt, loc: txt.loc.slice(0, -4) }), O.logDoTexto({ ...txt, nLoc: txt.nLoc + 1 }), O.logDoTexto({ ...txt, rem: '!!!!' }), O.logDoTexto(null)].filter(Boolean).length;
    linha('R1 o log da volta pelo texto: igual ida e volta (entradas, ações, hashes), só as entradas confirmadas do outro (o que veio depois de um buraco é esquecido), e 12 logs ruins recusados',
      `igual ${igual}, válido para o lado certo e sem o depois do buraco ${ok1}; ruins aceitos ${ruins}/8, quebrados lidos ${quebrados}/4; ${JSON.stringify(txt).length} caracteres`,
      'sim, sim; 0/8, 0/4', ok1 && ruins === 0 && quebrados === 0);
  }

  // ---------------------------------------------------------------- R2 cai e volta: o mesmo jogo
  function rodarVolta(cfg) {
    const rede = criarRede({ semente: cfg.sem * 31, ...cfg.rede });
    const D = O.atrasoPorRtt(2 * ((cfg.rede.lat ?? 40) + (cfg.rede.var ?? 20)));
    const r = gerador(cfg.sem * 977);
    const SEM = 400 + cfg.sem, Q = cfg.quem ?? 1;
    let geracao = 0;
    const mk = (lado, volta) => ({
      lado, m: P.criarPartida({ semente: SEM, humanos: [0, 1], humano: lado, minutosPorTempo: 2 }), s: O.criarSessao({ lado, D }),
      pessoa: criarPessoa(cfg.sem + 10 * geracao++, lado), prox: rede.agora, acum: 0, hashes: new Map(), vivo: true, edicoes: 0,
      volta: volta ? { id: `v${geracao}`, pedido: -1e9, ok: false } : null, logs: new Map(), refeitos: 0, msRefazer: 0, segura: null, acaoForcada: false,
    });
    const devs = [mk(0), mk(1)];
    const quedas = cfg.quedas.map(q => ({ ...q }));
    let segurados = null, voltas = 0, refeitosTot = 0, msRef = 0, dessincs = 0, pedidos = 0, logsMandados = 0;
    const fim = d => d.s.n >= PASSOS;
    for (let ms = 0; ms < PASSOS * PASSO_MS * 4 && !(devs.every(d => d.vivo && !d.volta?.pendente && fim(d))); ms++) {
      rede.agora = ms;
      // a queda: o aparelho Q some (o mundo e a sessão); o que estava a caminho dele se perde
      const q = quedas[0];
      if (q && ms === q.em) { devs[Q].vivo = false; devs[Q].voltaEm = ms + q.fora; quedas.shift(); }
      if (!devs[Q].vivo && ms === devs[Q].voltaEm) { devs[Q] = mk(Q, true); voltas++; }
      for (const d of devs) {
        const chegou = rede.entregar(d.lado);
        if (!d.vivo) continue;
        for (const msg of chegou) {
          if (msg.tipo === 'j') { O.receber(d.s, msg.dado, ms); continue; }
          const c = msg.dado;
          if (c.tipo === 'acao') O.receberAcao(d.s, c.n, c.acao);
          else if (c.tipo === 'hash') O.receberHash(d.s, c.n, c.h);
          else if (c.tipo === 'retomar' && c.lado === 1 - d.lado) {
            // quem ficou: o MESMO log para o mesmo pedido (o pedido repetido não esquece de novo o que o novo já mandou)
            let lg = d.logs.get(c.id);
            if (!lg) { lg = O.logParaTexto(O.logDaSessao(d.s)); d.logs.set(c.id, lg); logsMandados++; }
            rede.controle(d.lado, { tipo: 'log', para: c.id, log: lg });
            // (b) os pacotes do aparelho velho que estavam presos no caminho chegam DEPOIS do log
            if (segurados) { for (const ab of segurados) rede.jogo(Q, ab); segurados = null; }
          } else if (c.tipo === 'log' && d.volta && !d.volta.ok && c.para === d.volta.id) {
            const t1 = performance.now();
            if (!O.retomarSessao(d.s, O.logDoTexto(c.log))) continue;
            while (O.podePassar(d.s)) {
              const { e, acoes } = O.entradas(d.s);
              O.passoOnline(d.m, e, acoes, FNS);
              O.passou(d.s);
              const n = d.s.n - 1;
              if (n % O.HASH_CADA === 0) { const h = S.hashMundo(d.m); d.hashes.set(n, h); O.registrarHash(d.s, n, h); }
              d.refeitos++;
            }
            refeitosTot += d.refeitos; msRef += performance.now() - t1;
            O.completarVolta(d.s);
            for (const [n, h] of d.s.hashesLoc) rede.controle(d.lado, { tipo: 'hash', n, h });
            rede.controle(d.lado, { tipo: 'retomado', n: d.s.n });
            d.volta.ok = true; d.prox = ms; d.acum = 0;
          } else if (c.tipo === 'retomado') O.outroVoltou(d.s);
        }
        // o aparelho novo pedindo o log (a cada 1 s até chegar: no navegador a 1ª mensagem pode se perder antes do outro ouvir)
        if (d.volta && !d.volta.ok) {
          if (ms - d.volta.pedido >= 1000) { d.volta.pedido = ms; pedidos++; rede.controle(d.lado, { tipo: 'retomar', lado: d.lado, id: d.volta.id }); }
          continue;
        }
        if (ms < d.prox || fim(d)) continue;
        d.prox += PASSO_MS;
        // (c) o "replay" local de quem fica, na hora da queda
        if (cfg.replay && d.lado !== Q && ms === cfg.replay[0]) d.segura = cfg.replay[1];
        if (d.segura != null && ms >= d.segura) d.segura = null;
        let quer = 0;
        if (d.segura == null) { d.acum += PASSO_MS; quer = O.passosDoQuadro(d.s, Math.min(5, Math.floor(d.acum / PASSO_MS)), ms); }
        let rodou = 0;
        const leitura = d.pessoa();
        for (let i = 0; i < quer; i++) {
          if (!O.podePassar(d.s)) break;
          const { e, acoes } = O.entradas(d.s);
          O.passoOnline(d.m, e, acoes, FNS);
          O.passou(d.s);
          O.ajustarAtraso(d.s, false);
          const n = d.s.n - 1;
          if (n % O.HASH_CADA === 0) { const h = S.hashMundo(d.m); d.hashes.set(n, h); O.registrarHash(d.s, n, h); rede.controle(d.lado, { tipo: 'hash', n, h }); }
          let acao = null;
          // (d) edições dos dois lados e uma ação do que cai, marcada para um passo que ainda não rodou quando ele cai
          const qa = cfg.acaoAntes && d.lado === Q && !d.acaoForcada && quedas[0] && ms >= quedas[0].em - 100;
          if ((qa || r() < (cfg.edicoes ?? 0.0015)) && d.m.partida.estado === 'jogo') { acao = edicao(d.m, d.lado, d.edicoes++); if (qa) d.acaoForcada = true; }
          const nProd = O.produzir(d.s, { ...leitura, repete: i > 0 }, acao);
          if (acao) rede.controle(d.lado, { tipo: 'acao', n: nProd, acao });
          rodou++;
        }
        d.acum -= rodou * PASSO_MS;
        if (rodou < quer) d.acum = Math.min(d.acum, PASSO_MS / 2);
        O.marcarParado(d.s, quer > 0 && rodou === 0, ms);
        const ab = O.pacote(d.s, ms, 0);
        // (b) os últimos 150 ms do aparelho que vai cair ficam presos no caminho (chegam depois do log)
        if (cfg.velhosDepois && d.lado === Q && quedas[0] && ms >= quedas[0].em - 150 && ms < quedas[0].em) (segurados ??= []).push(ab);
        else rede.jogo(d.lado, ab);
        if (d.s.dessinc) dessincs++;
      }
    }
    // a REFERÊNCIA: o que quem ficou rodou (as entradas dele e as do outro, e as ações dele)
    const V = devs[1 - Q], N = devs[Q];
    const ref = P.criarPartida({ semente: SEM, humanos: [0, 1], humano: 0, minutosPorTempo: 2 });
    const nMax = Math.min(V.s.n, N.s.n), refHash = new Map();
    const acoesV = new Map();
    for (const [n, t, a] of V.s.feitas) { if (!acoesV.has(n)) acoesV.set(n, []); acoesV.get(n).push(a); }
    for (let n = 0; n < nMax; n++) {
      const eV = O.decodificar(V.s.loc.buf, n * O.BYTES), eO = O.decodificar(V.s.rem.buf, n * O.BYTES);
      O.passoOnline(ref, V.lado === 0 ? { 0: eV, 1: eO } : { 0: eO, 1: eV }, acoesV.get(n) ?? null, FNS);
      if (n % O.HASH_CADA === 0) refHash.set(n, S.hashMundo(ref));
    }
    let difs = 0, comp = 0;
    for (const d of [V, N]) for (const [n, h] of d.hashes) { if (!refHash.has(n)) continue; comp++; if (refHash.get(n) !== h) difs++; }
    return { cfg, nV: V.s.n, nN: N.s.n, difs, comp, voltas, refeitos: refeitosTot, msRef, dessincs: dessincs + (V.s.dessinc ? 1 : 0) + (N.s.dessinc ? 1 : 0),
      pedidos, logsMandados, descartadosV: V.s.descartados, acoes: V.s.feitas.length, depois: N.s.n - N.refeitos };
  }
  const QUEDAS = [
    { nome: '(a) 15±10 ms, B cai aos 25 s e volta 4 s depois', rede: { lat: 15, var: 10 }, sem: 11, quedas: [{ em: 25000, fora: 4000 }] },
    { nome: '(b) 40±20 ms, 2% de perda, os últimos 150 ms de B chegam DEPOIS do log', rede: { lat: 40, var: 20, perda: 0.02 }, sem: 12, quedas: [{ em: 38000, fora: 3000 }], velhosDepois: true },
    { nome: '(c) A num replay local (3 s) que começa 1 s antes de B cair', rede: { lat: 30, var: 10 }, sem: 13, quedas: [{ em: 30000, fora: 2500 }], replay: [29000, 32000] },
    { nome: '(d) edições dos dois e uma ação de B para um passo que ainda não rodou', rede: { lat: 30, var: 10 }, sem: 14, quedas: [{ em: 33000, fora: 3000 }], edicoes: 0.004, acaoAntes: true },
    { nome: '(e) B cai duas vezes (aos 15 s e aos 42 s)', rede: { lat: 30, var: 15, perda: 0.01 }, sem: 15, quedas: [{ em: 15000, fora: 3000 }, { em: 42000, fora: 5000 }] },
    { nome: '(f) cai o ANFITRIÃO (lado 0) aos 28 s', rede: { lat: 30, var: 10 }, sem: 16, quem: 0, quedas: [{ em: 28000, fora: 3500 }] },
  ];
  for (const cfg of QUEDAS) {
    const x = rodarVolta(cfg);
    const nq = cfg.quedas.length;
    linha(`R2 cai e volta com o log: o MESMO jogo — ${cfg.nome}`,
      `${x.difs} diferentes de ${x.comp} hashes; ${x.voltas}/${nq} voltas, ${x.refeitos} passos refeitos, ${x.depois} jogados depois; passos ${x.nV}/${x.nN}; dessincronia ${x.dessincs}; ${x.acoes} ações`,
      `0 e ≥ 40 hashes; ${nq} volta(s); até ${PASSOS}`,
      x.difs === 0 && x.comp >= 40 && x.voltas === nq && x.refeitos > 0 && x.nV >= PASSOS && x.nN >= PASSOS && x.dessincs === 0 && (!cfg.acaoAntes || x.acoes >= 2));
    if (cfg.velhosDepois) linha('R2b os pacotes velhos que chegam depois do log não entram (esperaVolta)', `${x.descartadosV} descartados em quem ficou`, '≥ 1 (e o R2b igual)', x.descartadosV >= 1 && x.difs === 0);
    if (cfg.sem === 11) linha('R2 custo do passo refeito (sem desenhar)', `${(x.msRef / Math.max(1, x.refeitos)).toFixed(3)} ms por passo (${x.refeitos} passos em ${(x.msRef / 1000).toFixed(2)} s)`, 'informativo', true);
  }

  // ---------------------------------------------------------------- R3 dessincronia pelo log
  {
    const cfg = { rede: { lat: 20, var: 5 }, sem: 21 };
    const D = 4, A = { m: P.criarPartida({ semente: 421, humanos: [0, 1], humano: 0, minutosPorTempo: 2 }), s: O.criarSessao({ lado: 0, D }) };
    const B = O.criarSessao({ lado: 1, D }), pA = criarPessoa(cfg.sem, 0), pB = criarPessoa(cfg.sem, 1);
    // A joga 900 passos com as entradas de B chegando direto (sem rede: a sessão de B só produz)
    for (let n = 0; n < 900; n++) {
      O.receber(A.s, O.pacote(B, n), n); B.ackDoOutro = A.s.remSeq;
      if (!O.podePassar(A.s)) { O.produzir(B, pB()); n--; continue; }
      const { e, acoes } = O.entradas(A.s); O.passoOnline(A.m, e, acoes, FNS); O.passou(A.s);
      if ((A.s.n - 1) % O.HASH_CADA === 0) O.registrarHash(A.s, A.s.n - 1, S.hashMundo(A.m));
      O.produzir(A.s, pA());
    }
    const txt = O.logParaTexto(O.logDaSessao(A.s));
    const tr = txt.hashes.findIndex(([n]) => n === 600);
    txt.hashes[tr] = [600, (txt.hashes[tr][1] ^ 1) >>> 0];
    const N = { m: P.criarPartida({ semente: 421, humanos: [0, 1], humano: 1, minutosPorTempo: 2 }), s: O.criarSessao({ lado: 1, D }) };
    const ok = O.retomarSessao(N.s, O.logDoTexto(txt));
    let acusou = null;
    while (ok && O.podePassar(N.s)) {
      const { e, acoes } = O.entradas(N.s); O.passoOnline(N.m, e, acoes, FNS); O.passou(N.s);
      const n = N.s.n - 1;
      if (n % O.HASH_CADA === 0) { O.registrarHash(N.s, n, S.hashMundo(N.m)); if (N.s.dessinc && acusou == null) acusou = N.s.dessinc.n; }
    }
    linha('R3 um hash trocado no log: o aparelho novo acusa a dessincronia ao refazer aquele marco', `acusou no passo ${acusou ?? '—'}`, '600', ok && acusou === 600);
  }

  // ---------------------------------------------------------------- R5 os avisos da volta (online-pagina.js, puros)
  {
    const OP = await imp('online-pagina.js');
    const tem = ['textosEsperaVolta', 'textosVoltando', 'textoQuemVolta'].every(f => typeof OP[f] === 'function') && OP.VOLTA_MS === 90000;
    let err = tem ? [] : ['sem as funções'];
    if (tem) {
      const ck = (x, re, rot) => { if (!re.test(x)) err.push(`${rot}: "${x}"`); };
      const [t0, s0] = OP.textosEsperaVolta('Bia', 1500);
      ck(t0, /^A ligação com Bia caiu\.$/, 'caiu'); ck(s0, /^Esperando Bia voltar · 1:29$/, 'contagem 1,5 s');
      ck(OP.textosEsperaVolta('Bia', 89001)[1], /· 0:01$/, 'contagem 89 s');
      ck(OP.textosEsperaVolta('Bia', 90000)[0], /^Bia não voltou\.$/, 'prazo');
      ck(OP.textosEsperaVolta('Bia', 90000)[1], /W\.O\./, 'prazo W.O.');
      ck(OP.textosEsperaVolta('Bia', 120000, 150000)[1], /· 0:30$/, '"Esperar mais"');
      ck(OP.textosVoltando('Bia', null).join(' '), /^Bia está voltando à partida… Recarregando/, 'voltando sem andamento');
      ck(OP.textosVoltando('Bia', 0.376)[1], /· 37%$/, 'voltando 37%');
      ck(OP.textosVoltando('Bia', 1)[1], /· 99%$/, 'voltando nunca 100% antes de voltar');
      ck(OP.textoQuemVolta('pedindo', 0, 'Bia'), /Conectando com Bia/, 'quem volta pedindo');
      ck(OP.textoQuemVolta('refazendo', 0.5, 'Bia'), /50%$/, 'quem volta refazendo');
      ck(OP.textoQuemVolta('recusada', 0, 'Bia'), /já acabou/, 'recusada');
      ck(OP.textoQuemVolta('sem-resposta', 0, 'Bia'), /Bia não respondeu/, 'sem resposta');
      const todos = [OP.textosEsperaVolta('Bia', 5000), OP.textosEsperaVolta('Bia', 95000), OP.textosVoltando('Bia', 0.2), OP.textoQuemVolta('pedindo', 0, 'Bia')].flat().join(' ');
      if (/\p{Extended_Pictographic}/u.test(todos)) err.push('emoji');
    }
    linha('R5 os avisos da volta: a queda com a contagem de 90 s sem W.O., depois o W.O.; o outro voltando com o andamento; quem volta',
      err.length ? `errados: ${err.slice(0, 3).join(' · ')}` : '13 textos certos, sem emoji', '0 errados', !err.length);
  }

  // ---------------------------------------------------------------- R4 o tamanho do log da partida mais longa
  {
    const PASSOS_10 = 2 * 10 * 60 * 60 + 2 * 60 * 6;   // 2 × 10 min a 60 por segundo + ~6 min de acréscimos e intervalo (folga)
    const medir = gera => {
      const s = O.criarSessao({ lado: 0, D: 4 }), t = O.criarSessao({ lado: 1, D: 4 });
      const g0 = gera(0), g1 = gera(1);
      for (let i = 0; i < PASSOS_10; i++) { O.produzir(s, g0()); O.produzir(t, g1()); }
      for (let k = 0; t.ackDoOutro < t.prod; k++) { O.receber(s, O.pacote(t, k), k); t.ackDoOutro = s.remSeq; }
      return JSON.stringify(O.logParaTexto(O.logDaSessao(s))).length;
    };
    const pessoa = medir(l => criarPessoa(77, l));
    // o pior caso: o analógico muda a cada passo (o polegar nunca para) e um botão a cada ~10 passos
    const tremido = medir(l => { const r = gerador(99 + l); return () => ({ x: r() * 2 - 1, z: r() * 2 - 1, botoes: r() < 0.1 ? BOTAO.PASSE : 0 }); });
    linha('R4 o log da partida mais longa (2 × 10 min, ~75 mil passos por lado) pelo canal de controle: a pessoa do teste e o analógico mudando a cada passo',
      `${(pessoa / 1024).toFixed(0)} KB e ${(tremido / 1024).toFixed(0)} KB (${Math.ceil(tremido / 16000)} pedaços de 16 mil caracteres no TM)`, '≤ 200 KB e ≤ 2 MB',
      pessoa <= 200 * 1024 && tremido <= 2 * 1024 * 1024);
  }
}

// O18 (item 42): o sinal da conexão no HUD
{
  const tem = typeof OPG.leituraSinal === 'function' && typeof OPG.proximoSinal === 'function' && typeof OPG.criarMedidorSinal === 'function';
  // a) as faixas e a leitura que só sobe com 2 seguidas
  const erros = [];
  if (tem) {
    const rep = (v, n) => Array.from({ length: n }, () => v);
    // [amostras, barras esperadas (null = sem leitura)]
    const casos = [
      [rep(30, 20), 3], [[...rep(70, 19), 160], 3], [rep(81, 20), 2], [rep(160, 20), 2], [rep(161, 20), 1],
      // o p95 (os picos): mediana boa, mas 2 de 20 acima de 160 → 2 barras; acima de 300 → 1
      [[...rep(40, 18), 200, 220], 2], [[...rep(40, 18), 310, 400], 1], [[...rep(40, 19), 400], 3],
      [rep(30, 5), null],
    ];
    casos.forEach(([a, b], i) => { const l = OPG.leituraSinal(a); if ((l?.barras ?? null) !== b) erros.push(`faixa ${i}: ${l?.barras ?? 'null'} (esperado ${b})`); });
    // as sequências de leituras [barras da leitura | null, conexão] → [estado, barras] à vista
    const L = b => (b == null ? null : { barras: b });
    const seqs = [
      ['desce na hora', [[3, 'ok'], [1, 'ok']], ['ok', 1]],
      ['sobe com 2 seguidas', [[1, 'ok'], [3, 'ok']], ['ok', 1]],
      ['sobe com 2 seguidas (2ª)', [[1, 'ok'], [3, 'ok'], [3, 'ok']], ['ok', 3]],
      ['sobe pela menor das 2', [[1, 'ok'], [3, 'ok'], [2, 'ok']], ['ok', 2]],
      ['a que cai no meio zera', [[1, 'ok'], [3, 'ok'], [1, 'ok'], [3, 'ok']], ['ok', 1]],
      ['sem pacote: instável na hora', [[3, 'ok'], [3, 'instavel']], ['instavel', 1]],
      ['aguardando também', [[3, 'ok'], [null, 'aguardando']], ['instavel', 1]],
      ['volta sem leitura: 1 parada', [[3, 'ok'], [null, 'instavel'], [null, 'ok']], ['ok', 1]],
      ['volta do instável com leitura: vale na hora', [[1, 'ok'], [null, 'instavel'], [3, 'ok']], ['ok', 3]],
      ['medindo', [[null, 'ok']], ['medindo', 0]],
      ['a 1ª leitura vale na hora', [[null, 'ok'], [2, 'ok']], ['ok', 2]],
    ];
    for (const [nome, seq, [e, b]] of seqs) {
      let v = null;
      for (const [lb, c] of seq) v = OPG.proximoSinal(v, L(lb), c);
      if (v.estado !== e || v.barras !== b) erros.push(`${nome}: ${v.estado}/${v.barras} (esperado ${e}/${b})`);
    }
    // a conexão que o sinal lê: a falta de pacote, menos com um motivo do outro (a cena, o pré-jogo, a pausa) antes dos 5 s
    if (typeof OPG.conexaoDoSinal !== 'function') erros.push('sem conexaoDoSinal');
    else for (const [sp, mot, esp] of [[100, false, 'ok'], [O.INSTAVEL_MS, false, 'instavel'], [O.INSTAVEL_MS + 500, true, 'ok'], [O.AGUARDANDO_MS - 1, true, 'ok'], [O.AGUARDANDO_MS, true, 'aguardando'], [O.AGUARDANDO_MS, false, 'aguardando']]) {
      const r = OPG.conexaoDoSinal(sp, mot);
      if (r !== esp) erros.push(`conexão ${sp} ms ${mot ? 'com' : 'sem'} motivo: ${r} (esperado ${esp})`);
    }
  }
  linha('O18a o sinal: as faixas pela mediana (≤ 80 / ≤ 160 ms) e pelo p95 (≤ 160 / ≤ 300), a menor das duas; sobe só com 2 leituras seguidas, desce na hora, sem pacote "instável" na hora (menos com a cena, o pré-jogo ou a pausa do outro antes dos 5 s)',
    tem ? (erros.length ? erros.slice(0, 4).join('; ') : '9 faixas, 11 sequências e 6 casos da conexão certos') : 'sem leituraSinal/proximoSinal/criarMedidorSinal', '0 erradas', tem && !erros.length);
  // b) o medidor nas redes de verdade (o que fica à vista: a fração das leituras depois dos primeiros 3 s)
  const fr = (sin, de, ate, f) => { const x = sin.filter(r => r[0] >= de && r[0] < ate); return x.length ? x.filter(f).length / x.length : NaN; };
  const trocas = sin => sin.reduce((n, r, i) => n + (i && (r[1] !== sin[i - 1][1] || r[2] !== sin[i - 1][2]) ? 1 : 0), 0);
  const pct = v => (Number.isNaN(v) ? '—' : `${(100 * v).toFixed(0)}%`);
  const ESP = [['15±10 ms', 3, 0.95], ['40±20 ms, 2% de perda', 2, 0.9], ['80±40 ms, 5% de perda', 1, 0.9]];
  for (const [nome, b, min] of ESP) {
    const x = res.find(r => r.cfg.nome === nome);
    const f = x?.comMedidor ? x.sinais.map(sin => fr(sin, 3000, Infinity, r => r[1] === 'ok' && r[2] === b)) : [NaN, NaN];
    const tr = x?.comMedidor ? x.sinais.map(trocas) : [NaN, NaN];
    const meds = x?.comMedidor ? x.sinais.map(sin => { const v = sin.filter(r => r[3] != null).map(r => r[3]).sort((p, q) => p - q); return v.length ? v[v.length >> 1] : NaN; }) : [NaN, NaN];
    linha(`O18b o sinal na rede ${nome}: ${b} barra${b > 1 ? 's' : ''} (A / B, depois dos primeiros 3 s) sem piscar`,
      `${f.map(pct).join(' / ')} das leituras; trocas ${tr.join(' / ')}; mediana do RTT ${meds.map(v => (Number.isNaN(v) ? '—' : v.toFixed(0))).join(' / ')} ms`,
      `≥ ${(100 * min).toFixed(0)}% nos dois; ≤ 4 trocas`, x?.comMedidor && f.every(v => v >= min) && tr.every(t => t <= 4));
  }
  {
    const x = res.find(r => r.cfg.degrau);
    const sin = x?.comMedidor ? x.sinais[0] : [];
    const [d0, d1] = x?.cfg.degrau ?? [0, 0];
    const antes = fr(sin, 3000, d0, r => r[2] === 3), meio = fr(sin, d0 + 3500, d1, r => r[2] === 1), depois = fr(sin, d1 + 4500, Infinity, r => r[2] === 3);
    const inst = sin.filter(r => r[1] === 'instavel').length;
    linha('O18b o degrau 20 → 120 → 20 ms (e a rajada de 300 ms sem nada): 3 barras, 1 depois de ≤ 3,5 s, 3 de novo em ≤ 4,5 s; nenhum "instável"',
      `antes ${pct(antes)} com 3; no degrau ${pct(meio)} com 1; depois ${pct(depois)} com 3; ${inst} leituras "instável"; trocas ${trocas(sin)}`,
      '≥ 90% em cada trecho; 0 instável; ≤ 8 trocas', x?.comMedidor && antes >= 0.9 && meio >= 0.9 && depois >= 0.9 && inst === 0 && trocas(sin) <= 8);
  }
  // c) a ausência do O9: A em "instável" e a volta
  {
    const x = xAusencia, sin = x?.comMedidor ? x.sinais[0] : [], de = x?.cfg.ausencia.de ?? 0, ate = x?.cfg.ausencia.ate ?? 0;
    const entra = sin.find(r => r[0] >= de && r[1] === 'instavel'), sai = sin.find(r => r[0] >= ate && r[1] !== 'instavel');
    const volta3 = sin.find(r => r[0] >= ate && r[1] === 'ok' && r[2] === 3);
    const durante = fr(sin, de + 1300, ate, r => r[1] === 'instavel');
    const t = r => (r ? `${((r[0] - (r[0] >= ate ? ate : de)) / 1000).toFixed(2)} s` : '—');
    linha('O18c a ausência do O9 (B some 20 s): A em "instável" (1 barra piscando) em ≤ 1,3 s e o tempo todo; na volta sai em ≤ 1,3 s e volta às 3 barras em ≤ 4,5 s',
      `instável em ${t(entra)} (${pct(durante)} do tempo depois); volta: sai em ${t(sai)}, 3 barras em ${t(volta3)}`, '≤ 1,3 s; ≥ 95%; ≤ 1,3 s; ≤ 4,5 s',
      x?.comMedidor && entra && entra[0] - de <= 1300 && durante >= 0.95 && sai && sai[0] - ate <= 1300 && volta3 && volta3[0] - ate <= 4500);
  }
}

// O19 (item 98): o Sair armado pelo meio e o relógio da pausa combinada
{
  const tem = typeof OPG.meioDoSair === 'function' && !!OPG.TEXTO_SAIR && typeof OPG.relogioPausa === 'function';
  const erros = [];
  if (tem) {
    // [o que o aoTocar passa, o #menu[data-entrada], o meio esperado]
    const casos = [
      [{ toque: true }, 'teclado', 'toque'], [{ toque: true }, 'pad', 'toque'],
      [{ detail: 1, pointerType: 'mouse' }, 'teclado', 'mouse'], [{ detail: 2, pointerType: '' }, 'teclado', 'mouse'], [{ detail: 1, pointerType: 'mouse' }, 'pad', 'mouse'],
      [{ detail: 0, pointerType: '' }, 'teclado', 'teclado'], [{ detail: 0 }, 'pad', 'pad'], [{ detail: 0 }, 'toque', 'toque'], [{ detail: 1, pointerType: 'touch' }, 'teclado', 'toque'],
      [null, undefined, 'teclado'],
    ];
    casos.forEach(([ev, ent, m], i) => { const r = OPG.meioDoSair(ev, ent); if (r !== m) erros.push(`meio ${i}: ${r} (esperado ${m})`); });
    const T = OPG.TEXTO_SAIR;
    if (T.toque !== 'Toque de novo: sair' || T.mouse !== 'Clique de novo: sair' || T.teclado !== 'Enter de novo: sair' || T.pad !== 'de novo: sair') erros.push(`textos ${JSON.stringify(T)}`);
    for (const [ms, t] of [[60000, '1:00'], [59001, '1:00'], [41200, '0:42'], [3000, '0:03'], [1, '0:01'], [0, '0:00'], [-500, '0:00']]) if (OPG.relogioPausa(ms) !== t) erros.push(`relógio ${ms}: ${OPG.relogioPausa(ms)} (esperado ${t})`);
  }
  linha('O19 a pausa do online: o Sair armado pelo meio (toque, clique, Enter, Ⓐ do controle) e o m:ss da pausa combinada',
    tem ? (erros.length ? erros.slice(0, 4).join('; ') : '10 casos do meio, os 4 textos e 7 relógios certos') : 'sem meioDoSair/TEXTO_SAIR/relogioPausa', '0 errados', tem && !erros.length);
}

// O20 (item 107): o acordo do tick 0 (o Personalizar no online) — as regras puras e os dois mundos
{
  const tem = typeof OPG.escalacaoNormal === 'function' && typeof OPG.mesmaEscalacao === 'function' && typeof OPG.conferirTick0 === 'function' && typeof OPG.outroSemAcordo === 'function';
  const erros = [];
  let medidoB = 'sem as funções do acordo (online-pagina.js)', okB = false;
  if (tem) {
    const ESC = await imp('escalacao.js');
    const m0 = P.criarPartida({ semente: 7, humanos: [0, 1], humano: 0 });
    const el = [m0.times[0].elenco, m0.times[1].elenco];
    // a) a escalação normal: a de cada time do mundo vale e é ela mesma; uma edição pelas regras do editor (dois toques com reservas,
    // outra formação, outra tática) vale; as que não valem dão null
    const edita = (t, toques, forma, mentalidade) => {
      let r = ESC.rascunhoDe(structuredClone(m0.times[t]), null, t);
      for (const id of toques) r = ESC.tocar(r, id).rasc;
      if (forma) r = ESC.mudarFormacao(r, forma);
      if (mentalidade != null) r = ESC.mudarTatica(r, 'mentalidade', mentalidade);
      const ed = ESC.edicaoDe(r);
      return { formacao: ed.formacao, vagas: { ...ed.vagas }, tatica: { ...ed.tatica } };
    };
    const eA = OPG.escalacaoNormal(edita(0, [9, 22, 1, 12], '4-4-2', 1), el[0]);
    const eB = OPG.escalacaoNormal(edita(1, [109, 120], '3-5-2', -1), el[1]);
    for (const t of [0, 1]) {
      const n = OPG.escalacaoNormal(m0.times[t], el[t]);
      if (!n || n.formacao !== m0.times[t].formacao || Object.keys(n.vagas).length !== 11) erros.push(`o time ${t} do mundo não vale`);
    }
    if (!eA || eA.formacao !== '4-4-2' || eA.vagas.GOL !== 12 || !Object.values(eA.vagas).includes(22) || eA.tatica.mentalidade !== 1) erros.push(`a edição de A: ${JSON.stringify(eA)}`);
    if (!eB || eB.formacao !== '3-5-2' || !Object.values(eB.vagas).includes(120) || eB.tatica.mentalidade !== -1) erros.push(`a edição de B: ${JSON.stringify(eB)}`);
    if (eA && !OPG.mesmaEscalacao(eA, JSON.parse(JSON.stringify(eA)))) erros.push('a de A muda pelo JSON');
    if (eA && OPG.mesmaEscalacao(eA, OPG.escalacaoNormal(m0.times[0], el[0]))) erros.push('a de A igual à do pedido');
    if (!OPG.mesmaEscalacao(null, null) || OPG.mesmaEscalacao(null, eA)) erros.push('mesmaEscalacao com null');
    const vagaUm = eA ? Object.keys(eA.vagas)[1] : 'x';
    const ruins = eA ? [
      ['o elenco do outro', eA, el[1]], ['jogador repetido', { ...eA, vagas: { ...eA.vagas, [vagaUm]: eA.vagas.GOL } }, el[0]],
      ['uma vaga a menos', { ...eA, vagas: Object.fromEntries(Object.entries(eA.vagas).slice(1)) }, el[0]], ['uma vaga a mais', { ...eA, vagas: { ...eA.vagas, XX: 23 } }, el[0]],
      ['tática fora da faixa', { ...eA, tatica: { ...eA.tatica, pressao: 3 } }, el[0]], ['tática não inteira', { ...eA, tatica: { ...eA.tatica, linha: 1.5 } }, el[0]],
      ['formação inexistente', { ...eA, formacao: '1-1-8' }, el[0]], ['formação herdada', { ...eA, formacao: 'constructor' }, el[0]], ['id em texto', { ...eA, vagas: { ...eA.vagas, GOL: '12' } }, el[0]],
      ['sem vagas', { formacao: eA.formacao, tatica: eA.tatica }, el[0]], ['texto', 'oi', el[0]], ['elenco inexistente', eA, 'nenhum'],
    ] : [];
    for (const [nome, e, eid] of ruins) if (OPG.escalacaoNormal(e, eid) !== null) erros.push(`${nome} valeu`);
    // c) o hash do tick 0 e a página de antes
    for (const [a, b, esp] of [[null, 1, 'espera'], [1, null, 'espera'], [5, 5, 'igual'], [0xffffffff, -1, 'igual'], [5, 6, 'diferente']]) if (OPG.conferirTick0(a, b) !== esp) erros.push(`tick0 ${a}/${b}`);
    for (const [v, d, ag, esp] of [[false, null, 9e9, false], [false, 1000, 1000 + OPG.ACORDO_ANTIGO_MS - 1, false], [false, 1000, 1000 + OPG.ACORDO_ANTIGO_MS, true], [true, 1000, 9e9, false]]) if (OPG.outroSemAcordo(v, d, ag) !== esp) erros.push(`antigo ${v}/${d}/${ag}`);
    // b) os dois aparelhos com as DUAS escalações (o anfitrião é o humano 0, o convidado o 1): o mesmo hash do tick 0 e a mesma partida
    // em 1200 passos com as mesmas entradas; um lado com a escalação do outro diferente (só a tática) dá outro hash do tick 0
    if (eA && eB) {
      const cria = (h, tB = eB) => P.criarPartida({ semente: 7, humanos: [0, 1], humano: h, times: { 0: eA, 1: tB } });
      const A = cria(0), B = cria(1), C = cria(1, { ...eB, tatica: { ...eB.tatica, linha: (eB.tatica.linha + 1) % 3 } });
      const h0 = [S.hashMundo(A), S.hashMundo(B), S.hashMundo(C), S.hashMundo(m0)];
      const r = gerador(107);
      let difs = 0, conf = 0;
      for (let n = 0; n < 1200; n++) {
        const e = {};
        for (const t of [0, 1]) e[t] = O.quantizada({ x: r() * 2 - 1, z: r() * 2 - 1, botoes: r() < 0.08 ? BOTAO.PASSE : r() < 0.03 ? BOTAO.CHUTE : r() < 0.2 ? BOTAO.CORRER : 0 });
        O.passoOnline(A, e, null, FNS); O.passoOnline(B, { 0: { ...e[0] }, 1: { ...e[1] } }, null, FNS);
        if (n % O.HASH_CADA === 0) { conf++; if (S.hashMundo(A) !== S.hashMundo(B)) difs++; }
      }
      const emCampo = [22, 12].every(id => A.jogadores.some(j => j.id === id)) && B.jogadores.some(j => j.id === 120) && A.times[1].formacao === '3-5-2';
      medidoB = `tick 0: A ${(h0[0] >>> 0).toString(16)} × B ${(h0[1] >>> 0).toString(16)} (conferir: ${OPG.conferirTick0(h0[0], h0[1])}); B com a tática do outro mudada ${OPG.conferirTick0(h0[0], h0[2])}; o do pedido ${h0[3] === h0[0] ? 'igual (!)' : 'outro'}; ${difs} diferentes de ${conf} até o passo 1200; reservas e formação em campo ${emCampo}`;
      okB = OPG.conferirTick0(h0[0], h0[1]) === 'igual' && OPG.conferirTick0(h0[0], h0[2]) === 'diferente' && h0[3] !== h0[0] && difs === 0 && conf === 20 && emCampo;
    }
  }
  linha('O20a o acordo do tick 0 (item 107): a escalação normal (a do mundo e a do editor valem; 12 ruins dão null; igual pelo JSON), o hash do tick 0 e a página de antes (5 s)',
    tem ? (erros.length ? erros.slice(0, 4).join('; ') : 'os 2 times do mundo, as 2 edições, 12 ruins, 5 conferências e 4 casos da página de antes certos') : 'sem as funções do acordo (online-pagina.js)', '0 errados', tem && !erros.length);
  linha('O20b os dois aparelhos com as duas escalações do Personalizar: o mesmo hash do tick 0 e a mesma partida até o passo 1200; a escalação do outro diferente num lado só = outro hash do tick 0',
    medidoB, 'igual; diferente; 0 de 20', okB);
}

console.log(tabelaTexto([['item', 'medido', 'meta', 'resultado'], ...linhas]));
console.log(`\nteste-online: ${reprovou ? `REPROVOU (${reprovou} itens)` : 'PASSOU'} em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(reprovou ? 1 : 0);
