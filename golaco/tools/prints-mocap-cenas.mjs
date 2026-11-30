// Folhas ANTES | DEPOIS da fase 3b do mocap (Etapa 5.3c e 5.3d; js/mocap.js camadaClipes e olharJogo): em cima a página com
// ?mocap=0 (o desenho de antes), embaixo com o mocap (a camada A, o olhar, a palma e os clipes das cenas); a mesma semente e os
// mesmos passos nas duas (o mocap é só desenho). O relógio manual, sem o HUD, a câmera livre na frente do ator:
//   olhar        — a partida IA × IA: um jogador sem a bola com ela de lado (a cabeça vira para a bola sobre o pescoço);
//   tecnico      — o treinador da casa batendo palmas ou no "o que foi?" (as mãos dos clipes);
//   comemoracao  — o gol roteirizado: um do resto do time que parou comemorando (a cadeia de festas no lugar do punho no ar);
//   substituicao — quem entra esperando (o parado) e quem sai batendo palmas para a torcida.
// Uma folha por cena e por corpo (o manequim e o ?corpo=humano).
//   node tools/prints-mocap-cenas.mjs <pasta> [--corpos manequim,humano] [--cenas olhar,tecnico,comemoracao,substituicao] [--q alta]
// Saída: <pasta>/<cena>-<corpo>.png (2 linhas × 6 quadros) e os quadros soltos em <pasta>/<cena>-<corpo>/.
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { golRoteirizado } from './lib/gol-roteirizado.mjs';

const args = process.argv.slice(2);
const saida = path.resolve(args[0] ?? 'prints-mocap-cenas');
const arg = (n, p) => (args.includes(n) ? args[args.indexOf(n) + 1] : p);
const CORPOS = arg('--corpos', 'manequim,humano').split(','), CENAS = arg('--cenas', 'olhar,tecnico,comemoracao,substituicao').split(',');
const Q = arg('--q', 'alta');
const W = 1280, H = 720, CLIP = { w: 420, h: 560 };
fs.mkdirSync(saida, { recursive: true });
const srv = await servidor(0, RAIZ);
let falhas = 0;

