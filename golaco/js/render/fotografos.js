// Os fotógrafos atrás do gol no desenho (item 48 da FILA; render: nunca muda o hash). Sob demanda (main.js SOB.fotografos): nada
// disto no download inicial; até chegar, não há fotógrafos (o 1º quadro do jogo é a saída no meio-campo, longe deles).
// A lógica e os modelos moram em render/fotografos-dados.js (PURO: os vértices de cada um no mundo, a mira, a câmera que sobe e o
// flash); aqui o three:
//   - UMA malha (1 chamada de desenho): os vértices dos fotógrafos NO QUADRO montados a cada quadro na CPU — o modelo de perto
//     (~220 triângulos) a menos de `lod.perto` m da câmera e o de longe (a LOD baixa, 30 triângulos) depois, com folga; longe
//     demais (`lod.longe`), fora. Lambert com as cores por vértice, a sombra do estádio (sombra-estadio-gpu.js) e a luz falsa
//     (luz-falsa.js: os sinalizadores e o flash, nunca PointLight); faz e recebe a sombra dos jogadores onde a qualidade tem;
//   - o BRILHO do flash (só de noite, só enquanto algum dispara): +1 chamada, quadros aditivos virados para a câmera;
//   - a LUZ do flash é falsa (como a dos sinalizadores, luz-falsa.js; nunca PointLight, que recompilaria todos os materiais): até
//     `flash.vagasLuz` flashes num uniform só do material dos fotógrafos, no ponto `flash.alcance` m à frente da lente (o
//     flash aponta para o campo: clareia a lente, as mãos e os vizinhos, não a torcida atrás dele).
// As duas malhas são InstancedBufferGeometry com 1 instância (0 = nada desenhado, nenhuma chamada): no 1º quadro desenhado elas
// entram com 0 (o programa compila sem desenho) e o 1º fotógrafo no quadro não engasga.
import * as THREE from 'three';
import {
  FOTOGRAFOS, posicoesFotografos, criarEstadoFotografos, passoFotografos, criarQuadros, quadrosFotografo, modeloFotografo,
  montarFotografo, pontoFlash, esferaFotografo, nivelPelaDistancia,
} from './fotografos-dados.js';
import { comSombraEstadio } from './sombra-estadio-gpu.js';
import { LUZ_FALSA_GLSL, UNIFORMS_LUZ } from './luz-falsa.js';

const FL = FOTOGRAFOS.flash;

// a luz do flash (só do material dos fotógrafos): até vagasLuz pontos (x, y, z, força)
const FLASH_GLSL = `
uniform vec4 uFlashF[${FL.vagasLuz}];
uniform float uFlashN;
vec3 luzFlash(vec3 p) {
  vec3 c = vec3(0.0);
  if (uFlashN < 0.5) return c;
  for (int i = 0; i < ${FL.vagasLuz}; i++) {
    vec4 f = uFlashF[i];
    if (f.w <= 0.0) continue;
    vec3 d = p - f.xyz;
    c += vec3(0.95, 0.97, 1.0) * f.w / (1.0 + dot(d, d) / ${(FL.raioLuz * FL.raioLuz).toFixed(3)});
  }
  return c;
}
`;
export const UNIFORMS_FLASH = { uFlashF: { value: new Float32Array(4 * FL.vagasLuz) }, uFlashN: { value: 0 } };

/** A luz falsa (os sinalizadores e o flash) no material Lambert dos fotógrafos: o emissivo ganha a cor × a luz no ponto. */
function comLuzFalsa(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uFlare = UNIFORMS_LUZ.uFlare;
    sh.uniforms.uFlareN = UNIFORMS_LUZ.uFlareN;
    sh.uniforms.uFlashF = UNIFORMS_FLASH.uFlashF;
    sh.uniforms.uFlashN = UNIFORMS_FLASH.uFlashN;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundoFot;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMundoFot = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundoFot;' + LUZ_FALSA_GLSL + FLASH_GLSL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (luzFalsa(vMundoFot) + luzFlash(vMundoFot));');
    if (!sh.vertexShader.includes('vMundoFot =') || !sh.fragmentShader.includes('luzFalsa(vMundoFot)')) console.error('fotógrafos: a luz falsa não entrou no shader (o trecho do three mudou)');
  };
  mat.customProgramCacheKey = () => 'fotografos-v1';
  return mat;
}

