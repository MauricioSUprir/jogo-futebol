// GOLAÇO — a TELA ANTES DO JOGO (item 64; dono, 23/10, com o print da pré-partida do EA FC: "quero que fique NESSE NÍVEL; só
// altere para o Total Match com cores e etc, mas é do mesmo nível"; contrato "Tela antes do jogo (item 64)" no CONTRATOS.md):
// a parte PURA — as contas do layout (regimes do celular deitado e as proporções do FC 24 no PC), a projeção do campinho em
// perspectiva, as fichas na formação, a Visão tática (a vista com/sem a bola do FC 25, pela MESMA posicaoTatica da IA), a linha
// de informação com o corte por prioridade, o selo da tática, o árbitro FICTÍCIO e os dados da partida para a tela.
// Sem three.js nem DOM; nunca escreve no mundo nem gasta o m.rng (o árbitro sai de uma mistura própria da semente). Fora do fecho
// do hash (nenhum módulo da simulação importa este); as constantes moram aqui (o config.js é do fecho).
import { PASSO } from './config.js';
import { FORMACOES } from './formacoes.js';
import { ELENCOS, fichaDe, notaExibida, notaTime, estrelas, h32 } from './elenco.js';
import { posicaoTatica, TATICA_PADRAO } from './tatica.js';
import { larguraCond, larguraCondInteira } from './letra-cond.js';
import { raridade } from './carta-tm.js';

/** As constantes da tela (medidas da maquete da proposta FC e as contas da proposta do celular; spec §1). */
export const PREPARTIDA = Object.freeze({
  // celular deitado: altura útil ≤ celularMaxH (ou janela de PC com menos de pcMinW de largura)
  celularMaxH: 480, pcMinW: 560,
  // os regimes do celular pela altura útil (Hu = innerHeight − sa-t − sa-b)
  regimes: Object.freeze({ normal: 352, compacto: 316, minimo: 277 }),
  // o campinho: o topo do trapézio = topo × a base; o meio-campo a ~41% do alto (perspectiva verdadeira)
  topo: 0.70,
  // a base no celular = a largura útil × baseCel; no PC = min(basePcW · W, basePcH · H)
  baseCel: 0.86, basePcW: 0.64, basePcH: 1.03,
  // a folga vertical entre as 5 fileiras (px)
  folga: Object.freeze({ cel: 2, pc: 4 }),
  // a ficha pela fileira hc: nome = clamp(min, round(k·hc), max); a linha do nome; o filete; a nota; a largura (em) do nome
  nome: Object.freeze({ minCel: 10, minPc: 11, k: 0.235, max: 20, linha: 1.15, em: 5.2 }),
  filete: Object.freeze({ cel: 2, pc: 3 }),
  // a Visão tática: o disco (px) e o piso; o afastamento máximo de um disco do ponto dele (só desenho)
  disco: Object.freeze({ celMin: 21, celMax: 25, pc: 32, piso: 18, folga: 1, afasta: 4 }),
  // a janela da Visão tática: o bloco ± janela m
  janela: 6,
  // (item 103) o nome embaixo de cada disco da Visão tática: só no PC e nos celulares com a tela de altura ≥ altMin (no 568×320 e no
  // 640×360, só o número); a letra (celular 11; PC pelo disco, ≥ 12), a plaquinha (padX de cada lado, padY em cima e embaixo), a
  // folga até o vizinho e o mínimo para mostrar (minEm letras de largura; abaixo disso o nome sai e fica o número)
  etiqueta: Object.freeze({ altMin: 370, celLetra: 11, pcMin: 12, pcK: 0.42, padX: 4, padY: 1, linha: 1.15, folga: 2, minEm: 2.2, maxEm: 6.2 }),
  // o 3D atrás da tela: 30 qps
  qps: 30,
  // a reserva: o módulo que não chega até reservaMs depois do 3D pronto → a abertura de texto de hoje
  reservaMs: 1500,
  // o armado (Simular partida, Voltar ao TM, Sair): o 2º toque até armadoMs depois do 1º
  armadoMs: 3000,
});

// ------------------------------------------------------------------------------------------------ medidas de texto
// a largura do nome em TM Cond 800 (a tabela de avanços) mora no letra-cond.js: a escalação do pré-jogo (item 29) usa a mesma
// conta sem baixar esta tela; reexportada aqui para quem já importa daqui
export { larguraCond };
/** Largura aproximada (px) do texto em Inter 600–800 a `px` (a conta do corte da info e do ícone das abas; a tela mede de verdade). */
export function larguraInter(texto, px, peso = 600) {
  let w = 0;
  for (const ch of String(texto)) {
    if (ch === ' ') w += 0.28;
    else if ('iIlj.,:;|!\'·'.includes(ch)) w += 0.3;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.68;
    else if (ch >= '0' && ch <= '9') w += 0.62;
    else w += 0.56;
  }
  return w * px * (peso >= 800 ? 1.06 : 1);
}

// ------------------------------------------------------------------------------------------------ regime e layout
/** O regime da tela: 'pc' (altura útil > 480 e largura ≥ 560) ou o do celular deitado pela altura útil. */
export function regime(W, H, sa = {}) {
  const hu = H - (sa.t || 0) - (sa.b || 0);
  if (hu > PREPARTIDA.celularMaxH && W >= PREPARTIDA.pcMinW) return 'pc';
  const R = PREPARTIDA.regimes;
  return hu >= R.normal ? 'normal' : hu >= R.compacto ? 'compacto' : hu >= R.minimo ? 'minimo' : 'emergencia';
}

