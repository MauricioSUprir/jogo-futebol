// Forma PARAMÉTRICA GENÉRICA do estádio (pura: sem three.js nem DOM). Pedido do dono (21/10), depois do Maracanã:
// "quero isso com todos os estádios do jogo, ele pesquisou o estádio, olhou direitinho e fez detalhes certinho". O
// Maracanã tem a planta dele (estadio-planta.js, a tigela de 1950 com as costelas, as rampas e o entorno do Rio); os
// outros estádios da base (assets/tm/estadios.json, pesquisa em tools/estadios/) saem DESTA planta, que descreve as
// famílias de estádio de verdade pelos números da pesquisa:
//   - tigela: a bacia oval contínua (Mineirão, Morumbi, Camp Nou);
//   - inglesa: 4 arquibancadas retas, coladas no campo, de cantos abertos (Anfield, Vila Belmiro, São Januário);
//   - arena: retangular de cantos fechados com a cobertura sobre todas (Allianz Arena, Allianz Parque, Neo Química);
//   - pista: com a pista de atletismo entre o campo e a torcida (Olímpico de Berlim, Engenhão);
//   - pequeno: 1 ou 2 arquibancadas, quase sem cobertura.
// Cada lado tem a SUA arquibancada (profundidade, altura, anéis, cobertura, camarotes): la = a do lado de lá (z −, a
// oposta à tribuna, a que a câmera de TV vê), ca = a do lado de cá (z +, a principal: os bancos e o túnel), fa = o
// fundo +x e fb = o fundo −x. As contas são por ÂNGULO POLAR θ = atan2(z, x), como as do Maracanã: a 1ª fileira e a
// última são curvas fechadas (superelipse de semi-eixos por quadrante; a pista é a curva de atletismo, duas retas e dois
// semicírculos) e a fileira s é a interpolação RADIAL entre elas (r = rF + s·(rB − rF)). A altura do degrau é a do
// perfil de cada lado, misturada nos cantos; nos cantos ABERTOS cada arquibancada termina numa reta (|x| ≤ X nos lados,
// |z| ≤ Z nos fundos) e o canto fica vazio. SÓ DESENHO: nada aqui toca a simulação (placas, gols, túnel e bancos são
// os de config.js; a frente do lado de cá em x = 0 é a boca do túnel).
// A mesma interface de estadio-planta.js criarPlanta (render/estadio-generico.js desenha; estadio-forma.js solidoEm,
// render/torcida-dados.js, render/bandeiras-dados.js e prejogo-roteiro.js usam): lugares, solido, cameraNoLadoDeCa,
// faixas, bandeiras, bandeiroes, sinalizadores, ajustarPlano, ajustarAbertura, cameraGeral.
import { ESTADIO, CAMPO } from './config.js';
import { criarGradeAnel } from './render/cadeiras-anel.js';
import { CADEIRA } from './render/cadeiras-golaco.js';
import { BANDEIRAS } from './render/bandeiras-dados.js';
import * as bandeirasLente from './render/bandeiras-lente.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const num = (v, p) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : p);
const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const corOk = c => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : null);

export const FAMILIAS = Object.freeze(['tigela', 'inglesa', 'arena', 'pista', 'pequeno']);
export const LADOS = Object.freeze(['la', 'fa', 'fb', 'ca']);          // o índice é o setor (0 lá, 1 fundo +x, 2 fundo −x, 3 cá)
const COBERTURAS = ['anel', 'por_arquibancada', 'total', 'retratil', 'parcial', 'nenhuma'];
const SUSTENTA = ['trelica', 'mastros', 'cabos', 'balanco', 'arco', 'pilares', 'anel_compressao', 'nenhuma'];
const MATERIAIS = ['membrana', 'metal', 'policarbonato', 'vidro', 'concreto', 'misto', 'nenhum'];
const ESTILOS = ['vidro', 'concreto', 'aberto', 'metal', 'membrana', 'tijolo', 'trelica', 'paineis', 'talude'];
const PADROES = ['liso', 'misto', 'faixas', 'mosaico', 'setores', 'raios'];
const ENTORNOS = ['urbano_denso', 'residencial', 'parque', 'industrial', 'campo_aberto', 'orla', 'campus'];
const MARCAS = ['arco', 'torres', 'torres_luz', 'rampas_espiral', 'mastros', 'colunas', 'vigas', 'telao', 'letreiro', 'relogio', 'estatua', 'cupula', 'pele_led', 'bola', 'cubo', 'outro'];

// a pista de atletismo oficial (World Athletics: 400 m, raio de dentro 36,5 m, 8 raias de 1,22 m; as retas de 84,39 m)
export const PISTA = Object.freeze({ meiaReta: 42.195, raio: 36.5, raias: 8, raia: 1.22 });
// o caimento das arquibancadas de cadeiras (item 69, PR 4; PESQUISA-ESTADIO.md §17): o teto do degrau mais íngreme
// (Green Guide 5ª ed. §11/§12.11: 34° com cadeira; aqui 33,6° de folga), o máximo que o teste aceita, a curva de cada anel
// (y = u^pot) e os alvos de cada anel da frente para trás (o perfil de C constante: C = 90 dá 22–29° no anel de baixo,
// 29–31° no do meio e 34–35° no de cima)
export const CAIMENTO = Object.freeze({ teto: 33.6, max: 34, pot: 1.12, alvo: Object.freeze({ 1: [34], 2: [27, 33], 3: [25, 30, 33] }) });
// a torcida das genéricas (item 69, PR 4): o teto de torcedores desenhados (a Alta) e a escala do torcedor — o sorteio de
// 0,92–1,08 por cima dela fica dentro da escala do impostor (render/impostor-dados.js IMPOSTOR.escala: 0,9–1,25), então a
// troca do quadro pelo impostor não muda o tamanho de ninguém (antes, até 1,3 × 1,08 da metade de cima × 1,08 = 1,52)
export const TETO_LUGARES = 30000;
export const TORCEDOR_ESC = Object.freeze([0.98, 1.15]);
const Q = 44;   // a quadra do bairro (m; as ruas de 9 m entre elas: render/estadio-generico.js pinta o chão na mesma grade)

/** As cores das casas e dos prédios e dos telhados por região (a do país do estádio; tools/estadios/gerar-formas.mjs). */
export const PALETAS = {
  br: { paredes: ['#e8e2d4', '#d9c9a8', '#f0ece2', '#c9a46a', '#b9c8c9', '#e7d1b0', '#d7b8a0', '#a9b9a0', '#f2e6c8', '#c4b9a6', '#e0b6a0', '#9fb5c4'], telhados: ['#a5542f', '#8f4a2c', '#b8643a', '#9b5a3c'], casaPlana: 0.25 },
  latam: { paredes: ['#e9d9b9', '#d9b48a', '#f0e6d4', '#c98f72', '#e2c1a8', '#bfc7b5', '#f2e2c2', '#d4a59a'], telhados: ['#a5542f', '#8f4a2c', '#7f7a72'], casaPlana: 0.45 },
  eu_norte: { paredes: ['#8b3a2e', '#9c4a36', '#7a3b30', '#b5a48c', '#d6d0c4', '#a7a296', '#8e5a46', '#c9c2b3'], telhados: ['#4a4f55', '#5a5f66', '#6b4a3a', '#3f4448'] },
  eu_sul: { paredes: ['#ead9b8', '#e2c79a', '#f1e9d8', '#d9b48a', '#c9a07a', '#e8d8c4', '#d6c3a5'], telhados: ['#b0603a', '#9e5534', '#c0703f'] },
  mena: { paredes: ['#d8c3a0', '#e4d3b4', '#cdb28a', '#efe6d2', '#c9b79c'], telhados: ['#cdb28a'], casaPlana: 1 },
  asia: { paredes: ['#d9dcdf', '#c8ccd0', '#e8e8e6', '#b5bcc2', '#d6d0c4'], telhados: ['#4f5a66', '#5e6b78', '#6b5a4f'] },
  na: { paredes: ['#c9c2b3', '#a9a093', '#d8d4cc', '#8c9096', '#b8a48e', '#e0dbd0'], telhados: ['#3d3f42', '#56514a', '#4a4a48'] },
};

/** Por família: a 1ª fileira (m acima do gramado), o expoente da planta, os cantos e o recuo [lateral, fundo] padrão. */
const PADRAO_FAMILIA = {
  tigela: { y0: 1.8, n: 2.6, cantos: 'fechados', recuo: [12, 18], cob: 'anel' },
  inglesa: { y0: 1.1, n: 12, cantos: 'abertos', recuo: [7.8, 8.5], cob: 'por_arquibancada' },
  arena: { y0: 1.4, n: 6, cantos: 'fechados', recuo: [8.5, 10], cob: 'total' },
  pista: { y0: 2.4, n: 2.2, cantos: 'fechados', recuo: [0, 0], cob: 'parcial' },
  pequeno: { y0: 0.9, n: 12, cantos: 'abertos', recuo: [8, 10], cob: 'parcial' },
};
// quantas peças cada marca pode ter (as 288 colunas do Mané Garrincha, os 60 pórticos do Castelão, os 32 pilones do Borussia-Park)
const N_MARCA = { colunas: 300, mastros: 48, torres_luz: 16 };
const N_PLANTA = { oval: 2.5, retangular: 12, retangular_cantos_curvos: 5, cantos: 5, ferradura: 2.8, irregular: 4 };

/** A cor do talude: a dada se for verde (grama) ou escura (a pedra do Olímpico Universitário); a clara de concreto da
 * pesquisa (a cor do paredão que o talude troca) vira a grama. */
function corTalude(c) {
  if (!c) return '#5f8a3e';
  const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
  if (g > r + 6 && g > b + 6) return c;
  return 0.299 * r + 0.587 * g + 0.114 * b < 110 ? c : '#5f8a3e';
}

// ------------------------------------------------------------------ curvas em polar
/** Raio polar da superelipse de semi-eixos a (em x) e b (em z) no ângulo θ (expoente n). */
export function raioSuper(th, a, b, n = 2) {
  const c = Math.abs(Math.cos(th)) / a, s = Math.abs(Math.sin(th)) / b;
  const m = Math.max(c, s);
  if (m <= 0) return Math.max(a, b);
  return 1 / (m * Math.pow(Math.pow(c / m, n) + Math.pow(s / m, n), 1 / n));
}
/** Raio polar da curva de atletismo (duas retas em |z| = R de |x| ≤ L e dois semicírculos de raio R em x = ±L). */
export function raioPista(th, L, R) {
  const c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th));
  if (s > 1e-9) { const t = R / s; if (t * c <= L) return t; }
  return L * c + Math.sqrt(Math.max(0, L * L * c * c - L * L + R * R));
}
/**
 * Tabela de 3600 amostras (0,1°) de uma função de θ ∈ [−π, π), com leitura por interpolação. (Com u em [0, N) — todo θ
 * de −π a π —, ((u % N) + N) % N é (u + N) − N: u % N = u, a soma arredonda igual e a 2ª % é a subtração exata — ou 0
 * quando a soma dá 2N; o mesmo u bit a bit sem as duas % de ponto flutuante, que pesavam nos lugares da torcida. Fora
 * disso, a conta de sempre.)
 */