// o brilho do flash: quadros aditivos virados para a câmera (a posição já vem montada da CPU), um disco suave
const VERT_BRILHO = /* glsl */`
attribute vec3 aCor;
varying vec2 vUv;
varying vec3 vCor;
void main() { vUv = uv; vCor = aCor; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG_BRILHO = /* glsl */`
varying vec2 vUv;
varying vec3 vCor;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float a = exp(-r * r * 5.5) * (1.0 - smoothstep(0.82, 1.0, r));
  float nucleo = exp(-r * r * 60.0);
  gl_FragColor = vec4(vCor * (a + 1.6 * nucleo), 1.0);
}`;

/**
 * criarFotografos(cena, {qualidade, hora, sombras}) → {malha, brilho, atualizar(dt, ctx, camera, desenha), definirHora(h),
 * definirQualidade(q, sombras), refazer() (o estádio mudou), lista, estado, info, dispose()}. ctx = o de passoFotografos ({alvo,
 * comemora, prejogo, corte}); a noite vem de definirHora.
 */
export function criarFotografos(cena, opc = {}) {
  let qualidade = opc.qualidade ?? 'media', noite = opc.hora === 'noite', sombras = !!opc.sombras;
  let lista = [], est = null, modelos = [], quadros = [], nivel = new Int8Array(0);
  let maxV = 0, maxI = 0;
  const geo = new THREE.InstancedBufferGeometry();
  geo.instanceCount = 0;
  const mat = comSombraEstadio(comLuzFalsa(new THREE.MeshLambertMaterial({ vertexColors: true })));
  const malha = new THREE.Mesh(geo, mat);
  malha.name = 'fotografos';
  malha.frustumCulled = false;       // o corte é por fotógrafo, aqui
  malha.matrixAutoUpdate = false;
  cena.add(malha);
  // o brilho do flash
  const geoB = new THREE.InstancedBufferGeometry();
  geoB.instanceCount = 0;
  const posB = new Float32Array(FL.max * 4 * 3), corB = new Float32Array(FL.max * 4 * 3), uvB = new Float32Array(FL.max * 4 * 2), idxB = [];
  for (let k = 0; k < FL.max; k++) {
    uvB.set([0, 0, 1, 0, 1, 1, 0, 1], k * 8);
    idxB.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  }
  geoB.setAttribute('position', new THREE.BufferAttribute(posB, 3).setUsage(THREE.DynamicDrawUsage));
  geoB.setAttribute('aCor', new THREE.BufferAttribute(corB, 3).setUsage(THREE.DynamicDrawUsage));
  geoB.setAttribute('uv', new THREE.BufferAttribute(uvB, 2));
  geoB.setIndex(idxB);
  geoB.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const matB = new THREE.ShaderMaterial({
    vertexShader: VERT_BRILHO, fragmentShader: FRAG_BRILHO, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
  });
  const brilho = new THREE.Mesh(geoB, matB);
  brilho.name = 'fotografos-flash';
  brilho.frustumCulled = false;
  brilho.renderOrder = 5;
  brilho.matrixAutoUpdate = false;
  cena.add(brilho);

  let pos, nrm, cor, idx, aPos, aNrm, aCor, aIdx;
  let precarga = true, mostrados = true;
  const info = { n: 0, perto: 0, longe: 0, fora: 0, triangulos: 0, flashes: 0, luz: 0, brilhos: 0, ms: 0, quadros: 0 };
  const _esf = {}, _sph = new THREE.Sphere(), _fr = new THREE.Frustum(), _m = new THREE.Matrix4(), _fp = new Float64Array(3);
  const ordem = [];                  // [i, nível] dos desenhados neste quadro
  const ordemAnt = [];               // a do quadro em que as cores e os índices foram montados (muda → de novo)
  const acesos = [];                 // [i, força] dos flashes acesos (reaproveitado: nada alocado por quadro sem flash)
  const CANTOS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

  function montar() {
    lista = posicoesFotografos(qualidade);
    est = criarEstadoFotografos(lista);
    modelos = lista.map(f => [modeloFotografo(f, 0), modeloFotografo(f, 1)]);
    quadros = lista.map(() => criarQuadros());
    nivel = new Int8Array(lista.length).fill(-1);
    maxV = modelos.reduce((s, m) => s + Math.max(m[0].nv, m[1].nv), 0);
    maxI = modelos.reduce((s, m) => s + Math.max(m[0].idx.length, m[1].idx.length), 0);
    pos = new Float32Array(Math.max(3, maxV * 3)); nrm = new Float32Array(Math.max(3, maxV * 3)); cor = new Float32Array(Math.max(3, maxV * 3));
    idx = maxV > 65535 ? new Uint32Array(Math.max(3, maxI)) : new Uint16Array(Math.max(3, maxI));
    aPos = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    aNrm = new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage);
    aCor = new THREE.BufferAttribute(cor, 3).setUsage(THREE.DynamicDrawUsage);
    aIdx = new THREE.BufferAttribute(idx, 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', aPos); geo.setAttribute('normal', aNrm); geo.setAttribute('color', aCor); geo.setIndex(aIdx);
    geo.setDrawRange(0, 0);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    ordemAnt.length = 0; ordemAnt.push(-1);
    info.n = lista.length;
  }
  montar();
  aplicarSombras();

  function aplicarSombras() { malha.castShadow = sombras; malha.receiveShadow = sombras; }

  /** A luz do flash (o uniform dos fotógrafos): os `vagasLuz` mais fortes, `alcance` m à frente da lente. */
  function luzDoFlash(acesos) {
    const U = UNIFORMS_FLASH.uFlashF.value;
    U.fill(0);
    let n = 0;
    for (const [i, k] of acesos) {
      if (n >= FL.vagasLuz) break;
      const Q = quadros[i], c = Q.camera;
      pontoFlash(Q, _fp);
      U[4 * n] = _fp[0] + c[0] * FL.alcance; U[4 * n + 1] = _fp[1] + c[1] * FL.alcance; U[4 * n + 2] = _fp[2] + c[2] * FL.alcance;
      U[4 * n + 3] = FL.luz * k;
      n++;
    }
    UNIFORMS_FLASH.uFlashN.value = n;
    return n;
  }

  return {
    malha, brilho,
    get lista() { return lista; },
    get estado() { return est; },
    /**
     * Um quadro: a reação (dt do desenho; 0 parado), o corte e o nível de cada um pela câmera, a malha montada, o brilho e a luz
     * do flash. desenha = false: só a reação (o quadro não vai para a tela).
     */
    atualizar(dt, ctx, camera, desenha = true) {
      const t0 = performance.now();
      ctx.noite = noite;
      passoFotografos(est, lista, ctx, dt);
      if (!desenha) return;
      camera.updateMatrixWorld();
      _fr.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const cp = camera.position;
      ordem.length = 0;
      let perto = 0, longe = 0, fora = 0;
      for (let i = 0; i < lista.length; i++) {
        const e = esferaFotografo(lista[i], _esf);
        _sph.center.set(e.x, e.y, e.z); _sph.radius = e.r;
        const d = Math.hypot(e.x - cp.x, e.y - cp.y, e.z - cp.z);
        const nv = _fr.intersectsSphere(_sph) ? nivelPelaDistancia(d, nivel[i]) : -1;
        nivel[i] = nv;
        if (nv < 0) { fora++; continue; }
        ordem.push(i, nv);
        if (nv === 0) perto++; else longe++;
      }
      // a sequência mudou: as cores e os índices de novo (os vértices de cada um em sequência)
      let nv = 0, ni = 0, mudou = ordem.length !== ordemAnt.length;
      for (let k = 0; !mudou && k < ordem.length; k++) mudou = ordem[k] !== ordemAnt[k];
      if (mudou) {
        ordemAnt.length = 0; for (const v of ordem) ordemAnt.push(v);
        for (let k = 0; k < ordem.length; k += 2) {
          const M = modelos[ordem[k]][ordem[k + 1]];
          cor.set(M.cor, nv * 3);
          for (let j = 0; j < M.idx.length; j++) idx[ni + j] = M.idx[j] + nv;
          nv += M.nv; ni += M.idx.length;
        }
        aCor.clearUpdateRanges(); aCor.addUpdateRange(0, Math.max(3, nv * 3)); aCor.needsUpdate = true;
        aIdx.clearUpdateRanges(); aIdx.addUpdateRange(0, Math.max(3, ni)); aIdx.needsUpdate = true;
        nv = 0; ni = 0;
      }
      for (let k = 0; k < ordem.length; k += 2) {
        const i = ordem[k], M = modelos[i][ordem[k + 1]];
        quadrosFotografo(lista[i], est.y[i], est.q[i], est.e[i], quadros[i]);
        montarFotografo(M, quadros[i], pos, nrm, nv);
        nv += M.nv; ni += M.idx.length;
      }
      if (nv > 0) {
        aPos.clearUpdateRanges(); aPos.addUpdateRange(0, nv * 3); aPos.needsUpdate = true;
        aNrm.clearUpdateRanges(); aNrm.addUpdateRange(0, nv * 3); aNrm.needsUpdate = true;
      }
      geo.setDrawRange(0, ni);
      if (precarga) { malha.visible = true; geo.instanceCount = 0; }
      else { malha.visible = mostrados && ni > 0; geo.instanceCount = ni > 0 ? 1 : 0; }
      // o flash: os acesos (a luz falsa: os mais fortes, também fora do quadro; o brilho: só os do quadro)
      acesos.length = 0;
      for (let i = 0; i < lista.length; i++) if (est.flash[i] > 0) { quadrosFotografo(lista[i], est.y[i], est.q[i], est.e[i], quadros[i]); acesos.push([i, est.flash[i]]); }
      if (acesos.length > 1) acesos.sort((a, b) => b[1] - a[1]);
      info.luz = luzDoFlash(acesos);
      let nb = 0;
      if (acesos.length) {
        const cam = camera.matrixWorld.elements;
        const rx = cam[0], ry = cam[1], rz = cam[2], ux = cam[4], uy = cam[5], uz = cam[6];
        for (const [i, k] of acesos) {
          if (nb >= FL.max || nivel[i] < 0) continue;
          pontoFlash(quadros[i], _fp);
          // um pouco à frente da lente (para o lado da câmera): o brilho não some dentro do corpo
          const dx = cp.x - _fp[0], dy = cp.y - _fp[1], dz = cp.z - _fp[2], dl = Math.hypot(dx, dy, dz) || 1;
          const cx = _fp[0] + dx / dl * 0.12, cy = _fp[1] + dy / dl * 0.12, cz = _fp[2] + dz / dl * 0.12;
          const s = FL.brilho[0] + FL.brilho[1] * k;
          for (let c = 0; c < 4; c++) {
            const o = (nb * 4 + c) * 3, a = CANTOS[c][0] * s, b = CANTOS[c][1] * s;
            posB[o] = cx + rx * a + ux * b; posB[o + 1] = cy + ry * a + uy * b; posB[o + 2] = cz + rz * a + uz * b;
            const w = 0.55 + 0.45 * k;
            corB[o] = 0.95 * w; corB[o + 1] = 0.97 * w; corB[o + 2] = 1.0 * w;
          }
          nb++;
        }
      }
      if (nb > 0) { geoB.attributes.position.needsUpdate = true; geoB.attributes.aCor.needsUpdate = true; }
      geoB.setDrawRange(0, nb * 6);
      if (precarga) { brilho.visible = true; geoB.instanceCount = 0; }
      else { brilho.visible = mostrados && nb > 0; geoB.instanceCount = nb > 0 ? 1 : 0; }
      precarga = false;
      info.perto = perto; info.longe = longe; info.fora = fora; info.triangulos = ni / 3; info.flashes = acesos.length; info.brilhos = nb;
      info.ms = performance.now() - t0; info.quadros++;
    },
    /** Testes e prints: a reação vai direto para o ctx (a mira, a câmera e a rajada; sem a mola); o próximo quadro desenha. */
    mirar(ctx) { ctx.noite = noite; ctx.corte = true; passoFotografos(est, lista, ctx, 0); ctx.corte = false; },
    /** Testes e prints: o flash de quem tem aceso com a força k (0–1), de dia ou de noite; null volta ao da reação. */
    acender(k) { est.forcado = k == null ? null : +k; for (let i = 0; i < est.n; i++) est.flash[i] = k != null && lista[i].temFlash ? +k : 0; },
    /** Mostra/esconde só no desenho (a conferência de pixels e de chamadas no mesmo quadro; a reação continua). */
    mostrar(v) { mostrados = !!v; if (!mostrados) { malha.visible = false; brilho.visible = false; } },
    definirHora(h) { noite = h === 'noite'; },
    definirQualidade(q, sb = sombras) {
      sombras = !!sb; aplicarSombras();
      if (q !== qualidade) { qualidade = q; montar(); precarga = false; }
    },
    /** O estádio mudou (a planta ligada depois): os lugares de novo. */
    refazer() { montar(); },
    /** {n, perto, longe, fora, triangulos, flashes, luz, brilhos, ms, quadros, desenhados (os índices de quem foi para a malha)}. */
    get info() { return { ...info, qualidade, noite, desenhados: ordem.filter((_, k) => k % 2 === 0), niveis: ordem.filter((_, k) => k % 2 === 1) }; },
    /** Os vértices montados agora (testes: a malha = a conta do JS). */
    get vertices() { return { pos, nrm, n: geo.drawRange.count, idx }; },
    dispose() {
      acesos.length = 0; luzDoFlash(acesos);
      cena.remove(malha); cena.remove(brilho);
      geo.dispose(); geoB.dispose(); mat.dispose(); matB.dispose();
    },
  };
}
