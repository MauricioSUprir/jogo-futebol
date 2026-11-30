// Folhas ANTES | DEPOIS do MOCAP da locomoção (Etapa 5.3; js/mocap.js): o mesmo jogador da partida IA × IA (a mesma semente e os
// mesmos passos nas duas páginas — o mocap é só desenho: a simulação é igual), correndo firme, em 8 quadros de UMA passada (um a
// cada 1/4 de passo pela fase do jogo), de LADO e de FRENTE; em cima a pose do jogo de antes (?mocap=0), embaixo com a camada.
// Uma folha por corpo (o manequim e o ?corpo=humano) e por marcha (o trote, 2,4–3,4 m/s, e a corrida, 5–6,5 m/s), com o relógio
// manual e sem o HUD.
//   node tools/prints-mocap.mjs <pasta> [--corpos manequim,humano] [--marchas trote,corrida] [--q alta] [--semente 7]
// Saída: <pasta>/mocap-<corpo>-<marcha>.png (4 linhas × 8 quadros) e os quadros soltos em <pasta>/<corpo>-<marcha>/.
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';

const args = process.argv.slice(2);
const saida = path.resolve(args[0] ?? 'prints-mocap');
const arg = (n, p) => (args.includes(n) ? args[args.indexOf(n) + 1] : p);
const CORPOS = arg('--corpos', 'manequim,humano').split(','), MARCHAS = arg('--marchas', 'trote,corrida').split(',');
const Q = arg('--q', 'alta'), SEMENTE = +arg('--semente', 7);
const FAIXA = { trote: [2.4, 3.4], corrida: [5.0, 6.5] };
const W = 1280, H = 720, CLIP = { w: 360, h: 600 };
fs.mkdirSync(saida, { recursive: true });

const srv = await servidor(0, RAIZ);
let falhas = 0;

/** Abre a partida IA × IA com o mocap ligado ou não e espera tudo o que vem sob demanda (o mocap junto). */
async function abrirJogo(corpo, mocap) {
  const nav = await abrir({ largura: W, altura: H, dpr: 1 });
  const url = `index.html?prints=1&demo=1&semente=${SEMENTE}&q=${Q}&hora=dia&replay=0&prejogo=0&comemoracao=0&substituicao=0&cenas=0` +
    `&mocap=${mocap ? 1 : 0}${corpo === 'humano' ? '&corpo=humano' : ''}`;
  await nav.pagina.goto(srv.url + url, { waitUntil: 'load' });
  await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.sobDemanda.ja(), null, { timeout: 240000, polling: 250 });
  if (corpo === 'humano') {
    await nav.pagina.waitForFunction(() => { const c = window.__golaco.estadio.corpo; return c && (c.pronto || c.erro) && (!c.cabelos || c.cabelos.pronto || c.cabelos.erro); },
      null, { timeout: 180000, polling: 250 }).catch(() => {});
  }
  await nav.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); document.documentElement.classList.add('sem-hud'); });
  return nav;
}

/**
 * Procura (sem desenhar) o 1º jogador de linha que corre firme na faixa por 80 passos seguidos (o corpo alinhado com a
 * velocidade, sem a bola); devolve {id, tick, fase, v} do COMEÇO da janela (a folha cabe nela: uma passada são 40–50 passos).
 */
async function procurar(pg, faixa) {
  return pg.evaluate(([lo, hi]) => {
    const g = window.__golaco, cont = new Map(), ini = new Map();
    for (let i = 0; i < 40000; i++) {
      g.relogio.avancar(1000 / 60, { desenhar: false });
      const m = g.mundo;
      if (m.partida?.estado !== 'jogo') { cont.clear(); continue; }
      for (const j of m.jogadores) {
        const v = Math.hypot(j.vx, j.vz);
        const al = Math.abs(Math.atan2(Math.sin(Math.atan2(j.vz, j.vx) - j.rumo), Math.cos(Math.atan2(j.vz, j.vx) - j.rumo)));
        const ok = j.posicao !== 'GOL' && m.posse !== j.id && v >= lo && v <= hi && al < 0.3;
        const n = ok ? (cont.get(j.id) ?? 0) + 1 : 0;
        cont.set(j.id, n);
        if (n === 1) ini.set(j.id, { id: j.id, tick: m.tick, fase: j.fase, v });
        if (n >= 80) return ini.get(j.id);
      }
    }
    return null;
  }, faixa);
}
/** Anda (sem desenhar) até o tick. */
async function ate(pg, tick) {
  await pg.evaluate(t => { const g = window.__golaco; while (g.mundo.tick < t) g.relogio.avancar(1000 / 60, { desenhar: false }); }, tick);
}

/** Avança até a fase do jogador passar de `alvo` (desenhando o último passo) e tira as duas fotos (de lado e de frente). */
async function quadro(pg, id, alvo) {
  const info = await pg.evaluate(([id, alvo]) => {
    const g = window.__golaco;
    for (let i = 0; i < 120; i++) {
      const j = g.mundo.jogadores.find(x => x.id === id);
      if (!j || j.fase >= alvo) break;
      g.relogio.avancar(1000 / 60, { desenhar: false });
    }
    g.relogio.avancar(1000 / 60);
    const j = g.mundo.jogadores.find(x => x.id === id);
    return j ? { x: j.x, z: j.z, rumo: j.rumo, v: Math.hypot(j.vx, j.vz), fase: j.fase, tick: g.mundo.tick } : null;
  }, [id, alvo]);
  if (!info) return null;
  const fotos = [];
  for (const vista of ['lado', 'frente']) {
    await pg.evaluate(([p, vista]) => {
      const g = window.__golaco, fx = Math.cos(p.rumo), fz = Math.sin(p.rumo);
      // de lado: da direita do corpo (R = (−sen h, cos h)); de frente: à frente dele, olhando de volta
      const dx = vista === 'lado' ? -fz : fx, dz = vista === 'lado' ? fx : fz, d = 4.6;
      g.cameraLivre({ de: [p.x + dx * d, 1.0, p.z + dz * d], para: [p.x, 0.92, p.z], fov: 28 });
      g.desenhar();
    }, [info, vista]);
    fotos.push(await pg.screenshot({ clip: { x: (W - CLIP.w) / 2, y: (H - CLIP.h) / 2, width: CLIP.w, height: CLIP.h }, timeout: 180000 }));
  }
  return { info, fotos };
}

