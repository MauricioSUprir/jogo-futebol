// Desenho do ESTÁDIO TOTAL MATCH (three.js; sob demanda: só com ?tm e o Estádio Total Match — render/identidade-pagina.js).
// A arena é a de forma genérica (render/estadio-generico.js: as arquibancadas, a cobertura, os telões de canto, a fachada e o
// entorno, pela planta de estadio-tm.js) com o que é só do TM por cima (PESQUISA-ESTADIO.md §21; contrato "Estádio Total
// Match" no CONTRATOS.md):
//   - NENHUMA chamada de desenho a mais: as peças do TM entram na malha 'cobertura-estrutura' da arena genérica (a mesma
//     chamada, outro material: o atlas do TM, com a estrutura e as lâmpadas de antes por atributo) — a faixa de LED na face dos
//     camarotes por toda a volta (o "ribbon board" das arenas de hoje: a marca e o nome), a faixa do anel do teto pendurada
//     debaixo da borda de dentro da cobertura (a marca a cada ~29 m), as duas marcas grandes no teto dos lados compridos (o
//     aéreo), a tela dos 4 telões de canto (a marca e os escudos e as cores dos dois times; nada de texto de lance: sem
//     narração) e, só nos planos de fora do pré-jogo, a praça da entrada (o círculo de granito com a marca no piso e o anel de
//     LED em volta) e o totem preto com a marca acesa;
//   - fora (o pré-jogo): a fachada preta com as LÂMINAS DIAGONAIS de LED na inclinação das letras da marca, as faixas de LED
//     dos anéis e a cornija (a mesma malha da fachada genérica, outra textura).
// O brilho do LED é o `ledBrilho` de estadio-tm.js, no VERTEX shader (LED_GLSL; a variação é de dezenas de metros): de dia as
// telas acesas e a fachada quase apagada; à noite a fachada acesa com a faixa mais clara dando a volta; no gol e na chance o
// pulso nasce na bola e anda pelo estádio (a amplitude pelo ânimo da torcida). Os uniforms do ânimo e da onda são os MESMOS
// objetos da torcida (render/torcida.js uniforms; no jogo pelo render/campo.js ligarTorcida, no pré-jogo pelo material da
// torcida que o render/prejogo.js passa): nada por quadro aqui. A luz é a da textura emissiva × o brilho — nunca PointLight.
// Só desenho: a simulação não muda.
import * as THREE from 'three';
import { criarCanvas, texturaCanvas } from './util.js';
import * as G from './estadio-generico.js';
import { ledGLSL, PECAS_TM, CORES_TM } from '../estadio-tm.js';
import { EMOCAO, ONDA_INATIVA } from './emocao.js';

const VAGAS = EMOCAO.onda.vagas;
// a cor das lâmpadas da estrutura à noite (render/estadio-generico.js texEstrutura: #fff4dc, linear)
const LAMPADA = [1, 0.9047, 0.7157];
export const ligarForma = G.ligarForma;

// ------------------------------------------------------------------ os uniforms do LED
/**
 * Os uniforms de um material com o LED: uLedNoite (próprio) e os do ânimo (uTempo, uExcita, uTensao, uOndaO) — os próprios
 * até a torcida chegar; `ligar(uniformsDaTorcida)` passa a ler os dela (os mesmos objetos: o Vector2 e o Float32Array dela; o
 * uTempo por um getter, porque a torcida troca o número).
 */
function uniformsLed() {
  const U = {
    uLedNoite: { value: 0 }, uSemCa: { value: 0 }, uFora: { value: 0 },
    uTempo: { value: 0 }, uExcita: { value: new THREE.Vector2() }, uTensao: { value: new THREE.Vector2() },
    uOndaO: { value: Float32Array.from({ length: 4 * VAGAS }, (_, i) => (i % 4 === 2 ? ONDA_INATIVA : 0)) },
  };
  let ligada = null;
  return {
    U,
    ligar(tu) {
      if (!tu || !tu.uExcita || ligada === tu) return;
      ligada = tu;
      U.uExcita.value = tu.uExcita.value; U.uTensao.value = tu.uTensao.value; U.uOndaO.value = tu.uOndaO.value;
      Object.defineProperty(U.uTempo, 'value', { get: () => tu.uTempo.value, set() { /* a torcida manda */ }, configurable: true });
    },
    get ligada() { return !!ligada; },
  };
}

