// As fotos de VERDADE do TM com o quadro do rosto (item 112), para os testes de tela (teste-comemoracao-tela J, teste-prepartida-tela
// E22e): o pedido com a foto de cada jogador no caminho do TM ("<origem>/__tm/assets/jogadores/<liga>-<clube>__<jogador>.jpg" — a
// página só olha o "/assets/jogadores/<chave>.jpg"), a rota que serve os JPGs de legacy-total-match/assets/jogadores e a régua
// INDEPENDENTE da página: o quadro decodificado aqui do índice (assets/tm/fotos-quadro/<liga>.json) e as propriedades medidas nas
// caixas da tela — a foto cobre o quadro, o queixo no alvo (ou a foto presa pela borda de baixo), o rosto na largura (ou a foto no
// menor tamanho que cobre), o rosto no meio (ou presa pelo lado).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// o índice e as fotos DESTA árvore (com --raiz <a base>, a página é a da base e a régua é a mesma)
const JOGO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * fotosReais(origem): {comFotos(ped, opc), rota(contexto, contador), quadroDe(url), n} — as fotos do Brasileirão (liga 'br')
 * com o quadro "típico" (o queixo a 0,55–0,75 da foto e o rosto a 0,25–0,40: o alvo alcançável sem as bordas — a régua estrita);
 * opc.sem = os 'home:i'/'away:i' sem foto.
 */
export function fotosReais(origem, liga = 'br') {
  const pastaF = path.resolve(JOGO, '../legacy-total-match/assets/jogadores');
  const arqQ = path.resolve(JOGO, `assets/tm/fotos-quadro/${liga}.json`);
  const ix = fs.existsSync(arqQ) ? JSON.parse(fs.readFileSync(arqQ, 'utf8')) : { clubes: {} };
  const dec = s => ({ x: parseInt(s.slice(0, 2), 16) / 255, q: parseInt(s.slice(2, 4), 16) / 255, w: parseInt(s.slice(4, 6), 16) / 255 });
  const lista = [];
  for (const [cl, js] of Object.entries(ix.clubes ?? {})) for (const [jg, v] of Object.entries(js)) {
    const arq = `${liga}-${cl}__${jg}.jpg`, qd = dec(v);
    if (qd.q >= 0.55 && qd.q <= 0.75 && qd.w >= 0.25 && qd.w <= 0.40 && fs.existsSync(path.join(pastaF, arq))) lista.push(arq);
  }
  lista.sort();
  const url = arq => `${origem}/__tm/assets/jogadores/${arq}`;
  const quadros = new Map(lista.map(a => [url(a), (() => { const k = a.slice(0, -4), i = k.indexOf('__'); return dec(ix.clubes[k.slice(liga.length + 1, i)][k.slice(i + 2)]); })()]));
  return {
    n: lista.length,
    comFotos(ped, opc = {}) {
      const c = structuredClone(ped), sem = new Set(opc.sem ?? []);
      let k = 0;
      for (const lado of ['home', 'away']) c[lado].players.forEach((p, i) => { if (!sem.has(`${lado}:${i}`) && lista.length) p.foto = url(lista[(k++ * 7) % lista.length]); });
      c.edicao = 'pro';
      return c;
    },
    async rota(contexto, cont = {}) {
      await contexto.route('**/__tm/assets/jogadores/**', r => {
        cont.pedidos = (cont.pedidos ?? 0) + 1;
        const arq = path.join(pastaF, path.basename(new URL(r.request().url()).pathname));
        return fs.existsSync(arq) ? r.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.readFileSync(arq) }) : r.fulfill({ status: 404, body: '' });
      });
    },
    quadroDe: u => quadros.get(u) ?? null,
  };
}

/**
 * A régua da foto enquadrada: r = a caixa da <img> no quadro em frações dele ({l, t, lw, lh}), px = {w, h} do quadro em px, qd = o
 * quadro do rosto. {ok, texto, queixo, largura}: cobre o quadro (± 1 px), o queixo a 0,69–0,75 da altura (ou a foto presa pela borda
 * de baixo), o rosto a 0,38–0,52 da largura (ou a foto no menor tamanho que cobre), o centro do rosto a ± 0,03 do meio (ou presa pelo
 * lado).
 */
export function reguaQuadro(r, px, qd) {
  if (!r || !qd) return { ok: false, texto: 'sem a caixa ou o quadro' };
  const tol = 1 / Math.max(1, Math.min(px.w, px.h));
  const cobre = r.l <= tol && r.t <= tol && r.l + r.lw >= 1 - tol && r.t + r.lh >= 1 - tol;
  const queixo = r.t + qd.q * r.lh, largura = qd.w * r.lw, cx = r.l + qd.x * r.lw;
  const presaBaixo = Math.abs(r.t + r.lh - 1) <= tol, presaLado = Math.abs(r.l) <= tol || Math.abs(r.l + r.lw - 1) <= tol;
  const cobreMin = Math.abs(r.lw * px.w - Math.max(px.w, px.h)) <= 1.5 || Math.abs(r.lh * px.h - Math.max(px.w, px.h)) <= 1.5;
  const okQ = (queixo >= 0.69 && queixo <= 0.75) || (queixo > 0.75 && presaBaixo);
  const okL = (largura >= 0.38 && largura <= 0.52) || (largura > 0.52 && cobreMin);
  const okC = Math.abs(cx - 0.5) <= 0.03 || presaLado;
  return { ok: cobre && okQ && okL && okC, queixo, largura, texto: `queixo ${queixo.toFixed(3)}, rosto ${largura.toFixed(3)}, centro ${cx.toFixed(3)}${cobre ? '' : ', NÃO COBRE'}` };
}
