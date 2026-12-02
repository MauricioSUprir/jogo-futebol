// Prints do ESTÁDIO TOTAL MATCH (navegador; conferência, nada é mandado ao dono): a edição PÚBLICA do Total Match (?tm, o
// Estádio Total Match) no PC 1280×720 Alta e no celular 844×390 Média, de dia e de noite — os planos do pré-jogo que mostram o
// estádio (o aéreo, a fachada com a praça, de dentro, o túnel, o alto, o geral), o quadro da câmera de TV do jogo e o GOL com o
// LED pulsando (o gol roteirizado; a TV 0,15/0,5/1,0 s depois). Uma folha por (aparelho, hora) em tools/saida/estadio-tm/.
//   node tools/prints-estadio-tm.mjs [--disp cel,pc] [--hora dia,noite] [--raiz <pasta do jogo>] [--extra '&x=y']
//     [--planos aereo,fachada,dentro,tunel,alto,geral,jogo,gol]
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { PED_A } from './lib/pedidos-tm.mjs';
import { golRoteirizado } from './lib/gol-roteirizado.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const raiz = path.resolve(arg('--raiz', RAIZ));
const SAIDA = process.env.SAIDA_PRINTS ? path.resolve(process.env.SAIDA_PRINTS) : path.join(RAIZ, 'tools', 'saida', 'estadio-tm');
fs.mkdirSync(SAIDA, { recursive: true });
const DISPS = arg('--disp', 'cel,pc').split(',');
const HORAS = arg('--hora', 'dia,noite').split(',');
const PLANOS = arg('--planos', 'aereo,fachada,dentro,tunel,alto,geral,jogo,gol').split(',');
const extra = arg('--extra', '');
const D = { cel: { largura: 844, altura: 390, dpr: 2, toque: true, q: 'media' }, pc: { largura: 1280, altura: 720, dpr: 1, toque: false, q: 'alta' } };

const srv = await servidor(0, raiz);
const problemas = [];
async function folha(contexto, arquivos, destino, col = 3) {
  const aux = await contexto.newPage();
  await aux.setContent('<canvas id="c"></canvas>');
  const dados = arquivos.map(a => ({ nome: a.nome, b64: fs.readFileSync(a.arq).toString('base64') }));
  const b64 = await aux.evaluate(async ([lista, col]) => {
    const imgs = [];
    for (const d of lista) { const i = new Image(); i.src = 'data:image/png;base64,' + d.b64; await i.decode(); imgs.push(i); }
    const w = 640, h = Math.round(w * imgs[0].height / imgs[0].width), rot = 24;
    const c = document.getElementById('c');
    c.width = Math.min(col, imgs.length) * w; c.height = Math.ceil(imgs.length / col) * (h + rot);
    const g = c.getContext('2d');
    g.fillStyle = '#07090a'; g.fillRect(0, 0, c.width, c.height);
    imgs.forEach((im, k) => {
      const x = (k % col) * w, y = Math.floor(k / col) * (h + rot);
      g.drawImage(im, x, y, w, h);
      g.fillStyle = '#eaf3ee'; g.font = '700 15px system-ui, sans-serif'; g.fillText(lista[k].nome, x + 8, y + h + 17);
    });
    return c.toDataURL('image/png').split(',')[1];
  }, [dados, col]);
  fs.writeFileSync(destino, Buffer.from(b64, 'base64'));
  await aux.close();
}