const NTAB = 3600;
function tabela(fn) {
  const N = NTAB, t = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) t[i] = fn(-Math.PI + (2 * Math.PI * i) / N);
  const ler = th => { indiceTabela(th); return t[_ti] + (t[_ti + 1] - t[_ti]) * _tw; };
  ler.t = t;   // (as amostras: para ler duas tabelas no mesmo θ com um índice só — a mesma conta de cada uma)
  return ler;
}
// o índice (_ti) e o peso (_tw) de θ nas tabelas: a conta de toda leitura de tabela (escritos aqui e lidos logo depois)
let _ti = 0, _tw = 0;
function indiceTabela(th) {
  const N = NTAB;
  let u = ((th + Math.PI) / (2 * Math.PI)) * N;
  if (u >= 0 && u < N) { u = u + N - N; if (u === N) u = 0; } else u = ((u % N) + N) % N;
  _ti = Math.floor(u); _tw = u - _ti;
}
const h2 = (a, b) => { let t = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
export const gerador = semente => { let s = semente >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hashTexto = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

// ------------------------------------------------------------------ validação (estadios.json → números)
/**
 * A forma genérica do estadios.json ({familia, planta, cantos, recuo: [lateral, fundo], lados: {la|fa|fb|ca: [prof, alto,
 * anéis, coberta, camarotes]}, cob: {tipo, mat, cor, sust, alto}, fach: {estilo, cor, cor2, led}, cad: [cores], padrao,
 * marcas: [{tipo, lado, ...}], entorno: {tipo, relevo, agua, lado}, letreiro, capacidade}) → a forma completa, com tudo
 * dentro dos limites; null sem família conhecida (o Maracanã — familia 'tigela' com entorno 'maracana' — é da
 * estadio-planta.js).
 */
export function validarFormaGenerica(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return null;
  const familia = FAMILIAS.includes(f.familia) ? f.familia : null;
  if (!familia || f.entorno === 'maracana') return null;
  const D = PADRAO_FAMILIA[familia];
  const pista = familia === 'pista' || !!f.pista;
  const n0 = Number.isFinite(Number(f.n)) && f.n !== null ? clamp(Number(f.n), 2, 30) : (N_PLANTA[f.planta] ?? D.n);
  const rec = Array.isArray(f.recuo) ? f.recuo : [];
  // o recuo: a 1ª fileira fica fora das placas (6 m das linhas) com folga; na pista, fora da raia 8
  const PZ = CAMPO.meioZ + CAMPO.entorno + 0.14, PX = CAMPO.meioX + CAMPO.entorno + 0.14;
  const lat = clamp(num(rec[0], D.recuo[0]), PZ - CAMPO.meioZ + 1.65, 48), fun = clamp(num(rec[1], D.recuo[1]), PX - CAMPO.meioX + 1.65, 60);
  const ladoBruto = k => (f.lados && Array.isArray(f.lados[k]) ? f.lados[k] : null);
  const capacidade = clamp(num(f.capacidade, 40000), 3000, 120000);
  // sem os lados: uma estimativa pela capacidade (as 4 iguais, ~0,5 m² por lugar)
  const profPadrao = clamp(Math.sqrt(capacidade / 1400) * 5.2, 10, 60);
  const lados = {};
  for (const k of LADOS) {
    const b = ladoBruto(k);
    const prof = b ? clamp(num(b[0], profPadrao), 0, 75) : profPadrao;
    const aneis = clamp(Math.round(num(b?.[2], prof > 40 ? 2 : 1)), 1, 3);
    const y0 = D.y0;
    // a altura da última fileira: a inclinação de verdade fica entre ~15° (a geral de concreto) e ~35° (o anel de cima)
    const alto = prof < 2 ? y0 : clamp(num(b?.[1], y0 + prof * 0.5), y0 + prof * Math.tan(14 * RAD), y0 + prof * Math.tan(35 * RAD) + 2.5 * (aneis - 1));
    lados[k] = { prof: prof < 2 ? 0 : prof, alto, aneis, coberta: b ? !!num(b[3], 0) : familia !== 'pequeno', camarotes: b ? !!num(b[4], 0) : aneis > 1, y0 };
  }
  // sem arquibancada num lado: cantos abertos (exceto a ferradura, de cantos fechados descendo até o lado vazio)
  const algumVazio = LADOS.some(k => lados[k].prof === 0);
  let cantos = ['fechados', 'abertos', 'parciais'].includes(f.cantos) ? f.cantos : D.cantos;
  if (algumVazio && f.planta !== 'ferradura') cantos = 'abertos';
  // a frente de cada lado (distância do centro à 1ª fileira no eixo): o lado de cá é a boca do túnel (ou mais longe)
  let frente;
  if (pista) {
    const P = PISTA, Rf = P.raio + P.raias * P.raia + clamp(num(rec[0], 3), 1.5, 14);
    frente = { la: Rf, fa: P.meiaReta + Rf, fb: P.meiaReta + Rf, ca: Math.max(ESTADIO.tunel.z, Rf), n: 2, L: P.meiaReta, R: Rf };
  } else {
    frente = { la: CAMPO.meioZ + lat, fa: CAMPO.meioX + fun, fb: CAMPO.meioX + fun, ca: Math.max(ESTADIO.tunel.z, CAMPO.meioZ + lat), n: n0 };
    // a 1ª fileira contém a quina das placas com folga ≥ 1,5 m na diagonal (senão abre o n)
    const thq = Math.atan2(PZ, PX), rq = Math.hypot(PX, PZ);
    for (let k = 0; k < 240 && raioSuper(thq, frente.fa, frente.la, frente.n) < rq + 1.5; k++) frente.n += 0.25;
  }
  const cobB = f.cob && typeof f.cob === 'object' ? f.cob : {};
  let cobTipo = COBERTURAS.includes(cobB.tipo) ? cobB.tipo : D.cob;
  if (cobTipo === 'parcial' && !LADOS.some(k => lados[k].coberta && lados[k].prof > 0)) cobTipo = 'nenhuma';
  // o anel e a cobertura total só cobrem cantos fechados; nos abertos cada arquibancada leva a sua
  if ((cobTipo === 'anel' || cobTipo === 'total' || cobTipo === 'retratil') && cantos === 'abertos') cobTipo = 'por_arquibancada';
  if (cobTipo === 'anel' || cobTipo === 'total' || cobTipo === 'retratil') for (const k of LADOS) if (lados[k].prof > 0) lados[k].coberta = true;
  if (cobTipo === 'nenhuma') for (const k of LADOS) lados[k].coberta = false;
  if (cobTipo === 'por_arquibancada' && !LADOS.some(k => lados[k].coberta)) for (const k of LADOS) lados[k].coberta = lados[k].prof > 0;
  const cobertura = {
    tipo: cobTipo,
    mat: MATERIAIS.includes(cobB.mat) ? cobB.mat : 'metal',
    cor: corOk(cobB.cor) ?? (cobB.mat === 'membrana' ? '#eeeeea' : '#c9cdd0'),
    sust: SUSTENTA.includes(cobB.sust) ? cobB.sust : (cobTipo === 'anel' ? 'anel_compressao' : cobTipo === 'total' || cobTipo === 'retratil' ? 'trelica' : 'balanco'),
    // a cor da estrutura à mostra (as treliças vermelhas do San Siro, os arcos vermelhos da Luz); sem ela, cinza-aço
    estr: corOk(cobB.estr),
    // quanto da profundidade a cobertura cobre (do fundo para a frente; 1 = até a 1ª fileira)
    cobre: Number.isFinite(Number(cobB.cobre)) && cobB.cobre !== null ? clamp(Number(cobB.cobre), 0.3, 1.1) : null,
    // o comprimento coberto (m), centrado no meio de cada lado coberto (a marquise só no centro da principal); null = o lado todo
    comp: Number.isFinite(Number(cobB.comp)) && cobB.comp !== null ? clamp(Number(cobB.comp), 20, 400) : null,
    // o vão sem pilar no meio de cada lado (m, na ordem de LADOS; cob.vao = {ca: 16, la: 12}): a câmera do plano geral do
    // pré-jogo anda no meio da arquibancada de cá e a do plano alto no da de lá, com o pilar na frente da lente
    vao: LADOS.map(k => clamp(num(cobB.vao?.[k], 0), 0, 200)),
    // a altura da borda de dentro acima do topo da arquibancada (m)
    folga: clamp(num(cobB.alto, NaN) - Math.max(...LADOS.map(k => lados[k].alto)), 3, 22),
  };
  if (!Number.isFinite(cobertura.folga)) cobertura.folga = cobTipo === 'total' || cobTipo === 'retratil' ? 7 : 5;
  const fachB = f.fach && typeof f.fach === 'object' ? f.fach : {};
  const fachada = {
    estilo: ESTILOS.includes(fachB.estilo) ? fachB.estilo : 'concreto',
    cor: fachB.estilo === 'talude' ? corTalude(corOk(fachB.cor)) : corOk(fachB.cor) ?? '#bfc2c0', cor2: corOk(fachB.cor2) ?? '#5b6266', led: corOk(fachB.led),
    // a casca abaulada da membrana (Allianz Arena); false = só a base, com a membrana do teto por cima
    casca: fachB.casca !== false,
  };
  const cadeiras = (Array.isArray(f.cad) ? f.cad.map(corOk).filter(Boolean) : []).slice(0, 4);
  if (!cadeiras.length) cadeiras.push('#3b4246');
  const marcas = (Array.isArray(f.marcas) ? f.marcas : []).filter(m => m && MARCAS.includes(m.tipo)).slice(0, 8).map(m => ({
    // (o telão aceita também o lado 'cantos': um em cada canto, na diagonal — o Estádio Total Match, estadio-tm.js)
    tipo: m.tipo, lado: LADOS.includes(m.lado) || (m.tipo === 'telao' && m.lado === 'cantos') ? m.lado : null, n: clamp(Math.round(num(m.n, 0)), 0, N_MARCA[m.tipo] ?? 24), alto: clamp(num(m.alto, 0), 0, 180),
    cor: corOk(m.cor), texto: typeof m.texto === 'string' ? m.texto.slice(0, 30) : null,
    // (torres_luz) o vão sem torre no meio do lado de cá (m): a torre em x = 0 ficava na frente do nome na fachada
    vao: clamp(num(m.vao, 0), 0, 200),
  }));
  const ent = f.entorno && typeof f.entorno === 'object' ? f.entorno : {};
  const entorno = {
    tipo: ENTORNOS.includes(ent.tipo) ? ent.tipo : 'residencial',
    relevo: ['plano', 'morros', 'montanhas'].includes(ent.relevo) ? ent.relevo : 'plano',
    agua: ['nenhuma', 'rio', 'mar', 'lago', 'canal'].includes(ent.agua) ? ent.agua : 'nenhuma',
    lado: LADOS.includes(ent.lado) ? ent.lado : 'fb',
  };
  return {
    familia, generica: true, pista, cantos, planta: f.planta ?? null,
    frente, lados, cobertura, fachada, cadeiras, padrao: PADROES.includes(f.padrao) ? f.padrao : (cadeiras.length > 1 ? 'misto' : 'liso'),
    marcas, entorno, capacidade, pistaCor: corOk(f.pistaCor) ?? '#a9472f', piso: corOk(f.piso),
    letreiro: typeof f.letreiro === 'string' && f.letreiro.trim() ? f.letreiro.trim().slice(0, 40).toUpperCase() : '',
    semente: hashTexto(f.letreiro ?? familia) ^ Math.round(capacidade),
    // o giro da malha de ruas do bairro em volta (a orientação real do campo, se a pesquisa achou; senão pela semente)
    regiao: Object.prototype.hasOwnProperty.call({ br: 1, latam: 1, eu_norte: 1, eu_sul: 1, mena: 1, asia: 1, na: 1 }, f.regiao) ? f.regiao : 'br',
    giroBairro: (Number.isFinite(Number(f.orientacao)) && f.orientacao !== null ? Number(f.orientacao) : (hashTexto(f.letreiro ?? familia) % 70) - 35) * RAD,
  };
}

// ------------------------------------------------------------------ a planta
/**
 * A planta genérica: tudo o que o desenho, a torcida, os sólidos e os trilhos precisam saber da forma.
 * forma: a de validarFormaGenerica (ou a bruta do estadios.json). opc: {dividida} (o clássico: metade de cada torcida).
 */
export function criarPlantaGenerica(formaBruta, opc = {}) {
  const F = formaBruta?.generica ? formaBruta : validarFormaGenerica(formaBruta);
  if (!F) return null;
  const dividida = !!opc?.dividida;
  const Fr = F.frente, LD = LADOS.map(k => F.lados[k]);
  const T = ESTADIO.tunel;
  const abertos = F.cantos === 'abertos', parciais = F.cantos === 'parciais';
  // semi-eixos da 1ª fileira por quadrante: a em x (fa ou fb), b em z (ca ou la)
  const aF = c => (c >= 0 ? Fr.fa : Fr.fb), bF = s => (s >= 0 ? Fr.ca : Fr.la);
  const profDe = k => LD[k].prof;
  const rF = tabela(th => (F.pista ? raioPista(th, Fr.L, Fr.R) : raioSuper(th, aF(Math.cos(th)), bF(Math.sin(th)), Fr.n)));
  // a última fileira: a mesma curva com os semi-eixos + a profundidade de cada lado (na tigela e na pista, mais redonda)
  const nB = F.familia === 'tigela' || F.pista ? Math.min(Fr.n, 2.4) : Fr.n;
  const rB0 = tabela(th => {
    const c = Math.cos(th), s = Math.sin(th);
    const pa = c >= 0 ? profDe(1) : profDe(2), pb = s >= 0 ? profDe(3) : profDe(0);
    if (F.pista) {
      // a pista: a curva de atletismo afastada pela profundidade (as retas pelos lados e os semicírculos pelos fundos)
      const r0 = rF(th), xf = Math.abs(r0 * c);
      const w = Math.pow(clamp((xf - Fr.L) / Fr.R, 0, 1), 1.5);
      return Math.max(r0 + 0.01, raioPista(th, Fr.L, Fr.R + Math.max(0.01, lerp(pb, pa, w))));
    }
    return Math.max(rF(th) + 0.01, raioSuper(th, aF(c) + Math.max(pa, 0.01), bF(s) + Math.max(pb, 0.01), nB));
  });
  /**
   * Ponto (x, z) da fileira s no ângulo polar th. (Guarda o último θ — rF, rB, o cosseno e o seno: a cadeira pede o
   * assento, o bico e o fundo da fileira no mesmo θ; as mesmas contas, o mesmo ponto.)
   */
  let _pTh, _pA = 0, _pB = 0, _pC = 0, _pS = 0;
  function ponto(th, s) {
    if (!Object.is(th, _pTh)) { rFrB(th); _pA = _ra; _pB = _rb; _pC = Math.cos(th); _pS = Math.sin(th); _pTh = th; }
    const r = _pA + s * (_pB - _pA);
    return [r * _pC, r * _pS];
  }
  /** ponto(th, s) escrito em out, sem guardar o θ (a mesma conta: as bordas da cadeira, que não se repetem). */
  function pontoBorda(th, s, out) { rFrB(th); const a = _ra, r = a + s * (_rb - a); out[0] = r * Math.cos(th); out[1] = r * Math.sin(th); return out; }
  /** Fração da profundidade do ponto (x, z): < 0 antes da 1ª fileira, > 1 depois da última. */
  function sDe(x, z) { const th = Math.atan2(z, x), a = rF(th), b = rB(th); return (Math.hypot(x, z) - a) / Math.max(1e-6, b - a); }
  // ψ normalizado pela 1ª fileira (a diagonal do canto em ±45°)
  const psi = (x, z) => Math.atan2(z / bF(z), x / aF(x)) / RAD;
  /** 0 lado de lá (z −), 1 fundo +x, 2 fundo −x, 3 lado de cá (z +). */
  // (guarda o último ponto: a cadeira pergunta o setor do mesmo ponto duas vezes — se tem arquibancada e o setor dela)
  let _sx, _sz, _sv = 0;
  function setor(x, z) {
    if (Object.is(x, _sx) && Object.is(z, _sz)) return _sv;
    const p = psi(x, z);
    _sx = x; _sz = z;
    return (_sv = p >= -135 && p <= -45 ? 0 : p > -45 && p < 45 ? 1 : p >= 45 && p <= 135 ? 3 : 2);
  }
  const thDivisa = [Math.atan2(-Fr.la, Fr.fa), Math.atan2(Fr.ca, Fr.fa), Math.atan2(Fr.ca, -Fr.fb), Math.atan2(-Fr.la, -Fr.fb)];
  // pesos dos 4 lados no ângulo (a mistura dos perfis nos cantos fechados: ±BL° de ψ em volta da diagonal)
  const BL = F.cantos === 'parciais' ? 9 : 14;
  const CENTRO = [-90, 0, 180, 90];
  /**
   * ψ do raio no ângulo th (o mesmo ângulo normalizado pela 1ª fileira). (Guarda o último θ — Object.is: o −0 e o NaN à
   * parte —: os pesos e o mergulho do canto pedem o mesmo θ em seguida; a mesma conta, o mesmo valor.)
   */
  let _psTh, _psV = 0;
  const psiTh = th => {
    if (Object.is(th, _psTh)) return _psV;
    _psTh = th;
    // (o seno e o cosseno guardados por ponto quando é o mesmo θ — o perfil vem logo depois do ponto da cadeira: os mesmos
    // números)
    const mesmo = Object.is(th, _pTh), sn = mesmo ? _pS : Math.sin(th), cs = mesmo ? _pC : Math.cos(th);
    return (_psV = Math.atan2(sn / bF(sn), cs / aF(cs)) / RAD);
  };
  function pesos(th, out = [0, 0, 0, 0]) {
    const pp = psiTh(th);
    let soma = 0;
    for (let k = 0; k < 4; k++) {
      // (|ψ − centro| fica em [0, 360]: abaixo de 360 o resto da divisão é ele mesmo — a % de ponto flutuante só fora disso)
      let d = Math.abs(pp - CENTRO[k]); if (!(d < 360)) d %= 360; if (d > 180) d = 360 - d;
      const w = abertos ? (d < 45 ? 1 : 0) : suave((45 + BL - d) / (2 * BL));
      out[k] = w; soma += w;
    }
    for (let k = 0; k < 4; k++) out[k] /= soma || 1;
    return out;
  }
  // os cantos parciais: o canto desce (o "recheio" mais baixo que as arquibancadas dos lados)
  function mergulhoCanto(th) {
    if (F.cantos !== 'parciais') return 0;
    const pp = psiTh(th);
    let d = 180;
    for (const dg of [45, 135, -45, -135]) { let e = Math.abs(pp - dg) % 360; if (e > 180) e = 360 - e; d = Math.min(d, e); }
    return 0.42 * (1 - suave(d / (BL + 4)));
  }
  // o fundo nunca em CUNHA (item 69, PR 4; auditoria de 01/11): a profundidade da arquibancada, pela perpendicular da 1ª
  // fileira, é ao menos a do lado (a mistura dos lados pelos pesos nos cantos fechados; nos abertos, a do próprio lado). A
  // superelipse mais redonda do fundo (a tigela e a pista) e o semi-eixo do lado vizinho encolhiam os cantos e as pontas
  // até 2,5 m com as mesmas fileiras (os Aflitos: 22–26 m nos lados, 10–12 m a ±30° deles): o caimento passava de 50° e a
  // fileira afinava até 5 cm. Onde a superelipse já é mais funda, nada muda.
  const _wB = [0, 0, 0, 0];
  // (a derivada pela diferença de ±0,6°: as tabelas de rF e rB são lineares por trecho de 0,1°, e a de 1e-3 rad via a quina
  // de cada trecho — a fileira por metro saía com quinas de até 60°)
  const cosFrente = th => { const e = 0.01, r = rF(th), d = (rF(th + e) - rF(th - e)) / (2 * e); return 1 / Math.sqrt(1 + (d / r) ** 2); };
  const rB = tabela(th => {
    const b = rB0(th);
    pesos(th, _wB);
    let D = 0;
    for (let k = 0; k < 4; k++) D += _wB[k] * LD[k].prof;
    if (!(D > 0)) return b;
    // (o máximo SUAVE: com o máximo seco a fileira por metro fazia uma quina onde o fundo troca de curva, e as cadeiras de
    // cada lado da quina viravam até 50° uma da outra)
    const f = rF(th) + D / Math.max(0.5, cosFrente(th)), k = 4;
    return (b + f + Math.sqrt((b - f) * (b - f) + k * k)) / 2;
  });
  // rF(θ) e rB(θ) com um índice só (a mesma leitura das duas tabelas): em _ra e _rb
  const TF = rF.t, TB = rB.t;
  let _ra = 0, _rb = 0;
  function rFrB(th) { indiceTabela(th); const i = _ti, w = _tw; _ra = TF[i] + (TF[i + 1] - TF[i]) * w; _rb = TB[i] + (TB[i + 1] - TB[i]) * w; }

  // ---------------------------------------------------------------- perfil de cada lado (s: 0 = 1ª fileira, 1 = última)
  // nós [s, y, tipo]: tipo 0 = cadeiras, 1 = face de vidro/concreto dos camarotes (quase em pé), 2 = o piso do corredor.
  // O CAIMENTO (item 69, PR 4; PESQUISA-ESTADIO.md §17): a subida útil (sem as faces) é dividida pelos anéis pelos alvos
  // de cada um (o de cima mais em pé, como o perfil de C constante do Green Guide: 25–27°, 30°, 33°) e nenhum trecho de
  // cadeira passa do TETO (34° no Green Guide; aqui 33,6° no degrau mais íngreme da curva). O que passa do teto: primeiro
  // o anel fica reto (a curva mais em pé no alto sai), depois vai para as FACES entre os anéis (os camarotes ficam mais
  // altos, como nos estádios de verdade); com um anel só, o topo desce até o teto — nunca uma fileira mais íngreme. Antes,
  // as frações fixas [0,4 0,6] e [0,26 0,34 0,4] davam 40° de mediana ao anel de cima (até 51°).
  function nosDoLado(L) {
    const y0 = L.y0, top = L.alto, a = L.aneis;
    if (L.prof <= 0) return [[0, y0, 0], [1, y0, 0]];
    const out = [[0, y0, 0]];
    const faixa = L.camarotes ? 3.4 : 1.2;   // a altura da face entre os anéis
    const quebras = a === 1 ? [] : a === 2 ? [0.5] : [0.36, 0.7];
    const subir = (s0, y0b, s1, y1b, n, pot) => { for (let i = 1; i <= n; i++) { const u = i / n; out.push([s0 + (s1 - s0) * u, y0b + (y1b - y0b) * Math.pow(u, pot), 0]); } };
    const an = [];
    for (let i = 0, s = 0; i <= quebras.length; i++) { const s1 = i < quebras.length ? quebras[i] : 1; an.push({ s0: s, s1, n: i === quebras.length ? 4 : 2, pot: CAIMENTO.pot }); s = s1 + 0.03; }
    const tg = Math.tan(CAIMENTO.teto * RAD), alvos = CAIMENTO.alvo[an.length];
    // o degrau mais íngreme da curva y = u^pot em n trechos: n·(1 − ((n − 1)/n)^pot) vezes a inclinação média
    const teto = A => ((A.s1 - A.s0) * L.prof * tg) / (A.n * (1 - Math.pow((A.n - 1) / A.n, A.pot)));
    const peso = an.map((A, i) => (A.s1 - A.s0) * Math.tan(alvos[i] * RAD));
    const util = Math.max(0, top - y0 - faixa * quebras.length);
    let sobe;
    /** A subida de cada anel pelos pesos, cada um até o seu teto (o que passa vai aos outros); devolve o que sobrou. */
    const reparte = () => {
      sobe = an.map(() => 0);
      let resto = util, livres = an.map((_, i) => i);
      while (resto > 1e-9 && livres.length) {
        const sw = livres.reduce((t, i) => t + peso[i], 0) || 1, prox = [];
        let exc = 0;
        for (const i of livres) { const q = sobe[i] + (resto * peso[i]) / sw, m = teto(an[i]); if (q > m) { exc += q - m; sobe[i] = m; } else { sobe[i] = q; prox.push(i); } }
        resto = exc; livres = prox;
      }
      return resto;
    };
    let sobra = reparte();
    if (sobra > 1e-6) { for (const A of an) A.pot = 1; sobra = reparte(); }
    const extraFace = quebras.length && sobra > 1e-6 ? sobra / quebras.length : 0;
    let y = y0;
    an.forEach((A, i) => {
      subir(A.s0, y, A.s1, y + sobe[i], A.n, A.pot);
      y += sobe[i];
      if (i < quebras.length) {
        out.push([A.s1 + 0.004, y + faixa + extraFace, 1]);
        out.push([A.s1 + 0.03, y + faixa + extraFace, 2]);
        y += faixa + extraFace;
      }
    });
    return out;
  }
  const NOS = LD.map(nosDoLado);
  function perfilLado(k, s) {
    const nos = NOS[k];
    if (s <= 0) return nos[0][1];
    for (let i = 1; i < nos.length; i++) if (s <= nos[i][0]) { const [s0, y0] = nos[i - 1], [s1, y1] = nos[i]; return y0 + (y1 - y0) * (s - s0) / ((s1 - s0) || 1); }
    return nos[nos.length - 1][1];
  }
  /** O tipo do trecho do perfil em s no lado k (0 cadeiras, 1 face, 2 corredor). */
  function tipoEm(k, s) {
    const nos = NOS[k];
    for (let i = 1; i < nos.length; i++) if (s <= nos[i][0]) return nos[i][2];
    return 0;
  }
  // (os pesos em _w são os do último θ, _wTh: a cadeira pede o perfil e o lado no mesmo θ várias vezes — o piso, o lado que
  // manda, o espelho de trás —; os pesos são função só do θ, então guardá-los dá o mesmo valor)
  const _w = [0, 0, 0, 0];
  let _wTh;
  const pesosW = th => { if (!Object.is(th, _wTh)) { pesos(th, _w); _wTh = th; } };
  /** y do degrau na fração s da profundidade, no ângulo th (a mistura dos lados; o canto parcial desce). */
  function perfil(s, th) {
    pesosW(th);
    let y = 0;
    for (let k = 0; k < 4; k++) if (_w[k] > 0) y += _w[k] * perfilLado(k, clamp(s, 0, 1));
    const mg = mergulhoCanto(th);
    if (mg > 0) { const y0 = LD[0].y0; y = y0 + (y - y0) * (1 - mg); }
    return y;
  }
  /** O lado que manda no ângulo th (o de maior peso). */
  function ladoEm(th) { pesosW(th); let k = 0; for (let i = 1; i < 4; i++) if (_w[i] > _w[k]) k = i; return k; }
  /** Os anéis do perfil (s de todos os nós de todos os lados, sem repetir): o desenho faz uma faixa entre cada par. */
  const sAneis = [...new Set(NOS.flat().map(n => Math.round(n[0] * 1e4) / 1e4))].sort((a, b) => a - b);
  // a ponta das arquibancadas nos cantos abertos: os lados vão até |x| ≤ X (um pouco além da linha de fundo) e os fundos
  // até |z| ≤ Z (um pouco além da linha lateral) — o canto (|x| > X e |z| > Z) fica vazio
  const XP = Math.min(CAMPO.meioX + 3, Math.min(Fr.fa, Fr.fb) - 1.2), ZP = Math.min(CAMPO.meioZ + 2.5, Math.min(Fr.la, Fr.ca) - 1.2);
  /** Tem arquibancada neste ponto (x, z) (dentro do lado dele e, no canto aberto, antes da ponta)? */
  function temArquibancada(x, z) {
    const k = setor(x, z);
    if (LD[k].prof <= 0) {
      if (!abertos) { const th = Math.atan2(z, x); return rB(th) - rF(th) > 2.5; }
      return false;
    }
    if (!abertos) return true;
    return k === 0 || k === 3 ? Math.abs(x) <= XP : Math.abs(z) <= ZP;
  }
  /** A ponta da arquibancada k na fileira s, no lado + (sinal 1) ou − (−1): o θ onde |x| = XP (lados) ou |z| = ZP (fundos). */
  function thPonta(k, s, sinal) {
    // lados: x = sinal·XP na metade z < 0 (k 0) ou z > 0 (k 3); fundos: z = sinal·ZP na metade x > 0 (k 1) ou x < 0 (k 2)
    let lo, hi, f;
    if (k === 0) { lo = -Math.PI + 1e-6; hi = -1e-6; f = th => ponto(th, s)[0] - sinal * XP; }
    else if (k === 3) { lo = 1e-6; hi = Math.PI - 1e-6; f = th => sinal * XP - ponto(th, s)[0]; }
    else if (k === 1) { lo = -Math.PI / 2 + 1e-6; hi = Math.PI / 2 - 1e-6; f = th => ponto(th, s)[1] - sinal * ZP; }
    else { lo = Math.PI / 2 + 1e-6; hi = 1.5 * Math.PI - 1e-6; f = th => sinal * ZP - ponto(th, s)[1]; }
    for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
    let t = (lo + hi) / 2; if (t > Math.PI) t -= 2 * Math.PI;
    return t;
  }
  /**
   * Os trechos de arquibancada para o desenho: [{k (setor), cols(s) → [θ…] (as colunas na fileira s), fechado}] — nos
   * cantos fechados, os 4 setores entre as divisas (colunas por ângulo); nos abertos, cada lado entre as pontas (colunas
   * pelo comprimento: a borda é uma reta).
   */
  function trechos(nCol = 104) {
    const out = [];
    const [d0, d1, d2, d3] = thDivisa;
    const faixasTh = [[d3, d0], [d0, d1], [d2, d3 + 2 * Math.PI], [d1, d2]];
    for (let k = 0; k < 4; k++) {
      if (LD[k].prof <= 0 && abertos) continue;
      const [a, b] = faixasTh[k];
      const m = Math.max(6, Math.ceil((nCol * (b - a)) / (2 * Math.PI)));
      if (!abertos) { out.push({ k, fechado: true, m, cols: () => Array.from({ length: m + 1 }, (_, j) => a + ((b - a) * j) / m) }); continue; }
      out.push({
        k, fechado: false, m,
        cols: s => {
          // a ponta de cada lado na fileira s e as colunas igualmente espaçadas no comprimento (x ou z)
          const t0 = thPonta(k, s, k === 0 || k === 1 ? -1 : 1), t1 = thPonta(k, s, k === 0 || k === 1 ? 1 : -1);
          const lista = [];
          for (let j = 0; j <= m; j++) {
            const alvo = (k === 0 || k === 3 ? XP : ZP) * (-1 + (2 * j) / m) * (k === 3 || k === 2 ? -1 : 1);
            lista.push(j === 0 ? t0 : j === m ? t1 : thDoAlvo(k, s, alvo));
          }
          return lista;
        },
      });
    }
    return out;
  }
  // (com t + π em [0, 2π) as duas % são (t + π + 2π) − 2π — a 2ª, exata — ou 0 quando a soma dá 4π, como em tabela: o mesmo
  // número sem a % de ponto flutuante; fora disso, a conta de sempre)
  const DOIS_PI = 2 * Math.PI;
  const norm = t => {
    const v = t + Math.PI;
    if (v >= 0 && v < DOIS_PI) { let u = v + DOIS_PI - DOIS_PI; if (u === DOIS_PI) u = 0; return u - Math.PI; }
    t = ((t + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return t;
  };
  // ponto(th, s)[0] e [1] sem a outra coordenada (a mesma conta: r·cos θ ou r·sin θ) — as inversas pela regula falsi
  const pontoX = (th, s) => { rFrB(th); const a = _ra; return (a + s * (_rb - a)) * Math.cos(th); };
  const pontoZ = (th, s) => { rFrB(th); const a = _ra; return (a + s * (_rb - a)) * Math.sin(th); };
  function thDoAlvo(k, s, alvo) {
    let lo, hi, f;
    if (k === 0) { lo = -Math.PI + 1e-6; hi = -1e-6; f = th => ponto(th, s)[0] - alvo; }
    else if (k === 3) { lo = 1e-6; hi = Math.PI - 1e-6; f = th => alvo - ponto(th, s)[0]; }
    else if (k === 1) { lo = -Math.PI / 2 + 1e-6; hi = Math.PI / 2 - 1e-6; f = th => ponto(th, s)[1] - alvo; }
    else { lo = Math.PI / 2 + 1e-6; hi = 1.5 * Math.PI - 1e-6; f = th => alvo - ponto(th, s)[1]; }
    for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
    return norm((lo + hi) / 2);
  }
  /**
   * A mesma conta da thDoAlvo pela regula falsi (Illinois): ~8 contas em vez de 44 (a grade das cadeiras chama a inversa
   * em cada cadeira; a thDoAlvo das outras peças — pilares, marcas — fica como era). Para no erro de 0,1 µm.
   */
  function thDoAlvoRapido(k, s, alvo) {
    let lo, hi, f;
    if (k === 0) { lo = -Math.PI + 1e-6; hi = -1e-6; f = th => pontoX(th, s) - alvo; }
    else if (k === 3) { lo = 1e-6; hi = Math.PI - 1e-6; f = th => alvo - pontoX(th, s); }
    else if (k === 1) { lo = -Math.PI / 2 + 1e-6; hi = Math.PI / 2 - 1e-6; f = th => pontoZ(th, s) - alvo; }
    else { lo = Math.PI / 2 + 1e-6; hi = 1.5 * Math.PI - 1e-6; f = th => alvo - pontoZ(th, s); }
    let flo = f(lo), fhi = f(hi), lado = 0;
    if (flo >= 0) return norm(lo);
    if (fhi <= 0) return norm(hi);
    for (let i = 0; i < 60; i++) {
      let m = (lo * fhi - hi * flo) / (fhi - flo);
      if (!(m > lo && m < hi)) m = (lo + hi) / 2;
      const fm = f(m);
      if (Math.abs(fm) < 1e-7 || hi - lo < 1e-12) return norm(m);
      if (fm < 0) { lo = m; flo = fm; if (lado < 0) fhi /= 2; lado = -1; } else { hi = m; fhi = fm; if (lado > 0) flo /= 2; lado = 1; }
    }
    return norm((lo + hi) / 2);
  }
  /** Comprimento de arco no meio da profundidade (s = 0,5) de −π até th (para a textura: o u das cadeiras em m). */
  const arcoMeio = (() => {
    const N = 3600, acc = new Float64Array(N + 1);
    let px = 0, pz = 0;
    for (let i = 0; i <= N; i++) {
      const th = -Math.PI + (2 * Math.PI * i) / N, [x, z] = ponto(th, 0.5);
      if (i > 0) acc[i] = acc[i - 1] + Math.hypot(x - px, z - pz);
      px = x; pz = z;
    }
    // a volta inteira num múltiplo de 12 m (o ladrilho da textura: os corredores casam na emenda em θ = ±π)
    const tot = acc[N], k = (Math.max(1, Math.round(tot / 12)) * 12) / tot;
    for (let i = 0; i <= N; i++) acc[i] *= k;
    const L = acc[N];
    return th => {
      let volta = 0;
      while (th > Math.PI) { th -= 2 * Math.PI; volta += L; }
      while (th < -Math.PI) { th += 2 * Math.PI; volta -= L; }
      let u = ((th + Math.PI) / (2 * Math.PI)) * N; u = clamp(u, 0, N); const i = Math.min(N - 1, Math.floor(u));
      return volta + acc[i] + (acc[i + 1] - acc[i]) * (u - i);
    };
  })();
  /** O u (m ao longo da arquibancada) do ponto: nos cantos abertos, o x (lados) ou o z (fundos); senão o arco no meio. */
  function uDe(x, z, k = setor(x, z)) { return abertos ? (k === 0 || k === 3 ? x : z) : arcoMeio(Math.atan2(z, x)); }

  // ---------------------------------------------------------------- topo e cobertura
  const topoLado = k => (LD[k].prof > 0 ? LD[k].alto : LD[k].y0);
  /** A altura da última fileira no ângulo th. */
  const yTopo = th => perfil(1, th);
  const C = F.cobertura;
  const cobContinua = C.tipo === 'anel' || C.tipo === 'total' || C.tipo === 'retratil';
  // quanto da profundidade a cobertura deixa de fora (o anel do Mineirão cobre quase tudo; a total passa da 1ª fileira)
  const sDentro = C.cobre != null ? 1 - C.cobre : C.tipo === 'total' || C.tipo === 'retratil' ? -0.06 : C.tipo === 'anel' ? 0.04 : 0;
  /** A cobertura no ângulo th: {fora, dentro (raios), yFora, yDentro} ou null (sem cobertura ali). */
  function cobEm(th) {
    if (C.tipo === 'nenhuma') return null;
    const k = ladoEm(th);
    if (!cobContinua && !LD[k].coberta) return null;
    if (!cobContinua && LD[k].prof <= 0) return null;
    if (C.comp && !cobContinua) {
      // só o trecho do meio do lado (pela 1ª fileira: x nos lados, z nos fundos)
      const [px, pz] = ponto(th, 0);
      if ((k === 0 || k === 3 ? Math.abs(px) : Math.abs(pz)) > C.comp / 2) return null;
    }
    const a = rF(th), b = rB(th), D = b - a;
    if (D < 2.5) return null;
    const yt = yTopo(th);
    const dentro = a + sDentro * D - (C.tipo === 'total' || C.tipo === 'retratil' ? 3 : 1.5);
    // a cobertura de pilares (a antiga) é quase plana; as outras sobem para o campo (a borda de dentro mais alta)
    return { fora: b + 1.6, dentro, yFora: yt + 3.2, yDentro: C.sust === 'pilares' ? yt + 3.6 : yt + C.folga };
  }
  /**
   * As baias da cobertura de um trecho de trechos(nCol): em cada coluna, a borda de fora e a de dentro da chapa no chão, as
   * alturas delas e o ângulo — [{fo: [x, z], de: [x, z], yf, yd, th} | null (sem cobertura ali)]. A conta do desenho
   * (render/estadio-generico.js cobertura) e a dos pilares.
   */
  function baiasCob(tr) {
    // as colunas: nos cantos abertos, as do trecho (a ponta reta) na última fileira; nos fechados, pelo ângulo
    const cols = tr.fechado ? tr.cols(0) : tr.cols(1), frente = tr.fechado ? null : tr.cols(0);
    return cols.map((th, j) => {
      const c = cobEm(th);
      if (!c) return null;
      if (tr.fechado) return { fo: [c.fora * Math.cos(th), c.fora * Math.sin(th)], de: [c.dentro * Math.cos(th), c.dentro * Math.sin(th)], yf: c.yFora, yd: c.yDentro, th };
      // nos cantos abertos a chapa acompanha a ponta reta: a coluna do trecho na fileira 1 (fora) e na 0 (dentro)
      const [xb, zb] = ponto(th, 1), [xf, zf] = ponto(frente[j], 0);
      const nx = xb - xf, nz = zb - zf, l = Math.hypot(nx, nz) || 1;
      return { fo: [xb + (nx / l) * 1.6, zb + (nz / l) * 1.6], de: [xf - (nx / l) * 1.5, zf - (nz / l) * 1.5], yf: c.yFora, yd: c.yDentro, th };
    });
  }
  /**
   * Os pilares da cobertura antiga (cob.sust 'pilares'; um a cada 5 colunas, no meio da arquibancada) de um trecho, pelas
   * baias dele: [{k, x, z, y0 (o degrau), y1 (a chapa), raio}]. Nenhum no vão do meio do lado (cob.vao).
   */
  function pilaresDoTrecho(tr, baias) {
    const out = [];
    if (C.sust !== 'pilares' || C.tipo === 'nenhuma' || (!cobContinua && !LD[tr.k].coberta)) return out;
    for (let j = 0; j + 1 < baias.length; j += 5) {
      const a = baias[j];
      if (!a || !baias[j + 1]) continue;
      const x = a.fo[0] + (a.de[0] - a.fo[0]) * 0.62, z = a.fo[1] + (a.de[1] - a.fo[1]) * 0.62, y = a.yf + (a.yd - a.yf) * 0.62;
      if (Math.abs(tr.k === 0 || tr.k === 3 ? x : z) < C.vao[tr.k] / 2) continue;
      const s = clamp(sDe(x, z), 0.02, 0.98);
      out.push({ k: tr.k, x, z, y0: tr.fechado ? perfil(s, Math.atan2(z, x)) : perfilLado(tr.k, s), y1: y - 0.3, raio: 0.28 });
    }
    return out;
  }
  /** Todos os pilares do desenho com nCol colunas na volta (render/estadio-generico.js: 96 na Baixa, 128 na Média, 176 na Alta). */
  const pilares = nCol => trechos(nCol).flatMap(tr => pilaresDoTrecho(tr, baiasCob(tr)));
  /** Dentro da projeção da cobertura (e, nos cantos abertos, da arquibancada dela)? Devolve a altura ou null. */
  function alturaCobEm(x, z) { return alturaCobDe(cobEm(Math.atan2(z, x)), x, z, Math.hypot(x, z)); }
  /**
   * A conta de alturaCobEm com a cobertura c do ângulo do ponto (cobEm(atan2(z, x))) e o raio r = |(x, z)| já calculados (o
   * sólido da coluna tem os dois: a mesma resposta).
   */
  function alturaCobDe(c, x, z, r) {
    if (!c) return null;
    if (r < c.dentro || r > c.fora) return null;
    if (abertos && !temArquibancada(...pontoNaMesmaFileira(x, z))) return null;
    const u = (c.fora - r) / (c.fora - c.dentro);
    return lerp(c.yFora, c.yDentro, u);
  }
  // nos cantos abertos a cobertura acompanha a ponta reta da arquibancada (o teste é no ponto trazido para a 1ª fileira)
  function pontoNaMesmaFileira(x, z) {
    const th = Math.atan2(z, x), r = Math.hypot(x, z), a = rF(th), b = rB(th), s = clamp((r - a) / Math.max(1e-6, b - a), 0, 1);
    const [px, pz] = ponto(th, s);
    return [px, pz];
  }
  /** 1 ao sol, ~0,66 na sombra da cobertura (o sol do dia de render/cena.js). */
  const SOLD = [-0.42, 0.74, 0.52];
  // a cobertura por ângulo numa tabela (só para a sombra: 25 mil lugares × 22 passos de cobEm pesavam metade da conta dos
  // lugares no CI; 4096 ângulos = 0,09°, menos de 0,2 m na borda da sombra)
  // (_cobMin/_cobMax: a cobertura mais baixa e a mais alta da tabela; _cobR0/_cobR1: a menor borda de dentro e a maior de
  // fora — um raio fora delas não está debaixo de cobertura nenhuma da tabela: null sem o ângulo)
  let _cobTab = null, _cobMin = Infinity, _cobMax = -Infinity, _cobR0 = Infinity, _cobR1 = -Infinity;
  const NCT = 4096;
  function tabelaCob() {
    _cobTab = new Array(NCT);
    for (let i = 0; i < NCT; i++) {
      const c = (_cobTab[i] = cobEm(-Math.PI + (2 * Math.PI * (i + 0.5)) / NCT));
      if (c) { _cobMin = Math.min(_cobMin, c.yFora, c.yDentro); _cobMax = Math.max(_cobMax, c.yFora, c.yDentro); _cobR0 = Math.min(_cobR0, c.dentro); _cobR1 = Math.max(_cobR1, c.fora); }
    }
  }
  function alturaCobSombra(x, z) {
    if (!_cobTab) tabelaCob();
    const r = Math.hypot(x, z);
    if (r > _cobR1 || r < _cobR0) return null;
    const th = Math.atan2(z, x);
    let i = Math.floor(((th + Math.PI) / (2 * Math.PI)) * NCT);
    const c = _cobTab[i < 0 ? 0 : i >= NCT ? NCT - 1 : i];
    if (!c) return null;
    if (r < c.dentro || r > c.fora) return null;
    if (abertos && !temArquibancada(...pontoNaMesmaFileira(x, z))) return null;
    return lerp(c.yFora, c.yDentro, (c.fora - r) / (c.fora - c.dentro));
  }
  function luzDoSol(x, y, z) {
    if (C.tipo === 'nenhuma') return 1;
    // o raio até o sol: passa pela chapa da cobertura (de baixo para cima) em algum passo? (A altura da chapa é a mistura de
    // yFora e yDentro: fica entre a mais baixa e a mais alta da tabela — _cobMin e _cobMax. O raio só sobe: o passo que
    // termina mais de 1 m abaixo da faixa de ±0,3 m da mais baixa não passa por ela — nem se pergunta —, e com o começo do
    // passo 1 m acima da faixa da mais alta nenhum passo dali em diante passa — a resposta é 1. A margem de 1 m cobre o
    // arredondamento da mistura; as mesmas respostas dos passos pulados.)
    if (!_cobTab) tabelaCob();
    for (let t = 3; t <= 66; t += 3) {
      if (y + SOLD[1] * (t - 3) > _cobMax + 1.3) return 1;
      if (y + SOLD[1] * t < _cobMin - 1.3) continue;
      const yc = alturaCobSombra(x + SOLD[0] * t, z + SOLD[2] * t);
      if (yc != null && y + SOLD[1] * t >= yc - 0.3 && y + SOLD[1] * (t - 3) <= yc + 0.3) return 0.66;
    }
    return 1;
  }

  // ---------------------------------------------------------------- fachada (o pré-jogo)
  const recuoFach = 2.6;
  /** Raio da face de fora da fachada no ângulo th (nos cantos abertos: a de trás da arquibancada dele). */
  // o TALUDE (os estádios num buraco do terreno ou cercados de barrancos: o Café, o Centenario): em vez do paredão, o
  // barranco de grama (ou de pedra) do topo da arquibancada até o chão, dTal m para fora; a entrada no lado de cá
  const talude = !abertos && F.fachada.estilo === 'talude';
  const dTal = th => (talude ? clamp(0.95 * yTopo(th), 5, 20) : 0);
  const rFach = th => rB(th) + recuoFach + dTal(th);
  const yFach = th => Math.max(yTopo(th) + 2.6, 8);
  // a CASCA (a pele de almofadas da Allianz Arena, a membrana que sobe até a cobertura): a fachada de membrana com a
  // cobertura fechada sai do chão um pouco para fora, abaulada, e dobra para dentro até a borda de fora da cobertura
  const casca = !abertos && !talude && F.fachada.casca !== false && (F.fachada.estilo === 'membrana' || F.marcas.some(m => m.tipo === 'pele_led')) && (F.cobertura.tipo === 'total' || F.cobertura.tipo === 'retratil' || F.cobertura.tipo === 'anel');
  const BOJO = 7;
  /** O perfil da casca no ângulo th: [[r, y]…] do chão até a borda da cobertura (ou null sem casca). */
  function perfilCasca(th) {
    if (!casca) return null;
    const c = cobEm(th), r0 = rFach(th), yt = c ? c.yFora + 0.6 : yFach(th), rt = c ? c.fora - 0.4 : r0;
    const out = [];
    for (let i = 0; i <= 6; i++) { const u = i / 6, a = u * Math.PI; out.push([r0 + BOJO * Math.sin(a * 0.62) * (1 - u * 0.35) + (rt - r0) * u * u, yt * (1 - Math.cos(a)) / 2]); }
    return out;
  }

  // ---------------------------------------------------------------- lugares da torcida
  // quantos torcedores desenhados: ~1 por lugar até ~20 mil; nos grandes, até 30 mil (cada um vale vários lugares)
  // (item 69, PR 4: o torcedor na escala de gente — até TORCEDOR_ESC, com o sorteio de ± 8% dentro da escala do impostor,
  // 1,25 — e mais gente nos grandes no lugar de esticar: o teto 25,5 → 30 mil e 0,6 → 0,75 da capacidade)
  const nAlvo = Math.round(Math.min(TETO_LUGARES, 0.75 * F.capacidade + 6000));
  const T0 = Math.max(...LD.map(l => l.prof));
  // a área das cadeiras (m², só os trechos de cadeira: sem as faces e os corredores entre os anéis)
  const areaCadeiras = (() => {
    let A = 0;
    const N = 720;
    for (let i = 0; i < N; i++) {
      const th = -Math.PI + (2 * Math.PI * (i + 0.5)) / N;
      const a = rF(th), b = rB(th);
      if (b - a < 2.5) continue;
      const [px, pz] = ponto(th, 0.02);
      if (!temArquibancada(px, pz)) continue;
      A += ((b * b - a * a) / 2) * ((2 * Math.PI) / N) * 0.93;
    }
    return A;
  })();
  // o espaço de cada torcedor desenhado: ~0,66 m² × k² (k ≥ 0,85; até 1,35 o boneco cresce, depois só se espaçam)
  const kEsp = clamp(Math.sqrt((areaCadeiras * 0.8) / (nAlvo * 0.66)), 0.85, 2.6);
  const ESC = clamp(kEsp, TORCEDOR_ESC[0], TORCEDOR_ESC[1]);
  const PASSO = 0.72 * kEsp, FILA = clamp(0.92 * kEsp, 0.8, 1.7);
  const NF = Math.max(8, Math.round(T0 / FILA));
  // ---------------------------------------------------------------- a grade das cadeiras (item 69)
  // As fileiras de ~0,8 m em cada faixa do perfil (os anéis de todos os lados: sAneis; o número pela profundidade média;
  // as faces dos camarotes, de 0,4 cm de s, ficam sem fileira) e, em cada uma, as cadeiras de ≥ 0,5 m entre as escadas
  // do ladrilho de 12 m (2 escadas de 1,2 m: render/estadio-generico.js). Fonte única da textura das cadeiras, do degrau em
  // escada e dos lugares da torcida. Nos cantos fechados o u é o arco no meio (uTh); nos abertos, o x (lados) ou o z (fundos).
  const mtG = T.largura / 2 + 0.4, topoTunelG = T.altura + T.laje + 0.3;
  let _grade = null;
  function grade() {
    if (_grade) return _grade;
    const N = 720;
    let soma = 0, nn = 0;
    for (let i = 0; i < N; i++) {
      const th = -Math.PI + (2 * Math.PI * (i + 0.5)) / N, D = rB(th) - rF(th);
      if (D < 2.5) continue;
      const [px, pz] = ponto(th, 0.02);
      if (!temArquibancada(px, pz)) continue;
      soma += D; nn++;
    }
    const profMedia = nn ? soma / nn : 20;
    // as faixas de cadeira: os trechos do perfil entre as faces (as faixas de < 0,01 de s: a face dos camarotes ou do anel)
    // — os nós intermediários (as quebras de inclinação) ficam dentro da faixa (o degrau segue o perfil pelos bicos)
    const faixasS = [];
    for (let i = 0; i + 1 < sAneis.length; i++) {
      if (sAneis[i + 1] - sAneis[i] <= 0.01) continue;
      const u = faixasS[faixasS.length - 1];
      if (u && Math.abs(u[1] - sAneis[i]) < 1e-9) u[1] = sAneis[i + 1]; else faixasS.push([sAneis[i], sAneis[i + 1]]);
    }
    // o perímetro de uma fileira (a meia do ladrilho: 6 m no meio da profundidade, nos cantos fechados)
    // (os N + 1 ângulos são os mesmos em toda fileira: rF, rB, o cosseno e o seno de cada um uma vez — as contas de ponto)
    let PA = null, PB = null, PC = null, PS = null;
    const perim = sm => {
      if (!PA) {
        PA = new Float64Array(N + 1); PB = new Float64Array(N + 1); PC = new Float64Array(N + 1); PS = new Float64Array(N + 1);
        for (let i = 0; i <= N; i++) { const th = -Math.PI + (2 * Math.PI * i) / N; PA[i] = rF(th); PB[i] = rB(th); PC[i] = Math.cos(th); PS[i] = Math.sin(th); }
      }
      let t = 0, px = 0, pz = 0;
      for (let i = 0; i <= N; i++) { const r = PA[i] + sm * (PB[i] - PA[i]), x = r * PC[i], z = r * PS[i]; if (i) t += Math.hypot(x - px, z - pz); px = x; pz = z; }
      return t;
    };
    const p05 = abertos ? 1 : perim(0.5);
    const Lu = abertos ? 0 : arcoMeio(Math.PI) - arcoMeio(-Math.PI);
    const trs = abertos
      ? [0, 1, 2, 3].filter(k => LD[k].prof > 0).map(k => {
        const lim = (k === 0 || k === 3 ? XP : ZP) / 12;
        return { k, u0: -lim, u1: lim, uDe: (th, sm) => { const [x, z] = ponto(th, sm); return (k === 0 || k === 3 ? x : z) / 12; }, thDe: (u, sm) => thDoAlvoRapido(k, sm, 12 * u) };
      })
      : [(() => {
        // a inversa do arco no meio (tabela)
        const M = 4096, us = new Float64Array(M + 1);
        for (let i = 0; i <= M; i++) us[i] = arcoMeio(-Math.PI + (2 * Math.PI * i) / M) / 12;
        const thDe = u => {
          let lo = 0, hi = M;
          const uu = clamp(u, us[0], us[M]);
          while (hi - lo > 1) { const m = (lo + hi) >> 1; if (us[m] <= uu) lo = m; else hi = m; }
          return -Math.PI + (2 * Math.PI * (lo + (uu - us[lo]) / ((us[hi] - us[lo]) || 1))) / M;
        };
        return { k: -1, u0: us[0], u1: us[M], uDe: th => arcoMeio(th) / 12, thDe };
      })()];
    void Lu;
    // (a meia de cada s uma vez só: o corredor e as cadeiras da fileira pedem a mesma — o perímetro de 720 trechos)
    const _meia = new Map();
    const meia = sm => { let v = _meia.get(sm); if (v === undefined) { v = abertos ? 6 : (6 * perim(sm)) / p05; _meia.set(sm, v); } return v; };
    _grade = criarGradeAnel({
      faixas: faixasS, profMedia,
      // as fileiras POR METRO (item 69, PR 4): 0,8 m pela perpendicular em todo lado; o lado mais raso tem menos fileiras
      metrico: { dS, sD, dp, amostras },
      // (pontoBorda: as bordas da cadeira — o ponto sem guardar o θ, que não se repete: o do assento fica guardado para o
      // existe, que pede o bico e o fundo da fileira no mesmo θ)
      perfil: (s2, th) => perfil(s2, th), ponto, pontoBorda, setor,
      vDe: s2 => 0.04 + 0.93 * clamp(s2, 0, 1),
      trechos: trs,
      // a escada radial de ~1,2 m em TODA fileira (FIFA 2022 e Green Guide para obra nova; NT 12 do CBMGO 4.3: 1,20 m; a
      // largura da escada muda pela volta com a curva — o alvo 1,3 m a deixa entre 1,1 e 1,8 m, os limites do Green Guide)
      // e as duas por ladrilho de 12 m de antes (~9 cadeiras entre escadas: menos que as 24–28 dos estádios de verdade —
      // decisão do dono, FILA "Depende do dono" 11). Antes, a fração fixa do arco no meio: 0,66 m na frente, 2,15 m atrás
      corredorDe: r => clamp(ESCADA_G / meia(r.sAssento), 0.04, 0.5),
      meiaMedia: meia,
      existe: (th, r, x, z, y, L, geo) => {
        rFrB(th);
        if (_rb - _ra < 2.5 || !temArquibancada(x, z)) return false;
        if (tipoEm(ladoEm(th), L[2]) !== 0) return false;
        if (z > 0 && Math.abs(x) < mtG && y < topoTunelG) return false;
        // a fileira ali, pela perpendicular dela (o rumo da cadeira): ≥ 0,6 m (o encosto não entra no espelho de trás), o
        // caimento ≤ 34° (Green Guide, com cadeira) e a cadeira ≥ 0,42 m (a 3D não encosta na vizinha) — o perfil e as
        // fileiras por metro já dão isso nos lados; nos cantos (a mistura dos lados, a quina da 1ª fileira) a cadeira sai
        const [x0, z0] = ponto(th, L[0]), [x1, z1] = ponto(th, L[1]);
        const prof = Math.abs((x1 - x0) * Math.cos(geo.rumo) + (z1 - z0) * Math.sin(geo.rumo));
        if (prof < FILEIRA_MIN || geo.larg < LARG_MIN || perfil(L[1], th) - y > prof * TAN_MAX) return false;
        // a ÚLTIMA fileira da faixa no θ, nos cantos PARCIAIS (item 142): ela fica com a sobra até o fim da faixa (a prof
        // dela passa dos 0,6 m pela sobra). No canto parcial a mistura dos lados é mais curta (BL 9°), a profundidade por
        // metro muda depressa com o θ e, nas arquibancadas fundas de 2 anéis (o Pedro Bidegain, o Fritz-Walter), as
        // fileiras viram espirais: as últimas de θ vizinhos, de fileiras diferentes, caem na mesma linha, lado a lado, e o
        // mergulho do canto as deixa na mesma altura (a cadeira 3D de uma em cima da outra). Ali a fileira da frente, no
        // mesmo θ, fica a menos de 0,6 m pela perpendicular (o rumo): a cadeira da última fileira só existe com os 0,6 m até
        // a da frente, como as outras fileiras (nelas a conta de cima já dá isso: a prof é o mesmo passo). (Nos cantos
        // fechados e abertos a mesma regra tiraria 1 a 7 cadeiras de 65 estádios sem cadeira sobreposta: fica só aqui.)
        if (parciais && r.iFaixa > 0 && L[1] === faixasS[r.faixa][1]) {
          const sF = sD(th, dS(th, faixasS[r.faixa][0]) + (r.iFaixa - 1) * CADEIRA.fileira), [xf, zf] = ponto(th, sF), [xa, za] = ponto(th, L[0]);
          if (Math.abs((xa - xf) * Math.cos(geo.rumo) + (za - zf) * Math.sin(geo.rumo)) < FILEIRA_MIN) return false;
        }
        // nada de cadeira dentro de um sólido da planta, do assento ao pulo de quem está de pé: o arco das marcas (as pontas
        // dele descem até a arquibancada: o Dragão), as colunas, a cobertura baixa demais (o sólido inteiro só perto de algum)
        // (as 4 alturas na mesma coluna do sólido: as contas de (x, z) uma vez só — colunaSolido; a mesma resposta)
        if (pertoDeObstaculo(x, y, z, th)) { const K = colunaSolido(x, z, 0, true, false); for (const h of ALTURAS_CAD) if (solidoNaAltura(K, y + h)) return false; }
        return true;
      },
    });
    return _grade;
  }
  // a profundidade pela PERPENDICULAR da fileira (as fileiras por metro): a fileira s no ângulo th é a interpolação radial
  // entre rF e rB, e a distância entre duas vizinhas é (rB − rF)·cos β·ds — β, o ângulo entre o raio e a normal da fileira
  // (o da 1ª e o da última, linear em s). dS e a inversa sD analíticas (uma parábola em s).
  const ESCADA_G = 1.3, TAN_MAX = Math.tan(CAIMENTO.max * RAD), FILEIRA_MIN = 0.6, LARG_MIN = 0.42;
  // as alturas acima do piso da cadeira que não podem cair num sólido: o assento, a cabeça sentado, de pé e no pulo
  const ALTURAS_CAD = [0.45, 1.3, 1.85, 2.15];
  // o filtro rápido (a carga: o sólido inteiro em cada cadeira triplicava o tempo dos lugares): as marcas, as torres e a
  // cobertura em discos/caixas no chão com folga, numa grade de 8 m; a parte de baixo da cobertura por ângulo
  let _obst = null;
  function obstaculos() {
    if (_obst) return _obst;
    const CEL = 8, grade8 = new Map(), caixas = [];
    let sempre = false;
    const disco = (x, z, r) => {
      for (let i = Math.floor((x - r) / CEL); i <= Math.floor((x + r) / CEL); i++) for (let j = Math.floor((z - r) / CEL); j <= Math.floor((z + r) / CEL); j++) {
        const k = i * 4096 + j; const l = grade8.get(k); if (l) l.push([x, z, r]); else grade8.set(k, [[x, z, r]]);
      }
    };
    for (const t of TORRES) {
      if (t.larga) { caixas.push([-64, t.z - 5, 64, t.z + 5]); continue; }
      disco(t.x, t.z, (t.poste ? 2.2 : 3.4) + 2);
    }
    for (const m of MARCAS_P) {
      if (m.tipo === 'colunas') for (const cc of m.colunas) disco(cc.r0 * Math.cos(cc.th), cc.r0 * Math.sin(cc.th), m.larg + 3);
      else if (m.tipo === 'mastros') for (const t of m.mastros) disco(t.x, t.z, 3.6);
      else if (m.tipo === 'torres' || m.tipo === 'rampas_espiral') for (const t of m.torres) disco(t.x, t.z, t.raio + 3.2);
      else if (m.tipo === 'arco') {
        const sl = [-1, 1, -1, 1][m.k];
        for (let ao = -m.meia - 1; ao <= m.meia + 1; ao += 1) disco(m.lado ? ao : sl * m.dist, m.lado ? sl * m.dist : ao, m.raio + 3);
      } else if (m.tipo === 'telao') disco(m.x, m.z, m.larg / 2 + 3);
      else if (m.tipo === 'estatua' || m.tipo === 'bola') disco(m.x, m.z, (m.raio ?? 3.5) + 3);
      else if (m.tipo === 'cupula') disco(m.x, m.z, m.raio + 3);
      else if (m.tipo === 'vigas') caixas.push([-(m.hx + 27), -(m.hz + 27), m.hx + 27, m.hz + 27]);
      else if (m.tipo !== 'cubo') sempre = true;
    }
    // a parte de baixo da cobertura em cada ângulo (o menor y da chapa e da treliça; a mesma tabela da sombra, e o
    // vizinho de cada lado)
    const N = 1440, baixo = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      let b = Infinity;
      for (const d of [-0.6, 0, 0.6]) { const c = cobEm(-Math.PI + (2 * Math.PI * (i + 0.5 + d)) / N); if (c) b = Math.min(b, Math.min(c.yFora, c.yDentro) - 3.6 - 1.2); }
      baixo[i] = b;
    }
    return (_obst = { CEL, grade8, caixas, sempre, baixo, N });
  }
  function pertoDeObstaculo(x, y, z, th) {
    const O = obstaculos();
    if (O.sempre) return true;
    const ib = Math.min(O.N - 1, Math.max(0, Math.floor(((th + Math.PI) / (2 * Math.PI)) * O.N)));
    if (y + 2.15 + 0.5 >= O.baixo[ib]) return true;
    for (const [a, b, c, d] of O.caixas) if (x >= a && x <= c && z >= b && z <= d) return true;
    const l = O.grade8.get(Math.floor(x / O.CEL) * 4096 + Math.floor(z / O.CEL));
    if (l) for (const [cx, cz, r] of l) if (Math.hypot(x - cx, z - cz) <= r) return true;
    return false;
  }
  const cosDe = fr => tabela(th => { const e = 0.01, r = fr(th), d = (fr(th + e) - fr(th - e)) / (2 * e); return 1 / Math.sqrt(1 + (d / r) ** 2); });
  let _cF = null, _cB = null;
  // (guarda o último θ: a fileira da cadeira, os limites dela e as inversas pedem o mesmo θ em seguida — a mesma conta;
  // quem chama só lê o par na hora — dS, sD e os limites da grade —, então o par mora num espaço só)
  let _dpTh;
  const _dpV = [0, 0];
  // (as 4 tabelas no mesmo θ com um índice só)
  const dp = th => {
    if (Object.is(th, _dpTh)) return _dpV;
    if (!_cF) { _cF = cosDe(rF); _cB = cosDe(rB); }
    indiceTabela(th);
    const i = _ti, w = _tw, CF = _cF.t, CB = _cB.t;
    const D = (TB[i] + (TB[i + 1] - TB[i]) * w) - (TF[i] + (TF[i + 1] - TF[i]) * w);
    _dpTh = th;
    _dpV[0] = D * (CF[i] + (CF[i + 1] - CF[i]) * w); _dpV[1] = D * (CB[i] + (CB[i + 1] - CB[i]) * w);
    return _dpV;
  };
  function dS(th, s) { const [a, b] = dp(th); return a * s + ((b - a) * s * s) / 2; }
  function sD(th, d) {
    const [a, b] = dp(th), q = b - a;
    if (Math.abs(q) < 1e-9 * Math.max(1, a)) return d / Math.max(1e-9, a);
    const disc = a * a + 2 * q * d;
    return disc <= 0 ? -a / q : (-a + Math.sqrt(disc)) / q;
  }
  const amostras = (() => {
    const out = [];
    for (let i = 0; i < 720; i++) {
      const th = -Math.PI + (2 * Math.PI * (i + 0.5)) / 720;
      if (rB(th) - rF(th) < 2.5) continue;
      const [px, pz] = ponto(th, 0.02);
      if (temArquibancada(px, pz)) out.push(th);
    }
    return out;
  })();
  /** O índice do trecho da grade do ponto (x, z): 0 nos cantos fechados; nos abertos, o do lado dele. */
  const trechoDe = (x, z) => (abertos ? Math.max(0, grade().trechos.findIndex(t => t.k === setor(x, z))) : 0);
  /** O piso do degrau (y) da fileira que contém o ponto (x, z) — onde o torcedor senta (null fora das cadeiras). */
  function pisoEm(x, z) {
    const th = Math.atan2(z, x), G = grade(), r = G.fileiraDe(sDe(x, z), th), L = r && G.limites(r, th);
    return L ? perfil(L[0], th) : null;
  }
  function gerarLugares() {
    const lista = [], vistos = new Set(), G = grade();
    const mt = T.largura / 2 + 0.4, topoTunel = T.altura + T.laje + 0.3;
    const M = 4320;
    const lentes = PLANOS_LENTES(), ARCOS = MARCAS_P.filter(m => m.tipo === 'arco');
    // as amostras da volta são as mesmas em toda fileira: o θ, rF, rB, o cosseno e o seno de cada uma calculados uma vez (as
    // mesmas contas de ponto(θ, s): r = rF + s·(rB − rF), (r·cos θ, r·sin θ))
    const TH = new Float64Array(M + 1), RA = new Float64Array(M + 1), RB = new Float64Array(M + 1), CO = new Float64Array(M + 1), SE = new Float64Array(M + 1);
    for (let i = 0; i <= M; i++) { const th = -Math.PI + (2 * Math.PI * i) / M; TH[i] = th; RA[i] = rF(th); RB[i] = rB(th); CO[i] = Math.cos(th); SE[i] = Math.sin(th); }
    for (let j = 0; j < NF; j++) {
      const f = NF - 1 - j;            // 0 = a de cima
      let acum = PASSO * h2(j, 77), px = 0, pz = 0, ini = true;
      for (let i = 0; i <= M; i++) {
        const th = TH[i];
        const a = RA[i], b = RB[i], Dl = b - a;
        if (Dl < 2.5) { ini = true; continue; }
        // a fileira j só existe onde a arquibancada é funda o bastante (nos lados rasos as de cima somem)
        const s = ((j + 0.5) * FILA) / Dl;
        if (s > 1) { ini = true; continue; }
        const r0 = a + s * (b - a), x = r0 * CO[i], z = r0 * SE[i];
        if (!ini) acum += Math.hypot(x - px, z - pz);
        px = x; pz = z; ini = false;
        if (acum < PASSO) continue;
        acum -= PASSO;
        if (!temArquibancada(x, z)) continue;
        const k = setor(x, z);
        if (tipoEm(ladoEm(th), s) !== 0) continue;
        // a cadeira da grade em que o lugar cai (item 69: o torcedor senta no assento dela; na escada — os corredores da
        // textura, a cada 12 m — nada) e a boca do túnel
        const cad = G.assentoEm(th, s, trechoDe(x, z), true);
        if (!cad || vistos.has(cad.chave)) continue;
        const { y } = cad;
        if (z > 0 && Math.abs(cad.x) < mt && y < topoTunel) continue;
        if (lentes(cad.x, y, cad.z)) continue;
        // ninguém com a cabeça no arco das marcas (as pontas dele descem até a arquibancada: o Dragão)
        if (ARCOS.length && ARCOS.some(m => arcoPerto(m, cad.x, y + 1.7 * ESC, cad.z, 0.4))) continue;
        const hs = h2(i, j * 31 + 7);
        // as cadeiras soltas à mostra (as brechas) e a última fileira (debaixo do parapeito) vazia
        if (hs < 0.06 || s > 0.985) continue;
        if (dividida && Math.abs(x) < 3 && (k === 0 || k === 3)) continue;
        let im = -1;
        if (k === 0 && !dividida && j >= NF - 36) {
          const pp = psi(x, z), uu = clamp((pp + 135) / 90, 0, 1);
          im = Math.min(249, Math.floor(uu * 250)) + Math.min(35, NF - 1 - j) * 250;
        }
        vistos.add(cad.chave);
        lista.push(k, f, i, cad.x, y, cad.z, ESC, im, luzDoSol(cad.x, y + 1.2, cad.z));
      }
    }
    // o teto da torcida (TETO_LUGARES, 30 mil: a Alta do celular): acima dele sai um a cada tanto, sem buraco (pelo sorteio fixo)
    if (lista.length / 9 > TETO_LUGARES) {
      const k = TETO_LUGARES / (lista.length / 9);
      let w = 0;
      for (let i = 0; i < lista.length; i += 9) if (h2(i / 9, 9173) < k) { for (let c = 0; c < 9; c++) lista[w + c] = lista[i + c]; w += 9; }
      lista.length = w;
    }
    const n = lista.length / 9;
    return {
      n, fileiras: NF, dividida,
      iterar(cadeira) { for (let i = 0; i < lista.length; i += 9) cadeira(lista[i], lista[i + 1], lista[i + 2], lista[i + 3], lista[i + 4], lista[i + 5], lista[i + 6], lista[i + 7], lista[i + 8]); },
    };
  }
  let _lugares = null;

  // ---------------------------------------------------------------- marcas próprias (arco, torres, mastros, telões)
  const rMax = Math.max(...Array.from({ length: 72 }, (_, i) => rFach(-Math.PI + (i * Math.PI) / 36))) + (casca ? BOJO : 0);
  const yMax = Math.max(...LADOS.map((_, k) => topoLado(k)));
  const MARCAS_P = montarMarcas();
  // as marcas que o sólido confere em cada laço (as outras — a pele de LED, os refletores, que estão em TORRES… — não entram
  // em nenhum teste dele: fora da lista, a mesma resposta)
  const MARCAS_SOL1 = [], MARCAS_SOL2 = [];
  MARCAS_P.forEach((m, i) => {
    if (m.tipo === 'vigas' || m.tipo === 'cubo' || m.tipo === 'telao') MARCAS_SOL1.push(i);
    if (['torres', 'rampas_espiral', 'bola', 'portal', 'mastros', 'arco', 'estatua', 'colunas', 'cupula'].includes(m.tipo)) MARCAS_SOL2.push(i);
  });
  function montarMarcas() {
    const out = [];
    const angLado = { la: -Math.PI / 2, fa: 0, fb: Math.PI, ca: Math.PI / 2 };
    for (const m of F.marcas) {
      if (m.tipo === 'arco') {
        // o arco por cima de uma arquibancada (Wembley: 133 m de altura, inclinado sobre a norte) — de ponta a ponta do lado
        const k = LADOS.indexOf(m.lado ?? 'la'), th = angLado[m.lado ?? 'la'];
        const lado = k === 0 || k === 3;
        const meia = (lado ? Math.max(Fr.fa, Fr.fb) + LD[1].prof * 0.6 : Math.max(Fr.la, Fr.ca) + LD[0].prof * 0.6) + 8;
        const dist = rB(th) * 0.92;
        out.push({ tipo: 'arco', k, lado, meia, dist, alto: m.alto || Math.max(yMax + 50, meia * 0.85), raio: 3.6, cor: m.cor ?? '#e9eaea' });
      } else if (m.tipo === 'torres' || m.tipo === 'rampas_espiral') {
        // torres cilíndricas em volta da fachada (as do San Siro: 11 torres com a rampa em espiral, 50 m); as sem rampa
        // (as de circulação) coladas na fachada; com lado, atrás do meio dele (n 1 = a torre única do Centenario)
        const esp = m.tipo === 'rampas_espiral', raio = esp ? 8.5 : 6, lista = [];
        const ths = [];
        if (m.lado) {
          const k = LADOS.indexOf(m.lado), n = m.n || 1, span = n === 1 ? 0 : (k === 0 || k === 3 ? 0.6 * CAMPO.meioX : 0.55 * CAMPO.meioZ);
          for (let i = 0; i < n; i++) ths.push(thNoLado(k, n === 1 ? 0 : -span + (2 * span * i) / (n - 1)));
        } else {
          const n = m.n || (esp ? 11 : 4);
          for (let i = 0; i < n; i++) ths.push(n === 4 ? (-135 + 90 * i) * RAD : -Math.PI + ((i + 0.5) * 2 * Math.PI) / n);
        }
        for (const th of ths) {
          // fora da fachada também nos ângulos vizinhos (perto dos cantos o raio muda depressa)
          let rf = 0; for (let d = -14; d <= 14; d += 2) rf = Math.max(rf, rFach(th + d * RAD));
          const r = rf + (esp ? raio + 3 : raio * 0.62 + 0.6);
          lista.push({ x: r * Math.cos(th), z: r * Math.sin(th), raio, alto: m.alto || yMax + (esp ? 6 : 2) });
        }
        out.push({ tipo: m.tipo, torres: lista, espiral: esp, cor: m.cor ?? '#b9b5aa' });
      } else if (m.tipo === 'mastros') {
        // os mastros (pilones) por fora que seguram a cobertura pelos cabos (os 8 amarelos do Signal Iduna Park)
        const n = m.n || 8, lista = [];
        for (let i = 0; i < n; i++) {
          const th = -Math.PI + ((i + 0.5) * 2 * Math.PI) / n, r = rFach(th) + 6;
          lista.push({ x: r * Math.cos(th), z: r * Math.sin(th), th, alto: m.alto || yMax + 22 });
        }
        out.push({ tipo: 'mastros', mastros: lista, cor: m.cor ?? '#f2c21b' });
      } else if (m.tipo === 'colunas') {
        // as colunas da fachada (as 60 treliçadas do Castelão, os pórticos do Mineirão, as 288 do Mané Garrincha): em pé
        // em volta, do chão até passar da borda da cobertura (ou do topo), a curva para fora pelo `alto` extra
        const n = m.n || 60, lista = [];
        for (let i = 0; i < n; i++) {
          const th = -Math.PI + ((i + 0.5) * 2 * Math.PI) / n;
          if (abertos && !temArquibancada(...ponto(th, 1))) continue;
          const c = cobEm(th), r0 = rFach(th) + (casca ? BOJO : 0) + 1.2;
          lista.push({ th, r0, y1: Math.max(yFach(th), c ? c.yFora : 0) + (m.alto ? 0 : 2.5), alto: m.alto || 0 });
        }
        out.push({ tipo: 'colunas', colunas: lista, cor: m.cor ?? '#eef0f0', larg: n > 120 ? 0.9 : 1.6 });
      } else if (m.tipo === 'vigas') {
        // as vigas-treliça gigantes por cima da cobertura em retângulo (as vermelhas do San Siro), com as pontas para fora
        const c0 = cobEm(-Math.PI / 2), c1 = cobEm(0);
        const hx = Math.max(CAMPO.meioX + 4, (c1 ? c1.dentro : Fr.fa) + 2), hz = Math.max(CAMPO.meioZ + 4, (c0 ? c0.dentro : Fr.la) + 2);
        out.push({ tipo: 'vigas', hx, hz, y: Math.max(...LADOS.map((_, k) => topoLado(k))) + (C.folga ?? 6) + 6, alto: 7, cor: m.cor ?? '#c62828' });
      } else if (m.tipo === 'telao' && m.lado === 'cantos') {
        // um telão em cada canto (o Estádio Total Match: os 4 telões de canto das arenas de hoje — M&T Bank Stadium, Bryant-
        // Denny —, fora da linha da bola alta: pendurados debaixo da borda de dentro da cobertura sobre a arquibancada do canto,
        // nunca sobre o campo), na diagonal da 1ª fileira (thDivisa), virados para o meio; 16:9
        if (abertos) continue;
        const alt = m.alto ? clamp(m.alto, 4, 12) : 8.4, larg = alt * 16 / 9;
        for (const th of thDivisa) {
          const c = cobEm(th);
          let r = rB(th) + 1.4, y = yTopo(th) + 1.2 + alt / 2 + 0.4, pendurado = false;
          if (c) {
            for (const dd of [6, 3, 9, 12]) {
              const rr = c.dentro + dd, yc = lerp(c.yFora, c.yDentro, (c.fora - rr) / (c.fora - c.dentro)) - 1.8 - alt / 2;
              const sAbaixo = clamp((rr - rF(th)) / Math.max(1e-6, rB(th) - rF(th)), 0, 1);
              if (yc - alt / 2 >= perfil(sAbaixo, th) + 3.2) { r = rr; y = yc; pendurado = true; break; }
            }
            if (!pendurado) { r = c.fora - 2; y = c.yFora + 1.2 + alt / 2; }
          }
          out.push({ tipo: 'telao', k: ladoEm(th), canto: true, x: r * Math.cos(th), z: r * Math.sin(th), y, th, larg, alt, pendurado });
        }
      } else if (m.tipo === 'telao') {
        // telões em cima dos fundos (um em cada; com lado, só nele)
        const ks = m.lado ? [LADOS.indexOf(m.lado)] : [1, 2];
        for (const k of ks) {
          if (LD[k].prof <= 0) continue;
          const th = [-Math.PI / 2, 0, Math.PI, Math.PI / 2][k], alt = 7, larg = clamp(LD[k].prof * 0.9, 12, 30);
          // pendurado debaixo da borda de dentro da cobertura (o telão dos estádios cobertos); sem cobertura, em cima da
          // arquibancada, atrás do parapeito, nos postes
          const c = cobEm(th);
          let r = rB(th) + 1.4, y = topoLado(k) + 1.2 + alt / 2 + 0.4;
          let pendurado = false;
          if (c) {
            for (const dd of [5, 2.5, 8, 11]) {
              const rr = c.dentro + dd, yc = lerp(c.yFora, c.yDentro, (c.fora - rr) / (c.fora - c.dentro)) - 1.8 - alt / 2;
              const sAbaixo = clamp((rr - rF(th)) / Math.max(1e-6, rB(th) - rF(th)), 0, 1);
              if (yc - alt / 2 >= perfil(sAbaixo, th) + 3.2) { r = rr; y = yc; pendurado = true; break; }
            }
            // sem vão debaixo da cobertura: em cima dela, na borda de fora (o telão de cima do teto)
            if (!pendurado) { r = c.fora - 2; y = c.yFora + 1.2 + alt / 2; }
          }
          out.push({ tipo: 'telao', k, x: r * Math.cos(th), z: r * Math.sin(th), y, th, larg, alt, pendurado });
        }
      } else if (m.tipo === 'estatua' || m.tipo === 'bola') {
        // na praça da entrada principal; mais de uma (estátuas e a bola gigante): lado a lado
        const ne = out.filter(o => o.tipo === 'estatua' || o.tipo === 'bola').length;
        const x = [0, -16, 16, -32, 32][ne % 5], z = rFach(Math.PI / 2) + 34 + (ne > 2 ? 10 : 0);
        if (m.tipo === 'bola') out.push({ tipo: 'bola', x, z, raio: clamp((m.alto || 3.5) / 2, 1, 6), y0: 1.4 });
        else out.push({ tipo: 'estatua', x, z, alto: m.alto || 9 });
      } else if (m.tipo === 'cubo') {
        // o cubo de vídeo pendurado no meio do campo (Veltins-Arena), debaixo da altura da borda de dentro da cobertura
        if (!cobContinua) continue;
        const ys = [-Math.PI / 2, 0, Math.PI, Math.PI / 2].map(th => cobEm(th)).filter(Boolean).map(c => c.yDentro);
        if (!ys.length) continue;
        out.push({ tipo: 'cubo', lado: 9, alt: 6, y: Math.min(...ys) - 7 });
      } else if (m.tipo === 'cupula') {
        // um ginásio de cúpula ao lado (o Maracanãzinho do Mineirinho, o Ginásio do Ibirapuera…)
        const th = angLado[m.lado ?? 'fb'], r = rFach(th) + 90;
        out.push({ tipo: 'cupula', x: r * Math.cos(th), z: r * Math.sin(th), raio: 48, parede: 9, alto: 18 });
      } else if (m.tipo === 'relogio') {
        out.push({ tipo: 'relogio', k: LADOS.indexOf(m.lado ?? 'fb') });
      } else if (m.tipo === 'pele_led') {
        out.push({ tipo: 'pele_led', cor: m.cor ?? F.fachada.led ?? '#e03030' });
      }
    }
    if (talude) {
      // a entrada principal no barranco do lado de cá: o bloco de concreto com os portões (a placa do nome em cima)
      const zf = rFach(Math.PI / 2);
      out.push({ tipo: 'portal', hx: 22, z0: zf - Math.min(9, dTal(Math.PI / 2) * 0.6), z1: zf + 1.2, alto: 9 });
    }
    return out;
  }
  /** O θ da fileira s do lado k (0 lá, 1 fundo +x, 2 fundo −x, 3 cá) na posição u (x nos lados, z nos fundos). */
  function thNoLado(k, u, s = 1) {
    const [t0, t1] = [[-Math.PI, 0], [-Math.PI / 2, Math.PI / 2], [Math.PI / 2, 1.5 * Math.PI], [0, Math.PI]][k];
    let melhor = (t0 + t1) / 2, bd = Infinity;
    for (let i = 1; i < 360; i++) {
      let th = t0 + ((t1 - t0) * i) / 360;
      if (th > Math.PI) th -= 2 * Math.PI;
      const [x, z] = ponto(th, s), d = Math.abs((k === 0 || k === 3 ? x : z) - u);
      if (d < bd) { bd = d; melhor = th; }
    }
    return melhor;
  }

  // ---------------------------------------------------------------- sólidos (a câmera de cinema fica fora deles)
  /**
   * O ponto está dentro de algo sólido da forma (ou a menos de `f` m)? Nome ou null. `fora`: conta também a fachada, as
   * marcas e o entorno (o estádio do pré-jogo). `noTunel`: o corredor do túnel (livre).
   */
  function solido(x, y, z, f = 0.3, fora = true, noTunel = false) { return solidoNaAltura(colunaSolido(x, z, f, fora, noTunel), y); }
  /**
   * A COLUNA do sólido em (x, z) (item 69, PR 4: a carga dos lugares): as contas que só dependem de (x, z) e da folga — o
   * raio, o ângulo, a frente e o fundo, e (na 1ª vez que servem) o piso da arquibancada, o topo da parede de trás, a
   * cobertura e a fachada — guardadas para as alturas seguintes no mesmo ponto (a cadeira da grade confere 4: ALTURAS_CAD).
   * As mesmas contas na mesma ordem de antes (a resposta é a mesma, bit a bit); o solido de sempre é a coluna de uma altura.
   */
  function colunaSolido(x, z, f, fora, noTunel) {
    const th = Math.atan2(z, x);
    rFrB(th);
    return { x, z, f, fora, noTunel, r: Math.hypot(x, z), th, a: _ra, b: _rb, rf: rFach(th), arq: undefined, par: undefined, yc: undefined, baixo: 0, fach: undefined, tP: null, dM: null };
  }
  /** O sólido da coluna K na altura y (nome ou null): solido(x, y, z, ...) com as contas de (x, z) guardadas em K. */
  function solidoNaAltura(K, y) {
    const { x, z, f, noTunel, r, th, a, b, rf } = K;
    // o túnel do lado de cá entre a boca e a 1ª fileira (a pista: a caixa por cima da pista)
    if (z > 0 && Fr.ca > T.z + 0.5 && !noTunel && Math.abs(x) <= T.largura / 2 + 0.4 + f && z >= T.z - f && z <= Fr.ca + f && y <= T.altura + T.laje + f) return 'túnel (paredes)';
    if (r >= a - f && r <= b + f && !noTunel) {
      // (o piso da arquibancada debaixo do ponto; null: sem arquibancada ali)
      if (K.arq === undefined) {
        const s = clamp((r - a) / Math.max(1e-6, b - a), 0, 1);
        const [px, pz] = ponto(th, s);
        K.arq = b - a >= 2.5 && temArquibancadaFolga(px, pz, f) ? perfil(s, th) : null;
      }
      if (K.arq !== null && y <= K.arq + f) {
        return z > 0 && Math.abs(x) < T.largura / 2 + 0.4 + f && y < T.altura + T.laje + f ? 'túnel (paredes)' : 'arquibancada';
      }
    }
    // a parede de trás (o parapeito da última fileira) e o miolo até a fachada
    if (!noTunel && r > b - f && r <= (talude ? b + recuoFach : rf) + f && b - a >= 2.5) {
      if (K.par === undefined) { const [px, pz] = ponto(th, 1); K.par = temArquibancadaFolga(px, pz, f) ? yTopo(th) : null; }
      if (K.par !== null && y <= K.par + 1.3 + f) return 'parede de trás';
    }
    // cobertura (a chapa e a treliça da borda de dentro)
    if (K.yc === undefined) {
      // (sem folga, alturaCobEmFolga é alturaCobEm: a cobertura no ângulo da coluna uma vez só, para a altura e para a borda)
      const c0 = f <= 0 ? cobEm(th) : null;
      K.yc = f <= 0 ? alturaCobDe(c0, x, z, r) : alturaCobEmFolga(x, z, f);
      if (K.yc != null) {
        // a chapa (1,2 m) e, perto da borda de dentro, a treliça e a testeira penduradas embaixo dela
        const c = f <= 0 ? c0 : cobEm(th), uu = c ? (c.fora - r) / Math.max(1e-6, c.fora - c.dentro) : 0;
        K.baixo = uu > 0.85 ? (C.sust === 'trelica' ? 3.6 : 2.2) : 1.2;
      }
    }
    const yc = K.yc;
    if (yc != null) {
      if (y - yc <= 1.2 + f && yc - y <= K.baixo + f) return 'cobertura';
    }
    // torres de refletor (sem cobertura) (só as que alcançam a coluna em alguma altura, com a distância no chão: torresDaColuna)
    if (TORRES.length) {
      const tP = K.tP ?? torresDaColuna(K);
      for (let q = 0; q < tP.length; q += 2) {
        const t = TORRES[tP[q]];
        if (t.larga) { if (Math.abs(z - t.z) <= 3 + f && Math.abs(x) <= 60 + f && y >= t.alto - 8 - f && y <= t.alto + 1 + f) return 'refletor'; if (Math.abs(z - t.z) <= 1.5 + f && Math.abs(Math.abs(x) - 62) <= 1.5 + f && y <= t.alto + f) return 'refletor'; continue; }
        if (tP[q + 1] <= (y > t.alto - (t.poste ? 2.5 : 4) ? (t.poste ? 2.2 : 3.4) : (t.poste ? 0.4 : 0.7)) + f && y <= t.alto + 1 + f) return 'refletor';
      }
    }
    for (const mi of MARCAS_SOL1) {
      const m = MARCAS_P[mi];
      if (m.tipo === 'vigas' && y >= m.y - m.alto - f && y <= m.y + 1 + f && ((Math.abs(Math.abs(x) - m.hx) <= 2 + f && Math.abs(z) <= m.hz + 25) || (Math.abs(Math.abs(z) - m.hz) <= 2 + f && Math.abs(x) <= m.hx + 25))) return 'viga';
      if (m.tipo === 'cubo' && Math.abs(x) <= m.lado / 2 + f && Math.abs(z) <= m.lado / 2 + f && Math.abs(y - m.y) <= m.alt / 2 + f) return 'cubo';
      // (a coluna dentro do telão, no plano dele: da coluna, distanciasMarca)
      if (m.tipo === 'telao' && distanciasMarca(K, mi) && y >= m.y - m.alt / 2 - (m.pendurado ? 0 : 3) - f && y <= m.y + m.alt / 2 + (m.pendurado ? 3 : 0) + f) return 'telão';
    }
    if (!K.fora) return null;
    // a fachada (a casca de 2 m em volta; a pele abaulada da casca vai até BOJO m para fora)
    if (talude && !noTunel && r > b - f && r <= rf + 0.6 + f) {
      // o barranco: do topo da arquibancada (atrás da última fileira) ao chão na base (null: sem arquibancada atrás)
      if (K.fach === undefined) {
        const [px, pz] = ponto(th, 1), h = (yTopo(th) + 1.2) * clamp((rf + 0.6 - r) / Math.max(1, rf + 0.6 - b), 0, 1);
        K.fach = temArquibancadaFolga(px, pz, f + 2) ? h : null;
      }
      if (K.fach !== null && y <= K.fach + 0.4 + f) return 'talude';
    } else if (!noTunel && r > Math.max(rf - 3, b + 0.4) - f && r <= rf + (casca ? BOJO + 0.6 : 1.2) + f) {
      // (o topo da fachada; null: sem arquibancada atrás)
      if (K.fach === undefined) {
        const [px, pz] = ponto(th, 1);
        K.fach = temArquibancadaFolga(px, pz, f + 2) ? (casca ? (cobEm(th)?.yFora ?? yFach(th)) + 1.2 : yFach(th) + 0.6) : null;
      }
      if (K.fach !== null && y <= K.fach + f) return 'fachada';
    }
    // (as torres, os mastros e as colunas que alcançam a coluna, com a distância no chão, e a distância à estátua e à cúpula:
    // da coluna, distanciasMarca)
    for (const mi of MARCAS_SOL2) {
      const m = MARCAS_P[mi];
      if (m.tipo === 'torres' || m.tipo === 'rampas_espiral') { const d = distanciasMarca(K, mi); for (let q = 0; q < d.length; q += 2) { const t = m.torres[d[q]]; if (d[q + 1] <= t.raio * (m.espiral ? 1 : 0.62) + 1.2 + f && y <= t.alto + 1.2 + f) return 'torre'; } }
      if (m.tipo === 'bola' && (Math.hypot(x - m.x, y - m.y0 - m.raio, z - m.z) <= m.raio + f || (Math.hypot(x - m.x, z - m.z) <= 1.4 + f && y <= m.y0 + f))) return 'bola';
      if (m.tipo === 'portal' && Math.abs(x) <= m.hx + f && z >= m.z0 - f && z <= m.z1 + f && y <= m.alto + f) return 'portal';
      if (m.tipo === 'mastros') { const d = distanciasMarca(K, mi); for (let q = 0; q < d.length; q += 2) { const t = m.mastros[d[q]]; if (d[q + 1] <= 1.6 + f && y <= t.alto + 1 + f) return 'mastro'; } }
      if (m.tipo === 'arco' && arcoPerto(m, x, y, z, f)) return 'arco';
      if (m.tipo === 'estatua' && distanciasMarca(K, mi) <= 3.5 + f && y <= m.alto + 1 + f) return 'estátua';
      if (m.tipo === 'colunas') { const d = distanciasMarca(K, mi); for (let q = 0; q < d.length; q += 2) { const cc = m.colunas[d[q]]; if (d[q + 1] <= m.larg + 1 + f && y <= cc.y1 + 1 + f) return 'coluna'; } }
      if (m.tipo === 'cupula') { const d = distanciasMarca(K, mi); if (d <= m.raio + f) { const h = m.parede + m.alto * Math.sqrt(Math.max(0, 1 - (d / m.raio) ** 2)); if (y <= h + f) return 'cúpula'; } }
    }
    if (r > rMax + 30) {
      for (const p of predios()) {
        const c = Math.cos(-p.rumo), sn = Math.sin(-p.rumo);
        const lx = (x - p.x) * c - (z - p.z) * sn, lz = (x - p.x) * sn + (z - p.z) * c;
        if (Math.abs(lx) <= p.lx / 2 + f && Math.abs(lz) <= p.lz / 2 + f && y <= p.h + f) return 'prédio';
      }
    }
    if (r > rMax + 4) for (const p of pecasRua()) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (p.tipo === 'poste' || p.tipo === 'mastro') { if (d <= 0.5 + f && y <= p.alto + 1 + f) return p.tipo; continue; }
      if (p.tipo === 'ponte') { const c = Math.cos(-p.rumo), sn = Math.sin(-p.rumo), lx = (x - p.x) * c - (z - p.z) * sn, lz = (x - p.x) * sn + (z - p.z) * c; if (Math.abs(lx) <= p.comp / 2 + f && Math.abs(lz) <= 9 + f && y <= 7 + f) return 'ponte'; continue; }
      if (d <= (p.tipo === 'outdoor' ? 6.5 : 3.2) + f && y <= (p.tipo === 'outdoor' ? 9.5 : 3.6) + f) return p.tipo;
    }
    if (r > rMax + 8) for (const p of arvores()) if (Math.hypot(x - p.x, z - p.z) <= (y > p.h * 0.45 ? p.raio : 0.4) + f && y <= p.h + f) return 'árvore';
    return null;
  }
  // OS ITENS QUE ALCANÇAM A COLUNA (torresDaColuna, distanciasMarca): de cada torre, mastro ou coluna, o sólido só pergunta
  // se a distância no chão (o hypot) fica dentro de um raio R (+ a folga f) — em qualquer altura, R ≤ o maior dos raios. Com
  // |dx| ou |dz| mais de 1 m além dele, a distância passa dele (o hypot é ≥ o maior dos dois catetos; a margem de 1 m cobre
  // qualquer arredondamento) e nenhuma altura alcança aquele item: ele fica fora da lista. Os outros entram com o hypot de
  // sempre, na ordem de antes — as mesmas respostas, sem o hypot de cada um dos 32 refletores (o Levy Sobrinho) ou das 300
  // colunas em cada cadeira.
  /** As torres de refletor que alcançam a coluna K: [i, distância no chão (0 nas largas), …]. Uma vez por coluna. */
  function torresDaColuna(K) {
    const { x, z, f } = K, out = [], lim = 3.4 + f + 1;
    for (let i = 0; i < TORRES.length; i++) {
      const t = TORRES[i];
      // (a larga: a faixa em z e em x de cada um dos dois testes dela)
      if (t.larga) { if ((Math.abs(z - t.z) <= 3 + f && Math.abs(x) <= 60 + f) || (Math.abs(z - t.z) <= 1.5 + f && Math.abs(Math.abs(x) - 62) <= 1.5 + f)) out.push(i, 0); continue; }
      if (Math.abs(x - t.x) > lim || Math.abs(z - t.z) > lim) continue;
      out.push(i, Math.hypot(x - t.x, z - t.z));
    }
    return (K.tP = out);
  }
  // o centro (cx, cz) de cada coluna das marcas 'colunas' (r0·cos θ, r0·sin θ: as mesmas contas), uma vez por planta
  const _centrosCol = [];
  function centrosColunas(mi) {
    if (_centrosCol[mi]) return _centrosCol[mi];
    const cs = MARCAS_P[mi].colunas, c = new Float64Array(2 * cs.length);
    cs.forEach((cc, i) => { c[2 * i] = cc.r0 * Math.cos(cc.th); c[2 * i + 1] = cc.r0 * Math.sin(cc.th); });
    return (_centrosCol[mi] = c);
  }
  /**
   * O que a marca MARCAS_P[mi] pede de (x, z) da coluna K, uma vez por coluna (as mesmas contas que o sólido fazia em cada
   * altura): as torres, os mastros ou as colunas que alcançam a coluna ([i, distância no chão, …]); a distância à estátua e
   * à cúpula; e no telão, se a coluna cai dentro dele no plano dele (|lx| e |lr|: a parte do teste que não depende da altura).
   */
  function distanciasMarca(K, mi) {
    const dM = K.dM ?? (K.dM = []);
    if (dM[mi] !== undefined) return dM[mi];
    const m = MARCAS_P[mi], { x, z, f } = K;
    let v;
    if (m.tipo === 'telao') { const lx = (x - m.x) * -Math.sin(m.th) + (z - m.z) * Math.cos(m.th), lr = (x - m.x) * Math.cos(m.th) + (z - m.z) * Math.sin(m.th); v = Math.abs(lx) <= m.larg / 2 + f && Math.abs(lr) <= 1.2 + f; }
    else if (m.tipo === 'torres' || m.tipo === 'rampas_espiral') {
      v = [];
      m.torres.forEach((t, i) => { const lim = t.raio * (m.espiral ? 1 : 0.62) + 1.2 + f + 1; if (Math.abs(x - t.x) <= lim && Math.abs(z - t.z) <= lim) v.push(i, Math.hypot(x - t.x, z - t.z)); });
    } else if (m.tipo === 'mastros') {
      v = [];
      const lim = 1.6 + f + 1;
      m.mastros.forEach((t, i) => { if (Math.abs(x - t.x) <= lim && Math.abs(z - t.z) <= lim) v.push(i, Math.hypot(x - t.x, z - t.z)); });
    } else if (m.tipo === 'colunas') {
      v = [];
      const c = centrosColunas(mi), lim = m.larg + 1 + f + 1;
      for (let i = 0; i < m.colunas.length; i++) { const cx = c[2 * i], cz = c[2 * i + 1]; if (Math.abs(x - cx) <= lim && Math.abs(z - cz) <= lim) v.push(i, Math.hypot(x - cx, z - cz)); }
    } else v = Math.hypot(x - m.x, z - m.z);
    return (dM[mi] = v);
  }
  function temArquibancadaFolga(x, z, f) {
    if (temArquibancada(x, z)) return true;
    if (f <= 0 || !abertos) return false;
    return temArquibancada(x - Math.sign(x) * f, z) || temArquibancada(x, z - Math.sign(z) * f);
  }
  function alturaCobEmFolga(x, z, f) {
    const y = alturaCobEm(x, z);
    if (y != null || f <= 0) return y;
    for (const [dx, dz] of [[f, 0], [-f, 0], [0, f], [0, -f]]) { const v = alturaCobEm(x + dx, z + dz); if (v != null) return v; }
    return null;
  }
  function arcoPerto(m, x, y, z, f) {
    // o arco no plano vertical ao longo do lado (x nos lados, z nos fundos), na distância m.dist do centro
    const ao = m.lado ? x : z, perp = m.lado ? z : x;
    const lado = [-1, 1, -1, 1][m.k];
    if (Math.abs(ao) > m.meia + f) return false;
    const ya = m.alto * (1 - (ao / m.meia) ** 2);
    return Math.abs(perp - lado * m.dist) <= m.raio + 1 + f && Math.abs(y - ya) <= m.raio + 1 + f;
  }

  /**
   * A câmera está no lado de cá, atrás da 1ª fileira (a câmera de TV: dentro da arquibancada ou por cima/atrás dela)? Aí o
   * lado de cá (a arquibancada, o túnel, os bancos e a cobertura dele) sai do desenho — a câmera de TV a 12–18 m de altura
   * fica por cima das arquibancadas baixas, e a cobertura delas tapava o campo.
   */
  function cameraNoLadoDeCa(p) {
    if (p.z <= 0) return false;
    const th = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z);
    const c = cobEm(th);
    const yLim = Math.max(c ? Math.max(c.yFora, c.yDentro) : 0, yTopo(th)) + 30;
    // também debaixo/dentro da cobertura de cá que avança sobre o campo (as arenas pequenas: a borda a 15–19 m)
    const r0 = Math.min(rF(th), c ? c.dentro : Infinity) - 1;
    return setor(p.x, p.z) === 3 && r > r0 && p.y < yLim;
  }

  // ---------------------------------------------------------------- torres de refletor (sem cobertura) e entorno
  const TORRES = (() => {
    const luz = F.marcas.find(m => m.tipo === 'torres_luz');
    if (C.tipo !== 'nenhuma' && C.tipo !== 'parcial' && !luz) return [];
    const out = [];
    // sem as torres pedidas pela pesquisa: nos estádios grandes os refletores ficam em postes no alto das arquibancadas
    // descobertas (o Camp Nou, o Monumental: a revisão contra as fotos não achou as 4 torres de canto); torres de canto só
    // no estádio pequeno
    if (!luz && F.familia !== 'pequeno') {
      for (let i = 0; i < 48; i++) {
        const th = -Math.PI + ((i + 0.5) * 2 * Math.PI) / 48, k = ladoEm(th);
        if (LD[k].prof <= 0 || LD[k].coberta || !temArquibancada(...ponto(th, 1))) continue;
        const [x, z] = ponto(th, 1), r = Math.hypot(x, z) + 0.8;
        out.push({ x: r * Math.cos(th), z: r * Math.sin(th), alto: yTopo(th) + 14, poste: true });
      }
      return out;
    }
    const altoTorre = luz?.alto || Math.max(yMax + 18, 38);
    if (luz && luz.lado && (luz.lado === 'la' || luz.lado === 'ca') && !luz.n) {
      // as estruturas de refletores por cima dos lados (o Morumbi): uma atrás de cada lado comprido
      for (const th of [-Math.PI / 2, Math.PI / 2]) { const r = rB(th) + 4; out.push({ x: 0, z: r * Math.sin(th), alto: luz.alto || Math.max(yMax + 30, 60), larga: true }); }
      return out;
    }
    const noVao = (x, z) => z > 0 && Math.abs(x) < luz.vao / 2;
    const atras = th => { const k = ladoEm(th); return (LD[k].prof > 0 && temArquibancada(...ponto(th, 1)) ? rB(th) : rF(th)) + 6; };
    if (luz && luz.lado) {
      // n torres enfileiradas atrás de um lado (as 4 de São Januário atrás da leste; 2 mastros atrás de um fundo)
      const k = LADOS.indexOf(luz.lado), n = luz.n || 2, span = n === 1 ? 0 : (k === 0 || k === 3 ? 0.72 * CAMPO.meioX : 0.62 * CAMPO.meioZ);
      for (let i = 0; i < n; i++) {
        const th = thNoLado(k, n === 1 ? 0 : -span + (2 * span * i) / (n - 1)), r = atras(th);
        if (!noVao(r * Math.cos(th), r * Math.sin(th))) out.push({ x: r * Math.cos(th), z: r * Math.sin(th), alto: altoTorre });
      }
      return out;
    }
    if (luz && luz.n > 4) {
      // mais de 4 sem lado: espalhadas em volta, atrás da última fileira
      for (let i = 0; i < luz.n; i++) { const th = -Math.PI + ((i + 0.5) * 2 * Math.PI) / luz.n, r = atras(th); if (!noVao(r * Math.cos(th), r * Math.sin(th))) out.push({ x: r * Math.cos(th), z: r * Math.sin(th), alto: altoTorre }); }
      return out;
    }
    for (const g of [45, 135, -45, -135]) {
      const th = Math.atan2(Math.sin(g * RAD) * bF(Math.sin(g * RAD)), Math.cos(g * RAD) * aF(Math.cos(g * RAD)));
      // nos cantos abertos, no vão do canto; nos fechados, atrás da última fileira
      const r = abertos ? rF(th) + 6 : rB(th) + 6;
      out.push({ x: r * Math.cos(th), z: r * Math.sin(th), alto: altoTorre });
    }
    return out;
  })();
  const E = F.entorno;
  // a esplanada pelo tipo do bairro: colada na cidade densa, larga no parque e no campo
  const apertado = (F.familia === 'pequeno' || F.familia === 'inglesa') && (E.tipo === 'urbano_denso' || E.tipo === 'residencial');
  const rEsplanada = rMax + (apertado ? 20 : ({ urbano_denso: 34, residencial: 52, parque: 88, industrial: 70, campo_aberto: 96, orla: 58, campus: 78 }[E.tipo] ?? 60));
  let _predios = null, _arvores = null, _torcedores = null, _agua = undefined;
  /** A água (rio/canal: faixa; lago: disco; mar: meio-plano) do lado E.lado: {tipo, ...} ou null. */
  function agua() {
    if (_agua !== undefined) return _agua;
    const th = { la: -Math.PI / 2, fa: 0, fb: Math.PI, ca: Math.PI / 2 }[E.lado];
    const d = rEsplanada + (E.agua === 'mar' ? 60 : 30);
    const nx = Math.cos(th), nz = Math.sin(th);
    if (E.agua === 'rio' || E.agua === 'canal') _agua = { tipo: E.agua, nx, nz, d: d + 30, larg: E.agua === 'canal' ? 28 : 90 };
    else if (E.agua === 'lago') _agua = { tipo: 'lago', x: nx * (d + 160), z: nz * (d + 160), raio: 170 };
    else if (E.agua === 'mar') _agua = { tipo: 'mar', nx, nz, d: d + 40 };
    else _agua = null;
    return _agua;
  }
  function naAgua(x, z, m = 0) {
    const A = agua();
    if (!A) return false;
    if (A.tipo === 'lago') return Math.hypot(x - A.x, z - A.z) < A.raio + m;
    const t = x * A.nx + z * A.nz;
    if (A.tipo === 'mar') return t > A.d - m;
    return Math.abs(t - A.d - A.larg / 2) < A.larg / 2 + m;
  }
  /**
   * Prédios do entorno pelo tipo: [{x, z, lx, lz, h, rumo, cor}] — urbano denso (quadras cheias de prédios), residencial
   * (casas baixas e prédios médios), parque (quase nada perto, a cidade longe), industrial (galpões), campo aberto
   * (sítios), orla (prédios de frente para a água), campus (blocos espaçados).
   */
  function predios() {
    if (_predios) return _predios;
    const r = gerador(F.semente + 11), lista = [];
    const R0 = rEsplanada + 22, R1 = 1150;
    const tipo = E.tipo, PAL = PALETAS[F.regiao] ?? PALETAS.br;
    const dens = { urbano_denso: 0.88, residencial: 0.72, parque: 0.3, industrial: 0.5, campo_aberto: 0.14, orla: 0.66, campus: 0.4 }[tipo];
    const cg = Math.cos(F.giroBairro), sg = Math.sin(F.giroBairro);
    // as quadras de perto para longe (o teto de prédios fica com as de perto, as que aparecem grandes)
    const quadras = [];
    for (let i = -28; i <= 28; i++) for (let k = -28; k <= 28; k++) {
      const gx = i * Q, gz = k * Q, cx = gx * cg - gz * sg, cz = gx * sg + gz * cg, d = Math.hypot(cx, cz);
      if (d < R0 || d > R1 || naAgua(cx, cz, 30) || naPraca(cx, cz, 30)) continue;
      if (tipo === 'parque' && d < R0 + 200) continue;
      quadras.push({ cx, cz, d });
    }
    quadras.sort((p, q) => p.d - q.d);
    const TETO = 1300;
    const poe = (cx, cz, ox, oz, lx, lz, h, tel, cor, corTel) => lista.push({ x: cx + ox * cg - oz * sg, z: cz + ox * sg + oz * cg, lx, lz, h, rumo: F.giroBairro, cor, corTel, telhado: tel });
    for (const { cx, cz, d } of quadras) {
      if (lista.length >= TETO) break;
      if (r() > dens * (0.6 + 0.4 * clamp((d - R0) / 400, 0, 1))) continue;
      const longe = clamp((d - R0) / 700, 0, 1), U = Q - 13;
      const parede = () => PAL.paredes[Math.floor(r() * PAL.paredes.length)], telha = () => PAL.telhados[Math.floor(r() * PAL.telhados.length)];
      const casas = tipo === 'campo_aberto' || (tipo === 'residencial' && r() < 0.68) || (tipo === 'orla' && r() < 0.3 && !naAgua(cx, cz, 160)) || (tipo === 'parque' && r() < 0.5);
      if (casas && d < 700) {
        // as casas: 2 a 4 por quadra (de frente para a rua), telhado de 2 águas na cor da região
        const n = 2 + Math.floor(r() * 3);
        for (let c = 0; c < n && lista.length < TETO; c++) {
          const lx = 8 + r() * 4, lz = 8 + r() * 3, h = 3.2 + r() * 3.6 * (r() < 0.3 ? 1.6 : 1);
          const ox = (c % 2 ? 1 : -1) * (U / 4) + (r() - 0.5) * 2, oz = (c < 2 ? -1 : 1) * (U / 4) + (r() - 0.5) * 2;
          poe(cx, cz, ox, oz, lx, lz, h, PAL.casaPlana && r() < PAL.casaPlana ? 0 : 1, parede(), telha());
        }
        continue;
      }
      let lx, lz, h, tel = 0, cor = parede();
      if (tipo === 'industrial' && r() < 0.7) { lx = 24 + r() * 7; lz = 18 + r() * 10; h = 7 + r() * 6; cor = '#9aa1a6'; tel = r() < 0.5 ? 1 : 0; }
      else if (casas) { lx = 10 + r() * 8; lz = 9 + r() * 8; h = 4 + r() * 4; tel = 1; }
      else if (tipo === 'urbano_denso') { lx = 16 + r() * 15; lz = 16 + r() * 15; h = 14 + r() * (24 + 50 * longe) + (r() < 0.08 ? 40 : 0); }
      else if (tipo === 'orla' && naAgua(cx, cz, 160)) { lx = 18 + r() * 12; lz = 16 + r() * 10; h = 30 + r() * 50; }
      else if (tipo === 'campus') { lx = 22 + r() * 9; lz = 16 + r() * 14; h = 10 + r() * 18; tel = r() < 0.3 ? 1 : 0; }
      else { lx = 14 + r() * 14; lz = 13 + r() * 14; h = 9 + r() * (10 + 22 * longe); }
      lx = Math.min(lx, U); lz = Math.min(lz, U);
      poe(cx, cz, (r() - 0.5) * (U - lx), (r() - 0.5) * (U - lz), lx, lz, h, tel, cor, telha());
    }
    _predios = lista;
    return lista;
  }
  /** O lado de quem anda na rua: a praça da entrada principal (a grua do plano da fachada passa por ela, |x| < 75). */
  function naPraca(x, z, m = 0) { return z > 0 && Math.abs(x) < 75 + m && z < rFach(Math.PI / 2) + 130 + m; }
  /** As ruas (as linhas entre as quadras, giradas como elas): [{a: [x, z], b: [x, z], rumo}] de perto (≤ 720 m). */
  let _ruas = null;
  function ruas() {
    if (_ruas) return _ruas;
    const out = [], cg = Math.cos(F.giroBairro), sg = Math.sin(F.giroBairro), L = 720;
    const rot = (gx, gz) => [gx * cg - gz * sg, gx * sg + gz * cg];
    for (let i = -17; i <= 17; i++) {
      const c = (i + 0.5) * Q;
      out.push({ a: rot(c, -L), b: rot(c, L), rumo: F.giroBairro + Math.PI / 2 }, { a: rot(-L, c), b: rot(L, c), rumo: F.giroBairro });
    }
    _ruas = out;
    return out;
  }
  /** A avenida em volta da esplanada (o anel de asfalto, 2 pistas): {r0, r1}. */
  const AVENIDA = { r0: rEsplanada + 1, r1: rEsplanada + 15 };
  /** Árvores: a borda da esplanada, a praça da entrada (lado de cá) e o verde do entorno: [{x, z, h, raio}]. */
  function arvores() {
    if (_arvores) return _arvores;
    const r = gerador(F.semente + 12), lista = [];
    const Mb = rEsplanada - 8;
    // fora da água, da praça da entrada (a grua do plano da fachada: |x| < 62) e da fachada
    const livre = (x, z) => !naAgua(x, z, 6) && !(Math.abs(x) < 62 && z > 0 && z < rFach(Math.PI / 2) + 130) && Math.hypot(x, z) > rMax + 14
      && !estacionamentos().some(e => x > e.x[0] - 3 && x < e.x[1] + 3 && z > e.z[0] - 3 && z < e.z[1] + 3);
    // a fileira de árvores na borda da esplanada (rala na cidade densa e nos galpões)
    const nBorda = { urbano_denso: 40, industrial: 50, orla: 110 }[E.tipo] ?? 160;
    for (let i = 0; i < nBorda; i++) {
      const th = (2 * Math.PI * i) / nBorda + (r() - 0.5) * 0.04, rr = Mb * (0.98 + 0.04 * r());
      const x = rr * Math.cos(th), z = rr * Math.sin(th);
      if (livre(x, z)) lista.push({ x, z, h: 7 + r() * 5, raio: 2.6 + r() * 1.6 });
    }
    const verde = { parque: 260, campus: 130, residencial: 70, campo_aberto: 110, orla: 40, industrial: 25, urbano_denso: 20 }[E.tipo];
    for (let i = 0; i < verde; i++) {
      const th = r() * 2 * Math.PI, rr = rMax + 30 + r() * (E.tipo === 'parque' ? 330 : 120);
      const x = rr * Math.cos(th), z = rr * Math.sin(th);
      if (livre(x, z)) lista.push({ x, z, h: 8 + r() * 7, raio: 3 + r() * 2.5 });
    }
    // as árvores das calçadas (na rua de perto, a cada ~18 m, nos dois lados; menos na cidade densa e nos galpões)
    const pRua = { urbano_denso: 0.25, industrial: 0.2, campo_aberto: 0.5 }[E.tipo] ?? 0.6;
    let nRua = 0;
    for (const rua of ruas()) {
      const dx = rua.b[0] - rua.a[0], dz = rua.b[1] - rua.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
      for (let t = 9; t < L && nRua < 360; t += 18) {
        const cx = rua.a[0] + ux * t, cz = rua.a[1] + uz * t, d = Math.hypot(cx, cz);
        if (d < AVENIDA.r1 + 10 || d > 560 || r() > pRua) continue;
        for (const lado of [-1, 1]) {
          const x = cx + nx * 5.6 * lado, z = cz + nz * 5.6 * lado;
          if (naAgua(x, z, 4) || naPraca(x, z, 2)) continue;
          lista.push({ x, z, h: 6 + r() * 5, raio: 2.2 + r() * 1.6 }); nRua++;
        }
      }
    }
    for (const t of MARCAS_P) if (t.tipo === 'cupula') for (let i = lista.length - 1; i >= 0; i--) if (Math.hypot(lista[i].x - t.x, lista[i].z - t.z) < t.raio + 8) lista.splice(i, 1);
    _arvores = lista;
    return lista;
  }
  /** Torcedores chegando: a praça da entrada (lado de cá) e em volta da fachada: [{x, y, z, time}]. */
  function torcedoresFora() {
    if (_torcedores) return _torcedores;
    const r = gerador(F.semente + 13), lista = [];
    const zF = rFach(Math.PI / 2);
    for (let i = 0; i < 700; i++) {
      const t = Math.pow(r(), 1.7), z = zF + 4 + t * 70, x = (r() - 0.5) * (30 + 70 * t);
      if (Math.abs(x) < 9 && z < zF + 40 && r() < 0.8) continue;   // a lente do plano da fachada
      lista.push({ x, y: 0.06, z, time: r() < 0.08 ? 1 : 0 });
    }
    for (let i = 0; i < 420; i++) {
      const th = r() * 2 * Math.PI, rr = rFach(th) + 4 + r() * 20;
      const x = rr * Math.cos(th), z = rr * Math.sin(th);
      if (z > 0 && Math.abs(x) < 40) continue;
      if (MARCAS_P.some(m => (m.tipo === 'torres' || m.tipo === 'rampas_espiral') && m.torres.some(t => Math.hypot(x - t.x, z - t.z) < t.raio + 3))) continue;
      lista.push({ x, y: 0.06, z, time: x < -60 ? (r() < 0.6 ? 1 : 0) : (r() < 0.05 ? 1 : 0) });
    }
    _torcedores = lista;
    return lista;
  }
  /** Os estacionamentos da esplanada (fora da praça da entrada, das torres e da água): [{x: [x0, x1], z: [z0, z1]}]. */
  let _estac = null, _canteiros = null, _carros = null;
  function estacionamentos() {
    if (_estac) return _estac;
    const out = [], R = rEsplanada - 10, r0 = rMax + 18;
    for (const [sx, sz] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) {
      const x0 = sx > 0 ? r0 * 0.55 : -R + 4, x1 = sx > 0 ? R - 4 : -r0 * 0.55;
      const z0 = sz > 0 ? r0 * 0.75 : -R + 4, z1 = sz > 0 ? R - 4 : -r0 * 0.75;
      const e = { x: [Math.min(x0, x1), Math.max(x0, x1)], z: [Math.min(z0, z1), Math.max(z0, z1)] };
      // só o pedaço fora da fachada (o canto da esplanada)
      e.x = sx > 0 ? [Math.max(e.x[0], Math.abs(e.x[1]) - 70), e.x[1]] : [e.x[0], Math.min(e.x[1], e.x[0] + 70)];
      e.z = sz > 0 ? [Math.max(e.z[0], e.z[1] - 55), e.z[1]] : [e.z[0], Math.min(e.z[1], e.z[0] + 55)];
      const cx = (e.x[0] + e.x[1]) / 2, cz = (e.z[0] + e.z[1]) / 2;
      if (Math.hypot(cx, cz) < r0 + 30 || naAgua(cx, cz, 20)) continue;
      out.push(e);
    }
    _estac = out;
    return out;
  }
  /** Os canteiros redondos de grama na esplanada: [{x, z, r}]. */
  function canteiros() {
    if (_canteiros) return _canteiros;
    const r = gerador(F.semente + 15), out = [];
    for (let i = 0; i < 18; i++) {
      const th = r() * 2 * Math.PI, rr = rMax + 22 + r() * (rEsplanada - rMax - 40);
      const x = rr * Math.cos(th), z = rr * Math.sin(th);
      if (z > 0 && Math.abs(x) < 40) continue;
      if (estacionamentos().some(e => x > e.x[0] - 8 && x < e.x[1] + 8 && z > e.z[0] - 8 && z < e.z[1] + 8)) continue;
      out.push({ x, z, r: 6 + r() * 8 });
    }
    _canteiros = out;
    return out;
  }
  /** Carros: nos estacionamentos, rodando e parados nas ruas de perto e nas duas pistas da avenida: [{x, z, rumo, cor}]. */
  function carros() {
    if (_carros) return _carros;
    const r = gerador(F.semente + 16), lista = [];
    for (const e of estacionamentos()) for (let z = e.z[0] + 4; z < e.z[1] - 3; z += 6.5) for (let x = e.x[0] + 2; x < e.x[1] - 2; x += 2.7) {
      if (r() < 0.45) continue;
      lista.push({ x, z: z + 2.4 + (r() - 0.5) * 0.3, rumo: Math.PI / 2 + (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.08, cor: Math.floor(r() * 8) });
    }
    // a avenida: as duas mãos, em fila com os vãos do trânsito (dia de jogo: devagar e cheio)
    const A = AVENIDA, nA = Math.round((2 * Math.PI * (A.r0 + A.r1) / 2) / 11);
    for (let i = 0; i < nA; i++) for (const [rr, sent] of [[A.r0 + 4, 1], [A.r1 - 4, -1]]) {
      if (r() < 0.35) continue;
      const th = (2 * Math.PI * (i + r() * 0.5)) / nA, x = rr * Math.cos(th), z = rr * Math.sin(th);
      if (naAgua(x, z, 4)) continue;
      lista.push({ x, z, rumo: -(th + sent * Math.PI / 2), cor: Math.floor(r() * 8) });
    }
    // as ruas de perto: carros rodando no meio e estacionados junto da calçada
    const R0 = AVENIDA.r1 + 6;
    for (const rua of ruas()) {
      const dx = rua.b[0] - rua.a[0], dz = rua.b[1] - rua.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
      for (let t = 0; t < L; t += 7 + r() * 16) {
        const cx = rua.a[0] + ux * t, cz = rua.a[1] + uz * t, d = Math.hypot(cx, cz);
        if (d < R0 || d > 640 || naAgua(cx, cz, 8) || naPraca(cx, cz, 4)) continue;
        if (r() < 0.55) continue;
        const lado = r() < 0.5 ? -1 : 1, parado = r() < 0.55, off = parado ? 3.4 : 1.4;
        lista.push({ x: cx + nx * off * lado, z: cz + nz * off * lado, rumo: -Math.atan2(uz, ux) + (lado < 0 ? Math.PI : 0), cor: Math.floor(r() * 8) });
        if (lista.length > 760) break;
      }
    }
    _carros = lista;
    return lista;
  }
  /**
   * As peças da rua e da praça (o desenho junta numa malha): postes de luz (avenida e praça), bancas e barracas de
   * ambulante, bilheterias, mastros com as bandeiras do clube, outdoors, pontos de ônibus, as pontes do rio:
   * [{tipo, x, z, rumo, ...}].
   */
  let _pecas = null;
  function pecasRua() {
    if (_pecas) return _pecas;
    const r = gerador(F.semente + 17), out = [];
    const A = AVENIDA, zF = rFach(Math.PI / 2) + (casca ? BOJO : 0);
    // postes na beira da avenida (os dois lados) e na praça
    const nP = Math.round((2 * Math.PI * A.r1) / 34);
    for (let i = 0; i < nP; i++) for (const rr of [A.r0 - 1.2, A.r1 + 1.2]) {
      const th = (2 * Math.PI * (i + (rr > A.r0 ? 0.5 : 0))) / nP, x = rr * Math.cos(th), z = rr * Math.sin(th);
      // (fora do corredor da grua do plano da fachada, que cruza a avenida na praça)
      if (!naAgua(x, z, 3) && !(z > 0 && Math.abs(x) < 62)) out.push({ tipo: 'poste', x, z, rumo: th + (rr > A.r0 ? Math.PI : 0), alto: 9 });
    }
    for (let z = zF + 16; z < Math.min(A.r0 - 6, zF + 110); z += 18) for (const x of [-66, 66]) out.push({ tipo: 'poste', x, z, rumo: x < 0 ? 0 : Math.PI, alto: 8 });
    // mastros com bandeiras na frente da entrada principal (a cor do clube: o desenho pinta)
    for (let i = 0; i < 6; i++) out.push({ tipo: 'mastro', x: -30 + i * 12, z: zF + 9, alto: 12, faixa: i % 2 });
    // bilheterias junto da fachada (4 lados)
    for (const th of [Math.PI / 2 + 0.35, Math.PI / 2 - 0.35, -Math.PI / 2 + 0.3, -Math.PI / 2 - 0.3, 0.25, Math.PI - 0.25]) {
      const rr = rFach(th) + (casca ? BOJO : 0) + 7;
      out.push({ tipo: 'bilheteria', x: rr * Math.cos(th), z: rr * Math.sin(th), rumo: th });
    }
    // bancas e barracas de ambulante pela praça (o lado +x: a grua do plano da fachada passa pelo −x)
    for (let i = 0; i < 26; i++) {
      const x = 10 + r() * 56, z = zF + 22 + r() * Math.max(20, Math.min(A.r0 - 10, zF + 100) - zF - 22);
      if (out.some(o => o.tipo !== 'poste' && Math.hypot(o.x - x, o.z - z) < 7)) continue;
      out.push({ tipo: r() < 0.3 ? 'banca' : 'barraca', x, z, rumo: (r() - 0.5) * 0.6, cor: Math.floor(r() * 5) });
    }
    // outdoors virados para a avenida e pontos de ônibus
    for (let i = 0; i < 10; i++) {
      const th = (2 * Math.PI * (i + 0.25)) / 10, rr = A.r1 + 9, x = rr * Math.cos(th), z = rr * Math.sin(th);
      if (!naAgua(x, z, 10) && !naPraca(x, z, 10)) out.push({ tipo: 'outdoor', x, z, rumo: th + Math.PI / 2, n: i });
    }
    for (let i = 0; i < 5; i++) {
      const th = (2 * Math.PI * (i + 0.6)) / 5, rr = A.r1 + 3, x = rr * Math.cos(th), z = rr * Math.sin(th);
      if (!naAgua(x, z, 5)) out.push({ tipo: 'onibus', x, z, rumo: th + Math.PI / 2 });
    }
    // pontes por cima do rio/canal (perpendiculares, a cada ~320 m)
    const Ag = agua();
    if (Ag && (Ag.tipo === 'rio' || Ag.tipo === 'canal')) {
      const ex = -Ag.nz, ez = Ag.nx;
      for (const sx of [-1, 0, 1]) {
        const t = Ag.d + Ag.larg / 2, s0 = sx * 320 + 60;
        out.push({ tipo: 'ponte', x: Ag.nx * t + ex * s0, z: Ag.nz * t + ez * s0, rumo: Math.atan2(Ag.nz, Ag.nx), comp: Ag.larg + 24 });
      }
    }
    _pecas = out;
    return out;
  }
  /** Os morros/montanhas do horizonte: [{th (centro), larg (rad), alto, dist}] (o desenho faz o recorte). */
  function relevo() {
    if (E.relevo === 'plano') return [];
    const r = gerador(F.semente + 14), out = [];
    const n = E.relevo === 'montanhas' ? 9 : 12;
    for (let i = 0; i < n; i++) {
      out.push({ th: -Math.PI + ((i + r()) * 2 * Math.PI) / n, larg: 0.35 + r() * 0.5, alto: E.relevo === 'montanhas' ? 220 + r() * 520 : 40 + r() * 110, dist: E.relevo === 'montanhas' ? 2300 + r() * 900 : 1250 + r() * 500 });
    }
    return out;
  }

  // ---------------------------------------------------------------- festa (faixas, bandeiras, bandeirões, sinalizadores)
  /** Ponto no degrau: ângulo polar th e d m da 1ª fileira para dentro → {x, y, z, nx, nz (para o campo), ex, ez, s}. */
  function noDegrau(th, d) {
    const a = rF(th), b = rB(th), s = clamp(d / Math.max(1e-6, b - a), 0, 1);
    const [x, z] = ponto(th, s);
    const nx = -Math.cos(th), nz = -Math.sin(th);
    return { x, y: perfil(s, th), z, nx, nz, ex: -nz, ez: nx, s };
  }
  /** O ângulo polar da 1ª fileira com esta coordenada x no lado de lá (z < 0). */
  function thLadoDeLa(x) { let lo = -Math.PI + 0.01, hi = -0.01; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (rF(m) * Math.cos(m) > x) hi = m; else lo = m; } return (lo + hi) / 2; }
  /** O ângulo polar da 1ª fileira com esta coordenada z no fundo (s = +1 → x > 0). */
  function thFundo(sx, z) {
    const R = sx > 0 ? m => rF(m) : m => rF(Math.PI - m);
    let lo = -Math.PI / 2 + 0.01, hi = Math.PI / 2 - 0.01;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (R(m) * Math.sin(m) < z) lo = m; else hi = m; }
    const t = (lo + hi) / 2; return sx > 0 ? t : Math.PI - t;
  }
  // os trechos com arquibancada de cada setor na mureta (o meio reto): lado de lá |x| ≤ LIM, fundos |z| ≤ LIMF
  const LIM = Math.min(abertos ? XP - 2 : CAMPO.meioX - 4, CAMPO.meioX - 4), LIMF = Math.min(abertos ? ZP - 2 : CAMPO.meioZ - 6, CAMPO.meioZ - 6);
  const temLado = k => LD[k].prof > 0;
  /** Faixas na mureta: as mesmas 12 (textos e ordem de bandeiras-dados.js), nos trechos retos da 1ª fileira. */
  function faixas(lista) {
    const la = lista.map((f, i) => ({ f, i })).filter(o => o.f.setor === 0).sort((p, q2) => p.f.centro - q2.f.centro);
    const KL = 0.9, VAO = 1.2, centros = new Map();
    const LIMx = LIM - 1;
    if (dividida) {
      const VIS = new Set([0, 1, 4, 7]), MEIO = 2.5;
      for (const [sx, g] of [[-1, la.filter(o => VIS.has(o.i)).reverse()], [1, la.filter(o => !VIS.has(o.i))]]) {
        const k = Math.min(KL, (LIMx - MEIO - VAO * (g.length - 1)) / (g.reduce((s2, o) => s2 + o.f.larg, 0) || 1));
        let x = MEIO;
        for (const o of g) { const l = o.f.larg * k; centros.set(o.i, [sx * (x + l / 2), l]); x += l + VAO; }
      }
    } else {
      const tot = la.reduce((s2, o) => s2 + o.f.larg * KL, 0) + VAO * (la.length - 1);
      const k = Math.min(1, (2 * LIMx) / (tot || 1));
      let x = -(tot * k) / 2;
      for (const o of la) { const l = o.f.larg * KL * k; centros.set(o.i, [x + l / 2, l]); x += l + VAO * k; }
    }
    const zF = xx => { const th = thLadoDeLa(xx); return rF(th) * Math.sin(th); };
    return lista.map((f, i) => {
      if (f.setor === 0) {
        const [c, l] = centros.get(i);
        return { ...f, centro: c, larg: l, z: Math.max(zF(c), zF(c - l / 2), zF(c + l / 2)) };
      }
      const s = f.setor === 1 ? 1 : -1;
      // os fundos: a faixa cabe no trecho com arquibancada (|z| ≤ LIMF)
      const larg = Math.min(f.larg, 2 * LIMF - 2), centro = clamp(f.centro, -LIMF + larg / 2, LIMF - larg / 2);
      const xa = rF(thFundo(s, centro - larg / 2)) * Math.abs(Math.cos(thFundo(s, centro - larg / 2))), xb = rF(thFundo(s, centro + larg / 2)) * Math.abs(Math.cos(thFundo(s, centro + larg / 2)));
      return { ...f, centro, larg, x: s * Math.min(xa, xb) };
    });
  }
  /** Bandeiras de mastro: a mão do torcedor nas fileiras da frente do lado de lá e da organizada (fundo +x). */
  function bandeiras(n, mao) {
    const r = gerador(20261012), lista = [];
    const temOrg = temLado(1), temLa = temLado(0);
    // 1ª passada: a do Maracanã (o lado de lá e a organizada, 4 m entre elas); depois, nos estádios pequenos, mais
    // juntas e em qualquer arquibancada (bandeiras.js lê sempre as n)
    const passes = [[4, false], [2.6, false], [2.6, true], [1.4, true]];
    for (const [dist, todos] of passes) {
      const longe = (x, z) => lista.every(b => Math.hypot(b.x - x, b.z - z) >= dist);
      for (let t = 0; lista.length < n && t < 5000; t++) {
        let th, org = false;
        const d = Math.floor(r() * (dividida ? 9 : 6)) * 0.8 + 0.4;
        if (todos) th = -Math.PI + r() * 2 * Math.PI;
        else {
          if (!temOrg && !temLa) break;
          org = temOrg && (!temLa || r() < (dividida ? 0.42 : 0.3));
          th = org ? thFundo(1, (-LIMF + 2) + (2 * LIMF - 4) * r()) : thLadoDeLa(dividida ? 5 + (LIM - 8) * r() : -LIM + 4 + (2 * LIM - 8) * r());
        }
        const p = noDegrau(th, org ? (1 + Math.floor(r() * 7)) * 0.8 + 0.4 : d);
        if (rB(th) - rF(th) < 4 || !temArquibancada(p.x, p.z) || !longe(p.x, p.z)) continue;
        if (p.z > 0 && Math.abs(p.x) < T.largura / 2 + 1) continue;
        lista.push({ x: p.x, y: p.y + mao, z: p.z, ex: p.ex, ez: p.ez, nx: p.nx, nz: p.nz, desenho: Math.floor(r() * 4) % 4, fase: r() * 2 * Math.PI, org });
      }
      if (lista.length >= n) break;
    }
    while (lista.length < n && lista.length) { const b = lista[lista.length % Math.max(1, lista.length)]; lista.push({ ...b, x: b.x + 0.6, fase: b.fase + 1 }); }
    return lista;
  }
  /** A profundidade (m) do bandeirão do lado k (0 o de lá, 1 a organizada), ou 0 sem ele (arquibancada rasa demais). */
  function profBandeirao(k) {
    const prof = k === 0 ? Math.min(10, LD[0].prof * 0.45) : Math.min(14, LD[1].prof * 0.5);
    return temLado(k) && prof >= 4 ? prof : 0;
  }
  /** Bandeirões (o do lado de lá e o da organizada) pela rampa do anel de baixo, no formato de bandeiras-dados.js. */
  function bandeiroes(altura) {
    const out = [];
    const rampa = (th, prof, larg, nome, slot, eixoU) => {
      const p0 = noDegrau(th, 0.4), p1 = noDegrau(th, 0.4 + prof);
      const V = [p1.x - p0.x, p1.y - p0.y, p1.z - p0.z], L = Math.hypot(...V);
      const Vn = V.map(v => v / L);
      const U = eixoU;
      let N = [U[1] * Vn[2] - U[2] * Vn[1], U[2] * Vn[0] - U[0] * Vn[2], U[0] * Vn[1] - U[1] * Vn[0]];
      if (N[1] < 0) N = N.map(v => -v);
      const ln = Math.hypot(...N); N = N.map(v => v / ln);
      const A = [p0.x - U[0] * larg / 2, p0.y, p0.z - U[2] * larg / 2].map((v, i) => v + N[i] * altura);
      const b = { nome, A, U: U.map(v => v * larg), V: Vn.map(v => v * prof), N, larg, prof, slot };
      // a mureta encurva: o pano sobe o que for preciso para nenhuma cabeça furar
      let sobe = 0;
      (_lugares ?? (_lugares = gerarLugares())).iterar((st, f, a, x, y, z, esc) => {
        const dd = [x - b.A[0], y - b.A[1], z - b.A[2]];
        const lu = (dd[0] * b.U[0] + dd[1] * b.U[1] + dd[2] * b.U[2]) / (b.larg * b.larg), lv = (dd[0] * b.V[0] + dd[1] * b.V[1] + dd[2] * b.V[2]) / (b.prof * b.prof);
        if (lu < 0 || lu > 1 || lv < 0 || lv > 1) return;
        sobe = Math.max(sobe, dd[0] * b.N[0] + (dd[1] + 2.2 * esc) * b.N[1] + dd[2] * b.N[2]);
      });
      b.A = b.A.map((v, i) => v + b.N[i] * sobe);
      out.push(b);
    };
    const profLa = profBandeirao(0), profOrg = profBandeirao(1);
    if (profLa) rampa(dividida ? thLadoDeLa(Math.min(29, LIM - 18)) : -Math.PI / 2, profLa, Math.min(dividida ? 34 : 40, 2 * LIM - 6), 'lado', 0, [1, 0, 0]);
    if (profOrg) rampa(0, profOrg, Math.min(24, 2 * LIMF - 4), 'organizada', 1, [0, 0, 1]);
    return out;
  }
  /** Os pontos dos sinalizadores (a base do torcedor): organizada, quinas do lado de lá e setor visitante. */
  function sinalizadores() {
    const pz = LIMF - 2, px = LIM - 4;
    const org = [[-0.7, 2.6], [-0.25, 3.4], [0.3, 2.0], [0.75, 4.0], [-0.95, 3.0], [0.5, 3.6]].map(([z, d]) => noDegrau(thFundo(1, z * pz), d));
    const quinas = [[-0.95, 2.6], [0.95, 3.2], [-0.72, 2.0], [0.74, 2.8], [-1, 3.6], [1, 2.6]].map(([x, d]) => noDegrau(thLadoDeLa(x * px), d));
    const visit = [[-0.4, 2.6], [0.3, 3.2]].map(([z, d]) => noDegrau(thFundo(-1, z * pz), d));
    const xyz = p => [p.x, p.y, p.z];
    return { organizada: org.map(xyz), quinas: quinas.map(xyz), visitante: visit.map(xyz) };
  }

  // ---------------------------------------------------------------- pré-jogo: os planos que dependem do estádio
  const K = rMax / 95;      // quanto maior que o Estádio Golaço
  /** Um ponto acima do degrau do lado k (s da profundidade, h m acima do degrau e debaixo da cobertura). */
  function acima(th, s, h) {
    const [x, z] = ponto(th, s), y = perfil(s, th) + h;
    const yc = alturaCobEm(x, z);
    return [x, yc != null ? Math.min(y, yc - 3.2) : y, z];
  }
  const thCa = Math.PI / 2, thLa = -Math.PI / 2;
  const zFach = rFach(thCa), yF = yFach(thCa);
  const temCa = LD[3].prof > 0, temLaL = LD[0].prof > 0;
  // de dentro (o estádio cheio): da beira do campo, atrás das placas do lado de cá (fora da arquibancada de cá: ela fica no
  // desenho), olhando para o fundo +x e a cobertura, como o plano do Maracanã
  const zD = Math.min(Fr.ca - 1.9, CAMPO.meioZ + CAMPO.entorno + 2.6);
  const dentroDe = [[24, 1.9, zD], [30, 2.0, zD - 0.1], [36, 2.1, zD - 0.3]];
  const xFa = Fr.fa + 0.5 * Math.max(LD[1].prof, 8), yFa = 0.7 * topoLado(1) + 4;
  const dentroPara = [[xFa, yFa, 14], [xFa + 4, yFa + 1, 10], [xFa + 8, yFa + 2, 6]].map((p, i) => {
    const d = dentroDe[i], h = Math.hypot(p[0] - d[0], p[2] - d[2]);
    return [p[0], Math.min(p[1], d[1] + h * Math.tan(17 * RAD)), p[2]];
  });
  const geralDe = temCa ? [acima(Math.atan2(1, -0.08), 0.6, 6), acima(Math.atan2(1, 0.08), 0.6, 6)] : [[-8, 24.5, 64], [8, 24.5, 64]];
  // o plano alto: 4 m acima do degrau, ou o que for preciso para o bandeirão do lado de lá, aberto nesse plano, passar por baixo
  // do quadro (item 149: na Arena Independência, de 25 m de fundo por 24 de altura, o pano a 3 m da lente enchia 26% dele)
  const altoFov = 26, altoPara = [[0, 0.5, 7], [0, 0.5, 5.5]];
  const altoSobe = (() => {
    const pano = BANDEIRAS.bandeirao, prof = profBandeirao(0);
    if (!prof) return 4;
    const a = noDegrau(thLa, 0.4), b = noDegrau(thLa, 0.4 + prof), l = Math.hypot(b.y - a.y, b.z - a.z);
    // a borda de trás do pano (a altura pela normal, com a onda)
    const y = b.y + (pano.altura * (a.z - b.z)) / l + pano.onda, z = b.z + (pano.altura * (b.y - a.y)) / l;
    for (let h = 4; h < 8; h += 0.5) {
      const [, yc, zc] = acima(thLa, 0.35, h), baixo = Math.atan2(yc - altoPara[0][1], altoPara[0][2] - zc) + (altoFov / 2) * RAD;
      if (z <= zc || Math.atan2(yc - y, z - zc) > baixo) return h;
    }
    return 8;
  })();
  const altoDe = temLaL ? [acima(Math.atan2(-1, -0.1), 0.35, altoSobe), acima(Math.atan2(-1, 0.1), 0.35, altoSobe)] : [[-6, 21, -50], [6, 20, -50]];
  const PLANOS = {
    aereo: { orbita: { centro: [0, 0], olhar: [0, 10, 0], raio: [300 * K, 238 * K], altura: [140 * K, 96 * K], ang: [38, 62], fov: 38 } },
    // a grua da praça da entrada (o lado de cá): de longe e baixo, subindo para a fachada
    fachada: { cam: { de: [[-52, 1.8, zFach + 80], [-36, 4.5, zFach + 66], [-20, 8, zFach + 54]], para: [[0, yF * 0.45, zFach], [0, yF * 0.52, zFach - 1], [0, yF * 0.6, zFach - 2]], fov: [50, 42], suave: 0.7 } },
    dentro: { cam: { de: dentroDe, para: dentroPara, fov: [60, 58], suave: 0.5 } },
    alto: { cam: { de: altoDe, para: altoPara, fov: [altoFov, 25], suave: 0.5 } },
    organizada: { cam: { de: [[Fr.fa - 22, 3.0, -20], [Fr.fa - 22, 3.4, -16]], para: temLado(1) ? [acima(0.02 - 0.2, 0.25, 1.5), acima(0.02, 0.25, 1.5)] : [[70, 8, -2], [70, 8.5, 2]], fov: [40, 40], suave: 0.3 } },
    ladoDeLa: { cam: { de: [[-6, 2.2, -Fr.la + 7], [2, 2.2, -Fr.la + 7]], para: temLaL ? [acima(Math.atan2(-1, -0.12), 0.22, 1.5), acima(Math.atan2(-1, 0.06), 0.22, 1.5)] : [[-12, 9, -56], [4, 9, -56]], fov: [30, 30], suave: 0.2 } },
    visitantes: { cam: { de: [[-Fr.fb + 20, 2.5, 18], [-Fr.fb + 20, 2.8, 14]], para: temLado(2) ? [acima(Math.PI - 0.05, 0.25, 1.5), acima(Math.PI + 0.05, 0.25, 1.5)] : [[-70, 7, 0], [-70, 7, -4]], fov: [38, 38], suave: 0.3 } },
    geral: { cam: { de: geralDe, para: [[0, 0, -12], [0, 0, -12]], fov: [54, 54], suave: 0.3 } },
  };
  // nenhum plano olhando mais que 17° para cima (o roteiro aceita até 20°): o alvo desce o que for preciso
  for (const q of Object.values(PLANOS)) {
    if (!q.cam) continue;
    q.cam.para = q.cam.para.map((p, i) => {
      const d = q.cam.de[Math.min(i, q.cam.de.length - 1)], h = Math.hypot(p[0] - d[0], p[2] - d[2]);
      return [p[0], Math.min(p[1], d[1] + h * Math.tan(17 * RAD)), p[2]];
    });
  }
  /** Troca, no lugar, a câmera dos planos que dependem do estádio (prejogo-roteiro.js criarRoteiro chama antes das curvas). */
  function ajustarPlano(p) {
    const q = PLANOS[p.id];
    if (q && q.cam) p.cam = { ...p.cam, ...q.cam };
    if (q && q.orbita) p.orbita = { ...q.orbita };
    if (p.orbitaComum) p.orbita = orbitaEsc ?? (orbitaEsc = { ...p.orbita, raio: [Math.min(58, Fr.la + 8), Math.min(58, Fr.la + 8)], altura: [alturaEscalacao(p.orbita), alturaEscalacao(p.orbita)] });
  }
  let orbitaEsc = null;
  /** A altura da órbita das escalações (22 m; nos estádios de cobertura baixa, o que couber debaixo dela e fora dos sólidos). */
  function alturaEscalacao(o) {
    const raio = Math.min(58, Fr.la + 8), [a0, a1] = o.ang ?? [74, 99.3], c = o.centro ?? [0, 0];
    for (let h = 22; h >= 7; h -= 0.5) {
      let livre = true;
      for (let a = a0; a <= a1 + 1e-6 && livre; a += (a1 - a0) / 12) {
        const x = c[0] + raio * Math.cos(a * RAD), z = c[1] + raio * Math.sin(a * RAD);
        if (solido(x, h, z, 0.9, true)) livre = false;
      }
      if (livre) return h;
    }
    return 22;
  }
  // ninguém sentado a menos de 3,5 m das lentes dos planos de dentro
  function PLANOS_LENTES() {
    const pts = [...geralDe, ...altoDe];
    return (x, y, z) => pts.some(p => Math.hypot(x - p[0], y - p[1], z - p[2]) < 3.5);
  }
  /** A câmera da abertura ("Toque para começar"), mais longe e mais alta na mesma proporção do estádio. */
  function ajustarAbertura(c) { const k = Math.max(1, K); c.px *= k; c.pz *= k; c.py *= Math.max(1, K * 0.9); c.ly = 6; return c; }
  const cameraGeral = (() => {
    if (!temCa) return { de: [0, 34, 78], para: [0, 3, -16], fov: 31 };
    const p = acima(Math.PI / 2, 0.7, 7);
    return { de: p, para: [0, 3, -16], fov: clamp(40 * 78 / Math.max(50, p[2]), 30, 44) };
  })();

  return {
    forma: F, familia: F.familia, generica: true,
    rF, rB, rFach, yFach, casca, perfilCasca, talude, dTal, ponto, sDe, perfil, perfilLado, tipoEm, nos: NOS, sAneis, setor, psi, thDivisa, pesos, ladoEm,
    temArquibancada, trechos, uDe, XP, ZP, abertos, yTopo, topoLado, cobEm, alturaCobEm, cobContinua, baiasCob, pilaresDoTrecho, pilares, luzDoSol,
    get lugares() { return _lugares ?? (_lugares = gerarLugares()); },
    get grade() { return grade(); }, pisoEm, trechoDe,
    solido, cameraNoLadoDeCa, noDegrau, torres: TORRES, marcas: MARCAS_P,
    predios, arvores, torcedoresFora, agua, naAgua, relevo, rEsplanada, rMax, yMax, estacionamentos, canteiros, carros, pecasRua, ruas, avenida: AVENIDA, uTh: arcoMeio,
    faixas, bandeiras, bandeiroes, sinalizadores, bandeirasLente,
    ajustarPlano, ajustarAbertura, escala: K, planos: PLANOS, cameraGeral,
  };
}
