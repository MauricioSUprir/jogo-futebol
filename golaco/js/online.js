// Online 1×1 (contrato "Online 1×1" no CONTRATOS.md): a sessão de TROCA DE ENTRADAS (lockstep com atraso de entrada).
// PURO: sem DOM, sem three.js, sem relógio próprio (quem chama passa o tempo em ms); só aritmética exata.
//
// Por que funciona: a simulação é determinística (passo fixo, rng com semente, matemática exata — matdet.js), então os
// dois aparelhos rodam a MESMA partida se receberem as MESMAS entradas nos MESMOS passos. Só as entradas viajam: 9 bytes
// por passo de cada jogador (6 até a mira pela tela, C6). O passo n só roda quando as duas entradas de n existem; a minha
// entrada lida AGORA vale para o passo n + D (o atraso D cobre a ida pela rede, ~50–170 ms). Sem a entrada do outro o aparelho PARA — e é isso que
// sincroniza todo o resto sem mensagem nenhuma: a pausa, o replay e a comemoração são locais (quem está nelas não roda
// passo nem produz entrada) e o outro simplesmente espera ("Aguardando o adversário"). Nada que é local entra no passo
// (câmera, preferências, quadros por segundo, qual lado é o meu) — a mira pela tela (C6) é feita com a câmera de cada
// aparelho, mas viaja PRONTA, já no mundo (mx, mz), como o analógico.
//
// Formato da entrada (9 bytes, a mesma conta nos dois sentidos — a entrada LOCAL também passa por ela antes de ir para
// a simulação, senão um lado usaria o número cru e o outro o arredondado):
//   0–2  x e z: inteiro clamp(round(v · 1024), −1024, 1024) + 1024 em 12 bits cada (a quantização ENTRADA.quant)
//   3–4  botões (bits 0–14, config.js BOTAO) + bit 15 `repete` (2º passo do mesmo quadro a 30 qps: a mesma leitura)
//   5    bit0 IA (a IA joga pelo meu controlado neste passo: menu aberto, editor, ausência — calculada DENTRO do passo,
//        nos dois aparelhos); bit1 AÇÃO (há uma ação — a edição do time — para este passo no canal de controle); bit2 e bit3
//        os botões PARADINHA e PULINHO (os estilos do pênalti, item 70 P2: os bits 15 e 16 do BOTAO, que não cabem nos 15
//        bits dos bytes 3–4)
//   6–8  mx e mz (C6, a mira das ações pela tela, contrato "Mira pela tela"): os 12 bits de x e z; sem mira (a entrada
//        sem `mx`), a do analógico (mx = x, mz = z — o mesmo que a simulação faz sem ela)
// Pacote do canal 'jogo' (ArrayBuffer, little-endian; não confiável e sem ordem: leva TODAS as entradas ainda não
// confirmadas, até 16):
//   0 tipo = 1 · 1 n0 (u32: o passo da 1ª entrada) · 5 ack (u32: + 1 do maior passo do outro recebido sem buraco) ·
//   9 nAgora (u32: o passo que o remetente executa) · 13 t (u16: relógio do remetente em ms, mod 65536) · 15 eco (u16:
//   o último t recebido do outro) · 17 segurou (u16: ms entre receber esse t e mandar este pacote) · 19 estado (u8:
//   bit0 30 qps, bit1 menu aberto, bit2 aba escondida) · 20 k (u8: entradas) · 21 9·k bytes.

export const BYTES = 9;
export const MAX_ENTRADAS = 16;        // por pacote (≈ 267 ms de entradas sem confirmação)
export const CABECALHO = 21;
export const TIPO_JOGO = 1;
export const D_MIN = 3, D_MAX = 10;
export const F_IA = 1, F_ACAO = 2, F_PARADINHA = 4, F_PULINHO = 8;
// (os bits do BOTAO além do 14: config.js BOTAO.PARADINHA e PULINHO)
const B_PARADINHA = 1 << 15, B_PULINHO = 1 << 16;
export const E_30QPS = 1, E_MENU = 2, E_ESCONDIDA = 4;
const Q = 1024;

const NEUTRA = Object.freeze({ x: 0, z: 0, botoes: 0, repete: false, ia: false, acao: false });

function inteiro(v) {
  const r = Math.round((+v || 0) * Q);
  return (r < -Q ? -Q : r > Q ? Q : r) + Q;
}

/** Dois inteiros de 12 bits (0…2048) em buf[o..o+2]. */
function par12(a, c, buf, o) {
  buf[o] = a & 0xff;
  buf[o + 1] = ((a >> 8) & 0x0f) | ((c & 0x0f) << 4);
  buf[o + 2] = (c >> 4) & 0xff;
}

