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
// antebraço: o cotovelo dobrado da captura; a da mão não tem junta na pose de 19 e não é lida). Tipos: frente (pela velocidade, em 3 FAMÍLIAS de corredores — a personalidade
// de cada jogador mistura as 3 pelo id), costas, lado (andando para a direita; para a esquerda, o espelho) e parado (a
// respiração, pelo tempo).
//
// O que a camada mexe (a máscara da pesquisa, §5.1): a pelve SÓ GIRA, em volta do quadril de APOIO (o pivô pela fase, sem
// salto: o do balanço desce — a obliquidade —, a perna de apoio fica onde está); a coluna, o pescoço e a cabeça (o desvio em
// cada segmento, no referencial dele: a curva de uma cena por cima fica); as clavículas; os braços. As PERNAS e os PÉS são
// da simulação: os joelhos refeitos pela IK com os tornozelos presos (o pé plantado não sai do lugar), o ritmo é o do jogo.
// Peso zero (a pose do jogo inteira): o mergulho do goleiro, o carrinho, o pulo do cabeceio (a cabeça desenhada = a da
// simulação), o salto da barreira e a pedalada (com rampas), o braço fora da passada (a conferência do marcha.js: as mãos do
// goleiro, a lateral, o arremesso, os gestos das cenas e do chute); de 6 a 8 m/s, passa para a pose do jogo (nenhuma captura
// livre acima de ~6 m/s). O braço é o da pose + o desvio da captura sobre o braço da passada (marcha.js bracosPassada): num
// gesto, o desvio por cima dele.
//
// Fontes (o que se aproveitou de cada uma): Holden, Komura e Saito 2017 (PFNN) e Starke et al. 2022 (100STYLE, Local Motion
// Phases) — a FASE da passada como índice do ciclo, sem busca; Clavet 2016 (Motion Matching, GDC: "mostly the positions and
// velocities of the feet") — aqui o pé é da simulação e a fase casa os pés de graça; Bollo 2018 (Inertialization, GDC)
// — o salto da conta (o joelho da pose que salta e o braço encostado) vira um desvio que volta sozinho (foraDaCoxa); as trocas
// (o andar e a corrida, a direção, a rampa do peso) com o teto de mudança e um filtro, num estado por jogador que anda uma vez
// por passo (estadoJogo, camadaCena; o replay grava o desenho, não refaz); Rosen 2014 (GDC, animação procedural) — a captura só como camada por cima da física;
// Perry e Burnfield 2010 / Novacheck 1998 (a marcha e a corrida) — a pelve cai do lado do balanço no apoio, o braço em
// oposição à perna. As medidas contra a captura: tools/lib/mocap-medidas.mjs.
import { J, ik, BRACO, ANTEBRACO } from './anim.js';
import { JOGADOR, PASSO, CONDUCAO } from './config.js';
import { faseLocal, cargaPassada } from './jogador.js';
import { mergulhoAtivo } from './goleiro.js';
import { carrinhoAtivo } from './carrinho.js';
import { puloAtivo } from './cabeceio.js';
import { alturaSalto } from './bolas-paradas.js';
import { conferencia, sorteioMarcha, MARCHA } from './marcha.js';
import { NJ0, NJX, JX, L_CABECA, L_PALMA, cabecaEm, pescocoDe } from './pose-estendida-contas.js';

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
  acel: 8,                    // m/s² — o teto da mudança da velocidade da mistura (o estado do jogo; a freada mais forte da
                              // locomoção: com 3, o filtro ficava até 3 m/s atrás — o braço da corrida em quem já andava)
  troca: 0.35,                // s — do andar para a corrida (e de volta) em no mínimo tanto: o cotovelo dobra ~60° na troca e,
                              // pela velocidade, a freada atravessava a faixa (1,8–2,4 m/s) em 4–5 passos
  direcao: 0.35,              // s — com o estado, cada peso da direção (de lado, de costas) vai de 0 a 1 em no mínimo tanto
  entra: 0.6,                 // s — nas cenas, o peso pela velocidade (vLoco) vai de 0 a 1 em no mínimo tanto (camadaCena)
  sai: 0.2,                   // s — e de 1 a 0 (quem para numa cena logo faz um gesto, que entra num passo: o braço tem de ser
                              // quase o da pose quando ele vem)
  filtroTroca: 0.06,          // s — o filtro depois do teto da troca (a mão sem o tranco no começo e no fim dela)
  faseW: 8,                   // rad/s — a fase do desenho segue a da passada por um rastreador de 2ª ordem (seguirFase): o ritmo
                              // da passada muda de uma vez quando o pé pousa (de 5 para 2 passos/s na meia-volta) e o braço
                              // da captura, que anda muito mais que o do jogo, dava o tranco junto
  vSai: [6, 8],               // m/s — de um ao outro a camada vira a pose do jogo (nenhuma captura livre acima de ~6 m/s)
  familiaMin: 0.12,           // a família com menos peso que isto sai da mistura (familias)
  familia: 0.15,              // a personalidade: o peso de cada família ∝ (isto + sorteio pelo id)² (2–3 corredores misturados)
  abreMin: 0.10,              // rad — o braço (úmero) afastado do lado ao menos isto no peito (a captura é de corpos mais
                              // magros que o manequim: o braço junto do corpo entrava no tronco)
  pivoMeio: 0.03,             // o peso do meio da pelve no pivô (sem pé no apoio, a pelve gira em volta do meio)
  pulo: 12,                   // ticks — antes do pulo do cabeceio a camada sai (no pulo, peso zero: a cabeça é a da simulação)
  salto: 0.04,                // m — o salto da barreira: a camada sai até aqui de altura
  folgaCoxa: 0.005,           // m — a folga do antebraço para a coxa (os raios do manequim; foraDaCoxa)
  coxaMola: 20,               // rad/s — a mola do desvio da inercialização do giro que tira o braço da coxa (foraDaCoxa)
  coxaTranco: 0.02,           // rad/passo² — a aceleração do giro acima disto vai para o desvio (≈ 1 cm/passo² na mão)
  margemCoxa: 0.03,           // m — o empurrão começa antes do contato, numa curva suave (sem ela, a coxa que vem de encontro
                              // ao braço — o passo de lado — dava à mão a velocidade dela num passo: o tranco a 12 cm/tick²)
  // o estado no jogo (estadoJogo: main.js guarda um por jogador): a velocidade que escolhe os ciclos é filtrada (a da simulação
  // pula 0,5 m/s num passo numa trombada ou na parede de uma bola parada: o ciclo de costas andando virava o de costas correndo
  // num tick e o cotovelo pulava 40°) e o peso anda numa rampa (a conferência do braço, a velocidade de saída, a pedalada)
  filtroV: 0.12,              // s — a constante do filtro da velocidade
  rampa: 0.25,                // s — o peso vai de 0 a 1 (e de volta) em no mínimo tanto (o mergulho, o carrinho e o pulo zeram já)
  salto2: 2,                  // m — o corpo levado mais longe que isto num passo (a montagem de uma bola parada) ou a fase da
                              // passada recomeçada pela simulação (o recomeço): o estado recomeça do de agora
  // ---- a pose estendida (5.3d; js/pose-estendida.js): o OLHAR — a cabeça vira para a bola sobre o pescoço (só a orientação:
  // a junta da cabeça fica a da pose) — e a PALMA da captura (a torção da mão)
  olhar: {
    yaw: 1.22,                // rad — a cabeça vira até 70° do pescoço (a do treinador: TECNICOS.olhar.cabecaMax); o resto é dos
                              // olhos (render/rosto-vivo.js: ±28° na cabeça)
    atras: [1.75, 2.1],       // rad — a bola de 100° a 120° do peito: o alvo volta à frente (ninguém olha para trás girando o
                              // pescoço; o olhar segue no corpo, que vira pela simulação)
    cima: 0.26, baixo: 0.52,  // rad — a arfagem da cabeça sobre o pescoço (15° para cima, 30° para baixo; o resto, os olhos)
    w: 10,                    // rad/s — a mola do olhar NO MUNDO (amortecimento crítico): a direção fica parada no mundo quando o
                              // peito oscila com a passada (o reflexo vestíbulo-cólico: Pozzo, Berthoz e Lefort 1990)
    vMax: 4.4,                // rad/s — o teto da velocidade da cabeça (~250°/s; Freedman 2008: o pico da cabeça nas trocas
                              // grandes do olhar, 200–400°/s)
    perto: [0.35, 0.6],       // m — a bola a menos disso da cabeça (nas mãos, no peito, no cabeceio): o alvo vai à frente
    deitado: [0.35, 0.6],     // o "cima" do pescoço (y) abaixo disso: o olhar sai (o mergulho, o carrinho, deitado)
  },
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
 * porNome (Map), frente: [família → ciclos pela velocidade], costas, lado, parado}. Os de meia passada voltam inteiros pelo
 * espelho. Um tipo que a camada A não usa (os clipes das cenas da fase 3b, por exemplo) fica só em `ciclos` e `porNome`.
 */
export function decodificar(L) {
  const by = bytesDe(L.dados), n = by.length / 4, pal = new Uint32Array(n);
  for (let i = 0; i < n; i++) pal[i] = (by[i * 4] | (by[i * 4 + 1] << 8) | (by[i * 4 + 2] << 16) | (by[i * 4 + 3] << 24)) >>> 0;
  const A = L.amostras, tmp = new Float64Array(4), um = new Float64Array(4);
  const D = { ciclos: [], porNome: new Map(), frente: [[], [], []], costas: [], lado: [], parado: null, amostras: A };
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
    D.ciclos.push(c); D.porNome.set(c.nome, c);
    if (c.tipo === 'frente') for (const f of c.fam) D.frente[f].push(c);
    else if (c.tipo === 'parado') D.parado = c;
    else if (c.tipo === 'costas' || c.tipo === 'lado') D[c.tipo].push(c);
  }
  for (const l of [...D.frente, D.costas, D.lado]) l.sort((a, b) => a.v - b.v);
  if (D.frente[0].length >= 2) { ANDAR_CORRER[0] = D.frente[0][0].vFim; ANDAR_CORRER[1] = D.frente[0][1].v; }
  return D;
}
/**
 * Do fim do andar ao começo da corrida (m/s; o andar e o trote da 1ª família — as três vão de 1,8 a 2,4): o alvo do estado da
 * troca (corridaAlvo; o estado do jogo — estadoJogo — e o das cenas — filtrarCena). Preenchido no decodificar.
 */
export const ANDAR_CORRER = [0, 0];
/** O alvo do estado da troca (0 = andando, 1 = correndo) na velocidade v. */
export function corridaAlvo(v) { return suave(ANDAR_CORRER[0], ANDAR_CORRER[1], v); }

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
    // (a família com menos de MOCAP.familiaMin sai e as outras dividem o peso dela: quase não muda o desenho e corta ~1/3 da
    // soma do amostrar — 2 ou 3 corredores misturados)
    s = 0;
    for (let f = 0; f < 3; f++) { if (w[f] < MOCAP.familiaMin) w[f] = 0; s += w[f]; }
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
/**
 * Os dois ciclos de uma lista que cercam a velocidade v (cada um vale inteiro de c.v a c.vFim) e o peso do de cima — pela
 * curva suave (smoothstep), com a derivada zero nas pontas: pela reta, a velocidade da mão mudava de uma vez na entrada e na
 * saída de cada faixa quando a velocidade filtrada muda depressa (a freada da cena a 3 m/s²: o peso do andar ia de 0 a 8% por
 * passo e o tranco da mão a 3,4 cm/tick²).
 */
