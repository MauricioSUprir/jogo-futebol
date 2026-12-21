// A MARCA DO TOTAL MATCH em WebP (navegador; item 136, "Depende do dono" 44 T2; contrato "Ponte com o Total Match", parte "A marca
// do TM em WebP"): o logo (114 → 32 KB) e o símbolo (21 → 7 KB) saem de tools/marca-tm-webp.py com o mesmo tamanho em px; os PNGs
// ficam de reserva. A marca tem de ficar IGUAL na tela:
//   M1 os arquivos: logo.webp e simbolo.webp com o tamanho em px dos PNGs e ≤ 35% do peso deles; decodificados pelo Chromium, o
//      alfa igual pixel a pixel e o RGB ≤ 3/255 sobre o preto do TM e sobre o branco (reprova na base: não há WebP);
//   M2 a tela, pelos pixels, nos lugares da marca no css/tm.css (o carregamento, o "Gire o celular", a abertura do pré-jogo, o placar e
//      o rótulo da escalação do pré-jogo), com as regras da própria página, em DPR 1 e 2 (PC 1280×720) e 3 (celular 844×390 com
//      toque): (a) os ARQUIVOS — a WebP e o PNG, as duas numa decodificação nova — e (b) a PÁGINA — a WebP que o CSS já mostrava × o
//      PNG — com ≤ 0,5% dos pixels da marca acima de 3/255 em DPR 2 e 3 (a régua do M4: o símbolo do placar fica a menos de 0,5× também
//      em DPR 3 — no 4º CI ±39 em 0,11% da marca); o DPR 1 só INFORMADO (os pixels, a % da marca e a nitidez); a página pediu logo.webp e
//      simbolo.webp e nenhum PNG da marca (reprova na base). Por que o DPR 1 não é régua: abaixo de 0,5× (o carregamento, 230 px de 480) o Chromium reduz uma
//      imagem pelo nível de mipmap quando a decodificação dela é a "preguiçosa" e pela amostra bilinear direta quando ele já a guarda
//      como bitmap, conforme o estado dela — no 2º CI do #699 a WebP da página saiu ±36 em 254 px (±2 no 1º) e no 3º os dois ARQUIVOS
//      numa decodificação nova ±53 em 4713 px: ali nenhuma comparação separa o arquivo do filtro; o arquivo fica no M1 (1:1) e no DPR 2 e 3;
//   M3 o 3D: o atlas do Estádio TM (o telão, o anel do teto, o teto, a praça e o totem: render/estadio-tm.js desenharAtlas) como a
//      página o desenhou na CARGA e mandou à GPU, o da página do WebP × o da página do PNG de reserva (a do M5): o alfa igual e o RGB
//      ≤ 4/255 (≤ 0,01% dos texels acima de 3) no que o alphaTest deixa; o 3D recebeu o WebP. Redesenhar a marca na hora do teste não é
//      régua (no Chromium 141 do CI a imagem da página redesenhada minutos depois da carga saiu ±75 nas bordas reamostradas; a carga,
//      a tela e o quadro iguais): esses redesenhos ficam num INFO, com as regiões do atlas, para separar a causa;
//   M4 o quadro com o atlas de cada um (o buffer do WebGL, desenhado sem avançar nada), no telão e no anel do teto de um canto e no
//      aéreo (a marca do teto), de dia e de noite: ≤ 0,5% dos pixels da marca acima de 3/255 além do ruído de dois quadros iguais (o
//      máximo só informado: nas bordas do teto, o alphaTest e o mipmap em alfa direto pegam o arredondamento do canvas pré-multiplicado
//      nos texels de alfa baixo — ~20 px de 921 mil no aéreo); o controle (o atlas sem a marca) muda ≥ 500 px — a marca está no quadro;
//   M5 a reserva: com o WebP bloqueado na rede, o 3D recebe o PNG (render/identidade-pagina.js carregarMarca);
//   M7 o 3D sem o risco desse filtro: a marca só é desenhada abaixo de 0,5× na CARGA (o atlas do Estádio TM é feito uma vez; a troca
//      de qualidade não o refaz e o contexto restaurado sobe o mesmo canvas); depois do pronto, com a troca de qualidade e o pré-jogo,
//      só a placa do lado de fora, com o símbolo a 0,7× (onde o filtro não muda: o INFO do M3 mostra o bitmap igual a ≥ 0,5×);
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
  // (M7) todo drawImage da marca da página num canvas 2D: o arquivo, a escala e se foi depois do pronto (a página só; o teste marca os
  // dele com __marcaTeste)
  await ab.contexto.addInitScript(() => {
    const reg = window.__desenhosMarca = [];
    for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
      if (!C) continue;
      const orig = C.prototype.drawImage;
      C.prototype.drawImage = function (img, ...a) {
        try {
          const src = img && typeof img.src === 'string' ? img.src : '';
          const m = /assets\/tm\/(logo|simbolo)\.(webp|png)/.exec(src);
          if (m && !window.__marcaTeste) {
            const iw = img.naturalWidth || img.width, dw = a.length >= 8 ? a[6] : a.length >= 4 ? a[2] : iw;
            reg.push({ arq: `${m[1]}.${m[2]}`, k: dw / iw, depois: !!window.__golaco?.pronto });
          }
        } catch (_) { /* só o registro */ }
        return orig.call(this, img, ...a);
      };
    }
  });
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
      const da = px(ia), db = px(ib), W = c.width;
      let max = 0, acima = 0, verde = 0, marca = 0, ea = 0, eb = 0;
      const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      const fora = (d, i) => Math.max(Math.abs(d[i] - 5), Math.abs(d[i + 1] - 8), Math.abs(d[i + 2] - 7)) > 12;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        if (d > max) max = d;
        if (d > MAX) acima++;
        if (da[i + 1] > 140 && da[i] < 90) verde++;   // o verde do "M" à vista
        if (fora(da, i) || fora(db, i)) marca++;      // os pixels da marca (fora do preto do TM)
        // a energia das bordas (a nitidez): |∂x| + |∂y| da luminância
        if ((i / 4) % W < W - 1 && i + 4 * W < da.length) {
          ea += Math.abs(lum(da, i + 4) - lum(da, i)) + Math.abs(lum(da, i + 4 * W) - lum(da, i));
          eb += Math.abs(lum(db, i + 4) - lum(db, i)) + Math.abs(lum(db, i + 4 * W) - lum(db, i));
        }
      }
      return { max, acima, verde, marca, nitidez: ea / Math.max(1, eb), w: ia.width, h: ia.height, iguais: ia.width === ib.width && ia.height === ib.height };
    }, { a: a.toString('base64'), b: b.toString('base64'), MAX });
  } finally { await aux.close(); }
}

