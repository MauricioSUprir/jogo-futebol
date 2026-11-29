// Cabelos 3D do corpo humano (Etapa 5): a biblioteca de penteados (render/cabelos-dados.js; assets/jogador/cabelos.*, do
// Rocketbox, MIT) desenhada numa BatchedMesh — UMA chamada para o cabelo de todos os bonecos com WEBGL_multi_draw (o r170 junta
// as faixas de cada instância num multiDrawElements) e uma na sombra. SÓ DESENHO. Carregado sob demanda pelo corpo humano
// (render/humano3d.js), nunca no download inicial.
//  - cada boneco é uma instância: a geometria = o penteado na LOD do corpo dele (as 4 LODs de cada penteado são geometrias da
//    mesma BatchedMesh), a matriz = a matriz de PELE do osso da cabeça (o cabelo é rígido nele; está no espaço de repouso,
//    como a cabeça), a cor = a do cabelo dele (setColorAt, o batchingColor do r170);
//  - material: o atlas (RGB = a luminância dos fios, 0,5 = a cor; A = a cobertura) × 2 × a cor; os cards têm dois lados e a
//    normal do volume (sem a virada da face de trás); recorte por alfa — com MSAA (as amostras do contexto) o alfa para
//    cobertura centrado no limiar (o mesmo do render/util.js recorteAA) e, sem, o descarte; o alfa sobe com o nível do mip
//    (Golus 2017: o recorte de longe não some);
//  - sem WEBGL_multi_draw (o r170 desenharia uma chamada por instância): só os 4 maiores na tela, na LOD0–1, sem sombra;
//  - a pintura do cabelo na própria cabeça (o "couro": o degradê, o raspado, a linha do cabelo; o careca) é do shader da cabeça
//    (render/humano3d.js), pelo mesmo atlas: `uniformsCabeca` e `couro(estilo)`;
//  - a MOLA (Etapa 5.3, o rosto vivo; render/rosto-vivo.js): cada vértice tem o peso `aMola` (0 na raiz e no alto da cabeça, 1
//    na ponta de baixo: pesosMolaCabelo) e cada instância o deslocamento da mola dela (no repouso da cabeça) numa textura de
//    dados (tMola, um texel por instância, escrito a cada quadro por `mola(p, x, y, z)`). O shader soma peso × deslocamento
//    ANTES da matriz da instância (também na sombra) e nunca deixa a ponta passar do plano da pele mais perto dela (`aPele`:
//    para a FOLGA_MOLA dela; os pesos e a pele calculados na carga, em fatias), entrar no crânio (a distância normalizada ao
//    elipsoide dele não diminui), no pescoço (a distância ao eixo dele não diminui) nem descer abaixo da base do pescoço.
import * as THREE from 'three';
import { lerCabelos, IDX_ESTILO, ESTILOS_CABELO } from './cabelos-dados.js';
import { pesosMolaCabelo, classeCabelo, MOLA_LIMITES, FOLGA_MOLA, PELE_MAX } from './rosto-vivo.js';
import { comSombraEstadio } from './sombra-estadio-gpu.js';
import { aplicarTrocas } from './gramado-shader.js';
import { alfaDoCanvas } from './util.js';

const BASE = new URL('../../assets/jogador/', import.meta.url);
const MAX_SEM_MULTIDRAW = 4;

/** O atlas sem pré-multiplicar o alfa (o RGB debaixo do alfa 0 é a cor estendida dos fios: sem franja escura no filtro). */
async function carregarAtlas(url) {
  const blob = await fetch(url).then(r => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.blob(); });
  let tex = null;
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' });
      tex = new THREE.Texture(bmp);
      tex.flipY = false;
    } catch (_) { tex = null; }
  }
  if (!tex) {
    const img = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = URL.createObjectURL(blob); });
    tex = new THREE.Texture(img);
  }
  tex.colorSpace = THREE.NoColorSpace;
  tex.premultiplyAlpha = false;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Baixa a biblioteca: o índice, os dados e o atlas da qualidade (Alta: 2048; as outras: 1024). */