/** Codifica a entrada e = {x, z, mx?, mz?, botoes, repete?, ia?, acao?} em buf[o..o+8]. */
export function codificar(e, buf, o = 0) {
  const xi = inteiro(e?.x), zi = inteiro(e?.z);
  // a mira pela tela (C6); sem ela, a do analógico
  const sem = e?.mx == null;
  const mxi = sem ? xi : inteiro(e.mx), mzi = sem ? zi : inteiro(e.mz);
  const b = (((e?.botoes ?? 0) | 0) & 0x7fff) | (e?.repete ? 0x8000 : 0);
  par12(xi, zi, buf, o);
  buf[o + 3] = b & 0xff;
  buf[o + 4] = (b >> 8) & 0xff;
  const bb = (e?.botoes ?? 0) | 0;
  buf[o + 5] = (e?.ia ? F_IA : 0) | (e?.acao ? F_ACAO : 0) | (bb & B_PARADINHA ? F_PARADINHA : 0) | (bb & B_PULINHO ? F_PULINHO : 0);
  par12(mxi, mzi, buf, o + 6);
}

/** Decodifica buf[o..o+8] (o mesmo valor nos dois aparelhos: x, z, mx e mz em múltiplos exatos de 1/1024). */
export function decodificar(buf, o = 0) {
  const xi = buf[o] | ((buf[o + 1] & 0x0f) << 8), zi = (buf[o + 1] >> 4) | (buf[o + 2] << 4);
  const b = buf[o + 3] | (buf[o + 4] << 8), f = buf[o + 5];
  const mxi = buf[o + 6] | ((buf[o + 7] & 0x0f) << 8), mzi = (buf[o + 7] >> 4) | (buf[o + 8] << 4);
  return {
    x: (xi - Q) / Q + 0, z: (zi - Q) / Q + 0, mx: (mxi - Q) / Q + 0, mz: (mzi - Q) / Q + 0,
    botoes: (b & 0x7fff) | (f & F_PARADINHA ? B_PARADINHA : 0) | (f & F_PULINHO ? B_PULINHO : 0), repete: !!(b & 0x8000), ia: !!(f & F_IA), acao: !!(f & F_ACAO),
  };
}

/** A entrada como a simulação a recebe (codificada e decodificada): use SEMPRE esta, também na entrada local. */
export function quantizada(e) {
  const b = new Uint8Array(BYTES);
  codificar(e, b, 0);
  return decodificar(b, 0);
}

/**
 * Uma entrada válida? (bits reservados zerados — os do byte 5 além de IA, AÇÃO, PARADINHA e PULINHO —; x, z, mx e mz dentro
 * de −1024…1024). A PARADINHA e o PULINHO são botões de verdade (o codificar os põe no byte 5): antes eles contavam como
 * bits reservados e o pacote inteiro era descartado — com Espaço ou F apertados (o TECLA_BIT liga os dois sempre) o outro
 * aparelho nunca recebia o passo e o lockstep parava ("Aguardando o adversário").
 */
export function entradaValida(buf, o = 0) {
  const xi = buf[o] | ((buf[o + 1] & 0x0f) << 8), zi = (buf[o + 1] >> 4) | (buf[o + 2] << 4);
  const mxi = buf[o + 6] | ((buf[o + 7] & 0x0f) << 8), mzi = (buf[o + 7] >> 4) | (buf[o + 8] << 4);
  return xi <= 2 * Q && zi <= 2 * Q && mxi <= 2 * Q && mzi <= 2 * Q && (buf[o + 5] & ~(F_IA | F_ACAO | F_PARADINHA | F_PULINHO)) === 0;
}

/** Atraso D (passos) pelo RTT (ms) e se algum aparelho está a 30 qps (contrato 2.3). */
export function atrasoPorRtt(rtt, trinta = false) {
  const q = trinta ? 2 : 1;
  const d = Math.ceil(((+rtt || 100) / 2 + 16.7 * q) / 16.7);
  return d < D_MIN ? D_MIN : d > D_MAX ? D_MAX : d;
}

// ------------------------------------------------------------------ armazenamento por passo (cresce sob demanda)
function criarFita() {
  return { buf: new Uint8Array(BYTES * 4096), tem: new Uint8Array(4096) };
}
function garantir(f, n) {
  if (n < f.tem.length) return;
  let cap = f.tem.length;
  while (cap <= n) cap *= 2;
  const b = new Uint8Array(BYTES * cap); b.set(f.buf); f.buf = b;
  const t = new Uint8Array(cap); t.set(f.tem); f.tem = t;
}
function gravar(f, n, origem, o) {
  garantir(f, n);
  f.buf.set(origem.subarray(o, o + BYTES), n * BYTES);
  f.tem[n] = 1;
}
const tem = (f, n) => n >= 0 && n < f.tem.length && f.tem[n] === 1;