// as réguas do celular por regime (px CSS; spec §1.1: margem · barra · vão · info · vão · campinho · vão · abas · margem)
const CEL = {
  normal: { m: 8, mb: 6, barra: 36, g1: 4, info: 14, fInfo: 12, g2: 6, g3: 6, abas: 44, fAba: 15, fHora: 20, escudo: 28, menu: 40, gb: 6, fComp: 11 },
  compacto: { m: 6, mb: 6, barra: 30, g1: 3, info: 13, fInfo: 11, g2: 4, g3: 4, abas: 40, fAba: 14, fHora: 18, escudo: 24, menu: 34, gb: 5, fComp: 11 },
  // (a competição com 11 px também no mínimo e na emergência: a letra mínima do celular — revisão A5)
  minimo: { m: 4, mb: 4, barra: 28, g1: 2, info: 13, fInfo: 11, g2: 2, g3: 2, abas: 36, fAba: 14, fHora: 18, escudo: 22, menu: 34, gb: 5, fComp: 11 },
  emergencia: { m: 4, mb: 4, barra: 28, g1: 0, info: 0, fInfo: 11, g2: 3, g3: 2, abas: 36, fAba: 13, fHora: 18, escudo: 22, menu: 34, gb: 5, fComp: 11 },
};

/**
 * O layout da tela inteira (px CSS) — spec §1. sa = {l, r, t, b} (a área segura), formacao = o id da formação (as fichas pelas
 * fila/col das vagas dela), nAbas = 3 ou 4. opc = {vagas (a lista de vagas a desenhar: o Livre só com quem está em campo, os
 * Pênaltis a fila), canto: há o botão [<] (TM Livre/Pênaltis, online)}. Devolve as caixas de cada peça, a ficha e as fichas.
 */
export function layoutPrepartida(W, H, sa = {}, formacao = '4-3-3', nAbas = 3, opc = {}) {
  sa = { l: sa.l || 0, r: sa.r || 0, t: sa.t || 0, b: sa.b || 0 };
  const reg = regime(W, H, sa);
  const pc = reg === 'pc';
  const L = { W, H, sa, regime: reg, pc };
  if (!pc) {
    const c = CEL[reg];
    const barra = reg === 'normal' && H - sa.t < 380 ? 34 : c.barra;
    L.xL = Math.max(12, sa.l + 8); L.xR = W - Math.max(12, sa.r + 8);
    L.usavel = L.xR - L.xL;
    const yB = sa.t + c.m;
    L.barra = { y: yB, h: barra, escudo: c.escudo, camisa: c.escudo - 4, ctl: c.escudo, hora: c.fHora, g: c.gb, nomes: false };
    L.botaoTime = { h: reg === 'normal' ? Math.max(barra, 36) : Math.max(barra, 30) };
    L.menu = { lado: c.menu, x: L.xR - c.menu, y: yB + (barra - c.menu) / 2 };
    if (L.menu.y < sa.t + 2) L.menu.y = sa.t + 2;
    L.info = c.info ? { y: yB + barra + c.g1, h: c.info, letra: c.fInfo, linhas: 1 } : { y: yB + barra, h: 0, letra: c.fInfo, linhas: 0 };
    // a info nunca passa por baixo do ≡ nem do canto [<]: a largura fica entre eles
    L.info.x = L.xL + c.menu + 6; L.info.w = L.usavel - 2 * (c.menu + 6);
    const yCampo = L.info.y + L.info.h + c.g2;
    const hAbas = c.abas;
    const yAbas = H - sa.b - c.mb - hAbas;
    L.campo = { top: yCampo, h: yAbas - c.g3 - yCampo, cx: (L.xL + L.xR) / 2 };
    L.campo.B = L.usavel * PREPARTIDA.baseCel;
    L.abas = { x: L.xL, y: yAbas, w: L.usavel, h: hAbas, vao: 6, letra: c.fAba };
    L.comp = { x: L.xL, y: yB, h: barra, letra: c.fComp };
    L.cmd = null;
    L.folga = PREPARTIDA.folga.cel;
  } else {
    const vh = H / 100;
    L.xL = Math.max(0.05 * W, sa.l + 12); L.xR = Math.min(0.95 * W, W - sa.r - 12);
    L.usavel = L.xR - L.xL;
    const esc = Math.max(30, 5.8 * vh);
    // (item 104: o selo da competição a 5–11% da altura e o nome a 2,9vh — antes um ícone de 1,6 em e o nome a 2vh)
    L.comp = { x: 0, y: 5 * vh, h: 6 * vh, letra: Math.max(16, 2.9 * vh), centro: true };
    L.menu = { lado: 44, x: L.xR - 44, y: 5 * vh + (6 * vh - 44) / 2 };
    const hb = Math.max(40, 6.5 * vh);
    L.barra = { y: 15.5 * vh, h: hb, escudo: esc, camisa: Math.max(28, 5.8 * vh), ctl: Math.max(28, 5.8 * vh), hora: Math.max(20, 3.75 * vh), g: Math.round(H * 0.011), nomes: true, letraNome: Math.max(14, 2.1 * vh) };
    L.botaoTime = { h: Math.max(hb, 44) };
    const fInfo = Math.max(13, 1.95 * vh);
    L.info = { y: 24.6 * vh, h: Math.round(fInfo * 1.25) * 2, letra: fInfo, linhas: 2, x: L.xL, w: L.usavel };
    L.campo = { top: 32 * vh, h: 46 * vh, cx: W / 2 };
    L.campo.B = Math.min(PREPARTIDA.basePcW * W, PREPARTIDA.basePcH * H, L.usavel);
    const hAbas = Math.max(44, 7.3 * vh);
    L.abas = { x: L.xL, y: 83.5 * vh, w: L.usavel, h: hAbas, vao: Math.round(W * 0.006), letra: Math.max(15, 2.5 * vh) };
    L.cmd = { y: 95.4 * vh, letra: Math.max(12, 1.9 * vh), x: L.xL };
    L.folga = PREPARTIDA.folga.pc;
  }
  // o canto [<]: no celular à esquerda da competição (na linha da barra); no PC no alto à esquerda
  if (opc.canto) {
    const lado = L.menu.lado;
    L.canto = { lado, x: L.xL, y: L.menu.y };
    if (!pc) { L.comp.x = L.xL + lado + 6; }
  } else L.canto = null;
  // as abas: n blocos lado a lado com o vão; o ícone sai quando não cabe
  L.abas.n = nAbas;
  L.abas.larguraAba = (L.abas.w - (nAbas - 1) * L.abas.vao) / nAbas;
  // ---- o campinho: o trapézio (base B embaixo, topo T = topo · B) e as 5 fileiras iguais
  const C = L.campo;
  C.T = PREPARTIDA.topo * C.B;
  const hc = Math.floor((C.h - 4 * L.folga) / 5);
  L.hc = hc;
  L.ficha = medidasFicha(hc, pc, reg);
  C.s = (C.h - hc) / 4;
  // as fichas pela fila/col das vagas
  const vagas = opc.vagas ?? FORMACOES[formacao]?.vagas ?? FORMACOES['4-3-3'].vagas;
  L.fichas = vagas.map(v => { const p = posFicha(L, v.fila, v.col); return { vaga: v.id, fila: v.fila, col: v.col, x: p.x, y: p.y }; });
  // os cantos de baixo do campinho (ao lado do goleiro): a formação e o selo à esquerda, o geral e as estrelas à direita
  const yDef = posFicha(L, 1, 0).y + hc / 2 + 2;
  const fForma = pc ? Math.round(hc * 0.42) : Math.round(Math.min(22, hc * 0.48));
  // (o selo: ≥ 11 px no celular e ≥ 12 no PC — a letra mínima da tela)
  const fSelo = pc ? Math.max(12, Math.round(hc * 0.2)) : 11;
  // (a largura do trapézio no ALTO do bloco, o ponto mais estreito dele: pela base, a borda inclinada atravessava o "4" do "4-3-3"
  // e o "7" do "GERAL 77" em 844×390 — revisão V4)
  const lCanto = larguraEm(C, yDef);
  L.cantos = {
    y: yDef, forma: fForma, selo: Math.max(10, fSelo),
    esq: { x: C.cx - lCanto / 2 + 8 }, dir: { x: C.cx + lCanto / 2 - 8 },
    h: Math.round(fForma * 1.05) + Math.round(Math.max(10, fSelo) * 1.3),
  };
  return L;
}

