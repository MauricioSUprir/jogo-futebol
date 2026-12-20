// A MARCA DO TOTAL MATCH em WebP (navegador; item 136, "Depende do dono" 44 T2; contrato "Ponte com o Total Match", parte "A marca
// do TM em WebP"): o logo (114 → 32 KB) e o símbolo (21 → 7 KB) saem de tools/marca-tm-webp.py com o mesmo tamanho em px; os PNGs
// ficam de reserva. A marca tem de ficar IGUAL na tela:
//   M1 os arquivos: logo.webp e simbolo.webp com o tamanho em px dos PNGs e ≤ 35% do peso deles; decodificados pelo Chromium, o
//      alfa igual pixel a pixel e o RGB ≤ 3/255 sobre o preto do TM e sobre o branco (reprova na base: não há WebP);
//   M2 a tela, pelos pixels, nos lugares da marca no css/tm.css (o carregamento, o "Gire o celular", a abertura do pré-jogo, o placar e
//      o rótulo da escalação do pré-jogo), com as regras da própria página, em DPR 1 e 2 (PC 1280×720) e 3 (celular 844×390 com
//      toque): o print com o que a página escolheu × com o PNG forçado: ≤ 3/255 em cada canal (a mesma nitidez em cada densidade: o
//      mesmo tamanho em px) e a marca à vista; a página pediu logo.webp e simbolo.webp e nenhum PNG da marca (reprova na base);
//   M3 o 3D: o atlas do Estádio TM (o telão, o anel do teto, o teto, a praça e o totem: render/estadio-tm.js desenharAtlas) com a
//      marca do WebP × a do PNG: o alfa igual e o RGB ≤ 4/255 (≤ 0,01% dos texels acima de 3: a marca reamostrada no canvas) no que
//      vai à tela; o 3D recebeu o WebP;
//   M4 o quadro com o atlas de cada um (o buffer do WebGL, desenhado sem avançar nada), no telão e no anel do teto de um canto e no
//      aéreo (a marca do teto), de dia e de noite: ≤ 0,5% dos pixels da marca acima de 3/255 além do ruído de dois quadros iguais (o
//      máximo só informado: nas bordas do teto, o alphaTest e o mipmap em alfa direto pegam o arredondamento do canvas pré-multiplicado
//      nos texels de alfa baixo — ~20 px de 921 mil no aéreo); o controle (o atlas sem a marca) muda ≥ 500 px — a marca está no quadro;
//   M5 a reserva: com o WebP bloqueado na rede, o 3D recebe o PNG (render/identidade-pagina.js carregarMarca);
//   M6 nenhum erro no console (fora do M5, que bloqueia de propósito).
//   node tools/teste-marca-tm.mjs [--raiz <pasta do jogo>]
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { PED_A } from './lib/pedidos-tm.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const raiz = path.resolve(arg('--raiz', RAIZ));
const res = [];
const meta = (nome, medido, alvo, ok) => { res.push({ nome, medido, alvo, ok: !!ok }); console.log(`${ok ? 'PASSOU  ' : 'REPROVOU'}  ${nome}\n          ${medido}  (alvo: ${alvo})`); };
// as réguas: o arquivo e a tela (o CSS desenha a imagem como ela é) ≤ 3/255 — os ±2 do arquivo + 1 do arredondamento do desenho;
// o atlas (a marca reamostrada no canvas e de volta sem a pré-multiplicação) ≤ 4 em ≤ 0,01% dos texels; o quadro 3D aceso (a luz do
// LED à noite multiplica a cor da textura e as bordas do alphaTest pegam o arredondamento do canvas) em ≤ 0,5% dos pixels da marca
// acima de 3 — nenhum dos três muda o alfa (o mesmo recorte)
const MAX = 3, MAX_ATLAS = 4, FRACAO_QUADRO = 0.005;
const PED = { ...PED_A, id: 'tMarca' };
const Q = '?tm=tMarca&prejogo=0&prepartida=0&q=media&replay=0&comemoracao=0&cenas=0&semente=7&hora=dia';
const MARCA = /^assets\/tm\/(logo|simbolo)\.(png|webp)$/;
const peso = f => { try { return fs.statSync(path.join(raiz, f)).size; } catch (_) { return null; } };

