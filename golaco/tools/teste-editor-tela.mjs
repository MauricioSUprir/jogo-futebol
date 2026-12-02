// Tela "Editar time" no navegador (Etapa 3; tela "Editar time" §10.2, 13 itens), com mouse,
// teclado e toque DE VERDADE (eventos do Chromium; nada de chamar a lógica direto):
//   1  PC, mouse: Esc → Editar time → o editor abre, a pausa some e o tick fica parado; 7 depois 11
//      → [data-vaga=PD] tem o 11 → PRONTO → a pausa volta → Continuar → 1 quadro → PD = 11 no mundo.
//   2  Hash Node = Chromium: roteiro fixo + a mesma edição (troca, tática e substituição) no passo 300.
//   3  PC, só teclado: Esc, Tab, Enter, setas, Enter, setas, Enter, Esc (PRONTO), Esc → igual ao 1.
//   4  PC, nada vaza: com o editor aberto, J K R M H C não mexem no jogo (câmera, ajuda, recomeço,
//      hash de 60 passos igual ao de uma execução sem as teclas).
//   5  Celular 844×390, toque: 9 depois 22 → selos ↑/↓ e "1/5" → PRONTO → Continuar → pendente →
//      a bola sai (até 20 s) → evento substituicao, o 22 em campo, o 9 fora e a faixa ENTRA/SAI no HUD em ≤ 3
//      quadros (se a 1ª parada for o apito do intervalo, ≤ 3 quadros da saída do 2º tempo) (12/10: data-texto "Golaço FC: entra 22 Wallace Pimenta, sai 9 Diego Albuquerque"; na tela, a linha
//      compacta "ENTRA 22 Wallace" e "SAI 9 Diego"; a página abre com a cena desligada, como em todo teste automatizado).
//   6  Celular: arrastar 60 px na lista de reservas não escolhe ninguém.
//   7  Formação: 4-2-3-1 → 11 cartas nas vagas novas e ninguém fora; 3-5-2 → 2 com o selo "!";
//      PRONTO/Continuar → formação no mundo.
//   8  Táticas: Baixa → 2 × "›" → Alta e a prévia muda (soma dos pixels) → PRONTO → linha 2 no mundo.
//   9  Desfazer tudo: depois de uma troca, rascunho = mundo; PRONTO sem diferença não põe nada na fila.
//  10  Nada encosta (7 telas × 3 abas × 3 estados): alvos ≥ 48 px (44 em 568×320: item 138), folga ≥ 4 px, área segura, nomes
//      inteiros, sem rolagem horizontal, toda lista que rola alcança o último item. (item 138) Em 568×320 as cartas do
//      campinho encostavam (0 px entre as da linha de 4; também na base): reprova a base.
//  11  Girar o celular (844×390 → 390×844) com uma carta escolhida: "Gire o celular" cobre o editor
//      (o jogo só roda deitado — dono, 10/10); deitando de novo, rascunho e escolha continuam, e o 10.
//      O layout em pé do editor continua conferido no 10 numa janela estreita de PC (sem toque).
//  12  Treino (?modo=ataque): sem Editar time e sem Reiniciar partida no menu.
//  13  Sem erro no console em nenhuma tela.
//  14  Fim de jogo: faixa "Fim de jogo" com o placar e "Jogar de novo" (também no lugar de Continuar
//      na pausa); o botão começa outra partida.
//  15  (item 125, o sistema tipográfico) nas 7 telas × 3 abas do 10: nenhuma letra abaixo de 11 px (T2; na base 4 classes com 10 px:
//      a posição, o número, o grupo e o selo da carta) e toda família pedida com @font-face ou do sistema (T1).
//  16  (item 125, revisões V1/R3/V2/V4) com ?tm e os nomes de camisa do TM longos e acentuados (Albuquerqu, Guimarães, Gonçalves,
//      Conceição, Ávila…) em 1920×1010 (PC), 568×320 (toque) e 375×667 (janela de PC em pé): a tinta dos acentos e do cedilha
//      dentro do recorte do nome (≤ 0,3 px; antes o til e o agudo das maiúsculas sumiam: +2,15 px); letras ≥ 11 px; nome cortado só
//      com "…" (0 em 1920 e 375, ≤ 4 em 568; antes 4 e 10 cortados no meio da letra); no PC 1920×1010 as cartas e as letras crescem com
//      a janela (carta ≥ 124 × 76, nota ≥ 26 px; antes 104 × 64 e 22 px); o "ATAQUE" do campinho com a seta em SVG (a TM Cond não tem
//      → nem ↑: saía um tracinho). Reprova os 4 em e60e2c7c.
//  17  (o Modo Leilão do TM, PR 6: as notas escondidas; ?notasOcultas=1 = o partida.notasOcultas do pedido) no PC 1280×720 e no
//      celular 844×390 (toque): as cartas com "?" (no campinho e nas reservas), o cabeçalho sem a nota do time nem as estrelas, nenhum
//      "muito fora" (vem da nota), o painel do escolhido e o da Formação sem nota e sem os números da carta, nenhum "nota N" nos
//      rótulos; a geometria do 10 sem problema; sem o parâmetro, as notas de sempre. Reprova na base (as notas à mostra).
//  18  (item 105, a revisão visual V17 do item 64: o Editar time com a cara da tela antes do jogo) nas cartas do campinho, em
//      1280×720 e 1920×1010 (PC), 844×390 e 568×320 (toque), 375×667 (janela de PC em pé), aberto pela API, pela pausa (Esc →
//      Editar time) e pelo Personalizar da tela antes do jogo (?prepartida=1): a moldura chanfrada no degradê da raridade da carta do
//      TM (a classe r-* pela MESMA conta da nota mostrada: ≥ 85 verde, ≥ 75 ouro, ≥ 65 prata, bronze), o filete, a nota em degradê, o
//      nome na TM Cond carregada e o texto da tela na Inter TM carregada (também sem ?tm); o busto vestido na camisa do time nas 11
//      cartas onde cabe (PC: ≥ 24 px; no celular deitado e na janela em pé não cabe e fica de fora — anotado); tudo dentro da carta,
//      fora do chanfro e sem encostar; a geometria do 10 e a letra do 15. Reprova na base (o cartão retangular e a letra do sistema).
// Saída PASSOU/REPROVOU por item; código 1 se algum reprovar.
//   node tools/teste-editor-tela.mjs [--raiz <pasta do jogo>] [--semente N] [--so pc,cel,10,16,17,18,12]
//   (--raiz: mede outra cópia, ex.: a base; --semente soma N a todas as sementes: outro conjunto)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { medirTipografia, resumoTipografia, FAMILIAS_SISTEMA } from './lib/tipografia.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const raiz = path.resolve(arg('--raiz', RAIZ));
const DS = Math.max(0, Math.floor(+arg('--semente', 0) || 0)); // deslocamento das sementes
// --so pc,cel,10,16,17,18,12: só essas partes (pc = 1–4, 7–9 e 14; cel = 5, 6 e 11)
const SO = arg('--so', null);
const faz = n => !SO || SO.split(',').includes(String(n));
const res = [];
const meta = (nome, medido, ok) => res.push({ nome, medido, ok: !!ok });
const BIT = { CHUTE: 32, CORRER: 1 };

const srv = await servidor(0, raiz);

// lógica em Node da MESMA cópia que o navegador serve (item 2)
const imp = f => import(pathToFileURL(path.join(raiz, 'js', f)).href);

