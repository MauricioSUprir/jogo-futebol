// Folhas de conferência do ROSTO VIVO (Etapa 5.3; render/rosto-vivo.js): quadros em sequência de um close, o ANTES (?vivo=0, o
// rosto parado) em cima e o DEPOIS embaixo, com o relógio manual (os mesmos passos nas duas: a simulação não muda).
//   corrida     — um jogador com rosto real (a edição pro do TM, o Brasileirão) correndo: 8 quadros a cada 2 passos (33 ms),
//                 a câmera a 0,85 m na frente do rosto; o penteado forçado no médio (a mola do cabelo à vista);
//   cabeceio    — o primeiro cabeceio da partida (o pulo e o pouso): 8 quadros a cada 6 passos (0,1 s) do começo do plano;
//   comemoracao — um gol roteirizado (tools/lib/gol-roteirizado.mjs) e o autor na cena: 8 quadros a cada 18 passos (0,3 s);
//   forcado     — os estados forçados (o piscar, o olhar, a boca, o cabelo longo) no mesmo quadro parado.
// Cada folha: <pasta>/<cena>.png (2 × 8 quadros de 256 px); os quadros soltos em <pasta>/<cena>/.
//   node tools/prints-rosto-vivo.mjs <pasta> [--cenas corrida,cabeceio,comemoracao,forcado] [--q alta] [--clube flamengo]
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { timeTM } from './lib/pedidos-tm.mjs';
import { golRoteirizado } from './lib/gol-roteirizado.mjs';

const args = process.argv.slice(2);
const saida = path.resolve(args[0] ?? 'prints-rosto-vivo');
const arg = (n, p) => (args.includes(n) ? args[args.indexOf(n) + 1] : p);
const Q = arg('--q', 'alta'), CLUBE = arg('--clube', 'flamengo');
const CENAS = arg('--cenas', 'corrida,cabeceio,comemoracao,forcado').split(',');
fs.mkdirSync(saida, { recursive: true });
const rostos = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/rostos-reais/br.json'), 'utf8'));
const titulo = s => s.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

const srv = await servidor(0, RAIZ);
const erros = [];

/** O pedido pro do TM com os jogadores do clube que têm rosto real. */
function pedidoPro() {
  const lista = Object.keys(rostos).filter(k => k.startsWith('br-' + CLUBE + '__'));
  const casa = timeTM(titulo(CLUBE), 'CAS', '4-3-3', 80, 11), fora = timeTM('Visitante Teste', 'VIS', '4-2-3-1', 80, 23);
  const linha = casa.players.map((p, i) => i).filter(i => casa.players[i].pos !== 'GOL');
  lista.slice(0, linha.length).forEach((k, n) => { casa.players[linha[n]].nomeCompleto = titulo(k.split('__')[1]); });
  return { v: 2, id: 'rv' + CLUBE.slice(0, 10), titulo: 'C', origem: 'teste', userSide: 'home', controle: null, edicao: 'pro',
    partida: { neutro: true, publico: 0.8, classico: false, nomeClassico: null, competicao: 'Teste' }, home: casa, away: fora };
}

async function abrirJogo(vivo, pro, extra = '') {
  const nav = await abrir({ largura: 720, altura: 720 });
  let url = `index.html?q=${Q}&replay=0&prejogo=0&hora=dia&corpo=humano&vivo=${vivo}${extra}`;
  if (pro) {
    const ped = pedidoPro();
    await nav.contexto.addInitScript(([id, j]) => { localStorage.setItem('tm3d:pedido:' + id, j); }, [ped.id, JSON.stringify(ped)]);
    url += `&tm=${ped.id}&comemoracao=0`;
  }
  await nav.pagina.goto(srv.url + url, { waitUntil: 'load' });
  await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 180000 });
  await nav.pagina.waitForFunction(() => window.__golaco.estadio.corpo?.cabelos?.pronto || window.__golaco.estadio.corpo?.cabelos?.erro, null, { timeout: 120000 });
  await nav.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); document.documentElement.classList.add('sem-hud'); });
  if (pro) await nav.pagina.waitForFunction(() => { const r = window.__golaco.estadio.corpo?.rostos; window.__golaco.relogio.avancar(1000 / 60); return r && r.pedidos > 0 && r.carregados >= r.pedidos; }, null, { timeout: 30000, polling: 200 }).catch(() => {});
  return nav;
}