export async function carregarCabelos(qualidade, cabeca = null) {
  const [ind, bin] = await Promise.all([
    fetch(new URL('cabelos.json', BASE)).then(r => r.json()),
    fetch(new URL('cabelos.bin', BASE)).then(r => r.arrayBuffer()),
  ]);
  const dados = lerCabelos(ind, bin);
  const alta = qualidade === 'alta';
  const atlas = carregarAtlas(new URL(alta ? ind.atlas.alta : ind.atlas.media, BASE));
  // os pesos e a pele perto da mola (rosto-vivo.js pesosMolaCabelo: ~45 ms no PC para as 37 geometrias) enquanto o atlas chega,
  // em fatias de ≤ 6 ms (a página não engasga)
  const pesos = await pesosDosCabelos(dados, cabeca);
  const tex = await atlas;
  // o nível de mip mais grosso sem misturar os blocos vizinhos (8 px de borda no 2048, 4 no 1024)
  return { dados, tex, tam: alta ? [ind.atlas.largura, ind.atlas.altura] : [ind.atlas.largura / 2, ind.atlas.altura / 2], lodMax: alta ? 3 : 2, cabeca, pesos };
}
// cede a vez ao navegador (o MessageChannel não é atrasado numa aba escondida como o setTimeout)
const ceder = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); }));
async function pesosDosCabelos(dados, cabeca) {
  const m = new Map();
  let t0 = performance.now();
  for (let i = 0; i < dados.estilos.length; i++) {
    const classe = classeCabelo(ESTILOS_CABELO[i]);
    for (const g of dados.estilos[i].lods) {
      if (!g || m.has(g)) continue;
      m.set(g, pesosMolaCabelo(g, classe, dados.centro, cabeca));
      if (performance.now() - t0 > 6) { await ceder(); t0 = performance.now(); }
    }
  }
  return m;
}

// o recorte (alfa para cobertura centrado no limiar com MSAA, o descarte sem) com o alfa crescendo com o mip
const RECORTE = `#ifdef USE_ALPHATEST
{
  vec2 _t = vMapUv * uCabTam;
  float _mip = 0.5 * log2(max(max(dot(dFdx(_t), dFdx(_t)), dot(dFdy(_t), dFdy(_t))), 1e-8));
  diffuseColor.a *= 1.0 + max(_mip, 0.0) * 0.25;
  #ifdef ALPHA_TO_COVERAGE
  diffuseColor.a = clamp((diffuseColor.a - alphaTest) / max(fwidth(diffuseColor.a), 1e-4) + 0.5, 0.0, 1.0);
  if (diffuseColor.a == 0.0) discard;
  #else
  if (diffuseColor.a < alphaTest) discard;
  #endif
}
#endif`;
// os dois lados com a mesma normal (a do volume, para fora): sem a virada da face de trás
const NORMAL_BEGIN = THREE.ShaderChunk.normal_fragment_begin.replace('#ifdef DOUBLE_SIDED\n\t\tnormal *= faceDirection;\n\t#endif', '');
if (NORMAL_BEGIN === THREE.ShaderChunk.normal_fragment_begin) console.error('cabelos3d: o normal_fragment_begin do three mudou — os cards saem com a face de trás escura');
// a mola do cabelo (o rosto vivo): o plano da pele perto de cada vértice (aPele: a normal e a folga / uPeleMax; a mola não passa
// de uCabY.y desse plano), o crânio como um elipsoide (uCabC, uCabE) e o pescoço como um cilindro vertical (uPescoco: x, z do
// eixo; w = abaixo de que altura) no repouso da cabeça; uCabY.x = a base do pescoço (nada desce dela)
const MOLA_DECL = `
attribute float aMola;
attribute vec4 aPele;
uniform highp sampler2D tMola;
uniform vec3 uCabC, uCabE;
uniform vec4 uPescoco;
uniform vec2 uCabY;
uniform float uPeleMax;
vec3 molaCabelo(vec3 p, float w, vec3 d, vec4 pele) {
  vec3 q = p + w * d;
  float _s = dot(q - p, pele.xyz), _l = min(0.0, uCabY.y - pele.w);
  if (_s < _l) q += pele.xyz * (_l - _s);
  if (p.y < uPescoco.w) {
    vec2 h0 = p.xz - uPescoco.xz, h1 = q.xz - uPescoco.xz;
    float a0 = length(h0), a1 = length(h1);
    if (a1 < a0) q.xz = uPescoco.xz + h1 * (a0 / max(a1, 1e-5));
  }
  vec3 r0 = (p - uCabC) / uCabE, r1 = (q - uCabC) / uCabE;
  float l0 = length(r0), l1 = length(r1);
  if (l1 < l0) q = uCabC + uCabE * (r1 * (l0 / max(l1, 1e-5)));
  q.y = max(q.y, min(p.y, uCabY.x));
  return q;
}`;
const MOLA_V = `#include <begin_vertex>
#ifdef USE_BATCHING
if (aMola > 0.0) {
  int _mi = int(getIndirectIndex(gl_DrawID) + 0.5), _mw = textureSize(tMola, 0).x;
  vec3 _md = texelFetch(tMola, ivec2(_mi % _mw, _mi / _mw), 0).xyz;
  if (dot(_md, _md) > 0.0) transformed = molaCabelo(transformed, aMola, _md, vec4(aPele.xyz, aPele.w * uPeleMax));
}
#endif`;
// (as constantes do crânio e do pescoço: rosto-vivo.js MOLA_LIMITES; a mesma conta em JS: rosto-vivo.js molaCabelo)

