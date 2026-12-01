// teste-mata-mata-tela: a prorrogação e os pênaltis no MESMO jogo, na página (itens 36 e 37 da FILA; contrato "Prorrogação e
// pênaltis no jogo" no CONTRATOS.md). Relógio manual; a partida anda pela API (rodarPassos com a IA pelo humano). Perto do apito
// do 2º tempo a diferença do mata-mata passa a ser a do placar (escrita só aqui: todo jogo do teste vai à prorrogação).
//   M1  PC 1280×720 com ?mataMata=1: no apito do 2º tempo empatado, a faixa "Prorrogação" com o placar e o relógio "Intervalo";
//       na prorrogação o relógio 90:00–105:00 e 105:00–120:00 (MM:SS), a faixa "Intervalo da prorrogação" no meio dela e a
//       "Pênaltis" no fim;
//   M2  a disputa no mesmo jogo: as bolinhas logo abaixo do placar (sem encostar no placar nem no menu), o relógio "Pênaltis",
//       o placar do topo = o do JOGO; no fim a faixa "X venceu nos pênaltis" com "AAA n × n BBB · pênaltis a × b", o relógio
//       "Fim" e o botão "Jogar de novo";
//   M3  "Jogar de novo": outra partida, sem as bolinhas e sem a classe modo-penaltis, o relógio de volta;
//   M4  celular 844×390 com toque: na disputa as bolinhas, o placar e o menu não se encostam;
//   M5  ?tm com o pedido do mata-mata (o quadro do Total Match imitado): "Simular o resto" (a prorrogação e os pênaltis pela
//       IA), a faixa do fim com "Voltar ao Total Match" e o 'tm3d:fim' com prorrogacao e penaltis = o gravado (homeGoals e
//       awayGoals do jogo);
//   M6  sem ?mataMata: o empate acaba no fim do 2º tempo (a faixa "Fim de jogo"), sem a faixa da prorrogação, e o disputa.js
//       nem é baixado (o download da partida não cresce);
//   M7  nenhum erro no console.
//   node tools/teste-mata-mata-tela.mjs [--raiz <pasta do jogo>]
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { PED_A } = await import(pathToFileURL(path.join(AQUI, 'lib/pedidos-tm.mjs')).href);
const res = [];
const meta = (nome, medido, ok) => res.push({ nome, medido, ok: !!ok });
// (--raiz <pasta>: serve outra cópia do jogo — a base, para ver o teste reprovar)
const argv = process.argv.slice(2);
const srv = await servidor(0, argv.includes('--raiz') ? path.resolve(argv[argv.indexOf('--raiz') + 1]) : RAIZ);
const Q = 'q=baixa&replay=0&min=0.4&semente=2';
const erros = [];

const caixa = (pg, sel) => pg.evaluate(sel => { const e = document.querySelector(sel); if (!e || e.hidden) return null; const st = getComputedStyle(e); if (st.display === 'none' || st.visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; }, sel);
const encosta = (a, b, folga = 2) => !!a && !!b && a.l < b.r + folga && b.l < a.r + folga && a.t < b.b + folga && b.t < a.b + folga;

/** Na página: anda a partida (IA pelo humano) até cond(mundo); perto do apito do 2º tempo, a diferença = o placar. */
function instalar(pg) {
  return pg.evaluate(() => {
    window.__ate = (cond, max = 30000) => {
      const g = window.__golaco;
      for (let n = 0; n < max; n++) {
        const m = g.mundo, p = m.partida;
        if (cond(m)) return n;
        // (o fim sem a condição: a base, sem o mata-mata — o teste reprova sem andar à toa)
        if (p.estado === 'fim' && !m.disputa) return -2;
        if (p.mataMata && p.tempo === 2 && p.estado !== 'intervalo') p.mataMata.diferenca = m.placar[0] - m.placar[1];
        g.rodarPassos(1, 'demo');
      }
      return -1;
    };
    window.__q = (n = 1) => { const g = window.__golaco; for (let i = 0; i < n; i++) g.relogio.avancar(1000 / 60, { desenhar: i === n - 1 }); };
    window.__tela = () => {
      const t = id => document.getElementById(id);
      const faixa = t('faixa');
      const vis = e => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
      return {
        faixa: vis(faixa) ? { titulo: t('faixa-titulo').textContent, placar: t('faixa-placar').textContent, botao: vis(t('faixa-botao')) ? t('faixa-botao').textContent.trim() : null } : null,
        relogio: vis(t('placar-relogio')) ? t('relogio').textContent + (t('relogio-tempo').textContent ? ' ' + t('relogio-tempo').textContent : '') : null,
        gols: [t('gols-0').textContent, t('gols-1').textContent], siglas: [t('sigla-0').textContent, t('sigla-1').textContent],
        modoPen: document.documentElement.classList.contains('modo-penaltis'), disputa: window.__golaco.disputa, telaD: window.__golaco.telaDisputa?.() ?? null,
        tempo: window.__golaco.mundo.partida.tempo, estado: window.__golaco.mundo.partida.estado, placar: [window.__golaco.mundo.placar[0], window.__golaco.mundo.placar[1]],
      };
    };
  });
}
async function abrirPagina(o, url) {
  const s = await abrir(o);
  await s.pagina.goto(url, { waitUntil: 'load' });
  await s.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 180000 });
  await s.pagina.evaluate(() => window.__golaco.relogio.usarManual(true));
  await instalar(s.pagina);
  return s;
}

