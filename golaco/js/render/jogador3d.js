// Manequim provisório (o modelo humano realista é a Etapa 5), desenhado a partir das juntas
// da animação pura (anim.js). Cada SEGMENTO vira uma cápsula afunilada entre as juntas A e B,
// e TODAS as cápsulas de TODOS os jogadores saem num único InstancedMesh (1 draw call + 1 na
// sombra): o afunilamento, o comprimento e o achatamento vêm de atributos por instância e são
// aplicados no vertex shader; as cores (camisa, pele, detalhes verdes) e os padrões (manga,
// gola, listras, meião, sola) são resolvidos no fragment shader. Cabeça e cabelo: mais dois
// InstancedMesh. Indicador do jogador controlado: anel com seta no chão + seta acima da cabeça;
// o "próximo da troca" ganha um anel menor e discreto. Qualquer número de jogadores dos dois
// times (a capacidade cresce sozinha). Goleiro (posicao 'GOL') com uniforme próprio, manga
// comprida e luvas.
import * as THREE from 'three';
import { SEGMENTOS, RAIO_CABECA, J, NJ, FORMA_SEG, FORMA_SEG_GOL, CABECA_ESCALA, CABELO_ESCALA, CABELO_DESLOCA } from '../anim.js';
import { NJX, JX, temCabeca } from '../pose-estendida.js';
import { texMancha, texIndicador, texIndicadorPressao } from './texturas.js';
import { poseManequim } from './apoio-mao.js';
import { comSombraEstadio } from './sombra-estadio-gpu.js';

const NSEG = SEGMENTOS.length;

