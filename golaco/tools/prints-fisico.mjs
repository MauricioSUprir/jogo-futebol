// Folhas ANTES | DEPOIS do FÍSICO de cada jogador (js/render/fisico.js; dono, 30/11: "a altura. e o físico dos jogadores tem que
// ser mais real, e baseado na real e parecido"): em cima a página com ?fisico=0 (todos com o corpo de hoje), embaixo com o físico.
// A simulação é a mesma nas duas (só desenho): o mesmo instante, a mesma câmera. Uma folha por assunto e por corpo (o manequim e o
// ?corpo=humano), PC 1280×720 Alta, de dia, relógio manual e sem o HUD:
//   fila      — a fila do mandante no pré-jogo (a câmera passando), com o físico de cada um pelo sorteio da posição (os fictícios:
//               sem o look do TM);
//   extremos  — a mesma fila com o físico forçado: de 1,65 a 2,00 m alternados e IMC 20,5 / 26,5 (o alto e o baixo, o forte e o
//               magro lado a lado);
//   cabeceio  — o 1º cabeceio da partida IA × IA, de perto, no toque (a cabeça na bola nos dois);
//   carrinho  — o carrinho do controlado (o time 0) contra quem conduz, de perto, com a perna na bola.
//   node tools/prints-fisico.mjs <pasta> [--corpos manequim,humano] [--so fila,extremos,cabeceio,carrinho]
// Saída: <pasta>/fisico-<assunto>-<corpo>.png e os quadros soltos em <pasta>/<corpo>-<assunto>/.
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';

const args = process.argv.slice(2);
const saida = path.resolve(args[0] ?? 'prints-fisico');
const arg = (n, p) => (args.includes(n) ? args[args.indexOf(n) + 1] : p);
const CORPOS = arg('--corpos', 'manequim,humano').split(','), SO = arg('--so', 'fila,extremos,cabeceio,carrinho').split(',');
const W = 1280, H = 720;
fs.mkdirSync(saida, { recursive: true });
const srv = await servidor(0, RAIZ);
let falhas = 0;

// o físico forçado da folha "extremos": o time da casa alternando alto e baixo, forte e magro (o goleiro alto e forte)
const EXTREMOS = { 1: { altura: 1.97, imc: 25 } };
[1.65, 2.00, 1.68, 1.96, 1.72, 1.92, 1.66, 1.99, 1.70, 1.94].forEach((h, i) => { EXTREMOS[2 + i] = { altura: h, imc: i % 2 ? 26.5 : 20.5 }; });

async function abrirPagina(corpo, fisico, extra) {
  const nav = await abrir({ largura: W, altura: H, dpr: 1 });
  const url = `index.html?prints=1&q=alta&hora=dia&replay=0&comemoracao=0&substituicao=0&cenas=0&fisico=${fisico ? 1 : 0}${corpo === 'humano' ? '&corpo=humano' : ''}&${extra}`;
  await nav.pagina.goto(srv.url + url, { waitUntil: 'load' });
  await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.sobDemanda.ja(), null, { timeout: 240000, polling: 250 });
  if (corpo === 'humano') {
    await nav.pagina.waitForFunction(() => { const c = window.__golaco.estadio.corpo; return c && (c.pronto || c.erro) && (!c.cabelos || c.cabelos.pronto || c.cabelos.erro); },
      null, { timeout: 180000, polling: 250 }).catch(() => {});
  }
  // (sem a rampa de chegada do físico: forcar(null) volta ao look/sorteio já inteiro)
  await nav.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); document.documentElement.classList.add('sem-hud'); g.estadio.fisico.forcar(null); });
  return nav;
}
const foto = (pg, clip) => pg.screenshot({ clip: clip ?? { x: 0, y: 0, width: W, height: H }, timeout: 180000 });