/**
 * Cria a sessão de um aparelho. opc: {lado: 0 | 1 (o meu time), D: atraso em passos (3–10)}.
 * O dono da sessão (a página) faz, a cada passo que quer rodar:
 *   s.podePassar() → s.entradas() (as duas, decodificadas) → passoOnline(...) → s.passou() → s.produzir(minha entrada)
 * e troca pacotes: s.pacote(agoraMs) → rede → s.receber(ab, agoraMs). Ações (edição do time) por s.acao/s.receberAcao;
 * dessincronia por s.registrarHash/s.receberHash.
 */
export function criarSessao(opc = {}) {
  const lado = opc.lado === 1 ? 1 : 0;
  const D = Math.max(D_MIN, Math.min(D_MAX, (opc.D | 0) || 4));
  const s = {
    lado, D,
    n: 0,                    // o próximo passo a rodar
    prod: 0,                 // o próximo passo sem a minha entrada
    loc: criarFita(), rem: criarFita(),
    remSeq: 0,               // o 1º passo do outro que ainda não chegou (tudo antes dele chegou)
    ackDoOutro: 0,           // o outro já recebeu todas as minhas entradas antes deste passo
    acoesLoc: new Map(), acoesRem: new Map(),
    hashesLoc: new Map(), hashesRem: new Map(), dessinc: null,
    // relógio e rede
    tEco: null, tEcoChegou: 0, rtt: null, rtts: [], ultimoPacote: null, nRemoto: 0, estadoRemoto: 0,
    descartados: 0, recebidos: 0, enviados: 0,
    paradoDesde: null, paradas: 0,
    feitas: [],              // (item 44) as ações que já rodaram: [n, time, ação] (o log da volta)
    esperaVolta: false,      // (item 44) o log saiu e o outro ainda não avisou que voltou: os pacotes do jogo não entram
  };
  // os D primeiros passos: entrada neutra (os dois sabem, mas ela vai e volta como qualquer outra)
  const nb = new Uint8Array(BYTES);
  codificar(NEUTRA, nb, 0);
  for (let i = 0; i < D; i++) gravar(s.loc, i, nb, 0);
  s.prod = D;
  return s;
}

/** A minha entrada do próximo passo sem ela (s.prod = o passo que rodou + D). e = {x, z, botoes, repete, ia}. */
export function produzir(s, e, acao = null) {
  const b = new Uint8Array(BYTES);
  codificar({ ...e, acao: !!acao }, b, 0);
  const n = s.prod;
  gravar(s.loc, n, b, 0);
  if (acao) s.acoesLoc.set(n, acao);
  s.prod++;
  return n;
}

/** Ação remota (do canal de controle): {n, acao}. Só vale a edição do time DO OUTRO (a de time trocado é recusada). */
export function receberAcao(s, n, acao) {
  if (!Number.isInteger(n) || n < 0 || !acao || typeof acao !== 'object') return false;
  if (acao.time !== 1 - s.lado) return false;
  s.acoesRem.set(n, acao);
  return true;
}

function decodLoc(s, n) { return decodificar(s.loc.buf, n * BYTES); }
function decodRem(s, n) { return decodificar(s.rem.buf, n * BYTES); }

/** O passo s.n pode rodar? (as duas entradas e, se marcadas, as ações delas). */
export function podePassar(s) {
  const n = s.n;
  if (!tem(s.loc, n) || !tem(s.rem, n)) return false;
  if ((s.rem.buf[n * BYTES + 5] & F_ACAO) && !s.acoesRem.has(n)) return false;
  return true;
}

/** As entradas do passo s.n: {0: e0, 1: e1} (decodificadas) e as ações dele, na ordem dos times. */
export function entradas(s) {
  const n = s.n, minha = decodLoc(s, n), dele = decodRem(s, n);
  const e = s.lado === 0 ? { 0: minha, 1: dele } : { 0: dele, 1: minha };
  const acoes = [];
  const a0 = s.lado === 0 ? s.acoesLoc.get(n) : s.acoesRem.get(n);
  const a1 = s.lado === 1 ? s.acoesLoc.get(n) : s.acoesRem.get(n);
  if (e[0].acao && a0) acoes.push(a0);
  if (e[1].acao && a1) acoes.push(a1);
  return { e, acoes: acoes.length ? acoes : null };
}

