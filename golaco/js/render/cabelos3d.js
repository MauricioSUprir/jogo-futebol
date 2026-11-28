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
//    (render/humano3d.js), pelo mesmo atlas: `uniformsCabeca` e `couro(estilo)`.
import * as THREE from 'three';
import { lerCabelos, IDX_ESTILO, ESTILOS_CABELO } from './cabelos-dados.js';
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
export async function carregarCabelos(qualidade) {
  const [ind, bin] = await Promise.all([
    fetch(new URL('cabelos.json', BASE)).then(r => r.json()),
    fetch(new URL('cabelos.bin', BASE)).then(r => r.arrayBuffer()),
  ]);
  const dados = lerCabelos(ind, bin);
  const alta = qualidade === 'alta';
  const tex = await carregarAtlas(new URL(alta ? ind.atlas.alta : ind.atlas.media, BASE));
  // o nível de mip mais grosso sem misturar os blocos vizinhos (8 px de borda no 2048, 4 no 1024)
  return { dados, tex, tam: alta ? [ind.atlas.largura, ind.atlas.altura] : [ind.atlas.largura / 2, ind.atlas.altura / 2], lodMax: alta ? 3 : 2 };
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
  // as geometrias: cada LOD de cada penteado (a mesma geometria quando a LOD repete a de cima)
  const unicas = new Map();
  let nv = 0, ni = 0;
  for (const e of dados.estilos) for (const g of e.lods) if (g && !unicas.has(g)) { unicas.set(g, null); nv += g.nv; ni += g.ntri * 3; }
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  mat.color.setRGB(2, 2, 2, THREE.LinearSRGBColorSpace);
  mat.onBeforeCompile = sh => {
    sh.uniforms.uCabTam = U.uCabTam;
    sh.fragmentShader = aplicarTrocas(sh.fragmentShader, [
      ['#include <common>', '#include <common>\nuniform vec2 uCabTam;'],
      ['#include <alphatest_fragment>', RECORTE],
      ['#include <normal_fragment_begin>', NORMAL_BEGIN],
    ], 'cabelos3d, fragment');
  };
  mat.customProgramCacheKey = () => 'cabelo-v1';
  comSombraEstadio(mat);
  const matSombra = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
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
      return { visiveis: inst.filter(i => i.vis).length, triangulos: triQuadro, multiDraw, a2c: mat.alphaToCoverage, sombra: malha.castShadow, estilos: ESTILOS_CABELO.length };
    },
    dispose() { cena.remove(malha); malha.dispose(); mat.dispose(); matSombra.dispose(); tex.dispose(); },
  };
}
