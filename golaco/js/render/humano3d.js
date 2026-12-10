// Corpo humano realista (Etapa 5): o Rocketbox Sports_Male_02 (MIT) encaixado nas medidas do jogo (tools/humano/), com a
// pele na GPU. SÓ DESENHO, por cima da simulação (o hash não muda): cada boneco é a pose do jogo (anim.js, as 19 juntas)
// levada aos 25 ossos por render/esqueleto.js, e as matrizes de pele de todos vão numa DataTexture (3 texels por osso,
// uma linha por boneco). Os bonecos saem em 4 níveis de detalhe pela altura na tela, um desenho (Mesh com
// InstancedBufferGeometry) por nível: o vertex shader lê os 4 ossos do vértice e faz a pele linear; o fragment pinta o
// uniforme por REGIÃO (assets/jogador/regioes.png: camisa, manga, gola, punho, calção, barra, meião, chuteira, sola) com
// as cores do time (os KITS do jogo e os da identidade do Total Match) e os padrões (listras, aros, faixa, metades) pela
// posição de REPOUSO do vértice (frente e costas coerentes, sem costura da UV), o número das costas de um atlas de dígitos
// e as dobras do pano pelo mapa de normais do Rocketbox (sem o logotipo nem o número do original).
// A cabeça é a do Rocketbox, no tom de pele de cada um; na edição pro, com o rosto real (a foto na UV da cabeça) e a FORMA
// da cabeça de cada jogador (Etapa 5.2c: o deslocamento dos vértices do rosto, lido no vertex shader — ver "A forma"; zero
// no crânio-base, onde o cabelo assenta).
// O CABELO (render/cabelos3d.js): os penteados 3D numa BatchedMesh no osso da cabeça e a pintura do cabelo na própria
// cabeça (o "couro", no shader daqui: kit(29) = a cor e o penteado, kit(30) = o retângulo do couro no atlas).
// O ROSTO VIVO (Etapa 5.3, render/rosto-vivo.js): o tecido mole (bochechas, papadas, lábios) com mola, o piscar e o olhar, a
// mandíbula (a respiração ofegante e o grito) e a mola do cabelo — o estado de cada boneco em kit(32)–kit(35), escrito a
// cada quadro, e os pesos de cada vértice da cabeça nos atributos aVivo e aOlho (LOD0–1). Ver "O rosto vivo" no DECL_V.
// A PELE DOS CLOSES (Etapa 5.4, render/pele.js): a luz da pele (a difusa pré-integrada por canal; o especular em dois
// lóbulos: o da pele seca de sempre e o fino da oleosidade, por região, que sobe com o suor), o relevo da cabeça (os poros e as
// linhas finas) e o olho molhado. Ver "A pele" no DECL_F.
// Carregado sob demanda pela fachada render/jogador3d.js (com ?corpo=humano).
import * as THREE from 'three';
import { criarEsqueleto, NOSSOS, JUNTAS_ESQ } from './esqueleto.js';
import { lerCorpo } from './corpo-dados.js';
import { escolherLods, criarEstadoLod } from './lod-humano.js';
import { comSombraEstadio } from './sombra-estadio-gpu.js';
import { carregarCabelos, criarCabelos3D } from './cabelos3d.js';
import { cabeloDoJogador, IDX_ESTILO, peleDoLook } from './cabelos-dados.js';
import { anatomiaRosto, pesosRostoVivo, criarRostoVivo, ajustarEsfera, VIVO } from './rosto-vivo.js';
import { PELE, gerarLutPele, gerarTexturaPoros, gerarMapaRosto, suorDe } from './pele.js';
import { criarContatoCabeca } from './contato-cabeca.js';

const BASE = new URL('../../assets/jogador/', import.meta.url);
const TEXELS_KIT = 36; // 0–31 a linha do uniforme (jogador3d.js linhaKit), 32–35 o rosto vivo (escrito aqui a cada quadro)

/** Carrega o corpo (índice, dados, máscara, normais). */
export async function carregarHumano() {
  const [ind, bin, reg] = await Promise.all([
    fetch(new URL('corpo.json', BASE)).then(r => r.json()),
    fetch(new URL('corpo.bin', BASE)).then(r => r.arrayBuffer()),
    fetch(new URL('regioes.json', BASE)).then(r => r.json()),
  ]);
  const tl = new THREE.TextureLoader();
  const carregarTex = arq => new Promise((ok, falha) => tl.load(new URL(arq, BASE).href, ok, undefined, falha));
  const [texReg, texNormal] = await Promise.all([carregarTex('regioes.png'), carregarTex('pano-normal.webp')]);
  return { corpo: lerCorpo(ind, bin), regioes: reg, texReg, texNormal };
}