/** O passo s.n rodou. */
export function passou(s) {
  const n = s.n;
  // (item 44) as ações que RODARAM ficam no histórico (s.feitas): a volta depois de recarregar refaz a partida pelas entradas e
  // pelas ações (logDaSessao); só as que o passo usou (a entrada marcada com AÇÃO), na ordem dos times
  for (const t of [0, 1]) {
    const meu = t === s.lado, a = (meu ? s.acoesLoc : s.acoesRem).get(n), f = meu ? s.loc : s.rem;
    if (a && (f.buf[n * BYTES + 5] & F_ACAO)) s.feitas.push([n, t, a]);
  }
  s.acoesLoc.delete(n); s.acoesRem.delete(n);
  s.n = n + 1;
}

/**
 * Um passo do online (a mesma função nos dois aparelhos): o bit IA vira a entrada da IA pelo controlado daquele time
 * (time 0 antes do 1, dentro do passo — ela escreve na memória da IA); do gol até a saída as entradas são neutras (a
 * cena é local, a regra não). fns: {passoPartida, entradaDemoPartida}.
 */
export function passoOnline(m, e, acoes, fns) {
  const ent = { 0: e[0], 1: e[1] };
  for (const t of [0, 1]) if (ent[t]?.ia) ent[t] = fns.entradaDemoPartida(m, t);
  if (m.partida && m.partida.estado === 'gol') for (const t of [0, 1]) if (!e[t]?.ia) ent[t] = NEUTRA;
  return fns.passoPartida(m, ent, acoes);
}

// ------------------------------------------------------------------ rede
/** O pacote a mandar agora (ArrayBuffer): as minhas entradas ainda não confirmadas (até 16) + o relógio. */
export function pacote(s, agoraMs, estado = 0) {
  let n0 = s.ackDoOutro;
  if (n0 < 0) n0 = 0;
  let k = s.prod - n0;
  if (k < 0) k = 0;
  if (k > MAX_ENTRADAS) k = MAX_ENTRADAS;
  const ab = new ArrayBuffer(CABECALHO + BYTES * k), dv = new DataView(ab), u8 = new Uint8Array(ab);
  dv.setUint8(0, TIPO_JOGO);
  dv.setUint32(1, n0, true);
  dv.setUint32(5, s.remSeq, true);
  dv.setUint32(9, s.n, true);
  const t = Math.floor(agoraMs) & 0xffff;
  dv.setUint16(13, t, true);
  dv.setUint16(15, s.tEco == null ? 0xffff : s.tEco, true);
  const seg = s.tEco == null ? 0 : Math.min(0xfffe, Math.max(0, Math.floor(agoraMs - s.tEcoChegou)));
  dv.setUint16(17, seg, true);
  dv.setUint8(19, estado & 0xff);
  dv.setUint8(20, k);
  for (let i = 0; i < k; i++) u8.set(s.loc.buf.subarray((n0 + i) * BYTES, (n0 + i + 1) * BYTES), CABECALHO + i * BYTES);
  s.enviados++;
  return ab;
}

/** Lê um pacote (null se inválido: tamanho, tipo, k, bits reservados, n0 longe demais). */
export function lerPacote(ab) {
  if (!(ab instanceof ArrayBuffer) || ab.byteLength < CABECALHO) return null;
  const dv = new DataView(ab), u8 = new Uint8Array(ab);
  if (dv.getUint8(0) !== TIPO_JOGO) return null;
  const k = dv.getUint8(20);
  if (k > MAX_ENTRADAS || ab.byteLength !== CABECALHO + BYTES * k) return null;
  for (let i = 0; i < k; i++) if (!entradaValida(u8, CABECALHO + i * BYTES)) return null;
  return {
    n0: dv.getUint32(1, true), ack: dv.getUint32(5, true), nAgora: dv.getUint32(9, true), t: dv.getUint16(13, true),
    eco: dv.getUint16(15, true), segurou: dv.getUint16(17, true), estado: dv.getUint8(19), k, u8,
  };
}

