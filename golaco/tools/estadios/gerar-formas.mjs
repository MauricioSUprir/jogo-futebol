// A pesquisa da forma de cada estádio (tools/estadios/pesquisa-forma-*.json: o que os agentes acharam — tipo, planta,
// cantos, as 4 arquibancadas, cobertura, fachada, cadeiras, marcas próprias, entorno, fontes) → a `forma` genérica de
// js/estadio-generico.js em assets/tm/estadios.json. As cores em palavras viram hex; as marcas 'outro' pela descrição
// (pele de LED, arco, torres, mastros, telão, cúpula); a pista de atletismo e as estruturas pela cor das notas. O
// Maracanã (forma própria em estadio-planta.js, entorno 'maracana') não é tocado. Ajustes à mão por estádio em
// tools/estadios/ajustes-forma.json ({chave: {campo: valor}}, aplicados por cima no fim).
// Item 69, PR 4 (a mesma fonte para as cadeiras): depois das formas, os campos de cadeira da base (cadeiras_cor,
// cadeiras_cor2, cadeiras_padrao) saem da forma que o jogo desenha (a revista contra as fotos: a cadeira 3D = a textura =
// a base); o homônimo da MESMA cidade ganha a forma da entrada principal (o jogo acha o homônimo pelo clube); nos sem
// forma, o 'liso' com uma 2ª cor diferente vira 'misto' (o liso não desenha a 2ª cor).
// Item 8 da FILA (os homônimos de OUTRA cidade: o Estádio Centenário de Caxias do Sul × o Estadio Centenario de Montevidéu):
// a entrada da pesquisa com `cidade` diferente da da entrada principal vai para o homônimo daquela cidade
// (base.homonimos[chave]); o ajuste à mão dele é a chave "<chave>|<cidade>" no ajustes-forma.json.
//   node tools/estadios/gerar-formas.mjs [--pesquisa a.json,b.json] [--saida <estadios.json>] [--so chave1,chave2] [--seco]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../..');
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const pesq = (arg('--pesquisa', null)?.split(',') ?? fs.readdirSync(AQUI).filter(f => /^pesquisa-forma-.*\.json$/.test(f)).map(f => path.join(AQUI, f)));
const SAIDA = path.resolve(arg('--saida', path.join(RAIZ, 'assets', 'tm', 'estadios.json')));
const SO = arg('--so', null)?.split(',') ?? null;
const SECO = args.includes('--seco');

