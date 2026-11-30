// MOCAP (Etapa 5.3a/5.3b; dono, 29/11: "aumente em 100% a taxa de realismo dos jogadores ... de uma forma equilibrada e
// realista"): a CAMADA A, a locomoção capturada lida pela FASE da passada que o jogo já tem (j.fase: o pé 0 pousa nos
// inteiros pares, o pé 1 nos ímpares). PURO: sem three.js nem DOM, sem m.rng e sem Math.random — roda no navegador (main.js,
// sob demanda com os dados) e em Node (tools/teste-mocap.mjs). SÓ DESENHO e FORA do fecho do hash (tools/fecho-hash.mjs):
// a simulação nunca importa daqui; a camada escreve na CÓPIA desenhada da pose (e.atu do main.js, logo depois de
// pose(j, mundo, e.atu) e antes do anel do replay; nas cenas, pelo marchar do marcha.js — ligarMocap).
// Pesquisa e números: PESQUISA-ETAPA5.md, "Etapa 5.3a/5.3b — mocap"; contrato: CONTRATOS.md, "Mocap — Etapa 5.3".
//
// Os DADOS (assets/mocap/locomocao.js, gerado por tools/mocap/gerar.mjs): ciclos de UMA passada × 32 amostras pela fase
// (u = 0: o pé E pousa; u = 0,5: o D) × 13 ossos, quaternions "smallest three" de 32 bits. Na pelve, na coluna, na cabeça e
// nas clavículas, o DESVIO da média do ciclo (a postura média é a do jogo — a inclinação pela aceleração e a rolagem na curva
// do anim.js ficam —, a captura dá a oscilação); nos braços, a rotação local (braço no peito, antebraço no braço, mão no
// antebraço: o cotovelo dobrado da captura). Tipos: frente (pela velocidade, em 3 FAMÍLIAS de corredores — a personalidade
// de cada jogador mistura as 3 pelo id), costas, lado (andando para a direita; para a esquerda, o espelho) e parado (a
// respiração, pelo tempo).
//
// O que a camada mexe (a máscara da pesquisa, §5.1): a pelve SÓ GIRA, em volta do quadril de APOIO (o pivô pela fase, sem
// salto: o do balanço desce — a obliquidade —, a perna de apoio fica onde está); a coluna, o pescoço e a cabeça (o desvio em
// cada segmento, no referencial dele: a curva de uma cena por cima fica); as clavículas; os braços. As PERNAS e os PÉS são
// da simulação: os joelhos refeitos pela IK com os tornozelos presos (o pé plantado não sai do lugar), o ritmo é o do jogo.
// Peso zero (a pose do jogo inteira): o mergulho do goleiro, o carrinho, o pulo do cabeceio (a cabeça desenhada = a da
// simulação), o salto da barreira, o gesto do chute/passe e a pedalada (com rampas), o braço fora da passada (a conferência
// do marcha.js: as mãos do goleiro, a lateral, o arremesso, os gestos das cenas); de 6 a 8 m/s, passa para a pose do jogo
// (nenhuma captura livre acima de ~6 m/s).
//
// Fontes (o que se aproveitou de cada uma): Holden, Komura e Saito 2017 (PFNN) e Starke et al. 2022 (100STYLE, Local Motion
// Phases) — a FASE da passada como índice do ciclo, sem busca; Clavet 2016 (Motion Matching, GDC: "mostly the positions and
// velocities of the feet") — aqui o pé é da simulação e a fase casa os pés de graça; Bollo 2016/2018 (Inertialization, GDC)
// — a troca entre estados vira um pós-processo puro do tempo (as rampas daqui são funções do estado, sem memória: o replay e
// as cópias das cenas saem iguais); Rosen 2014 (GDC, animação procedural) — a captura só como camada por cima da física;
// Perry e Burnfield 2010 / Novacheck 1998 (a marcha e a corrida) — a pelve cai do lado do balanço no apoio, o braço em
// oposição à perna. As medidas contra a captura: tools/lib/mocap-medidas.mjs.
import { J, ik } from './anim.js';
import { JOGADOR, PASSO, CONDUCAO } from './config.js';
import { faseLocal, cargaPassada } from './jogador.js';
import { mergulhoAtivo } from './goleiro.js';
import { carrinhoAtivo } from './carrinho.js';
import { puloAtivo } from './cabeceio.js';
import { alturaSalto } from './bolas-paradas.js';
import { conferencia, sorteioMarcha } from './marcha.js';

export const OSSOS = ['pelve', 'lombar', 'torax', 'peito', 'cabeca', 'clavE', 'bracoE', 'anteE', 'maoE', 'clavD', 'bracoD', 'anteD', 'maoD'];
export const NOSSOS = OSSOS.length;
export const AMOSTRAS = 32;
/** O par de cada osso no espelho (E ↔ D). */
export const PAR = OSSOS.map(n => (n.endsWith('E') ? OSSOS.indexOf(n.slice(0, -1) + 'D') : n.endsWith('D') ? OSSOS.indexOf(n.slice(0, -1) + 'E') : OSSOS.indexOf(n)));

