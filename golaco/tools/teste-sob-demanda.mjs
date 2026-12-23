// O QUE SAIU DO 1º QUADRO CHEGA A TEMPO, E COM A REDE LENTA O JOGO SEGUE (item 152; navegador, 1280 × 720, qualidade Baixa). A página é a
// de QUEM JOGA (navigator.webdriver falso, com ?api=1 para a interface dos testes): as cenas ligadas, nada adiantado. A rede é atrasada
// de propósito (page.route): um módulo fica preso até o teste soltar, ou falha.
//   A  a rede normal: do 1º gesto em diante, a comemoração, o replay e a substituição prontos em ≤ 3 s, e pedidos ANTES dos outros; o gol
//      tem a comemoração e depois o replay; a troca tem a cena
//   B  a comemoração presa na rede: o gol segue sem a cena (como com ?comemoracao=0) — a saída no mesmo tick, com o mesmo hash da A, o
//      replay entra, 0 erros —; solto, o gol seguinte tem a cena
//   C  a comemoração que FALHA: o mesmo, 0 erros da página; o módulo é pedido de novo (INFO: se o navegador repete o import)
//   D  a substituição presa: a troca tem só a faixa ENTRA/SAI, o jogo não para; solta, a troca seguinte tem a cena
//   E  o pré-jogo, ligado: pedido na carga e pronto no 1º quadro (a abertura); preso na rede, a carga não espera mais que o prazo dela e a
//      partida começa sem ele (o tick anda); chegando com a tela antes do jogo aberta, o "Jogar partida" o começa; se ele falha, a
//      partida começa sem ele; desligado, não entra na carga
//   F  a pausa com o módulo do cartão preso: a lista abre e o "Voltar ao jogo" volta
//   G  sem ?api=1: a interface dos testes nunca pedida (nem com a pré-carga inteira); o __golaco.completar() a traz
// Reprova na base (o teste-carga a mede: lá tudo isto baixa antes do 1º quadro — A, B, D e E não têm o que atrasar; G: a interface inteira
// na página de quem joga).
//   node tools/teste-sob-demanda.mjs [--raiz <pasta do jogo>] [--so A,B,C,D,E,F,G]
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { golRoteirizado } from './lib/gol-roteirizado.mjs';

const args = process.argv.slice(2);
const raiz = path.resolve(args.includes('--raiz') ? args[args.indexOf('--raiz') + 1] : RAIZ);
const so = args.includes('--so') ? new Set(args[args.indexOf('--so') + 1].split(',')) : null;
const roda = s => !so || so.has(s);
const res = [];
const meta = (nome, medido, alvo, ok, info = false) => {
  res.push({ nome, ok: !!ok, info });
  console.log(`${info ? 'INFO    ' : ok ? 'PASSOU  ' : 'REPROVOU'}  ${nome}\n            ${medido}   (alvo: ${alvo})`);
};
const srv = await servidor(0, raiz);
const Q = 'q=baixa&hora=dia&semente=7&prepartida=0';

/** Uma porta na rede: os pedidos que casam com `re` esperam o abrir() (ou falham, com `falha` ligada). */
function porta(re) {
  let soltar;
  const p = { re, falha: false, pedidos: 0, presa: true, espera: new Promise(ok => { soltar = ok; }), abrir() { p.presa = false; soltar(); } };
  return p;
}
async function pagina(q, opc = {}) {
  const nav = await abrir({ largura: 1280, altura: 720 });
  const { contexto, pagina: pg } = nav;
  await contexto.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }); });
  const pedidos = [];
  pg.on('request', r => { const u = r.url(); if (u.startsWith(srv.url)) pedidos.push(u.slice(srv.url.length).split('?')[0]); });
  for (const p of opc.portas ?? []) {
    await contexto.route(u => p.re.test(u.pathname), async rota => {
      p.pedidos++;
      if (p.falha) { await rota.abort('failed').catch(() => {}); return; }
      if (p.presa) await p.espera;
      await rota.continue().catch(() => {});
    });
  }
  const t0 = Date.now();
  await pg.goto(`${srv.url}?${q}`, { waitUntil: 'commit' });
  await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 240000 });
  return {
    pg, pedidos, ms: Date.now() - t0, noPronto: [...pedidos],
    // (a falha de rede de propósito aparece no console como "Failed to load resource": não é erro da página)
    erros: () => nav.erros.filter(e => !/Failed to load resource|net::ERR_FAILED/.test(e)),
    fechar: () => nav.navegador.close(),
  };
}
const manual = pg => pg.evaluate(() => window.__golaco.relogio.usarManual(true));
const estado = (pg, n) => pg.evaluate(n => window.__golaco.sobDemanda.estado[n], n);
const espera = (pg, n, ms = 60000) => pg.waitForFunction(n => window.__golaco.sobDemanda.estado[n], n, { timeout: ms }).then(() => true, () => false);
const txtErros = e => (e.length ? e.slice(0, 2).join(' | ') : '0');

