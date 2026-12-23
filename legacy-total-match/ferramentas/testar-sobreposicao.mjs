// Teste "nada sobre nada": procura botões/cartões que se encostam ou saem da tela, em 7 larguras (celular, tablet, PC).
// uso (servidor na pasta do jogo, porta 8207): node ferramentas/testar-sobreposicao.mjs <pasta-dos-prints> [rota: modes|ut|ut-squad|nego...]
// (nego: a negociação de compra, coach-nego-club — uma carreira com o 1º clube da 1ª liga e um jogador do 2º clube)
// (rota com parâmetros pela query: 'compmode-list?cat=clubcup' — as listas do Modo Competição: league, clubcup e natcup;
//  'coach-…' monta uma carreira com o 1º clube da 1ª liga — 'coach-comps?tab=league' é a tabela com a legenda das zonas e
//  'coach-title' a tela de título com a copa ganha; 'coach-free' sem clube; 'coach-honours' e 'coach-retire' com todos os títulos —; 'compmode-hub' cria pela tela a 1ª copa de clubes com o 1º time)
// (outro endereço: TM_BASE=http://127.0.0.1:8283 node ferramentas/testar-sobreposicao.mjs ...)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import fs from 'fs';
const { chromium } = pkg;
const D = process.argv[2]; fs.mkdirSync(D, { recursive: true });
const ROTA = process.argv[3] || 'modes';
const TAMANHOS = [['cel360', 360, 740, 3, true], ['cel390', 390, 844, 3, true], ['cel430', 430, 932, 3, true], ['tablet', 820, 1180, 2, true], ['pc1280', 1280, 800, 1, false], ['pc1440', 1440, 900, 1, false], ['pc1920', 1920, 1080, 1, false]];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const resumo = {};
for (const [nome, w, h, dpr, mob] of TAMANHOS) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mob, hasTouch: mob });
  const p = await ctx.newPage();
  if (mob) { const cdp = await ctx.newCDPSession(p); try { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, left: 0, bottom: 34, right: 0 } }); } catch (e) {} }
  const erros = []; p.on('pageerror', e => erros.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { localStorage.setItem('totalmatch:__edition', 'pro'); localStorage.setItem('totalmatch:su_unlocked', '1'); });
  await p.goto((process.env.TM_BASE || 'http://localhost:8207') + '/index.html', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => window.TM && TM.ui && TM.ui.go, { timeout: 40000 });
  await p.waitForTimeout(1200);
  if (ROTA.startsWith('ut')) await p.evaluate(() => { const s = TM.ut._new('Real Suprir'); TM.ut.openPack(s, { n: 26, lo: 66, hi: 82, rare: .4 }); TM.ut.autoFill(s); s.coins = 30000; TM.ut.save(); });
  if (ROTA === 'nego') await p.evaluate(() => {
    const w = TM.data.world(), ids = w.leagues[0].clubIds;
    const c = TM.comp.newClubCareer(ids[0], { clubId: ids[0], currency: 'eur', injection: 0, coachName: 'Teste', coachMode: 'create', board: 'intermediaria', role: 'treinador', allowRestart: false, noSack: false, sackMode: 'propostas' });
    TM.storage.saveCoachCareer(c);
    window.__negoPid = TM.data.clubPlayers(ids[1]).slice().sort((a, b) => a.overall - b.overall)[6].id;
  });
  if (ROTA.startsWith('coach-')) await p.evaluate(r => {
    const ids = TM.data.world().leagues[0].clubIds;
    const c = TM.comp.newClubCareer(ids[0], { clubId: ids[0], currency: 'eur', injection: 0, coachName: 'Teste', coachMode: 'create', board: 'intermediaria', role: 'treinador', allowRestart: false, noSack: false, sackMode: 'propostas' });
    if (r.startsWith('coach-title')) { c.comps.cup.championId = c.teamId; c.titlesShown = {}; c.titlesShown[c.season + '-league'] = true; }
    if (r === 'coach-free') TM.comp.leaveClub(c, 'pediu demissão');
    if (r === 'coach-honours' || r === 'coach-retire') {
      const nome = TM.data.club(ids[3]).name, tudo = { leagueChampion: true, cupChampion: true, contChampion: true, cont2Champion: true, mundialChampion: true, interChampion: true };
      c.honours = [{ season: 1, clubName: nome, clubId: ids[3], leaguePos: 1, ...tudo }, { season: 2, saiu: true, clubName: nome, clubId: ids[3], cupChampion: true, cont2Champion: true }, { season: 2, clubName: c.teamName, clubId: c.teamId, leaguePos: 12 }];
      c.natTitles = [{ season: 1, name: 'Inglaterra' }]; c.clubHistory = [{ clubId: ids[3], clubName: nome, season: 2, left: 'trocou de clube' }]; c.season = 3;
    }
    TM.storage.saveCoachCareer(c);
  }, ROTA);
  if (ROTA === 'compmode-hub') await p.evaluate(() => {
    TM.storage.remove('compmode'); TM.ui.go('compmode-list', { cat: 'clubcup' });
    document.querySelector('.screen.is-active .comp-list-item').click();
    document.querySelector('.screen.is-active .club-pick').click();
    [...document.querySelectorAll('.screen.is-active button')].find(x => /Começar/.test(x.textContent)).click();
  });
  await p.evaluate(r => {
    if (r === 'nego') return TM.ui.go('coach-nego-club', { pid: window.__negoPid });
    const [nome, q] = r.split('?');
    TM.ui.go(nome, q ? Object.fromEntries(new URLSearchParams(q)) : undefined);
  }, ROTA); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  const r = await p.evaluate(() => {
    const scr = document.querySelector('.screen.is-active') || document.querySelector('.screen');
    const sel = 'button, a[href], [role=button], input, select, .vit-carta, .vit-mais-b, .ut-card, .ut-slot-role, .ut-sem-contrato, .utm-adv, .uth-dest, .uth-modo, .ut-tile';
    const els = [...document.querySelectorAll(sel)].filter(e => {
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05 || cs.pointerEvents === 'none') return false;
      const rc = e.getBoundingClientRect(); if (rc.width < 4 || rc.height < 4) return false;
      // dentro de algo invisível?
      let a = e.parentElement; while (a) { const c2 = getComputedStyle(a); if (c2.display === 'none' || c2.visibility === 'hidden' || +c2.opacity < 0.05) return false; a = a.parentElement; }
      return true;
    });
    const nome = e => (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : e.tagName) + (e.textContent ? ' "' + e.textContent.trim().slice(0, 18) + '"' : '');
    const pares = [];
    // (a camada fixa de cada um: uma barra fixa embaixo — a da Criar sala, a do Saguão — fica por cima do conteúdo que rola por
    // baixo dela de propósito; só se comparam os da mesma camada, como no nada sobre nada dos testes do leilão)
    const camada = e => { let a = e; while (a && a !== document.body) { if (getComputedStyle(a).position === 'fixed') return a; a = a.parentElement; } return null; };
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const A = els[i], B = els[j];
      if (A.contains(B) || B.contains(A) || camada(A) !== camada(B)) continue;
      const a = A.getBoundingClientRect(), bb = B.getBoundingClientRect();
      const ix = Math.min(a.right, bb.right) - Math.max(a.left, bb.left), iy = Math.min(a.bottom, bb.bottom) - Math.max(a.top, bb.top);
      if (ix > 1 && iy > 1) pares.push(nome(A) + '  X  ' + nome(B) + '  (' + Math.round(ix) + 'x' + Math.round(iy) + ')');
    }
    // conteúdo cortado na lateral (sai da tela) e rolagem lateral
    const larg = document.documentElement.clientWidth;
    const fora = els.filter(e => { const rc = e.getBoundingClientRect(); return rc.right > larg + 1 || rc.left < -1; }).map(nome).slice(0, 8);
    return { n: els.length, sobre: pares, fora, rolaLado: document.documentElement.scrollWidth > larg + 1 };
  });
  await p.screenshot({ path: `${D}/${nome}.png`, fullPage: true });
  resumo[nome] = { clicaveis: r.n, sobreposicoes: r.sobre.length, exemplos: r.sobre.slice(0, 12), foraDaTela: r.fora, rolaLado: r.rolaLado, erros: erros.length };
  await ctx.close();
}
console.log(JSON.stringify(resumo, null, 1));
await b.close();