export const MOCAP = {
  ligado: true,               // (?mocap=0 e os testes desligam)
  vLoco: [0.2, 1.0],          // m/s — do ciclo parado (a respiração) ao andar
  vDir: [0.6, 1.6],           // m/s — a direção da velocidade (o recuo, o lado) vale aos poucos entre estas
  giro: [3, 6],               // rad/s — o corpo girando depressa (a meia-volta correndo) fica no ciclo de frente: a velocidade
                              // passa por trás do rumo por um instante e o de costas entrava e saía em ~5 passos
  vLado: [1.6, 2.6],          // m/s — o ciclo de lado sai, a corrida de frente entra
  filtroDir: 0.25,            // s — a constante do filtro das componentes para a frente e para o lado (o estado do jogo)
  acel: 3,                    // m/s² — o teto da mudança da velocidade da mistura (o estado do jogo)
  vSai: [6, 8],               // m/s — de um ao outro a camada vira a pose do jogo (nenhuma captura livre acima de ~6 m/s)
  familia: 0.15,              // a personalidade: o peso de cada família ∝ (isto + sorteio pelo id)² (2–3 corredores misturados)
  abreMin: 0.10,              // rad — o braço (úmero) afastado do lado ao menos isto no peito (a captura é de corpos mais
                              // magros que o manequim: o braço junto do corpo entrava no tronco)
  pivoMeio: 0.03,             // o peso do meio da pelve no pivô (sem pé no apoio, a pelve gira em volta do meio)
  pulo: 12,                   // ticks — antes do pulo do cabeceio a camada sai (no pulo, peso zero: a cabeça é a da simulação)
  salto: 0.04,                // m — o salto da barreira: a camada sai até aqui de altura
  folgaCoxa: 0.005,           // m — a folga do antebraço para a coxa (os raios do manequim; foraDaCoxa)
  // o estado no jogo (estadoJogo: main.js guarda um por jogador): a velocidade que escolhe os ciclos é filtrada (a da simulação
  // pula 0,5 m/s num passo numa trombada ou na parede de uma bola parada: o ciclo de costas andando virava o de costas correndo
  // num tick e o cotovelo pulava 40°) e o peso anda numa rampa (a conferência do braço, a velocidade de saída, a pedalada)
  filtroV: 0.12,              // s — a constante do filtro da velocidade
  rampa: 0.25,                // s — o peso vai de 0 a 1 (e de volta) em no mínimo tanto (o mergulho, o carrinho e o pulo zeram já)
  salto2: 2,                  // m — o corpo levado mais longe que isto num passo (a montagem de uma bola parada) ou a fase da
                              // passada recomeçada pela simulação (o recomeço): o estado recomeça do de agora
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// (Math.hypot é bem mais lento que a raiz da soma no V8: nas contas de todo passo, len3/len4)
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const len4 = (x, y, z, w) => Math.sqrt(x * x + y * y + z * z + w * w);
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LMAX = (JOGADOR.coxa + JOGADOR.canela) * 0.998;

// ------------------------------------------------------------------------------------------------------------ quaternions
// [x, y, z, w]; o referencial local de cada osso: x = frente, y = cima (o eixo do osso), z = direita (F × U = R)
export function qMul(a, b, o = new Float64Array(4), oa = 0, ia = 0, ib = 0) {
  const ax = a[ia], ay = a[ia + 1], az = a[ia + 2], aw = a[ia + 3], bx = b[ib], by = b[ib + 1], bz = b[ib + 2], bw = b[ib + 3];
  o[oa] = aw * bx + ax * bw + ay * bz - az * by;
  o[oa + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oa + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[oa + 3] = aw * bw - ax * bx - ay * by - az * bz;
  return o;
}
export const qConj = (q, o = new Float64Array(4)) => { o[0] = -q[0]; o[1] = -q[1]; o[2] = -q[2]; o[3] = q[3]; return o; };
/** v girado por q (escreve em o[oo..oo+2]). */
export function qRot(q, vx, vy, vz, o, oo = 0, iq = 0) {
  const x = q[iq], y = q[iq + 1], z = q[iq + 2], w = q[iq + 3];
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  o[oo] = vx + w * tx + (y * tz - z * ty);
  o[oo + 1] = vy + w * ty + (z * tx - x * tz);
  o[oo + 2] = vz + w * tz + (x * ty - y * tx);
  return o;
}
/** Quaternion da matriz de rotação com as COLUNAS (X, Y, Z) dadas. */
export function qDeColunas(X, Y, Z, o = new Float64Array(4), oo = 0) {
  return qDe9(X[0], X[1], X[2], Y[0], Y[1], Y[2], Z[0], Z[1], Z[2], o, oo);
}
/** O mesmo com as 9 componentes (X, Y, Z) soltas (sem alocar). */
function qDe9(m00, m10, m20, m01, m11, m21, m02, m12, m22, o, oo = 0) {
  const tr = m00 + m11 + m22;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); o[oo + 3] = 0.25 / s; o[oo] = (m21 - m12) * s; o[oo + 1] = (m02 - m20) * s; o[oo + 2] = (m10 - m01) * s; }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); o[oo + 3] = (m21 - m12) / s; o[oo] = 0.25 * s; o[oo + 1] = (m01 + m10) / s; o[oo + 2] = (m02 + m20) / s; }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); o[oo + 3] = (m02 - m20) / s; o[oo] = (m01 + m10) / s; o[oo + 1] = 0.25 * s; o[oo + 2] = (m12 + m21) / s; }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); o[oo + 3] = (m10 - m01) / s; o[oo] = (m02 + m20) / s; o[oo + 1] = (m12 + m21) / s; o[oo + 2] = 0.25 * s; }
  return qNorm(o, oo);
}
export function qNorm(q, i = 0) {
  const l = Math.sqrt(q[i] * q[i] + q[i + 1] * q[i + 1] + q[i + 2] * q[i + 2] + q[i + 3] * q[i + 3]) || 1;
  q[i] /= l; q[i + 1] /= l; q[i + 2] /= l; q[i + 3] /= l;
  return q;
}
/** O ângulo (rad) entre duas rotações (pela rotação relativa a⁻¹·b com atan2: o acos perto de 1 perde a precisão). */
export function qAngulo(a, b, ia = 0, ib = 0) {
  const ax = -a[ia], ay = -a[ia + 1], az = -a[ia + 2], aw = a[ia + 3], bx = b[ib], by = b[ib + 1], bz = b[ib + 2], bw = b[ib + 3];
  const x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw;
  const w = aw * bw - ax * bx - ay * by - az * bz;
  return 2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w));
}
/** O espelho pelo plano sagital (z → −z no referencial do rumo): (−x, −y, z, w). */
export function qEspelho(q, o = new Float64Array(4), oo = 0, iq = 0) { o[oo] = -q[iq]; o[oo + 1] = -q[iq + 1]; o[oo + 2] = q[iq + 2]; o[oo + 3] = q[iq + 3]; return o; }