// ------------------------------------------------------------------ M1–M3 PC
{
  const s = await abrirPagina({ largura: 1280, altura: 720 }, `${srv.url}?mataMata=1&${Q}`);
  const pg = s.pagina;
  const mm = await pg.evaluate(() => window.__golaco.mataMata);
  // M1: o apito do 2º tempo empatado
  await pg.evaluate(() => window.__ate(m => m.partida.estado === 'intervalo' && m.partida.seguinte === 'prorrogacao'));
  await pg.evaluate(() => window.__q(1));
  const a = await pg.evaluate(() => window.__tela());
  // a prorrogação andando (1º tempo dela) e o relógio
  await pg.evaluate(() => window.__ate(m => m.partida.tempo === 3 && m.partida.estado === 'jogo' && m.tick - m.partida.tick0Tempo > 30));
  await pg.evaluate(() => window.__q(1));
  const b = await pg.evaluate(() => window.__tela());
  await pg.evaluate(() => window.__ate(m => m.partida.estado === 'intervalo' && m.partida.tempo === 3));
  await pg.evaluate(() => window.__q(1));
  const c = await pg.evaluate(() => window.__tela());
  await pg.evaluate(() => window.__ate(m => m.partida.tempo === 4 && m.partida.estado === 'jogo' && m.tick - m.partida.tick0Tempo > 30));
  await pg.evaluate(() => window.__q(1));
  const d = await pg.evaluate(() => window.__tela());
  // até a pausa antes dos pênaltis (o gol na prorrogação acabaria o jogo: o teste força o empate de novo no fim dela)
  await pg.evaluate(() => window.__ate(m => { const p = m.partida; if (p.tempo === 4 && p.estado !== 'intervalo' && p.mataMata) p.mataMata.diferenca = m.placar[0] - m.placar[1]; return p.estado === 'intervalo' && p.seguinte === 'penaltis'; }));
  await pg.evaluate(() => window.__q(1));
  const e = await pg.evaluate(() => window.__tela());
  meta('M1 PC: a faixa "Prorrogação" no apito do 2º tempo empatado, "Intervalo" no relógio; 9x:xx no 1º tempo dela; "Intervalo da prorrogação"; 1xx:xx no 2º; a faixa "Pênaltis"',
    `mata-mata ${JSON.stringify(mm)} · "${a.faixa?.titulo}" ${a.faixa?.placar} relógio "${a.relogio}" · tempo 3 "${b.relogio}" · "${c.faixa?.titulo}" relógio "${c.relogio}" · tempo 4 "${d.relogio}" · "${e.faixa?.titulo}" relógio "${e.relogio}"`,
    mm?.prorrogacao === true && a.faixa?.titulo === 'Prorrogação' && a.relogio === 'Intervalo' && /^9\d:\d\d$/.test(b.relogio ?? '') && b.tempo === 3
      && c.faixa?.titulo === 'Intervalo da prorrogação' && c.relogio === 'Intervalo' && /^1[01]\d:\d\d$/.test(d.relogio ?? '') && d.tempo === 4
      && e.faixa?.titulo === 'Pênaltis' && e.relogio === 'Intervalo' && !e.modoPen);
  // M2: a disputa no mesmo jogo
  await pg.evaluate(() => window.__ate(m => !!m.disputa && m.disputa.estado === 'cobranca'));
  await pg.evaluate(() => window.__q(2));
  const f = await pg.evaluate(() => window.__tela());
  const cx = { disputa: await caixa(pg, '#disputa'), placar: await caixa(pg, '.placar'), menu: await caixa(pg, '#btn-menu') };
  await pg.evaluate(() => window.__ate(m => m.disputa?.estado === 'fim', 60000));
  await pg.evaluate(() => window.__q(2));
  const g = await pg.evaluate(() => window.__tela());
  const D = g.disputa;
  const placarJogo = `${f.gols[0]}×${f.gols[1]}`;
  meta('M2 a disputa no mesmo jogo: bolinhas abaixo do placar sem encostar, relógio "Pênaltis", o placar = o do jogo; no fim "X venceu nos pênaltis", "… · pênaltis a × b", relógio "Fim", "Jogar de novo"',
    `${f.disputa?.noJogo ? 'no jogo' : 'FORA do jogo'} ${f.disputa?.estado} · bolinhas ${f.telaD?.linhas?.join(' / ')} (encosta placar ${encosta(cx.disputa, cx.placar, 0)}, menu ${encosta(cx.disputa, cx.menu)}) · relógio "${f.relogio}" · placar ${placarJogo} (jogo ${f.placar.join('×')}) · fim: "${g.faixa?.titulo}" "${g.faixa?.placar}" "${g.faixa?.botao}" relógio "${g.relogio}"`,
    f.disputa?.noJogo && f.modoPen && f.telaD?.visivel && !!cx.disputa && !encosta(cx.disputa, cx.placar, 0) && !encosta(cx.disputa, cx.menu) && f.relogio === 'Pênaltis'
      && f.gols[0] === String(f.placar[0]) && f.gols[1] === String(f.placar[1]) && D?.estado === 'fim' && /venceu nos pênaltis$/.test(g.faixa?.titulo ?? '')
      && g.faixa?.placar === `${g.siglas[0]} ${g.placar[0]} × ${g.placar[1]} ${g.siglas[1]} · pênaltis ${D.placar[0]} × ${D.placar[1]}` && g.relogio === 'Fim' && g.faixa?.botao === 'Jogar de novo'
      && g.placar[0] === f.placar[0] && g.placar[1] === f.placar[1]);
  // M3: Jogar de novo
  await pg.click('#faixa-botao');
  await pg.evaluate(() => window.__q(3));
  const h = await pg.evaluate(() => window.__tela());
  meta('M3 "Jogar de novo": outra partida, sem as bolinhas e sem modo-penaltis, o relógio de volta',
    `tempo ${h.tempo} ${h.estado} · disputa ${h.disputa ? 'sim' : 'não'} · modo-penaltis ${h.modoPen} · relógio "${h.relogio}"`,
    h.tempo === 1 && !h.disputa && !h.modoPen && /^\d\d:\d\d$/.test(h.relogio ?? ''));
  erros.push(...s.erros);
  await s.navegador.close();
}