try {
  for (const disp of DISPS) {
    const d = D[disp];
    const { navegador, contexto, pagina: pg, erros } = await abrir({ largura: d.largura, altura: d.altura, dpr: d.dpr, toque: d.toque });
    await contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (_) { /* nada */ } }, ['tm3d:pedido:etm', JSON.stringify({ ...PED_A, id: 'etm', edicao: 'public' })]);
    try {
      for (const hora of HORAS) {
        const nErros = erros.length, arqs = [];
        await pg.goto(`${srv.url}?tm=etm&prejogo=1&semente=7&q=${d.q}&hora=${hora}${d.toque ? '&toque=1' : ''}&replay=0&comemoracao=0${extra}`, { waitUntil: 'load' });
        await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 240000 });
        const est = await pg.evaluate(() => {
          const g = window.__golaco, id = g.identidade;
          g.relogio.usarManual(true); g.relogio.avancar(16); g.relogio.avancar(16);
          if (!g.prejogo) return null;
          g.prejogo.comecar(); g.relogio.avancar(16);
          return { nome: id?.estadio?.nome, tm: !!id?.estadio?.tm, forma: id?.forma3d?.planta?.familia ?? null, planos: g.prejogo.planos.map(p => ({ id: p.id, t0: p.t0, t1: p.t1 })) };
        });
        if (!est) { problemas.push(`${disp}/${hora}: sem pré-jogo`); continue; }
        if (!est.tm) problemas.push(`${disp}/${hora}: o Estádio TM não carregou (${est.nome}, forma ${est.forma})`);
        for (const id of PLANOS.filter(p => p !== 'jogo' && p !== 'gol')) {
          const p = est.planos.find(x => x.id === id);
          if (!p) continue;
          const r = await pg.evaluate(t => { const g = window.__golaco, pj = g.prejogo; pj.irPara(t); g.relogio.avancar(16); g.relogio.avancar(16); const dd = pj.desenho; return { cham: dd.chamadas, tri: dd.triangulos }; }, p.t0 + (p.t1 - p.t0) * 0.6);
          const arq = path.join(SAIDA, `${disp}-${hora}-${id}.png`);
          await pg.screenshot({ path: arq, timeout: 180000 });
          arqs.push({ nome: `${disp} ${hora} · ${id} · ${r.cham} cham · ${Math.round(r.tri / 1000)}k tri`, arq });
        }
        if (PLANOS.includes('jogo') || PLANOS.includes('gol')) {
          await pg.evaluate(() => { const g = window.__golaco; g.prejogo?.pularTudo(); for (let k = 0; k < 60; k++) g.relogio.avancar(16); });
          if (PLANOS.includes('jogo')) {
            const arq = path.join(SAIDA, `${disp}-${hora}-jogo.png`);
            await pg.screenshot({ path: arq, timeout: 180000 });
            arqs.push({ nome: `${disp} ${hora} · jogo (TV)`, arq });
          }
          if (PLANOS.includes('gol')) {
            const r = await golRoteirizado(pg, { semente: 5, time: 1, reiniciar: false });
            if (!r?.ok) problemas.push(`${disp}/${hora}: o gol roteirizado não saiu`);
            let t = 0;
            for (const ate of [0.15, 0.5, 1.0]) {
              await pg.evaluate(n => { const g = window.__golaco; for (let k = 0; k < n; k++) g.relogio.avancar(16); }, Math.round((ate - t) / 0.016));
              t = ate;
              const arq = path.join(SAIDA, `${disp}-${hora}-gol-${ate}.png`);
              await pg.screenshot({ path: arq, timeout: 180000 });
              arqs.push({ nome: `${disp} ${hora} · gol + ${ate} s`, arq });
            }
          }
        }
        if (erros.length > nErros) problemas.push(`${disp}/${hora}: ${erros.length - nErros} erro(s): ${erros.slice(nErros, nErros + 3).join(' | ')}`);
        if (arqs.length) await folha(contexto, arqs, path.join(SAIDA, `${disp}-${hora}.png`));
        console.log(`${disp} ${hora}: ${est.nome} · TM ${est.tm} · forma ${est.forma} · ${arqs.length} quadros`);
      }
    } finally { await navegador.close(); }
  }
} finally {
  await srv.fechar();
}
console.log(problemas.length ? `\nproblemas:\n  ${problemas.join('\n  ')}` : '\nsem problemas');
console.log(`saída: ${SAIDA}`);