// ------------------------------------------------------------------------------------- codificação ("smallest three", 32 bits)
// 2 bits: o índice da maior componente (feita positiva); 3 × 10 bits: as outras, de −1/√2 a 1/√2 (erro ≤ 0,2°).
const S3 = Math.SQRT1_2, PASSO10 = 1023;
// (a codificação procura, entre os 27 códigos em volta do arredondado, o de menor erro de ângulo: o erro máximo em rotações ao
// acaso cai de 0,24° para ~0,15° — a maior componente refeita por √(1 − Σ) amplifica o erro das outras quando ela é pequena)
const _cq = new Float64Array(4), _cd = new Float64Array(4);
export function codificarQ(q, i = 0) {
  let k = 0, m = -1;
  for (let c = 0; c < 4; c++) { const a = Math.abs(q[i + c]); if (a > m) { m = a; k = c; } }
  const s = q[i + k] < 0 ? -1 : 1;
  for (let c = 0; c < 4; c++) _cq[c] = s * q[i + c];
  const base = [0, 0, 0];
  let n = 0;
  for (let c = 0; c < 4; c++) { if (c === k) continue; base[n++] = Math.round((Math.max(-S3, Math.min(S3, _cq[c])) / S3 * 0.5 + 0.5) * PASSO10); }
  let melhor = 0, erro = Infinity;
  for (let d0 = -1; d0 <= 1; d0++) for (let d1 = -1; d1 <= 1; d1++) for (let d2 = -1; d2 <= 1; d2++) {
    const v0 = base[0] + d0, v1 = base[1] + d1, v2 = base[2] + d2;
    if (v0 < 0 || v1 < 0 || v2 < 0 || v0 > PASSO10 || v1 > PASSO10 || v2 > PASSO10) continue;
    const u = ((k * 1024 + v0) * 1024 + v1) * 1024 + v2;
    decodificarQ(u, _cd);
    const e = Math.abs(_cd[0] * _cq[0] + _cd[1] * _cq[1] + _cd[2] * _cq[2] + _cd[3] * _cq[3]);
    const err = -e; // o maior |cos| = o menor ângulo
    if (err < erro) { erro = err; melhor = u; }
  }
  return melhor >>> 0;
}
export function decodificarQ(u, o, oo = 0) {
  const k = Math.floor(u / 1073741824) & 3;
  let r = u % 1073741824, soma = 0, n = 0;
  const v0 = ((Math.floor(r / 1048576) % 1024) / PASSO10 - 0.5) * 2 * S3;
  const v1 = ((Math.floor(r / 1024) % 1024) / PASSO10 - 0.5) * 2 * S3;
  const v2 = ((r % 1024) / PASSO10 - 0.5) * 2 * S3;
  for (let c = 0; c < 4; c++) {
    if (c === k) continue;
    const v = n === 0 ? v0 : n === 1 ? v1 : v2;
    o[oo + c] = v; soma += v * v; n++;
  }
  o[oo + k] = Math.sqrt(Math.max(0, 1 - soma));
  return o;
}

/** Os bytes do base64 (o atob do navegador e do Node 16+). */
function bytesDe(b64) {
  const s = atob(b64), o = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i);
  return o;
}

/**
 * Os dados decodificados (uma vez; ~60 KB de Float32): {ciclos: [{nome, tipo, fam: [..], v, q: Float32Array(32×13×4), T?}],
 * frente: [família → ciclos pela velocidade], costas, lado, parado}. Os de meia passada voltam inteiros pelo espelho.
 */
export function decodificar(L) {
  const by = bytesDe(L.dados), n = by.length / 4, pal = new Uint32Array(n);
  for (let i = 0; i < n; i++) pal[i] = (by[i * 4] | (by[i * 4 + 1] << 8) | (by[i * 4 + 2] << 16) | (by[i * 4 + 3] << 24)) >>> 0;
  const A = L.amostras, tmp = new Float64Array(4), um = new Float64Array(4);
  const D = { ciclos: [], frente: [[], [], []], costas: [], lado: [], parado: null, amostras: A };
  for (const m of L.ciclos) {
    const q = new Float32Array(A * NOSSOS * 4), nA = m.meio ? A / 2 : A;
    for (let a = 0; a < nA; a++) for (let b = 0; b < NOSSOS; b++) {
      decodificarQ(pal[m.ini + a * NOSSOS + b], tmp);
      q.set(tmp, (a * NOSSOS + b) * 4);
    }
    if (m.meio) for (let a = nA; a < A; a++) for (let b = 0; b < NOSSOS; b++) {
      for (let c = 0; c < 4; c++) um[c] = q[((a - nA) * NOSSOS + PAR[b]) * 4 + c];
      qEspelho(um, tmp);
      q.set(tmp, (a * NOSSOS + b) * 4);
    }
    const c = { nome: m.nome, tipo: m.tipo, fam: [].concat(m.fam), v: m.v, vFim: m.vFim ?? m.v, T: m.T ?? 0, q };
    D.ciclos.push(c);
    if (c.tipo === 'frente') for (const f of c.fam) D.frente[f].push(c);
    else if (c.tipo === 'parado') D.parado = c;
    else D[c.tipo].push(c);
  }
  for (const l of [...D.frente, D.costas, D.lado]) l.sort((a, b) => a.v - b.v);
  return D;
}

// ------------------------------------------------------------------------------------------------- amostragem pela fase
const _fam = new Map();
/** Os pesos das 3 famílias de corredores de quem tem este id (sempre os mesmos: a personalidade). */
export function familias(id) {
  let w = _fam.get(id);
  if (!w) {
    w = new Float64Array(3);
    let s = 0;
    for (let f = 0; f < 3; f++) { const r = MOCAP.familia + sorteioMarcha(id, 40 + f); w[f] = r * r; s += w[f]; }
    for (let f = 0; f < 3; f++) w[f] /= s;
    if (_fam.size > 512) _fam.clear();
    _fam.set(id, w);
  }
  return w;
}

// a lista de contribuições (ciclo, amostra, peso, espelho) e o acumulador de quaternions (sem alocar por chamada)
const CONT = { c: new Array(64), a: new Int32Array(64), w: new Float64Array(64), e: new Uint8Array(64), n: 0 };
function contribuir(c, u, w, esp) {
  if (!(w > 2e-3)) return;
  // a B-spline quadrática uniforme pelas amostras (centrada: na amostra k, 1/8 · 6/8 · 1/8 das vizinhas): a curva tem a
  // derivada contínua — pela reta entre duas amostras (nlerp), a velocidade da mão mudava de uma vez em cada amostra (no trote,
  // uma a cada ~1,4 passo) e o tranco dela ia a 3–5 cm/tick² nas cenas
  const A = AMOSTRAS, x = (((u % 1) + 1) % 1) * A + 0.5, k0 = Math.floor(x), t = x - k0;
  const p0 = 0.5 * (1 - t) * (1 - t), p2 = 0.5 * t * t, p1 = 1 - p0 - p2;
  for (let r = 0; r < 3; r++) {
    const p = r === 0 ? p0 : r === 1 ? p1 : p2;
    if (p <= 1e-4) continue;
    const k = CONT.n++;
    CONT.c[k] = c; CONT.a[k] = (k0 - 1 + r + A) % A; CONT.w[k] = w * p; CONT.e[k] = esp ? 1 : 0;
  }
}
/** Os dois ciclos de uma lista que cercam a velocidade v (cada um vale inteiro de c.v a c.vFim) e o peso do de cima. */
function porVelocidade(lista, v, w, u, esp) {
  if (!lista.length || !(w > 2e-3)) return;
  if (v <= lista[0].vFim) { contribuir(lista[0], u, w, esp); return; }
  for (let i = 1; i < lista.length; i++) {
    const a = lista[i - 1], b = lista[i];
    if (v < b.v) {
      const t = (v - a.vFim) / ((b.v - a.vFim) || 1);
      contribuir(a, u, w * (1 - t), esp); contribuir(b, u, w * t, esp);
      return;
    }
    if (v <= b.vFim) { contribuir(b, u, w, esp); return; }
  }
  contribuir(lista[lista.length - 1], u, w, esp);
}