/**
 * carga: o de carregarCabelos. Devolve {estiloIdx, couro(i), uniformsCabeca, comecar(n), instancia(p, …), terminar(n), malha,
 * definirSombras, definirGL, estado, dispose}.
 */
export function criarCabelos3D(cena, carga) {
  const { dados, tex, tam, lodMax } = carga;
  const U = {
    tCabelo: { value: tex }, uCabTam: { value: new THREE.Vector2(tam[0], tam[1]) }, uCabD: { value: new THREE.Vector4(...dados.d) },
    uVCouro: { value: dados.vcouro }, uCabLodMax: { value: lodMax },
  };
  // a mola (o rosto vivo): o deslocamento de cada instância (RGBA float, 64 por linha)
  const LM = MOLA_LIMITES;
  const UM = {
    tMola: { value: null }, uCabC: { value: new THREE.Vector3(...dados.centro) }, uCabE: { value: new THREE.Vector3(...LM.eixos) },
    uPescoco: { value: new THREE.Vector4(LM.pescoco[0], 0, LM.pescoco[1], LM.pescoco[2]) }, uCabY: { value: new THREE.Vector2(LM.baseY, FOLGA_MOLA) }, uPeleMax: { value: PELE_MAX },
  };
  let molaF = null;
  function texMola(n) {
    const alt = Math.max(1, Math.ceil(n / 64));
    if (UM.tMola.value && UM.tMola.value.image.height >= alt) return;
    UM.tMola.value?.dispose();
    molaF = new Float32Array(64 * alt * 4);
    UM.tMola.value = new THREE.DataTexture(molaF, 64, alt, THREE.RGBAFormat, THREE.FloatType);
    UM.tMola.value.magFilter = UM.tMola.value.minFilter = THREE.NearestFilter;
    UM.tMola.value.needsUpdate = true;
  }
  const comMola = sh => {
    Object.assign(sh.uniforms, UM);
    sh.vertexShader = aplicarTrocas(sh.vertexShader, [
      ['#include <common>', '#include <common>' + MOLA_DECL],
      ['#include <begin_vertex>', MOLA_V],
    ], 'cabelos3d, vertex');
  };
  // o peso de cada vértice e a âncora de cada penteado (rosto-vivo.js pesosMolaCabelo)
  const pesoGeo = carga.pesos ?? new Map(), molas = {};
  dados.estilos.forEach((e, i) => {
    const classe = classeCabelo(ESTILOS_CABELO[i]);
    for (const g of e.lods) if (g && !pesoGeo.has(g)) pesoGeo.set(g, pesosMolaCabelo(g, classe, dados.centro, carga.cabeca ?? null));
    if (e.lods[0]) molas[i] = { classe, ancora: pesoGeo.get(e.lods[0]).ancora };
  });
  // as geometrias: cada LOD de cada penteado (a mesma geometria quando a LOD repete a de cima)
  const unicas = new Map();
  let nv = 0, ni = 0;
  for (const e of dados.estilos) for (const g of e.lods) if (g && !unicas.has(g)) { unicas.set(g, null); nv += g.nv; ni += g.ntri * 3; }
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  mat.color.setRGB(2, 2, 2, THREE.LinearSRGBColorSpace);
  mat.onBeforeCompile = sh => {
    comMola(sh);
    sh.uniforms.uCabTam = U.uCabTam;
    sh.fragmentShader = aplicarTrocas(sh.fragmentShader, [
      ['#include <common>', '#include <common>\nuniform vec2 uCabTam;'],
      ['#include <alphatest_fragment>', RECORTE],
      ['#include <normal_fragment_begin>', NORMAL_BEGIN],
    ], 'cabelos3d, fragment');
  };
  mat.customProgramCacheKey = () => 'cabelo-v3';
  comSombraEstadio(mat);
  const matSombra = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  matSombra.onBeforeCompile = comMola;
  matSombra.customProgramCacheKey = () => 'cabelo-sombra-v2';
  let cap = 48;
  const malha = new THREE.BatchedMesh(cap, nv, ni, mat);
  malha.name = 'cabelos';
  malha.customDepthMaterial = matSombra;
  malha.frustumCulled = false;      // o recorte é por instância (perObjectFrustumCulled), pelas esferas de cada penteado
  for (const g of unicas.keys()) {
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(g.pos, 3));
    bg.setAttribute('normal', new THREE.BufferAttribute(g.nor, 3));
    bg.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2));
    bg.setAttribute('aMola', new THREE.BufferAttribute(pesoGeo.get(g).w, 1));
    // a pele perto (Int8 normalizado; sem a cabeça na carga, zeros = sem plano)
    bg.setAttribute('aPele', new THREE.BufferAttribute(pesoGeo.get(g).pele ?? new Int8Array(g.nv * 4), 4, true));
    bg.setIndex(new THREE.BufferAttribute(g.idx, 1));
    unicas.set(g, malha.addGeometry(bg));
    bg.dispose();
  }
  const geo = dados.estilos.map(e => e.lods.map(g => (g ? unicas.get(g) : -1)));
  const tri = dados.estilos.map(e => e.lods.map(g => (g ? g.ntri : 0)));
  // as instâncias (uma por vaga do corpo; a cor já com a textura de cores: o r170 troca de programa quando ela nasce)
  const inst = [];
  const branco = new THREE.Color(1, 1, 1);
  function garantir(n) {
    if (n > cap) { cap = Math.max(n, cap * 2); malha.setInstanceCount(cap); }
    texMola(cap);
    while (inst.length < n) {
      const id = malha.addInstance(geo.find(l => l[0] >= 0)[0]);
      malha.setVisibleAt(id, false);
      malha.setColorAt(id, branco);
      inst.push({ id, geo: -1, vis: false, cor: -1 });
    }
  }
  garantir(32);
  cena.add(malha);
  let multiDraw = null, sombras = true, amostras = 0;
  const M = new THREE.Matrix4(), _c = new THREE.Color();
  let triQuadro = 0, visiveis = 0;
  // sem multi-draw: os maiores primeiro (a altura na tela vem do LOD: o de menor LOD é o maior)
  const pedidos = [];

  function aplicarAA() {
    const a2c = amostras >= 2;
    if (mat.alphaToCoverage !== a2c) { mat.alphaToCoverage = a2c; mat.needsUpdate = true; }
    alfaDoCanvas(mat, a2c);
  }
  function aplicarSombra() { malha.castShadow = sombras && multiDraw !== false; }

  return {
    malha,
    uniformsCabeca: U,
    /** O índice do penteado (o nome de cabelos-dados.js) ou −1. */
    estiloIdx(nome) { return IDX_ESTILO[nome] ?? -1; },
    /** O retângulo do couro do penteado i no atlas ([u0, v0, du, dv]; du 0 = sem cabelo pintado: o careca). */
    couro(i) { return dados.estilos[i]?.couro ?? null; },
    /** Triângulos do cabelo no último quadro (antes do recorte da câmera). */
    get triQuadro() { return triQuadro; },
    /** Triângulos de cada LOD de cada penteado (testes e o teto do quadro). */
    get triangulos() { return tri; },
    /** O quadro: n vagas. */
    comecar(n) { garantir(n); pedidos.length = 0; triQuadro = 0; visiveis = 0; },
    /**
     * A vaga p: penteado i (−1 = nenhum), LOD l do corpo, a matriz de PELE do osso da cabeça em S[off..off+12] (3 × 4 por linhas),
     * a cor (linear) e se a cabeça está escondida (a 1ª pessoa do replay).
     */
    instancia(p, i, l, S, off, r, g, b, oculta) {
      const it = inst[p];
      const gid = i >= 0 && !oculta ? geo[i][l] : -1;
      if (gid < 0) { if (it.vis) { malha.setVisibleAt(it.id, false); it.vis = false; } return; }
      if (it.geo !== gid) { malha.setGeometryIdAt(it.id, gid); it.geo = gid; }
      M.set(S[off], S[off + 1], S[off + 2], S[off + 3], S[off + 4], S[off + 5], S[off + 6], S[off + 7], S[off + 8], S[off + 9], S[off + 10], S[off + 11], 0, 0, 0, 1);
      malha.setMatrixAt(it.id, M);
      const ch = ((r * 255) | 0) * 65536 + ((g * 255) | 0) * 256 + ((b * 255) | 0);
      if (it.cor !== ch) { malha.setColorAt(it.id, _c.setRGB(r, g, b, THREE.LinearSRGBColorSpace)); it.cor = ch; }
      if (multiDraw !== true) pedidos.push({ p, l, t: tri[i][l] });
      if (!it.vis) { malha.setVisibleAt(it.id, true); it.vis = true; }
      triQuadro += tri[i][l]; visiveis++;
    },
    /** A mola da vaga p: o deslocamento (m, no repouso da cabeça) da ponta do cabelo (rosto-vivo.js; 0 = parado). */
    mola(p, x, y, z) {
      const it = inst[p];
      if (!it || !molaF) return;
      const o = it.id * 4;
      if (molaF[o] !== x || molaF[o + 1] !== y || molaF[o + 2] !== z) { molaF[o] = x; molaF[o + 1] = y; molaF[o + 2] = z; UM.tMola.value.needsUpdate = true; }
    },
    /** O penteado → {classe, ancora} da mola (rosto-vivo.js definirCabelos). */
    get molas() { return molas; },
    /** O peso da mola de cada vértice de cada LOD de um penteado (testes). */
    pesosMola(i) { return dados.estilos[i]?.lods.map(g => (g ? pesoGeo.get(g).w : null)) ?? null; },
    /** Fim do quadro: as vagas além de n somem; sem multi-draw, só os MAX_SEM_MULTIDRAW maiores (LOD0–1) ficam. */
    terminar(n) {
      for (let p = n; p < inst.length; p++) if (inst[p].vis) { malha.setVisibleAt(inst[p].id, false); inst[p].vis = false; }
      if (multiDraw !== true) {
        pedidos.sort((a, b) => a.l - b.l || a.p - b.p);
        pedidos.forEach((q, k) => {
          if (k < MAX_SEM_MULTIDRAW && q.l <= 1) return;
          const it = inst[q.p];
          if (it.vis) { malha.setVisibleAt(it.id, false); it.vis = false; visiveis--; triQuadro -= q.t; }
        });
      }
    },
    /** As amostras do contexto (o MSAA: o alfa para cobertura) e se ele tem WEBGL_multi_draw. */
    definirGL({ amostras: a, multiDraw: md }) {
      if (a != null) { amostras = a | 0; aplicarAA(); }
      if (md != null) { multiDraw = !!md; aplicarSombra(); }
    },
    definirSombras(v) { sombras = !!v; aplicarSombra(); },
    /** {instancias visíveis, triângulos do quadro (antes do recorte da câmera), multiDraw, a2c, sombra}. */
    get estado() {
      return { visiveis: inst.filter(i => i.vis).length, triangulos: triQuadro, multiDraw, a2c: mat.alphaToCoverage, sombra: malha.castShadow, estilos: ESTILOS_CABELO.length,
        // a memória da mola (o rosto vivo): o peso (float) e a pele perto (4 bytes) de cada vértice e a textura das instâncias
        bytesMola: [...unicas.keys()].reduce((a, g) => a + g.nv * 8, 0) + (UM.tMola.value ? UM.tMola.value.image.width * UM.tMola.value.image.height * 16 : 0) };
    },
    dispose() { cena.remove(malha); malha.dispose(); mat.dispose(); matSombra.dispose(); tex.dispose(); UM.tMola.value?.dispose(); },
  };
}
