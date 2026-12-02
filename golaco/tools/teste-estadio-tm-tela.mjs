// O ESTÁDIO TOTAL MATCH na tela (navegador; js/estadio-tm.js + js/render/estadio-tm.js; contrato "Estádio Total Match"):
//   E1 carrega: a edição pública do TM (?tm) monta o Estádio TM (a forma arena, as peças do TM na malha 'cobertura-estrutura'
//      com o atributo aTm e o LED); ?estadioTM=0 volta ao Estádio Golaço com o nome do TM (sem forma); sem ?tm nada do estádio
//      TM é pedido (estadio-tm.js e render/estadio-tm.js fora da rede);
//   E2 GPU = JS: o ledBrilho do shader (LED_GLSL, o de verdade em float) = o do JS em 4096 pontos e estados sorteados (os 4
//      tipos, de dia e de noite, com e sem lance, a onda em vários tempos) — ≤ 1e-3;
//   E3 o pulso no gol pela PÁGINA: num gol de verdade (o gol roteirizado) o material do LED recebe o ânimo e a onda da torcida
//      (os mesmos objetos: a excitação ≥ 0,9 e a onda ativa em ≤ 0,5 s) e, de noite, no plano geral do pré-jogo (a câmera
//      parada), os pixels que acendem com o pulso (o gol na faixa do lado de lá) — ≥ 3 × o ruído de dois quadros calmos + 300;
//   E4 a TV do jogo no celular (Média, de dia e de noite): as chamadas de desenho ≤ as do Estádio Golaço de antes (?estadioTM=0)
//      e as peças do lado de cá somem com a câmera dentro dele (uSemCa = cameraNoLadoDeCa em todo quadro) e a praça fora (uFora 0);
//   E5 a praça só nos planos de fora do pré-jogo: uFora = 1 na fachada e no aéreo, 0 de dentro;
//   E6 o pré-jogo no celular (844×390, Média): o pior plano ≤ 40 chamadas e ≤ 130 mil triângulos, de dia e de noite;
//   E7 nenhum erro no console.
// Na base (sem js/render/estadio-tm.js) reprova no E1.
//   NODE_PATH=<playwright> node tools/teste-estadio-tm-tela.mjs [--raiz <pasta do jogo>] [--so E1,E2,...]
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { PED_A } from './lib/pedidos-tm.mjs';
import { golRoteirizado } from './lib/gol-roteirizado.mjs';
import { tabelaTexto, fmt } from './lib/medidas.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const raiz = path.resolve(arg('--raiz', RAIZ));
const SO = arg('--so', null)?.split(',') ?? null;
const quer = k => !SO || SO.includes(k);
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok) { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; console.log(`${ok ? 'PASSOU  ' : 'REPROVOU'} ${nome}: ${medido}`); }

const srv = await servidor(0, raiz);
const CEL = { largura: 844, altura: 390, dpr: 2, toque: true };
const PED = JSON.stringify({ ...PED_A, id: 'etm', edicao: 'public' });
const pronto = pg => pg.waitForFunction(() => window.__golaco && window.__golaco.pronto && (window.__golaco.sobDemanda?.ja() ?? true), null, { timeout: 240000 });
const todosErros = [];
async function pagina(url, opc = {}) {
  const ab = await abrir(opc.disp ?? CEL);
  await ab.contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (_) { /* nada */ } }, ['tm3d:pedido:etm', PED]);
  const pedidos = [];
  ab.pagina.on('request', r => pedidos.push(r.url()));
  await ab.pagina.goto(`${srv.url}${url}`, { waitUntil: 'load' });
  await pronto(ab.pagina);
  return { ...ab, pedidos, fechar: async () => { todosErros.push(...ab.erros); await ab.navegador.close(); } };
}
// as peças do TM na página: a tigela (o grupo das arquibancadas) e o estado dela
const LER_TM = `(() => { const g = window.__golaco, cena = g.estadio.torcidaObj?.mesh?.parent; const tig = cena?.getObjectByName('tigela'); return { g, cena, tig, tm: tig?.userData?.tm ?? null }; })()`;