const srv = await servidor(0, raiz);
const erros = [];
async function pagina(disp, opc = {}) {
  const ab = await abrir(disp);
  await ab.contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (_) { /* */ } }, ['tm3d:pedido:tMarca', JSON.stringify(PED)]);
  if (opc.semWebp) await ab.contexto.route(/\.webp(\?|$)/, r => r.abort());
  const marca = [];
  ab.pagina.on('request', r => { const u = r.url(); if (!u.startsWith(srv.url)) return; const k = u.slice(srv.url.length).split('?')[0]; if (MARCA.test(k)) marca.push(k); });
  ab.pagina.on('response', r => { if (r.status() >= 400) ab.erros.push(`${r.status()} ${r.url().replace(srv.url, '')}`); });
  await ab.pagina.goto(srv.url + Q, { waitUntil: 'load' });
  await ab.pagina.waitForFunction(() => window.__golaco?.pronto, null, { timeout: 240000 });
  return { ...ab, marca, fechar: async () => { if (!opc.semWebp) erros.push(...ab.erros); await ab.navegador.close(); } };
}

/** Dois PNG (prints) comparados num canvas: a maior diferença de canal, os pixels com mais de MAX e o tamanho. */
async function comparar(contexto, a, b) {
  const aux = await contexto.newPage();
  try {
    await aux.setContent('<canvas id="c"></canvas>');
    return await aux.evaluate(async ({ a, b, MAX }) => {
      const ler = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; };
      const [ia, ib] = [await ler(a), await ler(b)];
      const c = document.getElementById('c'); c.width = ia.width; c.height = ia.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      const px = i => { g.clearRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
      const da = px(ia), db = px(ib);
      let max = 0, acima = 0, verde = 0;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        if (d > max) max = d;
        if (d > MAX) acima++;
        if (da[i + 1] > 140 && da[i] < 90) verde++;   // o verde do "M" à vista
      }
      return { max, acima, verde, w: ia.width, h: ia.height, iguais: ia.width === ib.width && ia.height === ib.height };
    }, { a: a.toString('base64'), b: b.toString('base64'), MAX });
  } finally { await aux.close(); }
}

// os lugares da marca no css/tm.css, com as classes da página (as regras dela; o tamanho de cada um como no maior caso)
const SONDA = `<div id="sonda-marca" style="position:fixed;left:0;top:0;z-index:2147483647;background:#050807;padding:6px;display:flex;flex-wrap:wrap;
  gap:6px;align-items:center;width:max-content;max-width:100vw;pointer-events:none">
  <div class="carregando-marca" style="width:230px;flex:none"></div>
  <div class="pj-ab-marca" style="width:190px;flex:none"></div>
  <div class="girar" style="position:static;inset:auto;display:flex;width:150px;height:120px;padding:0;z-index:auto;flex:none"></div>
  <div class="placar-marca" style="display:block;height:30px;flex:none"></div>
  <div class="pj-esc-rotulo" style="display:flex;align-items:center;height:16px;flex:none"></div>
</div>`;
const LER_IMGS = async urls => { for (const u of urls) { const i = new Image(); i.src = u; try { await i.decode(); } catch (_) { /* a reserva */ } } await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); };