/**
 * O quaternion de cada osso (Q: Float64Array(13×4)) para a fase u (0–1: u = (j.fase mod 2)/2), a velocidade v, a direção da
 * velocidade em relação ao rumo (vf para a frente, vl para a direita), o id (a personalidade) e o tempo t (s: o ciclo parado).
 */
export function amostrar(D, u, v, vf, vl, id, t, Q, giro = 0) {
  CONT.n = 0;
  const wl = suave(MOCAP.vLoco[0], MOCAP.vLoco[1], v), wi = 1 - wl;
  // (a direção da velocidade vale aos poucos de MOCAP.vDir[0] a [1]: devagar ela vira de uma vez — a parede de uma bola parada,
  // uma trombada — e o ciclo de costas ou de lado entrava num tick: o antebraço pulava 25–31°)
  // (o peso da direção pelo tamanho do próprio vetor (vf, vl): na meia-volta o vetor filtrado passa perto do zero e a direção
  // dele vira de uma vez — pelo módulo da velocidade, o de costas entrava inteiro num passo)
  const m = Math.sqrt(vf * vf + vl * vl), kd = suave(MOCAP.vDir[0], MOCAP.vDir[1], m) * (1 - suave(MOCAP.giro[0], MOCAP.giro[1], Math.abs(giro)));
  const c = m > 1e-9 ? vf / m : 1, s = m > 1e-9 ? vl / m : 0;
  // (o de lado é o passo lateral da marcação, devagar: a 100STYLE vai até ~1,3 m/s com os braços soltos — acima de
  // MOCAP.vLado[0] ele dá lugar à corrida de frente, que é como se corre de lado mais rápido)
  const kl = 1 - suave(MOCAP.vLado[0], MOCAP.vLado[1], v);
  const wS = wl * kd * s * s * kl, wB = wl * kd * (c < 0 ? c * c : 0), wF = wl - wS - wB;
  if (wF > 0) { const fw = familias(id); for (let f = 0; f < 3; f++) porVelocidade(D.frente[f], v, wF * fw[f], u, false); }
  if (wB > 0) porVelocidade(D.costas, v, wB, u, false);
  // de lado para a esquerda: o espelho do ciclo para a direita, meia passada depois (E ↔ D)
  if (wS > 0) porVelocidade(D.lado, v, wS, s >= 0 ? u : u + 0.5, s < 0);
  if (wi > 0 && D.parado) contribuir(D.parado, t / D.parado.T + sorteioMarcha(id, 50), wi, false);
  // a soma pesada, contribuição por contribuição
  const n = CONT.n, ac = _ac;
  ac.fill(0);
  for (let k = 0; k < n; k++) {
    const q = CONT.c[k].q, base = CONT.a[k] * NOSSOS * 4, wk = CONT.w[k], esp = CONT.e[k];
    for (let b = 0; b < NOSSOS; b++) {
      const i = base + (esp ? PAR[b] : b) * 4, o = b * 4;
      let qx = q[i], qy = q[i + 1];
      const qz = q[i + 2], qw = q[i + 3];
      if (esp) { qx = -qx; qy = -qy; }
      // (todos no hemisfério w ≥ 0: as rotações locais daqui ficam abaixo de 180°. Alinhado ao 1º da lista, o hemisfério mudava
      // quando um ciclo entrava ou saía da mistura e o antebraço pulava 30–70° num passo)
      const p = qw < 0 ? -wk : wk;
      ac[o] += p * qx; ac[o + 1] += p * qy; ac[o + 2] += p * qz; ac[o + 3] += p * qw;
    }
  }
  for (let b = 0; b < NOSSOS; b++) {
    const o = b * 4, l = len4(ac[o], ac[o + 1], ac[o + 2], ac[o + 3]);
    if (l < 1e-9) { Q[o] = 0; Q[o + 1] = 0; Q[o + 2] = 0; Q[o + 3] = 1; }
    else { Q[o] = ac[o] / l; Q[o + 1] = ac[o + 1] / l; Q[o + 2] = ac[o + 2] / l; Q[o + 3] = ac[o + 3] / l; }
  }
  return Q;
}
const _ac = new Float64Array(NOSSOS * 4);

// ------------------------------------------------------------------------------------------------------ a camada na pose
const Q = new Float64Array(NOSSOS * 4);
const SEG = [[J.pelve, J.lombar, 1], [J.lombar, J.peito, 2], [J.peito, J.pescoco, 3], [J.pescoco, J.cabeca, 4]];
const ALVO = new Float64Array(19 * 3);          // a pose da camada (peso 1)
const _f = new Float64Array(9), _g = new Float64Array(4), _h = new Float64Array(4), _v = new Float64Array(3), _w = new Float64Array(3);
const _qa = new Float64Array(4), _qb = new Float64Array(4), _qc = new Float64Array(4);

/** O quaternion do referencial com Y = (yx, yy, yz) (unitário) e a frente a horizontal (fx, fz) sem a parte ao longo de Y. */
function quadroY(yx, yy, yz, fx, fz, o) {
  let xx = fx - (fx * yx + fz * yz) * yx, xy = -(fx * yx + fz * yz) * yy, xz = fz - (fx * yx + fz * yz) * yz;
  let l = len3(xx, xy, xz);
  if (l < 1e-6) { xx = 0; xy = yz > 0 ? -1 : 1; xz = 0; l = 1; }
  xx /= l; xy /= l; xz /= l;
  // Z = X × Y
  const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
  return qDe9(xx, xy, xz, yx, yy, yz, zx, zy, zz, o);
}
function ikDois(P, iO, iC, iM, hx, hy, hz, px, py, pz, L1, L2) {
  const ox = P[iO * 3], oy = P[iO * 3 + 1], oz = P[iO * 3 + 2];
  const dx = hx - ox, dy = hy - oy, dz = hz - oz, d0 = len3(dx, dy, dz) || 1e-9;
  const ux = dx / d0, uy = dy / d0, uz = dz / d0, d = Math.min(d0, (L1 + L2) * 0.9999);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const pd = px * ux + py * uy + pz * uz;
  let qx = px - pd * ux, qy = py - pd * uy, qz = pz - pd * uz;
  const ql = len3(qx, qy, qz) || 1;
  qx /= ql; qy /= ql; qz /= ql;
  P[iC * 3] = ox + ux * a + qx * hh; P[iC * 3 + 1] = oy + uy * a + qy * hh; P[iC * 3 + 2] = oz + uz * a + qz * hh;
  P[iM * 3] = ox + ux * d; P[iM * 3 + 1] = oy + uy * d; P[iM * 3 + 2] = oz + uz * d;
}