/** Recebe um pacote do outro aparelho (agoraMs = o meu relógio). Devolve false se foi descartado. */
export function receber(s, ab, agoraMs) {
  // (item 44) o log da volta já saiu: até o outro dizer que voltou (outroVoltou), nenhum pacote do jogo entra — um pacote VELHO do
  // aparelho que caiu (ainda no caminho) gravaria entradas que o aparelho novo vai produzir de novo, diferentes. Os do aparelho
  // novo que chegarem antes do aviso dele não fazem falta: o pacote manda de novo tudo o que eu ainda não confirmei
  if (s.esperaVolta) { s.descartados++; return false; }
  const p = lerPacote(ab);
  // o n0 tem de estar perto do que já sei (nem atrás de tudo que confirmei, nem muito à frente)
  if (!p || p.n0 > s.remSeq + 64 || p.ack > s.prod) { s.descartados++; return false; }
  for (let i = 0; i < p.k; i++) {
    const n = p.n0 + i;
    if (n < s.remSeq || tem(s.rem, n)) continue;
    gravar(s.rem, n, p.u8, CABECALHO + i * BYTES);
  }
  while (tem(s.rem, s.remSeq)) s.remSeq++;
  if (p.ack > s.ackDoOutro) s.ackDoOutro = p.ack;
  // relógio: o eco do meu t dá o RTT (agora − eco − o tempo que o outro segurou)
  if (p.eco !== 0xffff) {
    let rtt = ((Math.floor(agoraMs) & 0xffff) - p.eco - p.segurou) & 0xffff;
    if (rtt < 30000) {
      s.rtt = s.rtt == null ? rtt : s.rtt + (rtt - s.rtt) * 0.1;
      s.rtts.push(rtt); if (s.rtts.length > 300) s.rtts.shift();
    }
  }
  s.tEco = p.t; s.tEcoChegou = agoraMs;
  s.ultimoPacote = agoraMs; s.nRemoto = p.nAgora; s.estadoRemoto = p.estado;
  s.recebidos++;
  return true;
}

/** RTT p95 da janela (ms; null sem amostra). */
export function rttP95(s) {
  if (!s.rtts.length) return null;
  const o = s.rtts.slice().sort((a, b) => a - b);
  return o[Math.max(0, Math.ceil(0.95 * o.length) - 1)];
}

// ------------------------------------------------------------------ relógio (vantagem de quadro, como o GGPO)
/**
 * Quantos passos rodar neste quadro: `quer` (o que o laço pede) menos 1 quando EU estou à frente do outro. Quem esperou
 * o outro (replay dele, pausa, rede) fica na beira — sem nenhuma entrada dele de folga — e cada variação da rede vira
 * uma parada; segurando 1 passo por quadro enquanto estiver à frente, os dois voltam ao mesmo passo e cada um fica com
 * a folga do atraso D. A vantagem é a média (janela ~0,5 s) de: o meu passo − o passo estimado do outro agora (o último
 * que ele contou + o tempo desde então + metade do RTT). Só freia acima de 1,5 passo (os dois nunca freiam juntos).
 */
export function passosDoQuadro(s, quer, agoraMs) {
  if (s.ultimoPacote == null || s.rtt == null) return quer;
  const remoto = s.nRemoto + (agoraMs - s.ultimoPacote + s.rtt / 2) * 60 / 1000;
  const adv = s.n - remoto;
  s.vantagem = s.vantagem == null ? adv : s.vantagem + (adv - s.vantagem) * 0.06;
  if (quer > 0 && s.vantagem > LIMIAR_FREIO) { s.freios = (s.freios ?? 0) + 1; return quer - 1; }
  return quer;
}
export const LIMIAR_FREIO = 1;

/**
 * O atraso D só SOBE na partida (v1): a cada HASH_CADA passos, pelo RTT p95 da janela e pelos 30 qps de qualquer um dos
 * dois (o meu `trinta` ou o bit do outro). Subir k = produzir já as k entradas que faltam (repetindo a última: são botões
 * segurados, não um aperto novo). Cada lado decide o próprio D — cada entrada leva o passo dela, então não precisa
 * combinar. Devolve quantas entradas produziu (0 se nada mudou).
 */
export function ajustarAtraso(s, trinta = false) {
  if (s.n % HASH_CADA !== 0 || s.rtts.length < 30) return 0;
  const alvo = atrasoPorRtt(rttP95(s), trinta || !!(s.estadoRemoto & E_30QPS));
  if (alvo <= s.D) return 0;
  const k = alvo - s.D;
  const ult = s.prod - 1, b = s.loc.buf.subarray(ult * BYTES, (ult + 1) * BYTES).slice();
  b[5] &= ~F_ACAO; // a repetição nunca leva a ação de novo
  for (let i = 0; i < k; i++) gravar(s.loc, s.prod++, b, 0);
  s.D = alvo;
  return k;
}

