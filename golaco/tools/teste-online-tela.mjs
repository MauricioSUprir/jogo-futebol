// Online 1×1, etapa 3 (contrato "Online 1×1" no CONTRATOS.md): a página do online no navegador — DUAS abas do mesmo
// Chromium (o mesmo contexto: um BroadcastChannel liga as duas, ?online=<sala>&transporte=bc&lado=0|1) jogando a mesma
// partida, a IA pelo controlado de cada lado (?ia=1: o bit IA o tempo todo; sem pessoa).
//   P1 as duas abrem e o jogo anda nas duas (passos > 0), sem erro no console;
//   P2 o MESMO jogo: os hashes guardados a cada 60 passos iguais nos passos que as duas têm (≥ 10 em comum), e o placar
//      igual no mesmo passo;
//   P3 a pausa combinada: A pausa — A para; B para sozinho (sem a entrada de A) e mostra "Pausado por"; A retoma — os dois
//      andam de novo e os hashes continuam iguais;
//   P4 o menu aberto NÃO para o jogo (online: a IA joga pelo meu controlado);
//   P5 a partida inteira (?min=0.25) acaba nas duas com o mesmo placar e o mesmo hash final;
//   P7 (item 32) o relógio do placar no fim: as duas abas com "Fim" no #relogio, no bloco parado (o mesmo lerRelogio do
//      quadroOnline nos dois aparelhos);
//   P6 a pausa no celular deitado (844×390, toque) cabe sem rolar com "Pausar a partida" e "Sair da partida", sem Replay,
//      Simular o resto, Reiniciar nem Modo de jogo.
//   P9 (item 58) o Pausar e o Sair da pausa pelo toque COM OUTRO DEDO PARADO NA TELA (o navegador não gera o click com dois
//      dedos: os dois agem no pointerup do mesmo dedo, toque-botao.js aoTocar) — o Pausar pausa; o 1º toque no Sair arma a
//      confirmação ("Toque de novo: sair"), sem sair.
//   P8 (item 30) a cena de substituição no online, em duas sessões próprias (568×320; a semente achada em Node em que as
//      trocas pedidas no 1º passo produzido saem numa bola morta cedo — hoje a 16, tick 380): cada aba pede a troca do SEU
//      time (A: 9 → 22; B: 109 → 122: a de B chega a A pelo canal confiável, como a do editor do outro jogador);
//      P8a a escolha do ANFITRIÃO vale nos dois (A ?substituicao=1, B ?substituicao=0): as duas abrem a cena no MESMO tick
//          (= o do Node), com os 2 pares e a faixa ENTRA/SAI;
//      P8b cada aba segura só a SUA simulação (0 passos com a cena) e a cena anda (não congela): a de B até o fim, sozinha;
//          depois as duas seguem;
//      P8c o "Pular" de A (aos ~1 s da cena) só pula a de A: B termina a sua; A espera parada no passo de B + D + 2 no máximo,
//          com "{B} ainda está vendo a cena" e nunca "A conexão parou", W.O. nem o sinal "instável" (desde o item 42; antes o selo
//          "Conexão instável") por ≥ 1 s;
//      P8d os hashes a cada 60 passos iguais (nenhuma dessincronia);
//      P8e com a opção desligada no anfitrião (A ?substituicao=0, B ?substituicao=1): nenhuma das duas abre a cena, as duas
//          mostram só a faixa ENTRA/SAI no mesmo tick e o jogo não para; hashes iguais;
//      (revisão do item 30, na sessão do P8a–P8d)
//      P8f o menu de A aberto na cena dele (aos ≥ 0,6 s): a cena segue andando (o menu não a congela no online) e nem um botão
//          do jogo (J = PASSE, segurado) nem o H a pulam — o H abre a Ajuda; Esc fecha a Ajuda e o menu, a cena continua;
//      P8g B em pé (320×568) por 6 s logo depois do fim da cena de A (o pulo), com a de B andando: a de B congela e A, esperando,
//          NÃO lê "Lado 1 ainda está vendo a cena" (B não a está vendo; a marca sai com o celular em pé). A conta do 1º quadro de
//          B em pé (+ 0,8 s + 2 quadros de A), nunca antes de 1,5 s do giro: o redimensionamento do Chromium sem GPU segura B por segundos e, até
//          o 1º pacote dele em pé, A só tem o de antes do giro (no CI do #674, com a marca);
//      P8h o fim da espera de A pela cena de B sem piscar: do último quadro da cena de B até o aviso de A sumir, nenhum
//          "ainda não voltou ao jogo" (a marca vai até o 1º passo de B depois da cena; com a entrada de B chegada o aviso sai
//          no mesmo quadro); e o aviso some;
//      P8i o sinal da conexão (item 42; antes o selo "Conexão instável", aceso à força) escondido com a cena
//          (html.em-substituicao): dentro da cena, nas duas abas, o estilo calculado dele é display: none.
//   P11 (itens 36 e 37) o mata-mata no online (?mataMata=pen nas duas abas, a semente achada em Node com o jogo empatado):
//      P11a os pênaltis no mesmo tick do Node, com as bolinhas e "Pênaltis" no relógio nas duas; P11b o fim da disputa com o
//      placar, o vencedor e o hash do Node, a faixa com os dois placares e "Fim"; P11c os hashes iguais, sem dessincronia.
//   P10 (item 129) o menu aberto no online não pula a COMEMORAÇÃO nem o REPLAY do gol, numa sessão própria (568×320; a semente
//      achada em Node com o 1º gol cedo, do time de A — hoje a 62, tick 1239; A com ?comemoracao=1&replay=1, B com os dois
//      desligados: só espera). Em cada cena, com o menu de A aberto (no online ele não congela as cenas), uma tecla ou botão
//      por vez, o menu reaberto antes de cada um:
//      P10a a comemoração: o P (a pausa) fecha o menu; o J (PASSE) segurado, o H (abre a Ajuda), o Esc (fecha a Ajuda e o
//           menu), o Enter (aperta o botão em foco) e o A do controle (idem) — a cena segue andando depois de cada um; com o
//           menu fechado, um J NOVO pula;
//      P10b o replay do gol (na saída, depois da comemoração): o mesmo, noutra ordem (A, Enter, H, Esc, J, P) — na base cada
//           cena cai numa tecla diferente; o J vem DEPOIS do H (o soltarTudo do H limparia o pulso dele): o replay segura a
//           simulação o tempo todo, então o pulso do J preso sem o limparPulsos do quadro sem passo reprova aqui sempre — na
//           comemoração só reprova se o A cair depois do gol + 149 (a simulação ainda anda antes disso: depende do tempo);
//      P10c o mesmo jogo nas duas abas (hashes a cada 60 passos) com as cenas e o menu.
//   R (item 44, `--so volta`) a VOLTA depois de recarregar, numa sessão própria (844×390; ?min=0.4, a IA pelos dois): B usa uma pausa
//      combinada e, no passo ~900, RECARREGA a aba (a marca da aba no sessionStorage: a partida já começou) e volta à partida:
//      R1 B volta sozinho: pede o log, refaz os passos sem desenhar com a tela de carregar ("Voltando à partida…") e segue; as
//         pausas que restavam a ele (2) voltam com o log;
//      R2 A esperando: nenhum W.O. oferecido e, com B refazendo, "Lado 1 está voltando à partida…";
//      R3 o MESMO passo e o MESMO hash: depois da volta as duas abas no mesmo passo (± D + 10) e os hashes a cada 60 passos
//         iguais, também os dos passos REFEITOS por B (antes da recarga);
//      R4 A (o anfitrião) recarrega também (no passo ~2100) e volta;
//      R5 a partida inteira acaba nas duas com o mesmo placar, os mesmos hashes (a cada 60 passos, até depois do apito) e a MESMA
//         súmula (a de quem voltou refeita pelos passos), sem dessincronia.
//      Desde o item 107 com a tela antes do jogo (&prepartida=1): R0 as duas escalações mudadas nela (o PRONTO do editor pela API)
//         nos dois mundos e o hash do tick 0 igual; o R3 confere também as formações de quem voltou (o log leva as escalações).
//   P12 (item 42) o sinal da conexão no HUD (3 barras sem texto no lugar do selo "Conexão instável"), numa sessão própria (844×390,
//      toque, entalhe; a rede de mentira do BroadcastChannel: __golaco.online.redeTeste, só nos testes):
//      P12a lugar e forma em 844×390, 568×320 e 1280×720: dentro do #hud, 3 barras em SVG, 0 caracteres, role img com o nome,
//           na altura do ícone do ≡ (± 1 px), a 4–8 px dele, dentro da área segura, sem pegar toque;
//      P12b a leitura segue a rede: A atrasa tudo o que sai 700 ms — a mediana do RTT de B sobe ≥ 500 ms (sobre a base estável: 8
//           leituras depois dos redimensionamentos do P12a e duas seguidas a ≤ 60 ms) e as duas mostram 1 barra
//           (sem piscar: 'ok'); sem o atraso, a mediana volta;
//      P12c sem pacote: A corta os pacotes do jogo — B mostra 'instavel' (a 1ª barra piscando: a animação) em ≤ 2,5 s (o
//           'instavel' do online.js com 0,75 s + a leitura a cada 0,5 s + o quadro lento) e sai dele quando A volta;
//      P12d 2 leituras por segundo (≤ 2,2 por segundo de relógio) e o DOM escrito só quando muda (nenhuma escrita do mesmo valor);
//      P12e as cores pelo estado (forçado: __golaco.online.sinalDeTeste): 3 verdes; 2 âmbar + 1 apagada; 1 vermelha + 2 apagadas;
//           'instavel' com a 1ª piscando e, com "reduzir movimento", parada; 'medindo' todas apagadas;
//      P12f some com a pausa aberta, o replay, a comemoração, a substituição, a cena e a faixa do fim (como o ≡);
//      P12g o mesmo jogo nas duas com a rede de mentira (hashes a cada 60 passos), sem dessincronia.
//   P13 (item 98) a pausa nova no online, numa sessão própria (PC 1280×720 sem toque, o controle de mentira window.__pad):
//      P13a A pausa (a pausa combinada) e B abre a pausa: o aviso "Pausado por" de B sai com ela aberta e volta quando ela fecha;
//           os segundos do outro na linha dos comandos de B (m:ss, contando para baixo), não no título; em 844×390 e 568×320, no
//           título da faixa (sem cortar o nome), não nos comandos;
//      P13b A abre a pausa: o item "Pausar a partida" virou "Continuar a partida"; o clique de verdade nele continua (a contagem de
//           3 s e a pausa fecha) e os dois voltam a andar; o item volta a "Pausar a partida" com "2 restantes";
//      P13c o Sair armado de A pelo meio de verdade: o clique do mouse ("Clique de novo: sair"), o Enter ("Enter de novo: sair") e o
//           Ⓐ do controle ("Ⓐ de novo: sair", o disco), sem sair; o mesmo jogo nas duas (hashes).
//   node tools/teste-online-tela.mjs [--so principal|p8|p10|p11|p12|p13|volta]
import { servidor, abrir } from './lib/navegador.mjs';

const args = process.argv.slice(2);
const SO = (() => { const i = args.indexOf('--so'); return i >= 0 ? String(args[i + 1] ?? '') : ''; })();
const roda = nome => !SO || SO.split(',').includes(nome);
const res = [];
const meta = (nome, medido, ok) => res.push({ nome, medido, ok: !!ok });
const srv = await servidor(0);
const erros = [];
const t0 = Date.now();
const esperar = ms => new Promise(r => setTimeout(r, ms));
function comparar(x, y) {
  const mx = new Map(x.hashes), comuns = y.hashes.filter(([n]) => mx.has(n));
  const difs = comuns.filter(([n, h]) => mx.get(n) !== h).length;
  return { comuns: comuns.length, difs, ultimo: comuns.length ? comuns[comuns.length - 1][0] : null };
}