/**
 * Injeta o LED num MeshLambertMaterial. `tipo`: o número do tipo (LED_TM) ou null — então pelo atributo aTm: x = o tipo (−1 a
 * estrutura da cobertura sem luz, −2 as lâmpadas dela, acesas só à noite: a cor quente de antes), y = 1 nas peças do lado de
 * cá (somem com a câmera dentro dele, como a arquibancada de cá) e 2 nas da praça (só nos planos de fora: uFora); a face de
 * trás das peças de LED fica escura (o texto não aparece espelhado). `soVerde`: só os texels da textura emissiva em que o
 * verde manda são LED (a fachada: as portas e as luzes de dentro seguem o emissiveIntensity de sempre); sem ele, toda a
 * textura emissiva × o brilho (as telas). Encadeia com o onBeforeCompile que já houver (a fachada por dentro).
 */
function comLed(mat, U, { tipo = null, soVerde = false, chave = 'tm-led' } = {}) {
  const antes = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  const chaveAntes = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey : null;
  mat.onBeforeCompile = (sh, r) => {
    if (antes) antes.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    const tipoV = tipo == null ? 'aTm.x' : `${tipo.toFixed(1)}`;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${tipo == null ? 'attribute vec2 aTm;\nuniform float uSemCa;\nuniform float uFora;\n' : ''}varying float vLed;\n${ledGLSL(VAGAS)}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${tipo == null
        ? 'vLed = aTm.x < -1.5 ? -2.0 : aTm.x < -0.5 ? -1.0 : ledBrilho((modelMatrix * vec4(transformed, 1.0)).xyz, aTm.x);\nif ((aTm.y > 0.5 && aTm.y < 1.5 && uSemCa > 0.5) || (aTm.y > 1.5 && uFora < 0.5)) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);'
        : `vLed = ledBrilho((modelMatrix * vec4(transformed, 1.0)).xyz, ${tipoV});`}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vLed;${tipo == null ? '\nuniform float uLedNoite;' : ''}`)
      .replace('#include <emissivemap_fragment>', soVerde
        ? 'vec4 ledEm = texture2D(emissiveMap, vEmissiveMapUv);\nfloat ehLed = step(0.12, ledEm.g - max(ledEm.r, ledEm.b));\ntotalEmissiveRadiance = ledEm.rgb * mix(totalEmissiveRadiance, vec3(vLed), ehLed);'
        : tipo == null
          ? `vec4 ledEm = texture2D(emissiveMap, vEmissiveMapUv);\nif (vLed < -1.5) totalEmissiveRadiance = vec3(${LAMPADA.map(v => v.toFixed(4)).join(', ')}) * uLedNoite;\nelse if (vLed < -0.5) totalEmissiveRadiance = vec3(0.0);\nelse if (!gl_FrontFacing) { totalEmissiveRadiance = vec3(0.0); diffuseColor.rgb *= 0.12; }\nelse totalEmissiveRadiance = ledEm.rgb * vLed;`
          : 'vec4 ledEm = texture2D(emissiveMap, vEmissiveMapUv);\ntotalEmissiveRadiance = ledEm.rgb * vLed;');
    if (!/vLed = ledBrilho/.test(sh.vertexShader) || !/ledEm/.test(sh.fragmentShader)) console.warn('estádio TM: a troca do LED não achou o trecho do shader');
  };
  mat.customProgramCacheKey = () => (chaveAntes ? chaveAntes.call(mat) : '') + '|' + chave + (soVerde ? '-verde' : '') + (tipo == null ? '-atr' : '-' + tipo);
  mat.needsUpdate = true;
  return mat;
}

// ------------------------------------------------------------------ o atlas (a marca, a faixa, o anel, o telão)
// 1024 × 512: a faixa dos camarotes (x 0–992, y 0–64: ~24 m × 1,25 m), a faixa do anel (x 0–992, y 64–192: ~29 m × 3,6 m), a
// tela do telão (x 0–576, y 192–512: 16:9), a marca (x 592–1016, y 200–504; fora dela alfa 0: o teto e o piso aparecem), o
// bloco BRANCO (x 1000–1024, y 0–64: a estrutura da cobertura, as lâmpadas, o granito e o totem, pela cor do vértice) e o
// bloco VERDE (x 1000–1024, y 64–192: o anel de LED da praça). O mapa e a textura emissiva são a MESMA textura.
const ATLAS = { W: 1024, H: 512, faixa: [0, 0, 992, 64], anel: [0, 64, 992, 192], telao: [0, 192, 576, 512], teto: [592, 200, 1016, 504], branco: [1000, 0, 1024, 64], verde: [1000, 64, 1024, 192] };
const uvDe = (reg, a, b) => [(reg[0] + a * (reg[2] - reg[0])) / ATLAS.W, 1 - (reg[1] + (1 - b) * (reg[3] - reg[1])) / ATLAS.H];
const UV_BR = uvDe(ATLAS.branco, 0.5, 0.5), UV_VD = uvDe(ATLAS.verde, 0.5, 0.5);

/** Desenha a marca do TM (a imagem; sem ela, as letras) no retângulo (x, y, w, h), centrada e sem deformar. */
function marca(g, img, x, y, w, h, texto = 'TOTAL MATCH') {
  if (img && (img.naturalWidth || img.width)) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(w / iw, h / ih);
    g.drawImage(img, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k);
    return;
  }
  g.save();
  g.fillStyle = CORES_TM.branco; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${Math.round(h * 0.42)}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
  g.fillText(texto, x + w / 2, y + h / 2);
  g.restore();
}
/** O nome "TOTAL MATCH" espaçado (o da marca: TOTAL branco, MATCH verde), centrado em (x, y, w, h). */
function nomeTM(g, x, y, w, h) {
  g.save();
  g.textBaseline = 'middle';
  const tam = Math.round(h * 0.7);
  g.font = `800 ${tam}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
  const esp = tam * 0.28, l1 = 'TOTAL', l2 = 'MATCH';
  const larg = t => [...t].reduce((a, c) => a + g.measureText(c).width + esp, 0);
  const total = larg(l1) + tam * 0.6 + larg(l2);
  let cx = x + (w - total) / 2;
  for (const [t, c] of [[l1, CORES_TM.branco], [l2, CORES_TM.verde]]) {
    g.fillStyle = c;
    for (const ch of t) { g.fillText(ch, cx, y + h / 2); cx += g.measureText(ch).width + esp; }
    cx += tam * 0.6 - esp;
  }
  g.restore();
}
/** As lâminas diagonais (o "TM" inclinado) no retângulo, com a cor e a largura dadas, a cada `passo` px. */
function laminas(g, x, y, w, h, passo, larg, cor) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = cor;
  const dx = h * 0.53;
  for (let u = x - dx; u < x + w + passo; u += passo) {
    g.beginPath(); g.moveTo(u, y + h); g.lineTo(u + larg, y + h); g.lineTo(u + larg + dx, y); g.lineTo(u + dx, y); g.closePath(); g.fill();
  }
  g.restore();
}