/**
 * A camada A na pose P (Float32Array 19×3, alterada no lugar). j = o jogador (fase, vx, vz, rumo, pes, id); w = 0–1 (o peso:
 * pesoJogo no jogo; a rampa e a conferência do marcha.js nas cenas); op (opcional): {t: o tempo em s (o ciclo parado), v, f,
 * l: a velocidade e as componentes para a frente e para a direita do rumo (o estado filtrado das cenas), semBraco: os braços
 * da pose seguem o peito como estão (as posturas dos treinadores)}. Devolve o peso aplicado.
 */
export function aplicarMocap(D, P, j, w, op = null) {
  let wb = op && op.wb != null ? op.wb : w;
  if (!D || !MOCAP.ligado || !(w > 0 || wb > 0)) return 0;
  if (w > 1) w = 1;
  if (wb > 1) wb = 1;
  const h = j.rumo, fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx;
  const vx = j.vx, vz = j.vz;
  const v = op && op.v != null ? op.v : Math.sqrt(vx * vx + vz * vz);
  const vf = op && op.f != null ? op.f : vx * fx + vz * fz, vl = op && op.l != null ? op.l : vx * rx + vz * rz;
  const u = ((((j.fase || 0) / 2) % 1) + 1) % 1;
  amostrar(D, u, v, vf, vl, j.id | 0, op && op.t != null ? op.t : 0, Q, op && op.giro != null ? op.giro : 0);

  // ---- pelve: o referencial do jogo (a linha dos quadris, a vertical) → o do rumo com o desvio da captura
  const iE = J.quadrilE * 3, iD = J.quadrilD * 3, iP = J.pelve * 3;
  let lx = P[iD] - P[iE], ly = P[iD + 1] - P[iE + 1], lz = P[iD + 2] - P[iE + 2];
  let ll = len3(lx, ly, lz) || 1; lx /= ll; ly /= ll; lz /= ll;
  // anim: Z = a linha dos quadris, Y = cima (sem a parte ao longo da linha), X = Y × Z
  {
    let yx = -ly * lx, yy = 1 - ly * ly, yz = -ly * lz; const l = len3(yx, yy, yz) || 1; yx /= l; yy /= l; yz /= l;
    const xx = yy * lz - yz * ly, xy = yz * lx - yx * lz, xz = yx * ly - yy * lx;
    qDe9(xx, xy, xz, yx, yy, yz, lx, ly, lz, _qa);
  }
  // o alvo: H (o rumo) · desvio
  qDe9(fx, 0, fz, 0, 1, 0, rx, 0, rz, _qb);
  qMul(_qb, Q, _qc, 0, 0, 0);
  // a rotação do mundo R = alvo · anim⁻¹, pelo peso w (nlerp do zero)
  qConj(_qa, _g); qMul(_qc, _g, _h);
  if (_h[3] < 0) for (let c = 0; c < 4; c++) _h[c] = -_h[c];
  // o pivô: o quadril de cada pé no APOIO pela fase do jogo (sin² da fração do apoio: zero no pouso e na saída), o meio sem pé
  let px = 0, py = 0, pz = 0, ws = MOCAP.pivoMeio;
  {
    const carga = cargaPassada(v);
    px = P[iP] * ws; py = (P[iE + 1] + P[iD + 1]) / 2 * ws; pz = P[iP + 2] * ws;
    for (let p = 0; p < 2; p++) {
      const pe = j.pes && j.pes[p];
      if (!pe || !pe.apoio) continue;
      const psi = faseLocal(j.fase || 0, p), b = Math.sin(Math.PI * clamp(psi / (2 * carga), 0, 1)) ** 2;
      const i = p ? iD : iE;
      px += P[i] * b; py += P[i + 1] * b; pz += P[i + 2] * b; ws += b;
    }
    px /= ws; py /= ws; pz /= ws;
  }
  ALVO.set(P);
  // a rotação que cabe: os quadris girados alcançam os tornozelos (a perna nunca estica além do jogo)
  let k = w;
  if (!caberPelve(P, _h, k, px, py, pz)) {
    let lo = 0, hi = k;
    for (let it = 0; it < 6; it++) { const m = (lo + hi) / 2; if (caberPelve(P, _h, m, px, py, pz)) lo = m; else hi = m; }
    k = lo;
  }
  girarPelve(ALVO, P, _h, k, px, py, pz);

  // ---- coluna, pescoço e cabeça: o desvio de cada segmento no referencial dele (Y = o segmento da pose, X = a frente)
  // (com o peso: o segmento vai do da pose ao da camada pelo nlerp das direções)
  for (let s = 0; s < 4; s++) {
    const sg = SEG[s], a = sg[0], b = sg[1], ob = sg[2];
    const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2];
    const L = len3(ax, ay, az) || 1e-9;
    quadroY(ax / L, ay / L, az / L, fx, fz, _qa);
    qMul(_qa, Q, _qc, 0, 0, ob * 4);
    if (s === 2) _peito.set(_qc);
    qRot(_qc, 0, L, 0, _v);
    misturarSeg(ALVO, a, b, ax, ay, az, _v, w);
  }
  // ---- ombros (clavículas) e braços, no referencial do peito da camada (o desvio da clavícula; o braço local da captura)
  const semBraco = !!(op && op.semBraco);
  for (let q = 0; q < 2; q++) {
    const lado = q ? 1 : -1, iO = q ? J.ombroD : J.ombroE, iC = q ? J.cotoveloD : J.cotoveloE, iM = q ? J.maoD : J.maoE;
    const bc = q ? 9 : 5;
    // o ombro da pose no referencial do peito da POSE (sem a torção do jogo: a da captura entra pelo peito)
    const ox = P[iO * 3] - P[J.peito * 3], oy = P[iO * 3 + 1] - P[J.peito * 3 + 1], oz = P[iO * 3 + 2] - P[J.peito * 3 + 2];
    const ux = P[J.pescoco * 3] - P[J.peito * 3], uy = P[J.pescoco * 3 + 1] - P[J.peito * 3 + 1], uz = P[J.pescoco * 3 + 2] - P[J.peito * 3 + 2];
    const ul = len3(ux, uy, uz) || 1;
    const cu = (ox * ux + oy * uy + oz * uz) / ul, cl = Math.sqrt(Math.max(0, ox * ox + oy * oy + oz * oz - cu * cu));
    qMul(_peito, Q, _qb, 0, 0, bc * 4);                 // peito · clavícula
    qRot(_qb, 0, cu, lado * cl, _v);
    // com o peso: a direção peito → ombro da pose para a da camada
    misturarSeg(ALVO, J.peito, iO, ox, oy, oz, _v, w);
    if (semBraco) {
      // os braços como estão, presos ao peito: a mesma rotação do peito da pose ao da camada (pelo peso), do ombro novo
      rigidoNoPeito(ALVO, P, iO, iC, iM, wb);
      continue;
    }
    const L1 = len3(P[iC * 3] - P[iO * 3], P[iC * 3 + 1] - P[iO * 3 + 1], P[iC * 3 + 2] - P[iO * 3 + 2]);
    const L2 = len3(P[iM * 3] - P[iC * 3], P[iM * 3 + 1] - P[iC * 3 + 1], P[iM * 3 + 2] - P[iC * 3 + 2]);
    // o braço no peito da camada; afastado do lado ao menos abreMin
    const bb = q ? 10 : 6;
    for (let c = 0; c < 4; c++) _g[c] = Q[bb * 4 + c];
    qRot(_g, 0, -1, 0, _v);                               // a direção do braço no peito
    const sMin = SEN_ABRE;
    if (lado * _v[2] < sMin) {
      // gira em volta do eixo da frente do peito até o lado mínimo (a correção vai na frente da rotação do braço)
      const yz = Math.sqrt(_v[1] * _v[1] + _v[2] * _v[2]) || 1, alvoZ = lado * sMin;
      const a0 = Math.atan2(_v[2], -_v[1]), a1 = Math.asin(clamp(alvoZ / yz, -1, 1));
      const da = a1 - a0;
      // rotação em volta de x (a frente) por da: (sin(da/2), 0, 0, cos(da/2)) — gira (0, −yz cos a0, yz sin a0) para a1
      _h[0] = Math.sin(da / 2); _h[1] = 0; _h[2] = 0; _h[3] = Math.cos(da / 2);
      qMul(_h, _g, _qa); _g.set(_qa);
    }
    qMul(_peito, _g, _qa);                                // o braço no mundo
    qRot(_qa, 0, -L1, 0, _v);
    misturarSeg(ALVO, iO, iC, P[iC * 3] - P[iO * 3], P[iC * 3 + 1] - P[iO * 3 + 1], P[iC * 3 + 2] - P[iO * 3 + 2], _v, wb);
    qMul(_qa, Q, _qb, 0, 0, (bb + 1) * 4);                // o antebraço no mundo
    qRot(_qb, 0, -L2, 0, _v);
    misturarSeg(ALVO, iC, iM, P[iM * 3] - P[iC * 3], P[iM * 3 + 1] - P[iC * 3 + 1], P[iM * 3 + 2] - P[iC * 3 + 2], _v, wb);
  }
  // ---- pernas: os joelhos pela IK com os tornozelos presos (o pé é da simulação)
  for (let p = 0; p < 2; p++) {
    const iQ = p ? J.quadrilD : J.quadrilE, iK = p ? J.joelhoD : J.joelhoE, iT = p ? J.tornozeloD : J.tornozeloE;
    const hx = ALVO[iQ * 3], hy = ALVO[iQ * 3 + 1], hz = ALVO[iQ * 3 + 2], tx = P[iT * 3], ty = P[iT * 3 + 1], tz = P[iT * 3 + 2];
    if (hx === P[iQ * 3] && hy === P[iQ * 3 + 1] && hz === P[iQ * 3 + 2]) continue;
    const kx = P[iK * 3] - (P[iQ * 3] + tx) / 2, ky = P[iK * 3 + 1] - (P[iQ * 3 + 1] + ty) / 2, kz = P[iK * 3 + 2] - (P[iQ * 3 + 2] + tz) / 2;
    ik(hx, hy, hz, tx, ty, tz, kx, ky, kz, ALVO, iK, iT);
    ALVO[iT * 3] = tx; ALVO[iT * 3 + 1] = ty; ALVO[iT * 3 + 2] = tz;
  }
  // ---- a mão e o antebraço fora da coxa (os raios do manequim: o antebraço 0,040 → 0,035; a coxa 0,085 → 0,062): a captura é
  // de corpos mais magros e o braço que balança perto do corpo entrava na coxa (27% dos instantes no cortejo contra 0,8% da pose
  // do jogo) — o braço inteiro gira para fora em volta do eixo da frente, no ombro, o quanto falta (contínuo na entrada)
  // (pelo peso dos braços: com o peso pequeno, o braço da pose quase inteiro — e a pose do jogo também encosta na coxa às vezes:
  // empurrado inteiro já no 1º passo da rampa, a mão saltava)
  if (wb > 0 && !semBraco) for (let q = 0; q < 2; q++) foraDaCoxa(ALVO, q, fx, fz, wb);
  P.set(ALVO);
  return Math.max(w, wb);
}