/**
 * Do gol até a saída + 40 passos, quadro a quadro com o relógio manual: a cena apareceu? por quantos quadros o tick ficou parado com ela?
 * o replay entrou? o tick da saída e o hash no gol + 190.
 */
const acompanhar = (pg, golTick) => pg.evaluate(golTick => {
  const g = window.__golaco, m = g.mundo, o = { cena: false, replay: false, ordem: '', saida: null, hash: null, n: 0, classe: false };
  while (o.n < 4500 && (m.tick < golTick + 190 || g.replay.estado.ativo)) {
    const antes = m.partida.estado;
    g.relogio.avancar(1000 / 60, { desenhar: false }); o.n++;
    if (g.comemoracao.ativa) { if (!o.cena) o.ordem += 'cena '; o.cena = true; }
    if (g.replay.estado.ativo) { if (!o.replay) o.ordem += 'replay '; o.replay = true; }
    if (document.documentElement.classList.contains('em-comemoracao')) o.classe = true;
    if (o.saida == null && antes === 'gol' && m.partida.estado !== 'gol') o.saida = m.tick - golTick;
    if (o.hash == null && m.tick === golTick + 190) o.hash = g.hash();
  }
  o.tick = m.tick - golTick;
  return o;
}, golTick);
const gol = pg => golRoteirizado(pg, { semente: 5, reiniciar: true });
/** Uma troca (9 → 22, ou a pedida) num lateral, até 400 quadros: a cena, a faixa e o tick andando. */
const troca = (pg, pares, reiniciar) => pg.evaluate(({ pares, reiniciar }) => {
  const g = window.__golaco;
  if (reiniciar) g.reiniciar({ modo: 'partida', semente: 7 });
  for (let i = 0; i < 240; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
  g.substituicaoDeTeste({ pares, parada: 'lateral' });
  const feitas = () => g.estadoTime(0).subs.feitas, f0 = feitas(), o = { cena: false, faixa: '', feita: false, tick: 0 };
  let k = 0;
  for (; k < 400 && feitas() === f0; k++) g.relogio.avancar(1000 / 60, { desenhar: false });
  o.feita = feitas() > f0;
  const t0 = g.mundo.tick;
  for (let i = 0; i < 90; i++) { if (g.cenaSubst.ativo) o.cena = true; const f = g.cenaSubst.faixa(); if (f.visivel) o.faixa = f.texto; g.relogio.avancar(1000 / 60, { desenhar: false }); }
  o.tick = g.mundo.tick - t0;
  return o;
}, { pares, reiniciar });

let hashA = null;
// ------------------------------------------------------------------------------------------------ A: a rede normal
if (roda('A') || roda('B') || roda('C')) {
  const P = await pagina(`${Q}&prejogo=0&api=1`);
  const { pg } = P;
  const cedo = await pg.evaluate(() => { const e = window.__golaco.sobDemanda.estado; return [e.gol, e.subst]; });
  const n0 = P.pedidos.length;
  const t = await pg.evaluate(() => {
    window.__t = { t0: null };
    window.addEventListener('keydown', () => { window.__t.t0 ??= performance.now(); }, true);
    const v = setInterval(() => { const e = window.__golaco.sobDemanda.estado; for (const n of ['gol', 'replay', 'subst']) if (e[n] && !(n in window.__t)) window.__t[n] = performance.now(); if (window.__golaco.sobDemanda.carregado) clearInterval(v); }, 5);
    return true;
  });
  await pg.keyboard.press('KeyW');
  await pg.waitForFunction(() => window.__golaco.sobDemanda.carregado, null, { timeout: 60000 }).catch(() => {});
  const ts = await pg.evaluate(() => window.__t), dt = n => Math.round((ts[n] ?? Infinity) - ts.t0);
  const depois = P.pedidos.slice(n0), i = a => depois.indexOf(a);
  const ant = Math.max(i('js/comemoracao.js'), i('js/render/replay.js'), i('js/substituicao.js')), outros = ['js/cena-cartao.js', 'js/pausa-tela.js', 'js/editor-time.js', 'js/render/cadeiras3d.js'].map(i).filter(k => k >= 0);
  meta('A1 a rede normal: nada da comemoração nem da substituição no pronto; do 1º gesto, os três prontos em ≤ 3 s e pedidos antes dos outros',
    `no pronto ${cedo.join(', ')}; comemoração ${dt('gol')} ms, replay ${dt('replay')} ms, substituição ${dt('subst')} ms; o último dos três é o pedido ${ant + 1}, o 1º dos outros o ${Math.min(...outros) + 1}${t ? '' : ''}`,
    'false, false; ≤ 3000 cada; antes', !cedo[0] && !cedo[1] && ['gol', 'replay', 'subst'].every(n => dt(n) <= 3000) && ant >= 0 && outros.length === 4 && ant < Math.min(...outros));
  await manual(pg);
  const gA = await gol(pg), a = await acompanhar(pg, gA.golTick);
  hashA = { golTick: gA.golTick, hash: a.hash, saida: a.saida };
  meta('A2 o gol com a rede normal: a comemoração, depois o replay', `gol no tick ${gA.golTick}; ${a.ordem || 'nada'}; a saída no gol + ${a.saida}`, 'cena replay', gA.ok && a.ordem.startsWith('cena replay'));
  if (roda('A')) {
    const s = await troca(pg, [{ sai: 9, entra: 22 }], true);
    meta('A3 a troca com a rede normal: a cena e a faixa', `feita ${s.feita}; cena ${s.cena}; faixa "${s.faixa}"`, 'a cena e a faixa', s.feita && s.cena && /entra 22/.test(s.faixa));
  }
  meta('A4 0 erros', txtErros(P.erros()), '0', P.erros().length === 0);
  await P.fechar();
}
// ------------------------------------------------------------------------------------------------ B e C: a comemoração presa e a que falha
for (const [letra, falha] of [['B', false], ['C', true]]) {
  if (!roda(letra)) continue;
  const p = porta(/\/js\/comemoracao\.js$/); p.falha = falha;
  const P = await pagina(`${Q}&prejogo=0&api=1`, { portas: [p] });
  const { pg } = P;
  await pg.keyboard.press('KeyW');
  const rep = await espera(pg, 'replay');
  await manual(pg);
  const g1 = await gol(pg), b = await acompanhar(pg, g1.golTick);
  meta(`${letra}1 a comemoração ${falha ? 'que falha' : 'presa na rede'}: o gol segue sem a cena, o replay entra, a saída no mesmo tick e o hash = o da rede normal`,
    `pedidos ${p.pedidos}; replay baixado ${rep}; ${b.ordem || 'nada'}; saída no gol + ${b.saida} (A: + ${hashA.saida}); hash ${b.hash} (A: ${hashA.hash}); em-comemoracao ${b.classe}`,
    'pedida; só o replay; iguais; false', p.pedidos >= 1 && rep && !b.cena && b.replay && !b.classe && b.saida === hashA.saida && b.hash === hashA.hash && g1.golTick === hashA.golTick);
  p.falha = false; p.abrir();
  if (!falha) await espera(pg, 'gol');
  else {
    // o gol de antes já pediu de novo (e falhou de novo); este pede outra vez com a rede de volta
    await gol(pg); await espera(pg, 'gol', 5000);
  }
  const ok = await estado(pg, 'gol');
  const g2 = await gol(pg), b2 = await acompanhar(pg, g2.golTick);
  if (!falha) meta('B2 a comemoração solta: o gol seguinte tem a cena e o replay', b2.ordem || 'nada', 'cena replay', b2.ordem.startsWith('cena replay'));
  else meta('C2 a rede voltou: o navegador repete o import que falhou? (a página pede de novo a cada gol; senão, a partida segue sem a cena)', `módulo ${ok}; pedidos ${p.pedidos}; ${b2.ordem}`, 'o replay sempre', b2.replay, !ok);
  meta(`${letra}3 0 erros da página`, txtErros(P.erros()), '0', P.erros().length === 0);
  await P.fechar();
}
// ------------------------------------------------------------------------------------------------ D: a substituição presa
if (roda('D')) {
  const p = porta(/\/js\/substituicao\.js$/);
  const P = await pagina(`${Q}&prejogo=0&api=1`, { portas: [p] });
  const { pg } = P;
  await pg.keyboard.press('KeyW');
  // (o replay e a comemoração chegam; os outros esperam no máximo SOB_ANTES_MS por esta)
  const outros = await espera(pg, 'cenas', 20000);
  await manual(pg);
  const a = await troca(pg, [{ sai: 9, entra: 22 }], true);
  meta('D1 a substituição presa na rede: a troca tem só a faixa ENTRA/SAI, o jogo não para; os outros módulos não esperam por ela',
    `pedidos ${p.pedidos}; as cenas ${outros}; feita ${a.feita}; cena ${a.cena}; faixa "${a.faixa}"; o tick andou ${a.tick} em 90 quadros`,
    'só a faixa; ≥ 80', p.pedidos >= 1 && outros && a.feita && !a.cena && /entra 22/.test(a.faixa) && a.tick >= 80);
  p.abrir(); await espera(pg, 'subst');
  const b = await troca(pg, [{ sai: 7, entra: 19 }], false);
  meta('D2 a substituição solta: a troca seguinte tem a cena', `feita ${b.feita}; cena ${b.cena}`, 'true, true', b.feita && b.cena);
  meta('D3 0 erros', txtErros(P.erros()), '0', P.erros().length === 0);
  await P.fechar();
}
// ------------------------------------------------------------------------------------------------ E: o pré-jogo
if (roda('E')) {
  const PRE = 'js/render/prejogo.js', re = /\/js\/render\/prejogo\.js$/;
  const andou = pg => pg.waitForFunction(() => window.__golaco.mundo.tick > 5, null, { timeout: 30000 }).then(() => true, () => false);
  {
    const P = await pagina(`${Q}&api=1`);
    const r = await P.pg.evaluate(() => ({ fase: window.__golaco.prejogo?.fase ?? null, tick: window.__golaco.mundo.tick }));
    meta('E1 o pré-jogo ligado (o padrão): pedido na carga e na abertura no 1º quadro', `pedido antes do pronto ${P.noPronto.includes(PRE)}; fase ${r.fase}; tick ${r.tick}`, 'true; abertura; 0', P.noPronto.includes(PRE) && r.fase === 'abertura' && r.tick === 0);
    meta('E1 0 erros', txtErros(P.erros()), '0', P.erros().length === 0);
    await P.fechar();
  }
  {
    const p = porta(re), P = await pagina(`${Q}&api=1`, { portas: [p] });
    const ok = await andou(P.pg);
    meta('E2 o pré-jogo preso na rede: a carga não espera por ele para sempre e a partida começa sem ele', `pronto em ${(P.ms / 1000).toFixed(1)} s; pedido ${p.pedidos}; o tick anda ${ok}`, '≤ 60 s; anda', ok && p.pedidos === 1 && P.ms <= 60000);
    meta('E2 0 erros', txtErros(P.erros()), '0', P.erros().length === 0);
    p.abrir(); await P.fechar();
  }
  {
    const p = porta(re), P = await pagina(`${Q.replace('prepartida=0', 'prepartida=1')}&api=1`, { portas: [p] });
    const { pg } = P;
    const a = await pg.evaluate(() => ({ aberta: window.__golaco.prepartida.aberta, fundo: window.__golaco.prepartida.estado?.fundo, tick: window.__golaco.mundo.tick }));
    p.abrir(); await espera(pg, 'prejogo');
    await pg.evaluate(() => window.__golaco.prepartida.jogar());
    const fase = await pg.waitForFunction(() => window.__golaco.prejogo?.fase === 'rodando', null, { timeout: 20000 }).then(() => 'rodando', () => 'parado');
    meta('E3 a tela antes do jogo aberta com o pré-jogo preso (o fundo é o jogo parado); ele chega e o "Jogar partida" o começa', `${JSON.stringify(a)}; depois do Jogar: ${fase}`, 'aberta, jogo, tick 0; rodando', a.aberta && a.fundo === 'jogo' && a.tick === 0 && fase === 'rodando');
    meta('E3 0 erros', txtErros(P.erros()), '0', P.erros().length === 0);
    await P.fechar();
  }
  {
    const p = porta(re); p.falha = true;
    const P = await pagina(`${Q}&api=1`, { portas: [p] });
    const ok = await andou(P.pg);
    meta('E4 o pré-jogo que falha: a partida começa sem ele, na hora', `pronto em ${(P.ms / 1000).toFixed(1)} s; o tick anda ${ok}; ${txtErros(P.erros())} erros`, 'anda; 0', ok && P.erros().length === 0);
    await P.fechar();
  }
}
// ------------------------------------------------------------------------------------------------ F: a pausa com o cartão preso
if (roda('F')) {
  const p = porta(/\/js\/pausa-tela\.js$/), P = await pagina(`${Q}&prejogo=0&api=1`, { portas: [p] });
  const { pg } = P;
  await pg.keyboard.press('KeyP');
  await pg.waitForTimeout(400);
  const a = await pg.evaluate(() => { const b = [...document.querySelectorAll('#menu button')].filter(e => e.getClientRects().length); return { menu: !document.getElementById('menu').hidden, itens: b.length }; });
  const t0 = await pg.evaluate(() => window.__golaco.mundo.tick);
  await pg.keyboard.press('KeyP');
  const volta = await pg.waitForFunction(t => window.__golaco.mundo.tick > t + 5, t0, { timeout: 20000 }).then(() => true, () => false);
  meta('F1 a pausa com o módulo do cartão preso na rede: a lista abre e o jogo volta', `pedido ${p.pedidos}; menu ${a.menu}, ${a.itens} botões; volta ${volta}`, 'aberta; ≥ 6 botões; volta', p.pedidos >= 1 && a.menu && a.itens >= 6 && volta);
  meta('F2 0 erros', txtErros(P.erros()), '0', P.erros().length === 0);
  p.abrir(); await P.fechar();
}
// ------------------------------------------------------------------------------------------------ G: a página de quem joga
if (roda('G')) {
  const P = await pagina(`${Q}&prejogo=0`);
  const { pg } = P;
  await pg.keyboard.press('KeyW');
  // (a pré-carga inteira: sem a interface dos testes, pela rede — os clipes das cenas e as cadeiras são dos últimos)
  const t0 = Date.now();
  while (Date.now() - t0 < 30000 && !(P.pedidos.includes('js/pausa-tela.js') && P.pedidos.includes('js/render/cadeiras3d.js'))) await pg.waitForTimeout(100);
  await pg.waitForTimeout(1500);
  const a = await pg.evaluate(() => ({ chaves: Object.keys(window.__golaco), mundo: 'mundo' in window.__golaco, pronto: window.__golaco.pronto }));
  const pedida = P.pedidos.includes('js/api-testes.js');
  const b = await pg.evaluate(async () => { await window.__golaco.completar?.(); const g = window.__golaco; return { tick: g.mundo?.tick ?? null, hash: typeof g.hash === 'function' && Number.isInteger(g.hash()), pronto: g.pronto }; });
  meta('G1 a página de quem joga: a interface dos testes nunca pedida (só o núcleo); o __golaco.completar() a traz pelo console',
    `pedida ${pedida}; ${a.chaves.length} nomes (${a.chaves.join(', ').slice(0, 80)}); depois: tick ${b.tick}, hash ${b.hash}, pronto ${b.pronto}`, 'false; sem o mundo; tick e hash', !pedida && !a.mundo && a.pronto && b.tick > 0 && b.hash && b.pronto);
  meta('G2 0 erros', txtErros(P.erros()), '0', P.erros().length === 0);
  await P.fechar();
}
await srv.fechar();
const falhas = res.filter(r => !r.ok && !r.info);
console.log(`\nteste-sob-demanda: ${falhas.length ? `REPROVOU (${falhas.length})` : `PASSOU (${res.length} metas)`}`);
process.exit(falhas.length ? 1 : 0);