try {
  // ---------------------------------------------------------------- M2 (e o M1, o M3 e o M4 na 1ª página)
  const DISPS = [['PC 1280×720 DPR 1', { largura: 1280, altura: 720, dpr: 1 }], ['PC 1280×720 DPR 2', { largura: 1280, altura: 720, dpr: 2 }],
    ['celular 844×390 DPR 3', { largura: 844, altura: 390, dpr: 3, toque: true }]];
  const m2 = [];
  for (let k = 0; k < DISPS.length; k++) {
    const [nome, d] = DISPS[k];
    const P = await pagina(d);
    try {
      const pedidos = [...P.marca];
      const pg = P.pagina;
      // o jogo parado (o relógio manual: nada desenha embaixo da sonda) e o ruído de dois prints iguais
      await pg.evaluate(html => { window.__golaco.relogio.usarManual(true); document.body.insertAdjacentHTML('beforeend', html); }, SONDA);
      await pg.evaluate(LER_IMGS, ['assets/tm/logo.webp', 'assets/tm/simbolo.webp']);
      const a = await pg.locator('#sonda-marca').screenshot(), a2 = await pg.locator('#sonda-marca').screenshot();
      // o PNG forçado pela mesma variável (o estilo do <html> passa por cima do html.tm do css/tm.css)
      // (o endereço ABSOLUTO: o url() de uma variável é resolvido a partir da folha que a USA — o css/tm.css)
      await pg.evaluate(() => {
        const s = document.documentElement.style, u = f => `url('${new URL('assets/tm/' + f, location.href).href}')`;
        s.setProperty('--tm-logo', u('logo.png'));
        s.setProperty('--tm-simbolo', u('simbolo.png'));
      });
      await pg.evaluate(LER_IMGS, ['assets/tm/logo.png', 'assets/tm/simbolo.png']);
      const b = await pg.locator('#sonda-marca').screenshot();
      const c = await comparar(P.contexto, a, b), ruido = await comparar(P.contexto, a, a2);
      await pg.evaluate(() => { document.getElementById('sonda-marca')?.remove(); document.documentElement.style.removeProperty('--tm-logo'); document.documentElement.style.removeProperty('--tm-simbolo'); });
      m2.push({ nome, pedidos, c, ruido });
      if (k === 0) {
        // M1 os arquivos, decodificados pelo Chromium
        const m1 = await pg.evaluate(async () => {
          const ler = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
          const out = {};
          for (const n of ['logo', 'simbolo']) {
            try {
              const [p, w] = [await ler(`assets/tm/${n}.png`), await ler(`assets/tm/${n}.webp`)];
              const W = p.naturalWidth, H = p.naturalHeight;
              const c = document.createElement('canvas'); c.width = W; c.height = H;
              const g = c.getContext('2d', { willReadFrequently: true });
              const px = (img, fundo) => { g.clearRect(0, 0, W, H); if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, W, H); } g.drawImage(img, 0, 0); return g.getImageData(0, 0, W, H).data; };
              const a0 = px(p, null), a1 = px(w, null);
              let alfa = 0, rgb = 0;
              for (let i = 3; i < a0.length; i += 4) alfa = Math.max(alfa, Math.abs(a0[i] - a1[i]));
              for (const f of ['#050807', '#ffffff']) { const b0 = px(p, f), b1 = px(w, f); for (let i = 0; i < b0.length; i++) if ((i & 3) !== 3) rgb = Math.max(rgb, Math.abs(b0[i] - b1[i])); }
              out[n] = { png: `${W}×${H}`, webp: `${w.naturalWidth}×${w.naturalHeight}`, alfa, rgb };
            } catch (e) { out[n] = { erro: String(e) }; }
          }
          return out;
        });
        const txt1 = n => { const r = m1[n]; return r.erro ? `${n}: ${r.erro}` : `${n} ${(peso(`assets/tm/${n}.png`) / 1024).toFixed(1)} → ${((peso(`assets/tm/${n}.webp`) ?? NaN) / 1024).toFixed(1)} KB, ${r.png} → ${r.webp}, alfa ±${r.alfa}, RGB ±${r.rgb}`; };
        const ok1 = n => { const r = m1[n]; return !r.erro && r.png === r.webp && r.alfa === 0 && r.rgb <= MAX && peso(`assets/tm/${n}.webp`) <= peso(`assets/tm/${n}.png`) * 0.35; };
        meta('M1 os arquivos: o WebP da marca com o tamanho em px do PNG e ≤ 35% do peso; decodificado, o alfa igual e o RGB ≤ 3/255 (sobre o preto do TM e o branco)',
          `${txt1('logo')} · ${txt1('simbolo')}`, 'o mesmo px, ≤ 35%, alfa ±0, RGB ≤ 3', ok1('logo') && ok1('simbolo'));
        // M3 o atlas do Estádio TM com a marca do WebP × do PNG; M4 o quadro da TV, de dia e de noite
        const m34 = await pg.evaluate(async () => {
          const g = window.__golaco, id = g.identidade;
          const ler = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
          const logoW = id?.estadio?.logoImg ?? null, simbW = id?.estadio?.simboloImg ?? null;
          const srcs = { logo: logoW?.src?.split('/').pop() ?? null, simbolo: simbW?.src?.split('/').pop() ?? null };
          const [logoP, simbP] = [await ler('assets/tm/logo.png'), await ler('assets/tm/simbolo.png')];
          const m = await import(new URL('js/render/estadio-tm.js', location.href).href);
          const atlas = (logo, simb) => m.desenharAtlas({ ...id, estadio: { ...id.estadio, logoImg: logo, simboloImg: simb } });
          const dados = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
          const cW = atlas(logoW, simbW), cP = atlas(logoP, simbP);
          const dW = dados(cW), dP = dados(cP);
          // o que vai à GPU: o RGB de cada texel que o alphaTest 0,5 deixa (alfa ≥ 128) e o alfa; o pré-multiplicado, para conferir
          let pre = 0, alfa = 0, vis = 0, acima = 0, n = 0;
          for (let i = 0; i < dW.length; i += 4) {
            alfa = Math.max(alfa, Math.abs(dW[i + 3] - dP[i + 3]));
            for (let k = 0; k < 3; k++) {
              pre = Math.max(pre, Math.abs(dW[i + k] * dW[i + 3] - dP[i + k] * dP[i + 3]) / 255);
              if (dW[i + 3] >= 128) vis = Math.max(vis, Math.abs(dW[i + k] - dP[i + k]));
            }
            if (dW[i + 3] >= 128) { n++; if (Math.max(Math.abs(dW[i] - dP[i]), Math.abs(dW[i + 1] - dP[i + 1]), Math.abs(dW[i + 2] - dP[i + 2])) > 3) acima++; }
          }
          const tig = g.estadio.torcidaObj?.mesh?.parent?.getObjectByName('tigela'), tex = tig?.userData?.tm?.atlas ?? null;
          return { srcs, atlas: { pre: Math.round(pre * 10) / 10, vis, acima, n, alfa, w: cW.width, h: cW.height }, tex: !!tex };
        });
        meta('M3 o 3D: o Estádio TM recebeu a marca em WebP e o atlas dele (o telão, o anel do teto, o teto, a praça e o totem) com o WebP × com o PNG: o alfa igual e ≤ 4/255 (≤ 0,01% acima de 3) no que vai à tela (alfa ≥ 128: o alphaTest 0,5)',
          `o 3D com ${m34.srcs.logo} e ${m34.srcs.simbolo}; atlas ${m34.atlas.w}×${m34.atlas.h}: alfa ±${m34.atlas.alfa}, RGB ±${m34.atlas.vis} (${m34.atlas.acima} de ${m34.atlas.n} texels > 3; pré-multiplicado ±${m34.atlas.pre}: as bordas reamostradas, abaixo do alphaTest)`,
          `logo.webp e simbolo.webp; alfa ±0, RGB ≤ ${MAX_ATLAS} em ≤ 0,01% acima de ${MAX}`, m34.srcs.logo === 'logo.webp' && m34.srcs.simbolo === 'simbolo.webp'
            && m34.atlas.vis <= MAX_ATLAS && m34.atlas.acima <= m34.atlas.n * 1e-4 && m34.atlas.alfa === 0);
        // M4: o atlas da tigela trocado (a imagem da textura) e o quadro desenhado sem avançar nada (__golaco.desenhar, o relógio
        // manual parado) e lido no MESMO evaluate (o buffer do WebGL antes de ir à tela, como o sombraEstadio.lerPontos), numa câmera
        // no meio do campo olhando o telão e o anel do teto de um canto e numa aérea (a marca do teto); a textura relida depois da troca
        // da hora (a TV do jogo no tick 0 não mostra a marca: o controle sem ela não muda nada lá)
        const quadros = m34.tex ? await pg.evaluate(async ([MAX, CAMS]) => {
          const g = window.__golaco, id = g.identidade;
          const ler = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
          const m = await import(new URL('js/render/estadio-tm.js', location.href).href);
          const [logoP, simbP] = [await ler('assets/tm/logo.png'), await ler('assets/tm/simbolo.png')];
          const at = (logo, simb) => m.desenharAtlas({ ...id, estadio: { ...id.estadio, logoImg: logo, simboloImg: simb } });
          const imgs = { png: at(logoP, simbP), sem: at(null, null) };
          const gl = document.getElementById('tela').getContext('webgl2');
          const tigela = () => g.estadio.torcidaObj.mesh.parent.getObjectByName('tigela').userData.tm.atlas;
          g.relogio.usarManual(true);
          const quadro = q => {
            const tex = tigela();
            tex.image = imgs[q]; tex.needsUpdate = true;
            g.desenhar();
            const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4);
            gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
            return px;
          };
          const dif = (a, b) => {
            let max = 0, acima = 0;
            for (let i = 0; i < a.length; i += 4) {
              const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
              if (d > max) max = d;
              if (d > MAX) acima++;
            }
            return { max, acima };
          };
          const out = {};
          for (const hora of ['dia', 'noite']) {
            g.definirHora(hora);
            imgs.webp = tigela().image;
            for (const [nc, cam] of Object.entries(CAMS)) {
              g.cameraLivre(cam);
              quadro('webp');
              const a1 = quadro('webp'), b1 = quadro('png'), a2 = quadro('webp'), s1 = quadro('sem');
              out[`${hora} ${nc}`] = { ruido: dif(a1, a2), marca: dif(a1, b1), controle: dif(a1, s1) };
            }
            tigela().image = imgs.webp; tigela().needsUpdate = true;
          }
          g.cameraLivre(null);
          g.definirHora('dia');
          g.relogio.usarManual(false);
          return out;
        }, [MAX, { 'telão e anel': { de: [0, 8, 0], para: [70, 30, 50], fov: 50 }, 'aéreo (o teto)': { de: [0, 220, 140], para: [0, 0, 0], fov: 40 } }]) : {};
        const txt4 = k => { const q = quadros[k]; return `${k}: WebP × PNG ${q.marca.acima} px > ${MAX} (${(100 * q.marca.acima / Math.max(1, q.controle.acima)).toFixed(2)}% da marca; máx ±${q.marca.max}); o ruído ±${q.ruido.max}; sem a marca ${q.controle.acima} px > ${MAX}`; };
        const ok4 = k => { const q = quadros[k]; return q.marca.acima <= q.ruido.acima + q.controle.acima * FRACAO_QUADRO && q.controle.acima >= 500; };
        const ks = Object.keys(quadros);
        meta('M4 o quadro com o atlas da marca do WebP × do PNG (PC 1280×720; o telão e o anel do teto de um canto e o aéreo, com a marca do teto), de dia e de noite: ≤ 0,5% dos pixels da marca acima de 3/255, além do ruído de dois quadros iguais; sem a marca o quadro muda ≥ 500 px (ela está nele)',
          ks.map(txt4).join(' · ') || 'sem a tigela do TM', `≤ 0,5% da marca acima de ${MAX} (além do ruído); o controle ≥ 500 px`, ks.length === 4 && ks.every(ok4));
      }
    } finally { await P.fechar(); }
  }
  const txt2 = r => `${r.nome}: ${r.c.w}×${r.c.h} px, ±${r.c.max} (${r.c.acima} px > ${MAX}; o ruído ±${r.ruido.max}), a marca à vista ${r.c.verde} px verdes; pedidos ${[...new Set(r.pedidos)].map(p => p.split('/').pop()).join(', ') || 'nenhum'}`;
  const ok2 = r => r.c.iguais && r.c.max <= Math.max(MAX, r.ruido.max) && r.c.acima <= r.ruido.acima && r.c.verde >= 500 && r.pedidos.includes('assets/tm/logo.webp') && r.pedidos.includes('assets/tm/simbolo.webp') && !r.pedidos.some(p => p.endsWith('.png'));
  meta('M2 a tela pelos pixels: os lugares da marca no css/tm.css (o carregamento, o "Gire o celular", a abertura do pré-jogo, o placar, o rótulo da escalação) com o WebP × com o PNG, em DPR 1, 2 e 3: ≤ 3/255; a página pediu os WebP e nenhum PNG da marca',
    m2.map(txt2).join(' · '), `≤ ${MAX} em cada canal; logo.webp e simbolo.webp, 0 PNG`, m2.length === 3 && m2.every(ok2));

  // ---------------------------------------------------------------- M5 a reserva
  const R = await pagina({ largura: 1280, altura: 720 }, { semWebp: true });
  try {
    const r = await R.pagina.evaluate(() => { const e = window.__golaco.identidade?.estadio; const f = i => (i ? `${i.src.split('/').pop()} ${i.naturalWidth}×${i.naturalHeight}` : 'nenhuma'); return { logo: f(e?.logoImg), simbolo: f(e?.simboloImg) }; });
    meta('M5 a reserva: com o WebP bloqueado na rede, o 3D recebe o PNG da marca', `logo ${r.logo}; símbolo ${r.simbolo}`, 'logo.png 480×341 e simbolo.png 200×109',
      r.logo === 'logo.png 480×341' && r.simbolo === 'simbolo.png 200×109');
  } finally { await R.fechar(); }
  meta('M6 nenhum erro no console', erros.slice(0, 3).join(' | ') || '0', '0', erros.length === 0);
} catch (e) {
  meta('Execução', String(e?.stack ?? e).slice(0, 400), 'sem exceção', false);
} finally { await srv.fechar(); }

const falhas = res.filter(r => !r.ok);
console.log(`\n${res.length - falhas.length}/${res.length} metas`);
console.log(falhas.length ? `teste-marca-tm: REPROVOU (${falhas.length})` : 'teste-marca-tm: PASSOU');
process.exit(falhas.length ? 1 : 0);
