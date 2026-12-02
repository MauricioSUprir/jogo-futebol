// O custo de cada plano do pré-jogo no celular (844×390, dpr 2, Média, de dia): chamadas de desenho e triângulos (o item 7 do
// teste-prejogo, sozinho e rápido; ferramenta de medida, informativa). `--raiz <pasta do jogo>` mede outra versão; `--extra
// '&fotografos=0'` acrescenta parâmetros à página; `--tm <chave do estádio>` abre com a edição pro e o estádio da base;
// `--publica` abre com a edição PÚBLICA do Total Match (o Estádio Total Match).
//   node tools/medir-prejogo-planos.mjs [--raiz <pasta>] [--extra '&x=y'] [--tm 'allianz arena' | --publica] [--hora noite]
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';

const args = process.argv.slice(2);
const arg = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const raiz = path.resolve(arg('--raiz', RAIZ));
const extra = arg('--extra', '');
const tm = arg('--tm');
const hora = arg('--hora', 'dia');
const publica = args.includes('--publica');
const srv = await servidor(0, raiz);
const { navegador, contexto, pagina: pg, erros } = await abrir({ largura: 844, altura: 390, dpr: 2, toque: true });
try {
  let url = `${srv.url}?prejogo=1&semente=3&q=media&hora=${hora}&toque=1${extra}`;
  if (tm) {
    const E = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/tm/estadios.json'), 'utf8'));
    const { PED_A } = await import(new URL('./lib/pedidos-tm.mjs', import.meta.url).href);
    await contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (_) { /* nada */ } }, ['tm3d:pedido:medir', JSON.stringify({ ...PED_A, id: 'medir', edicao: 'pro', home: { ...PED_A.home, stadium: E.estadios[tm].nome } })]);
    url += '&tm=medir';
  } else if (publica) {
    const { PED_A } = await import(new URL('./lib/pedidos-tm.mjs', import.meta.url).href);
    await contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (_) { /* nada */ } }, ['tm3d:pedido:medir', JSON.stringify({ ...PED_A, id: 'medir', edicao: 'public' })]);
    url += '&tm=medir';
  }
  await pg.goto(url, { waitUntil: 'load' });
  await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 180000 });
  await pg.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); g.relogio.avancar(16); g.relogio.avancar(16); });
  await pg.touchscreen.tap(422, 195);
  await pg.evaluate(() => { window.__golaco.relogio.avancar(16); });
  const planos = await pg.evaluate(() => window.__golaco.prejogo.planos.map(p => ({ id: p.id, t0: p.t0, t1: p.t1 })));
  let pc = 0, pt = 0;
  const linhas = [];
  for (const p of planos) {
    for (const f of [0.15, 0.5, 0.85]) {
      const r = await pg.evaluate(t => {
        const g = window.__golaco, pj = g.prejogo;
        pj.irPara(t - 0.04); g.relogio.avancar(16); g.relogio.avancar(16);
        const d = pj.desenho;
        const fi = g.estadio?.fotografos?.info; return { plano: pj.plano, cham: d.chamadas, tri: d.triangulos, fot: fi ? { perto: fi.perto, longe: fi.longe, tri: fi.triangulos } : null };
      }, p.t0 + (p.t1 - p.t0) * f);
      linhas.push(`${p.id.padEnd(14)} ${f.toFixed(2)}  ${String(r.cham).padStart(3)} chamadas  ${(r.tri / 1000).toFixed(1).padStart(6)} mil tri${r.fot ? `  (fotógrafos: ${JSON.stringify(r.fot)})` : ''}`);
      pc = Math.max(pc, r.cham); pt = Math.max(pt, r.tri);
    }
  }
  console.log(linhas.join('\n'));
  console.log(`pior: ${pc} chamadas, ${(pt / 1000).toFixed(1)} mil triângulos; erros: ${erros.length ? erros.slice(0, 3).join(' | ') : 0}`);
} finally {
  await navegador.close();
  await srv.fechar();
}