try {
  // ---------------------------------------------------------------- E1 e E2
  if (quer('E1') || quer('E2') || quer('E3')) {
    const P = await pagina('?tm=etm&prejogo=1&semente=7&q=media&hora=noite&toque=1&replay=0&comemoracao=0');
    try {
      const e1 = await P.pagina.evaluate(LER_TM_SRC => {
        const { g, tm } = eval(LER_TM_SRC);
        const id = g.identidade, est = tm?.malha;
        return { tm: !!id?.estadio?.tm, forma: id?.forma3d?.planta?.familia ?? null, nome: id?.estadio?.nome, aTm: !!est?.geometry?.attributes?.aTm, material: !!tm?.material, ligada: tm?.ligada ?? false };
      }, LER_TM);
      const sem = await pagina('?prejogo=0&prepartida=0&semente=7&q=media&toque=1&replay=0&comemoracao=0');
      const semTM = sem.pedidos.filter(u => /estadio-tm\.js/.test(u)).length;
      const semForma = await sem.pagina.evaluate(() => !!window.__golaco.identidade?.forma3d);
      await sem.fechar();
      const zero = await pagina('?tm=etm&estadioTM=0&prejogo=0&prepartida=0&semente=7&q=media&toque=1&replay=0&comemoracao=0');
      const zeroForma = await zero.pagina.evaluate(() => ({ forma: !!window.__golaco.identidade?.forma3d, nome: window.__golaco.identidade?.estadio?.nome }));
      await zero.fechar();
      if (quer('E1')) reg('E1 a edição pública monta o Estádio TM (arena, as peças na estrutura com aTm, o LED ligado na torcida); ?estadioTM=0 sem forma; sem ?tm nada pedido',
        `TM ${e1.tm}, forma ${e1.forma}, "${e1.nome}", aTm ${e1.aTm}, LED ${e1.material}, torcida ${e1.ligada}; ?estadioTM=0 forma ${zeroForma.forma} ("${zeroForma.nome}"); sem ?tm: ${semTM} pedidos do estádio TM, forma ${semForma}`,
        'true, arena, true, true, true; false; 0, false', e1.tm && e1.forma === 'arena' && e1.aTm && e1.material && e1.ligada && !zeroForma.forma && semTM === 0 && !semForma);

      // E2 GPU = JS
      if (quer('E2')) {
        const gpu = await P.pagina.evaluate(async () => {
          const TM = await import('./js/estadio-tm.js');
          const EM = await import('./js/render/emocao.js');
          const V = EM.EMOCAO.onda.vagas;
          const cv = document.createElement('canvas'), gl = cv.getContext('webgl2');
          if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { erro: 'sem WebGL2 com textura float' };
          const N = 4096;
          cv.width = N; cv.height = 1;
          const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
          const prog = gl.createProgram();
          gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0); }'));
          gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uEntrada; out vec4 cor;
${TM.ledGLSL(V)}
void main() { vec4 a = texelFetch(uEntrada, ivec2(int(gl_FragCoord.x), 0), 0); cor = vec4(ledBrilho(vec3(a.x, a.y, a.z), a.w), 0.0, 0.0, 1.0); }`));
          gl.linkProgram(prog);
          if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { erro: gl.getProgramInfoLog(prog) };
          const alvo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, alvo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, null);
          const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvo, 0);
          let semente = 777;
          const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
          // 16 estados (cada um em 256 pontos): a hora, o tempo, o ânimo e a onda sorteados
          let dif = 0, maxV = 0, pulsos = 0;
          for (let e = 0; e < 16; e++) {
            const U = { noite: e % 2, tempo: rnd() * 3000, excita: [rnd(), rnd() * 0.5], tensao: [rnd(), rnd() * 0.5], onda: new Float32Array(4 * V) };
            if (e % 4 !== 0) U.onda.set([-60 + 120 * rnd(), -40 + 80 * rnd(), rnd() * 4, 1]);
            else U.onda.set([0, 0, EM.ONDA_INATIVA, 0]);
            const ent = new Float32Array(4 * N);
            for (let i = 0; i < N; i++) ent.set([-130 + 260 * rnd(), rnd() * 40, -130 + 260 * rnd(), i % 4], 4 * i);
            gl.useProgram(prog); gl.viewport(0, 0, N, 1);
            const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, ent);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            gl.uniform1i(gl.getUniformLocation(prog, 'uEntrada'), 0);
            gl.uniform1f(gl.getUniformLocation(prog, 'uLedNoite'), U.noite);
            gl.uniform1f(gl.getUniformLocation(prog, 'uTempo'), U.tempo);
            gl.uniform2f(gl.getUniformLocation(prog, 'uExcita'), U.excita[0], U.excita[1]);
            gl.uniform2f(gl.getUniformLocation(prog, 'uTensao'), U.tensao[0], U.tensao[1]);
            gl.uniform4fv(gl.getUniformLocation(prog, 'uOndaO'), U.onda);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            const out = new Float32Array(4 * N); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, out);
            // (o JS com os números em float32, como a GPU os recebe)
            const f = v => Math.fround(v);
            const Uf = { noite: f(U.noite), tempo: f(U.tempo), excita: U.excita.map(f), tensao: U.tensao.map(f), onda: U.onda };
            for (let i = 0; i < N; i++) {
              const j = TM.ledBrilho(ent[4 * i], ent[4 * i + 2], ent[4 * i + 3], Uf);
              dif = Math.max(dif, Math.abs(j - out[4 * i]));
              maxV = Math.max(maxV, j);
              if (j > 1.2) pulsos++;
            }
          }
          return { dif, maxV, pulsos, N: 16 * N };
        });
        reg('E2 GPU = JS: o ledBrilho do shader de verdade = o do JS (16 estados × 4096 pontos: os 4 tipos, dia e noite, com e sem lance)',
          gpu.erro ?? `difere até ${gpu.dif.toExponential(2)} (máx ${fmt(gpu.maxV, 2)}; ${gpu.pulsos} pontos no pulso)`, '≤ 1e-3; com pulso', !gpu.erro && gpu.dif <= 1e-3 && gpu.pulsos > 100);
      }

      // E3 o pulso: o gol de verdade (a torcida passa o ânimo e a onda ao LED: os mesmos objetos) e os pixels (de noite, o plano
      // geral parado, numa página nova com os uniforms do ânimo SOLTOS da torcida: objetos próprios que o quadro não reescreve)
      if (quer('E3')) {
        await P.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); g.prejogo?.pularTudo(); for (let k = 0; k < 30; k++) g.relogio.avancar(16); });
        const r = await golRoteirizado(P.pagina, { semente: 5, time: 1, reiniciar: false });
        const gol = { ok: !!r?.ok, ...await P.pagina.evaluate(LER_TM_SRC => {
          const { g, tm } = eval(LER_TM_SRC);
          let ex = 0, onda = 0;
          for (let k = 0; k < 30; k++) { g.relogio.avancar(16); const U = tm.uniforms; ex = Math.max(ex, U.uExcita.value.x, U.uExcita.value.y); if (U.uOndaO.value[3] > 0.5) onda++; }
          const t = g.estadio.torcidaObj.uniforms;
          return { ex, onda, mesmo: tm.uniforms.uExcita.value === t.uExcita.value && tm.uniforms.uOndaO.value === t.uOndaO.value && tm.uniforms.uTempo.value === t.uTempo.value };
        }, LER_TM) };
        const Q = await pagina('?tm=etm&prejogo=1&semente=7&q=media&hora=noite&toque=1&replay=0&comemoracao=0');
        let px;
        try {
          px = await Q.pagina.evaluate(async LER_TM_SRC => {
            const { g, tm } = eval(LER_TM_SRC);
            const THREE = await import('three');
            g.relogio.usarManual(true); g.relogio.avancar(16); g.relogio.avancar(16);
            g.prejogo.comecar(); g.relogio.avancar(16);
            const p = g.prejogo.planos.find(x => x.id === 'geral');
            const t = p.t0 + (p.t1 - p.t0) * 0.5;
            const U = tm.uniforms;
            const ex = new THREE.Vector2(), te = new THREE.Vector2(), on = new Float32Array(U.uOndaO.value.length);
            Object.defineProperty(U.uTempo, 'value', { value: 100, writable: true, configurable: true });
            U.uExcita.value = ex; U.uTensao.value = te; U.uOndaO.value = on;
            const cv = document.querySelector('canvas');
            const foto = () => { g.prejogo.irPara(t); g.relogio.avancar(16); g.relogio.avancar(16); const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; const c = c2.getContext('2d'); c.drawImage(cv, 0, 0); return c.getImageData(0, 0, c2.width, c2.height).data; };
            ex.set(0, 0); te.set(0, 0); on.fill(0); on[2] = 1e4;
            const a = foto(), b = foto();
            // o pulso: o lance longe atrás do lado de cá (a frente da onda quase reta no lado de lá), na idade em que ela acaba de
            // passar pela faixa dos camarotes do lado de lá (local ≈ 0: o pico)
            ex.set(1, 0); te.set(1, 0); on.set([0, 1000, (1000 + 62.5) / 80 + 0.01, 1]);
            const c = foto();
            const conta = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (y[i + 1] - x[i + 1] > 25) n++; return n; };
            return { ruido: Math.max(conta(a, b), conta(b, a)), pulso: conta(a, c) };
          }, LER_TM);
        } finally { await Q.fechar(); }
        reg('E3 o pulso: os pixels que acendem no gol (de noite, o plano geral parado) e o gol de verdade passa o ânimo e a onda ao LED (os mesmos objetos da torcida)',
          `${px.pulso} pixels acendem (ruído ${px.ruido}); gol ${gol.ok ? 'saiu' : 'NÃO saiu'}: excitação ${fmt(gol.ex, 2)}, onda ativa em ${gol.onda}/30 quadros, os mesmos objetos ${gol.mesmo}`,
          '≥ 3 × ruído + 300; ≥ 0,9; ≥ 1; true', px.pulso >= 3 * px.ruido + 300 && gol.ok && gol.ex >= 0.9 && gol.onda >= 1 && gol.mesmo);
      }
    } finally { await P.fechar(); }
  }

  // ---------------------------------------------------------------- E4 a TV do jogo
  if (quer('E4')) {
    const med = [];
    for (const hora of ['dia', 'noite']) for (const zero of [false, true]) {
      const P = await pagina(`?tm=etm${zero ? '&estadioTM=0' : ''}&prejogo=0&prepartida=0&semente=3&q=media&hora=${hora}&toque=1&replay=0&comemoracao=0`);
      try {
        const r = await P.pagina.evaluate(async LER_TM_SRC => {
          const { g, tm } = eval(LER_TM_SRC);
          g.relogio.usarManual(true);
          for (let k = 0; k < 100 && !g.perf(); k++) { g.relogio.avancar(16); await new Promise(ok => setTimeout(ok, 100)); }
          const pl = g.identidade?.forma3d?.planta, tig = eval(LER_TM_SRC).tig;
          let cham = 0, tri = 0, difCa = 0, dentroCa = 0, fora = 0, n = 0;
          // o lado de cá: o atualizarLod de cada quadro (a posição da câmera) e o uSemCa logo depois dele
          if (tm && pl) {
            const lod = tig.userData.atualizarLod;
            tig.userData.atualizarLod = (pos, so) => { lod(pos, so); n++; const d = pl.cameraNoLadoDeCa(pos); if (d) dentroCa++; if ((tm.uniforms.uSemCa.value > 0.5) !== d) difCa++; if (tm.uniforms.uFora.value > 0.5) fora++; };
          }
          for (let k = 0; k < 24; k++) {
            for (let j = 0; j < 12; j++) g.relogio.avancar(16);
            const p = g.perf(); if (p) { cham = Math.max(cham, p.chamadas); tri = Math.max(tri, p.triangulos); }
          }
          return { cham, tri, difCa, dentroCa, fora, n };
        }, LER_TM);
        med.push({ hora, zero, ...r });
      } finally { await P.fechar(); }
    }
    const linha = h => { const a = med.find(m => m.hora === h && !m.zero), b = med.find(m => m.hora === h && m.zero); return { a, b }; };
    const dia = linha('dia'), noite = linha('noite');
    reg('E4 a TV do jogo no celular (Média): as chamadas ≤ as do Estádio Golaço de antes, de dia e de noite; o lado de cá do LED = cameraNoLadoDeCa em todo quadro; a praça fora (uFora 0)',
      `dia ${dia.a.cham} × antes ${dia.b.cham} (${fmt(dia.a.tri / 1000, 1)} × ${fmt(dia.b.tri / 1000, 1)} mil tri); noite ${noite.a.cham} × ${noite.b.cham} (${fmt(noite.a.tri / 1000, 1)} × ${fmt(noite.b.tri / 1000, 1)} mil tri); lado de cá diferente em ${dia.a.difCa + noite.a.difCa} de ${dia.a.n + noite.a.n} quadros (a câmera dentro dele em ${dia.a.dentroCa + noite.a.dentroCa}); uFora ligado em ${dia.a.fora + noite.a.fora}`,
      '≤; 0; 0', dia.a.cham <= dia.b.cham && noite.a.cham <= noite.b.cham && dia.a.difCa + noite.a.difCa === 0 && dia.a.n + noite.a.n > 0 && dia.a.fora + noite.a.fora === 0);
  }

  // ---------------------------------------------------------------- E5 e E6 o pré-jogo
  if (quer('E5') || quer('E6')) {
    const pior = {};
    let praca = null;
    for (const hora of ['dia', 'noite']) {
      const P = await pagina(`?tm=etm&prejogo=1&semente=3&q=media&hora=${hora}&toque=1`);
      try {
        const r = await P.pagina.evaluate(LER_TM_SRC => {
          const { g, tm } = eval(LER_TM_SRC);
          g.relogio.usarManual(true); g.relogio.avancar(16); g.relogio.avancar(16);
          g.prejogo.comecar(); g.relogio.avancar(16);
          let cham = 0, tri = 0, onde = '';
          const fora = {};
          for (const p of g.prejogo.planos) for (const f of [0.15, 0.5, 0.85]) {
            g.prejogo.irPara(p.t0 + (p.t1 - p.t0) * f - 0.04); g.relogio.avancar(16); g.relogio.avancar(16);
            const d = g.prejogo.desenho;
            if (d.chamadas > cham || d.triangulos > tri) onde = p.id;
            cham = Math.max(cham, d.chamadas); tri = Math.max(tri, d.triangulos);
            if (f === 0.5) fora[p.id] = tm.uniforms.uFora.value;
          }
          return { cham, tri, onde, fora };
        }, LER_TM);
        pior[hora] = r;
        if (hora === 'dia') praca = r.fora;
      } finally { await P.fechar(); }
    }
    if (quer('E5')) reg('E5 a praça só nos planos de fora: uFora 1 no aéreo e na fachada, 0 de dentro, no túnel e no geral',
      `aéreo ${praca.aereo}, fachada ${praca.fachada}, dentro ${praca.dentro}, túnel ${praca.tunel}, geral ${praca.geral}`, '1, 1, 0, 0, 0',
      praca.aereo === 1 && praca.fachada === 1 && praca.dentro === 0 && praca.tunel === 0 && praca.geral === 0);
    if (quer('E6')) reg('E6 o pré-jogo no celular (844×390, Média): o pior plano ≤ 40 chamadas e ≤ 130 mil triângulos, de dia e de noite',
      `dia ${pior.dia.cham} chamadas, ${fmt(pior.dia.tri / 1000, 1)} mil (${pior.dia.onde}); noite ${pior.noite.cham}, ${fmt(pior.noite.tri / 1000, 1)} mil (${pior.noite.onde})`, '≤ 40; ≤ 130 mil',
      pior.dia.cham <= 40 && pior.noite.cham <= 40 && pior.dia.tri <= 130000 && pior.noite.tri <= 130000);
  }
  reg('E7 nenhum erro no console', `${todosErros.length}${todosErros.length ? ` (${todosErros.slice(0, 2).join(' | ')})` : ''}`, '0', todosErros.length === 0);
} finally {
  await srv.fechar();
}
console.log(tabelaTexto(linhas));
console.log(`\nteste-estadio-tm-tela: ${falhas ? `REPROVOU (${falhas})` : 'PASSOU'}`);
process.exit(falhas ? 1 : 0);