/** As medidas da ficha pela fileira hc (spec §1.1). Emergência: sem rosto (nota + nome). */
export function medidasFicha(hc, pc, reg = pc ? 'pc' : 'normal') {
  const N = PREPARTIDA.nome;
  const nome = Math.max(pc ? N.minPc : N.minCel, Math.min(N.max, Math.round(N.k * hc)));
  const linha = Math.round(N.linha * nome);
  const filete = pc ? PREPARTIDA.filete.pc : PREPARTIDA.filete.cel;
  const semRosto = reg === 'emergencia';
  const rosto = semRosto ? 0 : hc - linha - filete - 2;
  const nota = Math.max(11, Math.min(26, Math.round((semRosto ? hc - linha - filete - 2 : rosto) / 2)));
  const largura = Math.round(Math.max(rosto * 0.9 + 2 + nota * 0.95, nome * N.em));
  return { hc, nome, linha, filete, rosto, nota, largura, cabeca: Math.round(rosto * 0.9 + 2 + nota * 0.95), chanfro: Math.max(3, Math.round(rosto * 0.17)), semRosto };
}

/** Largura do trapézio na altura y (px). */
function larguraEm(C, y) { return C.T + (C.B - C.T) * (y - C.top) / C.h; }
/** O centro da ficha da fila/col: as filas 0 (goleiro, embaixo) a 4 (ataque, em cima); col −2…2 pela largura naquela altura. */
export function posFicha(L, fila, col) {
  const C = L.campo, hc = L.hc;
  const y = C.top + hc / 2 + (4 - fila) * C.s;
  const u = (larguraEm(C, y) - L.ficha.largura - 12) / 4;
  return { x: C.cx + col * u, y, u };
}

// ------------------------------------------------------------------------------------------------ projeção do campinho
/**
 * O ponto do campo (fx: 0 = a linha de fundo de cá, embaixo; 1 = a de lá, em cima; fz: −1…1, a esquerda à esquerda) → px, em
 * perspectiva verdadeira (o topo = PREPARTIDA.topo da base). janela = {f0, f1}: o trecho do campo que ocupa o campinho (a Visão
 * tática aproxima no bloco).
 */
export function projetar(L, fx0, fz, janela = null) {
  const C = L.campo, k = PREPARTIDA.topo, a = 1 / k - 1;
  const f0 = janela ? janela.f0 : 0, f1 = janela ? janela.f1 : 1;
  const fx = (fx0 - f0) / (f1 - f0);
  const sc = 1 / (1 + a * fx);
  const fy = (sc - k) / (1 - k);
  return [C.cx + fz * C.B / 2 * sc, C.top + C.h * fy];
}

/**
 * As linhas do campinho (para o SVG): o contorno, o meio-campo, o círculo e as áreas — o que cabe na janela. Devolve
 * {contorno: [[x, y] × 4], linhas: [[x1, y1, x2, y2]], polis: [[[x, y]…], fechado]}.
 */