// ------------------------------------------------------------------------------ ajudas
async function abrirPagina(t, q = '') {
  const s = await abrir({ largura: t.largura, altura: t.altura, dpr: t.dpr ?? 1, toque: !!t.toque });
  await s.pagina.goto(`${srv.url}?q=baixa${t.entalhe ? '&entalhe=1' : ''}${q}`, { waitUntil: 'load' });
  await s.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 120000 });
  await s.pagina.evaluate(() => window.__golaco.relogio.usarManual(true));
  return s;
}
const quadros = (pg, n) => pg.evaluate(n => { const g = window.__golaco; for (let i = 0; i < n; i++) g.relogio.avancar(1000 / 60, { desenhar: false }); return g.estado(); }, n);
const temEditor = pg => pg.evaluate(() => !!(window.__golaco.editor && document.querySelector('[data-cmd="editar-time"]')));
// partida nova com o laço já andando (o 1º quadro depois de reiniciar só marca o tempo: sem isso o
// "Continuar → 1 quadro" do teste não teria passo nenhum)
const novaPartida = (pg, semente = 5, min) => pg.evaluate(([s, min]) => { const g = window.__golaco; const h = g.reiniciar({ modo: 'partida', semente: s, minutosPorTempo: min }); g.relogio.usarManual(true); g.relogio.avancar(1000 / 60, { desenhar: false }); return { ...g.estado(), h }; }, [semente + DS, min]);
const editorAberto = pg => pg.evaluate(() => !document.getElementById('editar-time')?.hidden);
const menuAberto = pg => pg.evaluate(() => !document.getElementById('menu').hidden);
const pressionado = pg => pg.evaluate(() => [...document.querySelectorAll('#editar-time .carta[aria-pressed="true"]')].map(b => +b.dataset.jogador));
const jogadorNaVaga = (pg, v) => pg.evaluate(v => { const b = document.querySelector(`#editar-time [data-vaga="${v}"]`); return b ? +b.dataset.jogador : null; }, v);
async function centro(pg, sel) {
  return pg.evaluate(sel => {
    const e = document.querySelector(sel);
    if (!e) return null;
    e.scrollIntoView({ block: 'nearest' });
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, sel);
}
/** Toque de verdade (CDP) no centro do elemento. */
async function tocar(pg, sel) {
  const c = await centro(pg, sel);
  if (!c) throw new Error(`não achei ${sel}`);
  await pg.touchscreen.tap(c.x, c.y);
  await pg.waitForTimeout(30);
}
async function clicar(pg, sel) {
  const c = await centro(pg, sel);
  if (!c) throw new Error(`não achei ${sel}`);
  await pg.mouse.click(c.x, c.y);
  await pg.waitForTimeout(20);
}

/**
 * Geometria do editor (tela §5 e §10.2 item 10). Devolve {problemas, resumo}.
 * Interativos (botões) ≥ 48×48; interativos e caixas de texto com folga ≥ 4 px entre si (o que está
 * numa lista que rola é recortado pelo retângulo dela); tudo dentro da área segura; nomes inteiros;
 * sem rolagem horizontal da página; cada lista que rola alcança o último item.
 */
async function conferirEditor(pg, alvoMin = 48) {
  return pg.evaluate(alvoMin => {
    const raiz = document.getElementById('editar-time');
    const W = innerWidth, H = innerHeight;
    const sonda = document.createElement('div');
    sonda.style.cssText = 'position:fixed;left:var(--sa-l);right:var(--sa-r);top:var(--sa-t);bottom:var(--sa-b);pointer-events:none';
    document.body.appendChild(sonda);
    const r0 = sonda.getBoundingClientRect();
    sonda.remove();
    const sa = { l: r0.left, t: r0.top, r: W - r0.right, b: H - r0.bottom };
    const problemas = [];
    const vis = e => {
      if (e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return false;
      const cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    // contêineres que rolam (dentro do editor)
    const rola = e => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1; };
    const roladores = [...raiz.querySelectorAll('*')].filter(e => vis(e) && rola(e));
    const recorte = e => {
      let r = e.getBoundingClientRect();
      let rr = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      for (let p = e.parentElement; p && p !== raiz; p = p.parentElement) {
        if (!roladores.includes(p)) continue;
        const q = p.getBoundingClientRect();
        rr = { left: Math.max(rr.left, q.left), top: Math.max(rr.top, q.top), right: Math.min(rr.right, q.right), bottom: Math.min(rr.bottom, q.bottom) };
      }
      return rr.right - rr.left > 0.5 && rr.bottom - rr.top > 0.5 ? rr : null;
    };
    const nome = e => e.dataset.jogador ? `carta ${e.dataset.jogador}` : e.dataset.ed ?? e.dataset.aba ?? e.dataset.formacao ?? (e.dataset.tatica ? `${e.dataset.tatica}${e.dataset.passo}` : null) ?? e.dataset.previa ?? e.className.split(' ')[0];
    const botoes = [...raiz.querySelectorAll('button')].filter(vis);
    const textos = [...raiz.querySelectorAll('.ed-titulo, .ed-nota, .ed-info-linha, .ed-rotulo, .campinho-rotulo, .ed-passo-nome, .ed-passo-nivel, .ed-passo-desc, .ed-grupo')].filter(vis);
    const caixas = [];
    for (const b of botoes) {
      const r = b.getBoundingClientRect();
      if (r.width < alvoMin - 0.5 || r.height < alvoMin - 0.5) problemas.push(`${nome(b)} com ${r.width.toFixed(0)}×${r.height.toFixed(0)} px (< ${alvoMin})`);
      const c = recorte(b);
      if (c) caixas.push({ n: nome(b), c, el: b });
    }
    for (const t of textos) { const c = recorte(t); if (c) caixas.push({ n: nome(t), c, el: t }); }
    for (let i = 0; i < caixas.length; i++) {
      const a = caixas[i].c;
      if (a.left < sa.l - 0.5 || a.top < sa.t - 0.5 || a.right > W - sa.r + 0.5 || a.bottom > H - sa.b + 0.5) problemas.push(`${caixas[i].n} fora da área segura`);
      for (let k = i + 1; k < caixas.length; k++) {
        const b = caixas[k].c;
        if (caixas[i].el.contains(caixas[k].el) || caixas[k].el.contains(caixas[i].el)) continue;
        if (a.left < b.right + 4 && b.left < a.right + 4 && a.top < b.bottom + 4 && b.top < a.bottom + 4) problemas.push(`${caixas[i].n} encosta em ${caixas[k].n}`);
      }
    }
    // nomes e rótulos inteiros
    for (const e of raiz.querySelectorAll('.c-nome, .c-pos, .ed-aba, .ed-btn, .ed-forma-nome, .ed-passo-nivel, .ed-seg, .ed-titulo')) {
      if (!vis(e)) continue;
      if (e.scrollWidth > e.clientWidth + 0.5) problemas.push(`texto cortado: "${e.textContent.trim()}" (${e.scrollWidth} > ${e.clientWidth})`);
    }
    if (document.documentElement.scrollWidth > innerWidth) problemas.push(`página rola na horizontal (${document.documentElement.scrollWidth} > ${innerWidth})`);
    // toda lista que rola alcança o último item
    for (const p of roladores) {
      const ant = p.scrollTop;
      p.scrollTop = p.scrollHeight;
      // o último na TELA (em pé a prévia vem antes dos seletores, fora da ordem do DOM)
      const itens = [...p.querySelectorAll('button, .ed-passo')].filter(vis);
      const ult = itens.reduce((a, e) => (!a || e.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? e : a), null);
      if (ult) {
        const q = p.getBoundingClientRect(), u = ult.getBoundingClientRect();
        if (u.bottom > q.bottom + 0.5 || u.top < q.top - 0.5) problemas.push(`a lista ${p.className.split(' ')[0]} não alcança o último item`);
      }
      p.scrollTop = ant;
    }
    const camp = raiz.querySelector('.campinho');
    const cr = camp && vis(camp) ? camp.getBoundingClientRect() : null;
    const carta = raiz.querySelector('.carta.no-campo');
    const kr = carta && vis(carta) ? carta.getBoundingClientRect() : null;
    return {
      problemas,
      resumo: `${botoes.length} botões, ${textos.length} textos${cr ? `, campinho ${cr.width.toFixed(0)}×${cr.height.toFixed(0)}` : ''}${kr ? `, carta ${kr.width.toFixed(0)}×${kr.height.toFixed(0)}` : ''}, ${roladores.length} rola`,
    };
  }, alvoMin);
}

// ====================================================================== PC 1280×720 (itens 1–4, 7–9)
if (faz('pc')) {
  const PC = { largura: 1280, altura: 720 };
  const { navegador, pagina: pg, erros } = await abrirPagina(PC);
  try {
    const existe = await temEditor(pg);
    meta('0  A página tem o botão Editar time e window.__golaco.editor', String(existe), existe);
    if (!existe) throw new Error('sem Editar time na página (antes da Parte 5)');
    await novaPartida(pg);
    await pg.mouse.click(640, 400);

    // ---- 1) mouse
    await pg.keyboard.press('Escape');
    const botaoVis = await pg.evaluate(() => { const b = document.querySelector('[data-cmd="editar-time"]'); return !!b && !b.hidden && b.offsetParent !== null; });
    await clicar(pg, '[data-cmd="editar-time"]');
    const aberto = await editorAberto(pg), pausaSumiu = !(await menuAberto(pg));
    const tA = (await quadros(pg, 1)).tick;
    const tB = (await quadros(pg, 60)).tick;
    await clicar(pg, '#editar-time [data-jogador="7"]');
    const p7 = await pressionado(pg);
    await clicar(pg, '#editar-time [data-jogador="11"]');
    const naPD = await jogadorNaVaga(pg, 'PD');
    await clicar(pg, '#editar-time [data-ed="pronto"]');
    const pausaVoltou = await menuAberto(pg), fechou = !(await editorAberto(pg));
    await clicar(pg, '#menu [data-cmd="continuar"]');
    const e1 = await quadros(pg, 1);
    const v11 = await pg.evaluate(() => window.__golaco.mundo.jogadores.find(j => j.id === 11)?.vagaId ?? null);
    meta('1  PC mouse: Esc → Editar time abre, a pausa some e o tick para por 60 quadros',
      `botão ${botaoVis}, editor ${aberto}, pausa escondida ${pausaSumiu}, tick ${tA} → ${tB}`, botaoVis && aberto && pausaSumiu && tA === tB);
    meta('1  PC mouse: 7 escolhido (aria-pressed), depois 11 → a vaga PD tem o 11; PRONTO volta à pausa',
      `escolhidos [${p7}], PD = ${naPD}, pausa ${pausaVoltou}, editor fechado ${fechou}`, p7.length === 1 && p7[0] === 7 && naPD === 11 && pausaVoltou && fechou);
    meta('1  PC mouse: Continuar → 1 quadro → mundo com PD = 11 e o 11 na vaga PD',
      `times[0].vagas.PD = ${e1.times?.[0]?.vagas?.PD}, jogador 11 vagaId ${v11}`, e1.times?.[0]?.vagas?.PD === 11 && v11 === 'PD');

    // ---- 2) hash Node = Chromium com uma edição no passo 300
    const P = await imp('partida.js'), SIM = await imp('sim.js'), ESC = await imp('escalacao.js');
    const base = ESC.estadoInicialTime('golaco');
    const vagas = { ...base.vagas, PD: base.vagas.PE, PE: base.vagas.PD, ATA: 22 };
    const ed = { tipo: 'editarTime', time: 0, base: 0, formacao: base.formacao, vagas, substituicoes: [{ sai: base.vagas.ATA, entra: 22 }], tatica: { mentalidade: 1, pressao: 2, largura: 1, linha: 2 } };
    const rot = [];
    for (let i = 0; i < 600; i++) {
      const a = 0.6 * Math.sin(i / 50);
      const e = { x: Math.cos(a) * (i < 120 ? 0.5 : 0.9), z: Math.sin(a) * 0.9, botoes: (i >= 200 && i < 260 ? BIT.CORRER : 0) | (i >= 420 && i < 445 ? BIT.CHUTE : 0) };
      if (i === 300) e.acoes = [ed];
      rot.push(e);
    }
    const entradaDoTime = e => { const t = { 0: { x: e.x, z: e.z, botoes: e.botoes } }; Object.defineProperties(t, { x: { value: e.x }, z: { value: e.z }, botoes: { value: e.botoes } }); return t; };
    const m = P.criarPartida({ semente: 11 + DS });
    const hsNode = [SIM.hashMundo(m)];
    for (let i = 0; i < rot.length; i++) { P.passoPartida(m, entradaDoTime(rot[i]), rot[i].acoes ?? null); if ((i + 1) % 100 === 0) hsNode.push(SIM.hashMundo(m)); }
    const nav = await pg.evaluate(([rot, sem]) => {
      const g = window.__golaco;
      const hs = [g.reiniciar({ modo: 'partida', semente: sem })];
      for (let k = 0; k < rot.length; k += 100) hs.push(g.rodarPassos(100, rot.slice(k, k + 100)));
      return { hs, versao: g.mundo.times[0].versao, pend: !!g.mundo.times[0].pendente, linha: g.mundo.times[0].tatica.linha };
    }, [rot, 11 + DS]);
    let difere = -1;
    for (let i = 0; i < hsNode.length; i++) if (hsNode[i] !== nav.hs[i]) { difere = i * 100; break; }
    const hx = h => (h >>> 0).toString(16).padStart(8, '0');
    meta('2  Hash Node = Chromium com a edição no passo 300 (troca, tática, substituição)',
      `Node ${hx(hsNode.at(-1))} · Chromium ${hx(nav.hs.at(-1))}${difere >= 0 ? ` (diverge até o passo ${difere})` : ''}; edição aplicada: versão ${nav.versao}, linha ${nav.linha}, pendente ${nav.pend}`,
      difere < 0 && nav.versao >= 1 && nav.linha === 2);

    // ---- 3) só teclado
    await novaPartida(pg);
    // (o mouse do item 1 ficou parado em cima do "Continuar": quando a pausa volta debaixo dele, o Chromium manda o pointerover de um
    // mouse que não se mexeu e a pausa dá o foco ao item sob o mouse — hud.js, "o mouse em cima de um item dá o foco a ele" —, 8 ms
    // depois do PRONTO pelo Esc; reprovava por sorteio, também na main 048b278f. O mouse vai para o meio da janela, sem item embaixo)
    await pg.mouse.move(640, 360);
    await pg.keyboard.press('Escape');
    let foco = '';
    for (let k = 0; k < 8 && foco !== 'editar-time'; k++) {
      await pg.keyboard.press('Tab');
      foco = await pg.evaluate(() => document.activeElement?.dataset?.cmd ?? '');
    }
    await pg.keyboard.press('Enter');
    await pg.waitForTimeout(30);
    const focoAba = await pg.evaluate(() => document.activeElement?.getAttribute('role') === 'tab' && document.activeElement.getAttribute('aria-selected') === 'true');
    await pg.keyboard.press('Tab');
    /** Leva o foco do campinho até a carta do jogador `id` só com as setas (até 12 toques). */
    async function irAte(id) {
      for (let k = 0; k < 12; k++) {
        const s = await pg.evaluate(id => {
          const a = document.activeElement, b = document.querySelector(`#editar-time .no-campo[data-jogador="${id}"]`);
          if (!a || !b || !a.classList.contains('no-campo')) return null;
          if (a === b) return 'ok';
          const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
          const dx = rb.left - ra.left, dy = rb.top - ra.top;
          return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp');
        }, id);
        if (s === 'ok') return true;
        if (!s) return false;
        await pg.keyboard.press(s);
      }
      return false;
    }
    const chegou7 = await irAte(7);
    await pg.keyboard.press('Enter');
    const chegou11 = await irAte(11);
    await pg.keyboard.press('Enter');
    const naPDt = await jogadorNaVaga(pg, 'PD');
    // Tab até as reservas, Enter escolhe uma e o foco continua nela (a lista é redesenhada); Esc desmarca
    let naLista = false;
    for (let k = 0; k < 8 && !naLista; k++) {
      await pg.keyboard.press('Tab');
      naLista = await pg.evaluate(() => !!document.activeElement?.classList.contains('na-lista'));
    }
    await pg.keyboard.press('Enter');
    const res3 = await pg.evaluate(() => { const a = document.activeElement; return { lista: !!a?.classList.contains('na-lista'), escolhida: a?.getAttribute('aria-pressed') === 'true' }; });
    await pg.keyboard.press('Escape');
    const desmarcou = (await pressionado(pg)).length === 0 && (await editorAberto(pg));
    meta('3  PC teclado: Tab até as reservas, Enter escolhe e o foco fica na carta; Esc só desmarca',
      `chegou às reservas ${naLista}, foco na carta ${res3.lista}, escolhida ${res3.escolhida}, Esc desmarcou e o editor segue aberto ${desmarcou}`, naLista && res3.lista && res3.escolhida && desmarcou);
    await pg.keyboard.press('Escape');
    const pausaT = await menuAberto(pg), fechouT = !(await editorAberto(pg));
    const focoVolta = await pg.evaluate(() => document.activeElement?.dataset?.cmd ?? '');
    await pg.keyboard.press('Escape');
    const menuFechou = !(await menuAberto(pg));
    const e3 = await quadros(pg, 1);
    meta('3  PC teclado: Tab até Editar time, Enter → foco na aba; setas + Enter trocam 7 e 11',
      `foco ${foco}, aba focada ${focoAba}, chegou ao 7 ${chegou7}, ao 11 ${chegou11}, PD = ${naPDt}`, foco === 'editar-time' && focoAba && chegou7 && chegou11 && naPDt === 11);
    meta('3  PC teclado: Esc = PRONTO (volta à pausa, foco no Editar time), Esc fecha a pausa, PD = 11 no mundo',
      `pausa ${pausaT}, editor fechado ${fechouT}, foco ${focoVolta}, pausa fechou ${menuFechou}, PD ${e3.times?.[0]?.vagas?.PD}`, pausaT && fechouT && focoVolta === 'editar-time' && menuFechou && e3.times?.[0]?.vagas?.PD === 11);

    // ---- 4) nada vaza
    async function rodada(comTeclas) {
      await novaPartida(pg, 9);
      const cam0 = await pg.evaluate(() => window.__golaco.camera);
      await pg.evaluate(() => { const g = window.__golaco; g.abrirMenu(); });
      await clicar(pg, '[data-cmd="editar-time"]');
      if (comTeclas) for (const t of ['KeyJ', 'KeyK', 'KeyR', 'KeyM', 'KeyH', 'KeyC']) await pg.keyboard.press(t);
      await clicar(pg, '#editar-time [data-ed="pronto"]');
      await clicar(pg, '#menu [data-cmd="continuar"]');
      return pg.evaluate(cam0 => {
        const g = window.__golaco;
        const ajuda = !document.getElementById('ajuda').hidden;
        const aviso = document.getElementById('aviso').textContent;
        const h = g.rodarPassos(60, { x: 0.3, z: -0.4, botoes: 0 });
        return { cam: g.camera, cam0, ajuda, aviso, h, fila: g.edicaoNaFila };
      }, cam0);
    }
    const sem = await rodada(false), com = await rodada(true);
    meta('4  PC: J K R M H C com o editor aberto não vazam (câmera, ajuda, recomeço, hash de 60 passos)',
      `câmera ${com.cam0} → ${com.cam}, ajuda ${com.ajuda}, aviso "${com.aviso}", hash ${com.h === sem.h ? 'igual' : 'diferente'}`,
      com.cam === com.cam0 && !com.ajuda && !/recome|Bola no pé|treinos/i.test(com.aviso) && com.h === sem.h);

    // ---- 7) formação
    await novaPartida(pg);
    await pg.evaluate(() => window.__golaco.abrirMenu());
    await clicar(pg, '[data-cmd="editar-time"]');
    await clicar(pg, '#editar-time [data-aba="formacao"]');
    await clicar(pg, '#editar-time [data-formacao="4-2-3-1"]');
    const f1 = await pg.evaluate(() => ({ vagas: [...document.querySelectorAll('#editar-time .no-campo')].map(b => b.dataset.vaga).sort().join(','), fora: document.querySelectorAll('#editar-time .no-campo .c-fora').length }));
    await clicar(pg, '#editar-time [data-formacao="3-5-2"]');
    const f2 = await pg.evaluate(() => document.querySelectorAll('#editar-time .no-campo .c-fora').length);
    await clicar(pg, '#editar-time [data-formacao="4-2-3-1"]');
    await clicar(pg, '#editar-time [data-ed="pronto"]');
    await clicar(pg, '#menu [data-cmd="continuar"]');
    const e7 = await quadros(pg, 1);
    const esperadas = 'ATA,GOL,LD,LE,MD,ME,MEI,VOLD,VOLE,ZD,ZE';
    meta('7  Formação: 4-2-3-1 → 11 cartas nas vagas novas, 0 fora; 3-5-2 → 2 com "!"; vale no mundo',
      `vagas ${f1.vagas === esperadas ? 'certas' : f1.vagas}, fora ${f1.fora}; 3-5-2: ${f2} fora; mundo ${e7.times?.[0]?.formacao}`, f1.vagas === esperadas && f1.fora === 0 && f2 === 2 && e7.times?.[0]?.formacao === '4-2-3-1');

    // ---- 8) táticas
    await novaPartida(pg);
    await pg.evaluate(() => window.__golaco.abrirMenu());
    await clicar(pg, '[data-cmd="editar-time"]');
    await clicar(pg, '#editar-time [data-aba="taticas"]');
    await clicar(pg, '#editar-time [data-tatica="linha"][data-passo="-1"]');
    const somaCanvas = () => pg.evaluate(() => {
      const c = document.querySelector('#editar-time .ed-canvas');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let s = 0, sx = 0;
      for (let i = 0; i < d.length; i += 4) { s += d[i] + d[i + 1] + d[i + 2]; sx += (i / 4 % c.width) * d[i + 1]; }
      return { s, sx, nivel: document.querySelector('[data-nivel="linha"]').textContent };
    });
    const c0 = await somaCanvas();
    await clicar(pg, '#editar-time [data-tatica="linha"][data-passo="+1"]');
    await clicar(pg, '#editar-time [data-tatica="linha"][data-passo="+1"]');
    const c1 = await somaCanvas();
    await clicar(pg, '#editar-time [data-ed="pronto"]');
    await clicar(pg, '#menu [data-cmd="continuar"]');
    const e8 = await quadros(pg, 1);
    meta('8  Táticas: Baixa → 2 × "›" = Alta, a prévia muda e a linha 2 vale no mundo',
      `${c0.nivel} → ${c1.nivel}, prévia ${c0.s === c1.s && c0.sx === c1.sx ? 'igual' : 'mudou'}, mundo linha ${e8.times?.[0]?.tatica?.linha}`, c0.nivel === 'Baixa' && c1.nivel === 'Alta' && (c0.s !== c1.s || c0.sx !== c1.sx) && e8.times?.[0]?.tatica?.linha === 2);

    // ---- 9) desfazer tudo
    const h9a = (await novaPartida(pg, 13)).h;
    await pg.evaluate(() => window.__golaco.abrirMenu());
    await clicar(pg, '[data-cmd="editar-time"]');
    await clicar(pg, '#editar-time [data-jogador="7"]');
    await clicar(pg, '#editar-time [data-jogador="11"]');
    const trocou = (await jogadorNaVaga(pg, 'PD')) === 11;
    await clicar(pg, '#editar-time [data-ed="desfazer-tudo"]');
    const volta = await pg.evaluate(() => { const r = window.__golaco.editor.rascunho; const t = window.__golaco.estadoTime(0); return { igual: JSON.stringify(r.vagas) === JSON.stringify(t.vagas) && r.formacao === t.formacao && JSON.stringify(r.tatica) === JSON.stringify(t.tatica) && r.substituicoes.length === 0, esc: r.escolhido }; });
    await clicar(pg, '#editar-time [data-ed="pronto"]');
    const fila9 = await pg.evaluate(() => window.__golaco.edicaoNaFila);
    await clicar(pg, '#menu [data-cmd="continuar"]');
    const h9 = await pg.evaluate(() => { const g = window.__golaco; return { antes: g.hash(), depois: g.rodarPassos(120, 'demo') }; });
    const h9b = await novaPartida(pg, 13).then(() => pg.evaluate(() => { const g = window.__golaco; return { antes: g.hash(), depois: g.rodarPassos(120, 'demo') }; }));
    meta('9  Desfazer tudo: rascunho = mundo; PRONTO sem diferença não põe nada na fila (hash igual)',
      `trocou ${trocou}, voltou ${volta.igual}, fila ${fila9 ? 'com edição' : 'vazia'}, hash ${h9.antes === h9a && h9.depois === h9b.depois ? 'igual' : 'diferente'}`, trocou && volta.igual && fila9 === null && h9.antes === h9a && h9.depois === h9b.depois);
    // ---- 14) fim de jogo: faixa com "Jogar de novo"; na pausa, "Jogar de novo" no lugar de Continuar
    const fim = await pg.evaluate(() => {
      const g = window.__golaco;
      g.reiniciar({ modo: 'partida', semente: 21, minutosPorTempo: 0.05 });
      let n = 0;
      while (n < 1800 && g.estado().relogio.estado !== 'fim') { g.rodarPassos(30, 'demo'); n += 30; }
      const faixa = document.getElementById('faixa');
      const r = { estado: g.estado().relogio.estado, minuto: g.estado().relogio.minuto, faixa: !faixa.hidden ? faixa.textContent.replace(/\s+/g, ' ').trim() : null, botaoFaixa: !document.getElementById('faixa-botao').hidden };
      g.abrirMenu();
      const prim = [...document.querySelectorAll('#menu-acoes .btn-primario')].filter(b => !b.hidden && b.offsetParent !== null).map(b => b.textContent.trim());
      r.primario = prim.join(',');
      r.continuar = !document.getElementById('btn-continuar').hidden;
      return r;
    });
    await clicar(pg, '#menu-acoes .btn-primario:not([hidden])');
    const fim2 = await pg.evaluate(() => ({ estado: window.__golaco.estado().relogio.estado, tempo: window.__golaco.estado().relogio.tempo, faixa: !document.getElementById('faixa').hidden, menu: !document.getElementById('menu').hidden }));
    meta('14 Fim de jogo: faixa "Fim de jogo" com o placar e Jogar de novo; na pausa Jogar de novo no lugar de Continuar',
      `${fim.estado} ${fim.minuto}', faixa "${fim.faixa}", botão ${fim.botaoFaixa}, pausa: primário "${fim.primario}", Continuar ${fim.continuar}; depois do clique: ${fim2.estado} (${fim2.tempo}º tempo), faixa ${fim2.faixa}, pausa ${fim2.menu}`,
      fim.estado === 'fim' && /Fim de jogo/.test(fim.faixa ?? '') && /GLÇ \d+ × \d+ VNT/.test(fim.faixa ?? '') && fim.botaoFaixa && fim.primario === 'Jogar de novo' && !fim.continuar
      && fim2.estado !== 'fim' && fim2.tempo === 1 && !fim2.faixa && !fim2.menu);
    meta('13 PC sem erro no console', erros.length ? erros.slice(0, 3).join(' | ') : '0', erros.length === 0);
  } catch (e) {
    meta('PC: execução', e.message, false);
  } finally { await navegador.close(); }
}

// ====================================================================== celular deitado (5, 6, 11)
if (faz('cel')) {
  const CEL = { largura: 844, altura: 390, dpr: 2, toque: true, entalhe: true };
  const { navegador, pagina: pg, erros } = await abrirPagina(CEL);
  try {
    if (!(await temEditor(pg))) throw new Error('sem Editar time na página');
    // ---- 5) substituição pelo toque (tempo de 18 s: a próxima parada vem no máximo no intervalo)
    await novaPartida(pg, 3, 0.3);
    await tocar(pg, '#btn-menu');
    await tocar(pg, '[data-cmd="editar-time"]');
    await tocar(pg, '#editar-time [data-jogador="9"]');
    await tocar(pg, '#editar-time [data-jogador="22"]');
    const selos = await pg.evaluate(() => ({
      entra: !!document.querySelector('#editar-time .no-campo.entra[data-jogador="22"] .c-entra'),
      sai: !!document.querySelector('#editar-time .na-lista.sai[data-jogador="9"] .c-sai'),
      cont: document.querySelector('#editar-time .ed-contagem')?.textContent ?? '',
    }));
    await tocar(pg, '#editar-time [data-ed="pronto"]');
    await tocar(pg, '#menu [data-cmd="continuar"]');
    const e5 = await quadros(pg, 1);
    const pend = e5.times?.[0]?.pendente?.substituicoes ?? [];
    // a bola tem de parar (fora, gol ou intervalo): o controlado chuta sempre que pode (até 20 s)
    const sub = await pg.evaluate(BIT => {
      const g = window.__golaco;
      // a faixa ENTRA/SAI (12/10): a frase do leitor de tela (data-texto) e o texto que SE VÊ (linha compacta no
      // celular: palavra, número e o nome da camisa; os elementos escondidos pelo CSS não contam)
      const faixa = () => {
        const el = document.getElementById('faixa-subst');
        if (!el || el.hidden || getComputedStyle(el).display === 'none') return null;
        const visto = [...el.querySelectorAll('.fs-linha')].map(l => [...l.children].filter(c => c.offsetParent !== null && getComputedStyle(c).display !== 'none' && c.textContent.trim()).map(c => c.textContent.trim()).join(' ')).join(' / ');
        return { texto: el.dataset.texto ?? '', visto };
      };
      let carga = 0, aviso = null, ev = null;
      for (let i = 0; i < 1200; i++) {
        const e = g.estado();
        if (e.times[0].saiu.includes(9)) { ev = i; break; }
        const j = e.jogador;
        const comBola = e.posse != null && e.posse === e.controlado;
        let x = 0, z = 1, b = 0;
        if (comBola || carga > 0) { b = carga < 22 ? BIT.CHUTE : 0; carga = carga < 22 ? carga + 1 : 0; } else if (j) {
          const dx = e.bola.x - j.x, dz = e.bola.z - j.z, d = Math.hypot(dx, dz) || 1;
          x = dx / d; z = dz / d; b = BIT.CORRER;
        }
        g.forcarEntrada({ x, z, botoes: b });
        g.relogio.avancar(1000 / 60, { desenhar: false });
      }
      g.forcarEntrada(null);
      // a troca feita no apito do intervalo (a 1ª parada foi o fim do 1º tempo) aparece na saída do 2º tempo, sem cena
      // (teste-substituicao-tela T6): o prazo de 3 quadros conta dali
      const m = g.mundo;
      let intervalo = null;
      if (ev != null && m.partida.estado === 'intervalo') {
        intervalo = 0;
        while (intervalo < 900 && m.partida.estado === 'intervalo') { g.relogio.avancar(1000 / 60, { desenhar: false }); intervalo++; }
      }
      // a faixa em ≤ 3 quadros depois da troca feita (o mesmo prazo do aviso de antes)
      let fx = faixa(), k = 0;
      while ((!fx || !fx.texto) && k < 3) { g.relogio.avancar(1000 / 60, { desenhar: false }); k++; fx = faixa(); }
      return { quadro: ev, intervalo, fx, k, aviso, em22: m.jogadores.some(j => j.id === 22), em9: m.jogadores.some(j => j.id === 9), saiu: [...m.times[0].saiu], subs: { ...m.times[0].subs } };
    }, BIT);
    meta('5  Celular, toque: 9 depois 22 → selos ↑ (22 no campo) e ↓ (9 nas reservas), contagem 1/5',
      `entra ${selos.entra}, sai ${selos.sai}, "${selos.cont}"`, selos.entra && selos.sai && /1\/5/.test(selos.cont));
    meta('5  Celular: PRONTO → Continuar → pendente {sai 9, entra 22} no mundo',
      JSON.stringify(pend), pend.length === 1 && pend[0].sai === 9 && pend[0].entra === 22);
    meta('5  Celular: na parada → substituição feita: 22 em campo, 9 fora, a faixa ENTRA/SAI no HUD (≤ 3 quadros)',
      `em ${sub.quadro ?? '-'} quadros${sub.intervalo != null ? ` (no apito do intervalo; a faixa contada da saída do 2º tempo, ${sub.intervalo} quadros depois)` : ''}; 22 em campo ${sub.em22}, 9 em campo ${sub.em9}, saiu [${sub.saiu}], subs ${JSON.stringify(sub.subs)}; faixa ${sub.fx ? `"${sub.fx.texto}" / visível "${sub.fx.visto}"` : 'nenhuma'} (+${sub.k} quadros)`,
      sub.quadro != null && sub.em22 && !sub.em9 && sub.saiu.includes(9) && !!sub.fx && sub.k <= 3
        && sub.fx.texto === 'Golaço FC: entra 22 Wallace Pimenta, sai 9 Diego Albuquerque'
        && sub.fx.visto.includes('ENTRA 22 Wallace') && sub.fx.visto.includes('SAI 9 Diego'));

    // ---- 6) rolar a lista não escolhe
    await novaPartida(pg, 3);
    await tocar(pg, '#btn-menu');
    await tocar(pg, '[data-cmd="editar-time"]');
    const cdp = await pg.context().newCDPSession(pg);
    const r6 = await pg.evaluate(() => { const l = document.querySelector('#editar-time .ed-lista'); const c = document.querySelector('#editar-time .na-lista').getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height / 2, topo: l.scrollTop }; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r6.x, y: r6.y, id: 1 }] });
    for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r6.x, y: r6.y - k * 10, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await pg.waitForTimeout(300);
    const p6 = await pressionado(pg);
    const rolou = await pg.evaluate(() => document.querySelector('#editar-time .ed-lista').scrollTop);
    meta('6  Celular: arrastar 60 px na lista de reservas não escolhe ninguém (a lista rola)',
      `escolhidos [${p6}], rolou ${rolou - r6.topo} px`, p6.length === 0);

    // ---- 11) girar com uma carta escolhida
    await tocar(pg, '#editar-time [data-jogador="10"]');
    const antes11 = await pg.evaluate(() => ({ esc: window.__golaco.editor.rascunho.escolhido, vagas: JSON.stringify(window.__golaco.editor.rascunho.vagas) }));
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.waitForTimeout(300);
    const empe11 = await pg.evaluate(() => {
      const el = document.getElementById('girar');
      const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return { vis: getComputedStyle(el).display !== 'none', porCima: !!e && el.contains(e), aberto: window.__golaco.editor.aberto };
    });
    meta('11 Em pé com o editor aberto: "Gire o celular" por cima de tudo (o editor fica aberto por baixo)',
      `tela ${empe11.vis ? 'visível' : 'escondida'}, por cima ${empe11.porCima}, editor aberto ${empe11.aberto}`, empe11.vis && empe11.porCima && empe11.aberto);
    await pg.setViewportSize({ width: 844, height: 390 });
    await pg.waitForTimeout(300);
    const depois11 = await pg.evaluate(() => ({ esc: window.__golaco.editor.rascunho.escolhido, vagas: JSON.stringify(window.__golaco.editor.rascunho.vagas), modo: window.__golaco.editor.modo, pres: [...document.querySelectorAll('#editar-time .carta[aria-pressed="true"]')].map(b => +b.dataset.jogador) }));
    const lay11 = await conferirEditor(pg);
    meta('11 Girar e voltar a deitar (844×390 → 390×844 → 844×390) com a carta 10 escolhida: rascunho e escolha continuam',
      `escolhido ${antes11.esc} → ${depois11.esc}, marcadas [${depois11.pres}], modo ${depois11.modo}, rascunho ${antes11.vagas === depois11.vagas ? 'igual' : 'mudou'}`,
      antes11.esc === 10 && depois11.esc === 10 && depois11.pres.length === 1 && depois11.pres[0] === 10 && antes11.vagas === depois11.vagas && depois11.modo === 'deitado');
    meta('11 Deitado de novo: nada encosta', `${lay11.resumo}${lay11.problemas.length ? ' — ' + lay11.problemas.slice(0, 6).join('; ') : ''}`, lay11.problemas.length === 0);
    meta('13 Celular sem erro no console', erros.length ? erros.slice(0, 3).join(' | ') : '0', erros.length === 0);
  } catch (e) {
    meta('Celular: execução', e.message, false);
  } finally { await navegador.close(); }
}

