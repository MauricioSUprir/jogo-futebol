// O traço com a cara do TM (item 65, a mira das bolas paradas; item 91, as outras marcas no gramado): polilinhas de largura
// CONSTANTE na tela (px CSS pela altura H da tela: max(a, b·H)), com o miolo na cor do traço e o contorno preto do TM (#050807,
// α 0,8; nas marcas do gramado o preto cheio: TRACO_TM.marca) dos dois lados, o antisserrilhado analítico (fwidth: a Média e
// a Baixa não têm MSAA), num ShaderMaterial pequeno e
// numa malha só — UMA chamada de desenho por traço. Quem usa: render/bola-parada.js (a linha da mira, o anel do alvo e o arco
// da curva; sem teste de profundidade, por cima do cobrador), render/marcas.js (a marca de queda da bola alta) e
// render/marcas-lateral.js (as 3 opções do lateral) — estes no gramado, com o teste de profundidade (os pés passam por cima).
// Só desenho: não lê o mundo.
import * as THREE from 'three';

/**
 * As cores e larguras do traço (as do item 65: o miolo da linha BRANCO — a única cor ≥ 3:1 em todo gramado medido, dia e noite
 * —, o contorno preto do TM a α 0,8 e o VERDE do TM #22c55e no que a pessoa escolhe). Larguras em px CSS: max(a, b·H).
 */
export const TRACO_TM = {
  contorno: 0x050807, alfaContorno: 0.8,
  branco: 0xffffff, verde: 0x22c55e,
  linha: { miolo: [2, 0.005], contorno: [1, 0.002] },
  verdeLargura: { miolo: [2.5, 0.0065], contorno: [1, 0.002] },
  aa: 0.75, // px de geometria além do contorno (o antisserrilhado)
  // o contorno das marcas no gramado (item 91; CI do #675): PRETO cheio. O verde do TM (luminância 0,41) e o preto do TM a α 0,8
  // não chegam a 3:1 os dois no mesmo gramado de luminância ~0,10 (o iluminado de noite: 2,95–2,99 com o verde e ~2,1 com o
  // contorno); com o preto puro opaco, um dos dois passa em todo fundo (no pior, ~3,04)
  marca: { contorno: 0x000000, alfaContorno: 1 },
};
export const pxTela = (par, H) => Math.max(par[0], par[1] * H);
/**
 * O contorno das marcas no gramado (item 91), em px CSS: o do traço, mas com ≥ 3 pixels do APARELHO — o antisserrilhado come
 * 1,5 pixel (meio do miolo e um da borda), e o contorno só chega ao preto cheio com ≥ 1 pixel do aparelho sem ele (com 2, ficava
 * meio pixel: o verde do miolo, sozinho, não chega a 3:1 contra o gramado claro de noite).
 */
export const contornoMarca = H => Math.max(pxTela(TRACO_TM.verdeLargura.contorno, H), 3 / Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));

