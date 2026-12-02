// O ESTÁDIO TOTAL MATCH (js/estadio-tm.js, puro; pedido do dono de 02/12: "o estádio do total match podia ser bem mais legal" — a
// "Arena icônica TM"; contrato "Estádio Total Match" no CONTRATOS.md). Em Node, sem navegador:
//   T1 a forma: a arena de cantos fechados, 2 anéis com os camarotes nos 4 lados, a cobertura em anel; a quina das placas a ≥ 1,5 m
//      da 1ª fileira e a do lado de cá na boca do túnel (as metas do teste-estadio-generico G1);
//   T2 os 4 telões de canto: um em cada quadrante, na diagonal da 1ª fileira, virados para o meio, 16:9, sobre a arquibancada (a
//      caixa inteira atrás da 1ª fileira: fora da linha da bola alta — FIFA, Football Stadiums Guidelines, a cobertura) e com
//      ≥ 3,2 m acima do degrau debaixo dele; no sólido da planta (a câmera) e nas peças da sombra do estádio;
//   T3 os lugares da torcida: no degrau (≤ 5 cm), fora do túnel, a cabeça fora dos sólidos (os telões incluídos), 3–30 mil, em
//      todo setor (G2);
//   T4 a câmera de TV (PC e celular, a bola em qualquer lugar) fora dos sólidos do desenho (G4);
//   T5 os trilhos do pré-jogo (3 modos + a abertura) fora dos sólidos com 0,5 m de folga — o TOTEM e os telões incluídos —,
//      −60…+20°, fov 20–60°, o túnel por dentro (G5); o totem no sólido de fora e fora do de dentro;
//   T6 as faixas do TM no desenho (os arrays de pecasTM, os mesmos que a página monta): a faixa dos camarotes na face entre os
//      anéis (a altura dentro da face; à frente da corda da face pela `frente`, nunca atrás — nos cantos a corda passa até 0,7 m
//      para dentro da curva) e a do anel na frente da testeira da cobertura (a ≤ 0,6 m do sólido da cobertura: a corda da
//      testeira na Baixa passa 0,48 m à frente da curva); nenhuma
//      cabeça de torcedor a < 0,4 m das faixas (a dos camarotes no ALTO da face, acima da última fileira do anel de baixo); a praça só nos planos de fora (aTm.y = 2) e longe da lente da fachada;
//   T7 a sombra do estádio pela planta: a máscara sai (os 4 telões de canto nas peças) e o campo ao sol de dia fica na faixa das
//      arenas de cobertura em anel (≥ 40%); o árbitro (o raio até o sol pelo sólido) é o S1 do teste-sombra-estadio, com este
//      estádio na lista;
//   T8 os fotógrafos atrás do gol: os 20 da Média colocados, fora dos sólidos (o P5 do teste-fotografos, com este estádio na lista);
//   T9 o LED (ledBrilho): de dia a fachada quase apagada (≤ 0,1) e as telas acesas; de noite a fachada acesa (≥ 0,8) com a faixa
//      mais clara dando a volta; sem lance, nada pisca; no gol o pulso nasce na bola e chega antes aos LEDs mais perto (a ordem
//      pela distância, a 80 m/s), pisca a 2,2 Hz e apaga (< 5% em 4 τ); na chance (tensão 0,9, excitação 0,6) o pulso fica entre
//      15% e 50% do do gol; o GLSL tem os uniforms da torcida com os MESMOS nomes e tipos (render/torcida.js) e as constantes do
//      JS (o GPU = JS é o teste-estadio-tm-tela);
//   T10 desempenho em Node: a planta ≤ 150 ms, os lugares ≤ 900 ms (a meta do G7 do teste-estadio-generico), as peças ≤ 60 ms
//      (~4 ms aqui; a máquina dividida: a menor de 3).
// Sem js/estadio-tm.js (a base), reprova.
//   node tools/teste-estadio-tm.mjs [--js <pasta js>]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tabelaTexto, fmt } from './lib/medidas.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const pastaJs = args.includes('--js') ? path.resolve(arg('--js')) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js');
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok) { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; }