// ------------------------------------------------------------------ dessincronia
export const HASH_CADA = 60;
/** Guarda o hash do mundo depois do passo n (só os múltiplos de HASH_CADA) e confere com o do outro. */
export function registrarHash(s, n, h) {
  if (n % HASH_CADA) return null;
  s.hashesLoc.set(n, h >>> 0);
  conferir(s, n);
  if (s.hashesLoc.size > 64) s.hashesLoc.delete(s.hashesLoc.keys().next().value);
  return { n, h: h >>> 0 };
}
export function receberHash(s, n, h) {
  if (!Number.isInteger(n) || n % HASH_CADA) return;
  s.hashesRem.set(n, h >>> 0);
  conferir(s, n);
  if (s.hashesRem.size > 64) s.hashesRem.delete(s.hashesRem.keys().next().value);
}
function conferir(s, n) {
  if (s.dessinc) return;
  const a = s.hashesLoc.get(n), b = s.hashesRem.get(n);
  if (a != null && b != null && a !== b) s.dessinc = { n, meu: a, dele: b };
}

// ------------------------------------------------------------------ estado da conexão (para a tela)
export const INSTAVEL_MS = 750, AGUARDANDO_MS = 5000, WO_MS = 60000;
/**
 * O que a tela mostra agora: 'ok' | 'instavel' (sem pacote há 0,75 s) | 'aguardando' (parado sem a entrada do outro há
 * 5 s, ou sem pacote há 5 s) | 'dessinc'. paradoMs = há quanto tempo o passo espera a entrada do outro.
 */
export function estadoConexao(s, agoraMs) {
  if (s.dessinc) return { estado: 'dessinc', paradoMs: 0, semPacoteMs: 0 };
  const semPacote = s.ultimoPacote == null ? 0 : agoraMs - s.ultimoPacote;
  const parado = s.paradoDesde == null ? 0 : agoraMs - s.paradoDesde;
  const estado = parado >= AGUARDANDO_MS || semPacote >= AGUARDANDO_MS ? 'aguardando' : semPacote >= INSTAVEL_MS ? 'instavel' : 'ok';
  return { estado, paradoMs: parado, semPacoteMs: semPacote };
}
/** A página chama a cada quadro: parado = quis rodar um passo e faltou a entrada do outro. */
export function marcarParado(s, parado, agoraMs) {
  if (parado) { if (s.paradoDesde == null) { s.paradoDesde = agoraMs; s.paradas++; } }
  else s.paradoDesde = null;
}

// ------------------------------------------------------------------ a volta depois de recarregar (item 44)
// Contrato "Online 1×1", parte "A volta depois de recarregar (item 44)". Quem recarrega a página no meio da partida perde o mundo
// e a sessão; quem ficou tem tudo o que importa: as SUAS entradas desde o passo 0 (s.loc), as do outro que chegaram EM ORDEM
// (s.rem até o remSeq), as ações (s.feitas e as que ainda esperam) e os hashes dos últimos 64 marcos. Com isso — o LOG —, o que
// volta refaz o mundo do passo 0 pela MESMA conta (passoOnline com as mesmas entradas: a simulação é determinística) e confere o
// hash a cada 60 passos. É o "catch up" do Factorio (FFF #147: as ações guardadas enquanto o novo baixa o mapa, e ele avança
// mais rápido que o tempo real até alcançar) e o espectador do GGPO/GGRS (o anfitrião manda só as entradas CONFIRMADAS; o
// espectador refaz o estado) — nunca um retrato do mundo: um campo esquecido no retrato separaria os dois mundos em silêncio.
// Quem ficou PARA esperando (o lockstep: sem a entrada do outro o passo não roda), então nada da partida anda sem o outro.
export const LOG_V = 1;
/** Passos no máximo num log (~4,8 h a 60 por segundo: a partida mais longa tem ~76 mil). */
export const LOG_MAX_PASSOS = 1 << 20;

/**
 * O log da volta (quem ficou; item 44): {v, lado (o MEU), n (o meu próximo passo), D, loc (as minhas entradas, [0, prod)), rem (as
 * do outro, [0, remSeq)), acoes: [[n, time, ação], …] (as que rodaram e as que esperam), hashes: [[n, h], …]}. Só as entradas
 * CONFIRMADAS do outro: as que chegaram depois de um buraco (além do remSeq) são ESQUECIDAS aqui — o aparelho velho que as mandou
 * não existe mais e o novo produz outras para esses passos; guardadas, elas ganhariam das novas no receber (que não grava por
 * cima) e os dois mundos se separariam. Chamar uma vez por volta (o pedido repetido recebe o MESMO log: online-pagina.js).
 */