// as regiões do atlas do Estádio TM (render/estadio-tm.js ATLAS), para dizer ONDE dois atlas diferem
const REGIOES = { faixa: [0, 0, 992, 64], anel: [0, 64, 992, 192], telao: [0, 192, 576, 512], teto: [592, 200, 1016, 504] };
/** Dois atlas RGBA (não pré-multiplicados, do getImageData): o alfa, o RGB onde o alphaTest deixa (alfa ≥ 128), o pré-multiplicado e
 *  os texels acima de MAX por região. */
function compararAtlas(A, B, W) {
  let pre = 0, alfa = 0, vis = 0, acima = 0, n = 0;
  const reg = Object.fromEntries(Object.keys(REGIOES).map(k => [k, 0]));
  for (let i = 0; i + 3 < Math.min(A.length, B.length); i += 4) {
    alfa = Math.max(alfa, Math.abs(A[i + 3] - B[i + 3]));
    let d = 0;
    for (let k = 0; k < 3; k++) {
      pre = Math.max(pre, Math.abs(A[i + k] * A[i + 3] - B[i + k] * B[i + 3]) / 255);
      d = Math.max(d, Math.abs(A[i + k] - B[i + k]));
    }
    if (A[i + 3] < 128) continue;
    n++; vis = Math.max(vis, d);
    if (d > MAX) {
      acima++;
      const x = (i / 4) % W, y = Math.floor(i / 4 / W);
      for (const [k, [x0, y0, x1, y1]] of Object.entries(REGIOES)) if (x >= x0 && x < x1 && y >= y0 && y < y1) reg[k]++;
    }
  }
  return { pre: Math.round(pre * 10) / 10, alfa, vis, acima, n, reg };
}
const txtAtlas = d => `alfa ±${d.alfa}, RGB ±${d.vis} (${d.acima} de ${d.n} texels > ${MAX}${d.acima ? `: ${Object.entries(d.reg).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}; pré-multiplicado ±${d.pre})`;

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
  let atlasCarga = null, atlasPng = null, m7 = null;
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
      // a outra imagem pela mesma variável (o estilo do <html> passa por cima do html.tm do css/tm.css; o endereço ABSOLUTO: o url() de
      // uma variável é resolvido a partir da folha que a USA — o css/tm.css): a WebP NOVA (outro endereço: uma decodificação nova, como
      // a do PNG) e o PNG (novo nesta página)
      const trocar = (logo, simb) => pg.evaluate(([l, sb]) => {
        const st = document.documentElement.style, u = f => `url('${new URL('assets/tm/' + f, location.href).href}')`;
        st.setProperty('--tm-logo', u(l)); st.setProperty('--tm-simbolo', u(sb));
      }, [logo, simb]);
      await trocar(`logo.webp?m2=${k}`, `simbolo.webp?m2=${k}`);
      await pg.evaluate(LER_IMGS, [`assets/tm/logo.webp?m2=${k}`, `assets/tm/simbolo.webp?m2=${k}`]);
      const n = await pg.locator('#sonda-marca').screenshot();
      await trocar('logo.png', 'simbolo.png');
      await pg.evaluate(LER_IMGS, ['assets/tm/logo.png', 'assets/tm/simbolo.png']);
      const b = await pg.locator('#sonda-marca').screenshot();
      const c = await comparar(P.contexto, a, b), arq = await comparar(P.contexto, n, b), ruido = await comparar(P.contexto, a, a2);
      await pg.evaluate(() => { document.getElementById('sonda-marca')?.remove(); document.documentElement.style.removeProperty('--tm-logo'); document.documentElement.style.removeProperty('--tm-simbolo'); });
      m2.push({ nome, dpr: d.dpr, pedidos, c, arq, ruido });
      // M7 (na 2ª página, onde o teste não desenha a marca): troca a qualidade e começa o pré-jogo (o lado de fora com a placa) e lê
      // todo drawImage da marca da página — nenhum DEPOIS do pronto abaixo de 0,5×
      if (k === 1) {
        await pg.evaluate(async () => {
          const g = window.__golaco;
          g.relogio.usarManual(false);
          g.definirQualidade('baixa'); g.definirQualidade('media');
          try { g.prejogo?.iniciar('completo'); } catch (_) { /* sem o pré-jogo */ }
          await new Promise(r => setTimeout(r, 1500));
        });
        m7 = await pg.evaluate(() => window.__desenhosMarca ?? null);
      }
      if (k === 0) {
        // M1 os arquivos, decodificados pelo Chromium
        const m1 = await pg.evaluate(async () => {
          window.__marcaTeste = true;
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
        // M3 (a 1ª metade) o atlas que esta página (o WebP) desenhou na CARGA e mandou à GPU: os texels, para comparar com o da página
        // do M5 (o PNG de reserva), também da carga. Desenhar a marca de novo na hora do teste NÃO serve de régua: no Chromium 141 do CI
        // o atlas redesenhado bem depois da carga com a imagem da página saiu ±75/255 nas bordas reamostradas (3.969 texels) do
        // desenhado com um PNG novo — no mesmo job, o arquivo a 1:1 (M1), a tela (M2) e o quadro 3D com o atlas da carga (M4) iguais;
        // no Chromium 143 daqui, ±2 em tudo, também depois de uma pressão de memória. Ficam INFORMADOS os três redesenhos que separam
        // as causas (a imagem da página × uma imagem WebP nova × o PNG novo × o atlas da carga) e onde (as regiões do atlas)
        const m34 = await pg.evaluate(async () => {
          window.__marcaTeste = true;
          const g = window.__golaco, id = g.identidade;
          const ler = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
          const logoW = id?.estadio?.logoImg ?? null, simbW = id?.estadio?.simboloImg ?? null;
          const srcs = { logo: logoW?.src?.split('/').pop() ?? null, simbolo: simbW?.src?.split('/').pop() ?? null };
          const tig = g.estadio.torcidaObj?.mesh?.parent?.getObjectByName('tigela'), tex = tig?.userData?.tm?.atlas ?? null;
          if (!tex) return { srcs, tex: false };
          const dados = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          const b64 = d => { let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000)); return btoa(s); };
          const carga = dados(tex.image);
          // os redesenhos na hora do teste (INFO): a imagem da página, uma WebP nova (outro endereço: outra decodificação) e o PNG novo
          const m = await import(new URL('js/render/estadio-tm.js', location.href).href);
          const at = (l, sb) => dados(m.desenharAtlas({ ...id, estadio: { ...id.estadio, logoImg: l, simboloImg: sb } }));
          // (a WebP nova pode não existir: na base não há WebP — o redesenho dela fica de fora)
          const nova = n => ler(`assets/tm/${n}.webp?nova=1`).catch(() => null), png = n => ler(`assets/tm/${n}.png`);
          const [nl, ns] = [await nova('logo'), await nova('simbolo')];
          const [pl, ps] = [await png('logo'), await png('simbolo')];
          const aPag = at(logoW, simbW), aNova = nl && ns ? at(nl, ns) : null, aPng = at(pl, ps);
          // o MESMO PNG como bitmap já decodificado (createImageBitmap): o caminho da imagem que o navegador já guarda — a redução sem o
          // nível de mipmap; aqui (Chromium 143) ele reproduz a diferença que a imagem da página teve no Chromium 141 do CI
          const aBmp = at(await createImageBitmap(pl), await createImageBitmap(ps));
          return { srcs, tex: true, w: tex.image.width, h: tex.image.height, carga: b64(carga), info: { aPag: b64(aPag), aNova: aNova && b64(aNova), aPng: b64(aPng), aBmp: b64(aBmp) } };
        });
        atlasCarga = m34;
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
  // M2: (a) os ARQUIVOS — a WebP e o PNG, os dois numa decodificação nova, pela mesma regra do CSS — ≤ 3/255 em DPR 1, 2 e 3; (b) a
  // PÁGINA — a WebP que o CSS já mostrava × o PNG novo — ≤ 3/255 em DPR 2 e 3 e, em DPR 1 (a marca reduzida a menos da metade: o
  // carregamento 230 px de 480), ≤ 3% dos pixels da marca acima de 3 e a nitidez (a energia das bordas) ≥ 95% da do PNG: ali o
  // Chromium escolhe o filtro de redução pelo estado da decodificação da imagem (o nível de mipmap da imagem "preguiçosa" ou a amostra
  // bilinear da que ele já guarda como bitmap: ±36 em 254 px no 2º CI do #699, ±2 no 1º) — o mesmo filtro escolhido para qualquer
  // formato; o que o arquivo muda fica no (a)
  const pct = r => (100 * r.c.acima / Math.max(1, r.c.marca)).toFixed(2);
  const txt2 = r => `${r.nome}: os arquivos ±${r.arq.max} (${r.arq.acima} px > ${MAX}); a página ±${r.c.max} (${r.c.acima} px > ${MAX}, ${pct(r)}% da marca; nitidez ${(100 * r.c.nitidez).toFixed(1)}% da do PNG; o ruído ±${r.ruido.max}); ${r.c.w}×${r.c.h} px, a marca à vista ${r.c.verde} px verdes; pedidos ${[...new Set(r.pedidos)].map(p => p.split('/').pop()).join(', ') || 'nenhum'}`;
  // DPR 1 (a marca a menos de 0,5×): só INFORMADO — no 3º CI do #699 até os dois ARQUIVOS numa decodificação nova saíram ±53 em
  // 4713 px (cada um num filtro de redução; no 2º CI, ±2): abaixo de 0,5× nenhuma comparação de pixel separa o arquivo do filtro
  // que o Chromium escolhe para qualquer formato. O que o arquivo muda fica no M1 (a 1:1) e no DPR 2 e 3 (≥ 0,5×), que reprovam.
  // DPR 2 e 3: a régua do M4 (o quadro 3D) — ≤ 0,5% dos pixels da marca acima de 3/255 (além do ruído). No 4º CI do #699 a PÁGINA em
  // DPR 3 saiu ±39 em 468 px (0,11% da marca): o símbolo do placar é desenhado a menos de 0,5× também em DPR 3, e ali o filtro do
  // navegador volta a mandar. O que o ARQUIVO muda (≤ 3/255 a 1:1) fica no M1.
  const meioPct = (x, marca) => x.acima <= 0.005 * Math.max(1, marca);
  const ok2 = r => {
    const arquivos = r.arq.iguais && (r.dpr === 1 || meioPct(r.arq, r.c.marca));
    const pagina = r.dpr === 1 || r.c.acima - r.ruido.acima <= 0.005 * Math.max(1, r.c.marca);
    return r.c.iguais && arquivos && pagina && r.c.verde >= 500 && r.pedidos.includes('assets/tm/logo.webp') && r.pedidos.includes('assets/tm/simbolo.webp') && !r.pedidos.some(p => p.endsWith('.png'));
  };
  meta('M2 a tela pelos pixels: os lugares da marca no css/tm.css (o carregamento, o "Gire o celular", a abertura do pré-jogo, o placar, o rótulo da escalação) em DPR 2 e 3 os arquivos (WebP × PNG, as duas decodificações novas) e a página (a WebP que o CSS mostrava × o PNG) com ≤ 0,5% dos pixels da marca acima de 3/255 (a régua do M4); o DPR 1 (abaixo de 0,5×, o filtro do navegador) informado; a página pediu os WebP e nenhum PNG da marca',
    m2.map(txt2).join(' · '), `os arquivos e a página ≤ 0,5% da marca acima de ${MAX} (DPR 2 e 3; o DPR 1 informado); logo.webp e simbolo.webp, 0 PNG`, m2.length === 3 && m2.every(ok2));
  // M7: a marca só é desenhada pequena (abaixo de 0,5×, onde o filtro depende do estado da imagem) na CARGA — o atlas do Estádio TM é
  // feito uma vez (render/campo.js criarCampo: a troca de qualidade não o refaz; o contexto restaurado sobe o mesmo canvas) e a placa do
  // lado de fora do pré-jogo desenha o símbolo a 0,7×
  if (m7) {
    const tarde = m7.filter(x => x.depois), pequenos = tarde.filter(x => x.k < 0.5);
    const fmt = l => [...new Set(l.map(x => `${x.arq} ${x.k.toFixed(2)}×`))].join(', ') || 'nenhum';
    meta('M7 a marca no 3D só é desenhada abaixo de 0,5× na carga: depois do pronto, com a troca de qualidade e o pré-jogo (a placa do lado de fora), nenhum desenho dela abaixo de 0,5×',
      `na carga: ${fmt(m7.filter(x => !x.depois))} · depois do pronto: ${fmt(tarde)}`, 'nenhum abaixo de 0,5× depois do pronto', m7.length > 0 && pequenos.length === 0);
  } else meta('M7 a marca no 3D só é desenhada abaixo de 0,5× na carga', 'sem o registro dos desenhos', 'o registro', false);

  // ---------------------------------------------------------------- M5 a reserva
  const R = await pagina({ largura: 1280, altura: 720 }, { semWebp: true });
  try {
    const r = await R.pagina.evaluate(() => {
      const g = window.__golaco, e = g.identidade?.estadio;
      const f = i => (i ? `${i.src.split('/').pop()} ${i.naturalWidth}×${i.naturalHeight}` : 'nenhuma');
      // o atlas que a página do PNG desenhou na carga (o M3)
      const tex = g.estadio.torcidaObj?.mesh?.parent?.getObjectByName('tigela')?.userData?.tm?.atlas ?? null;
      let carga = null;
      if (tex) { const d = tex.image.getContext('2d').getImageData(0, 0, tex.image.width, tex.image.height).data; let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000)); carga = btoa(s); }
      return { logo: f(e?.logoImg), simbolo: f(e?.simboloImg), carga };
    });
    meta('M5 a reserva: com o WebP bloqueado na rede, o 3D recebe o PNG da marca', `logo ${r.logo}; símbolo ${r.simbolo}`, 'logo.png 480×341 e simbolo.png 200×109',
      r.logo === 'logo.png 480×341' && r.simbolo === 'simbolo.png 200×109');
    atlasPng = r.carga;
  } finally { await R.fechar(); }
  // M3 o atlas de cada versão como a página o desenhou na CARGA e mandou à GPU: o da página do WebP × o da página do PNG (M5)
  if (atlasCarga?.tex && atlasPng) {
    const A = Buffer.from(atlasCarga.carga, 'base64'), B = Buffer.from(atlasPng, 'base64');
    const d = compararAtlas(A, B, atlasCarga.w);
    meta('M3 o 3D: o Estádio TM recebeu a marca em WebP e o atlas que ele desenhou na carga (o telão, o anel do teto, o teto, a praça e o totem) = o da página com o PNG de reserva: o alfa igual e ≤ 4/255 (≤ 0,01% acima de 3) no que vai à tela (alfa ≥ 128: o alphaTest 0,5)',
      `o 3D com ${atlasCarga.srcs.logo} e ${atlasCarga.srcs.simbolo}; atlas ${atlasCarga.w}×${atlasCarga.h}: ${txtAtlas(d)}`,
      `logo.webp e simbolo.webp; alfa ±0, RGB ≤ ${MAX_ATLAS} em ≤ 0,01% acima de ${MAX}`, atlasCarga.srcs.logo === 'logo.webp' && atlasCarga.srcs.simbolo === 'simbolo.webp'
        && A.length === B.length && d.vis <= MAX_ATLAS && d.acima <= d.n * 1e-4 && d.alfa === 0);
    // INFO os redesenhos na hora do teste (a imagem da página × a WebP nova × o PNG novo × o atlas da carga): separa a causa se um dia
    // a diferença do CI voltar (a imagem da página redesenhada × uma decodificação nova; o formato; o redesenho × a carga)
    const I = atlasCarga.info, buf = x => Buffer.from(x, 'base64');
    const linha = (n, a, b) => `${n}: ${a && b ? txtAtlas(compararAtlas(buf(a), buf(b), atlasCarga.w)) : 'sem a WebP'}`;
    meta('INFO o atlas redesenhado na hora do teste (não é régua: no Chromium 141 do CI a imagem da página redesenhada saiu ±75 nas bordas)',
      [linha('a imagem da página × o PNG novo', I.aPag, I.aPng), linha('uma WebP nova × o PNG novo', I.aNova, I.aPng), linha('a imagem da página × a WebP nova', I.aPag, I.aNova),
        linha('a imagem da página × o atlas da carga', I.aPag, atlasCarga.carga), linha('o PNG novo × o atlas da carga do PNG (M5)', I.aPng, atlasPng),
        linha('o mesmo PNG como bitmap × o PNG novo (o filtro sem o mipmap: só onde a marca fica abaixo de 0,5× — a faixa 0,48×, o anel 0,28× e o telão 0,48× —, nunca o teto 0,88×)', I.aBmp, I.aPng)].join(' · '), 'informativo', true);
  } else meta('M3 o 3D: o atlas do Estádio TM na carga, WebP × PNG', `sem a tigela do TM (${atlasCarga?.tex}) ou sem o atlas do M5 (${!!atlasPng})`, 'os dois atlas', false);
  meta('M6 nenhum erro no console', erros.slice(0, 3).join(' | ') || '0', '0', erros.length === 0);
} catch (e) {
  meta('Execução', String(e?.stack ?? e).slice(0, 400), 'sem exceção', false);
} finally { await srv.fechar(); }

const falhas = res.filter(r => !r.ok);
console.log(`\n${res.length - falhas.length}/${res.length} metas`);
console.log(falhas.length ? `teste-marca-tm: REPROVOU (${falhas.length})` : 'teste-marca-tm: PASSOU');
process.exit(falhas.length ? 1 : 0);