/**
 * O atlas do estádio (canvas): ident = a identidade da partida (os escudos e as cores dos times; a marca: estadio.logoImg e
 * estadio.simboloImg). Exportado para os testes (a tela do telão sem texto).
 */
export function desenharAtlas(ident) {
  const { W, H } = ATLAS, c = criarCanvas(W, H), g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  const logo = ident?.estadio?.logoImg ?? null, simbolo = ident?.estadio?.simboloImg ?? null;
  const ret = (r, cor) => { g.fillStyle = cor; g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); };
  ret(ATLAS.branco, '#ffffff');
  ret(ATLAS.verde, CORES_TM.verde);
  // a faixa dos camarotes: o fundo preto, as lâminas verdes, o símbolo, o nome espaçado e o símbolo de novo
  {
    const [x0, y0, x1, y1] = ATLAS.faixa, h = y1 - y0;
    ret(ATLAS.faixa, CORES_TM.preto);
    laminas(g, x0 + 460, y0 + 6, 170, h - 12, 22, 9, CORES_TM.verde);
    marca(g, simbolo, x0 + 36, y0 + 6, 120, h - 12, 'TM');
    nomeTM(g, x0 + 160, y0 + 8, 290, h - 16);
    marca(g, simbolo, x0 + 660, y0 + 6, 120, h - 12, 'TM');
    nomeTM(g, x0 + 790, y0 + 8, 190, h - 16);
    g.fillStyle = CORES_TM.verde; g.fillRect(x0, y0, x1 - x0, 3); g.fillRect(x0, y1 - 3, x1 - x0, 3);
  }
  // a faixa do anel do teto: o fundo preto com a linha verde em cima e embaixo, a marca inteira e o nome
  {
    const [x0, y0, x1, y1] = ATLAS.anel, h = y1 - y0;
    ret(ATLAS.anel, CORES_TM.preto);
    g.fillStyle = CORES_TM.verde; g.fillRect(x0, y0 + 6, x1 - x0, 5); g.fillRect(x0, y1 - 11, x1 - x0, 5);
    marca(g, logo ?? simbolo, x0 + 40, y0 + 16, 190, h - 32);
    nomeTM(g, x0 + 250, y0 + 30, 540, h - 60);
    laminas(g, x0 + 820, y0 + 18, 150, h - 36, 26, 10, CORES_TM.verde);
  }
  // a tela do telão de canto: a marca no meio, o escudo de cada time de um lado, as cores dos dois embaixo (nada de texto)
  {
    const [x0, y0, x1, y1] = ATLAS.telao, w = x1 - x0, h = y1 - y0;
    ret(ATLAS.telao, CORES_TM.preto);
    laminas(g, x0, y0, w, h, 46, 2, 'rgba(34,197,94,0.16)');
    g.fillStyle = CORES_TM.verde; g.fillRect(x0, y0, w, 6);
    marca(g, logo ?? simbolo, x0 + w * 0.3, y0 + h * 0.14, w * 0.4, h * 0.62);
    const T = ident?.times ?? [];
    for (const [t, cx] of [[0, x0 + w * 0.15], [1, x0 + w * 0.85]]) {
      const img = T[t]?.escudo?.img;
      if (img && (img.naturalWidth || img.width)) marca(g, img, cx - 62, y0 + h * 0.24, 124, 124);
      g.fillStyle = T[t]?.cores?.primaria ?? (t ? '#f2f4f5' : CORES_TM.verde);
      g.fillRect(t ? x0 + w / 2 + 3 : x0, y1 - 22, w / 2 - 3, 22);
    }
  }
  // a marca (o teto, o piso da praça e a face do totem; alfa 0 em volta)
  marca(g, logo ?? simbolo, ATLAS.teto[0], ATLAS.teto[1], ATLAS.teto[2] - ATLAS.teto[0], ATLAS.teto[3] - ATLAS.teto[1]);
  return c;
}