/** A câmera no rosto do id (a pose DESENHADA; a frente pelos ombros) e o quadro parado (dt 0: o rosto vivo congela). */
async function close(pg, id, v = { ang: 0, d: 0.85, dy: 0, fov: 17 }) {
  return pg.evaluate(async ([id, v]) => {
    const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
    const po = g.estadio.cabelos.pose(id);
    if (!po) return false;
    const c = A.J.cabeca * 3, e = A.J.ombroE * 3, d = A.J.ombroD * 3;
    let rx = po[d] - po[e], rz = po[d + 2] - po[e + 2];
    const l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l;
    const fx = rz, fz = -rx, h = Math.atan2(fz, fx) + v.ang;
    const cx = po[c] + fx * 0.06, cy = po[c + 1] - 0.045, cz = po[c + 2] + fz * 0.06;
    g.cameraLivre({ de: [cx + Math.cos(h) * v.d, cy + v.dy, cz + Math.sin(h) * v.d], para: [cx, cy, cz], fov: v.fov });
    g.desenhar();
    return true;
  }, [id, v]);
}
async function foto(pg) { return pg.screenshot({ clip: { x: 160, y: 160, width: 400, height: 400 }, timeout: 180000 }); }

/** Uma cena: devolve os 8 quadros (PNG). */
async function cena(nome, vivo) {
  const pro = nome !== 'comemoracao';
  const nav = await abrirJogo(vivo, pro, nome === 'comemoracao' ? '&comemoracao=1&substituicao=0' : '');
  const pg = nav.pagina, quadros = [];
  try {
    if (nome === 'corrida') {
      // o 1º jogador da casa com rosto real correndo a > 5,5 m/s por 20 passos seguidos
      const id = await pg.evaluate(() => {
        const g = window.__golaco, ls = g.estadio.cabelos.lista() ?? [], com = new Set(ls.filter(x => x.chave).map(x => x.id));
        const cont = new Map();
        for (let i = 0; i < 4000; i++) {
          g.relogio.avancar(1000 / 60);
          for (const j of g.mundo.jogadores) {
            if (j.time !== 0 || !com.has(j.id)) continue;
            const n = Math.hypot(j.vx, j.vz) > 5.5 ? (cont.get(j.id) ?? 0) + 1 : 0;
            cont.set(j.id, n);
            if (n >= 20) return j.id;
          }
        }
        return null;
      });
      if (id == null) throw new Error('ninguém correu');
      await pg.evaluate(id => window.__golaco.estadio.cabelos.forcar({ [id]: { estilo: 'medio', cor: '#1d140e' } }), id);
      for (let k = 0; k < 8; k++) {
        await pg.evaluate(() => { const g = window.__golaco; g.relogio.avancar(1000 / 60); g.relogio.avancar(1000 / 60); });
        await close(pg, id); quadros.push(await foto(pg));
      }
    } else if (nome === 'cabeceio') {
      const id = await pg.evaluate(() => {
        const g = window.__golaco;
        // (a busca sem desenhar: o pulo começa no contramovimento, ~0,3 s antes do contato; o rosto vivo assenta no 1º quadro
        // desenhado e anda nos 6 seguintes, antes da 1ª foto)
        for (let i = 0; i < 20000; i++) {
          g.relogio.avancar(1000 / 60, { desenhar: false });
          const j = g.mundo.jogadores.find(x => x.cab);
          if (j) { for (let k = 0; k < 6; k++) g.relogio.avancar(1000 / 60); return j.id; }
        }
        return null;
      });
      if (id == null) throw new Error('nenhum cabeceio');
      for (let k = 0; k < 8; k++) {
        await close(pg, id, { ang: 0.5, d: 1.1, dy: 0, fov: 20 }); quadros.push(await foto(pg));
        await pg.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 6; i++) g.relogio.avancar(1000 / 60); });
      }
    } else if (nome === 'comemoracao') {
      const gol = await golRoteirizado(pg, { semente: 5, time: 0 });
      if (!gol.ok) throw new Error('o gol não saiu');
      await pg.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 90; i++) g.relogio.avancar(1000 / 60); });
      for (let k = 0; k < 8; k++) {
        await close(pg, gol.autor, { ang: 0.35, d: 0.95, dy: 0, fov: 18 }); quadros.push(await foto(pg));
        await pg.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 18; i++) g.relogio.avancar(1000 / 60); });
      }
    } else if (nome === 'forcado') {
      const id = await pg.evaluate(() => {
        const g = window.__golaco, ls = g.estadio.cabelos.lista() ?? [];
        for (let i = 0; i < 60; i++) g.relogio.avancar(1000 / 60);
        return (ls.find(x => x.chave && g.mundo.jogadores.find(j => j.id === x.id && j.time === 0 && !j.goleiro)) ?? ls[1]).id;
      });
      await pg.evaluate(() => window.__golaco.pausar(true));
      const F = [
        { piscar: 0, boca: 0, olhar: [0, 0] }, { piscar: 1, boca: 0, olhar: [0, 0] }, { piscar: 0, boca: 0, olhar: [0.44, 0] },
        { piscar: 0, boca: 0, olhar: [0, -0.35] }, { piscar: 0, boca: 0.09, olhar: [0, 0] }, { piscar: 0, boca: 0.38, olhar: [0, 0] },
        { piscar: 0, boca: 0, olhar: [0, 0], cabelo: [-0.024, 0, 0] }, { piscar: 0, boca: 0, olhar: [0, 0], cabelo: [0, 0, 0.024] },
      ];
      for (let k = 0; k < F.length; k++) {
        await pg.evaluate(([id, f, k]) => {
          const g = window.__golaco;
          g.estadio.cabelos.forcar(k >= 6 ? { [id]: { estilo: 'longo', cor: '#1d140e' } } : null);
          g.estadio.vivo.forcar({ [id]: f });
        }, [id, F[k], k]);
        await close(pg, id, k >= 6 ? { ang: 2.0, d: 1.0, dy: 0.05, fov: 22 } : undefined);
        await close(pg, id, k >= 6 ? { ang: 2.0, d: 1.0, dy: 0.05, fov: 22 } : undefined);
        quadros.push(await foto(pg));
      }
    }
  } finally {
    erros.push(...nav.erros.map(e => `${nome} vivo=${vivo}: ${e}`));
    await nav.navegador.close();
  }
  return quadros;
}

