// Identidade visual da partida na PÁGINA (DOM): lê o pedido do Total Match (ponte-tm.js), monta a identidade
// (identidade.js, pura) e DECODIFICA os escudos antes de criarCampo/criarTorcida — os canvas das placas, das bandeiras,
// dos bandeirões e da fachada são desenhados uma vez só, e um escudo que chegasse depois sairia em branco. Tempo limite
// ESPERA_ESCUDO_MS (os dois em paralelo); o escudo que não carregou (endereço quebrado, sem rede, outra origem sem
// CORS) vira o de reserva — a sigla num escudo nas cores do time (identidade.js urlEscudoSigla).
// Estádio (15/10): na pro sem jogo neutro a base assets/tm/estadios.json vem junto (≤ ESPERA_BASE_MS; sem ela, o Estádio
// Total Match) e, com o estádio achado, render/fachada-estilos.js; no genérico, o símbolo do TM vai para a placa e (02/12) a
// forma própria do Estádio Total Match (estadio-tm.js, render/estadio-tm.js, a marca do TM: só aqui, por import()).
// Sem ?tm: null na hora (os desenhos de hoje) e identidade.js nem é baixado (import dinâmico: o download inicial não
// cresce — tools/teste-carga.mjs, ≤ 4 MB).
import { PEDIDO_TM } from '../ponte-tm.js';
import { mascaraGolaco, mascaraTexto } from './texturas.js';

export const ESPERA_ESCUDO_MS = 1500;
const ESPERA_BASE_MS = 2500;
const TM_LIGADO = (() => { try { return new URLSearchParams(location.search).get('estadioTM') !== '0'; } catch (_) { return true; } })();
const urlTm = f => new URL('../../assets/tm/' + f, import.meta.url).href;
let modulo = null;   // identidade.js, depois de carregado (só com ?tm)

/** Carrega e decodifica uma imagem (null se falhar ou passar do tempo). */
function carregar(url, ms) {
  return new Promise(resolver => {
    if (!url) { resolver(null); return; }
    const img = new Image();
    // outra origem: pede com CORS (sem ele o canvas "suja" e a textura não sobe para a GPU); data: e a mesma origem não
    try { const u = new URL(url, location.href); if (u.protocol !== 'data:' && u.origin !== location.origin) img.crossOrigin = 'anonymous'; } catch (_) { /* endereço estranho: tenta assim mesmo */ }
    let feito = false, tempo = 0;
    const fim = ok => {
      if (feito) return;
      feito = true; clearTimeout(tempo);
      resolver(ok && (img.naturalWidth || img.width) > 0 ? img : null);
    };
    tempo = setTimeout(() => fim(false), ms);
    img.onerror = () => fim(false);
    img.onload = () => { if (!img.decode) fim(true); };
    img.src = url;
    if (img.decode) img.decode().then(() => fim(true), () => fim(false));
  });
}

// (item 136) a marca do TM (o logo e o símbolo) em WebP onde o css/tm.css também o usa (o MESMO teste do @supports de lá: o 3D e a
// tela pedem a mesma imagem, baixada uma vez); sem o image-set com type() (Safari 16.x), o PNG, como o CSS
const MARCA_WEBP = (() => {
  try { return typeof CSS !== 'undefined' && CSS.supports('background-image', "image-set(url('x.webp') type('image/webp'))"); } catch (_) { return false; }
})();

/** A marca do TM: o WebP e, se ele não carregar, o PNG de reserva no tempo que sobrou (≥ 300 ms, como o escudo de reserva). */
async function carregarMarca(nome, ms) {
  if (!MARCA_WEBP) return carregar(urlTm(nome + '.png'), ms);
  const t0 = performance.now();
  return (await carregar(urlTm(nome + '.webp'), ms)) ?? carregar(urlTm(nome + '.png'), Math.max(300, ms - (performance.now() - t0)));
}

/** A base dos estádios (só na pro sem jogo neutro); null se falhar ou passar do tempo (o formato: identidade.js). */
function carregarBase(p) {
  if (!p || p.edicao !== 'pro' || p.partida?.neutro) return null;
  const ctl = new AbortController(), tempo = setTimeout(() => ctl.abort(), ESPERA_BASE_MS);
  return fetch(urlTm('estadios.json'), { signal: ctl.signal }).then(r => (r.ok ? r.json() : null)).catch(() => null).finally(() => clearTimeout(tempo));
}