function geometriaDoLod(lod, vivo = null) {
  const c = lod.partes.corpo, h = lod.partes.cabeca;
  const nv = c.nv + h.nv;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  const ossos = new Uint8Array(nv * 4), pesos = new Uint8Array(nv * 4), parte = new Float32Array(nv);
  pos.set(c.pos); pos.set(h.pos, c.nv * 3);
  nor.set(c.nor); nor.set(h.nor, c.nv * 3);
  uv.set(c.uv); uv.set(h.uv, c.nv * 2);
  ossos.set(c.ossos); ossos.set(h.ossos, c.nv * 4);
  pesos.set(c.pesos); pesos.set(h.pesos, c.nv * 4);
  parte.fill(1, c.nv);
  // a forma do rosto (Etapa 5.2c): o texel de cada vértice da cabeça que a forma mexe (−1 = não mexe; formaMolde)
  const forma = new Int16Array(nv).fill(-1);
  const idx = new Uint16Array((c.ntri + h.ntri) * 3);
  idx.set(c.idx);
  for (let i = 0; i < h.ntri * 3; i++) idx[c.ntri * 3 + i] = h.idx[i] + c.nv;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aOssos', new THREE.BufferAttribute(ossos, 4));
  g.setAttribute('aPesos', new THREE.BufferAttribute(pesos, 4, true));
  g.setAttribute('aParte', new THREE.BufferAttribute(parte, 1));
  g.setAttribute('aForma', new THREE.BufferAttribute(forma, 1));
  // o rosto vivo (Etapa 5.3): os pesos de cada vértice da cabeça (0 no corpo e nas LOD2–3)
  const aVivo = new Uint8Array(nv * 4), aOlho = new Uint8Array(nv * 4);
  if (vivo) { aVivo.set(vivo.vivo, c.nv * 4); aOlho.set(vivo.olho, c.nv * 4); }
  g.setAttribute('aVivo', new THREE.BufferAttribute(aVivo, 4, true));
  g.setAttribute('aOlho', new THREE.BufferAttribute(aOlho, 4, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  return g;
}

// ---------------------------------------------------------------------------------------------------- shaders
const DECL_V = `
attribute vec4 aOssos;
attribute vec4 aPesos;
attribute float aParte;
attribute float aForma;
attribute float iSlot;
uniform highp sampler2D tOssos;
uniform highp sampler2D tKits;
uniform highp sampler2DArray tFormas;
varying vec3 vRest;
varying float vParte;
varying float vSlot;
varying vec4 vMembro; // pesos: braço + antebraço (abaixo da clavícula), mão, canela+pé, coxa
attribute vec4 aVivo; // o rosto vivo: tecido mole, lábio, mandíbula
attribute vec4 aOlho; // pálpebra de cima, de baixo, globo (1), o lado do olho (0: z < 0, 1: z > 0)
uniform vec4 uOlhoA, uOlhoB; // o centro de cada globo (repouso) e o raio
uniform vec4 uVivoK;         // o fechamento total da pálpebra (rad), a ATM (x, y), o texel do centro do olho na forma (−1: sem)
uniform vec4 uVivoP;         // o piscar: a soma das duas pálpebras, quanto é da de cima; o olhar: quanto a de cima e a de baixo seguem
uniform float uVivoT;        // a mandíbula: o côndilo desliza para a frente (m/rad)
varying float vOlho;         // a pele dos closes: o globo do olho (a córnea molhada)
mat4 ossoPele(float b) {
  int x = int(b + 0.5) * 3, y = int(iSlot + 0.5);
  vec4 r0 = texelFetch(tOssos, ivec2(x, y), 0), r1 = texelFetch(tOssos, ivec2(x + 1, y), 0), r2 = texelFetch(tOssos, ivec2(x + 2, y), 0);
  return mat4(vec4(r0.x, r1.x, r2.x, 0.0), vec4(r0.y, r1.y, r2.y, 0.0), vec4(r0.z, r1.z, r2.z, 0.0), vec4(r0.w, r1.w, r2.w, 1.0));
}
// A FORMA do rosto (Etapa 5.2c): na camada do rosto real do jogador (a linha 13.w do uniforme, a mesma da textura), dois
// texels RGBA8 por vértice que mexe — o deslocamento no repouso (passo de 0,125 mm) e a diferença da normal (÷ 127), cada
// canal guardado como o int8 + 128. aForma = o par de texels do vértice (−1: não mexe; o crânio-base, o corpo, a LOD2–3).
// O deslocamento vai ANTES da pele: as cenas, o replay e a sombra usam a mesma pose e a mesma forma.
void formaLe(out vec3 dp, out vec3 dn) {
  dp = vec3(0.0); dn = vec3(0.0);
  if (aForma < -0.5) return;
  float camada = texelFetch(tKits, ivec2(13, int(iSlot + 0.5)), 0).w;
  if (camada < 0.5) return;
  int k = int(aForma + 0.5) * 2, w = textureSize(tFormas, 0).x;
  vec4 a = texelFetch(tFormas, ivec3(k % w, k / w, int(camada + 0.5)), 0);
  vec4 b = texelFetch(tFormas, ivec3((k + 1) % w, (k + 1) / w, int(camada + 0.5)), 0);
  dp = (floor(a.xyz * 255.0 + 0.5) - 128.0) * 0.000125;
  dn = (floor(b.xyz * 255.0 + 0.5) - 128.0) / 127.0;
}
// O ROSTO VIVO (Etapa 5.3; render/rosto-vivo.js deformarRosto: a MESMA conta em JS): no repouso, DEPOIS da forma e ANTES da
// pele (as cenas, o replay e a sombra iguais). O estado do boneco em kit(32)–kit(35): T0 = o tecido mole (m) e a mandíbula
// (rad), T1 = o lábio (m) e o piscar (0–1), T2 = o yaw de cada olho e o pitch (rad), T3.w = o liga-desliga (0 de longe). Os
// olhos giram em volta do centro do globo (o da forma: o bloco do olho anda junto): o globo pelo olhar, as pálpebras pelo
// piscar e pelo olhar vertical; a mandíbula em volta da ATM (o eixo z) e para a frente (o côndilo desliza); o tecido e o
// lábio somam o deslocamento × o peso.
vec2 vivoGira(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
void rostoVivo(inout vec3 p, inout vec3 n) {
  if (aParte < 0.5 || dot(aVivo.xyz, vec3(1.0)) + dot(aOlho.xyz, vec3(1.0)) <= 0.0) return;
  int sl = int(iSlot + 0.5);
  if (texelFetch(tKits, ivec2(35, sl), 0).w <= 0.0) return;
  vec4 T0 = texelFetch(tKits, ivec2(32, sl), 0), T1 = texelFetch(tKits, ivec2(33, sl), 0), T2 = texelFetch(tKits, ivec2(34, sl), 0);
  if (dot(aOlho.xyz, vec3(1.0)) > 0.0) {
    bool b = aOlho.w > 0.5;
    vec3 c = b ? uOlhoB.xyz : uOlhoA.xyz;
    float camada = texelFetch(tKits, ivec2(13, sl), 0).w;
    if (camada > 0.5 && uVivoK.w > -0.5) {
      int k = int(uVivoK.w + 0.5) + (b ? 1 : 0), w = textureSize(tFormas, 0).x;
      c += (floor(texelFetch(tFormas, ivec3(k % w, k / w, int(camada + 0.5)), 0).xyz * 255.0 + 0.5) - 128.0) * 0.000125;
    }
    vec3 q = p - c;
    if (aOlho.z > 0.5) {
      float yaw = b ? T2.y : T2.x;
      q.xy = vivoGira(q.xy, T2.z); n.xy = vivoGira(n.xy, T2.z);
      q.xz = vivoGira(q.xz, yaw); n.xz = vivoGira(n.xz, yaw);
    } else {
      float B = T1.w, pc = T2.z;
      float a = aOlho.x * (-B * uVivoP.x * uVivoP.y * uVivoK.x + uVivoP.z * pc * (1.0 - B))
        + aOlho.y * (B * uVivoP.x * (1.0 - uVivoP.y) * uVivoK.x + uVivoP.w * pc * (1.0 - B));
      q.xy = vivoGira(q.xy, a); n.xy = vivoGira(n.xy, a);
    }
    p = c + q;
  }
  if (aVivo.z > 0.0) {
    float a = -T0.w * aVivo.z;
    p.xy = uVivoK.yz + vivoGira(p.xy - uVivoK.yz, a) + vec2(uVivoT * T0.w * aVivo.z, 0.0); n.xy = vivoGira(n.xy, a);
  }
  p += aVivo.x * T0.xyz + aVivo.y * T1.xyz;
}
float pesoEm(float a, float b) {
  float s = 0.0;
  for (int k = 0; k < 4; k++) { float o = aOssos[k]; if (abs(o - a) < 0.5 || abs(o - b) < 0.5) s += aPesos[k]; }
  return s;
}
`;
const PELE_V = `
vec3 _dp, _dn; formaLe(_dp, _dn);
vec3 _pR = position + _dp, _nR = normal + _dn;
rostoVivo(_pR, _nR);
mat4 _S = aPesos.x * ossoPele(aOssos.x) + aPesos.y * ossoPele(aOssos.y) + aPesos.z * ossoPele(aOssos.z) + aPesos.w * ossoPele(aOssos.w);
`;
const NORMAL_V = `
${PELE_V}
vec3 objectNormal = normalize(mat3(_S) * _nR);
#ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
#endif
`;
const POS_V = `
vec3 transformed = (_S * vec4(_pR, 1.0)).xyz;
vRest = position; vParte = aParte; vSlot = iSlot; vOlho = aOlho.z;
// x: o braço abaixo da clavícula (braço, antebraço e o ajudante do cotovelo) — a manga comprida do goleiro e do técnico cobre o
// braço inteiro, como no manequim (R2 da revisão do item 77: só com o antebraço sobrava uma faixa de pele entre o punho da
// manga curta e o cotovelo, que abria quando a IK da mão de apoio dobrava o braço no carrinho)
vMembro = vec4(pesoEm(7.0, 11.0) + pesoEm(6.0, 10.0) + pesoEm(21.0, 22.0), pesoEm(8.0, 12.0), pesoEm(14.0, 17.0) + pesoEm(15.0, 18.0) + pesoEm(19.0, 20.0), pesoEm(13.0, 16.0));
`;
const DECL_F = `
uniform highp sampler2D tKits;
uniform sampler2D tReg;
uniform sampler2D tCabeca;
uniform highp sampler2DArray tRostos;
uniform highp sampler2DArray tRostosD; // v4 (29/11): o RETÂNGULO DO ROSTO em resolução maior (uRostoRet: u0, v0, largura, altura)
uniform vec4 uRostoRet;
uniform float uPisoRosto;              // o piso de luz da cabeça (0 = desligado: fora da edição pro dos rostos reais)
uniform highp sampler2DArray tLogos;
uniform sampler2D tDigitos;
uniform vec4 uNumero; // caixa do número das costas na UV (u0, v0, u1, v1)
uniform sampler2D tCabelo; // o atlas dos cabelos (render/cabelos3d.js): RGB = a luminância dos fios (0,5 = a cor), A = a cobertura
uniform vec2 uCabTam;      // o tamanho do atlas em texels
uniform vec4 uCabD;        // o retângulo de D no atlas: a região da cabeça que o cabelo pode ocupar
uniform float uVCouro;     // o couro cobre a UV da cabeça de v = uVCouro a 1
uniform float uCabLodMax;  // o mip mais grosso sem misturar os blocos vizinhos do atlas
varying vec3 vRest;
varying float vParte;
varying float vSlot;
varying vec4 vMembro;
vec4 kit(int i) { return texelFetch(tKits, ivec2(i, int(vSlot + 0.5)), 0); }
// SEM DERIVADA DENTRO DE DESVIO (item 63, "retângulos tracejados brancos em volta dos números e patrocínios"): a derivada
// implícita (texture() com mipmap, dFdx, fwidth) dentro de fluxo NÃO UNIFORME é indefinida (GLSL ES 3.00 §8.9) — a região
// pela máscara, a caixa do decalque e a célula do dígito mudam de pixel para pixel, e a GPU de verdade (celular, ANGLE
// sobre D3D/Metal) que achata o desvio pega um mip qualquer nos quads da borda: o traço de 2 px, um quad sim, outro não,
// na cor do logo ou do número. As derivadas saem no TOPO do COR_F (fluxo uniforme) e as leituras com mipmap vão por
// textureGrad com o gradiente de cada projeção (todas afins na posição de repouso ou na UV; a cabeça, por textureLod com o
// nível da mesma derivada: lodUv). As mesmas leituras de antes (nenhuma a mais).
// (Stack Overflow 53734640, "get the derivatives outside"; Khronos, VK_KHR_shader_quad_control: o LoD indefinido dentro
// do if não uniforme)
vec3 gRx, gRy; // dFdx/dFdy da posição de repouso
vec2 gUx, gUy; // dFdx/dFdy da UV
float fwR(vec3 k) { return abs(dot(k, gRx)) + abs(dot(k, gRy)); } // fwidth(dot(k, vRest)) sem derivada no desvio
// o nível do mip de uma textura de lado tam lida pela UV (a conta do GLSL ES 3.00 §3.8.10: λ = log2 ρ, ρ = o maior
// comprimento da derivada da UV em texels): a CABEÇA (todo pixel dela; o rosto e a cabeça não têm anisotropia) lê por
// textureLod com ele — o textureGrad é mais lento que o texture() e o textureLod nas GPUs de celular (Arm, "Texture
// sampling performance": "do not use textureGrad() unless necessary"); os logos e os dígitos (poucos pixels, o logo com
// anisotropia 4) ficam no textureGrad (R1-1 da revisão)
float lodUv(vec2 tam) { vec2 a = gUx * tam, b = gUy * tam; return 0.5 * log2(max(max(dot(a, a), dot(b, b)), 1e-12)); }
float aa(float x, float w) { return smoothstep(-w, w, x); }
// o PISO DE LUZ da cabeça (v4, "o rosto tem de parecer a FOTO"): o peso de cada pixel (a frente da cabeça, sem o pescoço nem
// o cabelo do couro), escrito no COR_F e lido depois das luzes (PISO_F)
float gPiso = 0.0;
float gCobCabelo = 0.0;
// O COURO (o cabelo pintado na cabeça, por cima da textura do rosto): em D a pele do jogador (o careca e o raspado sem o cabelo
// que a foto deixou no crânio) e, por cima, o cabelo do penteado (a cobertura do bloco dele; a luminância × 2 × a cor). As duas
// leituras por textureLod com o nível da derivada do topo (lodUv: o mesmo cuidado do rosto, item 63), no máximo uCabLodMax.
// a pele de D é a do PRÓPRIO rosto (a textura dele na testa e nas maçãs, num mip grosso: a média de ~3 cm), não o tom do kit:
// a textura do rosto (a foto ou a cabeça base tingida) não é o tom chapado, e o crânio no tom chapado ficava ~2× mais claro
const vec2 REF_TESTA = vec2(0.497, 0.80), REF_MACA_E = vec2(0.585, 0.697), REF_MACA_D = vec2(0.415, 0.697);
vec3 couroCabelo(vec3 cor, vec4 kc, vec2 uv, vec3 pele) {   // (uv = o vUv: aqui, antes do uv_pars_fragment, ele ainda não existe)
  float vv = (uv.y - uVCouro) / (1.0 - uVCouro);
  if (vv <= 0.0) return cor;
  vec2 q = vec2(clamp(uv.x, 0.0, 1.0), min(vv, 1.0)), dq = vec2(1.0, 1.0 / (1.0 - uVCouro));
  float D = textureLod(tCabelo, uCabD.xy + q * uCabD.zw, min(lodUv(uCabTam * uCabD.zw * dq), uCabLodMax)).r;
  cor = mix(cor, pele, D);
  vec4 r = kit(30);
  if (r.z > 0.0) {
    vec4 t = textureLod(tCabelo, r.xy + q * r.zw, min(lodUv(uCabTam * r.zw * dq), uCabLodMax));
    cor = mix(cor, kc.rgb * 2.0 * t.r, t.a);
    gCobCabelo = t.a;
  }
  return cor;
}
// padrões da camisa pela posição de repouso (x = frente, y = cima, z = direita; a camisa vai da barra em y 1,03 à gola em
// 1,50, com ~0,2 m de meia largura)
float padrao(float tipo, float n, float larg) {
  vec3 p = vRest;
  if (tipo < 0.5) return 0.0;
  if (tipo < 1.5) {                      // listras verticais: n listras da 2ª cor de frente, largura larg do tronco
    float per = 0.40 / max(n, 1.0);
    float x = p.z / per;                 // 0 no meio do peito
    float f = abs(fract(x + 0.5) - 0.5); // 0 no meio da faixa da 1ª cor... (o meio do peito é da 1ª cor)
    float w = clamp(larg * 0.40 / per, 0.05, 0.95) * 0.5;
    float fw = fwR(vec3(0.0, 0.0, 1.0 / per)) + 1e-4;
    return aa(f - (0.5 - w), fw);
  }
  if (tipo < 2.5) {                      // aros: a camisa (barra → ombro) em 2n + 1 faixas iguais, a 2ª cor nas ímpares
    float k = (2.0 * max(n, 1.0) + 1.0) / 0.44;
    float t = (p.y - 1.03) * k;
    float m = mod(t, 2.0), a = fwR(vec3(0.0, k, 0.0)) + 1e-4;
    float c = smoothstep(1.0 - a, 1.0 + a, m) * (1.0 - smoothstep(2.0 - a, 2.0, m));
    // o corte de cima fica a meia rampa ANTES do fim: no t → 2n + 1 o m → 1⁻ começava a faixa seguinte (c ≈ 0,5) e
    // sobrava um fio de 1 px da 2ª cor no alto das costas
    return t < 0.0 || t > 2.0 * max(n, 1.0) + 1.0 - a ? 0.0 : c;
  }
  if (tipo < 3.5) {                      // faixa diagonal: do ombro esquerdo (z < 0, alto) ao quadril direito
    float d = ((p.y - 1.25) + 1.0 * p.z) * 0.7071;
    float w = max(larg, 0.08) * 0.20;
    return aa(w - abs(d), fwR(vec3(0.0, 0.7071, 0.7071)) + 1e-4);
  }
  if (tipo < 4.5) {                      // faixa horizontal no peito
    float d = p.y - 1.32;
    float w = max(larg, 0.08) * 0.25;
    return aa(w - abs(d), fwR(vec3(0.0, 1.0, 0.0)) + 1e-4);
  }
  return aa(p.z, fwR(vec3(0.0, 0.0, 1.0)) + 1e-4);    // metades (direita na 2ª cor)
}
// q em [0, 1]² dentro da célula do dígito (y para cima); dx, dy: a derivada de q na tela
float digito(float d, vec2 q, vec2 dx, vec2 dy) {
  return textureGrad(tDigitos, vec2((d + q.x) / 10.0, q.y), dx * vec2(0.1, 1.0), dy * vec2(0.1, 1.0)).r;
}
// PATROCÍNIOS (só a versão de teste da edição pro): até 6 decalques por uniforme nas linhas 17–28 do kit — A = [camada do
// logo, posição, largura (m), largura ÷ altura], B = [cor, lado]. Projeção plana na posição de REPOUSO (x frente, y cima,
// z direita do jogador), só na face virada para o plano (a normal de repouso pela derivada da tela); a máscara do logo
// (512 × 256, o desenho centrado e encaixado) pinta a cor do patrocínio na camisa. dx, dy: a derivada de uv na tela (a
// leitura vai por textureGrad: ver "SEM DERIVADA DENTRO DE DESVIO")
float decalLogo(vec4 A, vec2 uv, vec2 dx, vec2 dy) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  float asp = max(A.w, 0.05);
  vec2 kk = vec2(min(1.0, asp / 2.0), min(1.0, 2.0 / asp));
  return textureGrad(tLogos, vec3(0.5 + (uv - 0.5) * kk, A.x), dx * kk, dy * kk).r;
}
vec3 decais(vec3 cor, int reg) {
  vec3 p = vRest;
  vec3 nR = normalize(cross(gRx, gRy));
  for (int i = 0; i < 6; i++) {
    vec4 A = kit(17 + 2 * i);
    if (A.x < 0.5) continue;
    vec4 B = kit(18 + 2 * i);
    int pos = int(A.y + 0.5), lado = int(B.w + 0.5);
    float w = A.z, h = A.z / max(A.w, 0.05);
    float m = 0.0;
    if (pos == 3) {                                   // manga: a face de fora do braço (no repouso o braço desce ~45°)
      if (reg != 2) continue;
      float s = p.z >= 0.0 ? 1.0 : -1.0;
      if ((lado == 1 && s > 0.0) || ((lado == 0 || lado == 2) && s < 0.0)) continue;
      vec3 eixo = normalize(vec3(0.0, -0.22, 0.21 * s)), fora = normalize(vec3(0.0, 0.69, 0.72 * s));
      if (dot(nR, fora) < 0.2) continue;
      vec3 c = vec3(0.0, 1.375, 0.215 * s), d = p - c;
      m = decalLogo(A, vec2(0.5 + s * d.x / w, 0.5 - dot(d, eixo) / h),
        vec2(s * gRx.x / w, -dot(gRx, eixo) / h), vec2(s * gRy.x / w, -dot(gRy, eixo) / h));
    } else if (pos == 5 || pos == 6) {                // costas: em cima e embaixo do número
      if (reg != 1 || nR.x > -0.25) continue;
      float cy = pos == 5 ? 1.43 : 1.09;
      m = decalLogo(A, vec2(0.5 + p.z / w, 0.5 + (p.y - cy) / h), vec2(gRx.z / w, gRx.y / h), vec2(gRy.z / w, gRy.y / h));
    } else {                                          // de frente: peito, ombro, barra, calção, fornecedor
      if (nR.x < 0.25) continue;
      if (pos == 7) { if (reg != 5) continue; } else if (reg != 1) continue;
      float cy = pos == 1 ? 1.27 : pos == 2 ? 1.44 : pos == 4 ? 1.12 : pos == 7 ? 0.95 : 1.40;
      float cz = 0.0;
      if (pos == 2) cz = (lado == 1 ? -0.085 : lado == 2 ? 0.085 : (p.z >= 0.0 ? 0.085 : -0.085));
      if (pos == 7) cz = lado == 2 ? 0.085 : -0.085;  // o calção: na perna esquerda (o padrão)
      if (pos == 8) cz = 0.085;                       // a marca do fornecedor: no peito direito (o escudo fica no esquerdo)
      m = decalLogo(A, vec2(0.5 - (p.z - cz) / w, 0.5 + (p.y - cy) / h), vec2(-gRx.z / w, gRx.y / h), vec2(-gRy.z / w, gRy.y / h));
    }
    cor = mix(cor, B.rgb, m);
  }
  return cor;
}
// ---------------------------------------------------------------------------------------- A PELE (Etapa 5.4, render/pele.js)
// O que é pele (gPele: a cabeça fora do cabelo do couro e do globo do olho; no corpo, a região 0 sem manga comprida, luva nem
// calça), o globo do olho (gOlho), a região (gRho, gM: a refletância e a rugosidade de Beckmann de Weyrich et al. 2006), o suor
// (gSuor: o rosto vivo, kit(34).w), o α² somado (gA2: o anti-serrilhado do especular pela tela e o Toksvig dos poros) e a
// curvatura (gCurv, 1/mm) saem no COR_F (as derivadas no topo); a normal de detalhe (gNDet: as rugas + os poros, no espaço da
// tangente da UV da cabeça) entra no lugar do mapa de normais do pano na cabeça (NORMAL_MAPS_F) e a "borrada" (gNBorra: só as
// rugas, sem os poros) é a do vermelho do difuso. A luz direta da pele em peleDireta (o RE_Direct do three trocado: LUZ_F).
varying float vOlho;
uniform sampler2D tPeleLut;  // a LUT pré-integrada (RGB = a raiz da difusa de cada canal; x = N·L, y = √(κ/kMax))
uniform sampler2D tPoros;    // os poros (RGB = a normal NÃO unitária depois do mip, A = a cavidade), repetidos pela UV
uniform sampler2D tMapaPele; // o mapa do rosto sobre uPeleRet (R ρs, G m, B o peso dos poros, A = 1 − a linha fina)
uniform vec4 uPeleRet;       // o retângulo do mapa na UV da cabeça (u0, v0, largura, altura)
uniform vec4 uPeleTam;       // o lado dos poros, a repetição deles pela UV, o lado do mapa, o relevo ligado (as texturas prontas)
uniform vec4 uPeleK;         // a força dos poros, a das rugas, o fundo da linha ÷ o mm por UV, kMax (1/mm)
uniform vec4 uPeleLobo;      // o lóbulo fino: × a rugosidade (√m), o ρs de referência (o largo é o do material: a pele seca)
uniform vec4 uPeleSuor;      // o suor: o peso do lóbulo fino por s, × menos rugosidade do fino, a fração no corpo
uniform vec4 uPeleF0;        // F0 da pele, F0 do olho, a rugosidade do olho, a luz da pele ligada (a LUT pronta)
uniform vec3 uPeleBorra;     // a normal do difuso de cada canal (0 = a com os poros, 1 = a borrada)
uniform vec2 uPeleAA;        // o anti-serrilhado do especular: a variância na tela e o teto do α² somado
float gPele = 0.0, gOlho = 0.0, gCorpoPele = 0.0, gRho = 0.23, gM = 0.28, gSuor = 0.0, gA2 = 0.0, gCurv = 0.0, gCav = 1.0;
vec3 gNDet = vec3(0.0, 0.0, 1.0), gNRug = vec3(0.0, 0.0, 1.0), gNBorra = vec3(0.0, 0.0, 1.0);
// o relevo da cabeça (no COR_F, dentro do desvio da cabeça: textureLod com o nível da derivada do topo, lodUv, item 63)
void peleRelevo(vec2 uv) {
  float poroW = 0.45;
  vec2 q = (uv - uPeleRet.xy) / uPeleRet.zw;
  if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) {
    float lm = lodUv(vec2(uPeleTam.z) * uPeleRet.zw), tx = exp2(max(lm, 0.0)) / uPeleTam.z;
    vec4 mp = textureLod(tMapaPele, q, lm);
    float ha = textureLod(tMapaPele, q + vec2(tx, 0.0), lm).a, hb = textureLod(tMapaPele, q + vec2(0.0, tx), lm).a;
    gRho = 0.15 + 0.25 * mp.r; gM = 0.18 + 0.2 * mp.g; poroW = mp.b;
    // a linha fina: a altura (A − 1) × o fundo; o gradiente em mm por mm pela UV (uPeleK.z = o fundo ÷ o mm por UV)
    vec2 gr = vec2((ha - mp.a) / (tx * uPeleRet.z), (hb - mp.a) / (tx * uPeleRet.w)) * uPeleK.z * uPeleK.y;
    gNRug = normalize(vec3(-gr, 1.0));
  }
  vec4 po = textureLod(tPoros, uv * uPeleTam.y, lodUv(vec2(uPeleTam.x * uPeleTam.y)));
  vec3 np = po.xyz * 2.0 - 1.0;
  float len = max(length(np), 1e-3), k = uPeleK.x * poroW;
  // Toksvig (2005): o que o mip apagou dos poros vira rugosidade (α² + 2(1 − |n|)/|n|, × k² pela força)
  gA2 += k * k * 2.0 * (1.0 - min(len, 1.0)) / len;
  gNDet = normalize(vec3(gNRug.xy + (np.xy / len) * k, gNRug.z));
  gCav = mix(1.0, po.a, min(1.0, k * 1.5));
}
`;
// O PISO DE LUZ DA CABEÇA (v4, dono 29/11: "pega uma foto do jogador, tenta fazer um copia e cola"): de dia, com o rosto na
// sombra (o time que joga de costas para o sol, ~metade dos closes), a cabeça só recebia o céu (o hemisfério: ~0,2 da cor, e
// azulado) e saía escura e suja — L* 9 a 16 no close contra 37 a 45 da foto. A luz DIFUSA total da cabeça (o sol + o céu)
// não fica abaixo de uPisoRosto × o brilho do céu, em luz branca: 0,75 × o céu do dia (~1,0), perto da irradiância (0,83) em que o ACES
// do three devolve a cor da textura (a cor da foto) com ΔL* ≈ −1 (a conta: tools/rostos-reais/README.md, "A luz do jogo").
// É um mínimo, não uma luz a mais: o rosto ao sol fica como antes; à noite o céu é ~0,09 e o piso quase some (os refletores
// mandam). Só na cabeça (o corpo, o estádio e os outros materiais não mudam) e só com os rostos reais ligados (a edição pro):
// a luz "só do personagem" dos motores (Unreal, Lighting Channels: "primarily intended for cinematic use").
const PISO_F = `
#include <lights_fragment_end>
#if NUM_HEMI_LIGHTS > 0
if (gPiso > 0.0) {
  float ceu = dot(hemisphereLights[0].skyColor, vec3(0.2126, 0.7152, 0.0722));
  vec3 alvo = material.diffuseColor * (ceu * gPiso);
  reflectedLight.indirectDiffuse += max(alvo - (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse), vec3(0.0));
}
#endif
`;
const COR_F = `
{
  gRx = dFdx(vRest); gRy = dFdy(vRest); gUx = dFdx(vUv); gUy = dFdy(vUv); // no fluxo uniforme (item 63)
  // a pele (no fluxo uniforme): a curvatura |dN|/|dP| (1/mm, a LUT) e o anti-serrilhado do especular (Tokuyoshi e Kaplanyan
  // 2019, como o Filament: α² + min(2 σ² |dN|², teto))
  {
    vec3 nx = dFdx(vNormal), ny = dFdy(vNormal), px = dFdx(vViewPosition), py = dFdy(vViewPosition);
    float dn = dot(nx, nx) + dot(ny, ny);
    gCurv = sqrt(dn / max(dot(px, px) + dot(py, py), 1e-14)) * 0.001;
    gA2 = min(2.0 * uPeleAA.x * dn, uPeleAA.y);
  }
  vec3 cor;
  if (vParte > 0.5) {
    float camada = kit(13).w;
    vec3 peleRef = kit(11).rgb;
    if (camada > 0.5) {
      cor = textureLod(tRostos, vec3(vUv, camada), lodUv(vec2(textureSize(tRostos, 0).xy))).rgb; // o rosto do próprio jogador (a foto levada à pele da cabeça)
      // v4: dentro do retângulo do rosto, a textura dele em resolução maior (a mesma UV: o retângulo é um pedaço dela); a borda
      // de 3% mistura com a cabeça (as duas saem da mesma imagem de trabalho: a borda não aparece). textureLod com o nível da
      // derivada do topo (lodUv: fluxo não uniforme sem derivada implícita, item 63)
      vec2 qd = (vUv - uRostoRet.xy) / max(uRostoRet.zw, vec2(1e-4));
      float wd = uRostoRet.z > 0.0 ? smoothstep(0.0, 0.03, min(min(qd.x, 1.0 - qd.x), min(qd.y, 1.0 - qd.y))) : 0.0;
      if (wd > 0.0) cor = mix(cor, textureLod(tRostosD, vec3(qd, camada), lodUv(vec2(textureSize(tRostosD, 0).xy) / uRostoRet.zw)).rgb, wd);
      // (os três pontos moram no retângulo do rosto: lidos da textura dele no nível 5,25 — a mesma área, ~3 cm, do nível 4 da
      // cabeça de 512² e da de 256² de antes; sem o retângulo, a cabeça)
      if (kit(29).w > 0.5) {
        if (uRostoRet.z > 0.0) peleRef = (textureLod(tRostosD, vec3((REF_TESTA - uRostoRet.xy) / uRostoRet.zw, camada), 5.25).rgb
          + textureLod(tRostosD, vec3((REF_MACA_E - uRostoRet.xy) / uRostoRet.zw, camada), 5.25).rgb
          + textureLod(tRostosD, vec3((REF_MACA_D - uRostoRet.xy) / uRostoRet.zw, camada), 5.25).rgb) / 3.0;
        else peleRef = (textureLod(tRostos, vec3(REF_TESTA, camada), 4.0).rgb + textureLod(tRostos, vec3(REF_MACA_E, camada), 4.0).rgb
          + textureLod(tRostos, vec3(REF_MACA_D, camada), 4.0).rgb) / 3.0;
      }
    } else {
      vec4 tc = textureLod(tCabeca, vUv, lodUv(vec2(textureSize(tCabeca, 0))));
      vec3 pele = kit(11).rgb, tomRB = vec3(0.78, 0.55, 0.43);
      // a pele da cabeça do Rocketbox no tom do jogador (o cabelo e as sobrancelhas escuros quase não mudam)
      float lum = dot(tc.rgb, vec3(0.299, 0.587, 0.114));
      float ehPele = smoothstep(0.18, 0.32, lum);
      cor = mix(tc.rgb, tc.rgb * pele / tomRB, ehPele);
      if (kit(29).w > 0.5) peleRef = (textureLod(tCabeca, REF_TESTA, 4.0).rgb + textureLod(tCabeca, REF_MACA_E, 4.0).rgb
        + textureLod(tCabeca, REF_MACA_D, 4.0).rgb) / 3.0 * pele / tomRB;
    }
    vec4 kc = kit(29);
    if (kc.w > 0.5) cor = couroCabelo(cor, kc, vUv, peleRef);
    // a pele dos closes: a cabeça é pele fora do cabelo do couro e do globo do olho (o olho: a córnea molhada)
    gOlho = step(0.5, vOlho) * uPeleF0.w;
    gPele = (1.0 - gCobCabelo) * (1.0 - step(0.5, vOlho)) * uPeleF0.w;
    gSuor = kit(34).w;
    if (uPeleTam.w > 0.5 && gPele > 0.0) peleRelevo(vUv);
    // o piso de luz em TODA a pele (Etapa 5.4: antes, só da frente da orelha para a frente e sumindo no pescoço — o rosto na
    // sombra ficava mais claro que o pescoço; agora a cabeça inteira fora do cabelo e a pele do corpo, a mesma conta)
    gPiso = uPisoRosto * (1.0 - gCobCabelo);
  } else {
    int r = int(texture(tReg, vUv).r * 255.0 + 0.5);
    vec4 k0 = kit(0), k1 = kit(1), pad = kit(12), est = kit(13);
    bool goleiro = est.x > 0.5, tecnico = est.y > 0.5;
    if (r == 0) {
      cor = kit(11).rgb;                                  // pele
      float pc = 1.0;
      if ((goleiro || tecnico) && vMembro.x > 0.5) { cor = kit(2).rgb; pc = 0.0; } // manga comprida
      if (goleiro && vMembro.y > 0.5) { cor = kit(10).rgb; pc = 0.0; }  // luva
      if (tecnico && (vMembro.z > 0.3 || vMembro.w > 0.3)) { cor = kit(5).rgb; pc = 0.0; } // calça
      // a pele do corpo (Etapa 5.4): a mesma luz da pele da cabeça (a região base de Weyrich) e o mesmo piso de luz
      gPele = pc * uPeleF0.w; gCorpoPele = 1.0; gRho = 0.23; gM = 0.30; gSuor = kit(34).w;
      gPiso = uPisoRosto * pc;
    } else if (r == 1 || r == 10) {
      cor = mix(k0.rgb, k1.rgb, padrao(pad.x, pad.y, pad.z));
      if (r == 10) cor = kit(9).rgb;
      // (02/12) o patrocínio estampa por cima do acabamento também (o recorte lateral da camisa, a região 10), como na camisa
      // de verdade: o acabamento entra no desenho dos logos largos do peito (o "a" do agibank, z ≈ ±0,09 m) em degraus, os
      // texels do regioes.png, e cortava a ponta do logo com um entalhe (o C11b do #673)
      cor = decais(cor, 1);
      // número das costas
      if (vRest.x < -0.02 && est.z > 0.5 && vUv.x > uNumero.x && vUv.x < uNumero.z && vUv.y > uNumero.y && vUv.y < uNumero.w) {
        vec2 sz = uNumero.zw - uNumero.xy;
        vec2 q = 1.0 - (vUv - uNumero.xy) / sz;           // o número do original está de cabeça para baixo na UV
        vec2 dx = -gUx / sz * vec2(2.0, 1.0), dy = -gUy / sz * vec2(2.0, 1.0); // a derivada da célula (2 por caixa)
        float num = est.z, dz = floor(num / 10.0), un = num - dz * 10.0;
        float t = 0.0;
        if (dz > 0.5) {
          if (q.x < 0.5) t = digito(dz, vec2(q.x * 2.0, q.y), dx, dy); else t = digito(un, vec2(q.x * 2.0 - 1.0, q.y), dx, dy);
        } else if (q.x > 0.25 && q.x < 0.75) t = digito(un, vec2((q.x - 0.25) * 2.0, q.y), dx, dy);
        cor = mix(cor, kit(14).rgb, t);
      }
    } else if (r == 2) cor = decais(mix(kit(2).rgb, k1.rgb, pad.w > 0.5 ? padrao(pad.x, pad.y, pad.z) : 0.0), 2);
    else if (r == 3) cor = kit(3).rgb;
    else if (r == 4) cor = kit(4).rgb;
    else if (r == 5) cor = decais(kit(5).rgb, 5);
    else if (r == 6) cor = kit(6).rgb;
    else if (r == 7) {                                    // meião (a faixa do meio do cano, se houver)
      cor = kit(7).rgb;
      vec4 md = kit(16);
      if (md.a > 0.5) cor = mix(cor, md.rgb, aa(0.035 - abs(vRest.y - 0.30), fwR(vec3(0.0, 1.0, 0.0)) + 1e-4));
    }
    else if (r == 8) cor = kit(8).rgb;
    else cor = kit(15).rgb;                               // sola
  }
  diffuseColor.rgb = cor;
}
`;

// A CABEÇA sem o mapa de normais do PANO (item 62, "linha escura na nuca"): o pano-normal.webp é o do corpo do Rocketbox;
// lido pela UV da cabeça, as costuras e dobras do molde do corpo viravam vincos nela — um arco escuro de orelha a orelha,
// uma faixa e um "V" na nuca, rugas no rosto. O onBeforeCompile vê o shader com os #include ainda FECHADOS (o
// WebGLProgram os abre depois: a troca de 'mapN.xy *= normalScale;' no texto do material não achava nada e passava calada),
// então o include inteiro sai pelo trecho aberto, com a normal da malha na cabeça (mapN = (0, 0, 1): normal = tbn[2] = N).
// (fórum do three.js, "How to change size of normalMap": a mesma troca do include pelo trecho expandido)
// Etapa 5.4: na cabeça a normal de DETALHE da pele (gNDet: as linhas finas + os poros; (0, 0, 1) sem o relevo = a da malha) e
// a "borrada" do difuso (gNBorra: só as linhas finas; no corpo, a da malha — o pano/pele do Rocketbox fica no verde e no azul)
const NORMAL_MAPS_F = trocar(THREE.ShaderChunk.normal_fragment_maps, 'mapN.xy *= normalScale;',
  'mapN.xy *= normalScale;\n\tvec3 _nRug = vec3(0.0, 0.0, 1.0);\n\tif (vParte > 0.5) { mapN = gNDet; _nRug = gNRug; } // a cabeça: a normal da malha + o relevo da pele\n\tgNBorra = normalize(tbn * _nRug);', 'normal_fragment_maps');
// A LUZ DIRETA DA PELE (Etapa 5.4): o RE_Direct_Physical do three com a pele (e o olho) no lugar do Lambert + GGX de sempre.
//  - o DIFUSO pela pele pré-integrada (Penner e Borshukov, GPU Pro 2, 2011): cada canal com a sua normal — entre a de detalhe
//    e a borrada pela fração do perfil de difusão de d'Eon e Luebke (2007) mais larga que o poro (PELE.borra) — e a curvatura
//    da superfície (gCurv) numa LUT integrada com o mesmo perfil: o vermelho espalha mais, o terminador fica macio e quente;
//  - o ESPECULAR em dois lóbulos (o "dual specular" do Unreal): o LARGO é a pele seca — o GGX de sempre do material
//    (rugosidade 0,78, F0 0,04: a luz da calibração dos rostos do #658; um brilho a mais com a pele seca baixava a semelhança
//    com as fotos) — e o FINO é a oleosidade e o suor: √m × 0,75 da região de Weyrich et al. 2006, F0 0,028, × ρs da região,
//    × a cavidade dos poros, com o α² somado (o anti-serrilhado e o Toksvig), com o peso 1,5 × o suor (Seo et al. 2012);
//  - o OLHO: a córnea molhada, um lóbulo fino (F0 0,025);
//  - fora da pele, a conta de sempre (o pano, a chuteira, o cabelo do couro). A luz que não acende (o "extra" de dia) não
//    gasta.
const LUZ_F = trocar(THREE.ShaderChunk.lights_physical_pars_fragment,
  '\treflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );\n\treflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  '\tpeleDireta( directLight, irradiance, dotNL, geometryNormal, geometryViewDir, material, reflectedLight );', 'lights_physical_pars_fragment');
const LUZ_F2 = trocar(LUZ_F, 'void RE_Direct_Physical(', `vec3 peleGGX(vec3 L, vec3 V, vec3 N, float f0, float r) {
  float alpha = sqrt(min(1.0, pow2(pow2(r)) + gA2));
  vec3 H = normalize(L + V);
  float nl = saturate(dot(N, L)), nv = saturate(dot(N, V)), nh = saturate(dot(N, H)), vh = saturate(dot(V, H));
  return F_Schlick(vec3(f0), 1.0, vh) * (V_GGX_SmithCorrelated(alpha, nl, nv) * D_GGX(alpha, nh));
}
void peleDireta(const in IncidentLight dl, const in vec3 irradiance, const in float dotNL, const in vec3 N, const in vec3 V, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  if (gPele <= 0.0 && gOlho <= 0.0) {
    reflectedLight.directSpecular += irradiance * BRDF_GGX(dl.direction, V, N, material);
    reflectedLight.directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
    return;
  }
  if (dl.color.r + dl.color.g + dl.color.b <= 0.0) return;
  vec3 L = dl.direction, dif = vec3(dotNL);
  if (gPele > 0.0) {
    vec3 c = mix(vec3(dot(N, L)), vec3(dot(gNBorra, L)), uPeleBorra) * 0.5 + 0.5;
    float y = sqrt(clamp(gCurv / uPeleK.w, 0.0, 1.0));
    vec3 lr = vec3(textureLod(tPeleLut, vec2(c.r, y), 0.0).r, textureLod(tPeleLut, vec2(c.g, y), 0.0).g, textureLod(tPeleLut, vec2(c.b, y), 0.0).b);
    dif = mix(dif, lr * lr, gPele);
  }
  reflectedLight.directDiffuse += dl.color * dif * BRDF_Lambert(material.diffuseColor);
  vec3 esp;
  if (gOlho > 0.5) esp = peleGGX(L, V, N, uPeleF0.y, uPeleF0.z);
  else {
    esp = BRDF_GGX(dl.direction, V, N, material); // o lóbulo largo: a pele seca (o de sempre)
    float s = gSuor * (gCorpoPele > 0.5 ? uPeleSuor.z : 1.0), w = gPele * uPeleSuor.x * s;
    if (w > 0.0) esp += w * peleGGX(L, V, N, uPeleF0.x, uPeleLobo.x * sqrt(gM) * (1.0 - uPeleSuor.y * s)) * (gRho / uPeleLobo.y) * gCav;
  }
  reflectedLight.directSpecular += irradiance * esp;
}
void RE_Direct_Physical(`, 'lights_physical_pars_fragment (a pele)');

/** texto.replace(de, para) que AVISA no console quando `de` não está no texto (a troca que falha calada: item 62). */
function trocar(texto, de, para, onde) {
  if (!texto.includes(de)) console.error(`humano3d: a troca de "${de}" não achou o trecho (${onde}) — o shader do corpo saiu sem ela`);
  return texto.replace(de, para);
}

function remendo(sh, uniforms, cor) {
  Object.assign(sh.uniforms, uniforms);
  let v = sh.vertexShader;
  v = trocar(v, '#include <common>', '#include <common>\n' + DECL_V, 'vertex');
  v = trocar(v, '#include <beginnormal_vertex>', NORMAL_V, 'vertex');
  // a sombra (MeshDepthMaterial) só tem a normal com displacementMap: a pele entra junto com a posição
  v = trocar(v, '#include <begin_vertex>', cor ? POS_V : PELE_V + POS_V, 'vertex');
  sh.vertexShader = v;
  if (cor) {
    let f = sh.fragmentShader;
    f = trocar(f, '#include <common>', '#include <common>\n' + DECL_F, 'fragment');
    f = trocar(f, '#include <color_fragment>', '#include <color_fragment>\n' + COR_F, 'fragment');
    f = trocar(f, '#include <normal_fragment_maps>', NORMAL_MAPS_F, 'fragment');
    f = trocar(f, '#include <lights_fragment_end>', PISO_F, 'fragment');
    f = trocar(f, '#include <lights_physical_pars_fragment>', LUZ_F2, 'fragment');
    sh.fragmentShader = f;
  }
}

// ---------------------------------------------------------------------------------------------------- desenhador
/**
 * dados: o de carregarHumano(). opc: {qualidade, cabeca (THREE.Texture da cabeça)}. Devolve {atualizar(itens, camera,
 * alturaPx), definirSombras, triangulos, dispose}. itens: [{pose, slot, kit (linear), ocultar}] já com a cor por slot.
 */
export function criarHumano3D(cena, dados, opc = {}) {
  const { corpo, regioes, texReg, texNormal } = dados;
  texReg.magFilter = texReg.minFilter = THREE.NearestFilter;
  texReg.generateMipmaps = false;
  texReg.colorSpace = THREE.NoColorSpace;
  texNormal.colorSpace = THREE.NoColorSpace;
  const E = criarEsqueleto(corpo.repouso);
  let CAP = 0, texOssos, ossosF, texKits, kitsF;
  // o rosto vivo (Etapa 5.3): a anatomia pela cabeça da LOD0 (os globos, a abertura das pálpebras, a fenda da boca), os pesos
  // das LOD0–1 e o gerente das molas; ?vivo=0 desliga (opc.vivo false: os pesos ficam, o liga-desliga em 0)
  const anat = anatomiaRosto(corpo.lods[0].partes.cabeca);
  if (!anat) console.warn('rosto vivo: a anatomia não bate com a cabeça (o rosto fica parado)');
  const vivo = anat && opc.vivo !== false ? criarRostoVivo(anat, { nossos: NOSSOS }) : null;
  // o contato da cabeça com a bola no desenho (Etapa 5.4, item 49: render/contato-cabeca.js; a forma pela cabeça da LOD0)
  const contato = criarContatoCabeca(corpo.lods[0].partes.cabeca);
  const JC = { cabeca: JUNTAS_ESQ.indexOf('cabeca'), maoE: JUNTAS_ESQ.indexOf('maoE'), maoD: JUNTAS_ESQ.indexOf('maoD') };
  const _bolaV = { x: 0, y: 0, z: 0 };
  // a pele dos closes: os poros em 256² (16 mm de pele: 0,0625 mm por texel) e o mapa do rosto em 512² na Alta (~0,5 mm por
  // texel no rosto) e 256² nas outras; ?pele=0 desliga (as folhas e os testes do antes)
  const LADO_POROS = 256, LADO_MAPA = opc.qualidade === 'alta' ? 512 : 256;
  const peleLigada = opc.pele !== false && !(typeof location !== 'undefined' && /[?&]pele=0(&|$)/.test(location.search ?? ''));
  const uniforms = {
    tOssos: { value: null }, tKits: { value: null }, tReg: { value: texReg },
    tCabeca: { value: opc.cabeca ?? null }, tDigitos: { value: atlasDigitos() }, tRostos: { value: null }, tLogos: { value: null },
    tRostosD: { value: null }, uRostoRet: { value: new THREE.Vector4() }, uPisoRosto: { value: 0 },
    tFormas: { value: null },
    uNumero: { value: new THREE.Vector4() },
    tCabelo: { value: null }, uCabTam: { value: new THREE.Vector2(1, 1) }, uCabD: { value: new THREE.Vector4() }, uVCouro: { value: 0.5 },
    uCabLodMax: { value: 0 },
    uOlhoA: { value: new THREE.Vector4() }, uOlhoB: { value: new THREE.Vector4() },
    uVivoK: { value: new THREE.Vector4(0, 0, 0, -1) }, uVivoP: { value: new THREE.Vector4() }, uVivoT: { value: VIVO.boca.translada },
    // a pele dos closes (Etapa 5.4; render/pele.js PELE): as texturas chegam das fatias do tempo ocioso (gerarPele)
    tPeleLut: { value: null }, tPoros: { value: null }, tMapaPele: { value: null },
    uPeleRet: { value: new THREE.Vector4(...PELE.ret) },
    uPeleTam: { value: new THREE.Vector4(LADO_POROS, PELE.mPorUv / PELE.ladoPoros, LADO_MAPA, 0) },
    uPeleK: { value: new THREE.Vector4(PELE.forca.poros, PELE.forca.rugas, PELE.rugaMm / (PELE.mPorUv * 1000), PELE.lut.kMax) },
    uPeleLobo: { value: new THREE.Vector4(PELE.lobo.fino, PELE.rhoRef, 0, 0) },
    uPeleSuor: { value: new THREE.Vector4(PELE.suor.fino, PELE.suor.liso, PELE.suor.corpo, 0) },
    uPeleF0: { value: new THREE.Vector4(PELE.f0, PELE.olho.f0, PELE.olho.rug, 0) },
    uPeleBorra: { value: new THREE.Vector3(...PELE.borra) },
    uPeleAA: { value: new THREE.Vector2(PELE.aaVar, PELE.aaTeto) },
  };
  if (anat) {
    const [a, b] = anat.olhos;
    uniforms.uOlhoA.value.set(a.c[0], a.c[1], a.c[2], a.r); uniforms.uOlhoB.value.set(b.c[0], b.c[1], b.c[2], b.r);
    uniforms.uVivoK.value.set(anat.fechar, anat.atm[0], anat.atm[1], -1);
    uniforms.uVivoP.value.set(VIVO.piscar.fecha, VIVO.piscar.deCima, VIVO.olhar.segueLid, VIVO.olhar.segueLidBaixo);
  }
  // a caixa do número na UV (regioes.json: na imagem, y para baixo; a UV sobe com o flipY)
  const nb = regioes.numero;
  if (nb) uniforms.uNumero.value.set(nb[0], 1 - nb[3], nb[2], 1 - nb[1]);
  function capacidade(n) {
    if (n <= CAP) return;
    CAP = Math.max(n, 32);
    texOssos?.dispose(); texKits?.dispose();
    ossosF = new Float32Array(NOSSOS * 3 * 4 * CAP);
    texOssos = new THREE.DataTexture(ossosF, NOSSOS * 3, CAP, THREE.RGBAFormat, THREE.FloatType);
    texOssos.magFilter = texOssos.minFilter = THREE.NearestFilter;
    kitsF = new Float32Array(TEXELS_KIT * 4 * CAP);
    texKits = new THREE.DataTexture(kitsF, TEXELS_KIT, CAP, THREE.RGBAFormat, THREE.FloatType);
    texKits.magFilter = texKits.minFilter = THREE.NearestFilter;
    uniforms.tOssos.value = texOssos; uniforms.tKits.value = texKits;
    for (const n of niveis) {
      n.slot = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1);
      n.slot.setUsage(THREE.DynamicDrawUsage);
      n.geo.setAttribute('iSlot', n.slot);
    }
  }
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0, normalMap: texNormal, normalScale: new THREE.Vector2(0.8, 0.8) });
  mat.defines = { USE_UV: '' }; // o vUv (máscara de regiões, cabeça, número) sem um mapa de cor
  mat.onBeforeCompile = sh => remendo(sh, uniforms, true);
  mat.customProgramCacheKey = () => 'humano-v7';
  // A PELE: a LUT (64 × 32), os poros (256², repetidos) e o mapa do rosto, montados UMA vez em fatias de ~6 ms do tempo ocioso
  // (render/pele.js: os geradores rendem a cada bloco de linhas); até lá, a luz e o relevo de antes (uPeleF0.w e uPeleTam.w 0).
  // VRAM (com os mips): LUT 8 KB + poros 341 KB + mapa 1,33 MB na Alta / 341 KB nas outras = 1,67 MB na Alta, 0,67 MB na Média e na
  // Baixa
  const pele = { ligada: peleLigada, lut: false, relevo: false, ms: 0, fatias: 0, maior: 0, bytes: 0, texs: [] };
  function texPele(dados, w, h, rep, mips) {
    const t = new THREE.DataTexture(dados, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.generateMipmaps = mips;
    t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    pele.bytes += dados.byteLength * (mips ? 4 / 3 : 1);
    pele.texs.push(t);
    return t;
  }
  // (os testes e as folhas chegam pela cena: o material das malhas humano-lod* leva a pele no userData — sem mexer na página)
  const estadoPele = () => ({ ligada: pele.ligada, lut: pele.lut, relevo: pele.relevo, ms: pele.ms, fatias: pele.fatias, maior: pele.maior,
    bytes: pele.bytes, ladoPoros: LADO_POROS, ladoMapa: LADO_MAPA, ativa: uniforms.uPeleF0.value.w > 0, relevoAtivo: uniforms.uPeleTam.value.w > 0 });
  const definirPele = lig => { uniforms.uPeleF0.value.w = lig && pele.lut ? 1 : 0; uniforms.uPeleTam.value.w = lig && pele.relevo ? 1 : 0; };
  mat.userData.pele = { estado: estadoPele, definir: definirPele, uniforms };
  if (peleLigada) {
    const fila = [['lut', gerarLutPele()], ['poros', gerarTexturaPoros(LADO_POROS)], ['mapa', gerarMapaRosto(LADO_MAPA)]];
    const prontas = {};
    const fatia = () => {
      if (pele.morta) return;
      const t0 = performance.now();
      while (fila.length && performance.now() - t0 < 6) {
        const ti = performance.now(), [nome, g] = fila[0], r = g.next();
        pele.maior = Math.max(pele.maior, performance.now() - ti);
        if (!r.done) continue;
        fila.shift(); prontas[nome] = r.value;
        if (nome === 'lut') { uniforms.tPeleLut.value = texPele(r.value.dados, r.value.w, r.value.h, false, false); uniforms.uPeleF0.value.w = 1; pele.lut = true; }
        if (prontas.poros && prontas.mapa && !pele.relevo) {
          uniforms.tPoros.value = texPele(prontas.poros, LADO_POROS, LADO_POROS, true, true);
          uniforms.tMapaPele.value = texPele(prontas.mapa, LADO_MAPA, LADO_MAPA, false, true);
          uniforms.uPeleTam.value.w = 1; pele.relevo = true;
        }
      }
      pele.ms += performance.now() - t0; pele.fatias++;
      if (fila.length) setTimeout(fatia, 0);
    };
    setTimeout(fatia, 0);
  }
  // a sombra do estádio (item 46: render/sombra-estadio-gpu.js), como no manequim
  comSombraEstadio(mat);
  const matSombra = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  matSombra.onBeforeCompile = sh => remendo(sh, uniforms, false);
  matSombra.customProgramCacheKey = () => 'humano-sombra-v3';
  const niveis = corpo.lods.map((l, i) => {
    const geo = geometriaDoLod(l, anat && i <= 1 ? pesosRostoVivo(l.partes.cabeca, anat) : null);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.customDepthMaterial = matSombra;
    mesh.frustumCulled = false;
    mesh.name = `humano-lod${i}`;
    geo.instanceCount = 0;
    cena.add(mesh);
    return { geo, mesh, tri: l.triangulos, slot: null };
  });
  capacidade(32);
  // o cabelo: a biblioteca chega depois do corpo (sem segurar o 1º desenho dele); até lá, nenhum penteado (a cabeça como antes)
  let cab = null, cabErro = null, versaoCab = 0, sombrasCab = true, glCab = null;
  const TRI_CAB_MAX = [0, 0, 0, 0];
  // (a cabeça da LOD0: a pele perto de cada vértice da mola do cabelo)
  carregarCabelos(opc.qualidade, corpo.lods[0].partes.cabeca).then(c => {
    cab = criarCabelos3D(cena, c);
    vivo?.definirCabelos(cab.molas);
    // (os uniforms do programa já compilado são os mesmos objetos: troca o valor, nunca o objeto)
    const uc = cab.uniformsCabeca;
    uniforms.tCabelo.value = uc.tCabelo.value; uniforms.uCabTam.value.copy(uc.uCabTam.value); uniforms.uCabD.value.copy(uc.uCabD.value);
    uniforms.uVCouro.value = uc.uVCouro.value; uniforms.uCabLodMax.value = uc.uCabLodMax.value;
    cab.definirSombras(sombrasCab);
    if (glCab) cab.definirGL(glCab);
    for (const t of cab.triangulos) for (let l = 0; l < 4; l++) TRI_CAB_MAX[l] = Math.max(TRI_CAB_MAX[l], t[l]);
    versaoCab++;
  }).catch(e => { cabErro = String(e?.message ?? e); console.error('cabelos:', e); });
  // rostos reais (edição pro): uma DataArrayTexture com uma camada por jogador da partida (a 0 fica vazia: a cabeça do
  // Rocketbox); a camada entra quando a imagem chega (versaoRostos muda e a fachada reescreve as linhas do uniforme)
  // v4 (29/11): a CABEÇA em 384² na Alta e 128² nas outras (era 512 e 256) e o RETÂNGULO DO ROSTO (forma-molde.json rosto.ret,
  // ~0,42 × 0,40 da UV) à parte em 512² e 256²: o rosto com ~2,4× (Alta) e ~2,4× (Média) os texels de antes. VRAM com as 40
  // camadas e os mips: Alta 55,9 → 31,5 + 55,9 = 87,4 MB (+31,5); Média e Baixa 14,0 → 3,5 + 14,0 = 17,5 MB (+25%)
  const LADO_R = opc.qualidade === 'alta' ? 384 : 128, LADO_D = opc.qualidade === 'alta' ? 512 : 256, CAMADAS = 40;
  // o piso de luz da cabeça (PISO_F): × o brilho do céu; só com os rostos reais (definirRostos: a edição pro)
  const PISO_ROSTO = 0.75;
  const rost = { indice: null, camadas: new Map(), pendentes: new Set(), prox: 1, versao: 0, dados: null, tex: null, molde: null,
    dadosD: null, texD: null, detalhes: 0 };
  // a FORMA da cabeça de cada um (Etapa 5.2c; ver "A forma" no DECL_V): o molde (assets/rostos-reais/forma-molde.json, os
  // vértices que mexem nas LOD0–1) e uma DataArrayTexture RGBA8 com as mesmas camadas dos rostos (2 texels por vértice)
  const LARG_F = 128;
  const formas = { n: 0, dados: null, tex: null };
  function texFormas() {
    if (formas.tex) return formas.tex;
    const alt = Math.ceil((2 * formas.n + 2) / LARG_F); // (+2: o centro de cada globo pela forma, o rosto vivo)
    formas.dados = new Uint8Array(LARG_F * alt * 4 * CAMADAS).fill(128); // 128 = deslocamento zero
    formas.tex = new THREE.DataArrayTexture(formas.dados, LARG_F, alt, CAMADAS);
    formas.tex.magFilter = formas.tex.minFilter = THREE.NearestFilter;
    formas.tex.generateMipmaps = false;
    formas.tex.colorSpace = THREE.NoColorSpace;
    formas.tex.needsUpdate = true;
    uniforms.tFormas.value = formas.tex;
    return formas.tex;
  }
  /** O molde da forma: a lista dos vértices que mexem por LOD vira o atributo aForma (o par de texels de cada um). */
  function aplicarMolde(m) {
    const ls = [0, 1].map(nv => m?.lods?.find(l => l.nivel === nv));
    const ok = ls.every((l, i) => l && niveis[i] && l.nv === corpo.lods[i].partes.cabeca.nv && Array.isArray(l.mexem));
    // v4: o retângulo do rosto (a textura dele em resolução maior); sem ele, só a cabeça
    const r = m?.rosto?.ret;
    if (Array.isArray(r) && r.length === 4 && r.every(x => x >= 0 && x <= 1) && r[2] > 0 && r[3] > 0) uniforms.uRostoRet.value.set(r[0], r[1], r[2], r[3]);
    if (!ok) { console.warn('rostos: forma-molde.json não bate com o corpo (a forma fica de fora)'); return null; }
    let base = 0;
    ls.forEach((l, i) => {
      const at = niveis[i].geo.getAttribute('aForma'), c0 = corpo.lods[i].partes.corpo.nv;
      l.mexem.forEach((v, j) => { at.array[c0 + v] = base + j; });
      at.needsUpdate = true;
      base += l.mexem.length;
    });
    formas.n = base;
    // o rosto vivo: o centro de cada globo pela forma mora nos 2 texels depois dos vértices (2n e 2n + 1)
    uniforms.uVivoK.value.w = anat ? 2 * base : -1;
    const ondeL0 = new Map(ls[0].mexem.map((v, j) => [v, j]));
    return { n0: ls[0].mexem.length, n1: ls[1].mexem.length, ondeL0 };
  }
  function texRostos() {
    if (rost.tex) return rost.tex;
    rost.dados = new Uint8Array(LADO_R * LADO_R * 4 * CAMADAS);
    rost.tex = new THREE.DataArrayTexture(rost.dados, LADO_R, LADO_R, CAMADAS);
    rost.tex.colorSpace = THREE.SRGBColorSpace;
    rost.tex.generateMipmaps = true;
    rost.tex.minFilter = THREE.LinearMipmapLinearFilter; rost.tex.magFilter = THREE.LinearFilter;
    rost.tex.needsUpdate = true;
    uniforms.tRostos.value = rost.tex;
    rost.dadosD = new Uint8Array(LADO_D * LADO_D * 4 * CAMADAS);
    rost.texD = new THREE.DataArrayTexture(rost.dadosD, LADO_D, LADO_D, CAMADAS);
    rost.texD.colorSpace = THREE.SRGBColorSpace;
    rost.texD.generateMipmaps = true;
    rost.texD.minFilter = THREE.LinearMipmapLinearFilter; rost.texD.magFilter = THREE.LinearFilter;
    rost.texD.needsUpdate = true;
    uniforms.tRostosD.value = rost.texD;
    return rost.tex;
  }
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  // patrocínios (versão de teste): as máscaras dos logos (512 × 256, um canal) numa DataArrayTexture, uma camada por logo
  // dos uniformes da partida (a 0 fica vazia); a camada entra quando a imagem chega (versaoLogos)
  const LW = 512, LH = 256, CAM_LOGOS = 40;
  const logos = { camadas: new Map(), pendentes: new Set(), prox: 1, versao: 0, dados: null, tex: null };
  function texLogos() {
    if (logos.tex) return logos.tex;
    logos.dados = new Uint8Array(LW * LH * CAM_LOGOS);
    logos.tex = new THREE.DataArrayTexture(logos.dados, LW, LH, CAM_LOGOS);
    logos.tex.format = THREE.RedFormat; logos.tex.type = THREE.UnsignedByteType;
    logos.tex.generateMipmaps = true; logos.tex.unpackAlignment = 1;
    logos.tex.minFilter = THREE.LinearMipmapLinearFilter; logos.tex.magFilter = THREE.LinearFilter;
    logos.tex.anisotropy = 4;
    logos.tex.needsUpdate = true;
    uniforms.tLogos.value = logos.tex;
    return logos.tex;
  }
  async function carregarLogo(url, camada) {
    const img = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = url; });
    if (!cv) return;
    cv.width = LW; cv.height = LH;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.clearRect(0, 0, LW, LH);
    g.setTransform(1, 0, 0, -1, 0, LH); // a linha 0 dos dados é o v = 0 (embaixo)
    g.drawImage(img, 0, 0, LW, LH);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const px = g.getImageData(0, 0, LW, LH).data;
    texLogos();
    const o = camada * LW * LH;
    for (let i = 0; i < LW * LH; i++) logos.dados[o + i] = px[i * 4 + 3];
    if (logos.tex.addLayerUpdate) logos.tex.addLayerUpdate(camada);
    logos.tex.needsUpdate = true;
    logos.camadas.set(url, camada);
    logos.versao++;
  }
  async function carregarRosto(chave, url, camada) {
    // a textura, a do rosto (v4) e a forma juntas (a forma que falta ou não bate com o molde fica em zero: a cabeça base com o
    // rosto; a textura do rosto que falta sai do retângulo da cabeça)
    const [img, forma, imgD] = await Promise.all([
      new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = url; }),
      Promise.all([rost.molde, fetch(url.replace(/\.webp$/, '.forma.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null)]),
      new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url.replace(/\.webp$/, '.rosto.webp'); }),
    ]);
    if (!cv) return;
    const [molde, buf] = forma;
    if (molde && buf) {
      const b = new Uint8Array(buf), n0 = b[4] | (b[5] << 8), n1 = b[6] | (b[7] << 8);
      if (String.fromCharCode(b[0], b[1], b[2], b[3]) === 'FRM1' && n0 === molde.n0 && n1 === molde.n1 && b.length === 8 + 6 * (n0 + n1)) {
        texFormas();
        const o = camada * formas.tex.image.width * formas.tex.image.height * 4;
        for (let j = 0; j < n0 + n1; j++) {
          const s0 = 8 + j * 6, d0 = o + j * 8;
          // int8 → +128 (o deslocamento: x, y, z; a normal: x, y, z)
          formas.dados[d0] = (b[s0] + 128) & 255; formas.dados[d0 + 1] = (b[s0 + 1] + 128) & 255; formas.dados[d0 + 2] = (b[s0 + 2] + 128) & 255;
          formas.dados[d0 + 4] = (b[s0 + 3] + 128) & 255; formas.dados[d0 + 5] = (b[s0 + 4] + 128) & 255; formas.dados[d0 + 6] = (b[s0 + 5] + 128) & 255;
        }
        // o rosto vivo: o centro de cada globo com a forma (o bloco do olho é uma semelhança: a esfera dos vértices dele
        // deformados) — a pálpebra gira em volta DELE (ver rostoVivo no DECL_V)
        if (anat) for (const o of anat.olhos) {
          const pts = [], pc = corpo.lods[0].partes.cabeca.pos;
          for (const v of o.vert) {
            const j = molde.ondeL0.get(v);
            const d = j == null ? [0, 0, 0] : [0, 1, 2].map(q => ((b[8 + j * 6 + q] << 24) >> 24) * 0.000125);
            pts.push(pc[v * 3] + d[0], pc[v * 3 + 1] + d[1], pc[v * 3 + 2] + d[2]);
          }
          const e = ajustarEsfera(pts), d0 = camada * formas.tex.image.width * formas.tex.image.height * 4;
          const t = (2 * formas.n + o.lado) * 4 + d0;
          for (let q = 0; q < 3; q++) formas.dados[t + q] = Math.max(0, Math.min(255, Math.round((e.c[q] - o.c[q]) / 0.000125) + 128));
        }
        if (formas.tex.addLayerUpdate) formas.tex.addLayerUpdate(camada);
        formas.tex.needsUpdate = true;
        rost.formas = (rost.formas ?? 0) + 1;
      } else console.warn('rosto: a forma de', chave, 'não bate com o molde');
    }
    cv.width = cv.height = LADO_R;
    const g = cv.getContext('2d', { willReadFrequently: true });
    // a DataArrayTexture não vira a imagem (sem flipY em 3D): a linha 0 dos dados é o v = 0 (embaixo)
    g.setTransform(1, 0, 0, -1, 0, LADO_R);
    g.imageSmoothingQuality = 'high'; // (a imagem de 512² reduzida: sem o 'high', o bilinear pulava pixels)
    g.drawImage(img, 0, 0, LADO_R, LADO_R);
    const px = g.getImageData(0, 0, LADO_R, LADO_R).data;
    texRostos();
    rost.dados.set(px, camada * LADO_R * LADO_R * 4);
    // só a camada nova sobe para a GPU (sem isso, cada rosto que chegava subia as 40 camadas: ~42 MB por rosto na Alta)
    if (rost.tex.addLayerUpdate) rost.tex.addLayerUpdate(camada);
    rost.tex.needsUpdate = true;
    // o retângulo do rosto (v4): a textura dele ou, sem ela, o mesmo pedaço da cabeça
    const R = uniforms.uRostoRet.value;
    cv.width = cv.height = LADO_D;
    g.setTransform(1, 0, 0, -1, 0, LADO_D);
    g.imageSmoothingQuality = 'high';
    if (imgD) g.drawImage(imgD, 0, 0, LADO_D, LADO_D);
    else g.drawImage(img, R.x * img.width, (1 - R.y - R.w) * img.height, R.z * img.width, R.w * img.height, 0, 0, LADO_D, LADO_D);
    rost.dadosD.set(g.getImageData(0, 0, LADO_D, LADO_D).data, camada * LADO_D * LADO_D * 4);
    if (rost.texD.addLayerUpdate) rost.texD.addLayerUpdate(camada);
    rost.texD.needsUpdate = true;
    if (imgD) rost.detalhes++;
    rost.camadas.set(chave, camada);
    rost.versao++;
  }
  const estLod = criarEstadoLod();
  let suorForcado = null; // (testes e folhas: forcarVivo({id: {suor}}))
  let msVivo = 0, quadrosVivo = 0;
  const centro = new THREE.Vector3(), _cor = new THREE.Color();
  const OCULTA_OSSOS_TRONCO = [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 21, 22];
  let tri = 0;

  return {
    niveis,
    get triangulos() { return tri; },
    /**
     * itens: [{pose, kit: Float32Array(32 × 4) já linear, ocultar, chave, v (m/s), postura (0–1), grito (0–1), fis (o físico:
     * render/fisico.js; a pose já no corpo dele)}] — o slot é a
     * posição na lista (v e postura: a postura do desenho, esqueleto.js pele; grito: a comemoração). alturaPx: a altura da
     * tela em px reais; teto: o teto de triângulos da qualidade. ctx (o rosto vivo): {dt (s do desenho: 0 na pausa; × a
     * velocidade do replay), bola ({x, y, z} ou null: o olhar), corte (assenta as molas)}.
     */
    atualizar(itens, camera, alturaPx, teto, ctx = null) {
      capacidade(itens.length);
      const n = itens.length;
      const k = alturaPx / (2 * Math.tan((camera.fov * Math.PI) / 360));
      const alturas = estLod.alturas;
      if (alturas.length < n) estLod.alturas = new Float32Array(n * 2);
      for (let p = 0; p < n; p++) {
        const it = itens[p], po = it.pose;
        centro.set(po[3], po[4], po[5]);
        const d = Math.max(0.5, camera.position.distanceTo(centro));
        estLod.alturas[p] = (1.8 * k) / d;
        const off = p * NOSSOS * 12;
        E.pele(po, ossosF, off, it.v, it.postura, it.fis);
        // a cabeça desenhada encosta na bola no toque (o cabeceio; antes do rosto vivo e do cabelo, que seguem a cabeça)
        if (ctx?.bola) contato.aplicar(ossosF, off, po, ctx.bola, JC);
        const ocu = it.ocultar | 0;
        if (ocu) {
          const D = E.desenho;
          // escala 0 em volta de uma junta (a cabeça no pescoço; o tronco e os braços no peito): os vértices vão para a
          // junta, sem esticar até a origem do mundo
          const zerar = b => {
            const o = off + b * 12, jj = (b === 4 || b === 3 ? 3 : 2) * 3;
            ossosF[o] = ossosF[o + 1] = ossosF[o + 2] = 0; ossosF[o + 4] = ossosF[o + 5] = ossosF[o + 6] = 0; ossosF[o + 8] = ossosF[o + 9] = ossosF[o + 10] = 0;
            ossosF[o + 3] = D[jj]; ossosF[o + 7] = D[jj + 1]; ossosF[o + 11] = D[jj + 2];
          };
          if (ocu & 2) zerar(4);
          if (ocu & 4) for (const b of OCULTA_OSSOS_TRONCO) zerar(b);
        }
        const ok = p * TEXELS_KIT * 4;
        kitsF.set(it.kit, ok);
        // o cabelo (kit(29) = a cor e o penteado + 1, escrito pela fachada): o retângulo do couro em kit(30); sem a biblioteca
        // ainda, nenhum (a cabeça como antes, sem o careca de passagem)
        if (cab && kitsF[ok + 119] > 0.5) {
          const r = cab.couro(kitsF[ok + 119] - 1);
          kitsF[ok + 120] = r ? r[0] : 0; kitsF[ok + 121] = r ? r[1] : 0; kitsF[ok + 122] = r ? r[2] : 0; kitsF[ok + 123] = r ? r[3] : 0;
        } else kitsF[ok + 119] = 0;
      }
      texOssos.needsUpdate = true;
      texKits.needsUpdate = true;
      // (o teto de triângulos conta o cabelo mais pesado de cada LOD)
      const esc = escolherLods(estLod, n, itens, niveis.map((nv, l) => nv.tri + TRI_CAB_MAX[l]), teto);
      // o rosto vivo: as molas, o piscar, o olhar e a boca de cada boneco → kit(32)–kit(35) (sem o gerente: tudo zero, o T3.w
      // desligado — o shader nem lê os outros)
      if (vivo) {
        for (let p = 0; p < n; p++) { const ok = p * TEXELS_KIT * 4; itens[p].estiloCabelo = kitsF[ok + 119] > 0.5 ? kitsF[ok + 119] - 1 : -1; }
        const t0 = performance.now();
        const b = ctx?.bola;
        if (b) { _bolaV.x = b.x; _bolaV.y = b.y; _bolaV.z = b.z; }
        const sv = vivo.quadro(ctx?.dt ?? 0, n, itens, ossosF, esc, estLod.alturas, b ? _bolaV : null, !!ctx?.corte);
        for (let p = 0; p < n; p++) {
          const o = p * TEXELS_KIT * 4 + 128;
          kitsF.set(sv.subarray(p * 16, p * 16 + 16), o);
          // a pele dos closes: T2.w = o SUOR (render/pele.js suorDe: o minuto do jogo e o esforço lento que o rosto vivo deu ali)
          kitsF[o + 11] = suorForcado?.get(itens[p].chave) ?? suorDe(ctx?.minuto, sv[p * 16 + 11]);
        }
        msVivo += performance.now() - t0; quadrosVivo++;
      } else for (let p = 0; p < n; p++) kitsF.fill(0, p * TEXELS_KIT * 4 + 128, p * TEXELS_KIT * 4 + 144);
      const cont = [0, 0, 0, 0];
      for (let p = 0; p < n; p++) {
        const l = esc[p];
        niveis[l].slot.array[cont[l]++] = p;
      }
      tri = 0;
      for (let l = 0; l < niveis.length; l++) {
        niveis[l].geo.instanceCount = cont[l];
        niveis[l].mesh.visible = cont[l] > 0;
        niveis[l].slot.needsUpdate = true;
        tri += cont[l] * niveis[l].tri;
      }
      // o cabelo de cada boneco: o penteado na LOD do corpo, rígido na matriz de pele do osso da cabeça (4)
      if (cab) {
        cab.comecar(n);
        for (let p = 0; p < n; p++) {
          const ok = p * TEXELS_KIT * 4;
          cab.instancia(p, kitsF[ok + 119] > 0.5 ? kitsF[ok + 119] - 1 : -1, esc[p], ossosF, p * NOSSOS * 12 + 4 * 12,
            kitsF[ok + 116], kitsF[ok + 117], kitsF[ok + 118], (itens[p].ocultar | 0) & 2);
          // a mola do cabelo (o rosto vivo: kit(35).xyz, já × o liga-desliga)
          cab.mola(p, kitsF[ok + 140], kitsF[ok + 141], kitsF[ok + 142]);
        }
        cab.terminar(n);
        tri += cab.triQuadro;
      }
    },
    definirSombras(ligadas) { for (const nv of niveis) nv.mesh.castShadow = ligadas; sombrasCab = ligadas; cab?.definirSombras(ligadas); },
    /** As amostras do contexto (o MSAA) e se ele tem WEBGL_multi_draw (o cabelo numa chamada só). */
    definirGL(o) { glCab = { ...glCab, ...o }; cab?.definirGL(o); },
    /**
     * O penteado e a cor de um jogador (render/cabelos-dados.js cabeloDoJogador) → {idx, r, g, b} (a cor linear) ou null.
     * j = {id, tecnico, arbitro, foto, look, tmId, peleIdx, corId}.
     */
    cabeloDe(j) {
      const c = cabeloDoJogador(j);
      const idx = c ? IDX_ESTILO[c.estilo] : null;
      if (idx == null) return null;
      _cor.set(c.cor);
      return { idx, r: _cor.r, g: _cor.g, b: _cor.b, estilo: c.estilo, origem: c.origem };
    },
    get versaoCabelos() { return versaoCab; },
    /** O cabelo: {pronto, erro, visiveis, triangulos, multiDraw, a2c, sombra}. */
    get cabelos() { return cab ? { pronto: true, erro: null, ...cab.estado } : { pronto: false, erro: cabErro }; },
    /** A malha dos cabelos (testes). */
    get malhaCabelos() { return cab?.malha ?? null; },
    /** As juntas DESENHADAS da pose po (a postura do desenho por cima: esqueleto.js postura), em out (NJ·3). */
    postura(po, v, peso, out, fis = null) { return E.postura(po, v, peso, out, fis); },
    /**
     * O índice dos rostos reais ({chave: {nome, pele, foto}}) e a pasta das texturas (edição pro). pastaDe(chave) → a pasta da
     * LIGA da chave (item 54: cada liga na sua, assets/rostos-reais/<liga>/; sem ela, todas em `base` — o br de antes).
     */
    definirRostos(indice, base, pastaDe = null) {
      rost.indice = indice; rost.base = base; rost.pastaDe = pastaDe;
      uniforms.uPisoRosto.value = PISO_ROSTO;
      rost.molde ??= fetch(new URL('../forma-molde.json', base)).then(r => (r.ok ? r.json() : null)).then(aplicarMolde).catch(() => null);
    },
    /** A pele (o tom da foto) do rosto real desta chave, ou null. */
    peleDe(chave) { return (chave && rost.indice?.[chave]?.pele) || null; },
    /** A pele da FOTO do jogador sem o rosto real (o look do TM com skinFoto: render/cabelos-dados.js peleDoLook), ou null. */
    peleDoLook,
    /** A camada do rosto real desta chave (0 = ainda não chegou ou não há; pede a carga na 1ª vez). */
    camadaDe(chave) {
      if (!chave || !rost.indice?.[chave]) return 0;
      const c = rost.camadas.get(chave);
      if (c != null) return c;
      if (!rost.pendentes.has(chave) && rost.prox < CAMADAS) {
        rost.pendentes.add(chave);
        const camada = rost.prox++;
        carregarRosto(chave, new URL(chave + '.webp', rost.pastaDe?.(chave) ?? rost.base).href, camada).catch(e => console.warn('rosto', chave, e));
      }
      return 0;
    },
    get versaoRostos() { return rost.versao; },
    /** A camada da máscara do logo desta URL (0 = ainda não chegou; pede a carga na 1ª vez). Versão de teste da pro. */
    logoDe(url) {
      if (!url) return 0;
      const c = logos.camadas.get(url);
      if (c != null) return c;
      if (!logos.pendentes.has(url) && logos.prox < CAM_LOGOS) {
        logos.pendentes.add(url);
        carregarLogo(url, logos.prox++).catch(e => console.warn('patrocínio', url, e));
      }
      return 0;
    },
    get versaoLogos() { return logos.versao; },
    get logos() { return { carregados: logos.camadas.size, pedidos: logos.pendentes.size }; },
    get rostos() {
      return { indice: !!rost.indice, carregados: rost.camadas.size, pedidos: rost.pendentes.size, formas: rost.formas ?? 0, vertices: formas.n,
        bytesFormas: formas.dados ? formas.dados.byteLength : 0, detalhes: rost.detalhes, ladoCabeca: LADO_R, ladoRosto: LADO_D,
        bytesRostos: rost.dados ? rost.dados.byteLength + rost.dadosD.byteLength : 0, piso: uniforms.uPisoRosto.value,
        retangulo: uniforms.uRostoRet.value.toArray() };
    },
    definirCabeca(tex) { uniforms.tCabeca.value = tex; },
    /** O rosto vivo: {ligado, anatomia, ativos (com as molas no último quadro), assentados, msPorQuadro, jogadores}. */
    get vivo() {
      if (!vivo) return { ligado: false, anatomia: !!anat };
      const e = vivo.estado;
      return { ligado: true, anatomia: true, ativos: e.ativos, assentados: e.assentados, jogadores: e.jogadores, quadros: quadrosVivo,
        msPorQuadro: quadrosVivo ? msVivo / quadrosVivo : 0, ms: msVivo, fechar: anat.fechar,
        // a memória de vídeo a mais: os pesos (aVivo e aOlho, 8 bytes por vértice das 4 LODs) e os 4 texels do kit por vaga
        bytes: corpo.lods.reduce((a, l) => a + (l.partes.corpo.nv + l.partes.cabeca.nv) * 8, 0) + CAP * 4 * 16 };
    },
    /** O estado do rosto vivo de um id (testes: rosto-vivo.js estadoDe) e a saída dele no último quadro (16 floats) ou null. */
    vivoDe(id, itens) {
      if (!vivo) return null;
      const p = itens ? itens.findIndex(it => it.chave === id) : -1;
      return { estado: vivo.estadoDe(id), saida: p >= 0 ? Array.from(kitsF.subarray(p * TEXELS_KIT * 4 + 128, p * TEXELS_KIT * 4 + 144)) : null };
    },
    /** O contato da cabeça com a bola no desenho (item 49): {aplicados, maior (m)}. */
    get contato() { return { ...contato.estado }; },
    /** A pele dos closes (Etapa 5.4): {ligada, lut, relevo (as texturas prontas), ms e fatias da montagem, a maior fatia, bytes}. */
    get pele() { return estadoPele(); },
    /** Testes e folhas: liga ou desliga a luz e o relevo da pele no mesmo quadro (as texturas ficam). */
    definirPele,
    /** Testes e folhas: {id: {piscar, boca, olhar: [yaw, pitch], cabelo: [x, y, z], tecido, labio}} por cima da física; null tira. */
    forcarVivo(mapa) {
      vivo?.forcar(mapa);
      suorForcado = mapa ? new Map(Object.entries(mapa).filter(([, v]) => v && v.suor != null).map(([k, v]) => [+k, v.suor])) : null;
    },
    dispose() {
      for (const nv of niveis) { cena.remove(nv.mesh); nv.geo.dispose(); }
      mat.dispose(); matSombra.dispose(); texOssos?.dispose(); texKits?.dispose(); cab?.dispose();
      pele.morta = true; for (const t of pele.texs) t.dispose();
    },
  };
}

/** Atlas dos dígitos 0–9 (canvas; fonte condensada e grossa, como a das camisas). */
function atlasDigitos() {
  const W = 64, H = 96;
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!cv) return null;
  cv.width = W * 10; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${H * 0.92}px "Barlow Condensed", "Arial Narrow", "Roboto Condensed", Impact, sans-serif`;
  for (let d = 0; d < 10; d++) {
    g.save(); g.translate(W * d + W / 2, H / 2 + 2); g.scale(0.82, 1); g.fillText(String(d), 0, 0); g.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