const VERT = `
attribute float aLado;
attribute vec3 aLarg;
attribute vec4 aCor;
varying float vD;
varying vec3 vLarg;
varying vec4 vCor;
void main() {
  vD = aLado * aLarg.x; vLarg = aLarg; vCor = aCor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// d = a distância ao eixo em px CSS; o miolo e a borda pelo smoothstep de 1 pixel do aparelho (fwidth): sem MSAA o contorno de
// 1 px não pisca
const FRAG = `
uniform vec3 uContorno;
uniform float uAlfaContorno;
varying float vD;
varying vec3 vLarg;
varying vec4 vCor;
void main() {
  float d = abs(vD);
  float aa = max(fwidth(vD), 1e-3);
  float miolo = 1.0 - smoothstep(vLarg.z - 0.5 * aa, vLarg.z + 0.5 * aa, d);
  float borda = 1.0 - smoothstep(vLarg.y - aa, vLarg.y, d);
  float a = borda * mix(uAlfaContorno, 1.0, miolo) * vCor.a;
  if (a < 0.003) discard;
  gl_FragColor = vec4(mix(uContorno, vCor.rgb, miolo), a);
  #include <colorspace_fragment>
}`;

/**
 * Um traço: uma malha com até `max` pontos de polilinha (2 vértices por ponto, viradas para a câmera). opc: {nome,
 * renderOrder, profundidade (o teste de profundidade; sem ele, por cima de tudo), deslocar (polygonOffset: no gramado, sem
 * brigar com ele), chao (m: nenhum vértice abaixo disto — os de baixo andam pelo raio até a câmera), contorno e alfaContorno (a cor
 * e o α do contorno; padrão os do TRACO_TM — as marcas no gramado passam os do TRACO_TM.marca)}. Por quadro: inicio(câmera three, H) → ponto(…)… fechar(n0)… → fim() (desenha só o que entrou).
 */
export function criarTraco(cena, max, opc = {}) {
  const N = max;
  const pos = new Float32Array(N * 6), larg = new Float32Array(N * 6), cor = new Float32Array(N * 8), lado = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { lado[i * 2] = -1; lado[i * 2 + 1] = 1; }
  const idx = new Uint16Array(Math.max(1, N - 1) * 6);
  const geo = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3), aLarg = new THREE.BufferAttribute(larg, 3), aCor = new THREE.BufferAttribute(cor, 4), aIdx = new THREE.BufferAttribute(idx, 1);
  for (const a of [aPos, aLarg, aCor, aIdx]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aPos); geo.setAttribute('aLarg', aLarg); geo.setAttribute('aCor', aCor);
  geo.setAttribute('aLado', new THREE.BufferAttribute(lado, 1)); geo.setIndex(aIdx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  const prof = !!opc.profundidade, chao = Number.isFinite(opc.chao) ? opc.chao : null;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uContorno: { value: new THREE.Color(opc.contorno ?? TRACO_TM.contorno) }, uAlfaContorno: { value: opc.alfaContorno ?? TRACO_TM.alfaContorno } },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, depthTest: prof, side: THREE.DoubleSide, toneMapped: false, fog: false,
    ...(opc.deslocar ? { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 } : {}),
  });
  const malha = new THREE.Mesh(geo, mat);
  malha.name = opc.nome ?? 'traco-tm'; malha.renderOrder = opc.renderOrder ?? 4; malha.frustumCulled = false; malha.visible = false;
  cena.add(malha);
  // o quadro: a câmera (olho, direita, cima, frente) e k = m por px CSS a 1 m de profundidade
  const C = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, ux: 0, uy: 0, uz: 0, fx: 0, fy: 0, fz: 0, k: 0, H: 1 };
  let nv = 0, ni = 0;
  /** O vértice em pos[k..k+2] abaixo de `chao`: pelo raio até a câmera, até a altura dele (o mesmo pixel). */
  function acimaDoChao(k) {
    const vy = pos[k + 1];
    if (vy >= chao || C.y <= chao) return;
    const l = (chao - vy) / (C.y - vy);
    pos[k] += (C.x - pos[k]) * l; pos[k + 1] = chao; pos[k + 2] += (C.z - pos[k + 2]) * l;
  }
  const t = {
    malha, C,
    get nv() { return nv; },
    get triangulos() { return ni / 3; },
    /** O começo do quadro: a câmera dele (já com a matriz do mundo) e a altura da tela em px CSS. */
    inicio(cam, H) {
      const e = cam.matrixWorld.elements;
      C.x = e[12]; C.y = e[13]; C.z = e[14];
      C.rx = e[0]; C.ry = e[1]; C.rz = e[2]; C.ux = e[4]; C.uy = e[5]; C.uz = e[6]; C.fx = -e[8]; C.fy = -e[9]; C.fz = -e[10];
      C.k = 2 * Math.tan((cam.fov * Math.PI) / 360) / (H * (cam.zoom || 1)); C.H = H;
      nv = 0; ni = 0;
    },
    /** Um ponto da polilinha (2 vértices): o centro, a tangente, a meia largura total e a do miolo (px CSS), a cor e a opacidade. */
    ponto(x, y, z, tx, ty, tz, meia, miolo, rgb, a) {
      if (nv >= N) return;
      const vx = C.x - x, vy = C.y - y, vz = C.z - z;
      let ox = ty * vz - tz * vy, oy = tz * vx - tx * vz, oz = tx * vy - ty * vx;
      const pr = Math.max(0.05, (x - C.x) * C.fx + (y - C.y) * C.fy + (z - C.z) * C.fz);
      const G = meia + TRACO_TM.aa, w = G * C.k * pr / (Math.hypot(ox, oy, oz) || 1);
      ox *= w; oy *= w; oz *= w;
      const p = nv * 6, q = nv * 8;
      pos[p] = x - ox; pos[p + 1] = y - oy; pos[p + 2] = z - oz; pos[p + 3] = x + ox; pos[p + 4] = y + oy; pos[p + 5] = z + oz;
      // no gramado com o teste de profundidade (as marcas): a faixa fica virada para a câmera e metade dela passaria por baixo do
      // chão (escondida por ele) — o vértice abaixo de `chao` anda pelo raio até a câmera até a altura dele: no mesmo pixel, só
      // a profundidade muda (os pés de quem pisa na marca continuam na frente dela)
      if (chao != null) { acimaDoChao(p); acimaDoChao(p + 3); }
      larg[p] = larg[p + 3] = G; larg[p + 1] = larg[p + 4] = meia; larg[p + 2] = larg[p + 5] = miolo;
      cor[q] = cor[q + 4] = rgb.r; cor[q + 1] = cor[q + 5] = rgb.g; cor[q + 2] = cor[q + 6] = rgb.b; cor[q + 3] = cor[q + 7] = a;
      nv++;
    },
    /** Fecha a polilinha que começou no ponto n0 (os triângulos entre os pontos dela). */
    fechar(n0) {
      for (let i = n0; i < nv - 1; i++) {
        const a = i * 2;
        idx[ni] = a; idx[ni + 1] = a + 1; idx[ni + 2] = a + 2; idx[ni + 3] = a + 1; idx[ni + 4] = a + 3; idx[ni + 5] = a + 2;
        ni += 6;
      }
    },
    /** Um anel no chão (centro x, z; raio m; na altura y), fechado: os lados + 1 pontos. */
    anel(x, y, z, raio, lados, meia, miolo, rgb, a) {
      const a0 = nv;
      for (let j = 0; j <= lados; j++) {
        const th = (j / lados) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
        t.ponto(x + raio * c, y, z + raio * sn, -sn, 0, c, meia, miolo, rgb, a);
      }
      t.fechar(a0);
    },
    /** O fim do quadro: manda o que entrou (só esse pedaço dos buffers). */
    fim() {
      geo.setDrawRange(0, ni);
      aPos.needsUpdate = true; aLarg.needsUpdate = true; aCor.needsUpdate = true; aIdx.needsUpdate = true;
      aPos.clearUpdateRanges(); aLarg.clearUpdateRanges(); aCor.clearUpdateRanges(); aIdx.clearUpdateRanges();
      aPos.addUpdateRange(0, nv * 6); aLarg.addUpdateRange(0, nv * 6); aCor.addUpdateRange(0, nv * 8); aIdx.addUpdateRange(0, ni);
    },
  };
  return t;
}