let TM = null;
try { TM = await imp('estadio-tm.js'); } catch (_) { TM = null; }
if (!TM) {
  reg('o Estádio Total Match com forma própria (js/estadio-tm.js)', 'não existe (o Estádio Golaço com o nome do TM)', 'existe', false);
} else {
  const { CAMPO, ESTADIO, CAMERA } = await imp('config.js');
  const G = await imp('estadio-generico.js');
  const F = await imp('estadio-forma.js');
  const TD = await imp('render/torcida-dados.js');
  const BD = await imp('render/bandeiras-dados.js');
  const R = await imp('prejogo-roteiro.js');
  const S = await imp('sombra-estadio.js');
  const FD = await imp('render/fotografos-dados.js');
  const EM = await imp('render/emocao.js');
  const T = ESTADIO.tunel, PX = CAMPO.meioX + CAMPO.entorno + 0.14, PZ = CAMPO.meioZ + CAMPO.entorno + 0.14;
  const menor3 = fn => { let m = Infinity, v; for (let k = 0; k < 3; k++) { const t0 = performance.now(); v = fn(); m = Math.min(m, performance.now() - t0); if (m < 60) break; } return [m, v]; };
  const [tPlanta, P] = menor3(() => TM.criarPlantaTM());
  const ligar = pl => { F.definirForma(pl); TD.definirLadoDeCa(pl ? pl.cameraNoLadoDeCa : null); BD.definirFormaBandeiras(pl); };
  ligar(P);
  const Fm = P.forma, LADOS = G.LADOS;

  // T1 a forma
  {
    const ok = [];
    if (P.familia !== 'arena' || Fm.cantos !== 'fechados') ok.push(`família ${P.familia}/${Fm.cantos}`);
    for (const k of LADOS) { const l = Fm.lados[k]; if (!(l.prof > 0 && l.aneis === 2 && l.camarotes && l.coberta)) ok.push(`lado ${k}: ${JSON.stringify(l)}`); }
    if (Fm.cobertura.tipo !== 'anel') ok.push(`cobertura ${Fm.cobertura.tipo}`);
    const quina = P.rF(Math.atan2(PZ, PX)) - Math.hypot(PX, PZ), frCa = P.rF(Math.PI / 2);
    if (quina < 1.5) ok.push(`quina ${fmt(quina, 2)} m`);
    if (frCa < T.z - 0.01) ok.push(`frente de cá ${fmt(frCa, 2)} < túnel ${T.z}`);
    reg('T1 a forma: arena de cantos fechados, 2 anéis com camarotes nos 4 lados, cobertura em anel; a quina (≥ 1,5 m) e o túnel', ok.length ? ok.join('; ') : `quina ${fmt(quina, 2)} m; frente de cá ${fmt(frCa, 2)} m; ${Fm.capacidade} lugares`, 'tudo', ok.length === 0);
  }

  // T2 os telões de canto
  {
    const tel = P.tm.teloes, ruins = [];
    const quad = new Set(tel.map(m => `${Math.sign(m.x)}${Math.sign(m.z)}`));
    if (tel.length !== 4 || quad.size !== 4) ruins.push(`${tel.length} telões, ${quad.size} quadrantes`);
    const pecas = S.pecasDoEstadio(P).filter(p => p.classe === 'telão');
    for (const m of tel) {
      const th = Math.atan2(m.z, m.x), fx = Math.cos(m.th), fz = Math.sin(m.th);
      if (Math.abs(m.larg / m.alt - 16 / 9) > 0.01) ruins.push(`proporção ${fmt(m.larg / m.alt, 2)}`);
      if (Math.abs(m.th - th) > 1e-6) ruins.push(`virado ${fmt((m.th - th) * 180 / Math.PI, 1)}°`);
      // a caixa inteira (as pontas, a frente da tela) atrás da 1ª fileira e ≥ 3,2 m acima do degrau debaixo dela
      for (const [a, d] of [[-1, -0.6], [1, -0.6], [0, -0.6], [-1, 0.6], [1, 0.6]]) {
        const x = m.x - fz * a * m.larg / 2 + fx * d, z = m.z + fx * a * m.larg / 2 + fz * d, t = Math.atan2(z, x);
        if (Math.hypot(x, z) < P.rF(t) + 0.5) ruins.push(`sobre o campo (${fmt(x, 1)}, ${fmt(z, 1)})`);
        const s = Math.min(1, Math.max(0, P.sDe(x, z)));
        if (m.y - m.alt / 2 < P.perfil(s, t) + 3.2) ruins.push(`baixo (${fmt(m.y - m.alt / 2 - P.perfil(s, t), 1)} m)`);
      }
      if (F.solidoEm(m.x, m.y, m.z, 0, false) == null) ruins.push('fora do sólido');
      if (!pecas.some(p => Math.hypot(p.c[0] - m.x, p.c[2] - m.z) < 0.01)) ruins.push('fora das peças da sombra');
    }
    reg('T2 os 4 telões de canto: um por quadrante, virados para o meio, 16:9, sobre a arquibancada (fora da bola alta), ≥ 3,2 m do degrau; no sólido e na sombra',
      ruins.length ? ruins.slice(0, 4).join('; ') : `${tel.length} telões ${fmt(tel[0].larg, 1)} × ${fmt(tel[0].alt, 1)} m a ${fmt(tel[0].y, 1)} m de altura`, 'tudo', ruins.length === 0);
  }

  // T3 os lugares
  let L;
  const [tLug] = menor3(() => { const Q = TM.criarPlantaTM(); return Q.lugares; });
  {
    L = P.lugares;
    let fora = 0, tunel = 0, cabeca = 0, maxErr = 0, k = 0;
    const porSetor = [0, 0, 0, 0], ex = [];
    L.iterar((st, f, a, x, y, z, esc) => {
      porSetor[st]++;
      const e = Math.abs(P.pisoEm(x, z) - y);
      maxErr = Math.max(maxErr, e);
      if (e > 0.05) fora++;
      if (z > 0 && Math.abs(x) < T.largura / 2 + 0.4 && y < T.altura + T.laje + 0.3) tunel++;
      if (k++ % 3 === 0) { const sol = F.solidoEm(x, y + 1.7 * esc, z, 0, true); if (sol) { cabeca++; if (ex.length < 2) ex.push(`${sol} (${fmt(x, 1)}, ${fmt(y, 1)}, ${fmt(z, 1)})`); } }
    });
    const vazios = porSetor.filter(n => n < 150).length;
    reg('T3 lugares no degrau, fora do túnel, a cabeça fora dos sólidos (os telões incluídos), 3–30 mil, em todo setor',
      `${L.n} (${porSetor.join('/')}); fora do degrau ${fora} (máx ${fmt(maxErr * 100, 0)} cm), túnel ${tunel}, cabeça ${cabeca}${ex.length ? ' ' + ex.join(', ') : ''}`,
      '0; 3–30 mil', !fora && !tunel && !cabeca && L.n >= 3000 && L.n <= G.TETO_LUGARES && !vazios);
  }

  // T4 a câmera de TV
  {
    const ruins = [];
    for (const perfil of [{ d: CAMERA.distancia, h: CAMERA.altura }, { d: CAMERA.celular.distancia, h: CAMERA.celular.altura }]) {
      for (let bx = -50; bx <= 50; bx += 5) for (let bz = -34; bz <= 34; bz += 4) {
        const p = { x: bx * 0.92, y: perfil.h, z: bz + perfil.d };
        const s = P.solido(p.x, p.y, p.z, 0.3, false, false);
        if (s && !P.cameraNoLadoDeCa(p)) ruins.push(`${s} (${fmt(p.x, 0)}, ${fmt(p.y, 1)}, ${fmt(p.z, 0)})`);
      }
    }
    reg('T4 a câmera de TV (PC e celular, a bola em qualquer lugar) fora dos sólidos do desenho', ruins.length ? `${ruins.length}: ${ruins.slice(0, 2).join(', ')}` : '0 poses', '0', ruins.length === 0);
  }

  // T5 os trilhos e o totem
  {
    const blo = [], incl = [], tun = [];
    for (const modo of ['completo', 'curto', 'escalacao']) {
      const r = R.criarRoteiro(modo, P.ajustarPlano);
      r.planos.forEach((p, i) => {
        R.pontosDoPlano(r, i, 40).forEach((q, kk) => {
          const s = F.solidoEm(q.p[0], q.p[1], q.p[2], 0.5, true);
          if (s) blo.push(`${modo}/${p.id} #${kk}: ${s}`);
          const pitch = Math.atan2(q.l[1] - q.p[1], Math.hypot(q.l[0] - q.p[0], q.l[2] - q.p[2])) * 180 / Math.PI;
          if (pitch < -60 || pitch > 20 || q.fov < 20 || q.fov > 60) incl.push(`${p.id} ${fmt(pitch, 0)}°/${fmt(q.fov, 0)}`);
          if (p.id === 'tunel' && !F.noCorredorDoTunel(q.p[0], q.p[1], q.p[2])) tun.push(kk);
        });
      });
    }
    for (let t = 0; t < 120; t += 4) { const c = P.ajustarAbertura(R.cameraAbertura(t, {})); const s = F.solidoEm(c.px, c.py, c.pz, 0.5, true); if (s) blo.push(`abertura ${t} s: ${s}`); }
    const to = P.tm.totem, noFora = F.solidoEm(to.x, to.alto / 2, to.z, 0, true), noDentro = F.solidoEm(to.x, to.alto / 2, to.z, 0, false);
    reg('T5 trilhos do pré-jogo fora dos sólidos (0,5 m; o totem e os telões incluídos), −60…+20°, fov 20–60°, túnel por dentro; o totem só no sólido de fora',
      `${blo.length} em sólido${blo.length ? ` (${blo.slice(0, 2).join(' | ')})` : ''}; ${incl.length} inclinação; túnel ${tun.length}; totem: fora "${noFora}", dentro "${noDentro}"`,
      '0; 0; 0; "totem", null', !blo.length && !incl.length && !tun.length && noFora === 'totem' && noDentro == null);
  }

  // T6 as faixas no desenho
  {
    const PT = TM.PECAS_TM, ruins = [];
    for (const q of ['baixa', 'media', 'alta']) {
      const d = TM.pecasTM(P, q), n = d.pos.length / 3, ths = TM.colunasDaVolta(P, q);
      // a corda da face e da testeira nas colunas da arena genérica: a faixa à frente dela (o lado do campo), pela frente
      const corda = (pts, x, z) => {
        // a distância com sinal do ponto à corda mais perto (+ = do lado do campo)
        let melhor = Infinity, sinal = 0;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
          const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), px = a[0] + dx * t, pz = a[1] + dz * t;
          const dd = Math.hypot(x - px, z - pz);
          if (dd < melhor) { melhor = dd; const nx = -dz, nz = dx, s = nx * (x - px) + nz * (z - pz), cen = nx * (0 - px) + nz * (0 - pz); sinal = Math.sign(s) === Math.sign(cen) ? 1 : -1; }
        }
        return melhor * sinal;
      };
      // (a faixa do anel pela região dela no atlas: as marcas do teto são do mesmo tipo)
      const naRegiao = (r, u, v) => { const x = u * TM.ATLAS.W, yy = (1 - v) * TM.ATLAS.H; return x >= r[0] - 0.5 && x <= r[2] + 0.5 && yy >= r[1] - 0.5 && yy <= r[3] + 0.5; };
      const face = ths.map(th => P.ponto(th, P.tm.faixa.s0)), bord = ths.map(th => { const c = P.cobEm(th); return [c.dentro * Math.cos(th), c.dentro * Math.sin(th)]; });
      let fMin = Infinity, fMax = -Infinity, aMin = Infinity, aMax = -Infinity, alt = 0, altA = 0, solA = 0;
      for (let i = 0; i < n; i++) {
        const tipo = d.tm[2 * i], x = d.pos[3 * i], y = d.pos[3 * i + 1], z = d.pos[3 * i + 2], th = Math.atan2(z, x);
        if (tipo === 0) {
          const dd = corda(face, x, z); fMin = Math.min(fMin, dd); fMax = Math.max(fMax, dd);
          if (y < P.perfil(P.tm.faixa.s0, th) - 0.05 || y > P.perfil(P.tm.faixa.s1, th) + 0.05) alt++;
        } else if (tipo === 1 && naRegiao(TM.ATLAS.anel, d.uv[2 * i], d.uv[2 * i + 1])) {
          const dd = corda(bord, x, z); aMin = Math.min(aMin, dd); aMax = Math.max(aMax, dd);
          const c = P.cobEm(th); if (y > c.yDentro + 0.01 || y < c.yDentro - 2.2) altA++;
          // (com 0,6 m de folga: a testeira da arena genérica é desenhada nas cordas, até 0,32 m à frente da curva da borda de
          // dentro nos cantos na Média e 0,48 m na Baixa, e a faixa vai 6 cm à frente dela — o que a câmera já via de antes)
          if (!F.solidoEm(x, y, z, 0.6, false)) solA++;
        }
      }
      if (fMin < 0.02 || fMax > PT.faixa.frente + 0.05) ruins.push(`${q}: a faixa dos camarotes de ${fmt(fMin, 3)} a ${fmt(fMax, 3)} m da face`);
      if (alt) ruins.push(`${q}: ${alt} vértices da faixa fora da altura da face`);
      if (aMin < 0.02 || aMax > PT.anel.frente + 0.05) ruins.push(`${q}: a faixa do anel de ${fmt(aMin, 3)} a ${fmt(aMax, 3)} m da testeira`);
      if (altA || solA) ruins.push(`${q}: a faixa do anel: ${altA} fora da testeira, ${solA} fora do sólido da cobertura (folga 0,6)`);
      if (q === 'media') {
        // nenhuma cabeça perto das faixas (amostra: os vértices da faixa dos camarotes e do anel)
        let perto = 0;
        const fx = [];
        for (let i = 0; i < n; i += 3) if (d.tm[2 * i] === 0 || d.tm[2 * i] === 1) fx.push([d.pos[3 * i], d.pos[3 * i + 1], d.pos[3 * i + 2]]);
        L.iterar((st, f, a, x, y, z, esc) => { const hy = y + 1.7 * esc; for (const p of fx) if (Math.abs(p[0] - x) < 0.4 && Math.abs(p[2] - z) < 0.4 && Math.abs(p[1] - hy) < 0.4) { perto++; break; } });
        if (perto) ruins.push(`${perto} cabeças a < 0,4 m das faixas`);
        // a praça: só nos planos de fora (aTm.y = 2) e longe da lente do plano da fachada (|x| < 9 na praça)
        let pracaDentro = 0, lente = 0;
        for (let i = 0; i < n; i++) {
          const y2 = d.tm[2 * i + 1], x = d.pos[3 * i], z = d.pos[3 * i + 2], y = d.pos[3 * i + 1];
          const naPraca = z > P.rFach(Math.PI / 2) + 3;
          if (naPraca && y2 !== 2) pracaDentro++;
          if (naPraca && y > 0.5 && Math.abs(x) < 12) lente++;
        }
        if (pracaDentro || lente) ruins.push(`praça: ${pracaDentro} vértices fora do aTm.y 2, ${lente} altos na lente da fachada`);
      }
    }
    reg('T6 as faixas: a dos camarotes na face (à frente da corda, ≤ frente + 5 cm) e a do anel na testeira (no sólido da cobertura); nenhuma cabeça perto; a praça só fora',
      ruins.length ? ruins.slice(0, 3).join('; ') : '3 qualidades', 'tudo', ruins.length === 0);
  }

  // T7 a sombra pela planta
  {
    const m = S.mascaraDoChao(P);
    let sol = 0, tot = 0;
    for (let x = -52.25; x < 52.5; x += 0.5) for (let z = -33.75; z < 34; z += 0.5) { tot++; sol += S.solNoChao(m, x, z); }
    const telas = S.pecasDoEstadio(P).filter(p => p.classe === 'telão').length;
    reg('T7 a sombra do estádio pela planta: a máscara sai, os 4 telões nas peças e o campo ao sol de dia ≥ 40% (cobertura em anel)', `${telas} telões nas peças; campo ao sol ${fmt(100 * sol / tot, 0)}%`, '4; ≥ 40%', telas === 4 && sol / tot >= 0.4);
  }

  // T8 os fotógrafos
  {
    const l = FD.posicoesFotografos('media'), ruins = [];
    for (const f of l) for (const p of FD.pontosFotografo ? FD.pontosFotografo(f) : [{ x: f.x, y: 1, z: f.z, r: 0.3 }]) {
      const s = F.solidoEm(p.x, Math.max(p.y, 0.31 + 0.05), p.z, 0.05 + (p.r ?? 0), false);
      if (s && s !== 'chão') { ruins.push(`${s} (${fmt(f.x, 1)}, ${fmt(f.z, 1)})`); break; }
    }
    const meta = FD.FOTOGRAFOS?.quantos?.media ?? 20;
    reg(`T8 os fotógrafos atrás do gol: os ${meta} da Média colocados, fora dos sólidos`, `${l.length} colocados; ${ruins.length} em sólido${ruins.length ? ` (${ruins[0]})` : ''}`, `${meta}; 0`, l.length >= meta && ruins.length === 0);
  }
  ligar(null);

  // T9 o LED
  {
    const ruins = [], V = EM.EMOCAO.onda.vagas;
    const onda = (x, z, idade) => { const o = new Float32Array(4 * V); o.set([x, z, idade, 1]); for (let k = 1; k < V; k++) o.set([0, 0, EM.ONDA_INATIVA, 0], 4 * k); return o; };
    const calmo = { noite: 0, tempo: 10, excita: [0.2, 0.1], tensao: [0.1, 0], onda: onda(0, 0, EM.ONDA_INATIVA) };
    calmo.onda[3] = 0;
    const dia = [0, 1, 2, 3].map(k => TM.ledBrilho(30, -60, k, calmo));
    if (dia[3] > 0.1) ruins.push(`fachada de dia ${fmt(dia[3], 2)}`);
    if (Math.min(dia[0], dia[2]) < 0.5) ruins.push(`telas de dia ${fmt(dia[0], 2)}/${fmt(dia[2], 2)}`);
    // de noite: a fachada acesa, a faixa mais clara dando a volta (o máximo e o mínimo pela volta)
    const vals = [];
    for (let i = 0; i < 360; i++) { const th = (i * Math.PI) / 180; vals.push(TM.ledBrilho(100 * Math.cos(th), 100 * Math.sin(th), 3, { ...calmo, noite: 1 })); }
    const nMin = Math.min(...vals), nMax = Math.max(...vals);
    if (nMin < 0.8 || nMax - nMin < 0.2) ruins.push(`fachada de noite ${fmt(nMin, 2)}–${fmt(nMax, 2)}`);
    // sem lance (onda vazia), com a excitação alta: nada pisca (o mesmo valor em todo t)
    const semLance = [0, 0.13, 0.31, 0.77].map(t => TM.ledBrilho(40, -50, 0, { ...calmo, tempo: 10 + t, excita: [1, 0] }));
    if (Math.max(...semLance) - Math.min(...semLance) > 1e-9) ruins.push('pisca sem lance');
    // o gol em (52,5, 0): o pulso chega antes ao LED perto (a faixa do fundo +x) que ao longe (a do fundo −x), a 80 m/s
    const gol = { ...calmo, excita: [1, 0], tensao: [1, 0] };
    const chegada = (x, z) => { for (let a = 0; a < 5; a += 0.005) if (TM.ledBrilho(x, z, 0, { ...gol, onda: onda(52.5, 0, a) }) - dia[0] > 0.05) return a; return Infinity; };
    const tPerto = chegada(70, 0), tLonge = chegada(-70, 0), dPerto = Math.hypot(70 - 52.5, 0), dLonge = Math.hypot(-70 - 52.5, 0);
    if (!(tPerto < tLonge) || Math.abs(tPerto - dPerto / TM.LED_TM.vel) > 0.02 || Math.abs(tLonge - dLonge / TM.LED_TM.vel) > 0.02) ruins.push(`chegada perto ${fmt(tPerto, 2)} s / longe ${fmt(tLonge, 2)} s`);
    // pisca (a 2,2 Hz) e apaga: o pico logo depois da chegada, o vale meio período depois, < 5% em 4 τ
    const loc = a => TM.ledBrilho(70, 0, 0, { ...gol, onda: onda(52.5, 0, dPerto / TM.LED_TM.vel + a) }) - dia[0];
    const pico = loc(0), vale = loc(0.5 / TM.LED_TM.freq), fim = loc(4 * TM.LED_TM.tau);
    if (pico < 1 || vale > 0.05 * pico || fim > 0.05 * pico) ruins.push(`pico ${fmt(pico, 2)}, vale ${fmt(vale, 3)}, fim ${fmt(fim, 3)}`);
    // a chance: tensão 0,9 e excitação 0,6 (a defesa) — o pulso entre 15% e 50% do do gol
    const chance = TM.ledBrilho(70, 0, 0, { ...calmo, excita: [0.6, 0], tensao: [0.9, 0], onda: onda(52.5, 0, dPerto / TM.LED_TM.vel) }) - dia[0];
    if (chance < 0.15 * pico || chance > 0.5 * pico) ruins.push(`chance ${fmt(chance, 2)} (${fmt(100 * chance / pico, 0)}% do gol)`);
    // o GLSL: os uniforms com os nomes e os tipos da torcida e as constantes do JS
    const glsl = TM.ledGLSL(V), tor = fs.readFileSync(path.join(pastaJs, 'render/torcida.js'), 'utf8'), pose = fs.readFileSync(path.join(pastaJs, 'render/torcedor-pose.js'), 'utf8') + fs.readFileSync(path.join(pastaJs, 'render/onda-reacao.js'), 'utf8');
    for (const [u, tipo] of [['uTempo', 'float'], ['uExcita', 'vec2'], ['uTensao', 'vec2'], ['uOndaO', 'vec4']]) {
      if (!new RegExp(`uniform ${tipo} ${u}\\b`).test(glsl)) ruins.push(`GLSL sem uniform ${tipo} ${u}`);
      if (!tor.includes(`${u}:`)) ruins.push(`a torcida sem ${u}`);
      if (!new RegExp(`uniform ${tipo} ${u}\\b`).test(pose)) ruins.push(`o shader da torcida declara ${u} de outro tipo`);
    }
    for (const c of [TM.LED_TM.vel, TM.LED_TM.tau, TM.LED_TM.ganho, TM.LED_TM.corrida.forca]) if (!glsl.includes(String(c))) ruins.push(`GLSL sem a constante ${c}`);
    reg('T9 o LED: dia (fachada ≤ 0,1, telas ≥ 0,5) e noite (fachada ≥ 0,8, a volta); sem lance não pisca; o gol pela distância a 80 m/s, pisca e apaga; a chance 15–50%; o GLSL com os uniforms da torcida',
      ruins.length ? ruins.slice(0, 3).join('; ') : `dia ${dia.map(v => fmt(v, 2)).join('/')}; noite ${fmt(nMin, 2)}–${fmt(nMax, 2)}; chegada ${fmt(tPerto, 2)}/${fmt(tLonge, 2)} s; pico ${fmt(pico, 2)}; chance ${fmt(100 * chance / pico, 0)}%`, 'tudo', ruins.length === 0);
  }

  // T10 desempenho
  const [tPecas] = menor3(() => TM.pecasTM(P, 'alta'));
  reg('T10 desempenho em Node: a planta, os lugares e as peças do TM', `planta ${fmt(tPlanta, 0)} ms; lugares ${fmt(tLug, 0)} ms; peças ${fmt(tPecas, 1)} ms`, '≤ 150; ≤ 900; ≤ 60 ms', tPlanta <= 150 && tLug <= 900 && tPecas <= 60);
}
console.log(tabelaTexto(linhas));
console.log(`\nteste-estadio-tm: ${falhas ? `REPROVOU (${falhas})` : 'PASSOU'}`);
process.exit(falhas ? 1 : 0);