// Uniformes (cores) por time e função. Tudo fictício.
// Time 0 (GOLAÇO): preto com detalhes verdes; goleiro verde-limão com preto.
// Time 1 (visitante): branco/cinza com detalhes pretos; goleiro laranja escuro com cinza.
// Na partida (Etapa 3) o uniforme vem do elenco (ELENCOS[id].uniforme = {linha, goleiro}, chaves
// destes KITS): a lista do desenho traz `kit`; sem ele (treino), vale o do time.
export const KITS = {
  linha0: { camisa: '#15191b', calcao: '#0e1112', meiao: '#15191b', chuteira: '#19e07a', acento: '#19e07a', sola: '#0b0d0e', luva: '#19e07a' },
  goleiro0: { camisa: '#b8f02e', calcao: '#101314', meiao: '#b8f02e', chuteira: '#101314', acento: '#101314', sola: '#0b0d0e', luva: '#101314' },
  linha1: { camisa: '#e9ecee', calcao: '#b9bfc4', meiao: '#e9ecee', chuteira: '#15191b', acento: '#15191b', sola: '#d5d9dc', luva: '#15191b' },
  goleiro1: { camisa: '#c4561c', calcao: '#4b5257', meiao: '#c4561c', chuteira: '#2a2e31', acento: '#8f979c', sola: '#1d2023', luva: '#8f979c' },
  // árbitros (pré-jogo): azul-royal com calção preto — não confunde com o preto/verde do mandante, o branco do
  // visitante, o lima do goleiro 0 nem o laranja do goleiro 1
  arbitro: { camisa: '#2459d6', calcao: '#0e1112', meiao: '#0e1112', chuteira: '#0e1112', acento: '#e9ecee', sola: '#0b0d0e', luva: '#2459d6' },
  // treinadores (12/10; fictícios): o do Golaço FC de terno grafite com a gola da camisa branca; o do Ventania FC de
  // agasalho cinza-chumbo com faixas brancas e tênis branco. 7 dos 8 uniformes que a chave de cor aceita
  tecnico0: { camisa: '#2b3034', calcao: '#23272a', meiao: '#23272a', chuteira: '#0e1112', acento: '#e9ecee', sola: '#0b0d0e', luva: '#2b3034' },
  tecnico1: { camisa: '#3a4046', calcao: '#2a2f33', meiao: '#2a2f33', chuteira: '#e9ecee', acento: '#e9ecee', sola: '#d5d9dc', luva: '#3a4046' },
};
// Pele e cabelo variam por jogador (sorteio fixo pelo id): elenco com cara de elenco.
const PELES = ['#f0c8a4', '#e3b088', '#c99067', '#b9825c', '#a06a46', '#8d5d3f', '#6e452c', '#5a3824'];
const CABELOS = ['#16100c', '#1c1410', '#2a1e16', '#3b2a1c', '#5a3f26', '#7a5532', '#a07a48', '#0e0d0c'];
function sorteio(id, s) {
  let h = Math.imul((id | 0) + 0x9e37, 0x85ebca6b) ^ Math.imul(s, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

// Padrões (ver o fragment shader). 2 = antebraço do goleiro (manga comprida e luva).
const P = { liso: 0, manga: 1, luva: 2, tronco: 3, gola: 4, coxa: 5, meiao: 6, chuteira: 7 };
// padrão da camisa (uniformes do Total Match; identidade.js PADROES): somado ao iPad do tronco e da gola
const PADRAO_FRAC = { plain: 0, stripes: 0.1, halves: 0.2, sash: 0.3, hoops: 0.4 };

function nomeJ(i) { return Object.keys(J).find(k => J[k] === i) ?? ''; }

/** Estilo de cada segmento pelo nome das juntas (robusto a mudanças na ordem de SEGMENTOS). */
function estilo(seg) {
  const a = nomeJ(seg[0]), b = nomeJ(seg[1]), parte = seg[4];
  const tem = (x, y) => (a === x && b === y) || (a === y && b === x);
  // (os raios e o achatamento frente–trás de cada segmento moram no anim.js FORMA_SEG: a simulação confere a bola no corpo
  // desenhado do goleiro pela mesma forma — quadril e pelve mais enxutos que os de SEGMENTOS, sem o "volume" de fralda)
  // (a 3ª cor do calção e do meião — a listra da coxa e a faixa abaixo do joelho — é `acentoCalcao`, que cai no `acento` do
  // uniforme quando falta: os de sempre não mudam; o kit misto da troca de camisa a leva do dono do calção, não da camisa)
  if (tem('pelve', 'lombar')) return { pad: P.liso, c: ['calcao', 'pele', 'acentoCalcao'], sup: false };
  if (tem('lombar', 'peito')) return { pad: P.tronco, c: ['camisa', 'pele', 'acento'], sup: true };
  if (tem('peito', 'pescoco')) return { pad: P.gola, c: ['camisa', 'pele', 'acento'], sup: true };
  if (tem('ombroE', 'ombroD')) return { pad: P.liso, c: ['camisa', 'pele', 'acento'], sup: true };
  // manga: a cor da manga do uniforme (`manga`; os uniformes sem ela caem na camisa em escreverCores)
  if (/^ombro/.test(a) && /^cotovelo/.test(b)) return { pad: P.manga, c: ['manga', 'pele', 'acento'], sup: true };
  if (tem('quadrilE', 'quadrilD')) return { pad: P.liso, c: ['calcao', 'pele', 'acentoCalcao'], sup: false };
  if (/^quadril/.test(a) && /^joelho/.test(b)) return { pad: P.coxa, c: ['calcao', 'pele', 'acentoCalcao'], sup: false };
  if (/^joelho/.test(a) && /^tornozelo/.test(b)) return { pad: P.meiao, c: ['meiao', 'pele', 'acentoCalcao'], sup: false };
  if (/^tornozelo/.test(a) && /^ponta/.test(b)) return { pad: P.chuteira, c: ['chuteira', 'pele', 'sola'], sup: false };
  const sup = !/quadril|joelho|tornozelo|ponta|pelve/.test(a + b);
  return { pad: P.liso, c: [parte, 'pele', 'acento'], sup };
}
const comForma = (e, f) => ({ ...e, achata: f.achata, r: [f.rA, f.rB] });
const ESTILOS = SEGMENTOS.map((sg, i) => comForma(estilo(sg), FORMA_SEG[i]));
/** Goleiro: manga comprida (braço inteiro na cor da camisa) e luva na mão. */
function estiloGoleiro(seg, base) {
  const a = nomeJ(seg[0]), b = nomeJ(seg[1]);
  if (/^ombro/.test(a) && /^cotovelo/.test(b)) return { ...base, pad: P.liso, c: ['camisa', 'pele', 'acento'] };
  if (/^cotovelo/.test(a) && /^mao/.test(b)) return { ...base, pad: P.luva, c: ['camisa', 'luva', 'acento'] };
  return base;
}
const ESTILOS_GOL = SEGMENTOS.map((sg, i) => comForma(estiloGoleiro(sg, ESTILOS[i]), FORMA_SEG_GOL[i]));
/**
 * Treinador (com os padrões que já existem, sem shader novo): o tronco liso (sem as listras do uniforme) com a gola na cor
 * de acento (a gola branca da camisa sob o paletó; a do agasalho), o braço inteiro na cor do paletó/agasalho e o antebraço
 * no padrão da luva com a mão de pele (a manga até o punho, o punho na cor de acento), a coxa, a canela e o meião lisos
 * na cor da calça.
 */
function estiloTecnico(seg, base) {
  const a = nomeJ(seg[0]), b = nomeJ(seg[1]);
  if (/^ombro/.test(a) && /^cotovelo/.test(b)) return { ...base, pad: P.liso, c: ['camisa', 'pele', 'acento'] };
  if (/^cotovelo/.test(a) && /^mao/.test(b)) return { ...base, pad: P.luva, c: ['camisa', 'pele', 'acento'] };
  if (base.pad === P.tronco) return { ...base, pad: P.liso };
  if (/^quadril/.test(a) && /^joelho/.test(b)) return { ...base, pad: P.liso, c: ['calcao', 'pele', 'acento'] };
  if (/^joelho/.test(a) && /^tornozelo/.test(b)) return { ...base, pad: P.liso, c: ['calcao', 'pele', 'acento'] };
  return base;
}
const ESTILOS_TECNICO = SEGMENTOS.map((sg, i) => estiloTecnico(sg, ESTILOS[i]));
const estilosDe = jg => (jg.tecnico ? ESTILOS_TECNICO : jg.goleiro ? ESTILOS_GOL : ESTILOS);
// a MÃO DE APOIO no chão (item 77, render/apoio-mao.js poseManequim): no manequim a junta `mao` é a ponta da mão — ela
// desce até o raio da cápsula da mão e o cotovelo sai da IK com os mesmos comprimentos. Só no desenho (a pose da lista não
// muda); fora do carrinho deitado (o peso 0) a pose é a de sempre, sem cópia
const S_ANTEBRACO = [[J.cotoveloE, J.maoE], [J.cotoveloD, J.maoD]].map(([a, b]) => SEGMENTOS.findIndex(s => s[0] === a && s[1] === b));
const _poseApoio = new Float32Array(NJX * 3);
// (a pose curta, as 19 de uma cena: os pontos em NaN)
const poseDoManequim = (pose, est, out = _poseApoio) => {
  const r = poseManequim(pose, est[S_ANTEBRACO[0]].r[1], est[S_ANTEBRACO[1]].r[1], out);
  if (r === out && pose.length < out.length) out.fill(NaN, pose.length);
  return r;
};
// `ocultar` (1ª pessoa do replay: o autor não pode se ver por dentro): bit1 (2) = cabeça e cabelo com escala 0; bit2 (4) =
// as cápsulas do pescoço, do peito, da lombar, dos ombros e dos braços com raio e comprimento 0. Ficam a pelve e as pernas.
export const OCULTA = { cabeca: 2, tronco: 4 };
const OCULTA_TRONCO = new Uint8Array(NSEG);
SEGMENTOS.forEach((sg, i) => {
  const a = nomeJ(sg[0]), b = nomeJ(sg[1]), nomes = a + ' ' + b;
  if (/pescoco|peito|ombro|cotovelo|mao|cabeca/.test(nomes) || (a === 'lombar' && b === 'peito')) OCULTA_TRONCO[i] = 1;
});

/** Cápsula unitária: anéis do cilindro (aAnel = 1) + calotas; aFim = 0 no lado A, 1 no B. */
function geoCapsula(nr, nc) {
  const linhas = [];
  for (let i = 0; i <= nc; i++) { const f = (i / nc) * Math.PI / 2; linhas.push({ y: -Math.cos(f), r: Math.sin(f), fim: 0, anel: 0 }); }
  linhas.push({ y: 0, r: 1, fim: 0, anel: 1 });
  linhas.push({ y: 0, r: 1, fim: 1, anel: 1 });
  for (let i = nc; i >= 0; i--) { const f = (i / nc) * Math.PI / 2; linhas.push({ y: Math.cos(f), r: Math.sin(f), fim: 1, anel: 0 }); }
  const pos = [], nrm = [], fim = [], anel = [], idx = [];
  for (const l of linhas) {
    for (let k = 0; k <= nr; k++) {
      const t = (k / nr) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      pos.push(c * l.r, l.y, s * l.r);
      if (l.anel) nrm.push(c, 0, s); else nrm.push(c * l.r, l.y, s * l.r);
      fim.push(l.fim); anel.push(l.anel);
    }
  }
  const W = nr + 1;
  for (let i = 0; i < linhas.length - 1; i++) {
    for (let k = 0; k < nr; k++) {
      const a = i * W + k, b = (i + 1) * W + k, c = a + 1, d = b + 1;
      idx.push(a, b, c, c, b, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aFim', new THREE.Float32BufferAttribute(fim, 1));
  g.setAttribute('aAnel', new THREE.Float32BufferAttribute(anel, 1));
  g.setIndex(idx);
  return g;
}

const DECL_V = `
attribute float aFim;
attribute float aAnel;
attribute vec4 iDim;   // raio A, raio B, comprimento, achatamento (frente–trás)
attribute vec3 iC1;
attribute vec3 iC2;
attribute vec3 iC3;
attribute float iPad;
varying vec3 vC1;
varying vec3 vC2;
varying vec3 vC3;
varying float vPad;
varying float vT;
varying vec2 vLocal;
`;
const CORPO_V = `
float _r = mix(iDim.x, iDim.y, aFim);
float _len = max(iDim.z, 1e-3);
vec3 transformed = vec3(position.x * _r, aFim * iDim.z + position.y * _r, position.z * _r * iDim.w);
vT = (aFim * iDim.z + position.y * _r) / _len;
vLocal = position.xz;
vC1 = iC1; vC2 = iC2; vC3 = iC3; vPad = iPad;
`;

function materialSegmentos() {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0 });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + DECL_V)
      .replace('#include <beginnormal_vertex>', `
        vec3 objectNormal = normalize(vec3(normal.x,
          normal.y + aAnel * (iDim.x - iDim.y) / max(iDim.z, 1e-3),
          normal.z / max(iDim.w, 0.2)));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace('#include <begin_vertex>', CORPO_V);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vC1;
        varying vec3 vC2;
        varying vec3 vC3;
        varying float vPad;
        varying float vT;
        varying vec2 vLocal;
        float faixa(float t, float a, float w) { return smoothstep(a - w, a + w, t); }
        // padrões dos uniformes do Total Match (iPad do tronco/gola: +0.1 listras verticais, +0.2 metades, +0.3 faixa
        // diagonal, +0.4 aros); 1 = a 2ª cor. L = (lado, frente) na seção da cápsula; t ao longo do segmento
        float padraoCamisa(float q, vec2 L, float t, bool tronco) {
          float sl = clamp(L.x / max(length(L), 1e-3), -1.0, 1.0);
          if (q < 0.15) {
            float x = asin(sl) * 1.5915;           // 5 pares de listras de um lado ao outro do peito
            float tri = abs(fract(x) - 0.5);
            float aa = fwidth(x) * 0.75 + 0.02;
            return smoothstep(0.25 - aa, 0.25 + aa, tri);
          } else if (q < 0.25) {
            float aa = fwidth(sl) + 0.02;
            return smoothstep(-aa, aa, sl);
          } else if (q < 0.35) {
            float d = sl * 0.9 + (t - 0.5) * (tronco ? 1.2 : 0.35) - (tronco ? 0.0 : 0.55);
            float aa = fwidth(d) + 0.02;
            return 1.0 - smoothstep(0.22 - aa, 0.22 + aa, abs(d));
          }
          if (!tronco) return 0.0;
          float x = t * 2.6;
          float tri = abs(fract(x) - 0.5);
          float aa = fwidth(x) * 0.75 + 0.02;
          return smoothstep(0.25 - aa, 0.25 + aa, tri);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 cor = vC1;
          float t = vT;
          float w = fwidth(t) * 0.75 + 0.004;
          // lado = |cos| do ângulo em volta do eixo (1 = bem do lado): medido pelo ângulo e não
          // pela posição, para a listra não "rasgar" nas calotas (lá o raio diminui)
          float lado = abs(vLocal.x) / max(length(vLocal), 1e-3);
          float wl = fwidth(lado) * 0.75 + 0.01;
          // só no trecho cilíndrico (0 < t < 1): nas calotas a listra some com suavidade
          float meio = faixa(t, 0.03, w) * (1.0 - faixa(t, 0.97, w));
          float p = vPad;
          if (p > 0.5 && p < 1.5) {            // manga curta: camisa, punho verde, braço
            cor = mix(cor, vC3, faixa(t, 0.54, w));
            cor = mix(cor, vC2, faixa(t, 0.63, w));
          } else if (p > 1.5 && p < 2.5) {     // goleiro: manga comprida, punho e luva
            cor = mix(cor, vC3, faixa(t, 0.66, w));
            cor = mix(cor, vC2, faixa(t, 0.74, w));
          } else if (p > 2.5 && p < 3.5) {     // tronco: listras laterais (liso) ou o padrão do uniforme (2ª cor)
            float q = p - 3.0;
            if (q < 0.05) cor = mix(cor, vC3, faixa(lado, 0.94, wl) * meio);
            else cor = mix(cor, vC3, padraoCamisa(q, vLocal, t, true));
          } else if (p > 3.5 && p < 4.5) {     // gola e pescoço
            float q = p - 4.0;
            if (q > 0.05) cor = mix(cor, vC3, padraoCamisa(q, vLocal, t, false) * (1.0 - faixa(t, 0.6, w)));
            cor = mix(cor, vC3, faixa(t, 0.62, w));
            cor = mix(cor, vC2, faixa(t, 0.78, w));
          } else if (p > 4.5 && p < 5.5) {     // coxa: calção com listra, depois a pele
            cor = mix(cor, vC3, faixa(lado, 0.95, wl) * faixa(t, 0.03, w) * (1.0 - faixa(t, 0.5, w)));
            cor = mix(cor, vC2, faixa(t, 0.5, w));
          } else if (p > 5.5 && p < 6.5) {     // meião: joelho, faixa verde, meião
            cor = mix(vC2, vC3, faixa(t, 0.06, w));
            cor = mix(cor, vC1, faixa(t, 0.17, w));
          } else if (p > 6.5) {                // chuteira: sola
            cor = mix(cor, vC3, 1.0 - faixa(vLocal.y, -0.35, 0.08));
          }
          diffuseColor.rgb = cor;
        }`);
  };
  mat.customProgramCacheKey = () => 'manequim-v4';
  return mat;
}

function materialSombraSegmentos() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + DECL_V)
      .replace('#include <begin_vertex>', CORPO_V);
  };
  mat.customProgramCacheKey = () => 'manequim-sombra-v1';
  return mat;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();