/** A folha: as linhas (antes, depois) × as colunas, com o título. */
async function montar(nome, titulo, linhas, rotulos, larg) {
  const cols = linhas.antes.length, ar = linhas.antes[0].h / linhas.antes[0].w, lw = larg, lh = Math.round(larg * ar);
  const cel = (f, r) => `<div style="position:relative;width:${lw}px;height:${lh}px;overflow:hidden">
      <img src="data:image/png;base64,${f.b.toString('base64')}" style="width:${lw}px;height:${lh}px">
      <div style="position:absolute;left:4px;top:3px;background:#000b;padding:1px 5px;font-size:12px">${r}</div></div>`;
  const linha = (n, fs2) => `<div style="writing-mode:vertical-rl;transform:rotate(180deg);text-align:center;font-size:13px">${n}</div>` +
    fs2.map((f, i) => cel(f, rotulos[i] ?? '')).join('');
  const html = `<html><body style="margin:0;background:#111;color:#eee;font:13px sans-serif">
    <div style="padding:6px 8px">${titulo}</div>
    <div style="display:grid;grid-template-columns:22px repeat(${cols},${lw}px);gap:3px;padding:0 6px 6px">
      ${linha('antes (?fisico=0)', linhas.antes)}${linha('depois (o físico)', linhas.depois)}
    </div></body></html>`;
  const nav = await abrir({ largura: 22 + cols * (lw + 3) + 20, altura: 2 * (lh + 3) + 44, dpr: 1 });
  try {
    await nav.pagina.setContent(html);
    const arq = path.join(saida, `fisico-${nome}.png`);
    await nav.pagina.screenshot({ path: arq, fullPage: true, timeout: 180000 });
    console.log(`OK   ${arq}`);
  } finally { await nav.navegador.close(); }
}
function guardar(corpo, assunto, linhas) {
  const pasta = path.join(saida, `${corpo}-${assunto}`);
  fs.mkdirSync(pasta, { recursive: true });
  for (const [k, fs2] of Object.entries(linhas)) fs2.forEach((f, i) => fs.writeFileSync(path.join(pasta, `${k}-${i + 1}.png`), f.b));
}

// ---------------------------------------------------------------------------------------------------- a fila do pré-jogo
async function fila(corpo, extremos) {
  const linhas = { antes: [], depois: [] };
  let alturas = null;
  for (const fisico of [false, true]) {
    const nav = await abrirPagina(corpo, fisico, 'prejogo=1&semente=3');
    try {
      const pg = nav.pagina;
      if (extremos && fisico) await pg.evaluate(m => window.__golaco.estadio.fisico.forcar(m), EXTREMOS);
      const pl = await pg.evaluate(() => { const p = window.__golaco.prejogo; p.comecar(); return p.planos; });
      const f = pl.find(p => p.id === 'filaMandante') ?? pl.find(p => /fila/i.test(p.id));
      if (!f) throw new Error('sem o plano da fila');
      const t0 = f.t0, dur = f.t1 - f.t0;
      for (const k of [0.2, 0.5, 0.8]) {
        await pg.evaluate(t => { const g = window.__golaco; g.prejogo.irPara(t); g.relogio.avancar(16); g.relogio.avancar(16); g.relogio.avancar(16); }, t0 + dur * k);
        linhas[fisico ? 'depois' : 'antes'].push({ b: await foto(pg), w: W, h: H });
      }
      if (fisico) alturas = await pg.evaluate(() => { const g = window.__golaco, o = []; for (let id = 1; id <= 11; id++) { const f = g.estadio.fisico.de(id); if (f) o.push(`${id}: ${f.altura.toFixed(2)} m`); } return o.join(' · '); });
      for (const e of nav.erros) console.log('      erro no console:', e);
      if (nav.erros.length) falhas++;
    } finally { await nav.navegador.close(); }
  }
  const assunto = extremos ? 'extremos' : 'fila';
  guardar(corpo, assunto, linhas);
  await montar(`${assunto}-${corpo}`, `${corpo === 'humano' ? 'corpo humano' : 'manequim'} · a fila do mandante no pré-jogo · ${extremos ? 'o físico forçado (1,65–2,00 m, IMC 20,5 / 26,5)' : 'o físico pelo sorteio da posição (sem o look do TM)'} — ${alturas ?? ''}`, linhas, ['começo', 'meio', 'fim'], 600);
}