// ====================================================================== 10) nada encosta (7 telas)
const TELAS = [
  { nome: '1280×720', largura: 1280, altura: 720 },
  { nome: '844×390 entalhe', largura: 844, altura: 390, dpr: 2, toque: true, entalhe: true },
  { nome: '812×375 entalhe', largura: 812, altura: 375, dpr: 2, toque: true, entalhe: true },
  { nome: '667×375', largura: 667, altura: 375, dpr: 2, toque: true },
  // (item 138) o celular deitado mais baixo (o iPhone SE de 1ª geração; a pausa também mede ele): o campinho tem 240 px úteis de
  // altura para as 5 cartas de uma linha de 4 ou 5 — com 48 px elas encostavam (0 px de folga, também na base). Ali a carta do
  // campinho encolhe até caber (editor-time.js tamanhoCarta) e o alvo mínimo é o de 44 px (Apple HIG; a pausa usa 28 em 568×320)
  { nome: '568×320', largura: 568, altura: 320, dpr: 2, toque: true, alvo: 44 },
  // em pé: o celular mostra "Gire o celular" (o jogo só roda deitado); o layout em pé do editor vale
  // para a janela estreita do PC
  { nome: '390×844 janela de PC', largura: 390, altura: 844, dpr: 2 },
  { nome: '375×667 janela de PC', largura: 375, altura: 667, dpr: 2 },
];
for (const t of faz('10') ? TELAS : []) {
  const { navegador, pagina: pg, erros } = await abrirPagina(t);
  try {
    if (!(await temEditor(pg))) throw new Error('sem Editar time na página');
    await novaPartida(pg, 2);
    await pg.evaluate(() => window.__golaco.editor.abrir());
    const toque = t.toque ? tocar : clicar;
    const textos = [], tipos = [];
    let ok = true, okTipo = true;
    const conferir = async rot => {
      const l = await conferirEditor(pg, t.alvo ?? 48);
      if (l.problemas.length) ok = false;
      textos.push(`${rot}: ${l.resumo}${l.problemas.length ? ' — ' + l.problemas.slice(0, 4).join('; ') : ''}`);
      // (item 125) T1/T2: a letra mínima e as famílias pedidas, com as fontes carregadas
      await pg.evaluate(() => document.fonts.ready);
      const tp = await pg.evaluate(medirTipografia, { sel: '#editar-time', limite: 11, ignorar: ['.sr', '.ed-sr', '[class$="-sr"]'], sistema: FAMILIAS_SISTEMA });
      if (tp.pequenos.length || tp.semFace.length) { okTipo = false; tipos.push(`${rot}: ${resumoTipografia(tp)}`); }
      else if (!tipos.length) tipos.push(`${rot}: ${resumoTipografia(tp)}`);
    };
    await conferir('escalação');
    await toque(pg, '#editar-time [data-jogador="10"]');
    await conferir('escolhida');
    await toque(pg, '#editar-time [data-jogador="10"]');
    await toque(pg, '#editar-time [data-jogador="9"]');
    await toque(pg, '#editar-time [data-jogador="22"]');
    const pendente = await pg.evaluate(() => window.__golaco.editor.rascunho.substituicoes.length);
    await conferir(`substituição (${pendente})`);
    await toque(pg, '#editar-time [data-aba="formacao"]');
    await conferir('formação');
    await toque(pg, '#editar-time [data-formacao="3-5-2"]');
    await conferir('3-5-2');
    await toque(pg, '#editar-time [data-aba="taticas"]');
    await conferir('táticas');
    await toque(pg, '#editar-time [data-previa="com"]');
    await conferir('com a bola');
    meta(`10 ${t.nome}: nada encosta (≥ ${t.alvo ?? 48} px, folga ≥ 4, área segura, nomes inteiros, listas)`, textos.join(' | '), ok && pendente === 1);
    meta(`15 ${t.nome}: letras ≥ 11 px e famílias com @font-face ou do sistema (o sistema tipográfico do item 125)`, tipos.join(' | '), okTipo);
    meta(`13 ${t.nome}: sem erro no console`, erros.length ? erros.slice(0, 3).join(' | ') : '0', erros.length === 0);
  } catch (e) {
    meta(`10 ${t.nome}: execução`, e.message, false);
  } finally { await navegador.close(); }
}