const CORES = [
  [/vermelho.?tijolo|tartan|terracota|cor de tijolo/, '#a9472f'], [/grená|grena|bordô|bordo|vinho/, '#7b1f2a'], [/vermelh|encarnad|rubro/, '#c8102e'], [/laranja/, '#ef7d1a'],
  [/amarel|dourad|ouro/, '#fde100'], [/verde/, '#1f7a3a'], [/azul.?escur|azul.?marinho|marinho/, '#1f3557'],
  [/celeste|azul.?claro/, '#6cace4'], [/azul/, '#1d4f91'], [/roxo|violeta|lilás/, '#5b2a86'], [/rosa/, '#e75480'],
  [/pret|negr/, '#1c1c1c'], [/prata|prateado/, '#c9cdd0'], [/cinza.?escur|grafite|chumbo/, '#4a5056'],
  [/cinza/, '#8c9096'], [/bege|areia|creme/, '#d8cfb9'], [/marrom|tijolo/, '#8b3a2e'], [/branc/, '#f2f2f0'],
];
const hex = c => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c.trim()) ? c.trim().toLowerCase() : null);
/** A 1ª cor (hex no texto ou palavra) de um texto livre; null sem cor. */
function corDoTexto(t) {
  if (!t || typeof t !== 'string') return null;
  const h = t.match(/#[0-9a-f]{6}/i);
  if (h) return h[0].toLowerCase();
  const s = t.toLowerCase();
  let melhor = null, pos = Infinity;
  for (const [re, c] of CORES) { const m = s.match(re); if (m && m.index < pos) { pos = m.index; melhor = c; } }
  return melhor;
}
const LADO = { principal: 'ca', oposta: 'la', fundo_a: 'fa', fundo_b: 'fb' };
/** O lado do jogo pela posição em texto (só o que dá para saber sem a orientação: principal, oposta, fundo). */
function ladoDoTexto(t) {
  const s = String(t || '').toLowerCase();
  if (/oposta|em frente à principal|frente a tribuna/.test(s)) return 'la';
  if (/principal|tribuna de honra|cabines/.test(s)) return 'ca';
  if (/fundo|cabeceira|atrás do gol|atrás de um dos gols|gol norte|gol sul|end\b/.test(s)) return 'fa';
  return null;
}
/** A marca própria do jogo a partir da da pesquisa (tipo + descrição + posição). */
function marcaDoJogo(m, e) {
  const d = `${m.descricao ?? ''} ${m.posicao ?? ''}`.toLowerCase();
  let tipo = m.tipo;
  if (tipo === 'outro') {
    if (/(pele|almofada|etfe|fachada).*(acende|led|ilumin)|(acende|led|ilumin).*(pele|almofada|fachada)/.test(d)) tipo = 'pele_led';
    else if (/\barco/.test(d)) tipo = 'arco';
    else if (/espiral|helicoid/.test(d)) tipo = 'rampas_espiral';
    else if (/pilone|mastro|torre de sustenta/.test(d)) tipo = 'mastros';
    else if (/cúpula|cupula|domo|ginásio|ginasio|arena coberta/.test(d)) tipo = 'cupula';
    else if (/telão|telao|placar eletr/.test(d)) tipo = 'telao';
    else if (/estátua|estatua|monumento/.test(d)) tipo = 'estatua';
    else return null;
  }
  if (tipo === 'letreiro' || tipo === 'relogio') return null;   // o nome vai na placa; o relógio não aparece de longe
  const out = { tipo };
  const lado = ladoDoTexto(m.posicao) ?? ladoDoTexto(m.descricao);
  if (lado) out.lado = lado;
  const c = corDoTexto(m.descricao);
  if (c) out.cor = c;
  // (o número também das colunas, das treliças e das costelas da fachada: o lote 2 do item 55 — as 50 costelas do Parc des Princes,
  // as 32 treliças de Samara; antes ficava o padrão de 60 do desenho)
  const n = d.match(/(\d+)\s*(torres|pilones|mastros|telões|teloes|arcos|colunas|treliças|trelicas|costelas)/);
  if (n) out.n = Number(n[1]);
  const alto = d.match(/(\d{2,3})\s*m\b/);
  if (alto && (tipo === 'arco' || tipo === 'mastros' || tipo === 'torres' || tipo === 'rampas_espiral')) out.alto = Number(alto[1]);
  // as torres de refletor (Morumbi: "estruturas metálicas com os refletores") viram torres de luz, não torres de concreto
  if (tipo === 'torres' && /refletor|ilumina/.test(d)) out.tipo = 'torres_luz';
  void e;
  return out;
}
const REGIOES = {
  br: ['Brazil'], latam: ['Mexico', 'Uruguay', 'Argentina', 'Ecuador', 'Colombia', 'Chile', 'Peru', 'Paraguay', 'Bolivia', 'Venezuela', 'Costa Rica'],
  eu_norte: ['Germany', 'England', 'Netherlands', 'Russia', 'Scotland', 'Belgium', 'Austria', 'Switzerland', 'Denmark', 'Sweden', 'Norway', 'Poland', 'Ukraine', 'Czech Republic', 'Wales', 'Ireland'],
  eu_sul: ['Spain', 'Portugal', 'France', 'Italy', 'Turkey', 'Greece', 'Croatia', 'Serbia'],
  mena: ['Saudi Arabia', 'Morocco', 'Qatar', 'Egypt', 'United Arab Emirates', 'Algeria', 'Tunisia', 'Iran'],
  asia: ['Japan', 'South Korea', 'China', 'India', 'Australia'], na: ['United States', 'USA', 'Canada'],
};
/** A região das cores do entorno pelo país (o da base; sem ele, Brasil). */
export function regiaoDoPais(p) { for (const [k, l] of Object.entries(REGIOES)) if (l.includes(p)) return k; return 'br'; }
/**
 * A 2ª cor dos painéis (a revisão do lote 2 do item 55, que virou regra no lote 3): o mosaico dos painéis alterna as duas
 * cores, e com a cor do clube como 2ª (saturada) metade da fachada saía vermelha, rosa ou verde. Saturada, ela vira a 1ª
 * escurecida com um toque da cor do clube (0,67 × a 1ª + 0,15 × a do clube, a conta das 28 do lote 2); neutra, fica. Vale
 * da pesquisa do lote 3 em diante (`lote` ≥ 3 na entrada): nos lotes 1 e 2 a revisão já decidiu cada uma (as 28 pelos ajustes,
 * as outras de propósito, como o dourado e preto do Molineux) e as formas deles ficam iguais.
 */
function cor2Paineis(c1, c2) {
  if (!c1 || !c2) return c2;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = rgb(c2), mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx < 40 || (mx - mn) / mx < 0.45) return c2;
  const a = rgb(c1);
  return '#' + a.map((v, i) => Math.round(Math.min(255, 0.67 * v + 0.15 * [r, g, b][i])).toString(16).padStart(2, '0')).join('');
}
/** A forma do jogo a partir de um estádio da pesquisa. */
export function formaDaPesquisa(e) {
  const lados = {};
  for (const a of e.arquibancadas ?? []) {
    const k = LADO[a.lado];
    if (!k) continue;
    lados[k] = [Math.round(a.profundidade_m ?? 0), Math.round((a.altura_m ?? 0) * 10) / 10, Math.max(1, Math.min(3, Math.round(a.aneis ?? 1))), a.coberta ? 1 : 0, a.camarotes ? 1 : 0];
  }
  // lado que faltou: o espelho (oposta ↔ principal, um fundo ↔ o outro)
  const par = { la: 'ca', ca: 'la', fa: 'fb', fb: 'fa' };
  for (const k of ['la', 'ca', 'fa', 'fb']) if (!lados[k] && lados[par[k]]) lados[k] = lados[par[k]].slice();
  // O estádio sem nada do outro lado da principal (a revisão do lote 5 do item 55, que virou regra; o Bosuilstadion do lote 4
  // tinha o mesmo defeito, corrigido à mão): com a oposta vazia, a câmera de TV — do lado de cá, o da principal — via o jogo
  // inteiro contra um campo vazio e as quinas dos sinalizadores caíam no fundo, junto do canto de lá (no escanteio a fumaça
  // tapava 6,5–6,7% do quadro: o G5 do teste-camera). A principal vai para o lado de lá e o lado vazio fica no de cá (a
  // câmera fica do lado sem arquibancada, como a foto do TM de quem vê a tribuna); as marcas com lado trocam junto, menos as
  // torres de luz, que ficam do lado de lá (do lado de cá elas põem uma coluna no plano geral do pré-jogo: o lote 3). Vale da
  // pesquisa do lote 5 em diante.
  const trocaLados = (e.lote ?? 0) >= 5 && lados.la && lados.ca && lados.la[0] === 0 && lados.ca[0] > 0;
  if (trocaLados) [lados.la, lados.ca] = [lados.ca, lados.la];
  const C = e.cobertura ?? {};
  const notas = `${C.notas ?? ''}`.toLowerCase();
  const corEstr = /treliça|treliças|vigas|arcos?/.test(notas) ? corDoTexto(notas.match(/(treliça|treliças|vigas|arcos?)[^.;]*/)?.[0]) : null;
  const marcas = (e.marcas_proprias ?? []).map(m => marcaDoJogo(m, e)).filter(Boolean);
  if (trocaLados) for (const m of marcas) if (m.tipo !== 'torres_luz' && (m.lado === 'la' || m.lado === 'ca')) m.lado = m.lado === 'la' ? 'ca' : 'la';
  // a cor do arco da sustentação (Estádio da Luz: os 4 arcos vermelhos)
  const arco = marcas.find(m => m.tipo === 'arco');
  if (C.sustentacao === 'arco' && arco) { marcas.splice(marcas.indexOf(arco), 1); }
  // As torres de luz dos estádios pequenos (a revisão do lote 4 do item 55, que virou regra): com a cobertura parcial ou
  // nenhuma e sem as torres pedidas, o desenho punha um poste a cada 7,5° no alto de cada arquibancada descoberta (a régua
  // dos grandes: o Camp Nou, o Monumental) — nos de 10 a 20 mil, uma cerca de postes no plano geral, quando as fotos mostram
  // 4 torres nos cantos — e, na família pequeno, as 4 torres de canto, 2 delas do lado de cá (a coluna no plano geral do
  // pré-jogo, a lição do lote 3). Vale da pesquisa do lote 4 em diante: as 2 torres do lado de lá.
  if ((e.lote ?? 0) >= 4 && (C.tipo === 'parcial' || C.tipo === 'nenhuma') && !marcas.some(m => m.tipo === 'torres_luz')) marcas.push({ tipo: 'torres_luz', lado: 'la', n: 2 });
  const pistaTxt = (e.marcas_proprias ?? []).map(m => `${m.descricao}`).join(' ').toLowerCase();
  const pistaCor = /pista/.test(pistaTxt) ? corDoTexto(pistaTxt.match(/pista[^.;|]*/)?.[0]) : null;
  const F = e.fachada ?? {}, K = e.cadeiras ?? {}, E = e.entorno ?? {};
  const led = hex(F.led) ?? (F.led && /acende|led|ilumin|rgb/i.test(F.led) && !/^\s*$/.test(F.led) ? corDoTexto(F.led) ?? null : null);
  const forma = {
    familia: e.tipo === 'pista' || e.pista_atletismo ? (e.tipo === 'pequeno' ? 'pequeno' : 'pista') : e.tipo,
    planta: e.planta, cantos: e.cantos === 'nao_se_aplica' ? undefined : e.cantos,
    pista: !!e.pista_atletismo,
    // na pista o recuo da planta é a folga DEPOIS da raia 8 (a pesquisa mede da linha lateral: a raia 8 termina a ~12,3 m)
    recuo: [e.recuo_m?.lateral == null ? null : (e.tipo === 'pista' || e.pista_atletismo ? Math.max(1.5, e.recuo_m.lateral - 12.3) : e.recuo_m.lateral), e.recuo_m?.fundo ?? null],
    lados,
    cob: { tipo: C.tipo, mat: C.material, cor: hex(C.cor) ?? corDoTexto(C.cor), sust: C.sustentacao, alto: C.altura_m || null, estr: corEstr ?? (C.sustentacao === 'arco' ? arco?.cor ?? null : null),
      // o comprimento coberto no meio de cada lado coberto (a marquise só no centro da principal: o `cob.comp` da revisão,
      // lido da pesquisa desde o lote 4 do item 55; sem ele a chave não entra e as formas dos lotes 1 a 3 ficam iguais)
      ...(Number.isFinite(C.comprimento_m) && C.comprimento_m > 0 ? { comp: C.comprimento_m } : {}) },
    fach: { estilo: F.estilo, cor: hex(F.cor), cor2: F.estilo === 'paineis' && (e.lote ?? 0) >= 3 ? cor2Paineis(hex(F.cor), hex(F.cor2)) : hex(F.cor2), led },
    cad: (K.cores ?? []).map(hex).filter(Boolean),
    padrao: K.padrao,
    marcas,
    entorno: { tipo: E.tipo, relevo: E.relevo, agua: E.agua },
    capacidade: e.capacidade,
    orientacao: Number.isFinite(e.orientacao_graus) ? e.orientacao_graus : null,
    letreiro: e.nome_oficial,
  };
  if (pistaCor) forma.pistaCor = pistaCor;
  // a cor da pista também pelas notas (o lote 2 do item 55: "pista de atletismo azul" ficava no tartan vermelho padrão)
  else if (forma.pista) { const c = corDoTexto(`${e.notas ?? ''}`.toLowerCase().match(/pista[^.;|]*/)?.[0]); if (c) forma.pistaCor = c; }
  // o piso em volta do gramado sem pista de atletismo (a antiga pista pintada do Morumbi, o tartan, o concreto colorido)
  const pisoTxt = pistaTxt.match(/(faixa|piso|antiga pista|pista)[^.;|]*(em volta|ao redor|entre o campo)[^.;|]*/)?.[0] ?? null;
  if (!forma.pista && pisoTxt) { const c = corDoTexto(pisoTxt); if (c) forma.piso = c; }
  if (!forma.cantos) delete forma.cantos;
  return forma;
}