/** O braço q (0 = E) fora da coxa do mesmo lado em O (até 3 giros em volta da frente (fx, fz), no ombro; × o peso k). */
function foraDaCoxa(O, q, fx, fz, k) {
  const iO = q ? J.ombroD : J.ombroE, iC = q ? J.cotoveloD : J.cotoveloE, iM = q ? J.maoD : J.maoE;
  const iQ = q ? J.quadrilD : J.quadrilE, iK = q ? J.joelhoD : J.joelhoE, lado = q ? 1 : -1;
  for (let it = 0; it < 3; it++) {
    const r = segSeg(O, iC, iM, iQ, iK);
    const folga = r.d - (0.04 - 0.005 * r.s) - (0.085 - 0.023 * r.t) - MOCAP.folgaCoxa;
    if (folga >= 0) return;
    // a distância do ombro ao ponto mais perto do antebraço: o giro que tira a falta
    const px = O[iC * 3] + (O[iM * 3] - O[iC * 3]) * r.s - O[iO * 3], py = O[iC * 3 + 1] + (O[iM * 3 + 1] - O[iC * 3 + 1]) * r.s - O[iO * 3 + 1];
    const pz = O[iC * 3 + 2] + (O[iM * 3 + 2] - O[iC * 3 + 2]) * r.s - O[iO * 3 + 2];
    const raio = Math.max(0.1, len3(px - (px * fx + pz * fz) * fx, py, pz - (px * fx + pz * fz) * fz));
    const ang = -lado * Math.min(0.35, -folga / raio * 1.05) * k;
    _g[0] = fx * Math.sin(ang / 2); _g[1] = 0; _g[2] = fz * Math.sin(ang / 2); _g[3] = Math.cos(ang / 2);
    for (let k = 0; k < 2; k++) {
      const i = k ? iM : iC;
      qRot(_g, O[i * 3] - O[iO * 3], O[i * 3 + 1] - O[iO * 3 + 1], O[i * 3 + 2] - O[iO * 3 + 2], _w);
      O[i * 3] = O[iO * 3] + _w[0]; O[i * 3 + 1] = O[iO * 3 + 1] + _w[1]; O[i * 3 + 2] = O[iO * 3 + 2] + _w[2];
    }
  }
}
const _ss = { d: 0, s: 0, t: 0 };
/** A menor distância entre os segmentos a0 → a1 e b0 → b1 de O e os parâmetros (s no 1º, t no 2º). */
function segSeg(O, a0, a1, b0, b1) {
  const ux = O[a1 * 3] - O[a0 * 3], uy = O[a1 * 3 + 1] - O[a0 * 3 + 1], uz = O[a1 * 3 + 2] - O[a0 * 3 + 2];
  const vx = O[b1 * 3] - O[b0 * 3], vy = O[b1 * 3 + 1] - O[b0 * 3 + 1], vz = O[b1 * 3 + 2] - O[b0 * 3 + 2];
  const wx = O[a0 * 3] - O[b0 * 3], wy = O[a0 * 3 + 1] - O[b0 * 3 + 1], wz = O[a0 * 3 + 2] - O[b0 * 3 + 2];
  const a = ux * ux + uy * uy + uz * uz, b = ux * vx + uy * vy + uz * vz, c = vx * vx + vy * vy + vz * vz;
  const d = ux * wx + uy * wy + uz * wz, e = vx * wx + vy * wy + vz * wz, D = a * c - b * b;
  let s = D > 1e-12 ? clamp((b * e - c * d) / D, 0, 1) : 0;
  let t = c > 1e-12 ? clamp((b * s + e) / c, 0, 1) : 0;
  s = a > 1e-12 ? clamp((b * t - d) / a, 0, 1) : 0;
  const dx = wx + ux * s - vx * t, dy = wy + uy * s - vy * t, dz = wz + uz * s - vz * t;
  _ss.d = len3(dx, dy, dz); _ss.s = s; _ss.t = t;
  return _ss;
}
const _peito = new Float64Array(4);
const SEN_ABRE = Math.sin(MOCAP.abreMin);

