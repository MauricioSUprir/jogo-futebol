// O que o 1º quadro precisa da sombra do estádio (item 46; a conta da máscara mora no sombra-estadio.js, que só chega DEPOIS do pronto —
// item 152): o sol do dia, as medidas da máscara, a máscara vazia, a leitura (a mesma do shader) e o GLSL que o
// render/sombra-estadio-gpu.js injeta nos materiais. PURO: sem three.js nem DOM. O sombra-estadio.js reexporta tudo daqui.

/** O sol do DIA (a direção para o sol, não normalizada): render/cena.js HORAS.dia.solDir lê daqui; as plantas (luzDoSol das
 *  cadeiras) têm a mesma (o teste-sombra-estadio confere). */
export const SOL_DIA = Object.freeze([-0.42, 0.74, 0.52]);

/**
 * A máscara: `caixa` = [x0, z0, x1, z1] (m) do chão que ela cobre (o fundo do estádio até a frente das arquibancadas de
 * qualquer família: a pista vai até |x| ~89; fora dela, sol), `passo` = o texel (m), `fino` = a célula da grade de onde sai a
 * distância (m), `faixa` = a distância (m) que cabe nos 8 bits (±), `penumbra` = a largura da borda (m: a do disco do sol a ~40
 * m da borda), `fatias` = as fatias da volta (as plantas curvas: a cobertura e as arquibancadas), `perfil` = os trechos do perfil
 * das arquibancadas por fatia.
 */
export const SOMBRA_ESTADIO = Object.freeze({
  caixa: Object.freeze([-96, -72, 96, 72]), passo: 0.5, fino: 0.25, faixa: 3, penumbra: 0.4, fatias: 360, perfil: 8, lote: 250,
  bloco: 128,
});

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

/** k = −(sx, sz)/sy do sol `sol`: o chão tocado pelo raio que passa por (x, y, z) é (x + y·k[0], z + y·k[1]). */
export function deslocamentoSol(sol = SOL_DIA) {
  return [-sol[0] / sol[1], -sol[2] / sol[1]];
}

/** A máscara VAZIA (tudo ao sol): 1 × 1, o valor máximo. A de antes de o estádio chegar e a da noite. */
export function mascaraVazia() {
  const [X0, Z0, X1, Z1] = SOMBRA_ESTADIO.caixa;
  return { nx: 1, nz: 1, x0: X0, z0: Z0, passo: X1 - X0, passoZ: Z1 - Z0, faixa: SOMBRA_ESTADIO.faixa, penumbra: SOMBRA_ESTADIO.penumbra, k: deslocamentoSol(), dados: new Uint8Array([255]), npecas: 0, sombra: 0 };
}

// ------------------------------------------------------------------ a leitura (a MESMA do shader)

/** Os uniforms da máscara: uSombraCaixa = (x0, z0, 1/largura, 1/profundidade), uSombraK = k, uSombraFaixa, uSombraBorda (a
 *  meia penumbra). */
export function uniformsDaMascara(m) {
  const lx = m.nx * m.passo, lz = m.nz * (m.passoZ ?? m.passo);
  return { caixa: [m.x0, m.z0, 1 / lx, 1 / lz], k: [...m.k], faixa: m.faixa, borda: m.penumbra / 2 };
}

/** A distância com sinal (m) lida na máscara no chão (x, z): a filtragem BILINEAR do texel (o LinearFilter, borda presa) e a
 *  decodificação — o que a GPU faz no SOMBRA_GLSL_F. Fora da caixa, +faixa (sol). */
export function distanciaNoChao(m, x, z) {
  const U = uniformsDaMascara(m);
  const u = (x - U.caixa[0]) * U.caixa[2], v = (z - U.caixa[1]) * U.caixa[3];
  if (u < 0 || u > 1 || v < 0 || v > 1) return m.faixa;
  const fx = u * m.nx - 0.5, fz = v * m.nz - 0.5;
  const i0 = Math.floor(fx), j0 = Math.floor(fz), ax = fx - i0, az = fz - j0;
  const T = (i, j) => m.dados[clamp(j, 0, m.nz - 1) * m.nx + clamp(i, 0, m.nx - 1)] / 255;
  const t = lerp(lerp(T(i0, j0), T(i0 + 1, j0), ax), lerp(T(i0, j0 + 1), T(i0 + 1, j0 + 1), ax), az);
  return (t - 0.5) * 2 * m.faixa;
}

/** O sol no chão (x, z): 0 na sombra, 1 ao sol, a borda pela smoothstep de ±(meia penumbra + w) — w = a pegada do pixel (m;
 *  o fwidth do shader, 0 aqui por padrão). A conta do sombraSol do SOMBRA_GLSL_F. */
export function solNoChao(m, x, z, w = 0) {
  const d = distanciaNoChao(m, x, z), e = m.penumbra / 2 + w;
  const t = clamp((d + e) / (2 * e), 0, 1);
  return t * t * (3 - 2 * t);
}

/** O sol no ponto (x, y, z) perto do chão (abaixo do que faz sombra): o chão tocado pelo raio do sol que passa por ele. */
export function solEm(m, x, y, z, w = 0) {
  return solNoChao(m, x + y * m.k[0], z + y * m.k[1], w);
}