/**
 * A mesma fonte para as cadeiras (item 69, PR 4): os campos de cadeira da base pela forma desenhada; o homônimo da mesma
 * cidade com a forma da principal; o 'liso' com 2ª cor dos sem forma vira 'misto'. Devolve quantos mudaram.
 */
export async function sincronizarCadeiras(base) {
  const GE = await import(pathToFileURL(path.join(RAIZ, 'js', 'estadio-generico.js')).href);
  const PL = await import(pathToFileURL(path.join(RAIZ, 'js', 'estadio-planta.js')).href);
  let n = 0;
  const poe = (ent, k, v) => { if ((ent[k] ?? null) !== v) { ent[k] = v; n++; } };
  const campos = (ent, forma) => {
    if (forma.entorno === 'maracana') {
      // o Maracanã: as cores da textura aprovada nas rodadas da prévia (o padrão dele, 'tigela-maracana', é um misto)
      const cs = PL.validarForma(forma).cadeiras;
      poe(ent, 'cadeiras_cor', cs[0]); poe(ent, 'cadeiras_cor2', cs[1] ?? null); poe(ent, 'cadeiras_padrao', 'misto');
      return;
    }
    const F = GE.validarFormaGenerica(forma);
    if (!F) return;
    poe(ent, 'cadeiras_cor', F.cadeiras[0]); poe(ent, 'cadeiras_cor2', F.cadeiras[1] ?? null); poe(ent, 'cadeiras_padrao', F.padrao);
  };
  for (const ent of Object.values(base.estadios)) {
    if (ent.forma && typeof ent.forma === 'object') { campos(ent, ent.forma); continue; }
    const c2 = hex(ent.cadeiras_cor2), c1 = hex(ent.cadeiras_cor);
    if ((ent.cadeiras_padrao ?? 'liso') === 'liso' && c2 && c2 !== c1) poe(ent, 'cadeiras_padrao', 'misto');
  }
  for (const [k, l] of Object.entries(base.homonimos ?? {})) {
    const t = base.estadios[k];
    for (const h of l) {
      // o homônimo de OUTRA cidade com a forma própria (item 8): as cadeiras pela forma dele
      if (t && h.cidade !== t.cidade) { if (h.forma && typeof h.forma === 'object') campos(h, h.forma); continue; }
      if (!t || !t.forma) continue;
      if (JSON.stringify(h.forma ?? null) !== JSON.stringify(t.forma)) { h.forma = JSON.parse(JSON.stringify(t.forma)); n++; }
      campos(h, h.forma);
    }
  }
  return n;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = JSON.parse(fs.readFileSync(SAIDA, 'utf8'));
  const ajustes = fs.existsSync(path.join(AQUI, 'ajustes-forma.json')) ? JSON.parse(fs.readFileSync(path.join(AQUI, 'ajustes-forma.json'), 'utf8')) : {};
  const lista = pesq.flatMap(p => { const j = JSON.parse(fs.readFileSync(p, 'utf8')); return Array.isArray(j) ? j : j.estadios ?? []; });
  let n = 0;
  const faltou = [];
  for (const e of lista) {
    if (SO && !SO.includes(e.chave)) continue;
    const principal = base.estadios[e.chave];
    // o homônimo de outra cidade (item 8): a entrada da pesquisa com a `cidade` dele
    const outra = e.cidade && principal && e.cidade !== principal.cidade;
    const ent = outra ? (base.homonimos?.[e.chave] ?? []).find(h => h.cidade === e.cidade) : principal;
    if (!ent) { faltou.push(outra ? `${e.chave} (${e.cidade})` : e.chave); continue; }
    if (ent.forma && ent.forma.entorno === 'maracana') continue;
    const forma = formaDaPesquisa(e);
    const aj = ajustes[outra ? `${e.chave}|${e.cidade}` : e.chave];
    if (aj) for (const [k, v] of Object.entries(aj)) forma[k] = v && typeof v === 'object' && !Array.isArray(v) && forma[k] && typeof forma[k] === 'object' ? { ...forma[k], ...v } : v;
    // a região (as cores das casas e dos telhados em volta): pelo país do estádio
    if (!forma.regiao) forma.regiao = regiaoDoPais(ent.pais);
    ent.forma = forma;
    // a capacidade pesquisada corrige a da base (a do TM pode estar errada)
    if (Number.isFinite(e.capacidade) && e.capacidade > 1000) ent.capacidade = e.capacidade;
    n++;
  }
  await sincronizarCadeiras(base);
  if (!SECO) fs.writeFileSync(SAIDA, JSON.stringify(base));
  console.log(`${n} formas ${SECO ? '(seco: nada gravado)' : 'gravadas em ' + SAIDA}${faltou.length ? `; fora da base: ${faltou.join(', ')}` : ''}`);
}