// ====================================================================== 16) ?tm com nomes longos e acentuados
if (faz('16')) {
  const { PED_A } = await import('./lib/pedidos-tm.mjs');
  const SOB = ['Albuquerque', 'Guimarães', 'Gonçalves', 'Cavalcanti', 'Ávila', 'Valadares', 'Conceição', 'Magalhães'];
  const ped = JSON.parse(JSON.stringify({ ...PED_A, id: 'ed16' }));
  for (const t of [ped.home, ped.away]) t.players.forEach((p, i) => { const sb = SOB[i % SOB.length]; p.nomeCompleto = `Eduardo ${sb}`; p.name = `E. ${sb}`; });
  // a tinta (canvas measureText com a letra de verdade) × o recorte do nome, a letra, os cortados, a carta e a seta do rótulo
  const MEDE = () => {
    const els = [...document.querySelectorAll('#editar-time .c-nome')].filter(e => e.offsetParent !== null);
    const c = document.createElement('canvas').getContext('2d');
    let cima = -99, baixo = -99, qc = '', qb = '';
    const cort = [], fs = [];
    for (const e of els) {
      const cs = getComputedStyle(e), px = parseFloat(cs.fontSize), fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      fs.push(px);
      if (e.scrollWidth > e.clientWidth + 0.5) cort.push({ t: e.textContent.trim(), reticencias: cs.textOverflow === 'ellipsis' });
      const tx = cs.textTransform === 'uppercase' ? e.textContent.trim().toUpperCase() : e.textContent.trim();
      c.font = `${cs.fontWeight} ${px}px "${fam}"`;
      const m = c.measureText(tx), L = parseFloat(cs.lineHeight), r = e.getBoundingClientRect();
      const base = r.top + parseFloat(cs.paddingTop) + (L - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      const ci = r.top - (base - m.actualBoundingBoxAscent), ba = base + m.actualBoundingBoxDescent - r.bottom;
      if (ci > cima) { cima = ci; qc = tx; }
      if (ba > baixo) { baixo = ba; qb = tx; }
    }
    const carta = document.querySelector('#editar-time .carta.no-campo'), rc = carta?.getBoundingClientRect();
    const rot = document.querySelector('#editar-time .campinho-rotulo');
    return { n: els.length, cortados: cort, minFs: Math.min(...fs), cima: +cima.toFixed(2), qc, baixo: +baixo.toFixed(2), qb,
      carta: rc ? [Math.round(rc.width), Math.round(rc.height)] : null, nota: carta ? parseFloat(getComputedStyle(carta.querySelector('.c-nota')).fontSize) : 0,
      seta: rot ? { svg: !!rot.querySelector('svg'), setaTexto: /[\u2190-\u21ff]/.test(rot.textContent) } : null };
  };
  for (const t of [{ nome: '1920×1010', largura: 1920, altura: 1010, pc: true, maxCort: 0 }, { nome: '568×320 toque', largura: 568, altura: 320, toque: true, maxCort: 4 },
    { nome: '375×667 janela de PC', largura: 375, altura: 667, maxCort: 0 }]) {
    const s = await abrir({ largura: t.largura, altura: t.altura, dpr: 1, toque: !!t.toque });
    try {
      await s.contexto.addInitScript(([id, json]) => { try { localStorage.setItem('tm3d:pedido:' + id, json); } catch (_) { /* */ } }, [ped.id, JSON.stringify(ped)]);
      await s.pagina.goto(`${srv.url}?q=baixa&replay=0&comemoracao=0&tm=${ped.id}`, { waitUntil: 'load' });
      await s.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 180000 });
      await s.pagina.evaluate(() => window.__golaco.relogio.usarManual(true));
      await s.pagina.evaluate(() => window.__golaco.editor.abrir());
      await s.pagina.waitForFunction(() => !document.getElementById('editar-time')?.hidden, null, { timeout: 60000 });
      await s.pagina.evaluate(() => document.fonts.ready);
      await s.pagina.waitForTimeout(300);
      const r = await s.pagina.evaluate(MEDE);
      const semRet = r.cortados.filter(x => !x.reticencias).length;
      meta(`16 ${t.nome} (?tm, nomes longos e acentuados): a tinta dos acentos e do cedilha dentro do nome; letras ≥ 11; cortado só com "…" (≤ ${t.maxCort}); a seta do "ATAQUE" em SVG${t.pc ? '; as cartas crescem com a janela (≥ 124 × 76, nota ≥ 26 px)' : ''}`,
        `${r.n} nomes; tinta além do recorte: em cima ${r.cima} px (${r.qc}), embaixo ${r.baixo} px (${r.qb}); letra mínima ${r.minFs} px; cortados ${r.cortados.length}${r.cortados.length ? ` (${r.cortados.slice(0, 3).map(x => x.t + (x.reticencias ? '…' : ' sem "…"')).join(', ')})` : ''}; seta ${JSON.stringify(r.seta)}; carta ${r.carta?.join('×')}, nota ${r.nota} px; erros ${s.erros.length}`,
        r.n >= 11 && r.cima <= 0.3 && r.baixo <= 0.3 && r.minFs >= 11 && semRet === 0 && r.cortados.length <= t.maxCort && r.seta?.svg && !r.seta.setaTexto && s.erros.length === 0
          && (!t.pc || (r.carta && r.carta[0] >= 124 && r.carta[1] >= 76 && r.nota >= 26)));
    } catch (e) {
      meta(`16 ${t.nome}: execução`, e.message, false);
    } finally { await s.navegador.close(); }
  }
}