/** As camisas reais da temporada (só na pro, com ou sem jogo neutro); null se falhar ou passar do tempo. */
function carregarUniformes(p) {
  if (!p || p.edicao !== 'pro') return null;
  const ctl = new AbortController(), tempo = setTimeout(() => ctl.abort(), ESPERA_BASE_MS);
  const json = f => fetch(urlTm(f), { signal: ctl.signal }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  // os patrocínios (só a versão de TESTE da pro; dono, 22/10: "vamos tirar dps") vão junto com as camisas reais
  return Promise.all([json('uniformes.json'), json('patrocinios.json')])
    .then(([u, pat]) => (u ? { ...u, patrocinios: pat?.clubes ? { ...pat, base: urlTm('patrocinios/') } : null } : null))
    .finally(() => clearTimeout(tempo));
}

/**
 * A identidade da partida desta página: null sem ?tm (os desenhos de hoje) ou a do pedido do TM com os escudos já
 * decodificados (`times[t].escudo.img`; `escudo.url` passa a ser a do escudo de reserva se o do TM não carregou), e
 * `estilos` (estádio real) ou `estadio.simboloImg`.
 */
export async function identidadeDaPagina(pedido = PEDIDO_TM) {
  if (!pedido) return null;
  let ident;
  try {
    const [mod, base, uniformes] = await Promise.all([import('../identidade.js'), carregarBase(pedido), carregarUniformes(pedido)]);
    modulo = mod;
    ident = modulo.identidadeDoPedido(pedido, base, uniformes);
  } catch (e) { console.warn('identidade do Total Match:', e); return null; }
  const t0 = performance.now();
  // estádio real: o desenho dele (falhou = o Estádio Golaço nas cores dele); senão o símbolo do TM na placa
  const est = ident.estadio.real
    ? import('./fachada-estilos.js').then(m => { ident.estilos = m; ident.arquibancada.corCadeira = m.corCadeiraReal; }, e => console.warn('estádio:', e))
    : carregarMarca('simbolo', ESPERA_ESCUDO_MS).then(img => { ident.estadio.simboloImg = img; });
  // a forma própria do estádio (só aqui): o Maracanã pela planta dele (estadio-planta.js + render/estadio-real.js); os
  // outros pela planta genérica das famílias (estadio-generico.js + render/estadio-generico.js)
  const fb = ident.estadio.real ? ident.estadio.dados?.forma : null;
  const generica = !!fb && fb.entorno !== 'maracana';
  const forma = fb
    ? (generica
      ? Promise.all([import('../estadio-generico.js'), import('./estadio-generico.js')]).then(([P, real]) => {
        const planta = P.criarPlantaGenerica(fb, ident.torcida);
        if (planta) { ident.forma3d = { planta, real }; real.ligarForma(planta); }
      }, e => console.warn('forma do estádio:', e))
      : Promise.all([import('../estadio-planta.js'), import('./estadio-real.js')]).then(([P, real]) => {
        const planta = P.criarPlanta(P.validarForma(fb), ident.torcida);
        if (planta) { ident.forma3d = { planta, real }; real.ligarForma(planta); }
      }, e => console.warn('forma do estádio:', e)))
    : null;
  // o Estádio Total Match (02/12: a "Arena icônica TM", forma própria: estadio-tm.js + render/estadio-tm.js) e a marca dele;
  // ?estadioTM=0 volta ao Estádio Golaço com o nome do TM
  const formaTM = !ident.estadio.real && TM_LIGADO
    ? Promise.all([import('../estadio-tm.js'), import('./estadio-tm.js'), carregarMarca('logo', ESPERA_ESCUDO_MS)]).then(([P, real, logo]) => {
      ident.estadio.logoImg = logo;
      const planta = P.criarPlantaTM(ident.torcida);
      if (planta) { ident.forma3d = { planta, real }; ident.estadio.tm = true; real.ligarForma(planta); }
    }, e => console.warn('Estádio Total Match:', e))
    : null;
  await Promise.all(ident.times.map(async T => {
    let img = await carregar(T.escudo.url, ESPERA_ESCUDO_MS);
    if (!img && T.escudo.url !== T.escudo.gerado) {
      img = await carregar(T.escudo.gerado, Math.max(300, ESPERA_ESCUDO_MS - (performance.now() - t0)));
      T.escudo.url = T.escudo.gerado;
      T.escudo.falhou = true;
    }
    T.escudo.img = img;
  }));
  await est;
  await forma;
  await formaTM;
  ident.msEscudos = Math.round(performance.now() - t0);
  return ident;
}

/** Extras do placar (escudo-imagem, cor do time, cores do minimapa: identidade.js extrasPlacar); sem ?tm, {}. */
export function extrasPlacar(ident, t) { return ident && ident.tm && modulo ? modulo.extrasPlacar(ident, t) : {}; }

/** Máscara do mosaico das cadeiras: "GOLAÇO" (sem ?tm, a de hoje) ou o nome do mandante do Total Match. */
export function mascaraDaIdentidade(ident) {
  return ident && ident.tm ? mascaraTexto(ident.mosaico.texto, 2.6) : mascaraGolaco();
}
