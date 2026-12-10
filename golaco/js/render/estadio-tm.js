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
import { ledGLSL, CORES_TM, ATLAS, UV_BR, pecasTM } from '../estadio-tm.js';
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

// ------------------------------------------------------------------ o atlas (a marca, a faixa, o anel, o telão: estadio-tm.js ATLAS)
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
  // o forro sem o verde da grama (o lote 2 dos estádios: render/estadio-generico.js comForroNeutro, que o material de antes da
  // estrutura recebe; sem ele na genérica, nada)
  G.comForroNeutro?.(mat);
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
    // as portas de vidro (à noite a luz de dentro, quente e baixa, com os caixilhos escuros por cima)
    ret(x0, 0.25, x1, 4.3, noite ? 'rgba(255,206,150,0.5)' : '#1f2a26');
    const caixilho = noite ? '#000000' : '#0c100e';
    ret(x0, 2.3, x1, 2.38, caixilho);
    for (let x = x0 + 0.75; x < x1; x += 0.75) ret(x - 0.03, 0.25, x + 0.03, 4.3, caixilho);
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