/**
 * O segmento a → b da camada: a direção (dx, dy, dz) da pose levada à da camada `alvo` (vetor; só a direção conta) pelo peso w
 * (nlerp das direções, o comprimento da pose), a partir da junta `a` JÁ posta em O. A cadeia é refeita na ordem (pelve →
 * lombar → peito → pescoço → cabeça, peito → ombro → cotovelo → mão) e cada direção sai da pose (P), então cada filho só
 * precisa sair do pai novo.
 */
function misturarSeg(O, a, b, dx, dy, dz, alvo, w) {
  const L = len3(dx, dy, dz) || 1e-9, La = len3(alvo[0], alvo[1], alvo[2]) || 1e-9;
  const x = dx / L * (1 - w) + alvo[0] / La * w, y = dy / L * (1 - w) + alvo[1] / La * w, z = dz / L * (1 - w) + alvo[2] / La * w;
  const k = L / (len3(x, y, z) || 1e-9);
  O[b * 3] = O[a * 3] + x * k; O[b * 3 + 1] = O[a * 3 + 1] + y * k; O[b * 3 + 2] = O[a * 3 + 2] + z * k;
}

const PELVE3 = [J.pelve, J.quadrilE, J.quadrilD];
/** Gira a pelve e os quadris (de P, escrito em O) e a cadeia de cima por R^k em volta do pivô. */
function girarPelve(O, P, R, k, px, py, pz) {
  potencia(R, k, _f);
  for (const i of PELVE3) {
    const x = P[i * 3] - px, y = P[i * 3 + 1] - py, z = P[i * 3 + 2] - pz;
    qRot(_f, x, y, z, _w);
    const dx = px + _w[0] - P[i * 3], dy = py + _w[1] - P[i * 3 + 1], dz = pz + _w[2] - P[i * 3 + 2];
    O[i * 3] = P[i * 3] + dx; O[i * 3 + 1] = P[i * 3 + 1] + dy; O[i * 3 + 2] = P[i * 3 + 2] + dz;
  }
}
/** q^k (o nlerp do zero até q; q com w ≥ 0). */
function potencia(q, k, o) {
  o[0] = q[0] * k; o[1] = q[1] * k; o[2] = q[2] * k; o[3] = 1 - k + q[3] * k;
  return qNorm(o);
}
function caberPelve(P, R, k, px, py, pz) {
  potencia(R, k, _f);
  for (let p = 0; p < 2; p++) {
    const iQ = (p ? J.quadrilD : J.quadrilE) * 3, iT = (p ? J.tornozeloD : J.tornozeloE) * 3;
    qRot(_f, P[iQ] - px, P[iQ + 1] - py, P[iQ + 2] - pz, _w);
    const d = len3(P[iT] - (px + _w[0]), P[iT + 1] - (py + _w[1]), P[iT + 2] - (pz + _w[2]));
    // (a perna da pose já pode estar no limite: nunca mais longe que ela)
    const d0 = len3(P[iT] - P[iQ], P[iT + 1] - P[iQ + 1], P[iT + 2] - P[iQ + 2]);
    if (d > Math.max(LMAX, d0) + 1e-6) return false;
  }
  return true;
}
/** Os braços da pose presos ao peito: a rotação do peito da pose para o da camada (pelo peso), do ombro já posto. */
function rigidoNoPeito(O, P, iO, iC, iM, w) {
  // o peito da pose (Y = peito → pescoço; a frente pelo rumo não importa: a mesma nos dois) e o da camada
  const a = J.peito * 3, b = J.pescoco * 3;
  const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], ul = len3(ux, uy, uz) || 1;
  const vx = O[b] - O[a], vy = O[b + 1] - O[a + 1], vz = O[b + 2] - O[a + 2], vl = len3(vx, vy, vz) || 1;
  // o arco mínimo de u para v
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, d = (ux * vx + uy * vy + uz * vz) / (ul * vl);
  _g[0] = cx / (ul * vl); _g[1] = cy / (ul * vl); _g[2] = cz / (ul * vl); _g[3] = 1 + d;
  qNorm(_g);
  for (let r = 0; r < 2; r++) {
    const i = r ? iM : iC;
    qRot(_g, P[i * 3] - P[iO * 3], P[i * 3 + 1] - P[iO * 3 + 1], P[i * 3 + 2] - P[iO * 3 + 2], _w);
    O[i * 3] = O[iO * 3] + _w[0]; O[i * 3 + 1] = O[iO * 3 + 1] + _w[1]; O[i * 3 + 2] = O[iO * 3 + 2] + _w[2];
  }
  void w;
}