export function linhasCampinho(L, janela = null) {
  const f0 = janela ? janela.f0 : 0, f1 = janela ? janela.f1 : 1;
  const P = (fx, fz) => projetar(L, fx, fz, janela);
  const out = { contorno: [P(f0, -1), P(f1, -1), P(f1, 1), P(f0, 1)], linhas: [], polis: [] };
  if (f0 <= 0.5 && f1 >= 0.5) { const a = P(0.5, -1), b = P(0.5, 1); out.linhas.push([a[0], a[1], b[0], b[1]]); }
  const area = (a, b, z) => [[P(a, -z), P(b, -z), P(b, z), P(a, z)], false];
  // as áreas também RECORTADAS pela janela (a Visão tática começa ~4,5 m antes da linha de fundo: sem elas o campo parecia cortado
  // no meio e o goleiro ficava sozinho num trapézio liso — revisão V9); o lado da janela fica aberto (é a borda do campinho)
  const G = 16.5 / 105, p = 5.5 / 105;
  if (f0 < G) out.polis.push(area(Math.max(0, f0), G, 20.16 / 34));
  if (f0 < p) out.polis.push(area(Math.max(0, f0), p, 9.16 / 34));
  if (f1 > 1 - G) out.polis.push(area(Math.min(1, f1), 1 - G, 20.16 / 34));
  if (f1 > 1 - p) out.polis.push(area(Math.min(1, f1), 1 - p, 9.16 / 34));
  if (0.5 - 9.15 / 105 >= f0 && 0.5 + 9.15 / 105 <= f1) {
    const c = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2; c.push(P(0.5 + Math.cos(t) * 9.15 / 105, Math.sin(t) * 9.15 / 34)); }
    out.polis.push([c, true]);
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ Visão tática
/** As posições da Visão tática (a MESMA posicaoTatica da IA e da prévia do Editar time, a bola no centro, atacando para cima). */
export function pontosVisao(formacao, tatica, fase, vagas = null) {
  const f = FORMACOES[formacao];
  const lista = vagas ?? f.vagas;
  const bola = { x: 0, z: 0 };
  return lista.map(v => { const p = posicaoTatica(formacao, v, tatica ?? TATICA_PADRAO, bola, fase === 'com' ? 'com' : 'sem', 1, { x: 0, z: 0 }); return { vaga: v.id, x: p.x, z: p.z }; });
}

/**
 * Os discos da Visão tática no campinho (spec §3): a janela no bloco (x mínimo/máximo ± PREPARTIDA.janela m), o diâmetro =
 * min(base, 0,9 · a menor distância entre centros) com o piso; abaixo do piso os dois discos se afastam na linha entre eles
 * (≤ PREPARTIDA.disco.afasta px cada; só desenho). Devolve {janela, d, letra, discos: [{vaga, x, y, x0, y0}], afastamento}.
 */
export function layoutVisao(L, pontos) {
  const D = PREPARTIDA.disco;
  let xmin = Infinity, xmax = -Infinity;
  for (const p of pontos) { xmin = Math.min(xmin, p.x); xmax = Math.max(xmax, p.x); }
  const janela = { f0: Math.max(0, (xmin - PREPARTIDA.janela + 52.5) / 105), f1: Math.min(1, (xmax + PREPARTIDA.janela + 52.5) / 105) };
  const base = L.pc ? D.pc : Math.max(D.celMin, Math.min(D.celMax, Math.round(L.hc * 0.5)));
  let discos, d;
  // (2 passadas: o disco da ponta inteiro dentro do campinho — a janela abre até a borda dele caber, com a folga do afastamento)
  for (let passada = 0; passada < 3; passada++) {
    discos = pontos.map(p => { const [x, y] = projetar(L, (p.x + 52.5) / 105, p.z / 34, janela); return { vaga: p.vaga, x, y, x0: x, y0: y }; });
    let dmin = Infinity;
    for (let i = 0; i < discos.length; i++) for (let j = i + 1; j < discos.length; j++) dmin = Math.min(dmin, Math.hypot(discos[i].x - discos[j].x, discos[i].y - discos[j].y));
    d = Math.max(D.piso, Math.min(base, Math.floor(0.9 * dmin)));
    let ymin = Infinity, ymax = -Infinity;
    for (const q of discos) { ymin = Math.min(ymin, q.y); ymax = Math.max(ymax, q.y); }
    const r = d / 2 + D.afasta + 1, C = L.campo;
    const sobraCima = ymin - r - C.top, sobraBaixo = C.top + C.h - (ymax + r);
    if (sobraCima >= 0 && sobraBaixo >= 0) break;
    const faixa = janela.f1 - janela.f0;
    if (sobraCima < 0 && janela.f1 < 1) janela.f1 = Math.min(1, janela.f1 + faixa * (-sobraCima / C.h) * 2);
    if (sobraBaixo < 0 && janela.f0 > 0) janela.f0 = Math.max(0, janela.f0 - faixa * (-sobraBaixo / C.h) * 1.5);
  }
  // o afastamento (só quando dois centros ficam a menos de d + folga)
  const precisa = d + D.folga;
  for (let it = 0; it < 24; it++) {
    let mexeu = false;
    for (let i = 0; i < discos.length; i++) for (let j = i + 1; j < discos.length; j++) {
      const a = discos[i], b = discos[j];
      let dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
      if (dist >= precisa - 1e-6) continue;
      if (dist < 1e-6) { dx = 1; dy = 0; dist = 1e-6; }
      const falta = (precisa - dist) / 2 + 0.01, ux = dx / dist, uy = dy / dist;
      const mover = (q, s) => {
        const nx = q.x + s * ux * falta, ny = q.y + s * uy * falta;
        const ox = nx - q.x0, oy = ny - q.y0, o = Math.hypot(ox, oy);
        if (o <= D.afasta) { q.x = nx; q.y = ny; } else { q.x = q.x0 + ox / o * D.afasta; q.y = q.y0 + oy / o * D.afasta; }
      };
      mover(a, -1); mover(b, 1);
      mexeu = true;
    }
    if (!mexeu) break;
  }
  let afastamento = 0;
  for (const q of discos) afastamento = Math.max(afastamento, Math.hypot(q.x - q.x0, q.y - q.y0));
  return { janela, d, letra: Math.max(10, Math.round(d * 0.55)), discos, afastamento };
}

/**
 * (item 103; o "nome, função e posição em cada ficha" da vista com/sem a bola do FC 25) Os NOMES embaixo dos discos da Visão
 * tática, sem encostar em nada: cada um numa plaquinha centrada no disco, embaixo dele (ou em cima, quando embaixo não cabe: o
 * goleiro no pé do campinho), da largura do nome até o lugar que sobra — ≥ folga dos outros discos e das outras plaquinhas na
 * mesma altura (duas plaquinhas na mesma linha dividem o vão ao meio), dentro do trapézio do campinho —; o nome que não cabe ganha
 * "…" (a tela) e, com menos de minEm letras de lugar, tenta ao lado do disco e, sem lugar, sai (fica o número). No celular com a tela
 * de altura < altMin, nenhum (só o número, como antes). V = layoutVisao; nomes = o nome de camisa de cada disco (a ordem de V.discos); medir(texto, px) → px (a
 * TM Cond 800 em caixa alta: larguraCondInteira, a conta que erra para o lado seguro). Puro.
 * Devolve {letra, h, etiquetas: [{mostra, cima, lado ('dir' | 'esq' | null), w (a caixa, px), x (o centro), y (o topo), wNome}]}.
 */
export function etiquetasVisao(L, V, nomes, medir = larguraCondInteira) {
  const E = PREPARTIDA.etiqueta;
  const nada = () => V.discos.map(() => ({ mostra: false, cima: false, lado: null, w: 0, x: 0, y: 0, wNome: 0 }));
  // (a altura da TELA: o iPhone deitado, 390 px com o entalhe embaixo, mostra; o Android de 360 dp e o 568×320, não)
  if (!L.pc && L.H < E.altMin) return { letra: 0, h: 0, etiquetas: nada() };
  const letra = L.pc ? Math.max(E.pcMin, Math.round(V.d * E.pcK)) : E.celLetra;
  const h = Math.ceil(letra * E.linha) + 2 * E.padY;
  const C = L.campo, r = V.d / 2, fo = E.folga, minW = letra * E.minEm + 2 * E.padX;
  const caixaDisco = q => ({ x0: q.x - r, x1: q.x + r, y0: q.y - r, y1: q.y + r });
  const sobreV = (a0, a1, b0, b1) => a0 < b1 + fo && b0 < a1 + fo;
  const out = [];
  // a ordem: de baixo para cima (o goleiro e a defesa primeiro); na mesma linha, da esquerda para a direita
  const ordem = V.discos.map((q, i) => i).sort((a, b) => (V.discos[b].y - V.discos[a].y) || (V.discos[a].x - V.discos[b].x));
  const postas = [];
  for (const i of ordem) {
    const q = V.discos[i];
    const wNome = Math.ceil(medir(String(nomes[i] ?? ''), letra)) + 2 * E.padX;
    const quer = Math.min(wNome, Math.round(letra * E.maxEm) + 2 * E.padX);
    let melhor = null;
    for (const cima of [false, true]) {
      const y0 = cima ? q.y - r - 2 - h : q.y + r + 2, y1 = y0 + h;
      if (y0 < C.top - 0.01 || y1 > C.top + C.h + 0.01) continue;
      // dentro do trapézio (a largura no ponto mais estreito da caixa: o alto dela)
      const lw = larguraEm(C, y0), esq = C.cx - lw / 2 + 2, dir = C.cx + lw / 2 - 2;
      let lim = 2 * Math.min(q.x - esq, dir - q.x);
      for (let j = 0; j < V.discos.length; j++) {
        if (j === i) continue;
        const b = caixaDisco(V.discos[j]);
        if (sobreV(y0, y1, b.y0, b.y1)) lim = Math.min(lim, 2 * (Math.abs(V.discos[j].x - q.x) - r - fo));
        // (o próprio disco do outro e a plaquinha DELE ainda por pôr na mesma altura: o vão dividido ao meio)
        const yj0 = V.discos[j].y + r + 2;
        if (!postas.some(p => p.i === j) && sobreV(y0, y1, yj0, yj0 + h)) lim = Math.min(lim, Math.abs(V.discos[j].x - q.x) - fo);
      }
      for (const p of postas) if (sobreV(y0, y1, p.y, p.y + h)) lim = Math.min(lim, 2 * (Math.abs(p.x - q.x) - p.w / 2 - fo));
      const w = Math.floor(Math.min(quer, lim));
      if (w >= Math.min(minW, wNome) && (!melhor || w > melhor.w)) melhor = { cima, w, y: y0 };
      if (melhor && melhor.w >= quer) break;
    }
    const e = melhor ? { mostra: true, cima: melhor.cima, lado: null, w: melhor.w, x: q.x, y: melhor.y, wNome } : { mostra: false, cima: false, lado: null, w: 0, x: q.x, y: 0, wNome, quer };
    out[i] = e;
    if (e.mostra) postas.push({ i, x: q.x, y: e.y, w: e.w });
  }
  // 2ª passada: quem não coube embaixo nem em cima tenta AO LADO do disco (à direita, depois à esquerda), na altura do meio dele — o
  // centroavante do 4-2-3-1 logo acima do meia, os volantes do 4-4-2 entre os atacantes —, contra tudo o que já está posto
  for (const i of ordem) {
    const e = out[i];
    if (e.mostra) continue;
    const q = V.discos[i];
    const y0 = q.y - h / 2, y1 = y0 + h;
    if (y0 < C.top - 0.01 || y1 > C.top + C.h + 0.01) continue;
    const lw = larguraEm(C, y0), esq = C.cx - lw / 2 + 2, dir = C.cx + lw / 2 - 2;
    let melhor = null;
    for (const lado of ['dir', 'esq']) {
      const xa = lado === 'dir' ? q.x + r + 2 : q.x - r - 2;
      let lim = lado === 'dir' ? dir - xa : xa - esq;
      const ob = [];
      for (let j = 0; j < V.discos.length; j++) if (j !== i) ob.push(caixaDisco(V.discos[j]));
      for (const p of postas) ob.push({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y, y1: p.y + h });
      for (const b of ob) {
        if (!sobreV(y0, y1, b.y0, b.y1)) continue;
        if (lado === 'dir') { if (b.x1 > xa - 0.01) lim = Math.min(lim, b.x0 - fo - xa); }
        else if (b.x0 < xa + 0.01) lim = Math.min(lim, xa - fo - b.x1);
      }
      const w = Math.floor(Math.min(e.quer, lim));
      if (w >= Math.min(minW, e.wNome) && (!melhor || w > melhor.w)) melhor = { lado, w, x: lado === 'dir' ? xa + w / 2 : xa - w / 2 };
    }
    if (melhor) {
      out[i] = { mostra: true, cima: false, lado: melhor.lado, w: melhor.w, x: melhor.x, y: y0, wNome: e.wNome };
      postas.push({ i, x: melhor.x, y: y0, w: melhor.w });
    }
  }
  for (const e of out) delete e.quer;
  return { letra, h, etiquetas: out };
}

// ------------------------------------------------------------------------------------------------ linha de informação
export const SEP_INFO = ' | ';
/**
 * A linha (ou as 2 linhas do PC) de informação com o corte por PRIORIDADE (sai inteiro, nunca pela metade): (1) o período, (2)
 * a dificuldade longa ("Dificuldade: Normal", a do PC) vira a curta ("Dif. Normal"; item 33 e 117), (3) "Árbitro: Nome Sobrenome" vira
 * "Árb. N. Sobrenome", (4) o árbitro, (5) a data, (6) o estádio ganha "…" até 40% da linha. A duração e a dificuldade nunca
 * saem. campos = {estadio, data, arbitro, duracao, periodo, dificuldade, dificuldadeCurta}; medir(texto) → px; larguraSep = a largura
 * do separador COMO ELE É DESENHADO (a tela: a barra com 0,45 em de margem de cada lado; sem ela, medir(SEP_INFO) — a conta com
 * ' | ' dava 10 px a um separador de 13,9 no DOM e o CSS cortava o fim da linha: revisão A3).
 * Devolve {linhas: [[partes]], cortes: [os passos aplicados], estadioCortado}.
 */
export function linhaInfo(campos, largura, medir, nLinhas = 1, larguraSep = null) {
  const c = { ...campos };
  const cortes = [];
  const arb = c.arbitro ? `Árbitro: ${c.arbitro}` : null;
  let arbTexto = arb;
  const sepW = larguraSep ?? medir(SEP_INFO);
  const montar = () => {
    const l1 = [c.estadio, c.data, arbTexto].filter(Boolean);
    const l2 = [c.duracao, c.dificuldade, c.periodo].filter(Boolean);
    return nLinhas >= 2 ? [l1, l2] : [[...l1, ...l2]];
  };
  const larg = l => l.reduce((s, p) => s + medir(p), 0) + Math.max(0, l.length - 1) * sepW;
  const cabe = () => montar().every(l => larg(l) <= largura + 0.5);
  // (no PC, em 2 linhas, o período mora na 2ª: só sai se ela não couber)
  const segundaCabe = () => nLinhas < 2 || larg(montar()[1]) <= largura + 0.5;
  if (!cabe() && c.periodo && (nLinhas < 2 || !segundaCabe())) { c.periodo = null; cortes.push('periodo'); }
  // (a dificuldade mora na 2ª linha no PC: como o período, só encurta se ela não couber)
  if (!cabe() && c.dificuldadeCurta && c.dificuldade && c.dificuldade !== c.dificuldadeCurta && (nLinhas < 2 || !segundaCabe())) { c.dificuldade = c.dificuldadeCurta; cortes.push('dificuldadeCurta'); }
  if (!cabe() && arb) { arbTexto = `Árb. ${abreviar(c.arbitro)}`; cortes.push('arbitroCurto'); }
  if (!cabe() && arbTexto) { arbTexto = null; cortes.push('arbitro'); }
  if (!cabe() && c.data) { c.data = null; cortes.push('data'); }
  let estadioCortado = false;
  if (!cabe() && c.estadio) {
    // o estádio com "…": até 40% da linha (o resto da linha cabe sempre: a duração é curta)
    const linhas = montar();
    const outros = larg(linhas[0].filter(p => p !== c.estadio)) + (linhas[0].length > 1 ? sepW : 0);
    const alvo = Math.max(largura * 0.4, largura - outros);
    let t = c.estadio;
    while (t.length > 1 && medir(t + '…') > alvo) t = t.slice(0, -1).trimEnd();
    c.estadio = t + '…'; estadioCortado = true; cortes.push('estadio');
  }
  return { linhas: montar(), cortes, estadioCortado };
}
/**
 * O clássico na tela: "Clássico · <nome>"; o nome que já começa com "Clássico" (os do TM: "Clássico Mineiro", "Clássico San-São",
 * "Clássico Vovô") fica como veio — antes saía "Clássico · Clássico Mineiro" (revisão V10); sem nome, "Clássico".
 */
export function textoClassico(c) {
  const n = String(c ?? '').trim();
  return !n || /^cl[aá]ssico$/i.test(n) ? 'Clássico' : /^cl[aá]ssico\b/i.test(n) ? n : `Clássico · ${n}`;
}
/** "Ricardo Salgado" → "R. Salgado" (o 1º nome vira a inicial). */
function abreviar(nome) {
  const p = String(nome).trim().split(/\s+/);
  return p.length > 1 ? `${p[0][0]}. ${p.slice(1).join(' ')}` : nome;
}

// ------------------------------------------------------------------------------------------------ selo e árbitro
export const SELOS = Object.freeze({
  pressaoAlta: 'Pressão alta', retranca: 'Retranca', contra: 'Contra-ataque', pontas: 'Jogo pelas pontas',
  ofensiva: 'Ofensiva', dentro: 'Jogo por dentro', equilibrada: 'Equilibrada',
});
/** O selo da tática (as Tactical Visions do FC 24 trazidas ao que o jogo tem): a 1ª regra que casa. */
export function seloTatica(t) {
  t = t ?? TATICA_PADRAO;
  let id = 'equilibrada';
  if (t.pressao === 2) id = 'pressaoAlta';
  else if (t.mentalidade <= -1 && t.linha === 0) id = 'retranca';
  else if (t.mentalidade <= -1) id = 'contra';
  else if (t.largura === 2) id = 'pontas';
  else if (t.mentalidade >= 1) id = 'ofensiva';
  else if (t.largura === 0) id = 'dentro';
  return { id, nome: SELOS[id] };
}

// 32 árbitros FICTÍCIOS (nada licenciado; conferidos contra o quadro FIFA 2026 da CBF: tools/dados/arbitros-reais.txt)
export const ARBITROS = Object.freeze([
  'Ricardo Salgado', 'Fernando Areias', 'Marcelo Quaresma', 'Tiago Bonfim', 'Leonardo Valverde', 'Rafael Junqueira',
  'Paulo Viegas', 'Henrique Saldanha', 'Gustavo Penteado', 'Alexandre Mourão', 'Eduardo Aranha', 'Sérgio Lemos',
  'Vítor Cavalcante', 'Daniel Prates', 'Fábio Antunes Leal', 'Juliano Taveira', 'Renato Esteves', 'César Barcelos',
  'Rodrigo Fontoura', 'Márcio Galvão', 'Camila Barreira', 'Patrícia Vasconcelos', 'Juliana Teles', 'Mariana Coimbra',
  'Otávio Bragança', 'Wellington Faria', 'Jorge Amarante', 'Sílvio Mattos', 'Igor Bastião', 'André Lustosa',
  'Hugo Carneiro', 'Mauro Pacheco',
]);
function hashTexto(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
/** O árbitro da partida (fictício): o mesmo para a mesma semente e os mesmos elencos (fora do m.rng: nunca muda o jogo). */
export function arbitroDe(semente, elencos = []) {
  let h = (semente >>> 0) || 1;
  for (const e of elencos) h = h32(h, hashTexto(String(e)));
  return ARBITROS[h32(h, 0x5a17) % ARBITROS.length];
}

// ------------------------------------------------------------------------------------------------ dados
// (a raridade pela nota exibida mora no carta-tm.js desde o item 105: o Editar time pinta as cartas com a mesma conta)
export { raridade };

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MESES_C = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
/** A data ({curta: "4 nov. 2026", longa: "4 de novembro de 2026"}) de um Date ou de "AAAA-MM-DD"; null sem data. */
export function textoData(d) {
  if (!d) return null;
  let a, m, dia;
  if (typeof d === 'string') {
    const r = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(d);
    if (!r) return null;
    a = +r[1]; m = +r[2] - 1; dia = +r[3];
  } else if (d instanceof Date && !Number.isNaN(d.getTime())) { a = d.getFullYear(); m = d.getMonth(); dia = d.getDate(); } else return null;
  if (m < 0 || m > 11 || dia < 1 || dia > 31) return null;
  return { curta: `${dia} ${MESES_C[m]} ${a}`, longa: `${dia} de ${MESES[m]} de ${a}` };
}
const num = v => (Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : String(Math.round(v * 10) / 10).replace('.', ','));
const NOMES_TATICA = {
  mentalidade: { '-2': 'Ultradefensiva', '-1': 'Defensiva', 0: 'Equilibrada', 1: 'Ofensiva', 2: 'Ultraofensiva' },
  pressao: ['Pressão Baixa', 'Pressão Média', 'Pressão Alta'],
  largura: ['Largura Estreita', 'Largura Normal', 'Largura Aberta'],
  linha: ['Linha Baixa', 'Linha Média', 'Linha Alta'],
};
/** As 4 escolhas da tática com os nomes do Editar time (a info da Visão tática). */
export function textoTatica(t) {
  t = t ?? TATICA_PADRAO;
  return [NOMES_TATICA.mentalidade[t.mentalidade] ?? 'Equilibrada', NOMES_TATICA.pressao[t.pressao] ?? '', NOMES_TATICA.largura[t.largura] ?? '', NOMES_TATICA.linha[t.linha] ?? ''];
}

/**
 * Os dados da tela (puros: só LEEM o mundo; nada do m.rng). ctx (o que é da página: textos, cores, escudos) = {humano, humanos,
 * modo ('partida' | 'tm' | 'rae' | 'livre' | 'penaltis' | 'online'), competicao, classico, hora ('dia' | 'noite'), estadio, data
 * (Date | 'AAAA-MM-DD' | null), trava (o id do travado do Rumo ao Estrelato), times: [{escudo, camisa, camisaGol, cor, pessoa}],
 * dificuldade ('facil' | 'normal' | 'dificil' | 'lenda' | null: a da IA contra a pessoa, item 33), notasOcultas (o Modo Leilão do
 * TM com o Overall escondido, PR 6: as fichas com nota null e a raridade neutra 'n', o time sem o geral nem as estrelas)}. A
 * dificuldade vira {curta: 'Dif. Normal', longa: 'Dificuldade: Normal'}; null no online (duas pessoas), no Livre e nos Pênaltis.
 */
export function dadosDaPartida(m, ctx = {}) {
  const humanos = ctx.humanos ?? [ctx.humano ?? 0];
  const disputa = m.disputa ?? null;
  const livre = m.livre ?? null;
  const fora = livre ? new Set(Object.keys(livre.fora ?? {}).map(Number)) : null;
  const elencosIds = [m.times?.[0]?.elenco, m.times?.[1]?.elenco];
  const times = [0, 1].map(t => {
    const tm = m.times?.[t];
    const el = tm ? ELENCOS[tm.elenco] : null;
    const extra = ctx.times?.[t] ?? {};
    const formacao = tm?.formacao ?? '4-3-3';
    const forma = FORMACOES[formacao];
    const fichas = [];
    if (tm && forma) {
      for (const v of forma.vagas) {
        const id = tm.vagas[v.id];
        if (id == null || (fora && fora.has(id))) continue;
        const f = fichaDe(id);
        if (!f) continue;
        const nota = ctx.notasOcultas ? null : notaExibida(f, v.pos);
        fichas.push({ vaga: v.id, fila: v.fila, col: v.col, pos: v.pos, id, num: f.num ?? '', nome: f.camisa ?? f.nome ?? '', nota, raridade: nota == null ? 'n' : raridade(nota), gol: v.pos === 'GOL', voce: ctx.trava != null && id === ctx.trava });
      }
    }
    const nt = ctx.notasOcultas ? { geral: null } : tm && forma ? notaTime(tm.vagas, forma) : { geral: 0 };
    return {
      t, nome: el?.nome ?? extra.nome ?? '', sigla: el?.sigla ?? extra.sigla ?? '', elenco: tm?.elenco ?? null,
      escudo: extra.escudo ?? null, camisa: extra.camisa ?? null, camisaGol: extra.camisaGol ?? null, cor: extra.cor ?? null,
      humano: humanos.includes(t), pessoa: extra.pessoa ?? null,
      formacao, tatica: { ...(tm?.tatica ?? TATICA_PADRAO) }, selo: seloTatica(tm?.tatica), geral: nt.geral, estrelas: nt.geral == null ? null : estrelas(nt.geral || 0),
      fichas, texto: null,
    };
  });
  if (livre) for (const t of [0, 1]) times[t].texto = `${times[t].fichas.length} contra ${times[1 - t].fichas.length}`;
  let fila = null;
  if (disputa) {
    // a fila da disputa: o goleiro + os 5 primeiros cobradores (a ordem do m.disputa: ler não gasta o m.rng)
    fila = {};
    for (const t of [0, 1]) {
      const tm = m.times[t];
      const gk = tm?.vagas?.GOL ?? null;
      const ordem = (disputa.ordem?.[t] ?? []).filter(id => id !== gk).slice(0, 5);
      fila[t] = { goleiro: gk, cobradores: ordem };
    }
  }
  const min = m.partida?.ticksPorTempo ? m.partida.ticksPorTempo * PASSO / 60 : 4;
  let duracao;
  if (disputa) {
    const sig = times[disputa.primeiro ?? 0]?.sigla ?? '';
    duracao = { curta: `5 cobranças · Começa: ${sig}`, longa: `5 cobranças alternadas · Começa: ${sig}` };
  } else if (livre) duracao = { curta: 'Sem relógio', longa: 'Sem relógio · sem impedimento nem faltas' };
  else duracao = { curta: `2 × ${num(min)} min`, longa: `2 tempos de ${num(min)} min` };
  return {
    modo: ctx.modo ?? (disputa ? 'penaltis' : livre ? 'livre' : 'partida'),
    competicao: ctx.competicao ?? 'Amistoso', classico: ctx.classico ?? null,
    hora: ctx.hora === 'dia' ? '16:00' : '21:30', periodo: ctx.hora === 'dia' ? 'Dia' : 'Noite',
    estadio: ctx.estadio ?? 'Estádio Golaço',
    data: textoData(ctx.data ?? null),
    arbitro: livre ? null : arbitroDe(m.semente ?? 1, elencosIds),
    duracao, dificuldade: textoDificuldade(ctx.dificuldade, !!disputa || !!livre || humanos.length > 1),
    times, disputa: disputa ? { comeca: disputa.primeiro ?? 0, fila } : null,
    trava: ctx.trava ?? null,
  };
}

const NOME_DIF = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil', lenda: 'Lenda' };
/**
 * A dificuldade na linha de informação (item 33): {curta, longa} ou null (sem nível, no online, no Livre e nos Pênaltis). A curta
 * (o celular; no PC, quando a 2ª linha não cabe) é "Dif. Normal" desde o item 117 — sozinho, "Normal" ao lado da duração não dizia
 * do que era (revisão A7 do item 33).
 */
export function textoDificuldade(n, semNivel = false) {
  if (semNivel || !NOME_DIF[n]) return null;
  return { curta: `Dif. ${NOME_DIF[n]}`, longa: `Dificuldade: ${NOME_DIF[n]}` };
}

/** A edição do Editar time (escalacao.js edicaoDe) vira a ESCALAÇÃO do time antes do jogo (criarPartida {times}). */
export function edicaoParaTimes(ed) {
  if (!ed) return null;
  return { formacao: ed.formacao, vagas: { ...ed.vagas }, tatica: { ...ed.tatica } };
}