// ------------------------------------------------------------------ M4 celular 844×390 com toque
{
  const s = await abrirPagina({ largura: 844, altura: 390, toque: true, dpr: 2 }, `${srv.url}?mataMata=pen&${Q}`);
  const pg = s.pagina;
  await pg.evaluate(() => window.__ate(m => !!m.disputa && m.disputa.estado === 'cobranca'));
  await pg.evaluate(() => window.__q(2));
  const f = await pg.evaluate(() => window.__tela());
  const cx = { disputa: await caixa(pg, '#disputa'), placar: await caixa(pg, '.placar'), menu: await caixa(pg, '#btn-menu') };
  meta('M4 celular 844×390 (?mataMata=pen: direto aos pênaltis): na disputa as bolinhas, o placar com "Pênaltis" e o menu não se encostam',
    `tempo ${f.tempo} · relógio "${f.relogio}" · bolinhas ${cx.disputa ? `${cx.disputa.l.toFixed(0)},${cx.disputa.t.toFixed(0)}–${cx.disputa.r.toFixed(0)},${cx.disputa.b.toFixed(0)}` : '—'} · placar até ${cx.placar ? cx.placar.r.toFixed(0) + ',' + cx.placar.b.toFixed(0) : '—'} · menu ${cx.menu ? cx.menu.l.toFixed(0) : '—'}`,
    f.tempo === 2 && f.relogio === 'Pênaltis' && !!cx.disputa && !!cx.placar && !encosta(cx.disputa, cx.placar, 0) && !encosta(cx.disputa, cx.menu) && !encosta(cx.placar, cx.menu));
  erros.push(...s.erros);
  await s.navegador.close();
}