// ------------------------------------------------------------------ a malha (posição, uv, cor, aTm)
function malhaTM() {
  const pos = [], uv = [], cr = [], tm = [], idx = [];
  let n = 0;
  return {
    v(p, u, c, tipo, ca) { pos.push(p[0], p[1], p[2]); uv.push(u[0], u[1]); if (typeof c === 'number') cr.push(c, c, c); else cr.push(c.r, c.g, c.b); tm.push(tipo, ca); return n++; },
    /** Quadrilátero a (baixo-esq.), b (baixo-dir.), c (cima-dir.), d (cima-esq.): a frente para quem o vê assim (anti-horário). */
    q(a, b, c, d, ua, ub, uc, ud, cor, tipo, ca = 0) {
      const i = this.v(a, ua, cor, tipo, ca), j = this.v(b, ub, cor, tipo, ca), k = this.v(c, uc, cor, tipo, ca), l = this.v(d, ud, cor, tipo, ca);
      idx.push(i, j, k, i, k, l);
    },
    tri(a, b, c, u, cor, tipo, ca = 0) { const i = this.v(a, u, cor, tipo, ca), j = this.v(b, u, cor, tipo, ca), k = this.v(c, u, cor, tipo, ca); idx.push(i, j, k); },
    dados() { return { pos, uv, cr, tm, idx }; },
    get n() { return n; },
  };
}

/**
 * Uma faixa vertical ao longo de uma volta fechada de pontos [{x, z, y0, y1, ca}] (a frente virada para o meio do campo), com
 * a região `reg` do atlas repetida a cada `ladrilho` m (o ladrilho é ajustado para caber um número inteiro na volta; o
 * trecho que cruza a divisa de dois ladrilhos é dividido nela).
 */