/** A folha: o antes em cima, o depois embaixo, 256 px por quadro (montada numa página). */
async function folha(nome, antes, depois) {
  const pasta = path.join(saida, nome);
  fs.mkdirSync(pasta, { recursive: true });
  antes.forEach((b, i) => fs.writeFileSync(path.join(pasta, `antes-${i}.png`), b));
  depois.forEach((b, i) => fs.writeFileSync(path.join(pasta, `depois-${i}.png`), b));
  const nav = await abrir({ largura: 256 * 8 + 18, altura: 2 * 256 + 64 });
  const img = b => `<img src="data:image/png;base64,${b.toString('base64')}" width="256" height="256">`;
  await nav.pagina.setContent(`<body style="margin:0;background:#111;color:#ddd;font:14px sans-serif">
    <div style="padding:4px 6px">${nome} — em cima o antes (?vivo=0), embaixo o rosto vivo</div>
    <div style="display:flex;gap:2px">${antes.map(img).join('')}</div><div style="display:flex;gap:2px;margin-top:2px">${depois.map(img).join('')}</div></body>`);
  await nav.pagina.screenshot({ path: path.join(saida, nome + '.png'), fullPage: true, timeout: 180000 });
  await nav.navegador.close();
}

for (const nome of CENAS) {
  try {
    const antes = await cena(nome, 0), depois = await cena(nome, 1);
    await folha(nome, antes, depois);
    console.log(nome, 'ok', path.join(saida, nome + '.png'));
  } catch (e) { console.log(nome, 'falhou:', e.message); }
}
console.log('erros', erros.slice(0, 8));
await srv.fechar();