async function folha(corpo, marcha) {
  const linhas = { antes: null, depois: null };
  // a janela: numa página à parte (sem o mocap; a simulação é a mesma nas três), e as duas páginas andam até o começo dela
  let alvo;
  {
    const nav = await abrirJogo('manequim', false);
    try { alvo = await procurar(nav.pagina, FAIXA[marcha]); } finally { await nav.navegador.close(); }
    if (!alvo) throw new Error(`ninguém correu firme na faixa ${FAIXA[marcha].join('–')} m/s`);
  }
  for (const mocap of [false, true]) {
    const nav = await abrirJogo(corpo, mocap);
    try {
      const pg = nav.pagina;
      await ate(pg, alvo.tick);
      const achou = await pg.evaluate(id => { const j = window.__golaco.mundo.jogadores.find(x => x.id === id); return j ? { fase: j.fase } : null; }, alvo.id);
      if (!achou || Math.abs(achou.fase - alvo.fase) > 1e-9) throw new Error('a página andou diferente da da procura');
      // a passada inteira: do próximo pouso do pé E (a fase par) por 8 quadros de 1/4 de passo
      const f0 = 2 * Math.ceil(achou.fase / 2);
      const qs = [];
      for (let k = 0; k < 8; k++) qs.push(await quadro(pg, alvo.id, f0 + k * 0.25));
      linhas[mocap ? 'depois' : 'antes'] = qs;
      for (const e of nav.erros) console.log('      erro no console:', e);
      if (nav.erros.length) falhas++;
    } finally {
      await nav.navegador.close();
    }
  }
  const pasta = path.join(saida, `${corpo}-${marcha}`);
  fs.mkdirSync(pasta, { recursive: true });
  for (const [k, qs] of Object.entries(linhas)) qs.forEach((q, i) => q && q.fotos.forEach((f, v) => fs.writeFileSync(path.join(pasta, `${k}-${v ? 'frente' : 'lado'}-${i + 1}.png`), f)));
  // a folha: 4 linhas (antes de lado, depois de lado, antes de frente, depois de frente) × 8 quadros, montada no navegador
  const lw = CLIP.w / 2, lh = CLIP.h / 2;
  const celula = (q, v, rot) => q ? `<div style="position:relative;width:${lw}px;height:${lh}px;overflow:hidden">
      <img src="data:image/png;base64,${q.fotos[v].toString('base64')}" style="width:${lw}px;height:${lh}px">
      <div style="position:absolute;left:3px;top:2px;background:#000a;padding:1px 4px;font-size:11px">${rot} · ${q.info.v.toFixed(1)} m/s</div></div>` : `<div></div>`;
  const linha = (nome, qs, v) => `<div style="writing-mode:vertical-rl;transform:rotate(180deg);text-align:center;font-size:13px">${nome}</div>` +
    qs.map((q, i) => celula(q, v, `${i + 1}/8`)).join('');
  const html = `<html><body style="margin:0;background:#111;color:#eee;font:13px sans-serif">
    <div style="padding:6px 8px">${corpo === 'humano' ? 'corpo humano' : 'manequim'} · ${marcha} · jogador ${alvo.id}, tick ${alvo.tick} · uma passada (do pouso do pé esquerdo), um quadro a cada 1/4 de passo</div>
    <div style="display:grid;grid-template-columns:22px repeat(8,${lw}px);gap:3px;padding:0 6px 6px">
      ${linha('antes — de lado', linhas.antes, 0)}${linha('depois — de lado', linhas.depois, 0)}
      ${linha('antes — de frente', linhas.antes, 1)}${linha('depois — de frente', linhas.depois, 1)}
    </div></body></html>`;
  const nav = await abrir({ largura: 22 + 8 * (lw + 3) + 20, altura: 4 * (lh + 3) + 40, dpr: 1 });
  try {
    await nav.pagina.setContent(html);
    const arq = path.join(saida, `mocap-${corpo}-${marcha}.png`);
    await nav.pagina.screenshot({ path: arq, fullPage: true, timeout: 180000 });
    console.log(`OK   ${path.relative(process.cwd(), arq)} (jogador ${alvo.id}, ${alvo.v.toFixed(2)} m/s no tick ${alvo.tick})`);
  } finally {
    await nav.navegador.close();
  }
}

for (const corpo of CORPOS) for (const marcha of MARCHAS) {
  const t0 = Date.now();
  try { await folha(corpo, marcha); } catch (e) { falhas++; console.log(`FALHA ${corpo}-${marcha}: ${e.message}`); }
  console.log(`      (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
await srv.fechar();
console.log(falhas ? `\nprints-mocap: ${falhas} com problema` : '\nprints-mocap: todos OK');
process.exit(falhas ? 1 : 0);