// ------------------------------------------------------------------ o GLSL (o render/sombra-estadio-gpu.js injeta)

/** Vertex: as declarações (depois do #include <common>). Com SOMBRA_SO_CHAO (o piso das plantas, na malha das
 *  arquibancadas: a pista, o piso em volta, a faixa azul) o fator só vale abaixo dessa altura do mundo (m). */
export const SOMBRA_GLSL_V_DECL = `
uniform vec2 uSombraK;
varying vec2 vSombraChao;
#ifdef SOMBRA_SO_CHAO
varying float vSombraY;
#endif`;
/** Vertex: o chão tocado pelo raio do sol (depois do #include <project_vertex>: a posição do mundo com a instância e o lote,
 *  a mesma conta do project_vertex do three). */
export const SOMBRA_GLSL_V = `
{
  vec4 sombraP = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    sombraP = batchingMatrix * sombraP;
  #endif
  #ifdef USE_INSTANCING
    sombraP = instanceMatrix * sombraP;
  #endif
  sombraP = modelMatrix * sombraP;
  vSombraChao = sombraP.xz + sombraP.y * uSombraK;
  #ifdef SOMBRA_SO_CHAO
    vSombraY = sombraP.y;
  #endif
}`;
/** Fragment: as declarações e a leitura (depois do #include <common>). Sem derivada nas funções: a pegada vem pronta. */
export const SOMBRA_GLSL_F_DECL = `
uniform sampler2D uSombraMapa;
uniform vec4 uSombraCaixa;
uniform float uSombraFaixa;
uniform float uSombraBorda;
uniform float uSombraForca;
varying vec2 vSombraChao;
#ifdef SOMBRA_SO_CHAO
varying float vSombraY;
#endif
float sombraSol(vec2 g, float w) {
  vec2 uv = (g - uSombraCaixa.xy) * uSombraCaixa.zw;
  float d = (textureLod(uSombraMapa, uv, 0.0).r - 0.5) * 2.0 * uSombraFaixa;
  vec2 dentro = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  float e = uSombraBorda + w;
  float s = smoothstep(-e, e, d);
  return mix(1.0, s, uSombraForca * dentro.x * dentro.y);
}`;
/** Fragment, no TOPO do main (antes do 1º desvio e do discard do recorte): a pegada do pixel no chão e o fator do sol. */
export const SOMBRA_GLSL_F_TOPO = `
vec2 sombraFw = fwidth( vSombraChao );
float sombraFator = sombraSol( vSombraChao, 0.5 * max( sombraFw.x, sombraFw.y ) );
#ifdef SOMBRA_SO_CHAO
  sombraFator = mix( sombraFator, 1.0, step( SOMBRA_SO_CHAO, vSombraY ) );
#endif`;
/** Fragment: o fator só na luz direta do SOL — a luz de índice 0 (no laço das direcionais de lights_fragment_begin; o three
 *  põe primeiro a que faz sombra e, sem sombra, a ordem da cena: a do sol vem antes da `extra`). */
export const SOMBRA_GLSL_LUZ = `getDirectionalLightInfo( directionalLight, directLight );
		directLight.color *= ( UNROLLED_LOOP_INDEX == 0 ) ? sombraFator : 1.0;`;
/** O trecho do lights_fragment_begin do three r170 onde o fator entra (a troca avisa quando não acha). */
export const SOMBRA_TRECHO_LUZ = 'getDirectionalLightInfo( directionalLight, directLight );';
/** A altura (m do mundo) abaixo da qual vale o fator com `soChao` (o piso das plantas está a 0,012–0,03 m; a 1ª fileira a ≥ 1 m). */
export const SOMBRA_SO_CHAO = 0.25;

/**
 * As TROCAS no texto do shader do three (o onBeforeCompile vê os #include fechados) para um material receber a sombra do
 * estádio: {vertex, fragment} = listas de [de, para] (a 1ª ocorrência de cada `de`, em ordem, como o aplicarTrocas de
 * render/gramado-shader.js). `luzes` = o texto do THREE.ShaderChunk.lights_fragment_begin (o include sai aberto, com o fator
 * na luz do sol). `soChao`: o define do piso das plantas.
 */
export function trocasSombra(luzes, { soChao = false } = {}) {
  const def = soChao ? `\n#define SOMBRA_SO_CHAO ${SOMBRA_SO_CHAO.toFixed(2)}` : '';
  return {
    vertex: [
      ['#include <common>', '#include <common>' + def + SOMBRA_GLSL_V_DECL],
      ['#include <project_vertex>', '#include <project_vertex>' + SOMBRA_GLSL_V],
    ],
    fragment: [
      ['#include <common>', '#include <common>' + def + SOMBRA_GLSL_F_DECL],
      ['#include <clipping_planes_fragment>', SOMBRA_GLSL_F_TOPO + '\n#include <clipping_planes_fragment>'],
      ['#include <lights_fragment_begin>', luzes.includes(SOMBRA_TRECHO_LUZ) ? luzes.replace(SOMBRA_TRECHO_LUZ, () => SOMBRA_GLSL_LUZ) : '#include <lights_fragment_begin>'],
    ],
  };
}