// Corpo humano (Etapa 5, ?corpo=humano): render/humano3d.js sob demanda; até chegar (e se falhar), o manequim desenha.
// Linha do uniforme na textura do humano: 20 texels RGBA por boneco (ver humano3d.js COR_F).
const TIPO_PADRAO = { plain: 0, liso: 0, stripes: 1, listras_verticais: 1, hoops: 2, listras_horizontais: 2, sash: 3, faixa_diagonal: 3, band: 4, faixa_horizontal_peito: 4, halves: 5, metades: 5 };
const TETO_TRI = { baixa: 3e4, media: 6e4, alta: 1.2e5 };

export function criarJogadores3D(cena, qualidade, opc = {}) {
  const alta = qualidade === 'alta';
  const geo = geoCapsula(alta ? 14 : 9, alta ? 4 : 2);
  const geoCab = new THREE.SphereGeometry(1, alta ? 24 : 14, alta ? 16 : 10);
  const geoCabelo = new THREE.SphereGeometry(1, alta ? 20 : 12, alta ? 8 : 5, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const gm = new THREE.PlaneGeometry(1, 1);
  gm.rotateX(-Math.PI / 2);
  // (a sombra do estádio, item 46: quem está na sombra da cobertura perde a luz direta do sol — a sombra dele no chão, o mapa de
  // sombra do cena.js, não escurece de novo: as duas multiplicam a mesma luz)
  const matSeg = comSombraEstadio(materialSegmentos());
  const matSegSombra = materialSombraSegmentos();
  const matCab = comSombraEstadio(new THREE.MeshStandardMaterial({ roughness: 0.6 }));
  const matCabelo = comSombraEstadio(new THREE.MeshStandardMaterial({ roughness: 0.9 }));
  const matMancha = new THREE.MeshBasicMaterial({
    map: texMancha(), color: 0x000000, transparent: true, depthWrite: false, opacity: 0.5,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
  });
  let sombras = true;

  // Instâncias para `cap` jogadores (recriadas maiores se entrar mais gente).
  let cap = 0, segs, cabecas, cabelos, manchas, aDim, aC1, aC2, aC3, aPad;
  function montar(n) {
    if (segs) {
      for (const im of [segs, cabecas, cabelos, manchas]) { cena.remove(im); im.dispose(); }
      segs.geometry.dispose();
    }
    cap = n;
    const ni = cap * NSEG;
    const ig = new THREE.InstancedBufferGeometry();
    ig.index = geo.index;
    for (const k of Object.keys(geo.attributes)) ig.setAttribute(k, geo.attributes[k]);
    aDim = new THREE.InstancedBufferAttribute(new Float32Array(ni * 4), 4);
    aC1 = new THREE.InstancedBufferAttribute(new Float32Array(ni * 3), 3);
    aC2 = new THREE.InstancedBufferAttribute(new Float32Array(ni * 3), 3);
    aC3 = new THREE.InstancedBufferAttribute(new Float32Array(ni * 3), 3);
    aPad = new THREE.InstancedBufferAttribute(new Float32Array(ni), 1);
    aDim.setUsage(THREE.DynamicDrawUsage);
    ig.setAttribute('iDim', aDim);
    ig.setAttribute('iC1', aC1);
    ig.setAttribute('iC2', aC2);
    ig.setAttribute('iC3', aC3);
    ig.setAttribute('iPad', aPad);
    segs = new THREE.InstancedMesh(ig, matSeg, ni);
    segs.customDepthMaterial = matSegSombra;
    segs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    segs.frustumCulled = false;
    segs.count = 0;
    segs.name = 'jogadores-segmentos';
    cena.add(segs);
    // cabeça e cabelo
    cabecas = new THREE.InstancedMesh(geoCab, matCab, cap);
    cabelos = new THREE.InstancedMesh(geoCabelo, matCabelo, cap);
    for (const im of [cabecas, cabelos]) {
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.count = 0;
      cena.add(im);
    }
    cabecas.name = 'jogadores-cabecas';
    cabelos.name = 'jogadores-cabelos';
    // sombra de contato (mancha) sob cada jogador
    manchas = new THREE.InstancedMesh(gm, matMancha, cap);
    manchas.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    manchas.frustumCulled = false;
    manchas.count = 0;
    manchas.renderOrder = 3;
    manchas.name = 'jogadores-manchas';
    cena.add(manchas);
    segs.castShadow = cabecas.castShadow = cabelos.castShadow = sombras;
    vagaDe.clear();
  }

  // indicador do jogador controlado: anel no chão e o triângulo acima da cabeça. A seta no chão saiu (tela limpa,
  // 11/10: o rumo se lê pelo corpo, como no EA FC; uma chamada de desenho a menos)
  const verde = 0x19e07a;
  const anelGeo = new THREE.RingGeometry(0.46, 0.56, 48);
  const anelTodo = new THREE.Group();
  const matAnel = new THREE.MeshBasicMaterial({
    color: verde, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  });
  const anel = new THREE.Mesh(anelGeo, matAnel);
  anel.rotation.x = -Math.PI / 2;
  anelTodo.add(anel);
  anel.renderOrder = 4;
  anelTodo.visible = false;
  anelTodo.name = 'indicador';
  cena.add(anelTodo);
  const marca = new THREE.Sprite(new THREE.SpriteMaterial({ map: texIndicador(), depthWrite: false, transparent: true }));
  marca.visible = false;
  marca.renderOrder = 5;
  cena.add(marca);
  // companheiro chamado pelo PRESSÃO (pedido do dono, 11/10: "o botão de pressão não funciona" — nada na tela mostrava
  // quem ia): setas âmbar acima da cabeça, sem texto
  const marcaPressao = new THREE.Sprite(new THREE.SpriteMaterial({ map: texIndicadorPressao(), depthWrite: false, transparent: true }));
  marcaPressao.visible = false;
  marcaPressao.renderOrder = 5;
  marcaPressao.name = 'indicador-pressao';
  cena.add(marcaPressao);
  // Regra 12.3 (pedido do dono, 11/10): nos últimos 5 s dos 8 com a bola nas mãos, um anel âmbar sob o goleiro que se
  // esvazia (a contagem que o árbitro faz com a mão; sem texto). O anel é desenhado em pedaços (drawRange)
  const SEG_OITO = 48;
  const geoOito = new THREE.RingGeometry(0.62, 0.74, SEG_OITO, 1);
  const anelOito = new THREE.Mesh(geoOito, new THREE.MeshBasicMaterial({
    color: 0xffc23a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  }));
  anelOito.rotation.x = -Math.PI / 2;
  anelOito.renderOrder = 4;
  anelOito.visible = false;
  anelOito.name = 'anel-oito';
  cena.add(anelOito);
  // "próximo da troca": anel fino, menor e translúcido (discreto)
  const matProx = new THREE.MeshBasicMaterial({
    color: 0xd8ffe9, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  });
  // largura de 9 cm: fina o bastante para ser discreta e grossa o bastante para não serrilhar
  // (sem antisserrilhado, um anel de 5 cm vira tracejado na câmera de TV)
  const anelProx = new THREE.Mesh(new THREE.RingGeometry(0.37, 0.46, 40), matProx);
  anelProx.rotation.x = -Math.PI / 2;
  anelProx.renderOrder = 4;
  anelProx.visible = false;
  anelProx.name = 'indicador-proximo';
  cena.add(anelProx);

  // ---- corpo humano (sob demanda)
  let humano = null, humanoErro = null, rostosPedidos = null, versaoRostos = 0, glPedido = null;
  let ultimaLista = null;   // a lista do último quadro (poseDesenhada)
  const kitsBrutos = { ...KITS };
  if (opc.corpo === 'humano') {
    (async () => {
      const H = await import('./humano3d.js');
      const dados = await H.carregarHumano();
      const cab = await new Promise((ok, falha) => new THREE.TextureLoader().load(new URL('../../assets/jogador/cabeca-rb.webp', import.meta.url).href, ok, undefined, falha));
      cab.colorSpace = THREE.SRGBColorSpace;
      humano = H.criarHumano3D(cena, dados, { qualidade, cabeca: cab, vivo: opc.vivo !== false });
      humano.definirSombras(sombras);
      if (glPedido) humano.definirGL(glPedido);
      if (rostosPedidos) humano.definirRostos(rostosPedidos.indice, rostosPedidos.base, rostosPedidos.pastaDe);
      linhasKit.clear();
    })().catch(e => { humanoErro = String(e?.message ?? e); console.error('corpo humano:', e); });
  }
  // ---- o físico de cada jogador (render/fisico.js, sob demanda: main.js SOB.fisico → ligarFisico; ?fisico=0 nunca liga): a
  // altura e a largura pelo look do pedido do TM (definirCorpos: id → {look, pos}) ou pelo sorteio fixo do id na distribuição
  // real da posição. A pose de cada um no corpo dele (ajustarPose: os pés e os contatos do jogo) vale para os DOIS corpos, as
  // marcas acima da cabeça e a poseDesenhada. Chegando no meio do jogo, entra numa rampa de `FIS_RAMPA` s (sem salto)
  let MF = null, fisDesde = 0, corpoDe = null, fisForcado = null;
  const FIS_RAMPA = 0.6;
  const fisCache = new Map();      // id → o físico (fisicoDe)
  const fisVaga = [];              // vaga → {s, ossos, segs} do quadro (com a rampa)
  const posesF = [];               // vaga → a pose no corpo dele (Float32Array NJX·3)
  const bolaFis = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ok: false };
  const _infoFis = {};
  // o estado dos contatos de cada um (o teto de mudança dos pesos e da descida da pelve); some no corte e em quem sai da lista
  const estadosFis = new Map();
  let fisQuadro = 0;
  function estFis(id, ctx) {
    let e = estadosFis.get(id);
    if (!e || ctx?.corte || e.q < fisQuadro - 1) { e = { q: 0 }; estadosFis.set(id, e); }
    e.q = fisQuadro;
    return e;
  }
  /** O físico (do cache) de um item da lista. */
  function fisicoDoItem(jg) {
    let F = fisCache.get(jg.id);
    if (F && F.tec === !!jg.tecnico && F.gol === !!jg.goleiro) return F;
    const c = corpoDe ? corpoDe(jg.id) : null;
    const arbitro = jg.kit === 'arbitro' || (jg.id >= 200 && jg.id <= 203);
    F = MF.fisicoDe({ id: jg.id, goleiro: !!jg.goleiro, tecnico: !!jg.tecnico, arbitro, pos: c?.pos ?? null, look: c?.look ?? null, forcado: fisForcado?.get(jg.id) ?? null });
    F.tec = !!jg.tecnico; F.gol = !!jg.goleiro;
    fisCache.set(jg.id, F);
    return F;
  }
  /** O físico da vaga p neste quadro (a rampa de chegada por cima do do jogador). */
  function fisDaVaga(p, F, k) {
    const V = fisVaga[p] ?? (fisVaga[p] = { s: 1, ossos: new Float32Array(25), segs: new Float32Array(16) });
    if (k >= 1) { V.s = F.s; V.ossos.set(F.ossos); V.segs.set(F.segs); return V; }
    V.s = 1 + (F.s - 1) * k;
    for (let i = 0; i < 25; i++) V.ossos[i] = 1 + (F.ossos[i] - 1) * k;
    for (let i = 0; i < 16; i++) V.segs[i] = 1 + (F.segs[i] - 1) * k;
    return V;
  }
  const linhasKit = new Map(); // chave da vaga → Float32Array(80)
  const _c = new THREE.Color();
  let perfilDe = null; // id → {chave (do rosto real), num, cabelo, look, tmId} (definirPerfis; o Total Match)
  let cabeloForcado = null; // testes e folhas de conferência: id → {estilo, cor} (forcarCabelos)
  let ocultaForcada = null; // testes do corpo humano: id → bits de OCULTA (forcarOculta; o replay põe os dele na lista)
  // o pedido da escolha do cabelo (render/cabelos-dados.js cabeloDoJogador): a pele e a cor do manequim pelos mesmos sorteios
  const pedidoCabelo = (jg, nomeKit, perfil) => ({ id: jg.id, tecnico: !!jg.tecnico, arbitro: nomeKit === 'arbitro',
    foto: cabeloForcado?.get(jg.id) ?? perfil?.cabelo ?? null, look: perfil?.look ?? null, tmId: perfil?.tmId ?? null,
    peleIdx: Math.floor(sorteio(jg.id, 1) * PELES.length), corId: CABELOS[Math.floor(sorteio(jg.id, 2) * CABELOS.length)] });
  function linhaKit(jg) {
    const nome = NOMES_KIT[kitIdx(jg)];
    const kb = kitsBrutos[nome] ?? KITS.linha0;
    const perfil = perfilDe ? perfilDe(jg.id) : null;
    const camada = humano && perfil?.chave ? humano.camadaDe(perfil.chave) : 0;
    const peleReal = humano && perfil?.chave ? humano.peleDe(perfil.chave) : null;
    // sem o rosto real, a pele tirada da FOTO do jogador no TM (o look.skin com skinFoto: tm3d.js aparencia, as cores de
    // assets/cores-jogadores.json — dono, 30/11: "as cores e rostos tem que ser iguais"); sem foto, o sorteio pelo id
    const peleFoto = humano && !peleReal ? humano.peleDoLook(perfil?.look) : null;
    const pele = peleReal ? new THREE.Color(peleReal) : peleFoto ? new THREE.Color(peleFoto) : pelesLin[Math.floor(sorteio(jg.id, 1) * pelesLin.length)];
    // (o kit misto da troca de camisa traz o número do dono da camisa: kb.num)
    const num = kb.num ?? jg.num ?? perfil?.num ?? (jg.id > 0 && jg.id % 100 > 0 && jg.id % 100 < 100 ? jg.id % 100 : 0);
    const ch = `${nome}|${jg.id}|${jg.goleiro ? 1 : 0}|${jg.tecnico ? 1 : 0}|${camada}`;
    let L = linhasKit.get(ch);
    if (L) return L;
    L = new Float32Array(128);
    const put = (i, hex, alt) => { _c.set(hex ?? alt ?? '#888888'); L[i * 4] = _c.r; L[i * 4 + 1] = _c.g; L[i * 4 + 2] = _c.b; L[i * 4 + 3] = 1; };
    put(0, kb.camisa); put(1, kb.segunda ?? kb.camisa2, kb.acento); put(2, kb.manga, kb.camisa); put(3, kb.gola, kb.acento);
    put(4, kb.punho, kb.acento); put(5, kb.calcao); put(6, kb.barra, kb.calcao); put(7, kb.meiao); put(8, kb.chuteira);
    put(9, kb.acabamento, kb.acento); put(10, kb.luva, kb.acento);
    L[44] = pele.r; L[45] = pele.g; L[46] = pele.b; L[47] = 1;
    const tipo = TIPO_PADRAO[kb.padrao] ?? 0;
    const n = kb.padraoN ?? (tipo === 1 ? 4 : tipo === 2 ? 5 : 0);
    L[48] = tipo; L[49] = n; L[50] = kb.padraoLargura ?? (n ? 0.5 / n : 0.5); L[51] = kb.mangaPadrao ? 1 : 0;
    L[52] = jg.goleiro ? 1 : 0; L[53] = jg.tecnico ? 1 : 0; L[54] = jg.tecnico ? 0 : num; L[55] = camada;
    _c.set(kb.camisa ?? '#888888');
    const lum = 0.2126 * _c.r + 0.7152 * _c.g + 0.0722 * _c.b;
    put(14, kb.numero, lum > 0.25 ? '#15191b' : '#f2f4f5');
    put(15, kb.sola, '#0b0d0e');
    // a faixa do meião (camisas reais): a cor e a = 1 quando existe
    if (kb.meiaoDetalhe) put(16, kb.meiaoDetalhe); else L[67] = 0;
    // patrocínios (só a versão de teste da pro: kb.decais, de assets/tm/patrocinios.json): até 6, nas linhas 17–28
    if (humano && kb.decais && !jg.tecnico) escreverDecais(L, kb.decais, kb);
    // o cabelo (render/cabelos-dados.js, a escolha): a foto da edição pro, o look do TM ou o sorteio do id (a cor do manequim)
    // — kit(29) = a cor linear e o penteado + 1 (o corpo humano põe o couro dele em kit(30))
    if (humano) {
      const cab = humano.cabeloDe(pedidoCabelo(jg, nome, perfil));
      if (cab) { L[116] = cab.r; L[117] = cab.g; L[118] = cab.b; L[119] = cab.idx + 1; }
    }
    linhasKit.set(ch, L);
    return L;
  }
  // os decalques de um uniforme na linha do kit: A = [camada, posição, largura (m), largura ÷ altura], B = [cor, lado]. A
  // largura relativa da pesquisa é da frente do tronco (~0,34 m); a altura tem um teto por posição (o logo baixo e comprido
  // não fica alto demais); a ordem de importância decide quem entra quando passam de 6
  const POS_DECAL = { peito: 1, ombro: 2, manga: 3, barra_frontal: 4, acima_numero: 5, abaixo_numero: 6, calcao: 7, fornecedor: 8 };
  const LARG_DECAL = { 1: 0.55, 2: 0.14, 3: 0.16, 4: 0.35, 5: 0.40, 6: 0.35, 7: 0.16, 8: 0.13 };
  const ALTMAX_DECAL = { 1: 0.11, 2: 0.045, 3: 0.06, 4: 0.055, 5: 0.06, 6: 0.055, 7: 0.055, 8: 0.05 };
  const ORDEM_DECAL = [1, 8, 5, 3, 2, 7, 4, 6];
  const LADO_DECAL = { esquerdo: 1, esquerda: 1, direito: 2, direita: 2, ambos: 3 };
  // a cor do logo some no tecido da mesma cor (o patrocínio branco do calção branco: a pesquisa dá a cor na camisa): com
  // pouca diferença de brilho do fundo, o logo vai para o contraste
  const lumHex = h => { _c.set(h || '#888888'); return 0.2126 * _c.r + 0.7152 * _c.g + 0.0722 * _c.b; };
  const FUNDO_DECAL = { 1: 'camisa', 2: 'camisa', 3: 'manga', 4: 'camisa', 5: 'camisa', 6: 'camisa', 7: 'calcao', 8: 'camisa' };
  function escreverDecais(L, lista, kb) {
    const ok = lista.filter(d => POS_DECAL[d.pos]).sort((a, b) => ORDEM_DECAL.indexOf(POS_DECAL[a.pos]) - ORDEM_DECAL.indexOf(POS_DECAL[b.pos])).slice(0, 6);
    ok.forEach((d, i) => {
      const pos = POS_DECAL[d.pos], asp = Math.max(0.2, d.asp || 2);
      let w = (d.larg > 0 ? Math.min(d.larg, 0.8) : LARG_DECAL[pos]) * 0.34;
      if (w / asp > ALTMAX_DECAL[pos]) w = ALTMAX_DECAL[pos] * asp;
      const o = (17 + 2 * i) * 4;
      // w é a largura do DESENHO; a máscara tem a margem em volta dele (item 63, tools/patrocinios/borda.mjs: o desenho
      // ocupa a fração `escala` da caixa): a caixa do shader alarga por 1 ÷ escala e o logo fica do mesmo tamanho
      L[o] = humano.logoDe(d.url); L[o + 1] = pos; L[o + 2] = w / (d.escala > 0 ? d.escala : 1); L[o + 3] = asp;
      let cor = d.cor || '#ffffff';
      const fundo = kb[FUNDO_DECAL[pos]] ?? kb.camisa, lf = lumHex(fundo);
      if (Math.abs(lumHex(cor) - lf) < 0.12) cor = lf > 0.25 ? '#15191b' : '#f2f4f5';
      _c.set(cor);
      L[o + 4] = _c.r; L[o + 5] = _c.g; L[o + 6] = _c.b; L[o + 7] = LADO_DECAL[d.lado] ?? (pos === 2 ? 3 : 0);
    });
  }
  const itensH = [];

  // cores lineares de cada uniforme (só os campos '#rrggbb'); `padrao` (o do Total Match: listras, metades, faixa,
  // aros) vira a fração do iPad do tronco e da gola (PADRAO_FRAC; liso = 0, os uniformes de hoje)
  const linKit = kit => {
    const o = {};
    for (const [nome, v] of Object.entries(kit)) if (typeof v === 'string' && v[0] === '#') o[nome] = new THREE.Color(v);
    o.padrao = PADRAO_FRAC[kit.padrao] ?? 0;
    return o;
  };
  const kitsLin = Object.fromEntries(Object.entries(KITS).map(([k, kit]) => [k, linKit(kit)]));
  // índice do uniforme (sem alocar no quadro): o do elenco, se vier; senão o do time e da função
  const NOMES_KIT = Object.keys(KITS);
  const IDX_KIT = Object.fromEntries(NOMES_KIT.map((k, i) => [k, i]));
  const PADRAO_KIT = [[IDX_KIT.linha0, IDX_KIT.goleiro0], [IDX_KIT.linha1, IDX_KIT.goleiro1]];
  // o kit MISTO da troca de camisa (a cena do pós-jogo; PLANO-CENAS.md §5.2, R19): `troca:<camisa>:<resto>:<num>` = a camisa
  // (as cores, o padrão, o número e os patrocínios dela — a versão de teste da edição pro) do kit <camisa> com o calção, o
  // meião, a chuteira (e o patrocínio do calção) do <resto> e o número <num> (o do dono da camisa). Registrado na 1ª vez que
  // aparece (um por jogador do par: 2 por partida); SEM chamada a mais — no manequim as cores são atributos por instância,
  // no corpo novo uma linha da textura dos uniformes (humano3d.js tKits).
  const CAMPOS_CAMISA = ['camisa', 'segunda', 'camisa2', 'manga', 'gola', 'punho', 'acabamento', 'numero', 'acento', 'padrao', 'padraoN', 'padraoLargura', 'mangaPadrao'];
  const mistos = new Map(); // nome → [camisa, resto, num]
  function brutoMisto(camisa, resto, num) {
    const A = kitsBrutos[camisa] ?? KITS.linha0, B = kitsBrutos[resto] ?? KITS.linha1;
    const k = { ...B };
    for (const c of CAMPOS_CAMISA) { if (A[c] !== undefined) k[c] = A[c]; else delete k[c]; }
    const dA = (A.decais ?? []).filter(d => d.pos !== 'calcao'), dB = (B.decais ?? []).filter(d => d.pos === 'calcao');
    if (dA.length || dB.length) k.decais = [...dA, ...dB]; else delete k.decais;
    if (Number.isFinite(num) && num > 0) k.num = num; else delete k.num;
    // (a listra do calção e a faixa do meião com o acento do dono do calção: estilo() `acentoCalcao`)
    const acB = B.acentoCalcao ?? B.acento;
    if (acB !== undefined) k.acentoCalcao = acB; else delete k.acentoCalcao;
    return k;
  }
  function registrarMisto(nome) {
    const p = nome.split(':');
    const k = brutoMisto(p[1], p[2], +p[3]);
    if (IDX_KIT[nome] == null) { IDX_KIT[nome] = NOMES_KIT.length; NOMES_KIT.push(nome); }
    kitsBrutos[nome] = k; kitsLin[nome] = linKit(k); mistos.set(nome, [p[1], p[2], +p[3]]);
    return IDX_KIT[nome];
  }
  const kitIdx = jg => IDX_KIT[jg.kit] ?? (typeof jg.kit === 'string' && jg.kit.startsWith('troca:') ? registrarMisto(jg.kit) : PADRAO_KIT[jg.time === 1 ? 1 : 0][jg.goleiro ? 1 : 0]);
  const pelesLin = PELES.map(h => new THREE.Color(h));
  const cabelosLin = CABELOS.map(h => new THREE.Color(h));
  const vagaDe = new Map(); // vaga → chave (id, time, goleiro) das cores escritas
  // 32 vagas de uma vez (22 em campo + os 2 treinadores + quem entra + o 4º árbitro + folga): nada é remontado no meio de uma
  // cena (o cortejo do pré-jogo tem 25 e a substituição 26)
  montar(32);

  function escreverCores(vaga, jg) {
    const kit = kitsLin[NOMES_KIT[kitIdx(jg)]];
    const est = estilosDe(jg);
    const pele = pelesLin[Math.floor(sorteio(jg.id, 1) * pelesLin.length)];
    const cab = cabelosLin[Math.floor(sorteio(jg.id, 2) * cabelosLin.length)];
    const cor = nome => (nome === 'pele' ? pele : kit[nome]);
    for (let s = 0; s < NSEG; s++) {
      const e = est[s];
      const i = vaga * NSEG + s;
      const c1 = cor(e.c[0]) ?? kit.camisa, c2 = cor(e.c[1]) ?? pele, c3 = cor(e.c[2]) ?? kit.acento;
      aC1.setXYZ(i, c1.r, c1.g, c1.b);
      aC2.setXYZ(i, c2.r, c2.g, c2.b);
      aC3.setXYZ(i, c3.r, c3.g, c3.b);
      aPad.setX(i, e.pad === P.tronco || e.pad === P.gola ? e.pad + kit.padrao : e.pad);
    }
    aC1.needsUpdate = aC2.needsUpdate = aC3.needsUpdate = aPad.needsUpdate = true;
    cabecas.setColorAt(vaga, pele);
    cabelos.setColorAt(vaga, cab);
    if (cabecas.instanceColor) cabecas.instanceColor.needsUpdate = true;
    if (cabelos.instanceColor) cabelos.instanceColor.needsUpdate = true;
  }

  const fSup = new THREE.Vector3(), fInf = new THREE.Vector3(), fCab = new THREE.Vector3();
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), X = new THREE.Vector3();
  const CIMA = new THREE.Vector3(0, 1, 0);

  /**
   * "Frente" do corpo pelos ombros (ou quadris). De pé (tronco a menos de ~30° da vertical) é a conta de
   * sempre, no plano do chão — nada muda para os jogadores de linha. Com o tronco bem inclinado (o goleiro
   * mergulhando, deitado de lado), a direita fica quase vertical e a frente sai de cima × direita, em 3D (as
   * cápsulas não torcem); entre ~30° e ~45° as duas se misturam, sem salto.
   */
  function frente(pose, iE, iD, out) {
    const rx = pose[iD * 3] - pose[iE * 3], ry = pose[iD * 3 + 1] - pose[iE * 3 + 1], rz = pose[iD * 3 + 2] - pose[iE * 3 + 2];
    const l0 = Math.hypot(rx, rz) || 1;
    const ip = J.pelve * 3, in_ = J.pescoco * 3;
    const ux = pose[in_] - pose[ip], uy = pose[in_ + 1] - pose[ip + 1], uz = pose[in_ + 2] - pose[ip + 2];
    const k = Math.min(1, Math.max(0, (0.87 - uy / (Math.hypot(ux, uy, uz) || 1)) / 0.16));
    if (k === 0) return out.set(rz / l0, 0, -rx / l0);
    // cima × direita
    let fx = uy * rz - uz * ry, fy = uz * rx - ux * rz, fz = ux * ry - uy * rx;
    let l = Math.hypot(fx, fy, fz);
    if (l < 1e-6) { fx = rz; fy = 0; fz = -rx; l = l0; }
    fx = (rz / l0) * (1 - k) + (fx / l) * k; fy = (fy / l) * k; fz = (-rx / l0) * (1 - k) + (fz / l) * k;
    l = Math.hypot(fx, fy, fz) || 1;
    return out.set(fx / l, fy / l, fz / l);
  }

  return {
    get segs() { return segs; },
    get cabecas() { return cabecas; },
    get cabelos() { return cabelos; },
    get capacidade() { return cap; },
    /** Triângulos de UM boneco (as cápsulas dos segmentos, a cabeça, o cabelo e a mancha de contato). */
    get triangulosPorBoneco() {
      if (humano && itensH.length) return humano.triangulos / itensH.length + 2;
      const t = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
      return t(segs.geometry) * NSEG + t(cabecas.geometry) + t(cabelos.geometry) + t(manchas.geometry);
    },
    /** Marcas da partida (testes de navegador): a do PRESSÃO e o anel dos 8 s — posição e quanto do anel aparece. */
    get indicadores() {
      return {
        pressao: marcaPressao.visible ? { x: marcaPressao.position.x, y: marcaPressao.position.y, z: marcaPressao.position.z } : null,
        oito: anelOito.visible ? { x: anelOito.position.x, z: anelOito.position.z, segmentos: Math.round(geoOito.drawRange.count / 6), total: SEG_OITO } : null,
      };
    },
    /**
     * Garante lugar para n jogadores desenhados já (sem remontar no meio de uma cena: a cena de substituição desenha os
     * 22 + quem entra + o quarto árbitro; remontar ali subia um buffer novo para a GPU no meio dela).
     */
    reservar(n) { if (n > cap) montar(n); },
    /**
     * A pose DESENHADA do jogador `id` no último quadro (cenas das paradas: o cartão 3D vai na mão desenhada do árbitro):
     * a pose da lista e, com o corpo humano (?corpo=humano), a postura do desenho por cima (esqueleto.js postura: o
     * quadril sobe, o tronco e a cabeça endireitam e o braço vai junto) — a mesma conta da pele. out: Float32Array(NJX·3).
     * Devolve out ou null (o id não foi desenhado).
     */
    poseDesenhada(id, out) {
      const L = ultimaLista;
      if (!L) return null;
      for (let p = 0; p < L.length; p++) {
        const jg = L[p];
        if (jg.id !== id || !jg.pose) continue;
        const po = posesF[p]?.fis ? posesF[p] : jg.pose;
        if (humano) return humano.postura(po, Number.isFinite(jg.v) ? jg.v : 1.5, jg.goleiro ? 0.4 : 1, out, posesF[p]?.fis ?? null);
        const pd = poseDoManequim(po, estilosDe(jg), out);
        if (pd !== out) { out.set(pd.length > out.length ? pd.subarray(0, out.length) : pd); if (pd.length < out.length) out.fill(NaN, pd.length); }
        return out;
      }
      return null;
    },
    /**
     * Uniformes da partida (identidade.js, só com ?tm): reescreve as chaves que já existem (linha0, goleiro0, linha1,
     * goleiro1, arbitro) com as cores resolvidas sem confusão — o elenco do Total Match aponta para elas (a chave do
     * cache por vaga não muda de tamanho) — e reescreve as cores de todas as vagas no próximo quadro.
     */
    definirKits(mapa) {
      for (const [k, kit] of Object.entries(mapa || {})) if (kit && IDX_KIT[k] != null && !k.startsWith('troca:')) { kitsLin[k] = linKit(kit); kitsBrutos[k] = kit; }
      // (os mistos da troca de camisa saem das bases novas)
      for (const [nome, [a, b, n]] of mistos) { const k = brutoMisto(a, b, n); kitsBrutos[nome] = k; kitsLin[nome] = linKit(k); }
      vagaDe.clear();
      linhasKit.clear();
    },
    /**
     * As cores escritas no manequim de quem foi desenhado no último quadro (os testes: o kit misto da troca de camisa) —
     * {tronco, calcao, listra (a 3ª cor da coxa), meiao, faixa (a 3ª do meião)} em RGB linear, ou null.
     */
    coresDe(id) {
      const L = ultimaLista;
      if (!L || !aC1) return null;
      const p = L.findIndex(jg => jg.id === id);
      if (p < 0) return null;
      const seg = pad => ESTILOS.findIndex(e => e.pad === pad);
      const rgb = (attr, s) => { const i = p * NSEG + s; return [attr.getX(i), attr.getY(i), attr.getZ(i)]; };
      const sT = seg(P.tronco), sC = seg(P.coxa), sM = seg(P.meiao);
      return { tronco: rgb(aC1, sT), calcao: rgb(aC1, sC), listra: rgb(aC3, sC), meiao: rgb(aC1, sM), faixa: rgb(aC3, sM) };
    },
    /** O corpo humano (?corpo=humano): pronto, erro, triângulos do último quadro, níveis em uso. */
    /**
     * Perfis dos jogadores (Total Match): fn(id) → {chave do rosto real, num} ou null. rostos: {indice, base, pastaDe} — o
     * índice dos rostos reais, a URL da pasta das texturas e a pasta da liga de cada chave (edição pro; item 54).
     */
    definirPerfis(fn, rostos = null) {
      perfilDe = fn; linhasKit.clear(); rostosPedidos = rostos;
      if (humano && rostos) humano.definirRostos(rostos.indice, rostos.base, rostos.pastaDe);
    },
    get humano() {
      return { pedido: opc.corpo === 'humano', pronto: !!humano, erro: humanoErro, triangulos: humano ? humano.triangulos : 0,
        niveis: humano ? humano.niveis.map(n => n.geo.instanceCount) : null, bonecos: humano ? itensH.length : 0,
        rostos: humano ? humano.rostos : null, logos: humano ? humano.logos : null, cabelos: humano ? humano.cabelos : null,
        vivo: humano ? humano.vivo : null };
    },
    /**
     * O contexto do desenho (main.js, na criação e no cena.aoRecriar): {amostras (o MSAA: o recorte do cabelo por alfa para
     * cobertura), multiDraw (WEBGL_multi_draw: o cabelo de todos numa chamada)}. Só o corpo humano usa.
     */
    definirGL(o) { glPedido = { ...glPedido, ...o }; humano?.definirGL(o); },
    /** Testes e folhas de conferência: o penteado e a cor de cada id ({id: {estilo, cor '#rrggbb'}}; null volta à escolha). */
    forcarCabelos(mapa) { cabeloForcado = mapa ? new Map(Object.entries(mapa).map(([k, v]) => [+k, v])) : null; linhasKit.clear(); },
    /** O módulo do físico (render/fisico.js; main.js SOB.fisico): a partir daqui cada um no corpo dele (numa rampa de FIS_RAMPA s). */
    ligarFisico(md) { if (MF === md) return; MF = md; fisDesde = performance.now(); fisCache.clear(); },
    /** Quem é cada id (main.js: o look do pedido do TM e a posição da ficha): fn(id) → {look, pos} ou null. */
    definirCorpos(fn) { corpoDe = fn; fisCache.clear(); },
    /** Testes e folhas: a altura (m) e o IMC de cada id ({id: {altura, imc}}; null volta ao look/sorteio). Sem a rampa. */
    forcarFisico(mapa) { fisForcado = mapa ? new Map(Object.entries(mapa).map(([k, v]) => [+k, v])) : null; fisCache.clear(); fisDesde = -1e9; },
    /** O físico de um id ({altura, imc, s, w, origem}; null sem o módulo) — os testes e a 1ª pessoa do replay. */
    fisicoDe(id, comoItem = null) {
      if (!MF) return null;
      const L = ultimaLista, jg = comoItem ?? L?.find(x => x.id === id) ?? { id };
      const F = fisicoDoItem(jg);
      return { altura: F.altura, imc: F.imc, s: F.s, w: F.w, origem: F.origem, ossos: F.ossos, segs: F.segs };
    },
    /**
     * A pose `pose` do jogador `id` no corpo dele, com a bola `bola` ({x, y, z, vx, vy, vz} ou null), em out (a 1ª pessoa do replay:
     * a cabeça desenhada). Sem o módulo: a cópia.
     */
    ajustarPoseDe(id, pose, bola, out, info = null) {
      if (!MF) { out.set(pose.length > out.length ? pose.subarray(0, out.length) : pose); return out; }
      return MF.ajustarPose(pose, fisicoDoItem(ultimaLista?.find(x => x.id === id) ?? { id }), bola ? { ...bola, ok: true } : null, out, info);
    },
    /** A pose no corpo do jogador `id` no último quadro (os testes: a altura desenhada, os pés, os contatos) ou null. */
    poseFisico(id, out) {
      const L = ultimaLista;
      if (!L) return null;
      const p = L.findIndex(x => x.id === id);
      if (p < 0) return null;
      const po = posesF[p]?.fis ? posesF[p] : L[p].pose;
      out.set(po.length > out.length ? po.subarray(0, out.length) : po);
      return out;
    },
    /** Testes: o rosto vivo (humano3d.js vivoDe, forcarVivo). */
    vivoDe(id) { return humano ? humano.vivoDe(id, itensH) : null; },
    forcarVivo(mapa) { humano?.forcarVivo(mapa); },
    /** Testes do corpo humano: {id: bits de OCULTA} somados aos da lista (a 1ª pessoa do replay sem rodar o replay); null tira. */
    forcarOculta(mapa) { ocultaForcada = mapa ? new Map(Object.entries(mapa).map(([k, v]) => [+k, v | 0])) : null; },
    /** O penteado escolhido para cada id desenhado no último quadro (testes): [{id, estilo, origem}] (só o corpo humano). */
    cabelosDaLista() {
      if (!humano || !ultimaLista) return null;
      return ultimaLista.map(jg => {
        const perfil = perfilDe ? perfilDe(jg.id) : null;
        const c = humano.cabeloDe(pedidoCabelo(jg, NOMES_KIT[kitIdx(jg)], perfil));
        return { id: jg.id, estilo: c?.estilo ?? null, origem: c?.origem ?? null, chave: perfil?.chave ?? perfil?.chaveFoto ?? null };
      });
    },
    /**
     * lista: [{id, time, goleiro, kit?, pose (Float32Array já interpolada), controlado, proximo, pressiona, x, z, rumo,
     * tecnico?, ocultar?, grito?}]
     * (pressiona: o companheiro chamado pelo botão PRESSÃO — a marca âmbar acima da cabeça; relogio: 0–1 dos últimos 5 s
     * dos 8 com a bola nas mãos — o anel âmbar sob o goleiro, Regra 12.3; −1 ou ausente = nada)
     * (kit: chave dos KITS pelo uniforme do elenco; sem ele, o do time; tecnico: o estilo do treinador; ocultar:
     * OCULTA.cabeca | OCULTA.tronco, a 1ª pessoa do replay)
     * camera: para o tamanho constante da seta acima da cabeça. ctx e grito: o rosto vivo (humano3d.js atualizar).
     */
    atualizar(lista, camera, ctx = null) {
      ultimaLista = lista;
      if (lista.length > cap) montar(Math.ceil(lista.length * 1.25));
      const nj = lista.length;
      const mat = segs.instanceMatrix.array;
      const dim = aDim.array;
      let controlado = null, proximo = null, pressiona = null, relogio = null;
      let pc = -1, pp = -1;
      // o físico: a bola do desenho (a posição e a velocidade: os contatos) e a rampa de chegada do módulo
      const kFis = MF ? Math.min(1, (performance.now() - fisDesde) / (FIS_RAMPA * 1000)) : 0;
      if (MF) {
        MF.seguirBola(bolaFis, ctx?.bola ?? null, ctx?.dt ?? 0, !!ctx?.corte);
        fisQuadro++;
        // (quem não foi desenhado no quadro anterior recomeça: a cena, o replay, quem entrou)
        if (fisQuadro % 120 === 0) for (const [id, e] of estadosFis) if (fisQuadro - e.q > 2) estadosFis.delete(id);
      }
      for (let p = 0; p < nj; p++) {
        const jg = lista[p];
        // cores fixas por vaga (só reescreve quando a vaga muda de dono/time/função/uniforme)
        // (o índice do uniforme por fora do id: os mistos da troca de camisa só crescem — a cada "Jogar de novo" um par novo —
        // e com 64 por id o 65º colidia com o id seguinte, a cor não era reescrita)
        const chave = kitIdx(jg) * 1e7 + jg.id * 4 + (jg.time === 1 ? 2 : 0) + (jg.goleiro ? 1 : 0);
        if (vagaDe.get(p) !== chave) { vagaDe.set(p, chave); escreverCores(p, jg); }
        const est = estilosDe(jg);
        // a pose no corpo do jogador (os pés e os contatos do jogo); sem o físico, a da lista
        let poseF = jg.pose, V = null;
        if (MF && jg.pose) {
          V = fisDaVaga(p, fisicoDoItem(jg), kFis);
          const B = posesF[p] && posesF[p].length === jg.pose.length ? posesF[p] : (posesF[p] = new Float32Array(jg.pose.length));
          poseF = MF.ajustarPose(jg.pose, V, bolaFis.ok ? bolaFis : null, B, _infoFis, estFis(jg.id, ctx), ctx?.dt ?? 0);
          // (o fator desta pose: deitado ele vai a 1 — o esqueleto do corpo humano mede os ossos por ele)
          V.sPose = _infoFis.s;
          B.fis = V;
        } else if (posesF[p]) posesF[p].fis = null;
        const pose = poseDoManequim(poseF, est);
        const ocu = jg.ocultar | 0;
        frente(pose, J.ombroE, J.ombroD, fSup);
        frente(pose, J.quadrilE, J.quadrilD, fInf);
        for (let s = 0; s < NSEG; s++) {
          const sg = SEGMENTOS[s], e = est[s];
          const ia = sg[0] * 3, ib = sg[1] * 3;
          A.set(pose[ia], pose[ia + 1], pose[ia + 2]);
          B.set(pose[ib], pose[ib + 1], pose[ib + 2]);
          Y.subVectors(B, A);
          let len = Y.length();
          if (len < 1e-5) { Y.set(0, 1, 0); len = 1e-5; } else Y.multiplyScalar(1 / len);
          // referência "frente" perpendicular ao eixo; perto de paralela, mistura com "cima"
          const ref = e.sup ? fSup : fInf;
          const dp = Math.abs(ref.dot(Y));
          const k = Math.min(1, Math.max(0, (dp - 0.6) / 0.3));
          Z.copy(ref).multiplyScalar(1 - k).addScaledVector(CIMA, k);
          Z.addScaledVector(Y, -Z.dot(Y));
          if (Z.lengthSq() < 1e-8) Z.set(1, 0, 0).addScaledVector(Y, -Y.x);
          Z.normalize();
          X.crossVectors(Y, Z);
          const i = p * NSEG + s;
          const o = i * 16;
          mat[o] = X.x; mat[o + 1] = X.y; mat[o + 2] = X.z; mat[o + 3] = 0;
          mat[o + 4] = Y.x; mat[o + 5] = Y.y; mat[o + 6] = Y.z; mat[o + 7] = 0;
          mat[o + 8] = Z.x; mat[o + 9] = Z.y; mat[o + 10] = Z.z; mat[o + 11] = 0;
          mat[o + 12] = A.x; mat[o + 13] = A.y; mat[o + 14] = A.z; mat[o + 15] = 1;
          // (o físico: a largura do segmento × o raio)
          const kr = V ? V.segs[s] : 1;
          dim[i * 4] = (e.r ? e.r[0] : sg[2]) * kr; dim[i * 4 + 1] = (e.r ? e.r[1] : sg[3]) * kr; dim[i * 4 + 2] = len; dim[i * 4 + 3] = e.achata;
          if ((ocu & 4) && OCULTA_TRONCO[s]) { dim[i * 4] = 0; dim[i * 4 + 1] = 0; dim[i * 4 + 2] = 0; }
        }
        // cabeça: "cima" pelo pescoço, "frente" média de ombros e quadris (com a pose estendida, os pontos da cabeça)
        const ic = J.cabeca * 3, ip = J.pescoco * 3;
        A.set(pose[ic], pose[ic + 1], pose[ic + 2]);
        if (temCabeca(pose)) {
          const f = JX.cabecaFrente * 3, u = JX.cabecaCima * 3;
          Y.set(pose[u] - pose[ic], pose[u + 1] - pose[ic + 1], pose[u + 2] - pose[ic + 2]).normalize();
          fCab.set(pose[f] - pose[ic], pose[f + 1] - pose[ic + 1], pose[f + 2] - pose[ic + 2]);
        } else {
          Y.set(pose[ic] - pose[ip], pose[ic + 1] - pose[ip + 1], pose[ic + 2] - pose[ip + 2]).normalize();
          fCab.copy(fSup).add(fInf);
        }
        Z.copy(fCab).addScaledVector(Y, -fCab.dot(Y)).normalize();
        X.crossVectors(Y, Z);
        const R = RAIO_CABECA;
        _m.makeBasis(X, Y, Z);
        _q.setFromRotationMatrix(_m);
        const kc = ocu & 2 ? 0 : 1;
        _s.set(R * CABECA_ESCALA[0] * kc, R * CABECA_ESCALA[1] * kc, R * CABECA_ESCALA[2] * kc);
        _m.compose(A, _q, _s);
        cabecas.setMatrixAt(p, _m);
        _v.copy(A).addScaledVector(Y, R * CABELO_DESLOCA[0]).addScaledVector(Z, R * CABELO_DESLOCA[1]);
        _s.set(R * CABELO_ESCALA[0] * kc, R * CABELO_ESCALA[1] * kc, R * CABELO_ESCALA[2] * kc);
        _m.compose(_v, _q, _s);
        cabelos.setMatrixAt(p, _m);
        // mancha de contato (no meio dos pés; o goleiro deitado leva a mancha junto)
        const ang = Math.atan2(fInf.z, fInf.x);
        _q.setFromAxisAngle(CIMA, -ang);
        const pl = J.pelve * 3;
        _m.compose(_v.set(pose[pl], 0.016, pose[pl + 2]), _q, _s.set(1.15, 1, 0.85));
        manchas.setMatrixAt(p, _m);
        if (jg.controlado) { controlado = jg; pc = p; }
        else if (jg.proximo) proximo = jg;
        if (jg.pressiona && !jg.controlado) { pressiona = jg; pp = p; }
        if (jg.relogio != null && jg.relogio >= 0) relogio = jg;
      }
      segs.count = nj * NSEG;
      cabecas.count = cabelos.count = manchas.count = nj;
      if (humano && humano.versaoRostos + humano.versaoLogos + humano.versaoCabelos !== versaoRostos) { versaoRostos = humano.versaoRostos + humano.versaoLogos + humano.versaoCabelos; linhasKit.clear(); }
      if (humano) {
        // o corpo humano no lugar do manequim (a mancha de contato e as marcas continuam daqui)
        segs.count = 0; cabecas.count = cabelos.count = 0;
        itensH.length = nj;
        for (let p = 0; p < nj; p++) {
          const jg = lista[p];
          const it = itensH[p] ?? (itensH[p] = { pose: null, kit: null, ocultar: 0, chave: 0, v: 1.5, postura: 1 });
          it.pose = posesF[p]?.fis ? posesF[p] : jg.pose; it.fis = posesF[p]?.fis ?? null;
          it.kit = linhaKit(jg); it.ocultar = (jg.ocultar | 0) | (ocultaForcada?.get(jg.id) ?? 0); it.chave = jg.id;
          it.grito = jg.grito || 0;
          // a postura do desenho (esqueleto.js): pela velocidade do boneco (sem ela, andando); o goleiro com a base de espera
          it.v = Number.isFinite(jg.v) ? jg.v : 1.5; it.postura = jg.goleiro ? 0.4 : 1;
        }
        const altura = (globalThis.innerHeight || 720) * (globalThis.devicePixelRatio || 1);
        humano.atualizar(itensH, camera, altura, TETO_TRI[qualidade] ?? 6e4, ctx);
      }
      segs.instanceMatrix.needsUpdate = true;
      aDim.needsUpdate = true;
      cabecas.instanceMatrix.needsUpdate = true;
      cabelos.instanceMatrix.needsUpdate = true;
      manchas.instanceMatrix.needsUpdate = true;
      // indicador
      if (controlado) {
        anelTodo.visible = true;
        anelTodo.position.set(controlado.x, 0.02, controlado.z);
        anelTodo.rotation.y = -controlado.rumo;
        const ic2 = J.cabeca * 3;
        const pose = posesF[pc]?.fis ? posesF[pc] : controlado.pose;
        marca.visible = true;
        marca.position.set(pose[ic2], pose[ic2 + 1] + 0.42, pose[ic2 + 2]);
        if (camera) {
          // tamanho constante na tela (~2,2% do menor lado da tela; era 2,6% antes da tela limpa)
          const d = camera.position.distanceTo(marca.position);
          const k = 2 * Math.tan((camera.fov * Math.PI) / 360) * d * 0.022 * Math.min(1, camera.aspect);
          marca.scale.set(k, k, 1);
          marca.position.y += k * 0.3;
        }
      } else {
        anelTodo.visible = false;
        marca.visible = false;
      }
      if (pressiona) {
        const ic3 = J.cabeca * 3, pz = posesF[pp]?.fis ? posesF[pp] : pressiona.pose;
        marcaPressao.visible = true;
        marcaPressao.position.set(pz[ic3], pz[ic3 + 1] + 0.42, pz[ic3 + 2]);
        if (camera) {
          // o mesmo tamanho na tela da seta do controlado (~2,6% do menor lado)
          const d = camera.position.distanceTo(marcaPressao.position);
          const k = 2 * Math.tan((camera.fov * Math.PI) / 360) * d * 0.026 * Math.min(1, camera.aspect);
          marcaPressao.scale.set(k, k, 1);
          marcaPressao.position.y += k * 0.3;
        }
      } else marcaPressao.visible = false;
      if (relogio) {
        anelOito.visible = true;
        anelOito.position.set(relogio.x, 0.021, relogio.z);
        geoOito.setDrawRange(0, Math.max(1, Math.round(relogio.relogio * SEG_OITO)) * 6);
      } else anelOito.visible = false;
      if (proximo) {
        anelProx.visible = true;
        anelProx.position.set(proximo.x, 0.019, proximo.z);
      } else anelProx.visible = false;
    },
    definirSombras(ligadas) {
      sombras = ligadas;
      humano?.definirSombras(ligadas);
      segs.castShadow = cabecas.castShadow = cabelos.castShadow = ligadas;
      matMancha.opacity = ligadas ? 0.32 : 0.5;
    },
  };
}