async function abrirJogo(corpo, mocap, extra) {
  const nav = await abrir({ largura: W, altura: H, dpr: 1 });
  const url = `index.html?prints=1&demo=1&q=${Q}&hora=dia&replay=0&prejogo=0&cenas=0&autorGol=0${extra}` +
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
 * A foto da frente do ator `id` pela pose DESENHADA dele (a cabeça e a linha dos ombros: a frente = a do peito desenhado), a d m,
 * 25° para a direita dele (o braço não tapa o tronco), olhando dy m abaixo da cabeça, com o fov.
 */
async function foto(pg, id, d = 2.6, fov = 26, dy = 0.35) {
  const ok = await pg.evaluate(([id, d, fov, dy]) => {
    const g = window.__golaco;
    g.desenhar();
    const P = g.estadio.cabelos.pose(id);
    if (!P) return false;
    let xx = P[24] - P[15], xz = P[26] - P[17];
    const l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const fx = xz, fz = -xx, a = 0.45, dx = fx * Math.cos(a) - fz * Math.sin(a), dz = fz * Math.cos(a) + fx * Math.sin(a);
    const hx = P[12], hy = P[13], hz = P[14];
    g.cameraLivre({ de: [hx + dx * d, hy + 0.05, hz + dz * d], para: [hx, hy - dy, hz], fov });
    g.desenhar();
    return true;
  }, [id, d, fov, dy]);
  if (!ok) return null;
  return pg.screenshot({ clip: { x: (W - CLIP.w) / 2, y: (H - CLIP.h) / 2, width: CLIP.w, height: CLIP.h }, timeout: 180000 });
}

// ------------------------------------------------------------------------------------------------ as cenas
const CENA = {
  /** A partida: o 1º jogador de linha sem a bola, parado ou andando, com a bola a 35–75° do rumo e a 6–25 m. */
  olhar: {
    extra: '&semente=7&comemoracao=0&substituicao=0',
    async preparar(pg, alvo) {
      return pg.evaluate(alvo => {
        const g = window.__golaco;
        const passo = () => g.relogio.avancar(1000 / 60, { desenhar: false });
        if (alvo) { while (g.mundo.tick < alvo.tick) passo(); return alvo; }
        for (let i = 0; i < 1200; i++) passo();
        for (let i = 0; i < 20000; i++) {
          passo();
          const m = g.mundo, b = m.bola.p;
          if (m.partida?.estado !== 'jogo') continue;
          for (const j of m.jogadores) {
            if (j.posicao === 'GOL' || m.posse === j.id || Math.hypot(j.vx, j.vz) > 2.2) continue;
            const d = Math.hypot(b.x - j.x, b.z - j.z), a = Math.abs(Math.atan2(Math.sin(Math.atan2(b.z - j.z, b.x - j.x) - j.rumo), Math.cos(Math.atan2(b.z - j.z, b.x - j.x) - j.rumo)));
            // (ninguém a < 4 m dele nem da câmera, 2,4 m à frente: o close sem outro corpo na frente)
            const cx = j.x + Math.cos(j.rumo) * 2.4, cz = j.z + Math.sin(j.rumo) * 2.4;
            const livre = m.jogadores.every(o => o === j || (Math.hypot(o.x - j.x, o.z - j.z) > 4 && Math.hypot(o.x - cx, o.z - cz) > 4));
            if (livre && d > 6 && d < 25 && a > 0.6 && a < 1.3) return { tick: m.tick, id: j.id };
          }
        }
        return null;
      }, alvo);
    },
    quadros: 6, cada: 12,
    ator: (pg, alvo) => ({ id: alvo.id }),
    camera: { d: 2.4, fov: 20, dy: 0.12 },
  },
  /** O treinador da casa nas palmas (o aplaude, variante 0) ou no "o que foi?" (o reclama, variante 0). */
  tecnico: {
    extra: '&semente=3&comemoracao=0&substituicao=0',
    async preparar(pg, alvo) {
      return pg.evaluate(alvo => {
        const g = window.__golaco;
        const passo = () => g.relogio.avancar(1000 / 60, { desenhar: false });
        if (alvo) { while (g.mundo.tick < alvo.tick) passo(); return alvo; }
        for (let i = 0; i < 40000; i++) {
          passo();
          const L = g.estadio.tecnicos?.lista ?? [];
          for (const t of L) if ((t.estado === 'aplaude' || t.estado === 'reclama') && t.variante === 0) return { tick: g.mundo.tick, id: t.id, estado: t.estado };
        }
        return null;
      }, alvo);
    },
    quadros: 6, cada: 10,
    ator: (pg, alvo) => ({ id: alvo.id }),
    camera: { d: 2.8, fov: 28, dy: 0.45 },
  },
  /** O gol roteirizado e, na comemoração, um do resto do time (o mais perto da câmera de TV) a partir de 1,8 s. */
  comemoracao: {
    extra: '&semente=5&comemoracao=1&substituicao=0',
    async preparar(pg) {
      const r = await golRoteirizado(pg, { semente: 5, time: 0 });
      if (!r.ok) return null;
      return pg.evaluate(() => {
        const g = window.__golaco;
        // (a festa capturada é de quem PAROU ou anda: o 1º do resto do time abaixo de 1 m/s depois de 1,8 s; trotando fica o punho)
        const parado = () => (g.comemoracao.atores() || []).filter(a => a.papel === 'resto' && !a.goleiro && a.v < 1).sort((a, b) => b.z - a.z);
        // (sem desenhar até a hora: a cena acaba antes de 2000 passos e o laço para com ela)
        let viu = false;
        for (let i = 0; i < 2000 && !(g.comemoracao.ativa && g.comemoracao.estado.t >= 1.8 && parado().length); i++) {
          if (g.comemoracao.ativa) viu = true; else if (viu) break;
          g.relogio.avancar(1000 / 60, { desenhar: false });
        }
        if (!g.comemoracao.ativa) return null;
        const at = parado();
        return at.length ? { id: at[0].id, t: g.comemoracao.estado.t } : null;
      });
    },
    quadros: 6, cada: 20,
    ator: (pg, alvo) => ({ id: alvo.id }),
    camera: { d: 3.2, fov: 30, dy: 0.5 },
  },
  /** A troca na lateral: quem entra esperando com o parado (3 quadros) e quem sai batendo palmas (3 quadros). */
  substituicao: {
    extra: '&semente=7&comemoracao=0&substituicao=1',
    async preparar(pg) {
      return pg.evaluate(() => {
        const g = window.__golaco;
        g.reiniciar({ modo: 'partida', semente: 7 });
        for (let i = 0; i < 240; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
        g.substituicaoDeTeste({ parada: 'lateral' });
        for (let i = 0; i < 600 && !g.cenaSubst.ativo; i++) g.relogio.avancar(1000 / 60);
        if (!g.cenaSubst.ativo) return null;
        const p = g.cenaSubst.estado.pares[0];
        return { entra: p.entra, sai: p.sai };
      });
    },
    quadros: 6,
    async passo(pg, alvo, k) {
      // os 3 primeiros: quem entra esperando (a fase 'espera'); os 3 últimos: quem sai depois de cruzar a linha
      return pg.evaluate(([alvo, k]) => {
        const g = window.__golaco, quer = k < 3 ? alvo.entra : alvo.sai;
        const ok = () => { const a = g.cenaSubst.atores()?.find(x => x.id === quer); return a && (k < 3 ? a.fase === 'espera' : a.cruzou >= 0); };
        for (let i = 0; i < 900 && g.cenaSubst.ativo && !ok(); i++) g.relogio.avancar(1000 / 60);
        for (let i = 0; i < (k % 3 === 0 ? 30 : 24); i++) g.relogio.avancar(1000 / 60);
        const a = g.cenaSubst.atores()?.find(x => x.id === quer);
        return a ? { id: quer, rot: k < 3 ? 'entra' : 'sai' } : null;
      }, [alvo, k]);
    },
    camera: { d: 3.2, fov: 30, dy: 0.5 },
  },
};

async function folha(cena, corpo) {
  const C = CENA[cena], linhas = {};
  let alvo = null;
  for (const mocap of [false, true]) {
    const nav = await abrirJogo(corpo, mocap, C.extra);
    try {
      const pg = nav.pagina;
      alvo = C.preparar.length > 1 && alvo ? await C.preparar(pg, alvo) : await C.preparar(pg, null);
      if (!alvo) throw new Error('o lance não apareceu');
      const qs = [];
      for (let k = 0; k < C.quadros; k++) {
        let p;
        if (C.passo) p = await C.passo(pg, alvo, k);
        else {
          // (a comemoração e as cenas andam no laço do desenho: os quadros desenhados)
          if (k) await pg.evaluate(n => { for (let i = 0; i < n; i++) window.__golaco.relogio.avancar(1000 / 60); }, C.cada);
          p = await C.ator(pg, alvo);
        }
        if (!p) { qs.push(null); continue; }
        const img = await foto(pg, p.id, C.camera.d, C.camera.fov, C.camera.dy);
        qs.push(img ? { img, rot: p.rot ?? `${k + 1}/${C.quadros}` } : null);
      }
      linhas[mocap ? 'depois' : 'antes'] = qs;
      for (const e of nav.erros) console.log('      erro no console:', e);
      if (nav.erros.length) falhas++;
    } finally {
      await nav.navegador.close();
    }
  }
  const pasta = path.join(saida, `${cena}-${corpo}`);
  fs.mkdirSync(pasta, { recursive: true });
  for (const [k, qs] of Object.entries(linhas)) qs.forEach((q, i) => q && fs.writeFileSync(path.join(pasta, `${k}-${i + 1}.png`), q.img));
  const lw = Math.round(CLIP.w / 2), lh = Math.round(CLIP.h / 2);
  const celula = q => q ? `<div style="position:relative;width:${lw}px;height:${lh}px;overflow:hidden">
      <img src="data:image/png;base64,${q.img.toString('base64')}" style="width:${lw}px;height:${lh}px">
      <div style="position:absolute;left:3px;top:2px;background:#000a;padding:1px 4px;font-size:11px">${q.rot}</div></div>` : '<div></div>';
  const linha = (nome, qs) => `<div style="writing-mode:vertical-rl;transform:rotate(180deg);text-align:center;font-size:13px">${nome}</div>` + qs.map(celula).join('');
  const titulo = { olhar: 'o olhar para a bola (a cabeça sobre o pescoço)', tecnico: 'o treinador: as mãos dos clipes', comemoracao: 'a comemoração: a festa do resto do time', substituicao: 'a substituição: quem entra (o parado) e quem sai (as palmas)' }[cena];
  const html = `<html><body style="margin:0;background:#111;color:#eee;font:13px sans-serif">
    <div style="padding:6px 8px">${corpo === 'humano' ? 'corpo humano' : 'manequim'} · ${titulo} · ${JSON.stringify(alvo)}</div>
    <div style="display:grid;grid-template-columns:22px repeat(${C.quadros},${lw}px);gap:3px;padding:0 6px 6px">
      ${linha('antes (?mocap=0)', linhas.antes)}${linha('depois', linhas.depois)}
    </div></body></html>`;
  const nav = await abrir({ largura: 22 + C.quadros * (lw + 3) + 20, altura: 2 * (lh + 3) + 40, dpr: 1 });
  try {
    await nav.pagina.setContent(html);
    const arq = path.join(saida, `${cena}-${corpo}.png`);
    await nav.pagina.screenshot({ path: arq, fullPage: true, timeout: 180000 });
    console.log(`OK   ${arq}`);
  } finally {
    await nav.navegador.close();
  }
}

for (const cena of CENAS) for (const corpo of CORPOS) {
  const t0 = Date.now();
  try { await folha(cena, corpo); } catch (e) { falhas++; console.log(`FALHA ${cena}-${corpo}: ${e.message}`); }
  console.log(`      (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
await srv.fechar();
console.log(falhas ? `\nprints-mocap-cenas: ${falhas} com problema` : '\nprints-mocap-cenas: todos OK');
process.exit(falhas ? 1 : 0);