function faixaVolta(L, pts, reg, ladrilho, cor, tipo) {
  const n = pts.length;
  let total = 0;
  const comp = [0];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; total += Math.hypot(b.x - a.x, b.z - a.z); comp.push(total); }
  const nLad = Math.max(1, Math.round(total / ladrilho)), lad = total / nLad;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const s0 = comp[i], s1 = comp[i + 1];
    // os cortes do trecho nas divisas dos ladrilhos
    const cortes = [s0];
    for (let k = Math.ceil(s0 / lad + 1e-9); k * lad < s1 - 1e-9; k++) cortes.push(k * lad);
    cortes.push(s1);
    for (let j = 0; j + 1 < cortes.length; j++) {
      const ta = (cortes[j] - s0) / Math.max(1e-9, s1 - s0), tb = (cortes[j + 1] - s0) / Math.max(1e-9, s1 - s0);
      const P = t => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y0: a.y0 + (b.y0 - a.y0) * t, y1: a.y1 + (b.y1 - a.y1) * t });
      const p = P(ta), q = P(tb);
      const k0 = Math.floor((cortes[j] + 1e-7) / lad), ua = cortes[j] / lad - k0, ub = Math.min(1, cortes[j + 1] / lad - k0);
      const ca = a.ca && b.ca ? 1 : 0;
      L.q([p.x, p.y0, p.z], [q.x, q.y0, q.z], [q.x, q.y1, q.z], [p.x, p.y1, p.z], uvDe(reg, ua, 0), uvDe(reg, ub, 0), uvDe(reg, ub, 1), uvDe(reg, ua, 1), cor, tipo, ca);
    }
  }
}

/**
 * As peças só do TM: a faixa dos camarotes (tipo 0), a faixa do anel do teto e as marcas do teto (1), as telas dos telões
 * (2) e a praça com o totem (3 e a estrutura escura −1; aTm.y = 2: só nos planos de fora). Devolve os arrays da malha.
 */