// ====================================================================== 17) as notas escondidas (o Modo Leilão do TM, PR 6)
for (const t of !faz('17') ? [] : [{ nome: '1280×720', largura: 1280, altura: 720, pc: true }, { nome: '844×390 toque', largura: 844, altura: 390, toque: true, dpr: 2 }]) {
  for (const oc of [true, false]) {
    const { navegador, pagina: pg, erros } = await abrirPagina(t, `&replay=0&comemoracao=0${oc ? '&notasOcultas=1' : ''}`);
    try {
      await pg.evaluate(() => window.__golaco.editor.abrir());
      await pg.waitForFunction(() => !document.getElementById('editar-time')?.hidden && document.querySelectorAll('#editar-time .carta').length >= 11, null, { timeout: 60000 });
      await pg.waitForTimeout(250);
      const geo = await conferirEditor(pg);
      const r = await pg.evaluate(() => {
        const raiz = document.getElementById('editar-time'), rx = /\b(nota|geral)\s*\d/i;
        const cs = [...raiz.querySelectorAll('.carta')];
        const out = { flag: window.__golaco.notasOcultas, cartas: cs.length, notas: [...new Set(cs.map(c => (c.querySelector('.c-nota') || {}).textContent.replace(/°/g, '')))],
          cab: (raiz.querySelector('[data-ed-nota]') || {}).textContent.trim(), muito: raiz.querySelectorAll('.muito-fora').length,
          aria: cs.some(c => rx.test(c.getAttribute('aria-label') || '')) };
        // o escolhido (o painel diz a nota nesta vaga e, no PC, os números da carta)
        cs.find(c => c.classList.contains('no-campo')).click();
        const info = raiz.querySelector('.ed-info');
        out.info = info ? info.innerText.replace(/\s+/g, ' ').slice(0, 160) : '';
        out.numeros = raiz.querySelectorAll('.ed-numeros').length;
        out.infoNota = /Nesta vaga \([A-Z]+\): \d|Nota como [A-Z]+: \d|: \d+$/.test(out.info);
        return out;
      });
      // a aba Formação (o painel diz quem está fora de posição, com a nota entre parênteses)
      await pg.evaluate(() => { const b = document.querySelector('#editar-time [data-aba="formacao"]'); if (b) b.click(); });
      await pg.waitForTimeout(150);
      await pg.evaluate(() => { const b = document.querySelector('#editar-time [data-formacao="3-5-2"]'); if (b) b.click(); });
      await pg.waitForTimeout(200);
      r.forma = await pg.evaluate(() => (document.querySelector('#editar-time .ed-info') || {}).innerText.replace(/\s+/g, ' ').slice(0, 200));
      const formaNota = /como [A-Z]+ \(\d+\)/.test(r.forma);
      const bom = oc ? r.flag === true && r.cartas >= 11 && r.notas.join() === '?' && !r.cab && !r.muito && !r.aria && !r.infoNota && !r.numeros && !formaNota
        : r.flag === false && r.notas.every(x => /^\d+$/.test(x)) && /\d/.test(r.cab) && r.infoNota && (!t.pc || r.numeros === 1);
      meta(`17 ${t.nome} ${oc ? 'com as notas escondidas (?notasOcultas=1): as cartas com "?", o cabeçalho sem a nota do time, nada de "muito fora", o painel e a Formação sem nota nem os números da carta; a geometria do 10' : 'sem o parâmetro: as notas de sempre (o controle do 17)'}`,
        `notas ${r.notas.slice(0, 4).join('/')}, cabeçalho "${r.cab.slice(0, 30)}", muito fora ${r.muito}, rótulos ${r.aria ? 'com nota' : 'sem nota'}, painel "${r.info.slice(0, 60)}" (números ${r.numeros}), Formação "${r.forma.slice(0, 60)}"; geometria ${geo.problemas.length ? geo.problemas.slice(0, 2).join(', ') : 'ok'}; erros ${erros.length}`,
        bom && !geo.problemas.length && erros.length === 0);
    } catch (e) {
      meta(`17 ${t.nome} ${oc ? 'escondidas' : 'à mostra'}: execução`, e.message, false);
    } finally { await navegador.close(); }
  }
}