// ------------------------------------------------------------------ M5 ?tm com o pedido do mata-mata
{
  const pedido = { ...PED_A, id: 'tMM', partida: { ...(PED_A.partida ?? {}), mataMata: { diferenca: 0, prorrogacao: true } } };
  const json = JSON.stringify(JSON.stringify(pedido)).replace(/</g, '\\u003c');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>TM</title></head><body style="margin:0;background:#000">
<script>
localStorage.setItem('tm3d:pedido:tMM', ${json});
localStorage.removeItem('tm3d:resultado:tMM');
window.__msgs = [];
addEventListener('message', e => { const f = document.getElementById('q'); if (e.origin === location.origin && f && e.source === f.contentWindow) window.__msgs.push(e.data); });
const f = document.createElement('iframe');
f.id = 'q'; f.src = 'index.html?tm=tMM&${Q}';
f.style.cssText = 'border:0;width:100vw;height:100vh;display:block';
document.body.appendChild(f);
</script></body></html>`;
  const s = await abrir({ largura: 1280, altura: 720 });
  const pg = s.pagina;
  const url = `${srv.url}__quadro-tm-mm.html`;
  await s.contexto.route(url, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
  await pg.goto(url, { waitUntil: 'load' });
  let fr = null;
  for (let i = 0; i < 200 && !fr; i++) { fr = pg.frames().find(x => /[?&]tm=/.test(x.url())); if (!fr) await pg.waitForTimeout(50); }
  await fr.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 180000 });
  await fr.evaluate(() => window.__golaco.relogio.usarManual(true));
  await instalar(fr);
  // até perto do apito do 2º tempo (a diferença = o placar); daí, o "Simular o resto" (a prorrogação e, empatada, os pênaltis)
  await fr.evaluate(() => window.__ate(m => m.partida.tempo === 2 && m.tick - m.partida.tick0Tempo >= m.partida.ticksPorTempo - 2));
  const r = await fr.evaluate(async () => {
    const g = window.__golaco, p = g.mundo.partida;
    // (a IA pode marcar nos acréscimos: a diferença acompanha até o apito — o teste quer a prorrogação; a base não tem o campo)
    while (g.mundo.partida.estado !== 'intervalo' && g.mundo.partida.estado !== 'fim') { if (p.mataMata) p.mataMata.diferenca = g.mundo.placar[0] - g.mundo.placar[1]; g.rodarPassos(1, 'demo'); }
    const res = await g.tm.simularResto();
    return { res, gravado: g.tm.resultadoGravado(), titulo: document.getElementById('faixa-titulo').textContent, botao: document.getElementById('faixa-botao').textContent.trim(),
      placar: [g.mundo.placar[0], g.mundo.placar[1]], d: g.disputa };
  });
  await fr.click('#faixa-botao');
  await pg.waitForFunction(() => window.__msgs.some(m => m.tipo === 'tm3d:fim'), null, { timeout: 10000 }).catch(() => {});
  const msgs = await pg.evaluate(() => window.__msgs.map(m => ({ ...m })));
  const fim = msgs.find(m => m.tipo === 'tm3d:fim');
  const R = r.res, P = R?.penaltis;
  const coerente = P ? R.homeGoals === R.awayGoals && /venceu nos pênaltis$/.test(r.titulo) && P.cobrancas.length >= 6 && P.cobrancas.every(q => /^(azu|ver)\d+$/.test(q.tmId))
    : R && R.homeGoals !== R.awayGoals && r.titulo === 'Fim de jogo';
  meta('M5 ?tm: o pedido com partida.mataMata — Simular o resto pela prorrogação (e os pênaltis), "Voltar ao Total Match" manda tm3d:fim com prorrogacao/penaltis = o gravado',
    `${R ? `${R.homeGoals}×${R.awayGoals} prorrogacao ${R.prorrogacao} penaltis ${P ? P.placar.join('×') + ' v' + P.vencedor + ' ' + P.cobrancas.length + ' cobranças' : 'não'}` : 'sem resultado'} · "${r.titulo}" "${r.botao}" · tm3d:fim ${fim ? (JSON.stringify(fim.resultado) === JSON.stringify(r.gravado) ? 'igual ao gravado' : 'DIFERENTE') : 'ausente'}`,
    !!R && R.prorrogacao === true && coerente && r.botao === 'Voltar ao Total Match' && R.homeGoals === r.placar[0] && R.awayGoals === r.placar[1]
      && !!fim && JSON.stringify(fim.resultado) === JSON.stringify(r.gravado) && JSON.stringify(r.gravado) === JSON.stringify(R));
  erros.push(...s.erros);
  await s.navegador.close();
}

// ------------------------------------------------------------------ M6 sem ?mataMata
{
  const s = await abrirPagina({ largura: 1280, altura: 720 }, `${srv.url}?${Q}`);
  const pg = s.pagina;
  const vistos = [];
  const fimT = await pg.evaluate(() => {
    const g = window.__golaco, faixas = [];
    for (let n = 0; n < 40000 && g.mundo.partida.estado !== 'fim'; n++) {
      // (sem o mata-mata a diferença não existe: o empate forçado pelo placar — o teste quer o 0×0 que acaba)
      g.rodarPassos(1, 'demo');
      const t = document.getElementById('faixa-titulo').textContent;
      if (!document.getElementById('faixa').hidden && faixas[faixas.length - 1] !== t) faixas.push(t);
    }
    window.__q(1);
    const disp = performance.getEntriesByType('resource').some(e => /\/disputa(-tela)?\.js/.test(e.name));
    return { faixas, tempo: g.mundo.partida.tempo, estado: g.mundo.partida.estado, placar: [g.mundo.placar[0], g.mundo.placar[1]], disp, mataMata: g.mataMata };
  });
  vistos.push(...fimT.faixas);
  meta('M6 sem ?mataMata: o jogo acaba no fim do 2º tempo (a faixa "Fim de jogo", nada de "Prorrogação") e o disputa.js nem é baixado',
    `${fimT.placar.join('×')} · faixas ${vistos.join(' → ')} · tempo ${fimT.tempo} ${fimT.estado} · disputa.js ${fimT.disp ? 'BAIXADO' : 'não baixado'} · mata-mata ${fimT.mataMata}`,
    fimT.tempo === 2 && fimT.estado === 'fim' && vistos.includes('Fim de jogo') && !vistos.some(t => /Prorroga|Pênaltis/.test(t)) && !fimT.disp && fimT.mataMata === null);
  erros.push(...s.erros);
  await s.navegador.close();
}

meta('M7 nenhum erro no console', erros.length ? erros.slice(0, 3).join(' | ') : 'nenhum', erros.length === 0);
await srv.fechar();
let falhas = 0;
for (const r of res) { console.log(`${r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome}\n          ${r.medido}`); if (!r.ok) falhas++; }
console.log(falhas ? `\nteste-mata-mata-tela: REPROVOU (${falhas})` : '\nteste-mata-mata-tela: PASSOU');
process.exit(falhas ? 1 : 0);