// ------------------------------------------------------------------------------------------------- o peso no jogo
/**
 * O peso da camada no jogo (0–1), função PURA do estado (sem memória: o replay e as cópias das cenas saem iguais): zero no
 * mergulho, no carrinho e no pulo do cabeceio (saindo MOCAP.pulo ticks antes; volta do contato ao fim do pulo), no salto da
 * barreira, perto do toque de um passe/chute (MOCAP.acao) e no meio da pedalada; o braço fora da passada (a conferência do
 * marcha.js: o goleiro com as mãos prontas ou a bola nas mãos, a lateral, o arremesso, a reposição) tira tudo; de 6 a 8 m/s
 * passa para a pose do jogo.
 */
export function pesoJogo(j, m, P) {
  const tick = m.tick;
  if (j.carrinho && carrinhoAtivo(j, tick)) return 0;
  if (j.posicao === 'GOL' && mergulhoAtivo(j, tick)) return 0;
  let w = 1 - suave(MOCAP.vSai[0], MOCAP.vSai[1], Math.sqrt(j.vx * j.vx + j.vz * j.vz));
  if (!(w > 0)) return 0;
  const cb = j.cab;
  if (cb) {
    if (puloAtivo(j, tick)) w *= tick <= cb.tc ? 0 : suave(cb.tc, cb.tf + 1, tick);
    else if (tick < cb.tA) w *= suave(0, MOCAP.pulo, cb.tA - tick);
    if (!(w > 0)) return 0;
  }
  if (j.salto) { w *= 1 - suave(0, MOCAP.salto, alturaSalto(j, tick)); if (!(w > 0)) return 0; }
  const c = j.cond;
  if (c) {
    if (c.pedalada) {
      const tp = clamp((tick - c.pedalada.tick0) * PASSO / CONDUCAO.pedaladaDuracao, 0, 1);
      w *= 1 - Math.sin(Math.PI * tp);
    }
    if (!(w > 0)) return 0;
  }
  return w * conferencia(P, j);
}

/**
 * A camada das CENAS (o cortejo, a comemoração, o cartão, o intervalo, o fim, a substituição, os treinadores): o que o marchar
 * do marcha.js chama no lugar da camada procedural (ligarMocap(camadaCena(D))) — o peso já com a rampa e a conferência; o
 * estado filtrado dá a velocidade, as componentes e o tempo do ciclo parado.
 */
export function camadaCena(D) {
  const op = { t: 0, v: 0, f: 0, l: 0, giro: 0, semBraco: false };
  return (P, j, w, est, semBraco) => {
    // (o estado filtrado do marcha.js filtrarMarcha: vm/fm/lm/gm, a mistura com o teto de mudança — as cenas freiam e dão
    // meia-volta de uma vez)
    const v = est && est.vm != null ? est.vm : Math.sqrt(j.vx * j.vx + j.vz * j.vz);
    w *= 1 - suave(MOCAP.vSai[0], MOCAP.vSai[1], v);
    if (!(w > 0)) return 0;
    op.t = est && est.t != null ? est.t : 0; op.v = v;
    op.f = est && est.fm != null ? est.fm : null; op.l = est && est.lm != null ? est.lm : null;
    op.giro = est && est.gm != null ? est.gm : 0; op.semBraco = !!semBraco;
    return aplicarMocap(D, P, j, w, op);
  };
}

/**
 * O ESTADO da camada de um jogador no jogo (main.js guarda um por jogador; um passo por passo da simulação): o peso alvo
 * (pesoJogo) numa rampa de MOCAP.rampa s — o mergulho, o carrinho e o pulo do cabeceio (do começo ao contato) zeram NA HORA
 * (a pose deles é a do jogo: a cabeça é a da simulação) — e a velocidade (o módulo e as componentes para a frente e para a
 * direita do rumo — estas em MOCAP.filtroDir — e o giro do corpo) filtrada em MOCAP.filtroV. `inicio` (o 1º passo, um corte)
 * ou o corpo levado longe recomeça do de agora.
 * O tempo (o ciclo parado) é o da partida. Devolve o peso do tronco (est.w; o dos braços: est.wb); est serve de `op` para o
 * aplicarMocap.
 */
export function estadoJogo(j, m, P, est, inicio = false) {
  const alvo = pesoJogo(j, m, P);
  const h = j.rumo, ch = Math.cos(h), sh = Math.sin(h);
  const v = Math.sqrt(j.vx * j.vx + j.vz * j.vz), f = j.vx * ch + j.vz * sh, l = -j.vx * sh + j.vz * ch;
  est.t = m.tick * PASSO;
  const longe = est.x != null && ((j.x - est.x) * (j.x - est.x) + (j.z - est.z) * (j.z - est.z) > MOCAP.salto2 * MOCAP.salto2 ||
    Math.abs((j.fase || 0) - est.fase) > 1);
  est.x = j.x; est.z = j.z; est.fase = j.fase || 0;
  const gi = j.giro || 0;
  // o mergulho e o carrinho zeram tudo na hora (a pose deles é outra); o pulo do cabeceio zera o TRONCO na hora (a cabeça é a da
  // simulação) e os BRAÇOS na rampa (o cabeceio planejado em cima da hora: o braço da captura pulava 40–50° para o do jogo)
  const tudo = (j.carrinho && carrinhoAtivo(j, m.tick)) || (j.posicao === 'GOL' && mergulhoAtivo(j, m.tick));
  const tronco = j.cab && puloAtivo(j, m.tick) && m.tick <= j.cab.tc;
  if (inicio || longe || est.v == null) {
    est.v = v; est.f = f; est.l = l; est.giro = gi; est.w = tronco ? 0 : alvo; est.wb = alvo;
    return est.w;
  }
  const a = 1 - Math.exp(-PASSO / MOCAP.filtroV), ad = 1 - Math.exp(-PASSO / MOCAP.filtroDir);
  // (e a velocidade da mistura muda no máximo MOCAP.acel m/s por segundo: na freada brusca — 8 m/s² — o filtro atravessava a troca
  // do andar para a corrida em ~5 passos e o cotovelo ia de 61° a 152°; o ciclo atrasa um pouco, a fase é a do jogo)
  const dv = MOCAP.acel * PASSO;
  est.v += clamp((v - est.v) * a, -dv, dv); est.f += clamp((f - est.f) * ad, -dv, dv); est.l += clamp((l - est.l) * ad, -dv, dv);
  est.giro += (gi - est.giro) * a;
  const dw = PASSO / MOCAP.rampa;
  est.wb = tudo ? 0 : clamp(alvo, (est.wb ?? est.w) - dw, (est.wb ?? est.w) + dw);
  est.w = tudo || tronco ? 0 : clamp(alvo, est.w - dw, est.w + dw);
  return est.w;
}