// ---------------------------------------------------------------------------------------------------- o cabeceio de perto
async function cabeceio(corpo) {
  const linhas = { antes: [], depois: [] };
  let achou = null;
  for (const fisico of [false, true]) {
    const nav = await abrirPagina(corpo, fisico, 'demo=1&prejogo=0&semente=7');
    try {
      const pg = nav.pagina;
      const a = await pg.evaluate(alvo => {
        const g = window.__golaco;
        for (let i = 0; i < 3 * 4 * 60 * 60; i++) {
          g.relogio.avancar(1000 / 60, { desenhar: false });
          const m = g.mundo, t = m.tick;
          if (alvo) { if (t >= alvo.tick) break; continue; }
          for (const j of m.jogadores) if (j.cab && j.cab.h > 0.05 && t === j.cab.tc) return { id: j.id, tick: t };
        }
        return alvo;
      }, achou);
      if (!a) throw new Error('nenhum cabeceio');
      achou = a;
      for (const ang of [Math.PI / 2, 0]) {
        await pg.evaluate(([id, ang]) => {
          const g = window.__golaco;
          g.relogio.avancar(0.01);
          const j = g.mundo.jogadores.find(x => x.id === id), b = g.mundo.bola.p;
          const cx = (j.x + b.x) / 2, cz = (j.z + b.z) / 2, cy = Math.max(1.0, b.y - 0.55), a = j.rumo + ang, d = 4.2;
          g.cameraLivre({ de: [cx + Math.cos(a) * d, cy + 0.2, cz + Math.sin(a) * d], para: [cx, cy, cz], fov: 30 });
          g.desenhar();
        }, [a.id, ang]);
        linhas[fisico ? 'depois' : 'antes'].push({ b: await foto(pg, { x: 340, y: 60, width: 600, height: 600 }), w: 600, h: 600 });
      }
      if (fisico) achou.altura = await pg.evaluate(id => window.__golaco.estadio.fisico.de(id)?.altura ?? null, a.id);
    } finally { await nav.navegador.close(); }
  }
  guardar(corpo, 'cabeceio', linhas);
  await montar(`cabeceio-${corpo}`, `${corpo === 'humano' ? 'corpo humano' : 'manequim'} · o 1º cabeceio da partida IA × IA no toque (jogador ${achou.id}, ${achou.altura?.toFixed(2) ?? '?'} m, tick ${achou.tick}): a cabeça na bola nos dois`, linhas, ['de lado', 'de frente'], 520);
}