export function logDaSessao(s) {
  s.esperaVolta = true;
  for (let n = s.remSeq; n < s.rem.tem.length; n++) s.rem.tem[n] = 0;
  for (const n of [...s.acoesRem.keys()]) if (n >= s.remSeq) s.acoesRem.delete(n);
  const acoes = s.feitas.map(([n, t, a]) => [n, t, a]);
  for (const [n, a] of s.acoesLoc) if (n >= s.n && n < s.prod) acoes.push([n, s.lado, a]);
  for (const [n, a] of s.acoesRem) if (n >= s.n) acoes.push([n, 1 - s.lado, a]);
  return {
    v: LOG_V, lado: s.lado, n: s.n, D: s.D,
    loc: s.loc.buf.slice(0, s.prod * BYTES), rem: s.rem.buf.slice(0, s.remSeq * BYTES),
    acoes, hashes: [...s.hashesLoc],
  };
}

/** O log é válido para a sessão de quem volta (lado = o meu)? Confere tudo: o outro aparelho é que mandou. */
export function logValido(log, lado) {
  if (!log || typeof log !== 'object' || log.v !== LOG_V || log.lado !== 1 - lado) return false;
  if (!(log.loc instanceof Uint8Array) || !(log.rem instanceof Uint8Array)) return false;
  if (log.loc.length % BYTES || log.rem.length % BYTES) return false;
  const nDele = log.loc.length / BYTES, nMeu = log.rem.length / BYTES;
  if (nDele > LOG_MAX_PASSOS || nMeu > LOG_MAX_PASSOS) return false;
  if (!Number.isInteger(log.n) || log.n < 0 || log.n > Math.min(nDele, nMeu)) return false;
  if (!Number.isInteger(log.D) || log.D < D_MIN || log.D > D_MAX) return false;
  for (let i = 0; i < nDele; i++) if (!entradaValida(log.loc, i * BYTES)) return false;
  for (let i = 0; i < nMeu; i++) if (!entradaValida(log.rem, i * BYTES)) return false;
  if (!Array.isArray(log.acoes) || !Array.isArray(log.hashes)) return false;
  for (const x of log.acoes) {
    if (!Array.isArray(x) || x.length !== 3) return false;
    const [n, t, a] = x;
    if (!Number.isInteger(n) || n < 0 || (t !== 0 && t !== 1) || !a || typeof a !== 'object' || a.time !== t) return false;
    if (n >= (t === lado ? nMeu : nDele)) return false;
  }
  for (const x of log.hashes) {
    if (!Array.isArray(x) || x.length !== 2 || !Number.isInteger(x[0]) || x[0] < 0 || x[0] % HASH_CADA) return false;
    if (!Number.isInteger(x[1]) || x[1] < 0 || x[1] > 0xffffffff) return false;
  }
  return true;
}

/**
 * Quem volta (item 44): a sessão `s` (a de criarSessao, com o MEU lado) passa a ser a do log — as minhas entradas são as que o
 * outro guardou de mim, as dele as que ele mandou; o passo volta a 0 (o mundo novo, recriado do pedido, também está no 0) e a
 * página refaz os passos SEM desenhar (podePassar → entradas → passoOnline → passou → registrarHash, conferindo com os hashes
 * do outro) até o alvo `s.voltaAlvo`; depois completarVolta. O atraso fica o maior entre o meu e o do outro (a rede de agora).
 * Devolve false (e não mexe em nada) se o log não vale.
 */
export function retomarSessao(s, log) {
  if (!logValido(log, s.lado)) return false;
  const nMeu = log.rem.length / BYTES, nDele = log.loc.length / BYTES;
  const loc = criarFita(), rem = criarFita();
  garantir(loc, nMeu); garantir(rem, nDele);
  loc.buf.set(log.rem, 0); loc.tem.fill(1, 0, nMeu);
  rem.buf.set(log.loc, 0); rem.tem.fill(1, 0, nDele);
  s.loc = loc; s.rem = rem;
  s.n = 0; s.prod = nMeu; s.remSeq = nDele; s.ackDoOutro = nMeu;
  s.D = Math.max(s.D, log.D);
  s.acoesLoc = new Map(); s.acoesRem = new Map(); s.feitas = [];
  for (const [n, t, a] of log.acoes) (t === s.lado ? s.acoesLoc : s.acoesRem).set(n, a);
  s.hashesLoc = new Map(); s.hashesRem = new Map(log.hashes.map(([n, h]) => [n, h >>> 0])); s.dessinc = null;
  s.tEco = null; s.tEcoChegou = 0; s.rtt = null; s.rtts = []; s.ultimoPacote = null; s.nRemoto = 0; s.estadoRemoto = 0;
  s.vantagem = null; s.paradoDesde = null;
  s.voltaAlvo = Math.min(nMeu, nDele);
  return true;
}