function porVelocidade(lista, v, w, u, esp, i0 = 0) {
  if (lista.length <= i0 || !(w > 2e-3)) return;
  if (v <= lista[i0].vFim) { contribuir(lista[i0], u, w, esp); return; }
  for (let i = i0 + 1; i < lista.length; i++) {
    const a = lista[i - 1], b = lista[i];
    if (v < b.v) {
      const t = suave(a.vFim, b.v, v);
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
/**
 * Os pesos da direção (0–1, antes do peso da locomoção): o de lado para a direita (o[0]) e para a esquerda (o[1]) e o de costas
 * (o[2]) — pela direção da velocidade em relação ao rumo (vf para a frente, vl para a direita), a velocidade v e o giro.
 */
export function pesosDirecao(v, vf, vl, giro, o) {
  // (a direção da velocidade vale aos poucos de MOCAP.vDir[0] a [1]: devagar ela vira de uma vez — a parede de uma bola parada,
  // uma trombada — e o ciclo de costas ou de lado entrava num tick: o antebraço pulava 25–31°)
  // (o peso da direção pelo tamanho do próprio vetor (vf, vl): na meia-volta o vetor filtrado passa perto do zero e a direção
  // dele vira de uma vez — pelo módulo da velocidade, o de costas entrava inteiro num passo)
  const m = Math.sqrt(vf * vf + vl * vl), kd = suave(MOCAP.vDir[0], MOCAP.vDir[1], m) * (1 - suave(MOCAP.giro[0], MOCAP.giro[1], Math.abs(giro)));
  const c = m > 1e-9 ? vf / m : 1, s = m > 1e-9 ? vl / m : 0;
  // (o de lado é o passo lateral da marcação, devagar: a 100STYLE vai até ~1,3 m/s com os braços soltos — acima de
  // MOCAP.vLado[0] ele dá lugar à corrida de frente, que é como se corre de lado mais rápido)
  const kl = kd * s * s * (1 - suave(MOCAP.vLado[0], MOCAP.vLado[1], v));
  o[0] = s > 0 ? kl : 0; o[1] = s < 0 ? kl : 0; o[2] = kd * (c < 0 ? c * c : 0);
  return o;
}
const _pd = new Float64Array(3), _pdE = new Float64Array(3);

/**
 * O quaternion de cada osso (Q: Float64Array(13×4)) para a fase u (0–1: u = (j.fase mod 2)/2), a velocidade v, a direção da
 * velocidade em relação ao rumo (vf para a frente, vl para a direita), o id (a personalidade) e o tempo t (s: o ciclo parado).
 * `pd` (opcional): os pesos da direção já prontos (pesosDirecao filtrado no tempo: o estado do aplicarMocap).
 */
export function amostrar(D, u, v, vf, vl, id, t, Q, giro = 0, parado = true, corre = null, pd = null) {
  CONT.n = 0;
  // (parado = false: só a locomoção — nas cenas quem para fica com a pose dela, a respiração e os gestos: camadaCena)
  const wl = parado ? suave(MOCAP.vLoco[0], MOCAP.vLoco[1], v) : 1, wi = 1 - wl;
  if (!pd) pd = pesosDirecao(v, vf, vl, giro, _pd);
  const wSd = wl * pd[0], wSe = wl * pd[1], wB = wl * pd[2], wF = wl - wSd - wSe - wB;
  // (de frente, com `corre` (0–1, o estado: corridaAlvo filtrada no tempo), o andar e a corrida pesam por ele e a corrida segue
  // pela velocidade; sem ele, tudo pela velocidade)
  if (wF > 0) {
    const fw = familias(id);
    for (let f = 0; f < 3; f++) {
      const L = D.frente[f];
      if (corre == null || L.length < 2) porVelocidade(L, v, wF * fw[f], u, false);
      else { contribuir(L[0], u, wF * fw[f] * (1 - corre), false); porVelocidade(L, v > L[1].v ? v : L[1].v, wF * fw[f] * corre, u, false, 1); }
    }
  }
  if (wB > 0) porVelocidade(D.costas, v, wB, u, false);
  // de lado para a esquerda: o espelho do ciclo para a direita, meia passada depois (E ↔ D)
  if (wSd > 0) porVelocidade(D.lado, v, wSd, u, false);
  if (wSe > 0) porVelocidade(D.lado, v, wSe, u + 0.5, true);
  if (wi > 0 && D.parado) contribuir(D.parado, t / D.parado.T + sorteioMarcha(id, 50), wi, false);
  // a soma pesada, contribuição por contribuição
  // (só os ossos que a camada usa: a mão da captura — a rotação do punho — não tem junta na pose de 19)
  const n = CONT.n, ac = _ac;
  ac.fill(0);
  for (let k = 0; k < n; k++) {
    const q = CONT.c[k].q, base = CONT.a[k] * NOSSOS * 4, wk = CONT.w[k], esp = CONT.e[k];
    for (let ib = 0; ib < USADOS.length; ib++) {
      const b = USADOS[ib], i = base + (esp ? PAR[b] : b) * 4, o = b * 4;
      let qx = q[i], qy = q[i + 1];
      const qz = q[i + 2], qw = q[i + 3];
      if (esp) { qx = -qx; qy = -qy; }
      // (todos no hemisfério w ≥ 0: as rotações locais daqui ficam abaixo de 180°. Alinhado ao 1º da lista, o hemisfério mudava
      // quando um ciclo entrava ou saía da mistura e o antebraço pulava 30–70° num passo)
      const p = qw < 0 ? -wk : wk;
      ac[o] += p * qx; ac[o + 1] += p * qy; ac[o + 2] += p * qz; ac[o + 3] += p * qw;
    }
  }
  for (let ib = 0; ib < USADOS.length; ib++) {
    const o = USADOS[ib] * 4, l = len4(ac[o], ac[o + 1], ac[o + 2], ac[o + 3]);
    if (l < 1e-9) { Q[o] = 0; Q[o + 1] = 0; Q[o + 2] = 0; Q[o + 3] = 1; }
    else { Q[o] = ac[o] / l; Q[o + 1] = ac[o + 1] / l; Q[o + 2] = ac[o + 2] / l; Q[o + 3] = ac[o + 3] / l; }
  }
  return Q;
}
const _ac = new Float64Array(NOSSOS * 4);
/** Os ossos que o aplicarMocap lê do Q (todos: as mãos dão a palma da pose estendida, 5.3d). */
const USADOS = OSSOS.map((n, i) => i);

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
  // a palma da pose estendida (5.3d): no fim de P (a pose do desenho com NJX juntas) ou em op.ext (as cenas: os 4 pontos)
  const X = op && op.ext ? op.ext : P.length >= NJX * 3 ? P : null, xb = op && op.ext ? 0 : NJ0 * 3;
  if (!D || !MOCAP.ligado || !(w > 0 || wb > 0)) {
    if (X && D && MOCAP.ligado) for (let q = 0; q < 2; q++) palmaNaMao(P, q, X, xb + (2 + q) * 3);
    return 0;
  }
  if (w > 1) w = 1;
  if (wb > 1) wb = 1;
  const h = j.rumo, fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx;
  const vx = j.vx, vz = j.vz;
  const v = op && op.v != null ? op.v : Math.sqrt(vx * vx + vz * vz);
  const vf = op && op.f != null ? op.f : vx * fx + vz * fz, vl = op && op.l != null ? op.l : vx * rx + vz * rz;
  const fd = op && op.fq != null ? op.fq : j.fase || 0;
  const u = (((fd / 2) % 1) + 1) % 1;
  const giro = op && op.giro != null ? op.giro : 0, tq = op && op.t != null ? op.t : 0;
  // (os pesos da direção com o estado andam no tempo como a troca do andar para a corrida: na meia-volta girando a 4 rad/s, o
  // de lado entrava em ~6 passos e a mão dava 2,7 cm/tick² por eles; uma vez por passo — de novo no mesmo passo, os mesmos)
  // (o estado: o do jogo é o próprio op; o das cenas vem em op.est — null, sem estado)
  const sd = op ? (op.est !== undefined ? op.est : op) : null;
  let pd = null;
  if (sd) {
    if (sd.kt !== tq) {
      // (o estado em números: [com teto, filtrado] × 3 e se já começou; as rampas por chave de texto pesavam no V8)
      const r = sd.kd || (sd.kd = new Float64Array(7));
      if (!(tq - sd.kt < 1.5 * PASSO)) r[6] = 0;
      pesosDirecao(v, vf, vl, giro, _pd);
      for (let c = 0; c < 3; c++) rampaSuaveV(r, 2 * c, _pd[c], MOCAP.direcao, r[6] > 0);
      r[6] = 1; sd.kt = tq;
    }
    pd = _pdE; pd[0] = sd.kd[1]; pd[1] = sd.kd[3]; pd[2] = sd.kd[5];
  }
  amostrar(D, u, v, vf, vl, j.id | 0, tq, Q, giro, !(op && op.semParado), op && op.cr != null ? op.cr : null, pd);
  return nucleo(P, j, w, wb, op, sd, tq, X, xb, fx, fz, rx, rz, v, null);
}

/**
 * O NÚCLEO da camada (a locomoção — aplicarMocap — e os clipes das cenas — aplicarClipe): com os quaternions de cada osso no Q
 * (o desvio no tronco, o arco nas clavículas, o local nos braços), a pelve gira em volta do pivô, a coluna e a cabeça pelo
 * desvio, os braços pela soma do desvio sobre o braço de referência (`clipe`: o da pose; senão, o da passada), as pernas pela IK
 * com os tornozelos presos, o braço fora da coxa, a palma. `clipe`: null (a locomoção) ou {raiz: [frente, cima, direita] (m)}.
 */
function nucleo(P, j, w, wb, op, sd, tq, X, xb, fx, fz, rx, rz, v, clipe) {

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
  // (um clipe da cena, no lugar: o meio dos quadris)
  let px = 0, py = 0, pz = 0, ws = MOCAP.pivoMeio;
  if (clipe) { px = (P[iE] + P[iD]) / 2; py = (P[iE + 1] + P[iD + 1]) / 2; pz = (P[iE + 2] + P[iD + 2]) / 2; }
  else {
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
  for (let c = 0; c < 57; c++) ALVO[c] = P[c];     // (o laço: o set entre Float32 e Float64 é bem mais lento no V8)
  // a rotação que cabe: os quadris girados alcançam os tornozelos (a perna nunca estica além do jogo)
  let k = w;
  if (!caberPelve(P, _h, k, px, py, pz)) {
    let lo = 0, hi = k;
    for (let it = 0; it < 6; it++) { const m = (lo + hi) / 2; if (caberPelve(P, _h, m, px, py, pz)) lo = m; else hi = m; }
    k = lo;
  }
  girarPelve(ALVO, P, _h, k, px, py, pz);
  // a RAIZ do clipe (o peso de um pé para o outro, o agachar): a pelve e os quadris levados pelo peso, no referencial do rumo, o
  // quanto as pernas alcançam (os tornozelos ficam: a IK refaz os joelhos)
  if (clipe && clipe.raiz) levarRaiz(ALVO, P, clipe.raiz, fx, fz, rx, rz, w);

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
  // (o braço de referência do desvio: o da passada; num clipe da cena, o da própria pose — o braço do clipe inteiro com o peso)
  if (!semBraco && wb > 0) { if (clipe) bracosDaPose(P, _BP); else bracosPassada(P, j, _BP); }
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
    qMul(_qa, Q, _qb, 0, 0, (bb + 1) * 4);                // o antebraço no mundo
    qRot(_qb, 0, -L2, 0, _w);
    // o braço da pose + o peso × o DESVIO da captura em relação ao braço da passada (a conta do anim.js: marcha.js
    // bracoPassada): na passada, a captura inteira; num gesto da cena (a comemoração aplica a camada DEPOIS dos gestos, com o
    // peso da conferência caindo) ou numa ação do jogo (a rampa do peso), o desvio por cima do gesto — misturando com o braço da
    // captura, a mão erguida passava pelo meio do caminho até a pendurada e dava o tranco junto (6,5 cm/tick² com a mão subindo).
    // A mão pela soma; o cotovelo pela IK de dois ossos, com o polo pela mesma soma (o comprimento é o da pose)
    const iq = q * 3;
    _pc[0] = _BP[iq]; _pc[1] = _BP[iq + 1]; _pc[2] = _BP[iq + 2]; _ph[0] = _BP[6 + iq]; _ph[1] = _BP[7 + iq]; _ph[2] = _BP[8 + iq];
    const ox0 = P[iO * 3], oy0 = P[iO * 3 + 1], oz0 = P[iO * 3 + 2];
    const mx = P[iM * 3] - ox0 + wb * (_v[0] + _w[0] - (_ph[0] - ox0));
    const my = P[iM * 3 + 1] - oy0 + wb * (_v[1] + _w[1] - (_ph[1] - oy0));
    const mz = P[iM * 3 + 2] - oz0 + wb * (_v[2] + _w[2] - (_ph[2] - oz0));
    const ex = P[iC * 3] - ox0 + wb * (_v[0] - (_pc[0] - ox0));
    const ey = P[iC * 3 + 1] - oy0 + wb * (_v[1] - (_pc[1] - oy0));
    const ez = P[iC * 3 + 2] - oz0 + wb * (_v[2] - (_pc[2] - oz0));
    ikDois(ALVO, iO, iC, iM, ALVO[iO * 3] + mx, ALVO[iO * 3 + 1] + my, ALVO[iO * 3 + 2] + mz, ex, ey, ez, L1, L2);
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
  const st = sd, tSt = tq;
  if (wb > 0 && !semBraco) for (let q = 0; q < 2; q++) foraDaCoxa(ALVO, q, fx, fz, wb, st, tSt);
  for (let c = 0; c < 57; c++) P[c] = ALVO[c];
  // ---- a palma (5.3d): a torção da mão capturada (o osso da mão no antebraço) no antebraço DESENHADO, pelo peso dos braços
  if (X) for (let q = 0; q < 2; q++) {
    if (wb > 0 && !semBraco) palmaCapturada(P, q, Q, _peito, wb, X, xb + (2 + q) * 3);
    else palmaNaMao(P, q, X, xb + (2 + q) * 3);
  }
  // ---- a cabeça do clipe (5.3c + 5.3d): a torção dela em volta do pescoço (a parte que a direção do segmento não guarda)
  if (clipe && X) cabecaDoClipe(P, Q, w, X, xb);
  return Math.max(w, wb);
}

/** As palmas de volta às mãos (o peso 0) depois de um gesto por cima da camada (os da disputa de pênaltis: main.js). */
export function palmasNaMao(P) {
  if (P.length >= NJX * 3 && P[JX.palmaE * 3] === P[JX.palmaE * 3]) { palmaNaMao(P, 0, P, JX.palmaE * 3); palmaNaMao(P, 1, P, JX.palmaD * 3); }
}
/** O ponto da palma `q` (0 = E) com o peso 0: na própria mão (o desenho de sempre; render/esqueleto.js não torce). */
function palmaNaMao(P, q, X, o) {
  const i = (q ? J.maoD : J.maoE) * 3;
  X[o] = P[i]; X[o + 1] = P[i + 1]; X[o + 2] = P[i + 2];
}
/**
 * O ponto da palma `q` pela rotação da mão no antebraço do Q (a convenção do gerador, tools/mocap/gerar.mjs referenciais: o
 * antebraço com Y da mão ao cotovelo e Z a direita do peito sem a parte de Y; a mão com Z o eixo dela mais perto da normal
 * do plano do braço, a média do ciclo — a palma para dentro, para o meio do corpo, é −lado·Z) sobre o antebraço desenhado de P
 * e o peito `peito` (quaternion): a mão + a normal da palma × L_PALMA × w.
 */
function palmaCapturada(P, q, Q, peito, w, X, o) {
  const iC = (q ? J.cotoveloD : J.cotoveloE) * 3, iM = (q ? J.maoD : J.maoE) * 3, lado = q ? 1 : -1, bm = q ? 12 : 8;
  const mx = P[iM], my = P[iM + 1], mz = P[iM + 2];
  let yx = P[iC] - mx, yy = P[iC + 1] - my, yz = P[iC + 2] - mz;
  let l = len3(yx, yy, yz);
  if (!(l > 1e-6)) { X[o] = mx; X[o + 1] = my; X[o + 2] = mz; return; }
  yx /= l; yy /= l; yz /= l;
  qRot(peito, 0, 0, 1, _v);
  const d = _v[0] * yx + _v[1] * yy + _v[2] * yz;
  let zx = _v[0] - d * yx, zy = _v[1] - d * yy, zz = _v[2] - d * yz;
  l = len3(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx;
  qDe9(xx, xy, xz, yx, yy, yz, zx, zy, zz, _qa);
  qMul(_qa, Q, _qb, 0, 0, bm * 4);
  qRot(_qb, 0, 0, 1, _w);
  const k = -lado * L_PALMA * w;
  X[o] = mx + _w[0] * k; X[o + 1] = my + _w[1] * k; X[o + 2] = mz + _w[2] * k;
}

/**
 * O braço q (0 = E) fora da coxa do mesmo lado em O: o giro em volta da frente (fx, fz), no ombro, que tira a falta (até 3
 * passos da conta), × o peso k. Com o estado `st` (o do jogo ou o da cena, no mesmo tempo `t`), o salto da conta é inercializado:
 * o joelho da pose do jogo salta até 13 cm num passo quando o pé sai do chão (o passo de lado) e o braço encostado saltava junto
 * (o tranco da mão a 12 cm/tick²; com um teto de mudança, o empurrão virava um triângulo e o tranco ficava nos vértices; seguindo
 * a conta só por uma mola, o braço entrava na coxa em todo passo do cortejo).
 */
function foraDaCoxa(O, q, fx, fz, k, st, t) {
  const iO = q ? J.ombroD : J.ombroE, iC = q ? J.cotoveloD : J.cotoveloE, iM = q ? J.maoD : J.maoE;
  const iQ = q ? J.quadrilD : J.quadrilE, iK = q ? J.joelhoD : J.joelhoE, lado = q ? 1 : -1;
  for (let c = 0; c < 3; c++) { _bc[c] = O[iC * 3 + c]; _bm[c] = O[iM * 3 + c]; }
  let total = 0;
  for (let it = 0; it < 3; it++) {
    const r = segSeg(O, iC, iM, iQ, iK);
    const folga = r.d - (0.04 - 0.005 * r.s) - (0.085 - 0.023 * r.t) - MOCAP.folgaCoxa, mg = MOCAP.margemCoxa;
    // (a 2ª e a 3ª voltas só corrigem o que a 1ª deixou dentro: a conta do giro é linear e o braço é um arco)
    if (folga >= (it ? -0.002 : mg)) break;
    // (a falta suave: (mg − folga)²/(4 mg) de −mg a mg — a derivada contínua — e a falta inteira abaixo; nunca menos que ela)
    const falta = folga > -mg ? (mg - folga) * (mg - folga) / (4 * mg) : -folga;
    // a distância do ombro ao ponto mais perto do antebraço: o giro que tira a falta
    const px = O[iC * 3] + (O[iM * 3] - O[iC * 3]) * r.s - O[iO * 3], py = O[iC * 3 + 1] + (O[iM * 3 + 1] - O[iC * 3 + 1]) * r.s - O[iO * 3 + 1];
    const pz = O[iC * 3 + 2] + (O[iM * 3 + 2] - O[iC * 3 + 2]) * r.s - O[iO * 3 + 2];
    const raio = Math.max(0.1, len3(px - (px * fx + pz * fz) * fx, py, pz - (px * fx + pz * fz) * fz));
    const ang = -lado * Math.min(0.35, falta / raio * 1.05) * k;
    girarBraco(O, iO, iC, iM, fx, fz, ang);
    total += ang;
  }
  if (!st) return;
  // a INERCIALIZAÇÃO do giro (Bollo, GDC 2018; o estado st.pc some no recomeço do estado — o corte, a elipse —: o salto da conta
  // ali é o do corpo levado, e inercializado deixava o braço dentro da coxa ~0,2 s depois de cada elipse): o giro aplicado = o da
  // conta + um desvio. Quando a conta acelera mais que
  // MOCAP.coxaTranco rad/passo² (o joelho que salta), o desvio recomeça do que faz o giro aplicado seguir com a velocidade de
  // antes; nos outros passos ele volta a zero por uma mola de amortecimento crítico (MOCAP.coxaMola)
  let e = st.pc;
  if (!e) e = st.pc = [{ t: -1, n1: 0, n2: 0, a1: 0, a2: 0, x: 0, v: 0, ok: 0 }, { t: -1, n1: 0, n2: 0, a1: 0, a2: 0, x: 0, v: 0, ok: 0 }];
  const o = e[q ? 1 : 0];
  // (de novo no mesmo passo: o desvio dele, sem andar o estado)
  if (t === o.t && o.ok > 0) { aplicarGiro(O, iO, iC, iM, fx, fz, total, total + o.x); return; }
  if (!(t - o.t < 1.5 * PASSO)) { o.ok = 0; o.x = 0; o.v = 0; }
  o.t = t;
  if (o.ok >= 2) {
    const a = total - 2 * o.n1 + o.n2;
    if (a > MOCAP.coxaTranco || a < -MOCAP.coxaTranco) {
      o.x = 2 * o.a1 - o.a2 - total; o.v = (o.a1 - o.a2) - (total - o.n1);
    } else {
      const kk = MOCAP.coxaMola * PASSO;
      o.v = o.v * (1 - 2 * kk) - kk * kk * o.x; o.x += o.v;
    }
  }
  const apl = total + o.x;
  o.n2 = o.n1; o.n1 = total; o.a2 = o.a1; o.a1 = apl; o.ok = Math.min(2, o.ok + 1);
  aplicarGiro(O, iO, iC, iM, fx, fz, total, apl);
}
/** O braço com o giro `apl` no lugar do `total` da conta (de volta à cópia de antes da conta e girado de uma vez). */
function aplicarGiro(O, iO, iC, iM, fx, fz, total, apl) {
  if (apl === total) return;
  for (let c = 0; c < 3; c++) { O[iC * 3 + c] = _bc[c]; O[iM * 3 + c] = _bm[c]; }
  girarBraco(O, iO, iC, iM, fx, fz, apl);
}
const _bc = new Float64Array(3), _bm = new Float64Array(3);
/** Gira o cotovelo e a mão (iC, iM) de O em volta do eixo da frente (fx, 0, fz) que passa pelo ombro iO, de ang rad. */
function girarBraco(O, iO, iC, iM, fx, fz, ang) {
  if (ang === 0) return;
  _g[0] = fx * Math.sin(ang / 2); _g[1] = 0; _g[2] = fz * Math.sin(ang / 2); _g[3] = Math.cos(ang / 2);
  for (let k = 0; k < 2; k++) {
    const i = k ? iM : iC;
    qRot(_g, O[i * 3] - O[iO * 3], O[i * 3 + 1] - O[iO * 3 + 1], O[i * 3 + 2] - O[iO * 3 + 2], _w);
    O[i * 3] = O[iO * 3] + _w[0]; O[i * 3 + 1] = O[iO * 3 + 1] + _w[1]; O[i * 3 + 2] = O[iO * 3 + 2] + _w[2];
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
const _peito = new Float64Array(4), _pc = new Float64Array(3), _ph = new Float64Array(3), _BP = new Float64Array(12);
/**
 * Os braços da PASSADA da pose P (a conta do anim.js, a mesma da conferência do marcha.js: o balanço amp·sen(π·fase) e a dobra
 * `flex`, dos ombros da pose) em o: os cotovelos E e D (0–5) e as mãos E e D (6–11). O braço desenhado = o da pose + o desvio da
 * captura em relação a este (o teste-mocap G9 confere a conta contra a pose do jogo na passada).
 */
export function bracosPassada(P, j, o) {
  const s = Math.sqrt(j.vx * j.vx + j.vz * j.vz), fase = j.fase || 0;
  const iE = J.ombroE * 3, iD = J.ombroD * 3;
  let orx = P[iD] - P[iE], orz = P[iD + 2] - P[iE + 2];
  const l = Math.sqrt(orx * orx + orz * orz) || 1;
  orx /= l; orz /= l;
  const ofx = orz, ofz = -orx;
  const amp = 0.25 + 0.7 * clamp(s / 7, 0, 1), flex = 0.35 + 1.1 * clamp(s / 5, 0, 1);
  const abre = MARCHA.abre + (j.cond && j.cond.pedalada ? 0.35 : 0), sa = Math.sin(abre), ca = Math.cos(abre);
  const sf = amp * Math.sin(Math.PI * fase);
  for (let q = 0; q < 2; q++) {
    const lado = q ? 1 : -1, iO = q ? iD : iE, b = lado < 0 ? sf : -sf, a2 = b + flex, k = q * 3;
    const cx = P[iO] + (ofx * Math.sin(b) + orx * lado * sa) * BRACO, cy = P[iO + 1] - Math.cos(b) * ca * BRACO;
    const cz = P[iO + 2] + (ofz * Math.sin(b) + orz * lado * sa) * BRACO;
    o[k] = cx; o[k + 1] = cy; o[k + 2] = cz;
    o[6 + k] = cx + (ofx * Math.sin(a2) + orx * lado * 0.08) * ANTEBRACO;
    o[7 + k] = cy - Math.cos(a2) * ANTEBRACO;
    o[8 + k] = cz + (ofz * Math.sin(a2) + orz * lado * 0.08) * ANTEBRACO;
  }
  return o;
}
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
 * barreira e no meio da pedalada (o gesto do passe e do chute fica com a conferência: planejado em cima da hora, o peso que zerava
 * antes do toque puxava o braço num passo); o braço fora da passada (a conferência do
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
 * do marcha.js chama no lugar da camada procedural (ligarMocap(camadaCena(D))) — o peso já com a rampa e a conferência dele.
 * O estado é o do filtrarMarcha do ator (`est`: o relógio est.t anda lá, um passo por passo); por cima, daqui, a velocidade e as
 * componentes filtradas, a troca do andar para a corrida, a fase do desenho e o peso pela velocidade (filtrarCena), uma vez por
 * passo — chamada de novo no mesmo passo (o teste que confere o braço livre), a mesma saída.
 */
export function camadaCena(D) {
  const op = { t: 0, v: 0, f: 0, l: 0, giro: 0, semBraco: false, semParado: true, fq: null, cr: null, est: null };
  return (P, j, w, est, semBraco) => {
    let wv;
    if (est) {
      if (est.ft !== est.t) filtrarCena(est, j);
      wv = est.wvm[1];
    } else {
      const v0 = Math.sqrt(j.vx * j.vx + j.vz * j.vz);
      wv = suave(MOCAP.vLoco[0], MOCAP.vLoco[1], v0) * (1 - suave(MOCAP.vSai[0], MOCAP.vSai[1], v0));
    }
    w *= wv;
    if (!(w > 0)) return 0;
    op.t = est ? est.t : 0; op.semBraco = !!semBraco; op.est = est || null;
    op.v = est ? est.vm : null; op.f = est ? est.fm : null; op.l = est ? est.lm : null; op.giro = est ? est.gm : 0;
    op.cr = est ? est.cm : null; op.fq = est ? est.fq : null;
    return aplicarMocap(D, P, j, w, op);
  };
}
/**
 * Um passo do estado da camada nas cenas (as mesmas contas do estadoJogo; o estado parado há mais de um passo, o ator levado a
 * mais de MOCAP.salto2 m — a elipse — ou a fase recomeçada: recomeça do de agora): vm, fm, lm, gm (a velocidade, as componentes
 * para a frente e para a direita do rumo e o giro, filtrados), cm (o andar ou a corrida), fq (a fase do desenho) e wvm (o peso
 * pela velocidade de AGORA numa rampa: entra em MOCAP.entra s e sai em MOCAP.sai s). Parado, a pose da cena: sem o ciclo parado
 * da captura — quem para fica FIXO com a pose de base, a respiração do cena-atores.js e os gestos por cima; com o ciclo parado, a
 * base congelada levava o braço da captura e o gesto que entra num passo saltava ~7–10 cm a mais; a fila e os treinadores parados
 * ficam como eram (o G3 do teste-marcha).
 */
function filtrarCena(est, j) {
  const h = j.rumo, ch = Math.cos(h), sh = Math.sin(h);
  const v = Math.sqrt(j.vx * j.vx + j.vz * j.vz), f = j.vx * ch + j.vz * sh, l = -j.vx * sh + j.vz * ch, g = j.giro || 0;
  const r = est.wvm || (est.wvm = new Float64Array(3));
  const vivo = est.ft != null && est.t - est.ft < 1.5 * PASSO && est.vm != null &&
    (j.x - est.mx) * (j.x - est.mx) + (j.z - est.mz) * (j.z - est.mz) <= MOCAP.salto2 * MOCAP.salto2 && Math.abs((j.fase || 0) - est.mf) <= 1;
  est.ft = est.t; est.mx = j.x; est.mz = j.z; est.mf = j.fase || 0;
  if (!vivo) {
    est.vm = v; est.fm = f; est.lm = l; est.gm = g; est.cmR = est.cm = ANDAR_CORRER[1] > 0 ? corridaAlvo(v) : null;
    est.fq = null; est.fa = null; r[2] = 0; est.pc = null;
  } else {
    const dv = MOCAP.acel * PASSO;
    est.vm += clamp((v - est.vm) * A_V, -dv, dv); est.fm += clamp((f - est.fm) * A_DIR, -dv, dv); est.lm += clamp((l - est.lm) * A_DIR, -dv, dv);
    est.gm += (g - est.gm) * A_V;
    if (est.cm != null) {
      const dc = PASSO / MOCAP.troca;
      est.cmR += clamp(corridaAlvo(est.vm) - est.cmR, -dc, dc);
      est.cm += (est.cmR - est.cm) * A_TROCA;
    }
  }
  seguirFase(est, j.fase || 0, PASSO);
  // (o peso pela velocidade de agora, não pela filtrada: a rampa já suaviza, e a filtrada fica ~0,25 m/s atrás na freada; quem
  // sai do parado girando no lugar passava de 0 a 1 em ~10 passos e a mão da captura, a ~16 cm da da pose, dava o tranco junto)
  const wv = suave(MOCAP.vLoco[0], MOCAP.vLoco[1], v) * (1 - suave(MOCAP.vSai[0], MOCAP.vSai[1], est.vm));
  rampaSuaveV(r, 0, wv, MOCAP.entra, r[2] > 0, MOCAP.sai); r[2] = 1;
}

/**
 * Um valor 0–1 do estado que segue o alvo com o teto de mudança de 1 a cada `tempo` s e, depois, o filtro de MOCAP.filtroTroca
 * (a derivada contínua: sem o tranco na entrada e na saída da rampa), um passo — caindo, de 1 a cada `tempoCai` s: r[i] é o valor
 * com o teto e r[i + 1] o filtrado; sem `vivo` (a 1ª vez, o estado parado), recomeça do alvo. Devolve r[i + 1].
 */
function rampaSuaveV(r, i, alvo, tempo, vivo, tempoCai = tempo) {
  if (!vivo) { r[i] = r[i + 1] = alvo; return alvo; }
  r[i] += clamp(alvo - r[i], -PASSO / tempoCai, PASSO / tempo);
  r[i + 1] += (r[i] - r[i + 1]) * A_TROCA;
  return r[i + 1];
}
const A_TROCA = 1 - Math.exp(-PASSO / MOCAP.filtroTroca), A_V = 1 - Math.exp(-PASSO / MOCAP.filtroV), A_DIR = 1 - Math.exp(-PASSO / MOCAP.filtroDir);

/**
 * A fase do desenho (est.fq, em passos como j.fase): a da passada seguida por um rastreador de 2ª ordem (proporcional e
 * integral, amortecimento crítico em MOCAP.faseW; sem atraso no ritmo constante) — o ritmo pode mudar de uma vez, a fase do
 * desenho muda a aceleração, não a velocidade. est.fq = null (ou a fase a mais de meio passo) recomeça da de agora, e o ritmo
 * é o visto no passo seguinte. Devolve est.fq.
 */
export function seguirFase(est, fase, dt) {
  const e = est.fq == null ? Infinity : fase - est.fq;
  if (!(Math.abs(e) < 0.5)) {
    // (recomeço: a fase de agora; o ritmo, o do passo seguinte — com o ritmo 0, a fase do desenho ficava ~0,3 s atrás da passada
    // e o braço ia junto com a perna do mesmo lado, para dentro da coxa)
    est.fq = fase; est.fr = 0; est.fn = 1;
  } else if (est.fn === 1) {
    est.fr = (fase - est.fa) / dt; est.fq = fase; est.fn = 2;
  } else {
    const w = MOCAP.faseW;
    est.fr += w * w * e * dt;
    est.fq += (est.fr + 2 * w * e) * dt;
  }
  est.fa = fase;
  return est.fq;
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
  // (uma vez por passo: o main.js chama na 1ª pose do jogador e de novo no mesmo passo — a 2ª, a mesma saída)
  if (!inicio && est.v != null && est.t === m.tick * PASSO) return est.w;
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
    est.crR = est.cr = ANDAR_CORRER[1] > 0 ? corridaAlvo(v) : null;
    est.fq = null; est.pc = null; seguirFase(est, j.fase || 0, PASSO);
    return est.w;
  }
  seguirFase(est, j.fase || 0, PASSO);
  const a = A_V, ad = A_DIR;
  // (e a velocidade da mistura muda no máximo MOCAP.acel m/s por segundo — uma trombada não vira um degrau —; a troca do andar
  // para a corrida anda à parte, no mínimo em MOCAP.troca s: na freada brusca o filtro atravessava a faixa em ~5 passos e o
  // cotovelo ia de 61° a 152°)
  const dv = MOCAP.acel * PASSO;
  est.v += clamp((v - est.v) * a, -dv, dv); est.f += clamp((f - est.f) * ad, -dv, dv); est.l += clamp((l - est.l) * ad, -dv, dv);
  est.giro += (gi - est.giro) * a;
  if (est.cr != null) {
    const dc = PASSO / MOCAP.troca;
    est.crR += clamp(corridaAlvo(est.v) - est.crR, -dc, dc);
    est.cr += (est.crR - est.cr) * A_TROCA;
  }
  const dw = PASSO / MOCAP.rampa;
  est.wb = tudo ? 0 : clamp(alvo, (est.wb ?? est.w) - dw, (est.wb ?? est.w) + dw);
  est.w = tudo || tronco ? 0 : clamp(alvo, est.w - dw, est.w + dw);
  return est.w;
}

// ================================================================================== 5.3d: o OLHAR (a pose estendida)
/**
 * O OLHAR de um jogador no jogo (o estado em est.ol — o do estadoJogo; um passo por passo da simulação): a cabeça vira para a
 * bola SOBRE O PESCOÇO (a junta da cabeça é a da pose: só a orientação muda) e escreve os pontos cabecaFrente e cabecaCima no
 * fim de P (js/pose-estendida.js; P com NJX juntas). A direção do olhar anda NO MUNDO por uma mola de amortecimento crítico
 * (MOCAP.olhar.w; teto vMax): o peito oscila com a passada e a cabeça fica no alvo (o reflexo vestíbulo-cólico); depois ela é
 * levada ao referencial do pescoço da pose e presa (a guinada a ±yaw; a arfagem de −baixo a +cima; o resto do olhar é dos
 * olhos, render/rosto-vivo.js, que guardam a direção no mundo e se limitam na cabeça: os dois nunca brigam). O alvo volta à
 * frente com a bola atrás do peito (atras), perto da cabeça (perto: nas mãos, no peito) e com o corpo deitado (deitado).
 * Sem `m.bola`: a frente. `inicio` (o 1º passo, um corte) recomeça no alvo. Devolve o ângulo de guinada aplicado (rad).
 */
export function olharJogo(j, m, P, est, inicio = false) {
  if (P.length < NJX * 3) return 0;
  if (!MOCAP.ligado) { for (let i = JX.cabecaFrente * 3; i < (JX.cabecaCima + 1) * 3; i++) P[i] = NaN; return 0; }
  const O = MOCAP.olhar, ic = J.cabeca * 3, ip = J.pescoco * 3, iE = J.ombroE * 3, iD = J.ombroD * 3;
  // o referencial do pescoço (o do desenho de sempre, render/esqueleto.js tronco): Y = pescoço → cabeça; X = a linha dos
  // ombros sem a parte de Y (a direita); F = Y × X (a frente)
  let yx = P[ic] - P[ip], yy = P[ic + 1] - P[ip + 1], yz = P[ic + 2] - P[ip + 2];
  let l = len3(yx, yy, yz) || 1e-9; yx /= l; yy /= l; yz /= l;
  let xx = P[iD] - P[iE], xy = P[iD + 1] - P[iE + 1], xz = P[iD + 2] - P[iE + 2];
  const dd = xx * yx + xy * yy + xz * yz; xx -= dd * yx; xy -= dd * yy; xz -= dd * yz;
  l = len3(xx, xy, xz) || 1e-9; xx /= l; xy /= l; xz /= l;
  const fx = yy * xz - yz * xy, fy = yz * xx - yx * xz, fz = yx * xy - yy * xx;
  let s = est.ol;
  if (!s) s = est.ol = { t: -1, yw: 0, pw: 0, vy: 0, vp: 0, a: 0, e: 0 };
  const tick = m.tick ?? 0;
  if (s.t !== tick || inicio) {
    const novo = inicio || s.t < 0 || tick - s.t !== 1;
    s.t = tick;
    // o alvo no mundo: a bola (a direção da cabeça a ela) ou a frente da cabeça de agora
    let gx = fx, gy = fy, gz = fz, liga = 0;
    const b = m.bola && m.bola.p;
    if (b) {
      const dx = b.x - P[ic], dy = b.y - P[ic + 1], dz = b.z - P[ic + 2], dist = len3(dx, dy, dz);
      // a bola em relação ao peito (horizontal: a frente pela linha dos ombros)
      const rx = P[iD] - P[iE], rz = P[iD + 2] - P[iE + 2], rl = Math.sqrt(rx * rx + rz * rz) || 1;
      const aRel = Math.atan2((dx * rx + dz * rz) / rl, (dx * rz - dz * rx) / rl);
      liga = (1 - suave(O.atras[0], O.atras[1], Math.abs(aRel))) * suave(O.perto[0], O.perto[1], dist) * suave(O.deitado[0], O.deitado[1], yy);
      if (liga > 0 && dist > 1e-6) { gx = dx / dist; gy = dy / dist; gz = dz / dist; }
    }
    // o alvo PRESO no pescoço antes da mola (a mola anda no mundo: com o alvo solto além do limite, a cabeça corria até ele e
    // a trava cortava a velocidade de uma vez); com liga < 1, o alvo vai do da bola à frente pela guinada e pela arfagem
    let a = Math.atan2(gx * xx + gy * xy + gz * xz, gx * fx + gy * fy + gz * fz);
    let e = Math.atan2(gx * yx + gy * yy + gz * yz, Math.sqrt((gx * xx + gy * xy + gz * xz) ** 2 + (gx * fx + gy * fy + gz * fz) ** 2));
    a = clamp(a, -O.yaw, O.yaw) * liga; e = clamp(e, -O.baixo, O.cima) * liga;
    cabecaEm(a, e, xx, xy, xz, yx, yy, yz, fx, fy, fz, _olF, _olU);
    const yT = Math.atan2(_olF[2], _olF[0]), pT = Math.asin(clamp(_olF[1], -1, 1));
    if (novo) { s.yw = yT; s.pw = pT; s.vy = 0; s.vp = 0; }
    else {
      const w = O.w, dt = PASSO;
      let ey = yT - s.yw; ey -= 2 * Math.PI * Math.round(ey / (2 * Math.PI));
      s.vy += (w * w * ey - 2 * w * s.vy) * dt; s.vp += (w * w * (pT - s.pw) - 2 * w * s.vp) * dt;
      const v = Math.sqrt(s.vy * s.vy + s.vp * s.vp);
      if (v > O.vMax) { s.vy *= O.vMax / v; s.vp *= O.vMax / v; }
      s.yw += s.vy * dt; s.pw += s.vp * dt;
    }
    // a direção da mola no referencial do pescoço (presa de novo: o pescoço pode ter virado além dela neste passo)
    const cp = Math.cos(s.pw), qx = cp * Math.cos(s.yw), qy = Math.sin(s.pw), qz = cp * Math.sin(s.yw);
    const a0 = Math.atan2(qx * xx + qy * xy + qz * xz, qx * fx + qy * fy + qz * fz);
    const e0 = Math.atan2(qx * yx + qy * yy + qz * yz, Math.sqrt((qx * xx + qy * xy + qz * xz) ** 2 + (qx * fx + qy * fy + qz * fz) ** 2));
    s.a = clamp(a0, -O.yaw, O.yaw); s.e = clamp(e0, -O.baixo, O.cima);
    // presa: a cabeça é LEVADA pelo pescoço — a mola volta para dentro do limite, parada no mundo (o corpo que vira mais depressa
    // que a mola deixava a direção dela para trás; passando de 180° do pescoço, a guinada presa trocava de lado num passo)
    if (s.a !== a0 || s.e !== e0) {
      cabecaEm(s.a, s.e, xx, xy, xz, yx, yy, yz, fx, fy, fz, _olF, _olU);
      s.yw = Math.atan2(_olF[2], _olF[0]); s.pw = Math.asin(clamp(_olF[1], -1, 1)); s.vy = 0; s.vp = 0;
    }
  }
  cabecaEm(s.a, s.e, xx, xy, xz, yx, yy, yz, fx, fy, fz, _olF, _olU);
  const o = JX.cabecaFrente * 3, u = JX.cabecaCima * 3;
  P[o] = P[ic] + _olF[0] * L_CABECA; P[o + 1] = P[ic + 1] + _olF[1] * L_CABECA; P[o + 2] = P[ic + 2] + _olF[2] * L_CABECA;
  P[u] = P[ic] + _olU[0] * L_CABECA; P[u + 1] = P[ic + 1] + _olU[1] * L_CABECA; P[u + 2] = P[ic + 2] + _olU[2] * L_CABECA;
  return s.a;
}
const _olF = new Float64Array(3), _olU = new Float64Array(3);

// ================================================================================== 5.3c: a CAMADA B (os clipes das cenas)
// Os clipes capturados no lugar (assets/mocap/cenas.js, gerado por tools/mocap/gerar-cenas.mjs; Rocketbox MIT): o parado (a
// fila do pré-jogo, quem fica fixo nas cenas), a festa (a comemoração), as palmas, as palmas por cima da cabeça, o aceno e os
// ombros. Cada clipe passa pelo MESMO núcleo da locomoção (nucleo): o tronco pelo desvio do neutro, a raiz (o peso de um pé para
// o outro, o agachar) com os tornozelos presos (a IK refaz os joelhos: os pés da cena não saem do lugar), os braços do clipe
// inteiros pelo peso (o braço de referência é o da própria pose), a palma e a torção da cabeça (os pontos da pose estendida).
// A escolha do clipe sai do id e de uma chave da cena (o tick do gol) — nunca do m.rng —, e a entrada e a saída andam numa
// rampa suave (MOCAP.clipe): a troca nunca salta.
MOCAP.clipe = {
  entra: 0.35,          // s — o peso de um clipe vai de 0 a 1 em tanto (smoothstep)
  sai: 0.4,             // s — e de 1 a 0
  emenda: 0.15,         // s — a volta do trecho que repete (as palmas) mistura o fim com o começo em tanto
};

/**
 * Os clipes decodificados: {clipes: [{nome, uso, fps, n, T, laco (true: o clipe inteiro repete; [a, b]: o trecho que repete,
 * s; null: uma vez), q: Float32Array(n × 13 × 4), raiz: Float32Array(n × 3) (m: frente, cima, direita)}], porNome, porUso}.
 */
export function decodificarCenas(C) {
  const by = bytesDe(C.dados), nW = by.length / 4, pal = new Uint32Array(nW);
  for (let i = 0; i < nW; i++) pal[i] = (by[i * 4] | (by[i * 4 + 1] << 8) | (by[i * 4 + 2] << 16) | (by[i * 4 + 3] << 24)) >>> 0;
  const rb = bytesDe(C.raiz), ri = new Int16Array(rb.length / 2);
  for (let i = 0; i < ri.length; i++) ri[i] = ((rb[i * 2] | (rb[i * 2 + 1] << 8)) << 16) >> 16;
  const tmp = new Float64Array(4);
  const DC = { clipes: [], porNome: new Map(), porUso: new Map() };
  for (const m of C.clipes) {
    const q = new Float32Array(m.n * NOSSOS * 4), raiz = new Float32Array(m.n * 3);
    for (let k = 0; k < m.n * NOSSOS; k++) { decodificarQ(pal[m.ini + k], tmp); q.set(tmp, k * 4); }
    for (let k = 0; k < m.n * 3; k++) raiz[k] = ri[m.iniRaiz * 3 + k] / 1000;
    const cl = { nome: m.nome, uso: m.uso, fps: m.fps, n: m.n, T: (m.n - 1) / m.fps, laco: m.laco === true ? true : Array.isArray(m.laco) ? m.laco : null, q, raiz };
    DC.clipes.push(cl); DC.porNome.set(cl.nome, cl);
    if (!DC.porUso.has(cl.uso)) DC.porUso.set(cl.uso, []);
    DC.porUso.get(cl.uso).push(cl);
  }
  return DC;
}

/** O tempo DENTRO do clipe (s) aos t s dele: no laço inteiro, o resto do período; no trecho [a, b], a volta nele; senão, preso. */
export function tempoDoClipe(cl, t) {
  if (!(t > 0)) return 0;
  if (cl.laco === true) return t % cl.T;
  if (cl.laco) { const a = cl.laco[0], b = cl.laco[1]; return t <= b ? t : a + ((t - a) % (b - a)); }
  return t < cl.T ? t : cl.T;
}
const _clq = new Float64Array(NOSSOS * 4), _clr = new Float64Array(3);
/**
 * O clipe `cl` aos t s em Q (13 × 4) e R (a raiz: frente, cima, direita): o B-spline quadrático pelos quadros (a derivada
 * contínua, como na locomoção), o laço pelo período (o último quadro é o primeiro) e a volta do trecho [a, b] misturada em
 * MOCAP.clipe.emenda s. `espelho`: o clipe do outro lado (E ↔ D, o plano do meio; a raiz para o outro lado).
 */
export function amostrarClipe(cl, t, Q, R, espelho = false) {
  const u = tempoDoClipe(cl, t);
  amostrarQuadro(cl, u, Q, R, espelho);
  // a volta do trecho que repete: os últimos `emenda` s antes de b misturam com os mesmos antes de a (o mesmo lugar da volta)
  if (cl.laco && cl.laco !== true && t > cl.laco[1] - MOCAP.clipe.emenda) {
    const a = cl.laco[0], b = cl.laco[1], e = MOCAP.clipe.emenda, r = u - (b - e);
    if (r > 0 && r < e) {
      amostrarQuadro(cl, u - (b - a), _clq, _clr, espelho);
      const k = suave(0, 1, r / e);
      for (let i = 0; i < NOSSOS; i++) {
        const o = i * 4, s = Q[o] * _clq[o] + Q[o + 1] * _clq[o + 1] + Q[o + 2] * _clq[o + 2] + Q[o + 3] * _clq[o + 3] < 0 ? -1 : 1;
        for (let c = 0; c < 4; c++) Q[o + c] = Q[o + c] * (1 - k) + s * _clq[o + c] * k;
        qNorm(Q, o);
      }
      for (let c = 0; c < 3; c++) R[c] = R[c] * (1 - k) + _clr[c] * k;
    }
  }
  return Q;
}
function amostrarQuadro(cl, u, Q, R, espelho) {
  const nU = cl.laco === true ? cl.n - 1 : cl.n, x = u * cl.fps + 0.5, k0 = Math.floor(x), tt = x - k0;
  const p0 = 0.5 * (1 - tt) * (1 - tt), p2 = 0.5 * tt * tt, p1 = 1 - p0 - p2;
  Q.fill(0); R[0] = R[1] = R[2] = 0;
  for (let r = 0; r < 3; r++) {
    const p = r === 0 ? p0 : r === 1 ? p1 : p2;
    let k = k0 - 1 + r;
    k = cl.laco === true ? ((k % nU) + nU) % nU : k < 0 ? 0 : k > nU - 1 ? nU - 1 : k;
    const base = k * NOSSOS * 4, q = cl.q;
    for (let b = 0; b < NOSSOS; b++) {
      const i = base + (espelho ? PAR[b] : b) * 4, o = b * 4;
      let qx = q[i], qy = q[i + 1];
      const qz = q[i + 2], qw = q[i + 3];
      if (espelho) { qx = -qx; qy = -qy; }
      const pp = qw < 0 ? -p : p;
      Q[o] += pp * qx; Q[o + 1] += pp * qy; Q[o + 2] += pp * qz; Q[o + 3] += pp * qw;
    }
    R[0] += p * cl.raiz[k * 3]; R[1] += p * cl.raiz[k * 3 + 1]; R[2] += p * cl.raiz[k * 3 + 2] * (espelho ? -1 : 1);
  }
  for (let b = 0; b < NOSSOS; b++) qNorm(Q, b * 4);
}

const _opClipe = { raiz: new Float64Array(3) }, _mxq = new Float64Array(NOSSOS * 4), _mxr = new Float64Array(3);
/**
 * Um clipe na pose P (19 juntas; alterada no lugar) do ator `j` (o rumo, os pés), aos t s do clipe, com o peso w. op: {est (o
 * estado do ator: o braço fora da coxa), tr (o relógio do estado), ext (os 4 pontos da pose estendida do ator: a palma e a torção
 * da cabeça; sem ele, no fim de P se couber), semBraco (os braços como estão, presos ao peito: um gesto da cena com as mãos
 * ocupadas), espelho, wb (o peso dos braços; sem ele, w), mix ({cl, t, k}: o clipe seguinte aos t s dele com o peso k — a emenda)}.
 * Devolve o peso aplicado.
 */
export function aplicarClipe(P, j, cl, t, w, op = null) {
  const X = op && op.ext ? op.ext : P.length >= NJX * 3 ? P : null, xb = op && op.ext ? 0 : NJ0 * 3;
  if (!cl || !MOCAP.ligado || !(w > 0)) { if (X) extrasNeutros(P, X, xb); return 0; }
  if (w > 1) w = 1;
  let wb = op && op.wb != null ? op.wb : w;
  if (wb > 1) wb = 1;
  amostrarClipe(cl, t, Q, _opClipe.raiz, !!(op && op.espelho));
  // a EMENDA de dois clipes (a cadeia de festas): o próximo aos t s dele, misturado com o peso k (nlerp pelo mesmo hemisfério)
  const mx = op && op.mix;
  if (mx && mx.k > 0) {
    amostrarClipe(mx.cl, mx.t, _mxq, _mxr, !!(op && op.espelho));
    const k = mx.k > 1 ? 1 : mx.k, R = _opClipe.raiz;
    for (let b = 0; b < NOSSOS; b++) {
      const o = b * 4, sg = Q[o] * _mxq[o] + Q[o + 1] * _mxq[o + 1] + Q[o + 2] * _mxq[o + 2] + Q[o + 3] * _mxq[o + 3] < 0 ? -1 : 1;
      for (let c = 0; c < 4; c++) Q[o + c] = Q[o + c] * (1 - k) + sg * _mxq[o + c] * k;
      qNorm(Q, o);
    }
    for (let c = 0; c < 3; c++) R[c] = R[c] * (1 - k) + _mxr[c] * k;
  }
  const h = j.rumo, fx = Math.cos(h), fz = Math.sin(h);
  return nucleo(P, j, w, wb, op, op ? op.est ?? null : null, op ? op.tr ?? 0 : 0, X, xb, fx, fz, -fz, fx, 0, _opClipe);
}
/** Os pontos da pose estendida sem camada (o desenho de sempre, e contínuos com os da camada a peso 0): a cabeça na frente do pescoço, as palmas nas mãos. */
export function extrasNeutros(P, X, xb) {
  pescocoDe(P, _pn);
  const ic = J.cabeca * 3;
  X[xb] = P[ic] + _pn[6] * L_CABECA; X[xb + 1] = P[ic + 1] + _pn[7] * L_CABECA; X[xb + 2] = P[ic + 2] + _pn[8] * L_CABECA;
  X[xb + 3] = P[ic] + _pn[3] * L_CABECA; X[xb + 4] = P[ic + 1] + _pn[4] * L_CABECA; X[xb + 5] = P[ic + 2] + _pn[5] * L_CABECA;
  palmaNaMao(P, 0, X, xb + 6); palmaNaMao(P, 1, X, xb + 9);
}
const _pn = new Float64Array(9);
/** Os cotovelos (0–5) e as mãos (6–11) da própria pose em o (o braço de referência do clipe: o desvio é o clipe inteiro). */
function bracosDaPose(P, o) {
  for (let c = 0; c < 3; c++) {
    o[c] = P[J.cotoveloE * 3 + c]; o[3 + c] = P[J.cotoveloD * 3 + c]; o[6 + c] = P[J.maoE * 3 + c]; o[9 + c] = P[J.maoD * 3 + c];
  }
}
/**
 * A raiz do clipe (R: frente, cima, direita, m) × w levada à pelve e aos quadris de O (no rumo f, r), o quanto as pernas de P
 * alcançam os tornozelos (nunca mais longe que a perna da pose ou o alcance do jogo).
 */
function levarRaiz(O, P, R, fx, fz, rx, rz, w) {
  const dx = (R[0] * fx + R[2] * rx) * w, dy = R[1] * w, dz = (R[0] * fz + R[2] * rz) * w;
  if (dx === 0 && dy === 0 && dz === 0) return;
  const cabe = f => {
    for (let p = 0; p < 2; p++) {
      const iQ = (p ? J.quadrilD : J.quadrilE) * 3, iT = (p ? J.tornozeloD : J.tornozeloE) * 3;
      const d = len3(P[iT] - (O[iQ] + dx * f), P[iT + 1] - (O[iQ + 1] + dy * f), P[iT + 2] - (O[iQ + 2] + dz * f));
      const d0 = len3(P[iT] - O[iQ], P[iT + 1] - O[iQ + 1], P[iT + 2] - O[iQ + 2]);
      if (d > Math.max(LMAX, d0) + 1e-6) return false;
    }
    return true;
  };
  let f = 1;
  if (!cabe(1)) { let lo = 0, hi = 1; for (let it = 0; it < 7; it++) { const m = (lo + hi) / 2; if (cabe(m)) lo = m; else hi = m; } f = lo; }
  for (const i of PELVE3) { O[i * 3] += dx * f; O[i * 3 + 1] += dy * f; O[i * 3 + 2] += dz * f; }
}
/**
 * A torção da cabeça do clipe (a parte do desvio da cabeça em volta do eixo do segmento: o "olhar em volta"; o resto — a
 * inclinação — já foi pela direção do segmento) × w nos pontos da cabeça, sobre o pescoço de P (o desenho de sempre com a
 * torção 0). No referencial do clipe (x frente, y cima, z direita), girar em volta de +y leva a frente para a esquerda.
 */
function cabecaDoClipe(P, Qc, w, X, xb) {
  const o = 4 * 4;
  let a = 2 * Math.atan2(Qc[o + 1], Qc[o + 3]);
  if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI;
  pescocoDe(P, _pn);
  cabecaEm(-a * w, 0, _pn[0], _pn[1], _pn[2], _pn[3], _pn[4], _pn[5], _pn[6], _pn[7], _pn[8], _olF, _olU);
  const ic = J.cabeca * 3;
  X[xb] = P[ic] + _olF[0] * L_CABECA; X[xb + 1] = P[ic + 1] + _olF[1] * L_CABECA; X[xb + 2] = P[ic + 2] + _olF[2] * L_CABECA;
  X[xb + 3] = P[ic] + _olU[0] * L_CABECA; X[xb + 4] = P[ic + 1] + _olU[1] * L_CABECA; X[xb + 5] = P[ic + 2] + _olU[2] * L_CABECA;
}

// ------------------------------------------------------------------------------------------------ os clipes nas cenas
// (o hash sem estado do rng.js, copiado: o mocap.js não importa o rng — a escolha é função do id e da chave da cena)
function hashCena(a, b) {
  let x = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x632BE5AB, 0xC2B2AE35);
  x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 12; x = Math.imul(x, 0x297A2D39); x ^= x >>> 15;
  return x >>> 0;
}
/** Os 4 pontos da pose estendida do ator de cena (a.ext; a.extAnt: os do passo anterior, que o desenho interpola). */
function extDe(a) {
  if (!a.ext) { a.ext = new Float32Array(12); a.extAnt = new Float32Array(12); a.extNovo = true; }
  return a.ext;
}
const _jf = { rumo: 0, vx: 0, vz: 0 };
const novoEstado = () => ({ uso: null, nome: null, t0: 0, t: -1, w: 0, est: {}, espelho: false, wt: null, f: 0 });
/** O peso do tronco e da raiz do clipe pela velocidade do ator (1 parado, 0 trotando; COMEMORA.trote), com o teto de mudança. */
function pesoTronco(s, j) {
  const v = Math.hypot(j.vx || 0, j.vz || 0), alvo = 1 - suave(COMEMORA.trote[0], COMEMORA.trote[1], v);
  if (s.wt == null) s.wt = alvo;
  s.wt += clamp(alvo - s.wt, -PASSO / COMEMORA.troteRampa, PASSO / COMEMORA.troteRampa);
  return s.wt;
}
const _xa = new Float64Array(12), _xm = new Float64Array(9);
/**
 * Os pontos de um gesto por cima de outro clipe (`sobre`): os de antes (_xa, com a cabeça e as mãos de antes em _xm) e os do
 * gesto misturados pelo peso w — as direções da cabeça (no comprimento L_CABECA) e os vetores das palmas (o peso vai junto).
 */
function misturarExtras(P, X, w) {
  for (let p = 0; p < 4; p++) {
    const o = p * 3, im = p < 2 ? J.cabeca * 3 : p === 2 ? J.maoE * 3 : J.maoD * 3, mo = p < 2 ? 0 : p === 2 ? 3 : 6;
    let vx = (_xa[o] - _xm[mo]) * (1 - w) + (X[o] - P[im]) * w;
    let vy = (_xa[o + 1] - _xm[mo + 1]) * (1 - w) + (X[o + 1] - P[im + 1]) * w;
    let vz = (_xa[o + 2] - _xm[mo + 2]) * (1 - w) + (X[o + 2] - P[im + 2]) * w;
    if (p < 2) { const l = len3(vx, vy, vz) || 1; vx *= L_CABECA / l; vy *= L_CABECA / l; vz *= L_CABECA / l; }
    X[o] = P[im] + vx; X[o + 1] = P[im + 1] + vy; X[o + 2] = P[im + 2] + vz;
  }
}
/** Guarda no ator o que o depois() precisa: os ângulos da cabeça sobre o pescoço, as mãos e os vetores das palmas. */
function guardar(a) {
  const X = a.ext, P = a.atu;
  const g = a.mcX ?? (a.mcX = { a: 0, e: 0, m: new Float64Array(6), p: new Float64Array(6) });
  pescocoDe(P, _pn);
  const ic = J.cabeca * 3, fx = X[0] - P[ic], fy = X[1] - P[ic + 1], fz = X[2] - P[ic + 2];
  const px = fx * _pn[0] + fy * _pn[1] + fz * _pn[2], py = fx * _pn[3] + fy * _pn[4] + fz * _pn[5], pf = fx * _pn[6] + fy * _pn[7] + fz * _pn[8];
  g.a = Math.atan2(px, pf); g.e = Math.atan2(py, Math.sqrt(px * px + pf * pf));
  for (let q = 0; q < 2; q++) {
    const im = (q ? J.maoD : J.maoE) * 3, b = q * 3;
    for (let c = 0; c < 3; c++) { g.m[b + c] = P[im + c]; g.p[b + c] = X[6 + b + c] - P[im + c]; }
  }
}
/**
 * A CAMADA B nas cenas (o que o marcha.js guarda: ligarClipes): o parado, os gestos (as palmas, as palmas por cima da cabeça, o
 * aceno, os ombros), a festa da comemoração e as mãos dos treinadores. O estado de cada ator: o parado em a.mcP, cada gesto
 * pelo uso em a.mcG (a.mcB = o último com peso), a festa em a.mcF ({uso, nome, t0, t, w, ws, k, f, est, espelho, wt}); os
 * pontos da pose estendida em a.ext/a.extAnt (o desenho interpola os dois) e o que o depois() precisa em a.mcX; o passo em
 * a.mcBk. O peso de cada clipe anda numa rampa suave (MOCAP.clipe.entra/sai) no relógio da cena.
 */
export function camadaClipes(DC) {
  const usos = uso => DC.porUso.get(uso) || [];
  const CADEIA = COMEMORA.cadeia.map(n => DC.porNome.get(n)).filter(Boolean);
  const API = {
    DC,
    /** A festa da última comemoração do autor (a escolha do próximo gol não repete). */
    ultimaFesta: null,
    /**
     * O passo dos pontos do ator: os de agora viram os de antes (chamado UMA vez por passo da cena, antes dos clipes dele); o 1º
     * passo começa com os dois iguais (o desenho não interpola do nada).
     */
    passo(a) {
      a.mcBk = (a.mcBk | 0) + 1;
      if (a.ext) a.extAnt.set(a.ext);
    },
    /** Sem clipe neste passo: os pontos neutros (o desenho de sempre, contínuo com o da camada a peso 0). */
    neutro(a) {
      if (!a.ext) return;
      extrasNeutros(a.atu, a.ext, 0);
      guardar(a);
      if (a.extNovo) { a.extAnt.set(a.ext); a.extNovo = false; }
    },
    /**
     * Um clipe do `uso` no ator: o nome pelo id (e a chave da cena), o relógio dele desde a 1ª vez que o peso passou de 0 (a
     * escolha fica até o peso voltar a 0), o peso w (a janela da cena) × a rampa da entrada; o tronco e a raiz saem andando
     * (COMEMORA.trote, com a rampa: o andar é da locomoção) e os braços ficam. P = a pose do ator (19 juntas, alterada no
     * lugar). opc: {canal ('p': o parado, a base do ator fixo; senão o gesto — dois estados, um clipe de cada por passo), sobre
     * (um gesto por cima de outro clipe: os pontos da pose estendida misturados pelo peso, sem salto na entrada), semBraco,
     * espelho (null: pelo id), chave, nome (força um clipe), fase (s: o clipe começa nesse ponto)}. Devolve o peso aplicado (0: os
     * pontos neutros, menos com `sobre`).
     */
    gesto(a, P, j, uso, t, w, opc = null) {
      // (o estado: o do parado em a.mcP; o de cada gesto pelo uso em a.mcG — dois gestos que se cruzam na janela da cena, as
      // palmas saindo e o aceno entrando, não recomeçam um ao outro; a.mcB = o do último gesto com peso)
      const sobre = !!(opc && opc.sobre), G = opc && opc.canal === 'p' ? null : (a.mcG ?? (a.mcG = {}));
      const s = G ? (G[uso] ?? (G[uso] = novoEstado())) : (a.mcP ?? (a.mcP = novoEstado()));
      const lista = usos(uso);
      if (!(w > 0) || !lista.length) { if (s.uso === uso) s.uso = null; if (!sobre) API.neutro(a); return 0; }
      if (s.uso !== uso || !(t - s.t < 0.1)) {
        // começa: o clipe pelo id e pela chave (sem repetir o último deste ator)
        let k = hashCena(a.id | 0, opc && opc.chave != null ? opc.chave | 0 : 7) % lista.length;
        if (opc && opc.nome) k = Math.max(0, lista.findIndex(c => c.nome === opc.nome));
        else if (lista.length > 1 && lista[k].nome === s.nome) k = (k + 1) % lista.length;
        s.uso = uso; s.nome = lista[k].nome; s.t0 = t; s.est = {}; s.wt = null; s.f = opc && opc.fase ? opc.fase : 0;
        s.espelho = opc && opc.espelho != null ? !!opc.espelho : (hashCena(a.id | 0, 91) & 1) === 1;
      }
      s.t = t;
      if (G) a.mcB = s;
      s.k = a.mcBk | 0; s.ws = null;
      return aplicarEstado(a, P, j, s, t, w * suave(0, MOCAP.clipe.entra, t - s.t0), sobre, !!(opc && opc.semBraco));
    },
    /**
     * A SAÍDA do parado (o ator fixo que volta a andar: cena-atores.js soltar): o clipe segue no relógio dele com o peso caindo
     * em MOCAP.clipe.sai s por cima da pose de agora (sem ela, a pose do parado pulava para a do andar num passo: a torção da
     * cabeça e o braço do clipe). Devolve o peso aplicado (0: acabou; os pontos ficam para o neutro).
     */
    sairParado(a, P, j) {
      const s = a.mcP;
      if (!s || !s.uso || s.k === (a.mcBk | 0)) return 0;
      return sair(a, P, j, s, false);
    },
    /**
     * Depois dos gestos da cena (os de código: as mãos na cintura, o aperto, a cabeça baixa) por cima do clipe: o gesto
     * capturado que a cena deixou de pedir neste passo sai na rampa (a janela da cena acabou de um passo para o outro: o plano
     * mudou), os pontos da cabeça refeitos no pescoço de agora (os ângulos do último clipe) e a palma que saiu com a mão some na
     * distância (COMEMORA.palmaSai m: a torção é do braço do clipe, não do gesto).
     */
    depois(a) {
      // (primeiro os pontos na pose de agora: a saída por cima mistura com eles — com os de antes dos gestos, a cabeça que o
      // gesto baixou deixava a direção de antes 8 cm fora do lugar e o olhar subia 70° no fim da rampa)
      API.refazer(a);
      const G = a.mcG;
      if (G) for (const u in G) { const s = G[u]; if (s.uso && s.k !== (a.mcBk | 0)) sair(a, a.atu, a.j, s, true); }
    },
    /**
     * O ator RECRIADO num lugar novo (a elipse das cenas: cena-atores.js recriarAtor, no corte): os pontos neutros na pose nova, os
     * de antes iguais (o desenho não interpola do lugar velho) e o parado acaba sem a rampa (ele recomeça quando o ator parar).
     */
    recriar(a) {
      if (a.mcP) { a.mcP.uso = null; a.mcP.ws = null; a.mcP.w = 0; }
      if (!a.ext) return;
      extrasNeutros(a.atu, a.ext, 0); a.extAnt.set(a.ext); a.extNovo = false;
      guardar(a);
    },
    /** Os pontos da cabeça no pescoço de agora e a palma pela mão (o fim do depois). */
    refazer(a) {
    /**
     * Depois dos gestos da cena (os de código: as mãos na cintura, o aperto, a cabeça baixa) por cima do clipe: os pontos da
     * cabeça refeitos no pescoço de agora (os ângulos do último clipe) e a palma que saiu com a mão some na distância
     * (COMEMORA.palmaSai m: a torção é do braço do clipe, não do gesto).
     */
      const g = a.mcX, X = a.ext, P = a.atu;
      if (!g || !X) return;
      pescocoDe(P, _pn);
      cabecaEm(g.a, g.e, _pn[0], _pn[1], _pn[2], _pn[3], _pn[4], _pn[5], _pn[6], _pn[7], _pn[8], _olF, _olU);
      const ic = J.cabeca * 3;
      for (let c = 0; c < 3; c++) { X[c] = P[ic + c] + _olF[c] * L_CABECA; X[3 + c] = P[ic + c] + _olU[c] * L_CABECA; }
      for (let q = 0; q < 2; q++) {
        const im = (q ? J.maoD : J.maoE) * 3, o = 6 + q * 3, m = g.m, b = q * 3;
        const d = len3(P[im] - m[b], P[im + 1] - m[b + 1], P[im + 2] - m[b + 2]);
        const k = 1 - suave(COMEMORA.palmaSai[0], COMEMORA.palmaSai[1], d);
        for (let c = 0; c < 3; c++) X[o + c] = P[im + c] + g.p[b + c] * k;
      }
    },
    /**
     * A COMEMORAÇÃO (js/comemoracao.js é do fecho: a cena chama isto depois de cada passo dela — marcha.js avancarComMarcha —,
     * por cima da pose que ela calculou; o papel, a variante e os ticks são lidos do estado dela): quem comemora de longe (o
     * "resto" do time que marcou) troca o punho no ar por uma sequência de festas capturadas (cada uma começa e termina no
     * neutro: emendam sem rampa) a partir de COMEMORA.resto s; o autor da finalização "braços" faz uma festa de braços para cima
     * (sem repetir a do gol anterior) e devolve os braços à pose da cena antes da descida do clipe. Os golpes (o deslize, os
     * joelhos, o mergulho, o carrinho, o pulo do cabeceio, o agachado) ficam como a cena faz.
     */
    comemoracao(c) {
      const t = c.k * PASSO;
      if (!usos('festa').length) return;
      const chave = hashCena(c.plano.golTick | 0, c.plano.autorId | 0);
      for (const a of c.atores) {
        API.passo(a);
        let w = 0;
        const livre = !(a.mergulha || a.noCarrinho || a.desliza || a.ajoelhado || a.voa || a.fixo || a.agacha > 0.02);
        if (livre && a.papel === 2 && !a.noAr && !a.goleiro && t >= COMEMORA.resto) w = festaEmCadeia(a, t - COMEMORA.resto, t, chave);
        else if (livre && a.papel === 0 && c.variante === 'bracos' && c.kFinal >= 0 && t >= c.kFinal * PASSO) w = festaDoAutor(a, t - c.kFinal * PASSO, t, chave, c);
        if (!(w > 0)) API.neutro(a);
      }
    },
    /** O tempo (s) do clipe em andamento no ator (e o total dele), ou null. */
    noClipe(a) {
      const s = a.mcB;
      if (!s || !s.uso) return null;
      const cl = DC.porNome.get(s.nome);
      return { nome: s.nome, uso: s.uso, t: s.t - s.t0, T: cl.T, laco: !!cl.laco };
    },
    /** O corpo PARADO (a fila, quem fica fixo): o clipe do id em laço, começando num ponto pelo id (ninguém no mesmo tempo). */
    parado(a, P, j, t, w) {
      const lista = usos('parado');
      if (!lista.length) return 0;
      const k = hashCena(a.id | 0, 61) % lista.length;
      return API.gesto(a, P, j, 'parado', t, w, { nome: lista[k].nome, canal: 'p', fase: sorteioMarcha(a.id | 0, 62) * lista[k].T });
    },
    /**
     * O parado SEM ESTADO (a fila do pré-jogo: a pose é refeita a cada quadro do desenho, no relógio da página): o clipe do id
     * aos t s (o mesmo começo pelo id do `parado`), o peso w, com os pontos da pose estendida em X (12 números; sem ele, nada
     * além das 19 juntas). Devolve o peso aplicado.
     */
    paradoEm(id, P, rumo, t, w, X = null) {
      const lista = usos('parado');
      if (!lista.length) return 0;
      const cl = lista[hashCena(id | 0, 61) % lista.length];
      _jf.rumo = rumo;
      return aplicarClipe(P, _jf, cl, t + sorteioMarcha(id | 0, 62) * cl.T, w, { ext: X, espelho: (hashCena(id | 0, 91) & 1) === 1 });
    },
    /**
     * As MÃOS de um clipe do `uso` para os treinadores (o modo 'o' do tecnicos.js: do ombro, no referencial do tronco — f para a
     * frente, r para fora, y para cima —, e o polo do cotovelo): o clipe do id aos t s, com o braço e o antebraço do jogo
     * (anim.js BRACO, ANTEBRACO). out = {e: {f, r, y, pf, pr, py}, d: {…}}. Devolve out (ou null sem o clipe).
     */
    maos(uso, id, t, out) {
      const lista = usos(uso);
      if (!lista.length) return null;
      const cl = lista[hashCena(id | 0, 71) % lista.length];
      amostrarClipe(cl, t, _clq, _clr, false);
      for (let q = 0; q < 2; q++) {
        const lado = q ? 1 : -1, bb = q ? 10 : 6, o = q ? out.d : out.e;
        qMul(_clq, _clq, _qa, 0, 3 * 4, bb * 4);                  // o peito do clipe · o braço
        qRot(_qa, 0, -BRACO, 0, _v);
        qMul(_qa, _clq, _qb, 0, 0, (bb + 1) * 4);                  // · o antebraço
        qRot(_qb, 0, -ANTEBRACO, 0, _w);
        const hx = _v[0] + _w[0], hy = _v[1] + _w[1], hz = _v[2] + _w[2];
        o.f = hx; o.r = lado * hz; o.y = hy;
        o.pf = _v[0] - hx / 2; o.pr = lado * (_v[2] - hz / 2); o.py = _v[1] - hy / 2;
      }
      return out;
    },
  };
  /** O clipe do estado s no ator aos t s (o relógio da cena) com o peso we (os braços; o tronco e a raiz × o peso da velocidade). */
  function aplicarEstado(a, P, j, s, t, we, sobre, semBraco) {
    s.w = we;
    const cl = DC.porNome.get(s.nome), tc = t - s.t0 + (s.f || 0), wt = pesoTronco(s, j);
    const novo = !a.ext;
    const X = extDe(a);
    if (novo || a.extNovo) { extrasNeutros(P, X, 0); a.extAnt.set(X); a.extNovo = false; }
    if (sobre) { _xa.set(X); for (let c = 0; c < 3; c++) { _xm[c] = P[J.cabeca * 3 + c]; _xm[3 + c] = P[J.maoE * 3 + c]; _xm[6 + c] = P[J.maoD * 3 + c]; } }
    const r = aplicarClipe(P, j, cl, tc, Math.max(we * wt, 1e-6), { est: s.est, tr: t, ext: X, semBraco, espelho: s.espelho, wb: we });
    if (sobre) misturarExtras(P, X, we);
    guardar(a);
    return r;
  }
  /** Um passo da saída do estado s (o clipe que a cena deixou de pedir): o relógio dele anda, o peso cai; no 0, acaba. */
  function sair(a, P, j, s, sobre) {
    s.ws = (s.ws == null ? s.w : s.ws) - PASSO / MOCAP.clipe.sai;
    s.t += PASSO;
    if (!(s.ws > 0) || !(s.w > 0)) { s.uso = null; s.ws = null; s.w = 0; return 0; }
    return aplicarEstado(a, P, j, s, s.t, s.ws, sobre, false);
  }
  /**
   * A sequência de festas do ator (o "resto"; COMEMORA.cadeia: as que começam e terminam com os braços embaixo): cada uma inteira,
   * a próxima sem repetir a de agora, emendadas nos últimos COMEMORA.emenda s (os quatérnios misturados); a 1ª entra na rampa.
   * Só para quem PAROU (ou anda): trotando para o grupo o clipe inteiro sai pela velocidade (o trote é da locomoção) e fica o
   * punho no ar da cena — com os braços do clipe trotando, a festa parecia menos festiva que o punho de antes (as folhas).
   */
  function festaEmCadeia(a, tr, t, chave) {
    const lista = CADEIA, n = lista.length;
    if (!n) return 0;
    const s = a.mcF ?? (a.mcF = { i: 0, t0: 0, est: {}, h: hashCena(a.id | 0, chave), nome: null });
    const passo = n > 1 ? 1 + (s.h >>> 8) % (n - 1) : 0, e = COMEMORA.emenda;
    const de = i => lista[(s.h + i * passo) % n];
    let cl = de(s.i);
    if (tr - s.t0 >= cl.T) { s.t0 += cl.T - e; s.i++; cl = de(s.i); }
    const tc = tr - s.t0, nx = de(s.i + 1), k = suave(cl.T - e, cl.T, tc);
    const wb = s.i === 0 ? suave(0, MOCAP.clipe.entra, tc) : 1;
    // (o peso do tronco pela velocidade, com o teto de mudança por passo: a freada do trote para o grupo cai de 2,8 a 1,4 m/s num
    // passo e o tronco do clipe entrava inteiro de uma vez — 20° no pescoço)
    const w = wb * pesoTronco(s, a.j);
    s.nome = k > 0.5 ? nx.nome : cl.nome;
    if (!(w > 1e-4)) return 0;
    const X = extDe(a);
    _mix.cl = nx; _mix.t = tc - (cl.T - e); _mix.k = n > 1 ? k : 0;
    const r = aplicarClipe(a.atu, a.j, cl, tc, w, { est: s.est, tr: t, ext: X, espelho: (s.h & 1) === 1, wb: w, mix: _mix });
    if (a.extNovo) { a.extAnt.set(a.ext); a.extNovo = false; }
    return r;
  }
  /**
   * A festa do autor na finalização "braços" (COMEMORA.autor: os braços para cima; não repete a do gol anterior): do instante `de`
   * do clipe (os braços já subindo, como o V da cena) até `ate` (ainda em cima: a rampa de saída devolve ao V da cena). No abraço o
   * tronco leva só COMEMORA.troncoAbraco do desvio (os colegas põem a mão nos ombros da pose da cena, antes da camada).
   */
  function festaDoAutor(a, tf, t, chave, c) {
    const s = a.mcF ?? (a.mcF = { f: null, est: {} });
    if (!s.f) {
      const lista = COMEMORA.autor.filter(f => DC.porNome.has(f.nome));
      if (!lista.length) return 0;
      let k = chave % lista.length;
      if (lista.length > 1 && lista[k].nome === API.ultimaFesta) k = (k + 1) % lista.length;
      s.f = lista[k]; API.ultimaFesta = s.f.nome;
    }
    const f = s.f, cl = DC.porNome.get(f.nome), tc = f.de + tf;
    const wb = suave(0, MOCAP.clipe.entra, tf) * (1 - suave(f.ate - MOCAP.clipe.sai, f.ate, tc));
    if (!(wb > 0)) return 0;
    const abraco = c.kFimFinal >= 0 && c.k >= c.kFimFinal ? 1 : 0;
    const X = extDe(a);
    const r = aplicarClipe(a.atu, a.j, cl, tc, wb * (1 - (1 - COMEMORA.troncoAbraco) * abraco), { est: s.est, tr: t, ext: X, wb });
    if (a.extNovo) { a.extAnt.set(a.ext); a.extNovo = false; }
    return r;
  }
  return API;
}
/**
 * As constantes da festa na comemoração: `resto` s depois do gol o "resto" do time começa (o punho no ar da cena começa em 1 s);
 * a `cadeia` dele (as festas que começam e terminam com os braços embaixo: as emendas entre elas de 10° a 36°; a das palmas e a do
 * punho começam no meio do gesto, 53° a 91°) e a `emenda` (s); o `trote` (m/s) em que o tronco do clipe sai (e o tempo da rampa dele: troteRampa s de 0 a 1); a distância (m) em que a palma do clipe
 * some quando um gesto de código leva a mão (palmaSai); as festas do autor
 * na finalização "braços" (`de`–`ate`: s do clipe, os braços em cima); o tronco do autor no abraço.
 */
export const COMEMORA = {
  resto: 1.0,
  cadeia: ['festa-v', 'festa-soco', 'festa-socos'],
  emenda: 0.4,
  trote: [1.2, 2.6], troteRampa: 0.5,
  palmaSai: [0.01, 0.06],
  autor: [{ nome: 'festa-v', de: 0.6, ate: 3.3 }, { nome: 'festa-palmas', de: 0.5, ate: 2.75 }],
  troncoAbraco: 0.35,
};
const _mix = { cl: null, t: 0, k: 0 };