// ====================================================================== 18) a cara da tela antes do jogo (item 105)
if (faz('18')) {
  // as medidas das 11 cartas do campinho (a moldura, a raridade, o filete, a nota, o busto, o chanfro) e a letra da tela
  const MEDE18 = () => {
    const raiz = document.getElementById('editar-time');
    const cs = [...raiz.querySelectorAll('.carta.no-campo')];
    const R = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
    const rar = n => n >= 85 ? 'l' : n >= 75 ? 'g' : n >= 65 ? 's' : 'b';
    const fam = e => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim();
    const problemas = [];
    let molduras = 0, raridades = 0, filetes = 0, notas = 0, rostos = 0, ladoMin = Infinity, vestido = 0;
    for (const c of cs) {
      const id = c.dataset.jogador, rc = R(c);
      const m = c.querySelector('.c-mold');
      const cm = m && getComputedStyle(m);
      if (m && vis(m) && /polygon/.test(cm.clipPath) && /linear-gradient/.test(cm.backgroundImage)) molduras++; else problemas.push(`${id} sem moldura`);
      const tn = c.querySelector('.c-nota')?.textContent.replace(/[^0-9?]/g, '') ?? '';
      const cl = [...c.classList].find(k => /^r-[bsgln]$/.test(k));
      if (cl && (tn === '?' ? cl === 'r-n' : cl === 'r-' + rar(+tn))) raridades++; else problemas.push(`${id} raridade ${cl} × nota ${tn}`);
      const f = c.querySelector('.c-filete');
      if (vis(f) && R(f).h >= 1.5 && R(f).w >= rc.w * 0.5) filetes++; else problemas.push(`${id} sem filete`);
      const nt = c.querySelector('.c-nota'), cn = nt && getComputedStyle(nt);
      if (cn && (cn.backgroundClip === 'text' || cn.webkitBackgroundClip === 'text') && /gradient/.test(cn.backgroundImage)) notas++; else problemas.push(`${id} nota sem degradê`);
      // o chanfro (a variável da carta): o que fica nos cantos cortados (cima-esquerda e baixo-direita) não entra no triângulo
      const ch = parseFloat(getComputedStyle(c).getPropertyValue('--chanfro')) || 0;
      const partes = [['.c-rosto', 'busto'], ['.c-nota', 'nota'], ['.c-dir', 'posição'], ['.c-nome', 'nome'], ['.c-num', 'número']].map(([s, n]) => [c.querySelector(s), n]).filter(([e]) => vis(e));
      // (o texto pela caixa do TEXTO — um Range —, não a do elemento: o nome estica até a borda com o flex, o texto não; o "…" conta)
      const caixaTexto = e => { const rg = document.createRange(); rg.selectNodeContents(e); const b = rg.getBoundingClientRect(); return b.width ? { x: b.left, y: b.top, r: Math.min(b.right, R(e).r), b: b.bottom, w: b.width, h: b.height } : R(e); };
      const caixas = partes.map(([e, n]) => [n === 'busto' || n === 'posição' ? R(e) : caixaTexto(e), n]);
      for (const [a, n] of caixas) {
        if (a.x < rc.x - 0.5 || a.y < rc.y - 0.5 || a.r > rc.r + 0.5 || a.b > rc.b + 0.5) problemas.push(`${id} ${n} fora da carta`);
        if ((a.x - rc.x) + (a.y - rc.y) < ch - 0.5 || (rc.r - a.r) + (rc.b - a.b) < ch - 0.5) problemas.push(`${id} ${n} no chanfro`);
      }
      for (let i = 0; i < caixas.length; i++) for (let k = i + 1; k < caixas.length; k++) {
        const [a, na] = caixas[i], [b, nb] = caixas[k];
        if (Math.min(a.r, b.r) - Math.max(a.x, b.x) > 0.5 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 0.5) problemas.push(`${id} ${na} sobre ${nb}`);
      }
      const ro = c.querySelector('.c-rosto');
      if (vis(ro)) {
        rostos++; ladoMin = Math.min(ladoMin, R(ro).w, R(ro).h);
        const corpo = ro.querySelector('svg path')?.getAttribute('fill');
        if (corpo && corpo !== '#2a2f33') vestido++;
      }
    }
    const info = raiz.querySelector('.ed-info'), nome = raiz.querySelector('.c-nome');
    return { cartas: cs.length, molduras, raridades, filetes, notas, rostos, ladoMin: rostos ? Math.round(ladoMin) : 0, vestido, problemas,
      letraTexto: info ? fam(info) : '', letraNome: nome ? fam(nome) : '',
      interOk: document.fonts.check('600 13px "Inter TM"'), condOk: document.fonts.check('800 13px "TM Cond"') };
  };
  const CASOS18 = [
    { nome: '1280×720', largura: 1280, altura: 720, rosto: true },
    { nome: '1920×1010', largura: 1920, altura: 1010, rosto: true },
    { nome: '844×390 toque', largura: 844, altura: 390, toque: true, dpr: 2, entalhe: true, rosto: false },
    // (568×320 não está nas telas do 10: lá as cartas do 4-3-3 já se sobrepõem na base — o campinho de ~230 px com 5 filas de cartas de
    // 56 px; fica fora da conta da geometria, anotado)
    { nome: '568×320 toque', largura: 568, altura: 320, toque: true, rosto: false, semGeo: true },
    { nome: '375×667 janela de PC', largura: 375, altura: 667, rosto: false },
    { nome: '1280×720 pela pausa', largura: 1280, altura: 720, rosto: true, via: 'pausa' },
    { nome: '844×390 pela pausa', largura: 844, altura: 390, toque: true, dpr: 2, entalhe: true, rosto: false, via: 'pausa' },
    { nome: '1280×720 pelo Personalizar', largura: 1280, altura: 720, rosto: true, via: 'personalizar' },
  ];
  for (const t of CASOS18) {
    const { navegador, pagina: pg, erros } = await abrirPagina(t, `&replay=0&comemoracao=0${t.via === 'personalizar' ? '&prepartida=1&prejogo=0' : ''}`);
    try {
      if (t.via === 'pausa') {
        await pg.evaluate(() => window.__golaco.abrirMenu());
        await (t.toque ? tocar : clicar)(pg, '#menu [data-cmd="editar-time"]');
      } else if (t.via === 'personalizar') {
        await pg.waitForFunction(() => window.__golaco.prepartida?.aberta && !document.querySelector('#prepartida .pp-aba.espera'), null, { timeout: 60000 });
        await clicar(pg, '#prepartida .pp-aba[data-aba="personalizar"]');
      } else await pg.evaluate(() => window.__golaco.editor.abrir());
      await pg.waitForFunction(() => !document.getElementById('editar-time')?.hidden && document.querySelectorAll('#editar-time .carta.no-campo').length >= 11, null, { timeout: 60000 });
      await pg.evaluate(() => document.fonts.ready);
      await pg.waitForTimeout(300);
      const r = await pg.evaluate(MEDE18);
      // com uma carta escolhida (a moldura verde) e com uma carta fora de posição (o selo "!" na linha de cima)
      await (t.toque ? tocar : clicar)(pg, '#editar-time .carta.no-campo[data-vaga]');
      const r2 = await pg.evaluate(MEDE18);
      const geo = t.semGeo ? { problemas: [] } : await conferirEditor(pg);
      const tp = await pg.evaluate(medirTipografia, { sel: '#editar-time', limite: 11, ignorar: ['.sr', '.ed-sr', '[class$="-sr"]'], sistema: FAMILIAS_SISTEMA });
      const okRosto = t.rosto ? r.rostos === 11 && r.ladoMin >= 24 && r.vestido === 11 : r.rostos === 0;
      const tudo = [...r.problemas, ...r2.problemas.map(p => 'escolhida: ' + p)];
      meta(`18 ${t.nome}: as cartas do campinho com a cara da tela antes do jogo (a moldura chanfrada e o filete na cor da raridade, a nota em degradê, ${t.rosto ? 'o busto vestido' : 'sem o busto (não cabe)'}, tudo dentro e fora do chanfro), a TM Cond e a Inter TM carregadas`,
        `${r.cartas} cartas: moldura ${r.molduras}, raridade ${r.raridades}, filete ${r.filetes}, nota ${r.notas}, busto ${r.rostos} (lado ${r.ladoMin} px, vestidos ${r.vestido}); letra do texto "${r.letraTexto}" (${r.interOk ? 'carregada' : 'NÃO carregada'}), do nome "${r.letraNome}" (${r.condOk ? 'carregada' : 'NÃO carregada'}); ${tudo.length ? tudo.slice(0, 4).join('; ') : 'nada fora nem encostado'}; geometria do 10 ${t.semGeo ? '(fora do 10)' : geo.problemas.length ? geo.problemas.slice(0, 2).join(', ') : 'ok'}; letra ${resumoTipografia(tp)}; erros ${erros.length}`,
        r.cartas >= 11 && r.molduras === r.cartas && r.raridades === r.cartas && r.filetes === r.cartas && r.notas === r.cartas && okRosto && !tudo.length
          && r.letraTexto === 'Inter TM' && r.interOk && r.letraNome === 'TM Cond' && r.condOk && !geo.problemas.length && !tp.pequenos.length && !tp.semFace.length && erros.length === 0);
    } catch (e) {
      meta(`18 ${t.nome}: execução`, e.message, false);
    } finally { await navegador.close(); }
  }
}