/** Depois dos passos refeitos: as minhas entradas até n + D (neutras, como as D primeiras da partida). Devolve quantas produziu. */
export function completarVolta(s) {
  let k = 0;
  while (s.prod < s.n + s.D) { produzir(s, NEUTRA); k++; }
  return k;
}

/**
 * Quem ficou, quando o outro avisa que voltou (o 'retomado' do canal confiável, depois dos passos refeitos e antes dos pacotes
 * novos dele): os pacotes do jogo voltam a entrar e a média da vantagem de quadro recomeça (a de antes mediu o outro parado).
 */
export function outroVoltou(s) {
  s.esperaVolta = false;
  s.vantagem = null;
}

// ------------------------------------------------------------------ o log pela rede (texto: o canal de controle é JSON)
// As entradas se repetem muito (o analógico parado, o bit IA, a bola parada): cada sequência de entradas IGUAIS vai uma vez, com
// a contagem (varint) antes dos 9 bytes; depois, base64. Uma partida de 2 × 4 min (~31 mil passos por lado) cabe em dezenas de KB.
function compactar(buf) {
  const n = buf.length / BYTES, saida = [];
  let i = 0;
  while (i < n) {
    let j = i + 1;
    while (j < n && iguais(buf, i, j)) j++;
    let k = j - i;
    while (k >= 0x80) { saida.push((k & 0x7f) | 0x80); k >>>= 7; }
    saida.push(k);
    for (let b = 0; b < BYTES; b++) saida.push(buf[i * BYTES + b]);
    i = j;
  }
  return Uint8Array.from(saida);
}
function iguais(buf, i, j) {
  for (let b = 0; b < BYTES; b++) if (buf[i * BYTES + b] !== buf[j * BYTES + b]) return false;
  return true;
}
/** O contrário de compactar, com `n` entradas exatas (null se não fecha). */
function expandir(c, n) {
  if (!Number.isInteger(n) || n < 0 || n > LOG_MAX_PASSOS) return null;
  const out = new Uint8Array(n * BYTES);
  let o = 0, i = 0;
  while (i < c.length) {
    let k = 0, sh = 0, b;
    do { if (i >= c.length || sh > 21) return null; b = c[i++]; k |= (b & 0x7f) << sh; sh += 7; } while (b & 0x80);
    if (k < 1 || i + BYTES > c.length || o + k > n) return null;
    for (let r = 0; r < k; r++) for (let x = 0; x < BYTES; x++) out[(o + r) * BYTES + x] = c[i + x];
    o += k; i += BYTES;
  }
  return o === n ? out : null;
}
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function paraB64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 3) {
    const a = u8[i], b = i + 1 < u8.length ? u8[i + 1] : 0, c = i + 2 < u8.length ? u8[i + 2] : 0;
    s += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + (i + 1 < u8.length ? B64[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < u8.length ? B64[c & 63] : '=');
  }
  return s;
}
const B64_INV = (() => { const t = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) t[B64.charCodeAt(i)] = i; return t; })();
function deB64(s) {
  if (typeof s !== 'string' || s.length % 4) return null;
  const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0, n = s.length / 4 * 3 - pad;
  const out = new Uint8Array(n);
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    let x = 0;
    for (let k = 0; k < 4; k++) {
      const c = s.charCodeAt(i + k);
      let v;
      if (c === 61) { if (i + 4 !== s.length || k < 4 - pad) return null; v = 0; }   // '=' só no fim
      else { v = c < 128 ? B64_INV[c] : -1; if (v < 0) return null; }
      x = (x << 6) | v;
    }
    if (o < n) out[o++] = (x >> 16) & 255;
    if (o < n) out[o++] = (x >> 8) & 255;
    if (o < n) out[o++] = x & 255;
  }
  return out;
}
/** O log como objeto de texto (JSON) para o canal de controle. */
export function logParaTexto(log) {
  return {
    v: log.v, lado: log.lado, n: log.n, D: log.D,
    nLoc: log.loc.length / BYTES, loc: paraB64(compactar(log.loc)), nRem: log.rem.length / BYTES, rem: paraB64(compactar(log.rem)),
    acoes: log.acoes, hashes: log.hashes,
  };
}
/** O contrário (null se não fecha; a validação de verdade é a do logValido no retomarSessao). */
export function logDoTexto(o) {
  if (!o || typeof o !== 'object') return null;
  const cl = deB64(o.loc), cr = deB64(o.rem);
  if (!cl || !cr) return null;
  const loc = expandir(cl, o.nLoc), rem = expandir(cr, o.nRem);
  if (!loc || !rem) return null;
  return { v: o.v, lado: o.lado, n: o.n, D: o.D, loc, rem, acoes: o.acoes, hashes: o.hashes };
}