// ---------------------------------------------------------------------------------------------------- o carrinho de perto
async function carrinho(corpo) {
  const linhas = { antes: [], depois: [] };
  let info = null;
  for (const fisico of [false, true]) {
    const nav = await abrirPagina(corpo, fisico, 'prejogo=0&semente=5');
    try {
      const pg = nav.pagina;
      // o controlado (do time 0) vem de 3 m na frente de quem conduz (do time 1) e aperta o CARRINHO; o mesmo nas duas páginas
      const r = await pg.evaluate(async forcado => {
        const g = window.__golaco;
        const { teleportar } = await import('./js/partida.js');
        const { assumirControle } = await import('./js/acoes.js');
        const { BOTAO } = await import('./js/config.js');
        for (let i = 0; i < 20000; i++) {
          g.relogio.avancar(1000 / 60, { desenhar: false });
          const m = g.mundo;
          if (i < 1200 || m.partida?.estado !== 'jogo' || (m.parada && !m.parada.rolou) || m.posse == null) continue;
          const c = m.jogadores.find(x => x.id === m.posse);
          if (!c || c.time !== 1 || c.posicao === 'GOL' || Math.abs(c.x) > 40 || Math.abs(c.z) > 26) continue;
          const b = m.bola.p, vc = Math.hypot(c.vx, c.vz) || 1, fx = c.vx / vc, fz = c.vz / vc;
          let eu = null, dm = Infinity;
          for (const o of m.jogadores) if (o.time === 0 && o.posicao !== 'GOL') { const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < dm) { dm = d; eu = o; } }
          const px = b.x + fx * 3.0, pz = b.z + fz * 3.0, rx = b.x - px, rz = b.z - pz, rl = Math.hypot(rx, rz) || 1;
          teleportar(eu, px, pz, Math.atan2(rz, rx));
          eu.vx = 4.5 * rx / rl; eu.vz = 4.5 * rz / rl;
          assumirControle(m, 0, eu);
          if (forcado) g.estadio.fisico.forcar({ [eu.id]: forcado });
          g.forcarEntrada({ x: rx / rl, z: rz / rl, botoes: BOTAO.CARRINHO });
          g.relogio.avancar(1000 / 60, { desenhar: false });
          g.forcarEntrada({ x: rx / rl, z: rz / rl, botoes: 0 });
          if (!eu.carrinho) return { erro: 'o carrinho não saiu', tick: m.tick };
          return { id: eu.id, tick: m.tick };
        }
        return { erro: 'ninguém conduzindo' };
      }, fisico ? { altura: 1.98, imc: 25 } : null);
      if (r.erro) throw new Error(r.erro);
      info = r;
      // três instantes: 0,1 s depois do aperto (descendo), 0,25 s (deslizando) e o toque na bola (ou 0,6 s)
      for (const [k, toque] of [[6, false], [15, false], [36, true]]) {
        const t = await pg.evaluate(([id, k, toque]) => {
          const g = window.__golaco, m = g.mundo, j = m.jogadores.find(x => x.id === id);
          for (let n = 0; n < k; n++) {
            if (toque && j.carrinho && j.carrinho.bola >= 0) break;
            g.relogio.avancar(1000 / 60, { desenhar: false });
          }
          g.relogio.avancar(0.01);
          const b = m.bola.p, cx = j.x * 0.6 + b.x * 0.4, cz = j.z * 0.6 + b.z * 0.4, a = j.rumo + Math.PI / 2, d = 4.6;
          g.cameraLivre({ de: [cx + Math.cos(a) * d, 1.3, cz + Math.sin(a) * d], para: [cx, 0.7, cz], fov: 34 });
          g.desenhar();
          return m.tick;
        }, [r.id, k - (k === 6 ? 0 : k === 15 ? 6 : 15), toque]);
        void t;
        linhas[fisico ? 'depois' : 'antes'].push({ b: await foto(pg, { x: 240, y: 110, width: 800, height: 500 }), w: 800, h: 500 });
      }
    } finally { await nav.navegador.close(); }
  }
  guardar(corpo, 'carrinho', linhas);
  await montar(`carrinho-${corpo}`, `${corpo === 'humano' ? 'corpo humano' : 'manequim'} · o carrinho do controlado (jogador ${info.id}; depois com 1,98 m e IMC 25): descendo ele ainda é o alto; deitado o corpo volta ao de hoje e a perna fica na do jogo`, linhas, ['0,1 s', '0,25 s', 'o toque'], 520);
}

for (const corpo of CORPOS) for (const assunto of SO) {
  const t0 = Date.now();
  try {
    if (assunto === 'fila') await fila(corpo, false);
    else if (assunto === 'extremos') await fila(corpo, true);
    else if (assunto === 'cabeceio') await cabeceio(corpo);
    else if (assunto === 'carrinho') await carrinho(corpo);
  } catch (e) { falhas++; console.log(`FALHA ${corpo}-${assunto}: ${e.message}`); }
  console.log(`      ${corpo}-${assunto} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
await srv.fechar();
console.log(falhas ? `\nprints-fisico: ${falhas} com problema` : '\nprints-fisico: todos OK');
process.exit(falhas ? 1 : 0);