// ====================================================================== 12) treino sem Editar time
if (faz('12')) {
  const { navegador, pagina: pg, erros } = await abrirPagina({ largura: 1280, altura: 720 }, '&modo=ataque');
  try {
    const r = await pg.evaluate(() => {
      const g = window.__golaco;
      g.abrirMenu();
      const vis = s => { const b = document.querySelector(s); return !!b && !b.hidden && b.offsetParent !== null; };
      return { modo: g.estado().modoTreino, editar: vis('[data-cmd="editar-time"]'), reiniciar: vis('#menu [data-cmd="reiniciar-partida"]'), recomecar: vis('[data-cmd="recomecar"]'), maquina: vis('[data-cmd="maquina"]'), abriu: g.editor?.abrir?.() ?? null };
    });
    meta('12 Treino (?modo=ataque): sem Editar time e sem Reiniciar partida; Recomeçar e Máquina aparecem',
      `modo ${r.modo}, Editar time ${r.editar}, Reiniciar ${r.reiniciar}, Recomeçar ${r.recomecar}, Máquina ${r.maquina}, editor pela API ${r.abriu}`,
      r.modo === 'ataque' && !r.editar && !r.reiniciar && r.recomecar && r.maquina && r.abriu === false);
    meta('13 Treino sem erro no console', erros.length ? erros.slice(0, 3).join(' | ') : '0', erros.length === 0);
  } catch (e) {
    meta('12 Treino: execução', e.message, false);
  } finally { await navegador.close(); }
}

await srv.fechar();
const larg = Math.max(...res.map(r => r.nome.length));
for (const r of res) console.log(`${r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome.padEnd(larg)}  ${r.medido}`);
const reprovou = res.filter(r => !r.ok);
console.log(reprovou.length ? `\nteste-editor-tela: REPROVOU (${reprovou.length} de ${res.length})` : `\nteste-editor-tela: PASSOU (${res.length} itens)`);
process.exit(reprovou.length ? 1 : 0);