if (roda('principal')) {
const s = await abrir({ largura: 844, altura: 390, dpr: 1, toque: true });
const sala = 'teste' + Date.now();
const q = lado => `${srv.url}index.html?online=${sala}&transporte=bc&lado=${lado}&ia=1&semente=7&min=0.25&q=baixa&replay=0&comemoracao=0&prejogo=0&D=4`;
const A = s.pagina;
const B = await s.contexto.newPage();
for (const [p, nome] of [[A, 'A'], [B, 'B']]) {
  p.on('pageerror', e => erros.push(`${nome}: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error') erros.push(`${nome}: ${m.text()}`); });
}
await Promise.all([A.goto(q(0), { waitUntil: 'load' }), B.goto(q(1), { waitUntil: 'load' })]);
const pronto = p => p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online, null, { timeout: 180000 });
await Promise.all([pronto(A), pronto(B)]);
const est = p => p.evaluate(() => { const o = window.__golaco.online; return { n: o.n, D: o.D, rtt: o.rtt, hashes: o.hashes, placar: o.placar, estado: o.estado, tick: o.tick, pausado: o.pausado, conexao: o.conexao }; });
// o Chromium sem GPU daqui desenha ~12 quadros/s com uma aba e ~6 com duas (5 passos por quadro no máximo): o teste espera
// PASSOS, não tempo
const ate = (p, n, ms = 120000) => p.waitForFunction(k => (window.__golaco.online?.n ?? 0) >= k, n, { timeout: ms }).then(() => true, () => false);

// P1
await Promise.all([ate(A, 120), ate(B, 120)]);
let a = await est(A), b = await est(B);
meta('P1 as duas abas jogam (passos > 0 nas duas)', `A ${a.n} · B ${b.n} passos (D ${a.D}/${b.D}, RTT ${a.rtt?.toFixed?.(0) ?? '—'} ms)`, a.n > 60 && b.n > 60);

// P2
await Promise.all([ate(A, 660), ate(B, 660)]);
a = await est(A); b = await est(B);
let c = comparar(a, b);
meta('P2 o mesmo jogo nas duas (hashes a cada 60 passos)', `${c.difs} diferentes de ${c.comuns} em comum`, c.comuns >= 5 && c.difs === 0);

// P3 pausa combinada. Pelos QUADROS de cada aba, não pelo relógio (item 81: com a máquina carregada a aba B, a ~0,7–6 quadros
// por segundo, ainda gastava a sobra dos passos de A depois dos 2,5 s): cada uma tem de ficar com o MESMO n em 3 quadros
// seguidos dela (até 60 s) e, depois, em mais 10 quadros dela; a aba que não para (a pausa que não chega a B) nunca fica
// igual e reprova
const quadrosDe = (p, k) => p.evaluate(k => new Promise(ok => { let q = 0; const f = () => (++q >= k ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
const parada = async (p, ms = 60000) => {
  const t0 = Date.now();
  let ult = -1, iguais = 0;
  while (Date.now() - t0 < ms) {
    const n = (await est(p)).n;
    iguais = n === ult ? iguais + 1 : 0; ult = n;
    if (iguais >= 3) return true;
    await quadrosDe(p, 1);
  }
  return false;
};
await A.evaluate(() => window.__golaco.online.pausar());
await Promise.all([parada(A), parada(B)]);
const a1 = await est(A), b1 = await est(B);
await Promise.all([quadrosDe(A, 10), quadrosDe(B, 10)]);
const a2 = await est(A), b2 = await est(B);
const textoB = await B.evaluate(() => document.getElementById('online-aviso')?.hidden ? '' : document.getElementById('online-aviso')?.textContent ?? '');
const paradoA = a2.n === a1.n, paradoB = b2.n === b1.n;
await A.evaluate(() => window.__golaco.online.retomar());
await Promise.all([ate(A, a2.n + 120), ate(B, b2.n + 120)]);
const a3 = await est(A), b3 = await est(B);
c = comparar(a3, b3);
meta('P3 pausa: A e B param, B mostra "Pausado por", depois os dois andam e seguem iguais', `parados ${paradoA}/${paradoB} · B: "${textoB.slice(0, 40)}" · depois ${a3.n - a2.n}/${b3.n - b2.n} passos · ${c.difs}/${c.comuns}`,
  paradoA && paradoB && /Pausado por/.test(textoB) && a3.n > a2.n + 60 && b3.n > b2.n + 60 && c.difs === 0);

// P4 menu aberto não para
await B.evaluate(() => window.__golaco.abrirMenu());
await esperar(300);
const menuAberto = await B.evaluate(() => !document.getElementById('menu')?.hidden);
const b4 = await est(B);
const andou = await ate(B, b4.n + 60, 60000);
const b5 = await est(B);
// P6 a pausa do online no celular deitado
const pausa = await B.evaluate(() => {
  const vis = sel => { const e = document.querySelector(sel); return !!e && !e.hidden && e.offsetParent !== null; };
  const corpo = document.querySelector('#menu .menu-corpo');
  return { pausar: vis('#btn-online-pausar'), sair: vis('#btn-online-sair'), replay: vis('#menu [data-cmd="replay"]'), simular: vis('#btn-simular-resto'),
    reiniciar: vis('#btn-reiniciar-partida'), modos: vis('#btn-modos'), rola: corpo ? corpo.scrollHeight - corpo.clientHeight : 0 };
});
meta('P4 o menu aberto não para o jogo (a IA joga pelo meu controlado)', `menu ${menuAberto ? 'aberto' : 'fechado'} · ${b5.n - b4.n} passos com ele aberto`, menuAberto && andou);
meta('P6 a pausa do online (844×390): Pausar e Sair; sem Replay, Simular, Reiniciar, Modo de jogo; sem rolar', JSON.stringify(pausa),
  pausa.pausar && pausa.sair && !pausa.replay && !pausa.simular && !pausa.reiniciar && !pausa.modos && pausa.rola <= 0);
// P9 o Pausar e o Sair pelo toque com outro dedo parado na tela. O dedo parado fica no título da faixa (nada acontece ali: nem
// fecha a pausa nem toca num item — perto da lista, o ajuste do toque do Chromium o levava ao item mais próximo, que agia ao
// soltar). O touchEnd do CDP solta os dois (os dois pointerup chegam com dois dedos na sequência: o click não vem)
{
  const cdpB = await s.contexto.newCDPSession(B);
  const toque = (type, pts) => cdpB.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const ponto = sel => B.evaluate(sl => { const e = document.querySelector(sl); if (!e || e.hidden || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const dedo = await B.evaluate(() => { const l = document.querySelector('#menu .janela-topo h2').getBoundingClientRect(); return { x: Math.round(l.left + l.width / 2), y: Math.round(l.top + l.height / 2), id: 1, radiusX: 1, radiusY: 1 }; });
  const comOutroDedo = async sel => {
    const p = await ponto(sel);
    if (!p) return false;
    await toque('touchStart', [dedo]);
    await toque('touchStart', [dedo, { x: p.x, y: p.y, id: 2, radiusX: 1, radiusY: 1 }]);
    await esperar(120);
    await toque('touchEnd', []);
    return true;
  };
  await B.evaluate(() => window.__golaco.abrirMenu());
  await esperar(200);
  const p0 = await B.evaluate(() => window.__golaco.online.pausasRestam);
  const tocouP = await comOutroDedo('#btn-online-pausar');
  await esperar(300);
  const pz = await B.evaluate(() => ({ pausado: window.__golaco.online.pausado, restam: window.__golaco.online.pausasRestam, menu: !document.getElementById('menu').hidden }));
  await B.evaluate(() => window.__golaco.online.retomar());
  await B.evaluate(() => window.__golaco.abrirMenu());
  await esperar(200);
  const tocouS = await comOutroDedo('#btn-online-sair');
  await esperar(200);
  const sair = await B.evaluate(() => ({ texto: (document.querySelector('#btn-online-sair .item-txt') ?? document.getElementById('btn-online-sair')?.firstChild)?.textContent ?? '', estado: window.__golaco.online.estado }));
  meta('P9 o Pausar e o Sair da pausa pelo toque com outro dedo parado na tela (item 58)',
    `Pausar ${tocouP ? 'tocado' : 'NÃO achado'}: pausado ${pz.pausado}, pausas ${p0} → ${pz.restam}, pausa ${pz.menu ? 'aberta' : 'fechada'} · Sair ${tocouS ? 'tocado' : 'NÃO achado'}: "${sair.texto.trim()}" (${sair.estado})`,
    tocouP && pz.pausado && pz.restam === p0 - 1 && tocouS && /Toque de novo: sair/.test(sair.texto) && sair.estado !== 'fim');
  await cdpB.detach().catch(() => {});
}
await B.evaluate(() => document.querySelector('#menu [data-cmd="continuar"]')?.click());

// P5 a partida inteira
const fim = p => p.waitForFunction(() => window.__golaco.online?.estado === 'fim', null, { timeout: 240000 }).then(() => true, () => false);
const [fa, fb] = await Promise.all([fim(A), fim(B)]);
await esperar(1000);
a = await est(A); b = await est(B);
const hf = await Promise.all([A.evaluate(() => window.__golaco.hash()), B.evaluate(() => window.__golaco.hash())]);
c = comparar(a, b);
meta('P5 a partida inteira acaba nas duas com o mesmo placar e o mesmo jogo', `fim ${fa}/${fb} · placar ${a.placar.join('×')} / ${b.placar.join('×')} · ${c.difs} diferentes de ${c.comuns}`,
  fa && fb && a.placar.join() === b.placar.join() && c.difs === 0 && c.comuns >= 20);
const relFim = await Promise.all([A, B].map(p => p.evaluate(() => { const r = document.getElementById('relogio'), b = document.getElementById('placar-relogio'); return { txt: r?.textContent.trim() ?? '', parado: !!b?.classList.contains('parado'), vis: !!b && !b.hidden }; })));
meta('P7 o relógio do placar no fim: "Fim" no bloco parado nas duas abas (item 32)', relFim.map((x, i) => `${i ? 'B' : 'A'} "${x.txt}"${x.parado ? ' parado' : ''}${x.vis ? '' : ' (escondido)'}`).join(' · '),
  relFim.every(x => x.vis && x.txt === 'Fim' && x.parado));
void hf;

await s.navegador.close();
}

if (roda('p8')) await secaoP8();
if (roda('p10')) await secaoP10();
if (roda('p11')) await secaoP11();
if (roda('volta')) await secaoVolta();
if (roda('p12')) await secaoP12();
if (roda('p13')) await secaoP13();

meta('erros no console', erros.length ? erros.slice(0, 3).join(' | ') : '0', erros.length === 0);
await srv.fechar();
for (const r of res) console.log(`${r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome}: ${r.medido}`);
const falhas = res.filter(r => !r.ok).length;
console.log(`\nteste-online-tela: ${falhas ? `REPROVOU (${falhas} itens)` : 'PASSOU'} em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(falhas ? 1 : 0);

// ------------------------------------------------------------------------------------------------ P8 (item 30)
/**
 * A semente em Node, como as abas jogam com ?ia=1&D=4 (os 4 primeiros passos com as entradas neutras do atraso D e depois o
 * bit IA nos dois times: online.js passoOnline — hash Node = página), em que as duas trocas pedidas no 1º passo produzido (o
 * passo 4: a do time 0, 9 → 22, e a do time 1, 109 → 122) saem numa bola morta antes do intervalo e até o tick 1500. Começa
 * pela 16 (tick 380 hoje). {semente, tick} ou null.
 */
async function sementeSubst(min) {
  const P = await import('../js/partida.js'), O = await import('../js/online.js');
  const fns = { passoPartida: P.passoPartida, entradaDemoPartida: P.entradaDemoPartida };
  const ia = { 0: { x: 0, z: 0, botoes: 0, ia: true }, 1: { x: 0, z: 0, botoes: 0, ia: true } };
  const neutra = { 0: { x: 0, z: 0, botoes: 0 }, 1: { x: 0, z: 0, botoes: 0 } };
  const ed = (m, t, sai, entra) => {
    const st = m.times[t], vagas = { ...st.vagas }, v = Object.keys(vagas).find(k => vagas[k] === sai);
    if (v) vagas[v] = entra;
    return { tipo: 'editarTime', time: t, base: st.versao, formacao: st.formacao, vagas, substituicoes: [{ sai, entra }], tatica: { ...st.tatica } };
  };
  for (const semente of [16, ...Array.from({ length: 60 }, (_, i) => i + 1).filter(k => k !== 16)]) {
    const m = P.criarPartida({ semente, humanos: [0, 1], minutosPorTempo: min });
    m.online = true;
    for (let n = 0; m.tick < 1500; n++) {
      const ev = O.passoOnline(m, n < 4 ? neutra : ia, n === 4 ? [ed(m, 0, 9, 22), ed(m, 1, 109, 122)] : null, fns) ?? [];
      if (ev.some(e => e.tipo === 'intervalo')) break;
      const tr = ev.filter(e => e.tipo === 'substituicao');
      if (tr.length) { if (tr.length === 2 && m.partida.estado !== 'intervalo') return { semente, tick: m.tick }; break; }
    }
  }
  return null;
}

/**
 * Duas abas (568×320, toque; a tela pequena anda mais passos por segundo) jogando a semente com a IA pelos dois controlados.
 * Um vigia em cada aba (addInitScript: desde o 1º quadro) pede a troca do SEU time no 1º quadro com o jogo pronto (passo 0;
 * pela API de teste, o mesmo caminho do editor: edicaoNaFila) e anota por quadro [Date.now(), passo, tick, cena ativa,
 * tempo da cena, tick da cena, pares, aviso, sinal "instável" à vista (item 42; antes o selo), faixa ENTRA/SAI (pares na faixa)]; em A,
 * com `pularA`, pula a
 * própria cena pela API (o pularSubst do "Pular") quando o tempo dela passa de pularA s.
 */
async function sessaoSubst({ semente, min, substA, substB, pularA = null, tick, roteiro = null }) {
  const s = await abrir({ largura: 568, altura: 320, dpr: 1, toque: true });
  await s.contexto.addInitScript(cfg => {
    const V = window.__vigia = { log: [], pediu: null, pulou: null, total: null, sonda: null };
    const emPe = window.matchMedia('(orientation: portrait)');
    const lado = new URLSearchParams(location.search).get('lado');
    const volta = () => {
      requestAnimationFrame(volta);
      const g = window.__golaco;
      if (!g || !g.pronto || !g.online) return;
      const o = g.online, cs = g.cenaSubst;
      if (V.pediu == null) V.pediu = { n: o.n, r: g.substituicaoDeTeste({ parada: null, pares: lado === '0' ? [{ sai: 9, entra: 22, time: 0 }] : [{ sai: 109, entra: 122, time: 1 }] }) };
      let e = cs.estado;
      if (e && V.total == null) V.total = e.total;
      // (com o roteiro, A só pula depois dele: window.__roteiroA)
      if (lado === '0' && cfg.pularA != null && e && V.pulou == null && e.tempo >= cfg.pularA && (!cfg.roteiro || window.__roteiroA)) { V.pulou = { t: Date.now(), tempo: e.tempo, n: o.n }; cs.pular(); e = cs.estado; }
      const av = document.getElementById('online-aviso'), sel = document.getElementById('online-sinal'), fx = cs.faixa();
      // P8i: na cena, o estilo calculado do sinal (item 42: ele fica sempre no #hud; a cena o esconde pelo CSS)
      if (cs.ativo && sel && V.sonda == null) { const h = sel.hidden; sel.hidden = false; V.sonda = getComputedStyle(sel).display; sel.hidden = h; }
      const instavel = !!sel && !sel.hidden && sel.dataset.estado === 'instavel' && getComputedStyle(sel).display !== 'none';
      V.log.push([Date.now(), o.n, o.tick, cs.ativo ? 1 : 0, e ? e.tempo : null, e ? e.tick : null, e ? e.pares.length : 0,
        av && !av.hidden ? av.textContent.trim().slice(0, 120) : '', instavel ? 1 : 0, fx.visivel ? fx.n : 0,
        emPe.matches && document.documentElement.classList.contains('com-toque') ? 1 : 0]);
    };
    requestAnimationFrame(volta);
  }, { pularA, roteiro: !!roteiro });
  const sala = 'subst' + Date.now();
  const url = (lado, sub) => `${srv.url}index.html?online=${sala}&transporte=bc&lado=${lado}&ia=1&semente=${semente}&min=${min}&q=baixa&replay=0&comemoracao=0&prejogo=0&D=4&substituicao=${sub ? 1 : 0}`;
  const pA = s.pagina, pB = await s.contexto.newPage();
  for (const [p, nome] of [[pA, 'A'], [pB, 'B']]) {
    p.on('pageerror', e => erros.push(`P8 ${nome}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') erros.push(`P8 ${nome}: ${m.text()}`); });
  }
  const ler = p => p.evaluate(() => {
    const g = window.__golaco, o = g.online;
    return { n: o.n, D: o.D, dessinc: o.dessinc, hashes: o.hashes, ligada: g.cenaSubst.ligada(), V: window.__vigia,
      feitas: [g.estadoTime(0)?.subs?.feitas ?? 0, g.estadoTime(1)?.subs?.feitas ?? 0] };
  });
  try {
    await Promise.all([pA.goto(url(0, substA), { waitUntil: 'load' }), pB.goto(url(1, substB), { waitUntil: 'load' })]);
    await Promise.all([pA, pB].map(p => p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online, null, { timeout: 300000 })));
    // as duas trocas feitas e a cena (se houver) acabada nas duas, e as duas 120 passos depois do tick dela
    const depois = p => p.waitForFunction(k => {
      const g = window.__golaco, o = g.online;
      return !g.cenaSubst.ativo && (o?.n ?? 0) >= k;
    }, (tick ?? 1500) + 120, { timeout: 420000, polling: 250 }).then(() => true, () => false);
    // (o roteiro anda junto: ele age durante a cena, antes do `depois`)
    const rot = roteiro ? roteiro(pA, pB).catch(e => ({ erro: String(e?.message ?? e).slice(0, 200) })) : null;
    const ok = await Promise.all([depois(pA), depois(pB)]);
    const R = rot ? await rot : null;
    const [a, b] = await Promise.all([ler(pA), ler(pB)]);
    return { ok, a, b, R };
  } finally { await s.navegador.close(); }
}

/**
 * (revisão do item 30) O roteiro da sessão P8a–P8d, junto com ela: o menu de A aberto na cena dele (P8f: Esc, J segurado, H,
 * Esc até fechar; só depois A pula — window.__roteiroA) e, logo depois do pulo de A, B em pé por 6 s (P8g: 320×568, com toque =
 * o celular em pé). {menu: {antes, aberto, botao, ajuda, fechou}, retrato: {cenaIni, t0, t1, cenaFim}, erro}.
 */
async function roteiroP8(pA, pB) {
  const R = { menu: null, retrato: null, erro: null };
  const quadros = async (p, k) => {
    const n0 = await p.evaluate(() => window.__vigia.log.length);
    await p.waitForFunction(([n0, k]) => window.__vigia.log.length >= n0 + k, [n0, k], { timeout: 120000, polling: 'raf' });
  };
  const st = () => pA.evaluate(() => {
    const g = window.__golaco, e = g.cenaSubst.estado;
    return { cena: g.cenaSubst.ativo, tempo: e ? e.tempo : null, menu: !document.getElementById('menu').hidden, ajuda: !document.getElementById('ajuda').hidden };
  });
  try {
    await pA.waitForFunction(() => { const e = window.__golaco?.cenaSubst?.estado; return !!e && e.tempo >= 0.6; }, null, { timeout: 420000, polling: 'raf' });
    const M = R.menu = { antes: await st() };
    await pA.keyboard.press('Escape');
    await pA.waitForFunction(() => !document.getElementById('menu').hidden, null, { timeout: 60000, polling: 'raf' });
    M.aberto = await st();
    // um botão do jogo (J = PASSE) segurado com o menu aberto
    await pA.keyboard.down('KeyJ'); await quadros(pA, 3); await pA.keyboard.up('KeyJ'); await quadros(pA, 2);
    M.botao = await st();
    // H com o menu aberto = a Ajuda
    await pA.keyboard.press('KeyH'); await quadros(pA, 3);
    M.ajuda = await st();
    // Esc (voltar) até a Ajuda e o menu fecharem
    for (let k = 0; k < 4; k++) { const x = await st(); if (!x.menu && !x.ajuda) break; await pA.keyboard.press('Escape'); await quadros(pA, 2); }
    M.fechou = await st();
  } catch (e) { R.erro = `menu: ${String(e?.message ?? e).slice(0, 120)}`; }
  finally { await pA.evaluate(() => { window.__roteiroA = true; }).catch(() => {}); }
  try {
    // (a cena de A acabou — pelo pulo; numa versão em que o menu a pulasse, por ele — e A espera a de B)
    await pA.waitForFunction(() => !window.__golaco.cenaSubst.ativo && window.__vigia.log.some(l => l[3] === 1), null, { timeout: 120000, polling: 250 });
    const cenaB = () => pB.evaluate(() => window.__golaco.cenaSubst.ativo);
    const G = R.retrato = { cenaIni: await cenaB(), t00: Date.now() };
    await pB.setViewportSize({ width: 320, height: 568 });
    G.t0 = Date.now();
    // (o 1º quadro de B em pé: é nele que o pacote de B sai sem a marca da cena. No Chromium sem GPU o redimensionamento segura
    // os quadros de B por segundos — no CI do #674, mais que a folga fixa de 1,5 s, e A ainda lia a marca do último pacote de
    // antes do giro. Os 6 s em pé contam daí)
    await pB.waitForFunction(t0 => window.__vigia.log.some(l => l[0] >= t0 && l[10] === 1), G.t0, { timeout: 30000, polling: 100 }).catch(() => {});
    G.tPe = await pB.evaluate(t0 => { const l = window.__vigia.log.find(x => x[0] >= t0 && x[10] === 1); return l ? l[0] : null; }, G.t0);
    await esperar(6000);
    G.cenaFim = await cenaB();
    G.t1 = Date.now();
    await pB.setViewportSize({ width: 568, height: 320 });
    G.t11 = Date.now();
  } catch (e) { R.erro = (R.erro ? `${R.erro} | ` : '') + `retrato: ${String(e?.message ?? e).slice(0, 120)}`; }
  return R;
}

/** As janelas (Date.now()) em que a cena esteve ativa no log de uma aba: [{i0, i1, t0, t1}] (i1 = o 1º quadro sem ela). */
function janelasCena(log) {
  const out = [];
  for (let i = 0; i < log.length; i++) {
    if (log[i][3] !== 1 || (i > 0 && log[i - 1][3] === 1)) continue;
    let k = i; while (k < log.length && log[k][3] === 1) k++;
    out.push({ i0: i, i1: k, t0: log[i][0], t1: k < log.length ? log[k][0] : log[log.length - 1][0] });
  }
  return out;
}
// (declarações de função: a seção roda antes desta linha do arquivo — o fim do teste fica no meio dele)
function f1(x) { return x == null ? '—' : x.toFixed(1); }
function f2(x) { return x == null ? '—' : x.toFixed(2); }

async function secaoP8() {
  const MIN = 1;
  const SS = await sementeSubst(MIN);
  if (!SS) { meta('P8 a semente com as duas trocas cedo (Node)', 'nenhuma das 60 sementes até o tick 1500', false); return; }
  // ---- P8a–P8d: a cena ligada no anfitrião
  try {
    const r = await sessaoSubst({ semente: SS.semente, min: MIN, substA: true, substB: false, pularA: 1.0, tick: SS.tick, roteiro: roteiroP8 });
    const { a, b, R } = r, LA = a.V.log, LB = b.V.log;
    const ja = janelasCena(LA), jb = janelasCena(LB);
    const ca = ja[0] ? LA[ja[0].i0] : null, cb = jb[0] ? LB[jb[0].i0] : null;
    // P8a: o mesmo tick nas duas (= Node), os 2 pares, a faixa na cena; B com ?substituicao=0 segue o anfitrião
    const faixaA = ja[0] ? LA.slice(ja[0].i0, ja[0].i1).some(l => l[9] >= 1) : false, faixaB = jb[0] ? LB.slice(jb[0].i0, jb[0].i1).some(l => l[9] >= 1) : false;
    meta('P8a a escolha do anfitrião vale nos dois (A ?substituicao=1, B ?substituicao=0): as duas abrem a cena no MESMO tick, com os 2 pares (a troca de B veio pelo canal) e a faixa ENTRA/SAI',
      `semente ${SS.semente} (Node: tick ${SS.tick}); pedidas no passo ${a.V.pediu?.n ?? '—'}/${b.V.pediu?.n ?? '—'}; ligada ${a.ligada}/${b.ligada}; cena A ${ca ? `tick ${ca[5]}, ${ca[6]} pares` : 'NÃO'} · B ${cb ? `tick ${cb[5]}, ${cb[6]} pares` : 'NÃO'}; faixa ${faixaA}/${faixaB}; trocas feitas ${a.feitas.join('+')} / ${b.feitas.join('+')}`,
      r.ok.every(Boolean) && a.ligada === true && b.ligada === true && !!ca && !!cb && ca[5] === cb[5] && ca[5] === SS.tick && ca[6] === 2 && cb[6] === 2 && faixaA && faixaB && ja.length === 1 && jb.length === 1);
    // P8b: cada aba segura só a sua (0 passos com a cena) e a cena anda; a de B até o fim (sozinha), a de A até o pulo
    const passos = (L, j) => (j ? new Set(L.slice(j.i0, j.i1).map(l => l[1])).size - 1 : null);
    const tempos = (L, j) => (j ? L.slice(j.i0, j.i1).map(l => l[4]).filter(x => x != null) : []);
    const tA = tempos(LA, ja[0]), tB = tempos(LB, jb[0]);
    // (o tempo da cena de A no quadro do pulo entra: depois do pulo o quadro já é anotado sem a cena)
    if (a.V.pulou) tA.push(a.V.pulou.tempo);
    const maxA = tA.length ? Math.max(...tA) : null, maxB = tB.length ? Math.max(...tB) : null, totB = b.V.total;
    const distA = new Set(tA).size, distB = new Set(tB).size;
    meta('P8b cada aba segura só a SUA simulação (0 passos com a cena) e a cena anda: a de B até o fim, sozinha; a de A até o pulo; depois as duas seguem',
      `A: ${passos(LA, ja[0]) ?? '—'} passos com a cena, tempo até ${f2(maxA)} s (${distA} valores), pulou ${a.V.pulou ? `aos ${f2(a.V.pulou.tempo)} s` : 'não'} · B: ${passos(LB, jb[0]) ?? '—'} passos, tempo até ${f2(maxB)} de ${f2(totB)} s (${distB} valores), pulou ${b.V.pulou ? 'sim' : 'não'}; depois ${a.n}/${b.n} passos (cena no ${ca?.[5] ?? '—'})`,
      !!ja[0] && !!jb[0] && passos(LA, ja[0]) === 0 && passos(LB, jb[0]) === 0 && !!a.V.pulou && maxA >= 1.0 && distA >= 3
      && !b.V.pulou && totB != null && maxB >= totB - 0.2 && distB >= 10 && r.ok.every(Boolean) && a.n >= ca[5] + 120 && b.n >= cb[5] + 120);
    // P8c: A pulou e espera a cena de B (do pulo ao fim da de B): parada no passo de B + D + 2 no máximo; o aviso diz que B
    // ainda está vendo a cena e nunca "A conexão parou" nem W.O.; o sinal "instável" (item 42; antes o selo) nunca por ≥ 1 s
    let p8c = { ok: false, txt: 'sem as duas cenas' };
    if (ja[0] && jb[0] && a.V.pulou) {
      const tIni = a.V.pulou.t, tFim = jb[0].t1;
      const nB = LB[jb[0].i0][1], Dmax = Math.max(a.D ?? 0, b.D ?? 0);
      const janA = LA.filter(l => l[0] >= tIni && l[0] < tFim);
      const maxNA = janA.length ? Math.max(...janA.map(l => l[1])) : null;
      const avisos = [...new Set(janA.map(l => l[7]).filter(Boolean))];
      const ruins = avisos.filter(t => /conexão parou|W\.O\./i.test(t));
      const cena = avisos.some(t => /Lado 1 ainda está vendo a cena/.test(t));
      // o sinal "instável" por mais tempo seguido (ms) — fora do giro de B (P8g: o redimensionamento do Chromium sem GPU segura os
      // quadros de B por segundos — sem pacote; o giro é perturbação do teste, não a espera pela cena), que fica informativo
      const G = R?.retrato, noGiro = l => !!G && G.t00 != null && l[0] >= G.t00 - 500 && l[0] <= (G.t11 ?? G.t1 ?? G.t00) + 3000;
      const seloRun = L => {
        let max = 0, ini = null;
        for (const l of L) { if (l[8]) { if (ini == null) ini = l[0]; max = Math.max(max, l[0] - ini); } else ini = null; }
        return max;
      };
      const fora = janA.filter(l => !noGiro(l)), giro = janA.filter(noGiro);
      const seloMax = seloRun(fora), seloGiro = seloRun(giro);
      const seloQ = fora.filter(l => l[8]).length;
      p8c = {
        ok: maxNA != null && maxNA <= nB + Dmax + 2 && !ruins.length && cena && seloMax < 1000 && (tFim - tIni) >= 2000,
        txt: `espera de A ${f1((tFim - tIni) / 1000)} s: passo de A até ${maxNA ?? '—'} (B parado no ${nB}, D ${a.D}/${b.D}); avisos ${avisos.map(t => `"${t}"`).join(' · ') || 'nenhum'}; sinal instável em ${seloQ} quadros fora do giro de B (o maior trecho ${f1(seloMax / 1000)} s; no giro, informativo, ${f1(seloGiro / 1000)} s em ${giro.filter(l => l[8]).length} quadros)`,
      };
    }
    meta('P8c o "Pular" de A só pula a dele: A espera a cena de B parada (≤ o passo de B + D + 2), com "Lado 1 ainda está vendo a cena", nunca "A conexão parou" nem W.O., e sem o sinal "instável" por ≥ 1 s', p8c.txt, p8c.ok);
    // P8d: hashes iguais passando do tick da cena
    const c = comparar(a, b);
    meta('P8d o mesmo jogo nas duas com a cena (hashes a cada 60 passos)', `${c.difs} diferentes de ${c.comuns} em comum (até o passo ${c.ultimo ?? '—'}); dessincronia ${a.dessinc ? 'SIM' : 'não'}/${b.dessinc ? 'SIM' : 'não'}`,
      c.comuns >= 5 && c.difs === 0 && c.ultimo != null && c.ultimo > SS.tick && !a.dessinc && !b.dessinc);
    // P8f: o menu de A aberto na cena dele
    {
      const M = R?.menu, tx = x => (x ? `${x.cena ? 'cena' : 'SEM cena'} ${f2(x.tempo)} s${x.menu ? ', menu' : ''}${x.ajuda ? ', Ajuda' : ''}` : '—');
      const ok = !!M && !!M.aberto && !!M.botao && !!M.ajuda && !!M.fechou && M.aberto.menu && M.aberto.cena && M.botao.cena && M.ajuda.cena
        && M.ajuda.ajuda && M.fechou.cena && !M.fechou.menu && !M.fechou.ajuda && M.ajuda.tempo > M.aberto.tempo && M.fechou.tempo > M.ajuda.tempo;
      meta('P8f o menu de A aberto na cena dele: a cena segue andando e nem o J (PASSE, segurado) nem o H a pulam — o H abre a Ajuda; o Esc fecha a Ajuda e o menu com a cena ainda andando',
        M ? `antes: ${tx(M.antes)} · menu aberto: ${tx(M.aberto)} · depois do J: ${tx(M.botao)} · depois do H: ${tx(M.ajuda)} · fechado: ${tx(M.fechou)}${R?.erro ? ` (${R.erro})` : ''}` : `sem o roteiro${R?.erro ? ` (${R.erro})` : ''}`, ok);
    }
    // P8g: B em pé com a cena andando — a de B congela e A não lê "vendo a cena" (folga de 1,5 s para o pacote)
    {
      const G = R?.retrato;
      let txt = `sem o roteiro${R?.erro ? ` (${R.erro})` : ''}`, ok = false;
      if (G && G.t0 != null && G.t1 != null) {
        const janB = LB.filter(l => l[0] >= Math.max(G.t0 + 1000, G.tPe ?? 0) && l[0] <= G.t1);
        const tB = janB.filter(l => l[3]).map(l => l[4]);
        // (A conta do 1º quadro de B em pé + 0,8 s — o pacote sem a marca — + 2 quadros de A, nunca antes dos 1,5 s de sempre: o que
        // B mandou antes de girar é o último pacote que A tem enquanto o redimensionamento segura B. Os 2 quadros de A pela mediana
        // da própria rodada: no deploy do #676, com o runner a 2–3 quadros/s, 1 quadro de A ainda mostrava o aviso de antes)
        const tsA = LA.filter(l => l[0] >= G.t0 && l[0] <= G.t1).map(l => l[0]);
        const dA = tsA.slice(1).map((t, i) => t - tsA[i]).sort((x, y) => x - y), quadroA = dA.length ? dA[dA.length >> 1] : 0;
        const iniA = Math.max(G.t0 + 1500, (G.tPe ?? Infinity) + 800 + 2 * quadroA);
        const janA = LA.filter(l => l[0] >= iniA && l[0] <= G.t1);
        const avisos = [...new Set(janA.map(l => l[7]).filter(Boolean))];
        const vendo = janA.filter(l => /vendo a cena/.test(l[7])).length;
        // (CI do #685) o pacote de B sem a marca da cena chega a A pelo ritmo dos pacotes de B, não pelo relógio: no runner lento
        // o 1º quadro da janela de A ainda trazia o aviso de antes (1 de 47). Vale o aviso de antes só no COMEÇO da janela (os
        // quadros iniciais seguidos, ≤ 1 s); depois do 1º quadro sem ele, nenhum
        let pref = 0; while (pref < janA.length && /vendo a cena/.test(janA[pref][7])) pref++;
        const prefMs = pref ? janA[pref - 1][0] - iniA : 0, vendoDepois = vendo - pref;
        const congelou = tB.length >= 2 && Math.max(...tB) - Math.min(...tB) <= 0.05;
        ok = G.tPe != null && G.cenaIni === true && G.cenaFim === true && janB.length >= 2 && janB.every(l => l[10] === 1 && l[3] === 1) && congelou && janA.length >= 3 && vendoDepois === 0 && prefMs <= 1000 && pref < janA.length;
        txt = `B em pé ${f1((G.t1 - G.t0) / 1000)} s (o 1º quadro em pé ${G.tPe != null ? `${f1((G.tPe - G.t0) / 1000)} s depois do giro` : 'NÃO veio'}) com a cena ${G.cenaIni && G.cenaFim ? 'ativa' : 'NÃO ativa'} (${janB.filter(l => l[10] === 1).length}/${janB.length} quadros em pé; tempo da cena ${tB.length ? `${f2(Math.min(...tB))}–${f2(Math.max(...tB))} s` : '—'}); A em ${janA.length} quadros: avisos ${avisos.map(t => `"${t}"`).join(' · ') || 'nenhum'} ("vendo a cena" em ${vendo}: ${pref} no começo da janela, até ${Math.round(prefMs)} ms, e ${vendoDepois} depois; o quadro de A ${Math.round(quadroA)} ms)`;
      }
      meta('P8g B em pé na cena dele: a cena de B congela e A, esperando, não lê "Lado 1 ainda está vendo a cena" (o aviso de antes só no começo da janela, ≤ 1 s)', txt, ok);
    }
    // P8h: do último quadro da cena de B até o aviso de A sumir, nenhum "não voltou ao jogo"; e o aviso some
    {
      let txt = 'sem a cena de B', ok = false;
      if (jb[0]) {
        const tUlt = LB[jb[0].i1 - 1][0], tFim = jb[0].t1, G = R?.retrato;
        const ini = Math.max(tUlt, G?.t1 != null ? G.t1 + 2000 : 0);
        const depoisA = LA.filter(l => l[0] >= ini);
        const k = depoisA.findIndex(l => l[0] >= tFim && !l[7]);
        const jan = k >= 0 ? depoisA.slice(0, k) : depoisA;
        const nao = jan.filter(l => /não voltou/.test(l[7])).length;
        const avisos = [...new Set(jan.map(l => l[7]).filter(Boolean))];
        ok = k >= 0 && nao === 0 && ini < tFim;
        txt = `A de ${f1((tUlt - (a.V.pulou?.t ?? tUlt)) / 1000)} s depois do pulo até o aviso sumir (${k >= 0 ? `${f1((depoisA[k][0] - tFim) / 1000)} s depois do fim da cena de B` : 'NÃO sumiu'}): ${jan.length} quadros, avisos ${avisos.map(t => `"${t}"`).join(' · ') || 'nenhum'} ("não voltou" em ${nao})`;
      }
      meta('P8h o fim da espera de A pela cena de B: nenhum "ainda não voltou ao jogo" do último quadro da cena de B até o aviso sumir, e o aviso some', txt, ok);
    }
    // P8i: o sinal escondido na cena (nas duas abas)
    meta('P8i o sinal da conexão (item 42; antes o selo "Conexão instável") dentro da cena: display none nas duas abas (html.em-substituicao)', `A ${a.V.sonda ?? '—'} · B ${b.V.sonda ?? '—'}`, a.V.sonda === 'none' && b.V.sonda === 'none');
  } catch (e) { meta('P8a–P8d execução', String(e?.message ?? e).slice(0, 200), false); }
  // ---- P8e: a cena desligada no anfitrião
  try {
    const r = await sessaoSubst({ semente: SS.semente, min: MIN, substA: false, substB: true, tick: SS.tick });
    const { a, b } = r, LA = a.V.log, LB = b.V.log;
    const cenaQ = LA.filter(l => l[3]).length + LB.filter(l => l[3]).length;
    // a faixa: o 1º quadro com ela e o tick dele (no máximo os passos do quadro depois da troca)
    const fA = LA.find(l => l[9] >= 1), fB = LB.find(l => l[9] >= 1);
    const c = comparar(a, b);
    meta('P8e com a opção desligada no anfitrião (A ?substituicao=0, B ?substituicao=1): nenhuma abre a cena, as duas mostram só a faixa ENTRA/SAI (2 pares) na troca, o jogo segue e os hashes ficam iguais',
      `ligada ${a.ligada}/${b.ligada}; quadros com cena ${cenaQ}; faixa A ${fA ? `no tick ${fA[2]} (${fA[9]} pares)` : 'NÃO'} · B ${fB ? `no tick ${fB[2]} (${fB[9]} pares)` : 'NÃO'} (Node: troca no ${SS.tick}); trocas ${a.feitas.join('+')} / ${b.feitas.join('+')}; depois ${a.n}/${b.n} passos; hashes ${c.difs} diferentes de ${c.comuns}`,
      r.ok.every(Boolean) && a.ligada === false && b.ligada === false && cenaQ === 0 && !!fA && !!fB && fA[2] >= SS.tick && fA[2] <= SS.tick + 6 && fB[2] >= SS.tick && fB[2] <= SS.tick + 6
      && fA[9] === 2 && fB[9] === 2 && a.feitas.join() === '1,1' && b.feitas.join() === '1,1' && c.comuns >= 5 && c.difs === 0 && !a.dessinc && !b.dessinc);
  } catch (e) { meta('P8e execução', String(e?.message ?? e).slice(0, 200), false); }
}

// ------------------------------------------------------------------------------------------------ P10 (item 129)
/**
 * A semente em Node (como as abas jogam com ?ia=1&D=4: os 4 primeiros passos com as entradas neutras do atraso D e depois o bit
 * IA nos dois times) com o 1º gol cedo, do time 0 (o de A: a comemoração inteira — a do gol do outro time é a curta, de 4,5 s),
 * antes do intervalo e até o tick 2400. Começa pela 62 (tick 1239 hoje). {semente, tick} ou null.
 */
async function sementeGol(min) {
  const P = await import('../js/partida.js'), O = await import('../js/online.js');
  const fns = { passoPartida: P.passoPartida, entradaDemoPartida: P.entradaDemoPartida };
  const ia = { 0: { x: 0, z: 0, botoes: 0, ia: true }, 1: { x: 0, z: 0, botoes: 0, ia: true } };
  const neutra = { 0: { x: 0, z: 0, botoes: 0 }, 1: { x: 0, z: 0, botoes: 0 } };
  for (const semente of [62, ...Array.from({ length: 80 }, (_, i) => i + 1).filter(k => k !== 62)]) {
    const m = P.criarPartida({ semente, humanos: [0, 1], minutosPorTempo: min });
    m.online = true;
    for (let n = 0; m.tick < 2400; n++) {
      const ev = O.passoOnline(m, n < 4 ? neutra : ia, null, fns) ?? [];
      if (ev.some(e => e.tipo === 'intervalo')) break;
      const g = ev.find(e => e.tipo === 'gol');
      if (g) { if (g.time === 0) return { semente, tick: m.tick }; break; }
    }
  }
  return null;
}

/**
 * O roteiro do menu de A numa cena ('comemoracao' | 'replay' — o do gol), com a cena andando: em cada passo de `ordem` o menu
 * é (re)aberto — pela API, como quem o abriu antes do gol (no online ele não para o jogo) — e uma tecla ou botão do menu é
 * apertado: P (a pausa), J (PASSE, segurado 3 quadros), H (a Ajuda), Esc (até fechar a Ajuda e o menu), Enter (o botão em
 * foco), A do controle (idem: o controle de mentira do window.__pad). Depois, com o menu fechado, um J NOVO. Para cada passo
 * {nome, antes, depois} com {ativo, t (a comemoração: o tempo dela em s; o replay: os quadros dele), menu, ajuda}; fim =
 * {antes, depois} do J novo.
 */
async function roteiroMenuCena(p, qual, ordem) {
  const R = { qual, passos: [], fim: null, erro: null };
  const quadros = async k => {
    const n0 = await p.evaluate(() => window.__vigia.log.length);
    await p.waitForFunction(([n0, k]) => window.__vigia.log.length >= n0 + k, [n0, k], { timeout: 120000, polling: 'raf' });
  };
  const st = () => p.evaluate(q => {
    const g = window.__golaco, c = g.comemoracao.estado, r = g.replay.estado;
    const ativo = q === 'comemoracao' ? !!c && c.estado === 'rodando' : !!r && !!r.ativo && r.tipo === 'gol';
    return { ativo, t: q === 'comemoracao' ? (c ? c.t : null) : (r && r.ativo ? r.quadros : null),
      menu: !document.getElementById('menu').hidden, ajuda: !document.getElementById('ajuda').hidden };
  }, qual);
  const tecla = async (k, n = 3) => { await p.keyboard.press(k); await quadros(n); };
  const PASSOS = {
    P: () => tecla('KeyP'),
    J: async () => { await p.keyboard.down('KeyJ'); await quadros(3); await p.keyboard.up('KeyJ'); await quadros(2); },
    H: () => tecla('KeyH'),
    Esc: async () => { for (let k = 0; k < 3; k++) { const x = await st(); if (!x.menu && !x.ajuda) break; await tecla('Escape', 2); } },
    Enter: () => tecla('Enter'),
    A: async () => {
      await p.evaluate(() => { window.__pad.ligado = true; window.__pad.botoes = [0]; });
      await quadros(3);
      await p.evaluate(() => { window.__pad.botoes = []; });
      await quadros(2);
    },
  };
  try {
    await p.waitForFunction(q => {
      const g = window.__golaco, c = g?.comemoracao?.estado, r = g?.replay?.estado;
      return q === 'comemoracao' ? !!c && c.estado === 'rodando' && c.t >= 0.6 : !!r && !!r.ativo && r.tipo === 'gol' && r.quadros >= 2;
    }, qual, { timeout: 420000, polling: 'raf' });
    for (const nome of ordem) {
      // o menu (re)aberto: depois do H a Ajuda já está aberta (o Esc a fecha)
      const x = await st();
      if (x.ativo && !x.menu && !x.ajuda) { await p.evaluate(() => window.__golaco.abrirMenu()); await quadros(2); }
      const antes = await st();
      if (!antes.ativo) break;
      await PASSOS[nome]();
      const depois = await st();
      R.passos.push({ nome, antes, depois });
      if (!depois.ativo) break;
    }
    // o aperto NOVO, com o menu fechado
    let x = await st();
    if (x.ativo && R.passos.length === ordem.length) {
      for (let k = 0; k < 3 && (x.menu || x.ajuda); k++) { await tecla('Escape', 2); x = await st(); }
      await quadros(2);
      const antes = await st();
      await p.keyboard.down('KeyJ'); await quadros(3); await p.keyboard.up('KeyJ'); await quadros(1);
      R.fim = { antes, depois: await st() };
    }
  } catch (e) { R.erro = String(e?.message ?? e).slice(0, 160); }
  return R;
}

/** Os critérios de um roteiro: cada passo com a cena andando e o efeito do menu; o J novo pula. {ok, txt}. */
function avaliarMenuCena(R, ordem) {
  const f = x => (x == null ? '—' : Number.isInteger(x) ? String(x) : x.toFixed(2));
  const partes = [];
  let ok = !R.erro && R.passos.length === ordem.length;
  for (const { nome, antes, depois } of R.passos) {
    let bom = depois.ativo && depois.t != null && antes.t != null && depois.t > antes.t;
    if (nome === 'H') bom &&= depois.ajuda;
    if (nome === 'Esc' || nome === 'P') bom &&= !depois.menu && !depois.ajuda;
    ok &&= bom;
    partes.push(`${nome}: ${depois.ativo ? `segue ${f(antes.t)}→${f(depois.t)}` : 'PULOU'}${depois.menu ? ', menu' : ''}${depois.ajuda ? ', Ajuda' : ''}${bom ? '' : ' ✗'}`);
  }
  const fim = R.fim;
  ok &&= !!fim && fim.antes.ativo && !fim.antes.menu && !fim.antes.ajuda && !fim.depois.ativo;
  partes.push(`J novo com o menu fechado: ${fim ? (fim.depois.ativo ? 'NÃO pulou' : 'pulou') : '—'}`);
  return { ok, txt: partes.join(' · ') + (R.erro ? ` (${R.erro})` : '') };
}

async function secaoP10() {
  const MIN = 1;
  const SG = await sementeGol(MIN);
  if (!SG) { meta('P10 a semente com o gol cedo do time de A (Node)', 'nenhuma das 81 sementes até o tick 2400', false); return; }
  const s = await abrir({ largura: 568, altura: 320, dpr: 1, toque: true });
  try {
    await s.contexto.addInitScript(() => {
      // o controle de mentira (o A do roteiro): conectado só depois do 1º aperto
      const P = window.__pad = { ligado: false, botoes: [] };
      const bt = () => Array.from({ length: 17 }, (_, i) => ({ pressed: P.botoes.includes(i), value: P.botoes.includes(i) ? 1 : 0, touched: false }));
      const orig = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [];
      navigator.getGamepads = () => (P.ligado ? [{ connected: true, mapping: 'standard', index: 0, id: 'teste', timestamp: 0, axes: [0, 0, 0, 0], buttons: bt() }] : orig());
      // um registro por quadro (o roteiro conta os quadros por ele)
      const V = window.__vigia = { log: [] };
      const volta = () => {
        requestAnimationFrame(volta);
        const g = window.__golaco;
        if (!g || !g.pronto || !g.online) return;
        V.log.push(g.online.n);
      };
      requestAnimationFrame(volta);
    });
    const sala = 'menu' + Date.now();
    const url = (lado, cenas) => `${srv.url}index.html?online=${sala}&transporte=bc&lado=${lado}&ia=1&semente=${SG.semente}&min=${MIN}&q=baixa&replay=${cenas ? 1 : 0}&comemoracao=${cenas ? 1 : 0}&replayParada=0&cenas=0&prejogo=0&D=4`;
    const pA = s.pagina, pB = await s.contexto.newPage();
    for (const [p, nome] of [[pA, 'A'], [pB, 'B']]) {
      p.on('pageerror', e => erros.push(`P10 ${nome}: ${e.message}`));
      p.on('console', m => { if (m.type() === 'error') erros.push(`P10 ${nome}: ${m.text()}`); });
    }
    await Promise.all([pA.goto(url(0, true), { waitUntil: 'load' }), pB.goto(url(1, false), { waitUntil: 'load' })]);
    await Promise.all([pA, pB].map(p => p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online, null, { timeout: 300000 })));
    // (o replay é sob demanda: baixado bem antes do gol)
    await pA.waitForFunction(() => window.__golaco.sobDemanda.ja(), null, { timeout: 300000, polling: 500 });
    const OC = ['P', 'J', 'H', 'Esc', 'Enter', 'A'], OR = ['A', 'Enter', 'H', 'Esc', 'J', 'P'];
    const com = await roteiroMenuCena(pA, 'comemoracao', OC);
    const rep = await roteiroMenuCena(pA, 'replay', OR);
    const ac = avaliarMenuCena(com, OC), ar = avaliarMenuCena(rep, OR);
    meta('P10a a comemoração no online com o menu de A aberto: P fecha o menu; J segurado, H (Ajuda), Esc (fecha), Enter e o A do controle não a pulam; depois, com o menu fechado, um J novo pula',
      `semente ${SG.semente} (gol no tick ${SG.tick}) · ${ac.txt}`, ac.ok);
    meta('P10b o replay do gol no online com o menu de A aberto: A do controle, Enter, H, Esc, J segurado e P não o pulam; depois, um J novo pula', ar.txt, ar.ok);
    // P10c: o mesmo jogo nas duas, passando do gol
    const ate = p => p.waitForFunction(k => (window.__golaco.online?.n ?? 0) >= k, SG.tick + 300, { timeout: 300000, polling: 250 }).then(() => true, () => false);
    const okN = await Promise.all([ate(pA), ate(pB)]);
    const ler = p => p.evaluate(() => { const o = window.__golaco.online; return { n: o.n, hashes: o.hashes, dessinc: o.dessinc }; });
    const [a, b] = await Promise.all([ler(pA), ler(pB)]);
    const c = comparar(a, b);
    meta('P10c o mesmo jogo nas duas abas com as cenas e o menu (hashes a cada 60 passos)', `${c.difs} diferentes de ${c.comuns} em comum (até o passo ${c.ultimo ?? '—'}; passos ${a.n}/${b.n}); dessincronia ${a.dessinc ? 'SIM' : 'não'}/${b.dessinc ? 'SIM' : 'não'}`,
      okN.every(Boolean) && c.comuns >= 5 && c.difs === 0 && c.ultimo != null && c.ultimo > SG.tick && !a.dessinc && !b.dessinc);
  } catch (e) { meta('P10 execução', String(e?.message ?? e).slice(0, 200), false); }
  finally { await s.navegador.close(); }
}

// ------------------------------------------------------------------------------------------------ P11 (itens 36 e 37)
/**
 * A semente em Node, como as abas jogam com ?ia=1&D=4&mataMata=pen (os 4 primeiros passos neutros do atraso D e depois o bit IA
 * nos dois: online.js passoOnline — hash Node = página), em que o jogo de `min` minutos por tempo acaba empatado e vai aos
 * pênaltis: {semente, tickPen (o tick do 'inicioDisputa'), tickFim, placar, disputa, vencedor, hashes (Map: o hash do mundo depois do
 * passo n, nos múltiplos de 60 — o registrarHash da página — até 1200 passos depois do fim)} ou null.
 */
async function sementeMata(min) {
  const P = await import('../js/partida.js'), O = await import('../js/online.js'), S = await import('../js/sim.js');
  await import('../js/disputa.js');
  const fns = { passoPartida: P.passoPartida, entradaDemoPartida: P.entradaDemoPartida };
  const ia = { 0: { x: 0, z: 0, botoes: 0, ia: true }, 1: { x: 0, z: 0, botoes: 0, ia: true } };
  const neutra = { 0: { x: 0, z: 0, botoes: 0 }, 1: { x: 0, z: 0, botoes: 0 } };
  for (let semente = 3; semente <= 40; semente++) {
    const m = P.criarPartida({ semente, humanos: [0, 1], minutosPorTempo: min, mataMata: { diferenca: 0, prorrogacao: false } });
    m.online = true;
    let tickPen = null, fim = null;
    const hashes = new Map();
    for (let n = 0; n < 60000; n++) {
      const ev = O.passoOnline(m, n < 4 ? neutra : ia, null, fns) ?? [];
      if (n % 60 === 0) hashes.set(n, S.hashMundo(m) >>> 0);
      if (ev.some(e => e.tipo === 'inicioDisputa')) tickPen = m.tick;
      if (!fim && ev.some(e => e.tipo === 'fimDeJogo')) {
        if (tickPen == null) break;
        fim = { n, semente, tickPen, tickFim: m.tick, placar: [m.placar[0], m.placar[1]], disputa: [m.disputa.placar[0], m.disputa.placar[1]], vencedor: m.disputa.vencedor };
      }
      if (fim && n >= fim.n + 1200) return { ...fim, hashes };
    }
  }
  return null;
}

/**
 * P11 o mata-mata no online (o Online de salas do TM: itens 36 e 37), numa sessão própria (844×390, toque): as duas abas com
 * ?mataMata=pen (direto aos pênaltis) e a semente achada em Node (o jogo IA × IA empatado):
 *   P11a as duas chegam aos pênaltis no MESMO tick do Node, com as bolinhas da disputa e "Pênaltis" no relógio;
 *   P11b a disputa acaba nas duas com o mesmo placar da disputa e o mesmo vencedor do Node, a faixa "X venceu nos pênaltis" com o
 *        placar do jogo e o da disputa, "Fim" no relógio e o hash do mundo no fim = o do Node;
 *   P11c o mesmo jogo nas duas (os hashes a cada 60 passos), sem dessincronia.
 */
async function secaoP11() {
  const MIN = 0.25;
  const SG = await sementeMata(MIN);
  if (!SG) { meta('P11 a semente do mata-mata no online (Node)', 'nenhuma de 3 a 40', false); return; }
  const s = await abrir({ largura: 844, altura: 390, dpr: 1, toque: true });
  try {
    const sala = 'mata' + Date.now();
    const url = lado => `${srv.url}index.html?online=${sala}&transporte=bc&lado=${lado}&ia=1&semente=${SG.semente}&min=${MIN}&q=baixa&replay=0&comemoracao=0&prejogo=0&D=4&mataMata=pen`;
    const pA = s.pagina, pB = await s.contexto.newPage();
    for (const [p, nome] of [[pA, 'A'], [pB, 'B']]) {
      p.on('pageerror', e => erros.push(`P11 ${nome}: ${e.message}`));
      p.on('console', m => { if (m.type() === 'error') erros.push(`P11 ${nome}: ${m.text()}`); });
      // o tick em que a disputa começou e o que a tela mostrou nela (por quadro, desde o 1º quadro)
      await p.addInitScript(() => {
        window.__p11 = { tickPen: null, bolinhas: false, relogio: '', faixa: '' };
        const f = () => {
          const g = window.__golaco, d = g?.disputa;
          if (d && window.__p11.tickPen == null) window.__p11.tickPen = g.mundo?.tick ?? null;
          if (d && d.estado !== 'fim') {
            const t = g.telaDisputa?.();
            if (t && t.visivel && t.linhas.length === 2 && t.linhas.every(l => l.length >= 5)) window.__p11.bolinhas = true;
            const r = document.getElementById('relogio')?.textContent.trim() ?? '';
            if (r) window.__p11.relogio = r;
          }
          const fx = document.getElementById('faixa');
          if (fx && !fx.hidden && /venceu nos pênaltis/.test(fx.textContent)) window.__p11.faixa = fx.textContent.replace(/\s+/g, ' ').trim();
          requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      });
    }
    await Promise.all([pA.goto(url(0), { waitUntil: 'load' }), pB.goto(url(1), { waitUntil: 'load' })]);
    await Promise.all([pA, pB].map(p => p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online, null, { timeout: 300000 })));
    // (até 900 s: o jogo inteiro e a disputa em tempo real nas duas abas — ~410 s no CI do #679; no do #680, com o runner ~30% mais
    // lento, as duas estavam no passo 7140, a poucos passos do "Fim" (7320 no #679), quando os 600 s de antes acabaram)
    const fimD = p => p.waitForFunction(() => window.__golaco.disputa?.estado === 'fim' && !!window.__p11.faixa, null, { timeout: 900000, polling: 250 }).then(() => true, () => false);
    const ok = await Promise.all([fimD(pA), fimD(pB)]);
    const ler = p => p.evaluate(() => {
      const g = window.__golaco, o = g.online, d = g.disputa;
      return { n: o.n, hashes: o.hashes, dessinc: o.dessinc, p11: window.__p11, placar: o.placar, disputa: d ? d.placar : null, vencedor: d ? d.vencedor : null,
        relogio: document.getElementById('relogio')?.textContent.trim() ?? '', hash: g.hash(), tela: g.telaDisputa?.() ?? null };
    });
    const [a, b] = await Promise.all([ler(pA), ler(pB)]);
    const telaOk = x => x.p11.bolinhas;
    meta('P11a o mata-mata no online: as duas abas chegam aos pênaltis no mesmo tick do Node, com as bolinhas e "Pênaltis" no relógio',
      `semente ${SG.semente} (Node: pênaltis no tick ${SG.tickPen}) · A ${a.p11.tickPen} / B ${b.p11.tickPen} (o 1º quadro com a disputa: ≤ 6 passos depois) · bolinhas ${telaOk(a)}/${telaOk(b)} · relógio "${a.p11.relogio}" / "${b.p11.relogio}"`,
      ok.every(Boolean) && [a, b].every(x => x.p11.tickPen >= SG.tickPen && x.p11.tickPen <= SG.tickPen + 6) && telaOk(a) && telaOk(b) && a.p11.relogio === 'Pênaltis' && b.p11.relogio === 'Pênaltis');
    // (os hashes da página a cada 60 passos contra os do Node nos mesmos passos: os últimos 64 da página cobrem a disputa)
    const contraNode = x => { const c = x.hashes.filter(([n]) => SG.hashes.has(n)); return { comuns: c.length, difs: c.filter(([n, h]) => SG.hashes.get(n) !== h).length, ultimo: c.length ? c[c.length - 1][0] : null }; };
    const na = contraNode(a), nb = contraNode(b);
    meta('P11b a disputa acaba nas duas com o placar e o vencedor do Node, a faixa "X venceu nos pênaltis" com os dois placares, "Fim" no relógio e os hashes da disputa = os do Node',
      `Node ${SG.placar.join('×')} · pênaltis ${SG.disputa.join('×')} (v${SG.vencedor}) · A ${a.disputa?.join('×')} v${a.vencedor} "${a.p11.faixa.slice(0, 70)}" "${a.relogio}" · B ${b.disputa?.join('×')} v${b.vencedor} "${b.relogio}" · hashes × Node: A ${na.difs}/${na.comuns}, B ${nb.difs}/${nb.comuns} (até o passo ${na.ultimo}/${nb.ultimo}; pênaltis no passo ~${SG.tickPen})`,
      ok.every(Boolean) && [a, b].every(x => x.disputa?.join() === SG.disputa.join() && x.vencedor === SG.vencedor && /pênaltis \d+ × \d+/.test(x.p11.faixa) && x.relogio === 'Fim')
        && na.comuns >= 20 && nb.comuns >= 20 && na.difs === 0 && nb.difs === 0);
    const c = comparar(a, b);
    meta('P11c o mesmo jogo nas duas abas do apito aos pênaltis (hashes a cada 60 passos), sem dessincronia',
      `${c.difs} diferentes de ${c.comuns} em comum (até o passo ${c.ultimo ?? '—'}); dessincronia ${a.dessinc ? 'SIM' : 'não'}/${b.dessinc ? 'SIM' : 'não'}`,
      c.comuns >= 20 && c.difs === 0 && !a.dessinc && !b.dessinc);
  } catch (e) { meta('P11 execução', String(e?.message ?? e).slice(0, 200), false); }
  finally { await s.navegador.close(); }
}

// ------------------------------------------------------------------------------------------------ R (item 44)
async function secaoVolta() {
  const s = await abrir({ largura: 844, altura: 390, dpr: 1, toque: true });
  try {
    const sala = 'volta' + Date.now();
    // (2 × 24 s de jogo: ~2900 passos; B recarrega no ~900, no 1º tempo, e A no ~2100, no 2º)
    // (item 107: com a tela antes do jogo — &prepartida=1 — e as duas escalações mudadas nela, R0; quem volta abre sem a tela)
    const url = lado => `${srv.url}index.html?online=${sala}&transporte=bc&lado=${lado}&ia=1&semente=7&min=0.4&q=baixa&replay=0&comemoracao=0&prejogo=0&D=4&prepartida=1`;
    const A = s.pagina, B = await s.contexto.newPage();
    for (const [p, nome] of [[A, 'A'], [B, 'B']]) {
      p.on('pageerror', e => erros.push(`${nome}: ${e.message}`));
      p.on('console', m => { if (m.type() === 'error') erros.push(`${nome}: ${m.text()}`); });
    }
    await Promise.all([A.goto(url(0), { waitUntil: 'load' }), B.goto(url(1), { waitUntil: 'load' })]);
    const pronto = p => p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online, null, { timeout: 180000 });
    await Promise.all([pronto(A), pronto(B)]);
    const ler = p => p.evaluate(() => { const o = window.__golaco.online; return { n: o.n, D: o.D, hashes: o.hashes, placar: o.placar, estado: o.estado, dessinc: o.dessinc, volta: o.volta, pausasRestam: o.pausasRestam, pausado: o.pausado }; });
    // R0 (item 107): as duas escalações mudadas na tela antes do jogo (o PRONTO do editor pela API — as do E13 —) e o "Pronto" dos dois;
    // o log da volta as leva: sem elas, o mundo de quem volta nasce com as do pedido e o R3 acusa a dessincronia já no passo 0
    const ESC = await import(new URL('../js/escalacao.js', import.meta.url).href);
    const PT = await import(new URL('../js/partida.js', import.meta.url).href);
    const m0 = PT.criarPartida({ semente: 7, minutosPorTempo: 0.4, humanos: [0, 1], humano: 0 });
    const edita = (t, toques, forma, chave, nivel) => {
      let r = ESC.rascunhoDe(structuredClone(m0.times[t]), null, t);
      for (const id of toques) r = ESC.tocar(r, id).rasc;
      r = ESC.mudarTatica(ESC.mudarFormacao(r, forma), chave, nivel);
      return ESC.edicaoDe(r);
    };
    const formas = p => p.evaluate(() => { const g = window.__golaco; return [g.estadoTime(0).formacao, g.estadoTime(1).formacao].join('/'); });
    await Promise.all([A, B].map(p => p.waitForFunction(() => window.__golaco.prepartida?.aberta, null, { timeout: 60000 }).catch(() => {})));
    await A.evaluate(ed => window.__golaco.prepartida.escalar(ed), edita(0, [9, 22, 1, 12], '4-4-2', 'mentalidade', 1));
    await B.evaluate(ed => window.__golaco.prepartida.escalar(ed), edita(1, [109, 120], '3-5-2', 'linha', 2));
    await Promise.all([A, B].map(p => p.waitForFunction(() => { const g = window.__golaco; return g.estadoTime(0).formacao === '4-4-2' && g.estadoTime(1).formacao === '3-5-2'; }, null, { timeout: 30000 }).catch(() => {})));
    for (const p of [A, B]) await p.evaluate(() => document.querySelector('#prepartida [data-pp="aba"][data-aba="pronto"]')?.click());
    await Promise.all([A, B].map(p => p.waitForFunction(() => !window.__golaco.prepartida?.aberta, null, { timeout: 60000 }).catch(() => {})));
    // (o hash do tick 0 do outro chega logo depois da saída: o 1º passo espera por ele, a saída não)
    await Promise.all([A, B].map(p => p.waitForFunction(() => window.__golaco.online.acordo?.tick0 !== 'espera', null, { timeout: 30000 }).catch(() => {})));
    const ac0 = await Promise.all([A, B].map(p => p.evaluate(() => window.__golaco.online.acordo?.tick0 ?? null)));
    const f0 = await Promise.all([formas(A), formas(B)]);
    meta('R0 (item 107) as duas escalações mudadas na tela antes do jogo (4-4-2 com o 22 e o 12; 3-5-2 com o 120) nos dois mundos e o hash do tick 0 igual',
      `formações A ${f0[0]} · B ${f0[1]}; tick 0 ${ac0.join('/')}`, f0.every(x => x === '4-4-2/3-5-2') && ac0.every(x => x === 'igual'));
    const ate = (p, n, ms = 240000) => p.waitForFunction(k => (window.__golaco.online?.n ?? 0) >= k, n, { timeout: ms }).then(() => true, () => false);
    // a pausa combinada de B (para ver as que restam voltarem com o log): pausa e continua já
    await Promise.all([ate(A, 300), ate(B, 300)]);
    await B.evaluate(() => { window.__golaco.online.pausar(); });
    await esperar(400);
    await B.evaluate(() => { window.__golaco.online.retomar(); });
    await Promise.all([ate(A, 900), ate(B, 900)]);
    const b0 = await ler(B);
    /**
     * Recarrega a aba `p` e acompanha a volta: o aviso de `outro` (a cada 150 ms) e a tela de carregar de `p`, até `p` voltar
     * (a volta feita) ou o prazo. Devolve o que viu.
     */
    async function recarrega(p, outro, prazo = 180000) {
      const visto = { avisos: new Set(), wo: 0, carregando: new Set() };
      // (CI do #681) o aviso "Lado N está voltando à partida…" fica na tela só enquanto o outro refaz os passos (913 passos em
      // 547 ms numa rodada): a vigia de 150 ms com duas leituras na página perdia a janela. Um MutationObserver no aviso anota
      // TODO texto que ele mostrou (e se teve botão de W.O.), além da vigia.
      await outro.evaluate(() => {
        const a = document.getElementById('online-aviso');
        window.__vigiaAviso?.obs?.disconnect();
        const V = window.__vigiaAviso = { avisos: [], wo: 0, obs: null };
        if (!a) return;
        const anota = () => {
          if (a.hidden) return;
          const txt = a.textContent.slice(0, 90);
          if (txt && !V.avisos.includes(txt)) V.avisos.push(txt);
          if ([...a.querySelectorAll('button')].some(b => /W\.O\./.test(b.textContent))) V.wo++;
        };
        V.obs = new MutationObserver(anota);
        V.obs.observe(a, { attributes: true, childList: true, subtree: true, characterData: true });
        anota();
      }).catch(() => {});
      const t = Date.now();
      let parar = false;
      const vigia = (async () => {
        while (!parar && Date.now() - t < prazo) {
          const v = await outro.evaluate(() => {
            const a = document.getElementById('online-aviso');
            const txt = a && !a.hidden ? a.textContent : '';
            const wo = a && !a.hidden ? [...a.querySelectorAll('button')].filter(b => /W\.O\./.test(b.textContent)).length : 0;
            return { txt, wo };
          }).catch(() => ({ txt: '', wo: 0 }));
          if (v.txt) visto.avisos.add(v.txt.slice(0, 90));
          visto.wo += v.wo;
          const c = await p.evaluate(() => { const c = document.getElementById('carregando'); return c && !c.hidden && c.classList.contains('ocupado') ? document.getElementById('carregando-msg')?.textContent ?? '' : ''; }).catch(() => '');
          if (c) visto.carregando.add(c.replace(/\d+%/, 'N%'));
          await esperar(150);
        }
      })();
      await p.reload({ waitUntil: 'load' });
      await p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online, null, { timeout: prazo }).catch(() => {});
      const voltou = await p.waitForFunction(() => !!window.__golaco.online?.volta?.feita, null, { timeout: prazo, polling: 200 }).then(() => true, () => false);
      await esperar(800);
      parar = true;
      await vigia;
      const obs = await outro.evaluate(() => { const V = window.__vigiaAviso; V?.obs?.disconnect(); return V ? { avisos: V.avisos, wo: V.wo } : null; }).catch(() => null);
      if (obs) { for (const x of obs.avisos) visto.avisos.add(x); visto.wo += obs.wo; }
      visto.segundos = (Date.now() - t) / 1000;
      return { voltou, visto, depois: await ler(p) };
    }
    // R1–R3: B recarrega
    const rb = await recarrega(B, A);
    const fB = rb.depois.volta?.feita;
    meta('R1 B recarrega no meio da partida e volta sozinho: pede o log, refaz os passos com a tela de carregar e segue; as pausas que restavam a ele voltam com o log',
      `voltou ${rb.voltou} em ${rb.visto.segundos.toFixed(1)} s; retomar ${rb.depois.volta?.retomar}, ${fB?.refeitos ?? '—'} passos refeitos (B estava no ${b0.n}) em ${fB?.ms ?? '—'} ms; tela: ${[...rb.visto.carregando].join(' | ') || '—'}; pausas ${b0.pausasRestam} → ${rb.depois.pausasRestam}`,
      rb.voltou && rb.depois.volta?.retomar === true && fB && fB.refeitos >= b0.n - 60 && [...rb.visto.carregando].some(x => /Voltando à partida/.test(x)) && b0.pausasRestam === 2 && rb.depois.pausasRestam === 2);
    const avA = [...rb.visto.avisos];
    // (CI do #684) o aviso fica na tela enquanto B refaz os passos; com B refazendo em ~0,5 s e a aba A a ~2 quadros por
    // segundo no CI, nenhum quadro de A caiu na janela e o aviso nem foi escrito (o observador não viu). Nesse caso vale o
    // estado de A: ela reconheceu a volta de B (mandou o log: volta.logs) e a volta de B coube em menos de 2 s
    const vA = (await ler(A)).volta ?? {}, rapida = (fB?.ms ?? Infinity) < 2000;
    const viuAviso = avA.some(x => /Lado 1 está voltando à partida/.test(x));
    meta('R2 A espera B sem W.O. oferecido e, com B refazendo os passos, "Lado 1 está voltando à partida…" (ou, com a volta de B em < 2 s, A com o log mandado)',
      `avisos de A: ${avA.map(x => `"${x}"`).join(' · ') || '—'}; botões de W.O.: ${rb.visto.wo}; logs mandados por A: ${vA.logs ?? '—'}; B refez em ${fB?.ms ?? '—'} ms`,
      rb.visto.wo === 0 && (viuAviso || (rapida && (vA.logs ?? 0) >= 1)));
    // o mesmo passo e o mesmo hash depois da volta
    const nAlvo = Math.max((await ler(A)).n, rb.depois.n) + 300;
    await Promise.all([ate(A, nAlvo), ate(B, nAlvo)]);
    const [a1, b1] = await Promise.all([ler(A), ler(B)]);
    const c1 = comparar(a1, b1);
    const refeitosComuns = b1.hashes.filter(([n]) => n < b0.n).length;
    // (item 107) quem voltou refez o mundo do tick 0 com as escalações do log
    const fB1 = await formas(B);
    meta('R3 depois da volta, o MESMO passo e o MESMO hash nas duas abas (também os passos refeitos por B, com as escalações mudadas: o log as leva)',
      `passos A ${a1.n} · B ${b1.n} (D ${a1.D}/${b1.D}); ${c1.difs} diferentes de ${c1.comuns} hashes em comum (${refeitosComuns} de passos refeitos); dessincronia ${a1.dessinc ? 'SIM' : 'não'}/${b1.dessinc ? 'SIM' : 'não'}; formações de B depois da volta ${fB1}`,
      Math.abs(a1.n - b1.n) <= Math.max(a1.D, b1.D) + 10 && c1.comuns >= 10 && c1.difs === 0 && !a1.dessinc && !b1.dessinc && fB1 === '4-4-2/3-5-2');
    // R4: A (o anfitrião) recarrega
    await Promise.all([ate(A, 2100), ate(B, 2100)]);
    const a2antes = await ler(A);
    const ra = await recarrega(A, B);
    const fA = ra.depois.volta?.feita;
    meta('R4 A (o anfitrião) recarrega e volta também: B espera sem W.O. e vê A voltando',
      `voltou ${ra.voltou} em ${ra.visto.segundos.toFixed(1)} s; ${fA?.refeitos ?? '—'} passos refeitos (A estava no ${a2antes.n}); W.O. em B: ${ra.visto.wo}; avisos de B: ${[...ra.visto.avisos].map(x => `"${x}"`).join(' · ') || '—'}`,
      ra.voltou && fA && fA.refeitos >= a2antes.n - 60 && ra.visto.wo === 0 && [...ra.visto.avisos].some(x => /Lado 0 está voltando à partida/.test(x)));
    // R5: a partida inteira
    // (a súmula só se compara com as duas no fim: antes cada aba está no passo dela)
    const fim = p => p.waitForFunction(() => window.__golaco.online?.estado === 'fim', null, { timeout: 600000, polling: 250 }).then(() => true, () => false);
    const fins = await Promise.all([fim(A), fim(B)]);
    await esperar(1000);
    const [a3, b3] = await Promise.all([ler(A), ler(B)]);
    // (o hash do mundo pelos marcos de 60 passos: no fim o lockstep segue andando o tick do 'fim', e cada aba lê num passo dela)
    // (a súmula sem o `passos`: depois do apito o lockstep segue andando o tick do 'fim' e cada aba conta os passos dela; o
    // resto — gols, cartões, chutes, posse, escanteios, faltas, os números de cada jogador, o 1º tempo — só muda com a bola rolando)
    const sums = await Promise.all([A, B].map(p => p.evaluate(() => { const x = window.__golaco.cenas.sumula(); if (x) delete x.passos; return x; })));
    const sum = sums.map(x => JSON.stringify(x));
    const difSum = sums[0] && sums[1] ? Object.keys(sums[0]).filter(k => JSON.stringify(sums[0][k]) !== JSON.stringify(sums[1]?.[k])) : ['(sem súmula)'];
    const c3 = comparar(a3, b3);
    meta('R5 a partida inteira acaba nas duas com o mesmo placar, os mesmos hashes até depois do apito e a MESMA súmula (a de quem voltou, refeita pelos passos), sem dessincronia',
      `fim ${fins.join('/')}; placar ${a3.placar.join('×')} / ${b3.placar.join('×')}; súmula ${sum[0] === sum[1] ? 'igual' : `DIFERENTE em ${difSum.join(', ')}`} (${sum[0].length} caracteres); ${c3.difs} diferentes de ${c3.comuns} hashes (o último no passo ${c3.ultimo})`,
      fins.every(Boolean) && a3.placar.join() === b3.placar.join() && sum[0] === sum[1] && c3.difs === 0 && c3.comuns >= 20 && !a3.dessinc && !b3.dessinc);
  } catch (e) { meta('R execução', String(e?.stack ?? e).slice(0, 300), false); }
  finally { await s.navegador.close(); }
}

// ------------------------------------------------------------------------------------------------ P12 (item 42)
/** O sinal da conexão no HUD: duas abas (844×390, toque, entalhe), a IA pelos dois, a rede de mentira do BroadcastChannel. */
async function secaoP12() {
  const s = await abrir({ largura: 844, altura: 390, dpr: 1, toque: true });
  const sala = 'sinal' + Date.now();
  const q = lado => `${srv.url}index.html?online=${sala}&transporte=bc&lado=${lado}&ia=1&semente=7&min=2&q=baixa&replay=0&comemoracao=0&prejogo=0&D=4&toque=1&entalhe=1`;
  const A = s.pagina, B = await s.contexto.newPage();
  for (const [p, nome] of [[A, 'A'], [B, 'B']]) {
    p.on('pageerror', e => erros.push(`P12 ${nome}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') erros.push(`P12 ${nome}: ${m.text()}`); });
  }
  const f0 = v => (v == null ? '—' : Math.round(v));
  const quadrosDe = (p, k) => p.evaluate(k => new Promise(ok => { let q = 0; const f = () => (++q >= k ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
  try {
    await Promise.all([A.goto(q(0), { waitUntil: 'load' }), B.goto(q(1), { waitUntil: 'load' })]);
    await Promise.all([A, B].map(p => p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online && (window.__golaco.online.n ?? 0) >= 120, null, { timeout: 300000 })));
    const sinal = p => p.evaluate(() => ({ ...window.__golaco.online.sinal, n: window.__golaco.online.n }));
    // P12a: o lugar e a forma
    const forma = () => B.evaluate(() => {
      const e = document.getElementById('online-sinal'), m = document.querySelector('#btn-menu svg');
      if (!e) return { falta: true };
      const r = e.getBoundingClientRect(), rm = m.getBoundingClientRect(), cs = getComputedStyle(document.documentElement);
      const sa = ['--sa-t', '--sa-r'].map(v => parseFloat(cs.getPropertyValue(v)) || 0);
      let texto = 0;
      for (const n of e.querySelectorAll('*')) for (const c of n.childNodes) if (c.nodeType === 3) texto += c.textContent.trim().length;
      for (const c of e.childNodes) if (c.nodeType === 3) texto += c.textContent.trim().length;
      return { noHud: !!e.closest('#hud'), vis: getComputedStyle(e).display !== 'none' && r.width > 0, barras: e.querySelectorAll('svg rect').length, texto,
        papel: e.getAttribute('role'), nome: e.getAttribute('aria-label') ?? '', eventos: getComputedStyle(e).pointerEvents,
        dy: (r.top + r.bottom) / 2 - (rm.top + rm.bottom) / 2, gap: rm.left - r.right, w: r.width, h: r.height,
        dentro: r.right <= innerWidth - sa[1] + 0.5 && r.top >= sa[0] - 0.5 };
    });
    const formas = [];
    for (const [w, h] of [[844, 390], [568, 320], [1280, 720]]) {
      await B.setViewportSize({ width: w, height: h });
      await quadrosDe(B, 3);
      formas.push([`${w}×${h}`, await forma()]);
    }
    await B.setViewportSize({ width: 844, height: 390 });
    await quadrosDe(B, 3);
    const okForma = x => !x.falta && x.noHud && x.vis && x.barras === 3 && x.texto === 0 && x.papel === 'img' && /^Sinal da conexão/.test(x.nome)
      && x.eventos === 'none' && Math.abs(x.dy) <= 1 && x.gap >= 6 && x.gap <= 10 && x.dentro;
    meta('P12a o sinal no #hud: 3 barras, 0 caracteres, role img com o nome, na altura do ≡ (± 1 px) e a 6–10 px das linhas dele (a caixa do ícone justa nelas), dentro da área segura, sem pegar toque (844×390, 568×320, 1280×720)',
      formas.map(([t, x]) => (x.falta ? `${t}: SEM o sinal` : `${t}: ${x.w}×${x.h} px, ${x.barras} barras, ${x.texto} caracteres, "${x.nome}", Δy ${x.dy.toFixed(1)}, a ${x.gap.toFixed(1)} px do ≡${x.dentro ? '' : ', FORA da área segura'}${x.noHud ? '' : ', fora do #hud'}`)).join(' · '),
      formas.every(([, x]) => okForma(x)));
    // P12d: a cadência (2 leituras por segundo) e as escritas (só quando muda), em B por 8 s de relógio
    await B.evaluate(() => {
      const e = document.getElementById('online-sinal');
      // (as escritas: as tarefas que mexeram no sinal — um callback por tarefa — e as que escreveram o MESMO valor de antes)
      window.__p12 = { escritas: 0, iguais: 0 };
      if (!e) return;
      new MutationObserver(l => { window.__p12.escritas++; if (l.some(r => r.oldValue === e.getAttribute(r.attributeName))) window.__p12.iguais++; })
        .observe(e, { attributes: true, attributeOldValue: true, attributeFilter: ['data-barras', 'data-estado'] });
    });
    // P12b: a mediana antes e com o atraso de 700 ms no que A manda. (A base é a mediana de B parada, medida: logo depois dos 3
    // redimensionamentos do P12a — o Chromium sem GPU segura os quadros de B — a janela de 3 s ainda tem os RTT da espera; no CI do
    // #674 a base veio 403 ms e o atraso de 700 ms "subiu" só a 732. Ela vale depois de 8 leituras novas (4 s: a janela toda
    // renovada) e de duas leituras seguidas a ≤ 60 ms uma da outra; a meta continua a SUBIDA de ≥ 500 ms sobre ela)
    const baseEstavel = async () => {
      const l0 = (await sinal(B)).leituras ?? 0;
      await B.waitForFunction(k => (window.__golaco.online.sinal.leituras ?? 0) >= k, l0 + 8, { timeout: 60000, polling: 200 }).catch(() => {});
      let ant = await sinal(B);
      for (let k = 0; k < 20; k++) {
        await B.waitForFunction(k => (window.__golaco.online.sinal.leituras ?? 0) >= k, (ant.leituras ?? 0) + 2, { timeout: 30000, polling: 200 }).catch(() => {});
        const x = await sinal(B);
        if (x.mediana != null && ant.mediana != null && Math.abs(x.mediana - ant.mediana) <= 60) return x;
        ant = x;
      }
      return ant;
    };
    const c0 = await baseEstavel(), t0d = Date.now();
    const base = c0.mediana;
    await A.evaluate(() => window.__golaco.online.redeTeste({ atraso: 700 }));
    const subiu = await B.waitForFunction(m => { const x = window.__golaco.online.sinal; return x.mediana != null && x.mediana >= (m ?? 0) + 500; }, base, { timeout: 60000, polling: 200 }).then(() => true, () => false);
    await Promise.all([quadrosDe(A, 4), quadrosDe(B, 4)]);
    // (o estado à vista com o atraso parado: até 15 s pelas duas em "ok" com 1 barra — no deploy do #676, com o runner a 2–3
    // quadros/s, B estava "instável" no instante da leitura: os pacotes atrasados 700 ms e a máquina lenta passavam do limite do
    // corte por um momento)
    const umaBarra = () => { const v = window.__golaco.online.sinal.aVista; return v?.estado === 'ok' && v?.barras === 1; };
    await Promise.all([A, B].map(p => p.waitForFunction(umaBarra, null, { timeout: 15000, polling: 200 }).catch(() => {})));
    const [cA, cB] = await Promise.all([sinal(A), sinal(B)]);
    await A.evaluate(() => window.__golaco.online.redeTeste({ atraso: 0 }));
    const voltou = await B.waitForFunction(m => { const x = window.__golaco.online.sinal; return x.mediana != null && x.mediana < (m ?? 0) + 250; }, base, { timeout: 60000, polling: 200 }).then(() => true, () => false);
    const c2 = await sinal(B);
    meta('P12b a leitura segue a rede: A atrasa o que sai 700 ms — a mediana do RTT de B sobe ≥ 500 ms e as duas mostram 1 barra (ok, sem piscar); sem o atraso, a mediana volta',
      `mediana de B ${f0(base)} → ${f0(cB.mediana)} ms (p95 ${f0(cB.p95)}); à vista A ${cA.aVista?.estado}/${cA.aVista?.barras}, B ${cB.aVista?.estado}/${cB.aVista?.barras}; depois ${f0(c2.mediana)} ms`,
      subiu && cA.aVista?.estado === 'ok' && cA.aVista?.barras === 1 && cB.aVista?.estado === 'ok' && cB.aVista?.barras === 1 && voltou);
    // P12c: A corta os pacotes do jogo
    await B.waitForFunction(() => window.__golaco.online.sinal.aVista.estado === 'ok', null, { timeout: 30000, polling: 200 }).catch(() => {});
    const tCorte = Date.now();
    await A.evaluate(() => window.__golaco.online.redeTeste({ corte: true }));
    const inst = await B.waitForFunction(() => window.__golaco.online.sinal.aVista.estado === 'instavel', null, { timeout: 20000, polling: 100 }).then(() => true, () => false);
    const tInst = Date.now() - tCorte;
    const pisca = await B.evaluate(() => {
      const r = document.querySelector('#online-sinal rect');
      return { nome: r ? getComputedStyle(r).animationName : null, barras: document.getElementById('online-sinal')?.dataset.barras };
    });
    await A.evaluate(() => window.__golaco.online.redeTeste({ corte: false }));
    const tVolta = Date.now();
    const saiu = await B.waitForFunction(() => window.__golaco.online.sinal.aVista.estado === 'ok', null, { timeout: 30000, polling: 100 }).then(() => true, () => false);
    const tSaiu = Date.now() - tVolta;
    meta('P12c sem pacote: A corta os pacotes do jogo — B em "instável" (1 barra, a 1ª piscando) em ≤ 2,5 s e sai dele quando A volta',
      `instável ${inst ? `em ${(tInst / 1000).toFixed(1)} s` : 'NÃO'} (barras ${pisca.barras}, animação "${pisca.nome}"); a volta ${saiu ? `em ${(tSaiu / 1000).toFixed(1)} s` : 'NÃO'}`,
      inst && tInst <= 2500 && pisca.barras === '1' && pisca.nome === 'online-sinal-pisca' && saiu);
    // P12d (a janela do P12b e do P12c: 2 leituras por segundo no máximo; o DOM só quando muda)
    const c1 = await sinal(B), t1d = Date.now();
    const { escritas, iguais } = await B.evaluate(() => window.__p12 ?? { escritas: -1, iguais: -1 });
    const seg = (t1d - t0d) / 1000, leituras = c1.leituras - c0.leituras, porSeg = leituras / seg;
    meta('P12d a leitura 2 vezes por segundo (≤ 2,2 por segundo de relógio) e o DOM só quando muda (nenhuma escrita do mesmo valor; menos escritas que leituras)',
      `${leituras} leituras em ${seg.toFixed(1)} s (${porSeg.toFixed(2)}/s); ${escritas} escritas no DOM (${iguais} com o mesmo valor)`,
      porSeg > 0 && porSeg <= 2.2 && escritas >= 2 && iguais === 0 && escritas < leituras);
    // P12e: as cores pelo estado (forçado)
    const cores = await B.evaluate(async () => {
      const g = window.__golaco, out = {};
      const espera = () => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
      for (const [k, v] of [['3', { estado: 'ok', barras: 3 }], ['2', { estado: 'ok', barras: 2 }], ['1', { estado: 'ok', barras: 1 }], ['inst', { estado: 'instavel', barras: 1 }], ['medindo', { estado: 'medindo', barras: 0 }]]) {
        g.online.sinalDeTeste(v); await espera();
        out[k] = [...document.querySelectorAll('#online-sinal rect')].map(r => ({ fill: getComputedStyle(r).fill, anim: getComputedStyle(r).animationName }));
      }
      return out;
    });
    await B.emulateMedia({ reducedMotion: 'reduce' });
    const reduz = await B.evaluate(async () => { window.__golaco.online.sinalDeTeste({ estado: 'instavel', barras: 1 }); await new Promise(ok => requestAnimationFrame(ok)); return getComputedStyle(document.querySelector('#online-sinal rect')).animationName; });
    await B.emulateMedia({ reducedMotion: null });
    await B.evaluate(() => window.__golaco.online.sinalDeTeste(null));
    const VERDE = 'rgb(34, 197, 94)', AMBAR = 'rgb(245, 165, 36)', VERM = 'rgb(240, 82, 82)', APAG = /rgba\(255, 255, 255, 0\.3/;
    const f = (k, i) => cores[k]?.[i]?.fill ?? '';
    const okCores = cores['3']?.length === 3 && [0, 1, 2].every(i => f('3', i) === VERDE)
      && f('2', 0) === AMBAR && f('2', 1) === AMBAR && APAG.test(f('2', 2))
      && f('1', 0) === VERM && APAG.test(f('1', 1)) && APAG.test(f('1', 2))
      && cores.inst?.[0]?.anim === 'online-sinal-pisca' && cores['1']?.[0]?.anim === 'none'
      && [0, 1, 2].every(i => APAG.test(f('medindo', i))) && reduz === 'none';
    meta('P12e as cores pelo estado: 3 verdes; 2 âmbar + 1 apagada; 1 vermelha + 2 apagadas; "instável" com a 1ª piscando (parada com "reduzir movimento"); "medindo" apagadas',
      Object.entries(cores).map(([k, v]) => `${k}: ${v.map(x => `${x.fill.replace(/\s/g, '')}${x.anim !== 'none' ? ' pisca' : ''}`).join(' ')}`).join(' · ') + ` · reduzir movimento: ${reduz}`, okCores);
    // P12f: some com a pausa e as cenas (como o ≡)
    const some = await B.evaluate(async () => {
      const e = document.getElementById('online-sinal'), h = document.documentElement, out = {};
      for (const c of ['pausa-aberta', 'em-replay', 'em-comemoracao', 'em-substituicao', 'em-cena', 'fim-faixa']) {
        h.classList.add(c); out[c] = getComputedStyle(e).display; h.classList.remove(c);
      }
      window.__golaco.abrirMenu(); await new Promise(ok => requestAnimationFrame(ok));
      out.menu = getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden' ? 'escondido' : 'À VISTA';
      window.__golaco.fecharMenu(); await new Promise(ok => requestAnimationFrame(ok));
      out.depois = getComputedStyle(e).display;
      return out;
    });
    meta('P12f o sinal some com a pausa aberta, o replay, a comemoração, a substituição, a cena e a faixa do fim (e volta com a pausa fechada)',
      Object.entries(some).map(([k, v]) => `${k} ${v}`).join(' · '),
      ['pausa-aberta', 'em-replay', 'em-comemoracao', 'em-substituicao', 'em-cena', 'fim-faixa'].every(k => some[k] === 'none') && some.menu === 'escondido' && some.depois !== 'none');
    // P12g: o mesmo jogo
    await Promise.all([A, B].map(async p => { const n = (await sinal(p)).n; await p.waitForFunction(k => window.__golaco.online.n >= k, n + 120, { timeout: 120000 }).catch(() => {}); }));
    const [ha, hb] = await Promise.all([A, B].map(p => p.evaluate(() => ({ hashes: window.__golaco.online.hashes, dessinc: window.__golaco.online.dessinc }))));
    const c = comparar(ha, hb);
    meta('P12g o mesmo jogo nas duas com a rede de mentira (atraso, corte e volta): hashes a cada 60 passos, sem dessincronia',
      `${c.difs} diferentes de ${c.comuns} em comum; dessincronia ${ha.dessinc ? 'SIM' : 'não'}/${hb.dessinc ? 'SIM' : 'não'}`, c.comuns >= 5 && c.difs === 0 && !ha.dessinc && !hb.dessinc);
  } catch (e) { meta('P12 execução', String(e?.stack ?? e).slice(0, 300), false); }
  finally { await s.navegador.close(); }
}

// ------------------------------------------------------------------------------------------------ P13 (item 98)
/** A pausa nova no online: a pausa combinada com a pausa aberta, o "Continuar a partida" e o Sair armado pelo meio de verdade. */
async function secaoP13() {
  const s = await abrir({ largura: 1280, altura: 720, dpr: 1, toque: false });
  const sala = 'pausa98' + Date.now();
  const q = lado => `${srv.url}index.html?online=${sala}&transporte=bc&lado=${lado}&ia=1&semente=7&min=2&q=baixa&replay=0&comemoracao=0&prejogo=0&D=4`;
  await s.contexto.addInitScript(() => {
    // o controle de mentira (o Ⓐ do P13c): conectado só quando ligado
    const P = window.__pad = { ligado: false, botoes: [] };
    const bt = () => Array.from({ length: 17 }, (_, i) => ({ pressed: P.botoes.includes(i), value: P.botoes.includes(i) ? 1 : 0, touched: false }));
    const orig = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [];
    navigator.getGamepads = () => (P.ligado ? [{ connected: true, mapping: 'standard', index: 0, id: 'teste', timestamp: 0, axes: [0, 0, 0, 0], buttons: bt() }] : orig());
  });
  const A = s.pagina, B = await s.contexto.newPage();
  for (const [p, nome] of [[A, 'A'], [B, 'B']]) {
    p.on('pageerror', e => erros.push(`P13 ${nome}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') erros.push(`P13 ${nome}: ${m.text()}`); });
  }
  const quadrosDe = (p, k) => p.evaluate(k => new Promise(ok => { let q = 0; const f = () => (++q >= k ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), k);
  const tela = p => p.evaluate(() => {
    const R = e => { if (!e) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 ? e.textContent.trim() : null; };
    const h2 = document.querySelector('#menu .janela-topo h2'), av = document.getElementById('online-aviso');
    return { menu: !document.getElementById('menu').hidden, tit: R(document.querySelector('#menu .janela-topo .online-pausa-tempo')), cmd: R(document.querySelector('#menu .pausa-comandos .pc-pausa-online')),
      corta: h2 ? h2.scrollWidth - h2.clientWidth : null, aviso: av && !av.hidden && getComputedStyle(av).display !== 'none' ? av.textContent.trim() : '',
      item: document.querySelector('#btn-online-pausar .item-txt')?.textContent ?? '', estado: document.querySelector('#btn-online-pausar small')?.textContent ?? '',
      sair: document.querySelector('#btn-online-sair .item-txt')?.textContent.trim() ?? '', disco: !!document.querySelector('#btn-online-sair .item-txt .pc-disco'),
      pc: window.__golaco.online?.pausaCombinada ?? null, n: window.__golaco.online?.n ?? 0, enc: window.__golaco.online?.encerrado };
  });
  const seg = t => { const m = /^(\d):(\d\d)$/.exec(t ?? ''); return m ? +m[1] * 60 + +m[2] : null; };
  try {
    await Promise.all([A.goto(q(0), { waitUntil: 'load' }), B.goto(q(1), { waitUntil: 'load' })]);
    await Promise.all([A, B].map(p => p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online && (window.__golaco.online.n ?? 0) >= 60, null, { timeout: 300000 })));
    // P13a: A pausa; B abre a pausa
    await A.evaluate(() => window.__golaco.online.pausar());
    await B.waitForFunction(() => /Pausado por/.test(window.__golaco.online.aviso), null, { timeout: 30000, polling: 200 }).catch(() => {});
    const b0 = await tela(B);
    await B.evaluate(() => window.__golaco.abrirMenu());
    await quadrosDe(B, 3);
    const b1 = await tela(B);
    await B.waitForTimeout(2500); await quadrosDe(B, 2);
    const b2 = await tela(B);
    const cel = [];
    for (const [w, h] of [[844, 390], [568, 320]]) {
      await B.setViewportSize({ width: w, height: h }); await quadrosDe(B, 3);
      cel.push([`${w}×${h}`, await tela(B)]);
    }
    await B.setViewportSize({ width: 1280, height: 720 }); await quadrosDe(B, 2);
    await B.evaluate(() => window.__golaco.fecharMenu()); await quadrosDe(B, 3);
    const b3 = await tela(B);
    const okA = /Pausado por/.test(b0.aviso) && b1.menu && b1.aviso === '' && seg(b1.cmd) != null && !b1.tit && seg(b2.cmd) != null && seg(b2.cmd) < seg(b1.cmd)
      && cel.every(([, x]) => seg(x.tit) != null && !x.cmd && x.aviso === '' && !(x.corta > 1)) && !b3.menu && /Pausado por/.test(b3.aviso) && b1.pc?.de === 'dele';
    meta('P13a A pausa e B abre a pausa: o aviso "Pausado por" sai com ela aberta e volta quando fecha; os segundos do outro nos comandos do PC (contando para baixo) e no título da faixa em 844×390 e 568×320',
      `antes "${b0.aviso.slice(0, 30)}" · aberta: aviso "${b1.aviso}", comandos "${b1.cmd ?? '—'}" → "${b2.cmd ?? '—'}", título ${b1.tit ?? '—'} · ${cel.map(([t, x]) => `${t}: título "${x.tit ?? '—'}", comandos ${x.cmd ?? '—'}${x.corta > 1 ? `, nome cortado ${x.corta} px` : ''}`).join(' · ')} · fechada: "${b3.aviso.slice(0, 30)}"`, okA);
    // P13b: A abre a pausa e continua pelo item
    await A.evaluate(() => window.__golaco.abrirMenu()); await quadrosDe(A, 3);
    const a1 = await tela(A);
    await A.click('#btn-online-pausar');
    // (logo depois do clique: a contagem de 3 s começou; com 1–2 quadros por segundo aqui ela pode acabar antes de 3 quadros)
    const a2c = await A.evaluate(() => ({ ...window.__golaco.online.pausaCombinada, menu: !document.getElementById('menu').hidden }));
    await quadrosDe(A, 3);
    const a2 = await tela(A);
    const nA = a2.n, nB = (await tela(B)).n;
    const andou = await Promise.all([A.waitForFunction(k => window.__golaco.online.n >= k, nA + 60, { timeout: 60000 }).then(() => true, () => false),
      B.waitForFunction(k => window.__golaco.online.n >= k, nB + 60, { timeout: 60000 }).then(() => true, () => false)]);
    await A.evaluate(() => window.__golaco.abrirMenu()); await quadrosDe(A, 3);
    const a3 = await tela(A);
    meta('P13b A abre a pausa: "Continuar a partida" no lugar de "Pausar a partida"; o clique nele continua (a contagem de 3 s, a pausa fecha) e os dois andam; o item volta a "Pausar a partida" (2 restantes)',
      `aberta: "${a1.item}" ${a1.estado ? `(${a1.estado})` : ''} · clique: ${a2c.contagem ? 'a contagem começou' : `SEM a contagem (${a2c.de ?? 'sem pausa'})`}, pausa ${a2.menu ? 'ABERTA' : 'fechada'} · andaram ${andou.join('/')} · depois "${a3.item}" (${a3.estado})`,
      a1.item === 'Continuar a partida' && a2c.de === 'minha' && a2c.contagem && !a2.menu && andou.every(Boolean) && a3.item === 'Pausar a partida' && a3.estado === '2 restantes');
    // P13c: o Sair armado de A pelo meio de verdade (a pausa de A aberta; entre um e outro, 3,2 s para desarmar)
    const desarma = async () => { await A.waitForTimeout(3300); await A.waitForFunction(() => document.querySelector('#btn-online-sair .item-txt')?.textContent === 'Sair da partida', null, { timeout: 15000 }).catch(() => {}); };
    await A.click('#btn-online-sair'); await quadrosDe(A, 1);
    const sMouse = await tela(A);
    await desarma();
    await A.focus('#btn-online-sair'); await A.keyboard.press('Enter'); await quadrosDe(A, 1);
    const sEnter = await tela(A);
    await desarma();
    await A.focus('#btn-online-sair');
    await A.evaluate(() => { window.__pad.ligado = true; window.__pad.botoes = [0]; });
    await A.waitForFunction(() => document.querySelector('#btn-online-sair .item-txt')?.textContent !== 'Sair da partida', null, { timeout: 15000 }).catch(() => {});
    await A.evaluate(() => { window.__pad.botoes = []; });
    const sPad = await tela(A);
    await A.evaluate(() => { window.__pad.ligado = false; });
    meta('P13c o Sair armado pelo meio de verdade: o clique do mouse, o Enter e o Ⓐ do controle, cada um com o seu texto, sem sair',
      `mouse "${sMouse.sair}" · Enter "${sEnter.sair}" · controle "${sPad.sair}"${sPad.disco ? ' (com o disco)' : ''} · ${[sMouse, sEnter, sPad].some(x => x.enc) ? 'SAIU' : 'não saiu'}`,
      sMouse.sair === 'Clique de novo: sair' && sEnter.sair === 'Enter de novo: sair' && /^A de novo: sair$/.test(sPad.sair) && sPad.disco && ![sMouse, sEnter, sPad].some(x => x.enc));
    await A.evaluate(() => window.__golaco.fecharMenu());
    const [ha, hb] = await Promise.all([A, B].map(p => p.evaluate(() => ({ hashes: window.__golaco.online.hashes, dessinc: window.__golaco.online.dessinc }))));
    const c = comparar(ha, hb);
    meta('P13d o mesmo jogo nas duas com as pausas (hashes a cada 60 passos), sem dessincronia', `${c.difs} diferentes de ${c.comuns} em comum; dessincronia ${ha.dessinc ? 'SIM' : 'não'}/${hb.dessinc ? 'SIM' : 'não'}`,
      c.comuns >= 3 && c.difs === 0 && !ha.dessinc && !hb.dessinc);
  } catch (e) { meta('P13 execução', String(e?.stack ?? e).slice(0, 300), false); }
  finally { await s.navegador.close(); }
}