export function pecasTM(P, q = 'media') {
  const L = malhaTM(), PT = PECAS_TM, T = P.tm;
  const N = q === 'baixa' ? 360 : 720;
  // a faixa dos camarotes: na base da face entre os anéis (s0 da planta), um pouco à frente dela
  const pts = [];
  for (let i = 0; i < N; i++) {
    const th = -Math.PI + (2 * Math.PI * i) / N;
    const [x, z] = P.ponto(th, T.faixa.s0), y = P.perfil(T.faixa.s0, th) + PT.faixa.base;
    const r = Math.hypot(x, z), k = (r - PT.faixa.frente) / r;
    pts.push({ x: x * k, z: z * k, y0: y, y1: y + PT.faixa.alto, ca: P.setor(x, z) === 3 });
  }
  faixaVolta(L, pts, ATLAS.faixa, 24, 0.22, 0);
  // a faixa do anel do teto (a tabela da planta; sem cobertura num ângulo, sem faixa ali)
  const passo = Math.max(1, Math.round(T.anel.length / N)), ptsA = [];
  for (let i = 0; i < T.anel.length; i += passo) {
    const a = T.anel[i];
    if (!a) continue;
    const x = a.r * Math.cos(a.th), z = a.r * Math.sin(a.th);
    ptsA.push({ x, z, y0: a.y0, y1: a.y1, ca: P.setor(x, z) === 3 });
  }
  const [ax0, ay0, ax1, ay1] = ATLAS.anel;
  if (ptsA.length > 8) faixaVolta(L, ptsA, ATLAS.anel, PT.anel.alto * (ax1 - ax0) / (ay1 - ay0), 0.3, 1);
  // as marcas do teto (deitadas na chapa, o alto da marca para o lado de lá: lidas de quem olha do lado de cá)
  for (const m of T.teto) {
    const rm = (m.dentro + m.fora) / 2, h = Math.min(m.fora - m.dentro, m.larg / 1.41), w = h * 1.41;
    const yEm = r => m.yFora + (m.yDentro - m.yFora) * (m.cobFora - r) / (m.cobFora - m.cobDentro) + PT.teto.acima;
    const sz = Math.sin(m.th) < 0 ? -1 : 1;
    const rPerto = sz < 0 ? rm - h / 2 : rm + h / 2, rLonge = sz < 0 ? rm + h / 2 : rm - h / 2;
    L.q([-w / 2, yEm(rPerto), sz * rPerto], [w / 2, yEm(rPerto), sz * rPerto], [w / 2, yEm(rLonge), sz * rLonge], [-w / 2, yEm(rLonge), sz * rLonge],
      uvDe(ATLAS.teto, 0, 0), uvDe(ATLAS.teto, 1, 0), uvDe(ATLAS.teto, 1, 1), uvDe(ATLAS.teto, 0, 1), 1, 1, sz > 0 ? 1 : 0);
  }
  // as telas dos telões de canto (na frente da tela da caixa do telão genérico: render/estadio-generico.js estruturaExtra)
  for (const m of T.teloes) {
    const fx = Math.cos(m.th), fz = Math.sin(m.th), R = [-fz, 0, fx];
    const c = [m.x - fx * 0.68, m.y, m.z - fz * 0.68], w = (m.larg - 0.6) / 2, h = (m.alt - 0.6) / 2;
    const p = (a, b) => [c[0] + R[0] * a * w, c[1] + b * h, c[2] + R[2] * a * w];
    L.q(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), uvDe(ATLAS.telao, 0, 0), uvDe(ATLAS.telao, 1, 0), uvDe(ATLAS.telao, 1, 1), uvDe(ATLAS.telao, 0, 1), 0.22, 2, 0);
  }
  // a praça (só fora): o círculo de granito, o anel de LED, a marca no piso e o totem
  {
    const pr = T.praca, to = T.totem, NC = 48, granito = 0.11;
    const anel = (r0, r1, y, cor, tipo, uvA) => {
      for (let i = 0; i < NC; i++) {
        const a0 = (2 * Math.PI * i) / NC, a1 = (2 * Math.PI * (i + 1)) / NC;
        const P0 = (r, a) => [pr.x + r * Math.cos(a), y, pr.z + r * Math.sin(a)];
        // (a frente para cima: anti-horário visto de cima, com z para baixo na tela de quem olha de cima)
        L.q(P0(r0, a1), P0(r1, a1), P0(r1, a0), P0(r0, a0), uvA, uvA, uvA, uvA, cor, tipo, 2);
      }
    };
    anel(0, pr.raio + 1.2, 0.03, granito, -1, UV_BR);
    anel(pr.raio + 0.15, pr.raio + 0.6, 0.045, 1, 3, UV_VD);
    // a marca no piso: o alto para longe da fachada (lida de quem chega pela praça e do aéreo)
    const R = pr.raio * 0.86, H = R / 1.41, y = 0.05;
    L.q([pr.x - R, y, pr.z + H], [pr.x + R, y, pr.z + H], [pr.x + R, y, pr.z - H], [pr.x - R, y, pr.z - H], uvDe(ATLAS.teto, 0, 0), uvDe(ATLAS.teto, 1, 0), uvDe(ATLAS.teto, 1, 1), uvDe(ATLAS.teto, 0, 1), 1, 3, 2);
    // o totem: a caixa preta e a marca acesa na face larga virada para quem chega (+v)
    const c = Math.cos(to.rumo), s = Math.sin(to.rumo), U = [c, s], V = [-s, c];
    const P3 = (u, v, yy) => [to.x + U[0] * u + V[0] * v, yy, to.z + U[1] * u + V[1] * v];
    const w = to.larg / 2, d = to.prof / 2, h = to.alto, preto = 0.06;
    L.q(P3(w, -d, 0), P3(-w, -d, 0), P3(-w, -d, h), P3(w, -d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    L.q(P3(-w, -d, 0), P3(-w, d, 0), P3(-w, d, h), P3(-w, -d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    L.q(P3(w, d, 0), P3(w, -d, 0), P3(w, -d, h), P3(w, d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    L.q(P3(-w, d, h), P3(w, d, h), P3(w, -d, h), P3(-w, -d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    L.q(P3(-w, d, 0), P3(w, d, 0), P3(w, d, h), P3(-w, d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    // a faixa de LED de cima a baixo na quina e a marca na face
    L.q(P3(w - 0.35, d + 0.02, 0.4), P3(w - 0.1, d + 0.02, 0.4), P3(w - 0.1, d + 0.02, h - 0.4), P3(w - 0.35, d + 0.02, h - 0.4), UV_VD, UV_VD, UV_VD, UV_VD, 1, 3, 2);
    const ym = h * 0.6, hm = Math.min(h * 0.42, to.larg * 0.62), wm = hm * 1.41 / 2;
    L.q(P3(-wm, d + 0.03, ym - hm / 2), P3(wm, d + 0.03, ym - hm / 2), P3(wm, d + 0.03, ym + hm / 2), P3(-wm, d + 0.03, ym + hm / 2),
      uvDe(ATLAS.teto, 0, 0), uvDe(ATLAS.teto, 1, 0), uvDe(ATLAS.teto, 1, 1), uvDe(ATLAS.teto, 0, 1), 1, 3, 2);
  }
  return L.dados();
}

/** A malha 'cobertura-estrutura' da arena genérica + as peças do TM, numa geometria só (a estrutura com aTm = −1/−2). */
function juntarEstrutura(geoE, d) {
  const nE = geoE.attributes.position.count, nT = d.pos.length / 3, n = nE + nT;
  const pos = new Float32Array(3 * n), uv = new Float32Array(2 * n), cr = new Float32Array(3 * n), tm = new Float32Array(2 * n);
  const PE = geoE.attributes.position, UE = geoE.attributes.uv, CE = geoE.attributes.color;
  for (let i = 0; i < nE; i++) {
    pos[3 * i] = PE.getX(i); pos[3 * i + 1] = PE.getY(i); pos[3 * i + 2] = PE.getZ(i);
    // a estrutura: o bloco branco do atlas; a lâmpada (a metade direita do atlas 8 × 8 de antes) com o aTm −2
    uv[2 * i] = UV_BR[0]; uv[2 * i + 1] = UV_BR[1];
    if (CE) { cr[3 * i] = CE.getX(i); cr[3 * i + 1] = CE.getY(i); cr[3 * i + 2] = CE.getZ(i); } else cr.fill(1, 3 * i, 3 * i + 3);
    tm[2 * i] = UE && UE.getX(i) >= 0.5 ? -2 : -1; tm[2 * i + 1] = 0;
  }
  pos.set(d.pos, 3 * nE); uv.set(d.uv, 2 * nE); cr.set(d.cr, 3 * nE); tm.set(d.tm, 2 * nE);
  const iE = geoE.index ? Array.from(geoE.index.array) : Array.from({ length: nE }, (_, i) => i);
  const idx = iE.concat(d.idx.map(i => i + nE));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(cr, 3));
  g.setAttribute('aTm', new THREE.BufferAttribute(tm, 2));
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// o estado do desenho de cada planta (a tigela cria; o lado de fora do pré-jogo liga a praça pelos mesmos uniforms)
const ESTADO = new WeakMap();

/**
 * As arquibancadas do jogo (render/campo.js criarCampo → criarTigela): as da arena genérica, com as peças do TM DENTRO da
 * malha 'cobertura-estrutura' (o mesmo número de chamadas de desenho). O grupo ganha userData.ligarTorcida(torcida) (o ânimo da
 * torcida no LED) e, no definirHora e no atualizarLod de sempre, a hora e o lado de cá do LED; userData.tm para os testes.
 */
export function criarTigela(P, opc = {}) {
  const g = G.criarTigela(P, opc);
  const q = opc.qualidade ?? 'media';
  const L = uniformsLed();
  const atlas = texturaCanvas(desenharAtlas(opc.ident), { aniso: 4 });
  atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
  const mat = new THREE.MeshLambertMaterial({ map: atlas, emissiveMap: atlas, emissive: 0xffffff, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
  comLed(mat, L.U);
  const est = g.getObjectByName('cobertura-estrutura');
  const d = pecasTM(P, q);
  if (est) {
    const velho = est.material;
    for (const k of ['map', 'emissiveMap']) velho[k]?.dispose();
    velho.dispose();
    const geo = juntarEstrutura(est.geometry, d);
    est.geometry.dispose();
    est.geometry = geo;
    est.material = mat;
  }
  const hora0 = g.userData.definirHora, lod0 = g.userData.atualizarLod;
  g.userData.definirHora = h => { hora0?.(h); const n = h === 'noite'; L.U.uLedNoite.value = n ? 1 : 0; mat.color.setScalar(n ? 0.5 : 1); };
  g.userData.atualizarLod = (pos, soLisa) => { lod0?.(pos, soLisa); L.U.uSemCa.value = P.cameraNoLadoDeCa(pos) ? 1 : 0; };
  g.userData.ligarTorcida = t => L.ligar(t?.uniforms);
  g.userData.tm = { malha: est, material: mat, uniforms: L.U, atlas, get ligada() { return L.ligada; } };
  ESTADO.set(P, { L });
  return g;
}

// ------------------------------------------------------------------ o lado de fora (o pré-jogo)
// a fachada: o ladrilho de 12 m × 27,6 m de render/fachada-estilos.js (v pela altura do pano, a mesma conta da genérica)
const TILE = 12, ALT = 27.6;
/** A textura da fachada do TM (de dia o mapa; à noite a emissiva: os LEDs em verde puro, as portas em luz quente). */
function texFachadaTM(aniso, noite) {
  const W = 512, H = 512, c = criarCanvas(W, H), g = c.getContext('2d');
  const X = x => (x / TILE) * W, Y = y => H - (y / ALT) * H;
  const ret = (x0, y0, x1, y1, cor) => { g.fillStyle = cor; g.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); };
  // de dia o LED apagado: o vidro verde-escuro das faixas e das lâminas
  const LED = noite ? CORES_TM.verde : '#12291c', LED2 = noite ? CORES_TM.verdeClaro : '#15301f';
  // o pano preto com as juntas finas (1,5 m e 2,3 m) e a base de granito escuro com as portas de vidro
  ret(0, 0, TILE, ALT, noite ? '#000000' : CORES_TM.painel);
  if (!noite) {
    for (let x = 0; x <= TILE; x += 1.5) ret(x - 0.03, 5.4, x + 0.03, 26.2, '#151b18');
    for (let y = 7.7; y < 26; y += 2.3) ret(0, y - 0.025, TILE, y + 0.025, '#131916');
    ret(0, 0, TILE, 5.2, '#121614');
  }
  for (const [x0, x1] of [[1.6, 4.6], [7.4, 10.4]]) {
    ret(x0, 0.25, x1, 4.3, noite ? 'rgba(255,214,160,0.72)' : '#1f2a26');
    if (!noite) { ret(x0, 2.3, x1, 2.36, '#0c100e'); for (let x = x0 + 0.75; x < x1; x += 0.75) ret(x - 0.02, 0.25, x + 0.02, 4.3, '#0c100e'); }
  }
  // as faixas de LED: a da base, as dos dois anéis e a cornija
  for (const [y0, y1] of [[5.0, 5.25], [11.2, 11.65], [18.4, 18.85], [26.55, 27.1]]) ret(0, y0, TILE, y1, LED);
  // as lâminas diagonais (a inclinação das letras da marca), de 5,6 a 26 m, duas por ladrilho, contínuas de um para o outro
  g.save();
  g.beginPath(); g.rect(0, Y(26.2), W, Y(5.45) - Y(26.2)); g.clip();
  g.fillStyle = LED2;
  const dx = (26 - 5.6) * 0.53, larg = 0.42;
  for (const x0 of [0.8, 6.8]) for (const k of [-1, 0, 1]) {
    const a = x0 + k * TILE;
    g.beginPath();
    g.moveTo(X(a), Y(5.6)); g.lineTo(X(a + larg), Y(5.6)); g.lineTo(X(a + larg + dx), Y(26)); g.lineTo(X(a + dx), Y(26)); g.closePath(); g.fill();
  }
  g.restore();
  return texturaCanvas(c, { aniso, repetir: true });
}

/**
 * O lado de fora no pré-jogo (render/estadio-fora.js criarEstadioFora → criarForaForma): o da arena genérica com a fachada do
 * TM (a mesma malha: a textura e o LED) e a praça ligada nos planos de fora (as peças dela moram na malha da tigela). A mesma
 * interface; `fo.tm` para os testes.
 */
export function criarForaForma(cena, opc, P, pecas) {
  const fo = G.criarForaForma(cena, opc, P, pecas);
  const L = uniformsLed();
  L.ligar(opc.materialTorcida?.uniforms);
  const aniso = opc.aniso ?? 4;
  // a fachada: a mesma malha, a textura do TM e o LED (o verde da textura emissiva pelo brilho; as portas pela hora)
  const fachada = fo.grupo.getObjectByName('fora-fachada');
  if (fachada) {
    const mt = fachada.material;
    for (const k of ['map', 'emissiveMap']) mt[k]?.dispose();
    mt.map = texFachadaTM(aniso, false);
    mt.emissiveMap = texFachadaTM(aniso, true);
    comLed(mt, L.U, { tipo: 3, soVerde: true, chave: 'tm-led-fachada' });
  }
  // a praça e o totem (as peças na malha da tigela, aTm.y = 2): à vista só nos planos de fora
  const st = ESTADO.get(P);
  const comEntorno = opc.entorno !== false;
  const praca = v => { if (st) st.L.U.uFora.value = v && comEntorno ? 1 : 0; };
  const hora0 = fo.definirHora, modo0 = fo.modoFora, fim0 = fo.dispose;
  fo.definirHora = h => { hora0(h); L.U.uLedNoite.value = h === 'noite' ? 1 : 0; };
  fo.modoFora = v => { modo0(v); praca(v); };
  fo.dispose = () => { praca(false); fim0(); };
  fo.definirHora(opc.hora ?? 'dia');
  praca(true);
  fo.tm = { fachada, uniforms: L.U, get praca() { return !!st && st.L.U.uFora.value > 0.5; }, get ligada() { return L.ligada; } };
  return fo;
}
