// Teste da PAUSA do item 58 (dono, 23/10: "não quero ele assim, quero ele igual ao do FIFA" — a pausa do EA FC 24 — "só quero
// que tenha que aparecer o campinho do time no canto direito"; contrato "Pausa (item 58)" no CONTRATOS.md, PESQUISA-ESTADIO.md
// §7.3). Navegador (Chromium pelo Playwright; a régua em tools/lib/pausa-medidas.mjs). Celular deitado em 844×390, 667×375,
// 640×360 e 568×320 com toque e o entalhe simulado; PC em 1280×720; a partida, o fim, os treinos, o Livre, os Pênaltis, o ?tm (num
// quadro COM a meta viewport, como o Total Match de verdade: pedido A, pedido B com a trava, Livre e Pênaltis) e o online (2 abas).
//   P1  a lista à esquerda (uma coluna, na ordem do FC 24 por modo) e o cartão do meu time à direita, nada encostando, cortado ou
//       fora da área segura; CADA item do 1º nível com o foco (a letra maior e o negrito) cabe na linha — também no PC fora do
//       16:9 (1024×768, 1280×1024, 1440×900, 1280×800, 800×600: a letra crescia com a altura e a faixa com a largura), o
//       "Voltar ao Total Match" do fim do TM e o "Sair" armado do online (revisão do item 58, F1)
//   P2  sem rolar em todos os níveis (1º, Opções, Modo de jogo, Estatísticas, Jogadores e Câmera do Livre) × modos × telas,
//       também no PC baixo (1366×600, 1280×520, 1000×520: as Opções rolavam com a barra escondida — F2) e nada saindo das
//       pílulas do Modo de jogo na janela estreita (800×600 — F3)
//   P3  o jogo à vista (pelo print: a luminância com a pausa ≥ 60% da sem ela): ≥ 40% no PC, 25% em 844×390, 17% em 667 e 640,
//       14% em 568×320 (desde o item 95 o print é o dos bastidores: o close do controlado no lugar do quadro parado da TV)
//   P3b (item 95) a câmera de "bastidores" do FC 24 no fundo da pausa: com ela aberta (fora do online) o quadro desenhado é o close
//       de lente longa do CONTROLADO (o id, o fov 14°), o corpo dele inteiro na tela (a cabeça e os pés), com ≥ 45% da altura da
//       tela, o meio dele na janela entre a faixa da lista e o cartão do time (±6% da largura) e o peito fora do cartão (onde há
//       janela: o PC, 844, 915 e 932; de 667 px para baixo a faixa encosta no cartão e o close fica atrás do degradê); ao fechar, a
//       TV de volta por CORTE (o 1º quadro já na pose de antes, a ≤ 0,3 m; a lente dos bastidores a ≥ 3 m dela); no online, nada (o
//       jogo anda: a TV). No PC 1280×720 e no celular (as 6 telas). Na base reprova (sem a câmera: o quadro parado da TV)
//   P4  o campinho: 11 fichas na ordem da formação, número e nome de camisa, a formação do rascunho (o Editar time com 4-4-2 →
//       PRONTO: "4-4-2" antes de o jogo voltar), sem encostar, letras ≥ 10/11 px, o amarelo, o expulso como vaga vazia, o ↑ de
//       quem entra, o anel de "você"; tocar no cartão abre o editor (e não abre na trava); treinos e disputa sem ele; no Livre só
//       quem está em campo
//   P5  teclado: ↓/↑ andam; Esc no submenu volta ao 1º nível com o foco no item que o abriu e Esc de novo fecha; 40 Tabs e 40
//       Shift+Tabs não saem da pausa; o HUD, os botões de toque e a camada das cenas ficam inert com ela aberta — menos o aviso
//       (role=status), que fica fora do inert e por cima da pausa (revisão do item 58, F6)
//   P6  alvos ≥ 44 × 32 px (28 em 568×320; no PC altura ≥ 32); (item 99) 44 × 44 onde há lugar: as Opções em 844×390 e TODOS os
//       níveis nas telas altas do celular, 932×430 (o entalhe do Pro Max: 59 dos lados, 21 embaixo; também no ?tm) e 915×412 (Android,
//       sem área segura) — na base o 1º nível delas tem 40,6/41,0 px e as Opções 32–36
//   P7  leitor de tela: o diálogo "Pausa: …", os grupos das Opções com nome, o cartão como região com nome e resumo, as
//       Estatísticas como tabela com legenda
//   P8  a cara do TM sem ?tm: a Inter TM nos itens (carregada), a barra do foco #22c55e, contraste ≥ 4,5:1 (texto) e ≥ 3:1 (barra)
//   P9  o X no centro do ≡ (±4 px) fecha e não reabre; tocar no jogo fecha; tocar na faixa vazia não fecha
//   P10 todo comando pelos 3 meios (toque, teclado só com setas + Enter, controle pelas ações menu-*) chega ao comando() com o
//       mesmo (c, v); Voltar ao jogo ≤ 2 nos três, Editar time ≤ 2 toques e ≤ 3 teclas/apertos (o resto: tabela informativa)
//   P11 (item 33) a linha "Duração | Dificuldade" do "Modo de jogo": à vista na partida (fora do TM, no fim fora do TM e no TM,
//       com o submenu "Partida e cenas"; com o pedido travando — ajustesFixos — à vista e TRAVADA: aria-disabled, revisão A6);
//       escondida nos treinos, no Livre, nos Pênaltis, no online e no fim do TM; o item do 1º nível com o que vale, inteiro (no PC
//       "4 min · Normal", no celular deitado "Normal"; revisão A2); os rótulos inteiros dentro do botão em todas as telas (em
//       568×320 com o padding de
//       16 px o "Dificuldade" — 78 px — não cabia nos 73,5 de dentro); no celular deitado a altura do nível igual com e sem ela
//       (a célula vazia da grade); os 2 ciclos pelos 3 meios entram no P10; no fim do jogo (celular, pelo toque, sem os SECOS)
//       cada toque nos ciclos anda um valor a partir da escolha da página e o rótulo mostra a escolha; o toque no terço da
//       esquerda (‹) volta um valor (revisão A3); o "Jogar de novo" começa com a escolha (revisão do item 33, A1: lendo a partida
//       que acabou o ciclo travava)
//       (item 117) ← → MUDAM a duração e a dificuldade com o foco no botão, pelo teclado e pelo controle (no PC e, pelo controle, na
//       grade do celular), o foco fica; ↓/↑ andam entre os dois e entram na linha pela Duração (de cima) e pela Dificuldade (de
//       baixo); travados (ajustesFixos), as setas não mudam nada; o item do 1º nível com a duração também no celular de ≥ 720 px de
//       largura (no TM ≥ 812): "4 min · Normal", inteiro com o foco. Na base reprova (as setas só moviam o foco; o celular só "Normal")
//   (item 125, dono 05/11: "fontes tem que ser mais legais, o campinho um pouco maior, tem que ser mais legal")
//   P4  + o campo MAIOR: a área do campo ≥ 1,30 × a da base no PC (1920×1010, 1280×720, 1024×768) e em 844×390, ≥ 1,15 em 667×375 e
//       ≥ 1,10 em 568×320 sobre o certo da base (220×173: lá ele vazava); o campo DENTRO do cartão em todas (na base vazava 8 px em
//       568×320: o parseFloat de um calc() dava NaN)
//   P8  a letra dos itens é a TM Cond (600; o foco 800), carregada (antes a Inter TM); a barra e o contraste como antes
//   P12 nomes cortados ("…") no campinho: PC 0; 844 0; 667 ≤ 1; 568 ≤ 5 (na base 0/1/3 no PC e 4/4/8 no celular com o pedido A)
//   (item 97) P4 + o "C" do capitão em UMA ficha, a do jogador da regra da fila do pré-jogo (o de linha de maior nível; empate, o
//       menor número; contada aqui), letra ≥ 11 px (também em 568×320), dentro do campo, sem encostar nas outras fichas nem nas
//       marcas da mesma; o resumo do leitor de tela com "Capitão: …" (P7). Na base (sem o capitão) reprova
//   P13 PC 1920×1010: a letra mínima dos submenus — rótulos das Opções ≥ 14, títulos ≥ 20, valores das Estatísticas ≥ 20 (na base,
//       px fixos: 13–15)
//   (as medidas com as transições e animações da pausa DESLIGADAS — o foco anda 6 px em 160 ms e a lista entra em cascata: o teste
//   mede o estado final, não o meio do movimento; lição do relógio das animações sem GPU, "Tela limpa")
//   P14 (o Modo Leilão do TM, PR 6: as notas escondidas; ?notasOcultas=1 = o partida.notasOcultas do pedido) no PC 1280×720 e no
//       celular 844×390: a pausa (o 1º nível com o cartão do meu time, as Opções, o Modo de jogo e as Estatísticas) sem nenhuma nota
//       ("nota N", "geral N", .pp-nota, .c-nota) e o cartão IGUAL ao sem o parâmetro (as mesmas fichas: a pausa não depende da nota)
//   (item 45, C12: a queda automática da qualidade)
//   P15 com a queda (Automática + __golaco.quedaDeTeste), a linha "Agora: Baixa (o aparelho não segurou a Média; escolha Média para
//       tentar de novo)" à vista nas Opções — também no celular, onde a linha da qualidade some sem a queda —, numa linha só e
//       inteira de 844×390 a 568×320, e as Opções sem rolar (o P2); no PC ("Agora: Média … a Alta") em 1280×720 e nas janelas
//       baixas (1366×600, 1280×520, 1000×520, 800×600). Sem a queda (a base) reprova
//   (item 98, a pausa nova no online) o online também nas telas 16:10 (1440×900, 1280×800) e 5:4 (1280×1024) do PC no P1/P2; no P1,
//       o Sair armado nos 4 textos pelo meio que armou ("Toque de novo: sair", "Clique…", "Enter…", "Ⓐ de novo: sair") com o foco;
//   P17 (item 94) a "Ajuda e controles" como um NÍVEL da pausa (antes a janela à parte, que rolava no celular deitado): no
//       celular (844×390 com o entalhe, 667×375, 640×360, 568×320) e no PC (1280×720, 1024×768, 800×600, 1366×600, 1280×520) nada rola
//       fora da LISTA (o nível e a página), 3 abas (Teclado | Controle | Toque) e um painel, e o nível no P1/P2/P6/S5; a aba de chegada é
//       a do meio em uso (o toque, o teclado, o controle); ↓ chega à lista e a rola (o contorno do foco à vista), → troca a aba, Esc/Ⓑ
//       voltam ao 1º nível com o foco no item e de novo fecham; o toque escolhe a aba e o Voltar volta; o H no jogo abre a pausa na
//       Ajuda e o Esc fecha (--so ajuda). Reprova na base
//   P16 (item 96) o 3D PARADO com a pausa aberta (fora do online): pelo relógio de verdade, os desenhos do 3D por segundo com a pausa
//       aberta ≤ 1 e ≤ 30% da fechada (os do laço) e com o Editar time aberto; um comando que muda o que se vê (o Horário nas Opções) desenha
//       e a tela muda (a noite mais escura no print), a janela que muda de tamanho desenha (a tela não fica preta), a volta do editor
//       desenha e, fechada, a pausa volta a desenhar (≥ 0,5/s: o SwiftShader carregado desenha 1–3 quadros/s); os quadros contados no WebGL (um quadro do rAF com alguma chamada de
//       desenho), a régua que também mede a base; no celular 844×390 e no PC 1280×720 (--so quadros). Reprova na base
//   P18 (item 98) a MINHA pausa combinada com a pausa aberta: o aviso dela sai (no meio, ele ficava por cima da lista e do cartão); os
//       segundos (m:ss) no título da faixa no celular e na linha dos comandos no PC, sem cortar o título nem encostar na pílula; o
//       item "Pausar a partida" vira "Continuar a partida" e cabe com o foco
//   (item 140)
//   P19 no celular (844×390, toque) o Ⓐ do controle 200 ms depois de um toque que agiu (o ≡ abre a pausa; o click que o navegador
//       gera depois do toque é engolido por 450 ms) aperta o botão em foco (o "Voltar ao jogo": a pausa fecha) — o click do
//       controle leva a marca da origem (toque-botao.js clicarPeloControle); na base ele era engolido. E 700 ms depois, o de controle.
//       O de 200 ms só conta DENTRO da janela: com a página ocupada o setTimeout atrasa (no CI do #674, 484 ms) e o toque se repete,
//       até 5 vezes
//       (--so toque)
//   S1  o mundo parado com a pausa aberta (0 passos em 60 quadros; 10 em 10 fechada); no online o jogo anda (de propósito: ≥ 1 passo
//       e ≥ 40% dos passos POR QUADRO do rAF de B da janela fechada — item 45, C15)
//   S2  0 erros no console        S5  a menor letra ≥ 11 px (o campinho ≥ 10 em 568×320)
//   node tools/teste-pausa-tela.mjs [--raiz <pasta golaco>] [--so cel|pc|tm|online|notas|queda|quadros|ajuda|toque]
// (--raiz: mede outra cópia do jogo — a base a5abaa4e tem de REPROVAR)
import path from 'node:path';
import { servidor, abrir, RAIZ as RAIZ_PADRAO } from './lib/navegador.mjs';
import { PED_A, PED_B } from './lib/pedidos-tm.mjs';
import { ORDEM, COMANDOS, SECOS, MEDIR, FOCO, FOCO_LARGURA, margemCelular, LINHA_AJUSTES } from './lib/pausa-medidas.mjs';
import { medirTipografia, resumoTipografia, FAMILIAS_SISTEMA } from './lib/tipografia.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const RAIZ = path.resolve(arg('--raiz', RAIZ_PADRAO));
const SO = arg('--so', null);
const CEL = [[844, 390], [667, 375], [640, 360], [568, 320]];
// (item 99) as telas mais altas do celular deitado, onde os alvos têm 44 px: 932×430 (iPhone Pro Max/Plus: o entalhe de 59 px dos
// lados e 21 embaixo) e 915×412 (Android grande: sem área segura no Chrome)
const CEL_ALTAS = [[932, 430, 'promax'], [915, 412, 'android']];
/** (item 99) A área segura simulada da tela: 'android' sem o entalhe; 'promax' com os 59 px dos lados; o resto, o ?entalhe=1. */
const entalheDaTela = (pg, tipo) => pg.evaluate(t => {
  const h = document.documentElement;
  h.classList.toggle('entalhe-simulado', t !== 'android');
  for (const v of ['--sa-l', '--sa-r']) if (t === 'promax') h.style.setProperty(v, '59px'); else h.style.removeProperty(v);
}, tipo ?? 'iphone');
const PC = [1280, 720];
// o PC fora do 16:9 e baixo (revisão do item 58: F1 4:3, 5:4 e 16:10; F2 a janela do notebook fora da tela cheia; F3 a estreita)
const PC_MAIS = [[1024, 768], [1280, 1024], [1440, 900], [1280, 800], [800, 600], [1366, 600], [1280, 520], [1000, 520]];
const Q = 'q=baixa&replay=0&comemoracao=0&semente=5';
const META_P3 = { 1280: 0.40, 932: 0.25, 915: 0.25, 844: 0.25, 667: 0.17, 640: 0.17, 568: 0.14 };
const srv = await servidor(0, RAIZ);
const res = [];
const meta = (nome, medido, alvo, ok) => { res.push({ nome, medido, alvo, ok: !!ok }); console.log(`${ok ? 'PASSOU  ' : 'REPROVOU'}  ${nome}\n          ${medido}  (alvo: ${alvo})`); };
const erros = [];
// as coletas das metas (cada sessão soma aqui; as metas saem no fim)
const P = { p1: [], p1n: 0, p2: [], p2n: 0, p6: [], p6n: 0, s5: [], s5n: 0, p3: [], p3b: [], p4: [], p5: [], p7: [], p8: [], p9: [], p10: [], p10custo: [], s1: [], p11: [], p11n: 0, p12: [], p13: [], p15: [], p16: [], p17: [], p18: [], p18f: [], p19: [] };
// (item 125) a área do campo da BASE (29d67bad; o mapa do item 125, a mesma pausa, com o entalhe no celular) e a meta de cada tela
const CAMPO_BASE = { '1920x1010': [554, 444, 1.30], '1280x720': [362, 290, 1.30], '1024x768': [285, 228, 1.30], '844x390': [282, 226, 1.30], '667x375': [282, 226, 1.15], '568x320': [220, 173, 1.10] };
const CORTADOS_MAX = { '1920x1010': 0, '1280x720': 0, '1024x768': 0, '844x390': 0, '667x375': 1, '568x320': 5 };
/** P11: confere a medida da linha "Duração | Dificuldade" (LINHA_AJUSTES) contra o esperado (vis: à vista?; cel: celular deitado). */
function conferirAjustes(rot, a, vis, { cel = false, titulo = null, travada = false, item = true } = {}) {
  P.p11n++;
  if (!a) { P.p11.push(`${rot}: sem medida`); return; }
  if (vis !== a.visivel) { P.p11.push(`${rot}: ${a.visivel ? 'à vista' : 'escondida'} (esperada ${vis ? 'à vista' : 'escondida'})`); return; }
  if (!vis) return;
  // (revisão A6: com o pedido travando, à vista e desabilitada; A2: o item do 1º nível mostra o que vale, inteiro)
  if (travada !== !!a.travada) P.p11.push(`${rot}: a linha ${a.travada ? 'travada' : 'livre'} (esperada ${travada ? 'travada' : 'livre'})`);
  if (item && (!a.estadoItem || a.estadoItem.texto !== a.esperadoItem)) P.p11.push(`${rot}: o item do 1º nível diz "${a.estadoItem?.texto ?? '—'}" (esperado "${a.esperadoItem}")`);
  if (item && a.estadoItem?.corta) P.p11.push(`${rot}: o estado do item "${a.estadoItem.texto}" cortado`);
  for (const b of a.btns) {
    if (!b.cabe) P.p11.push(`${rot}: "${b.rotulo}" (${b.rotuloW} px) não cabe no botão de ${b.w} px`);
    if (b.smallCorta) P.p11.push(`${rot}: "${b.small}" cortado`);
  }
  if (cel && Math.abs(a.h - a.hSem) > 0.5) P.p11.push(`${rot}: a linha muda a altura do nível ${a.hSem} → ${a.h} px`);
  if (titulo && a.titulo !== titulo) P.p11.push(`${rot}: o submenu se chama "${a.titulo}" (esperado "${titulo}")`);
}
const nada = () => {};

// ------------------------------------------------------------------ ajudantes
const quadros = (pg, n = 2) => pg.evaluate(n => new Promise(ok => { let k = 0; const f = () => (++k >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
async function pronta(pg) {
  await pg.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 240000 });
  await pg.evaluate(() => document.fonts?.ready);
  // (item 125) as transições e animações da pausa desligadas: mede o estado FINAL (o foco andou os 6 px; a lista já entrou)
  await pg.evaluate(() => { const e = document.createElement('style'); e.dataset.teste = 'sem-movimento'; e.textContent = '#menu *, #menu *::before, #menu *::after { transition: none !important; animation: none !important; }'; document.head.appendChild(e); });
}
/** (item 125) O campinho da pausa na tela de agora: o campo, o cartão (dentro?), os nomes cortados, a letra. */
async function medirCampinho(pg) {
  return pg.evaluate(async () => {
    const t = window.__golaco.pausa?.tela, c = document.getElementById('pausa-time'), cp = c?.querySelector('.pt-campo');
    if (!t || !t.visivel || !c || !cp) return null;
    const rc = c.getBoundingClientRect(), rf = cp.getBoundingClientRect(), cs = getComputedStyle(c);
    const dentroBaixo = rc.bottom - parseFloat(cs.borderBottomWidth) - rf.bottom, dentroDir = rc.right - parseFloat(cs.borderRightWidth) - rf.right;
    // (item 97) o capitão: o "C" em UMA ficha, a do jogador que a regra da fila do pré-jogo dá (contada aqui, independente: o de
    // linha de maior nível, empate o menor número, entre os que estão no cartão — sem os expulsos e sem o goleiro), letra ≥ 11, dentro
    // do campo e sem encostar no disco, no nome nem nas marcas das outras fichas, nem no amarelo e no ↑ da mesma
    let cap = null;
    try {
      const { fichaDe } = await import('./js/elenco.js');
      const d = window.__golaco.pausa.dados();
      const com = t.fichas.filter(f => f.capitao);
      const cand = (d?.fichas ?? []).filter(f => !f.expulso && !f.gol);
      let esp = null, fe = null;
      for (const f of cand) { const x = fichaDe(f.id) ?? { nivel: 0, num: 99 }; if (!fe || x.nivel > fe.nivel || (x.nivel === fe.nivel && x.num < fe.num)) { esp = f.id; fe = x; } }
      const enc = (a, b) => a && b && a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
      const k = com[0]?.capitao ?? null, dono = com[0] ?? null;
      const outros = [];
      for (const f of t.fichas) {
        if (f === dono) continue;
        outros.push(f.disco, f.nomeCaixa);
      }
      const marcas = dono ? [...document.querySelectorAll(`#pausa-time .pt-ficha[data-vaga="${dono.vaga}"] .pt-amarelo, #pausa-time .pt-ficha[data-vaga="${dono.vaga}"] .pt-entra, #pausa-time .pt-ficha[data-vaga="${dono.vaga}"] .pt-nm`)].map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }) : [];
      cap = { n: com.length, id: dono?.id ?? null, esperado: esp, letra: k?.letra ?? null, texto: k?.texto ?? null,
        dentro: !!k && k.x >= rf.left - 0.5 && k.y >= rf.top - 0.5 && k.x + k.w <= rf.right + 0.5 && k.y + k.h <= rf.bottom + 0.5,
        encosta: !!k && [...outros, ...marcas].some(b => enc(k, b)) };
    } catch (e) { cap = { erro: String(e.message ?? e) }; }
    return { w: rf.width, h: rf.height, dentro: dentroBaixo >= -0.5 && dentroDir >= -0.5, vaza: Math.max(0, -dentroBaixo, -dentroDir),
      cortados: t.fichas.filter(f => f.nomeCortado).map(f => f.nome), n: t.fichas.length, letra: Math.min(...t.fichas.map(f => f.letra ?? 99)), disco: t.tamanhos?.disco, cap };
  });
}
/** (item 125) P4 (área e dentro) e P12 (cortados) de uma medida. */
function conferirCampinho(tela, m) {
  const b = CAMPO_BASE[tela];
  if (!m) { P.p4.push({ nome: `${tela}: o campo maior e dentro do cartão`, ok: false, medido: 'sem o campinho' }); P.p12.push({ tela, ok: false, medido: 'sem o campinho' }); return; }
  const raz = b ? (m.w * m.h) / (b[0] * b[1]) : null;
  P.p4.push({ nome: `${tela}: o campo ≥ ${b?.[2] ?? '-'} × a área da base e dentro do cartão`, ok: !!b && raz >= b[2] && m.dentro,
    medido: `campo ${m.w.toFixed(0)}×${m.h.toFixed(0)} (base ${b?.[0]}×${b?.[1]}: ${raz?.toFixed(2)}×); ${m.dentro ? 'dentro' : `VAZA ${m.vaza.toFixed(1)} px`}; disco ${m.disco}, letra ${m.letra}` });
  const lim = CORTADOS_MAX[tela] ?? 0;
  P.p12.push({ tela, ok: m.cortados.length <= lim, medido: `${tela} ${m.cortados.length} (≤ ${lim})${m.cortados.length ? ': ' + m.cortados.join(', ') : ''}` });
  // (item 97) o "C" do capitão
  const c = m.cap ?? {};
  P.p4.push({ nome: `${tela}: o "C" do capitão (a regra da fila do pré-jogo)`, ok: !c.erro && c.n === 1 && c.id != null && c.id === c.esperado && c.texto === 'C' && c.letra >= 11 && c.dentro && !c.encosta,
    medido: c.erro ? `erro ${c.erro}` : `${c.n} "C" (id ${c.id}; a regra: ${c.esperado}), letra ${c.letra ?? '—'} px, ${c.dentro ? 'dentro' : 'FORA'} do campo, ${c.encosta ? 'ENCOSTA' : 'sem encostar'}` });
}
/** (item 125) P13: a letra mínima dos submenus no PC grande (rótulos ≥ 14, títulos ≥ 20, valores ≥ 20). */
async function letrasSubmenus(pg) {
  const out = [];
  for (const [nome, sel, regras] of [
    ['Opções', '#btn-opcoes', [['título', '#menu-opcoes .sub-titulo', 20], ['rótulos', '#menu-opcoes .opcao-rotulo', 14], ['botões', '#menu-opcoes .segmentado button', 14]]],
    ['Partida e cenas', '#btn-modos', [['título', '#menu-modos .sub-titulo', 20], ['botões', '#menu-modos .btn:not(.btn-voltar)', 15]]],
    ['Estatísticas', '#btn-estatisticas', [['título', '#menu-estatisticas .sub-titulo', 20], ['rótulos', '#menu-estatisticas .pausa-est tbody th', 14], ['valores', '#menu-estatisticas .pausa-est tbody td b', 20]]]]) {
    await abrirPausa(pg);
    const tem = await pg.evaluate(s => { const b = document.querySelector(s); return !!b && !b.hidden && b.getClientRects().length > 0; }, sel);
    if (!tem) { out.push({ ok: false, medido: `${nome}: sem o item` }); continue; }
    await pg.evaluate(s => document.querySelector(s).click(), sel);
    await quadros(pg, 2);
    for (const [rot, q, min] of regras) {
      const px = await pg.evaluate(q => { const l = [...document.querySelectorAll(q)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); return l.length ? Math.min(...l.map(e => parseFloat(getComputedStyle(e).fontSize))) : null; }, q);
      out.push({ ok: px != null && px >= min, medido: `${nome} ${rot} ${px ?? '—'} px (≥ ${min})` });
    }
  }
  await pg.evaluate(() => window.__golaco.fecharMenu());
  return out;
}
/** Fecha tudo e abre a pausa no 1º nível; espera o cartão (data-pronto) quando o módulo dele existe. */
async function abrirPausa(pg) {
  await pg.evaluate(() => {
    const g = window.__golaco;
    if (!document.getElementById('ajuda').hidden) g.fecharAjuda();
    if (g.editor?.aberto) g.editor.voltar?.();
    g.fecharMenu();
    g.abrirMenu();
  });
  await pg.waitForFunction(() => !window.__golaco.pausa || window.__golaco.pausa.pronta === false ? true : document.getElementById('pausa-time')?.dataset.pronto === '1', null, { timeout: 15000 }).catch(nada);
  await quadros(pg, 2);
}
async function carregarPausa(pg) { await pg.evaluate(() => window.__golaco.pausa?.carregar?.()).catch(nada); }
/** O relógio manual (o laço não roda sozinho: a pausa e os comandos não dependem dele — o teclado, o toque e as ações vão direto
 *  ao tratarAcao; sem o 3D redesenhado a cada quadro a sessão anda bem mais rápido). O P3 desenha o quadro dele. */
const manual = pg => pg.evaluate(() => window.__golaco.relogio.usarManual(true));
async function trocarModo(pg, v) {
  if (v === 'fim') {
    await pg.evaluate(() => {
      const g = window.__golaco;
      g.reiniciar({ modo: 'partida', semente: 21, minutosPorTempo: 0.05 });
      let n = 0;
      while (n < 2400 && g.estado().relogio?.estado !== 'fim') { g.rodarPassos(30, 'demo'); n += 30; }
    });
    await quadros(pg, 3);
    return;
  }
  await pg.evaluate(v => window.__golaco.trocarModo(v), v);
  await pg.waitForFunction(v => window.__golaco.mundo?.modo === v || window.__golaco.estado().modoTreino === v, v, { timeout: 120000 });
  if (v === 'livre') {
    await pg.waitForFunction(() => !!document.getElementById('btn-livre-jogar'), null, { timeout: 60000 });
    await pg.evaluate(() => { const b = document.getElementById('btn-livre-jogar'); if (b && b.offsetParent !== null) b.click(); });
  }
  await quadros(pg, 3);
}
/** O 1º nível e cada submenu que existe aqui (aberto pelo clique no item, como a pessoa). */
async function medirNiveis(pg) {
  await abrirPausa(pg);
  const out = { primeiro: await pg.evaluate(MEDIR), subs: {} };
  out.primeiro.foco = await pg.evaluate(FOCO_LARGURA);
  for (const [nome, sel] of [['opcoes', '#btn-opcoes'], ['modos', '#btn-modos'], ['estatisticas', '#btn-estatisticas'], ['jogadores', '#btn-livre-jogadores'], ['camera', '#btn-livre-camera']]) {
    await abrirPausa(pg);
    const tem = await pg.evaluate(s => { const b = document.querySelector(s); return !!b && !b.hidden && b.getClientRects().length > 0; }, sel);
    if (!tem) continue;
    await pg.evaluate(s => document.querySelector(s).click(), sel);
    await quadros(pg, 2);
    out.subs[nome] = await pg.evaluate(MEDIR);
  }
  await pg.evaluate(() => window.__golaco.fecharMenu());
  return out;
}
/** P1: os problemas de layout do 1º nível. */
function problemasP1(m, ordem, { cartao, pc }) {
  const p = [];
  if (!m.aberta) return ['a pausa não abriu'];
  const ids = (m.linhas ?? []).map(l => l.id);
  if (JSON.stringify(ids) !== JSON.stringify(ordem)) p.push(`ordem [${ids.join(', ')}]`);
  const ls = m.linhas ?? [];
  for (const l of ls) if (Math.abs(l.x - ls[0].x) > 1) { p.push(`fora da coluna: ${l.id} em x ${l.x}`); break; }
  for (let i = 1; i < ls.length; i++) if (ls[i].y < ls[i - 1].b + 2 - 0.01) { p.push(`${ls[i - 1].id}/${ls[i].id} a ${(ls[i].y - ls[i - 1].b).toFixed(1)} px`); break; }
  if (cartao) {
    if (!m.cartao) p.push('sem o cartão do time');
    else {
      const dir = m.W - m.sa[1] - (pc ? 14 : margemCelular(m.W));
      if (Math.abs(m.cartao.r - dir) > 2) p.push(`cartão: direita em ${m.cartao.r.toFixed(1)} (alvo ${dir})`);
      if (m.lista && m.cartao.x < m.lista.r + 8) p.push(`cartão a ${(m.cartao.x - m.lista.r).toFixed(1)} px da lista`);
      if (m.x && m.cartao.y - m.x.b < 8) p.push(`cartão a ${(m.cartao.y - m.x.b).toFixed(1)} px do X`);
      if (m.pilula && m.cartao.y - m.pilula.b < 8) p.push(`cartão a ${(m.cartao.y - m.pilula.b).toFixed(1)} px da pílula`);
    }
  } else if (m.cartao) p.push('cartão do time onde ele não existe');
  if (m.topo && m.lista && m.lista.y - m.topo.b < 8) p.push(`topo a ${(m.lista.y - m.topo.b).toFixed(1)} px da lista`);
  if (m.pilula && m.x && m.x.x - m.pilula.r < 8) p.push(`pílula a ${(m.x.x - m.pilula.r).toFixed(1)} px do X`);
  if (m.pilula && m.topo && m.pilula.x - m.topo.r < 8) p.push(`pílula a ${(m.pilula.x - m.topo.r).toFixed(1)} px do topo da faixa`);
  if (!m.x) p.push('sem o X');
  if (m.encosta.length) p.push(`encosta: ${m.encosta.slice(0, 3).join('; ')}`);
  if (m.cortados.length) p.push(`cortado: ${m.cortados.slice(0, 4).join(', ')}`);
  if (m.fora.length) p.push(`fora da área segura: ${m.fora.slice(0, 4).join(', ')}`);
  const passa = (m.foco ?? []).filter(x => x.sobra < 0);
  if (passa.length) p.push(`com o foco passa da linha: ${passa.slice(0, 4).map(x => `${x.id} ${x.f.toFixed(1)} px ${x.sobra}`).join(', ')}`);
  return p;
}
/** P2, P6 e S5 de uma medida (qualquer nível); devolve as listas de problemas. */
function conferirNivel(rot, m, pc) {
  P.p2n++;
  if (!m.aberta || m.rola > 0) P.p2.push(`${rot}: rola ${m.rola ?? '-'} px`);
  P.p6n++;
  // (item 99) 44 × 44 onde há lugar: no celular de 405 px de altura em diante (932×430, 915×412) em todo nível e, de 386 em diante
  // (844×390), nas Opções; no resto, como antes (≥ 32 de altura; 28 abaixo de 600 de largura; no PC ≥ 32)
  const h44 = !pc && (m.H >= 405 || (m.H >= 386 && m.nivel === 'menu-opcoes'));
  const hMin = h44 ? 44 : pc ? 32 : m.W < 600 ? 28 : 32;
  const peq = (m.alvos ?? []).filter(a => a.w < 44 - 0.01 || a.h < hMin - 0.01).map(a => `${a.nome} ${a.w.toFixed(0)}×${a.h.toFixed(1)}${h44 ? ' (44)' : ''}`);
  if (peq.length) P.p6.push(`${rot}: ${peq.slice(0, 4).join(', ')}${peq.length > 4 ? ` (+${peq.length - 4})` : ''}`);
  P.s5n++;
  const fMin = m.fonteMin?.f ?? 99, fCart = m.fonteMinCartao?.f ?? 99, alvoCart = pc || m.W >= 640 ? 11 : 10;
  if (fMin < 11 || fCart < alvoCart) P.s5.push(`${rot}: ${fMin < 11 ? `"${m.fonteMin.t}" ${fMin} px` : ''}${fCart < alvoCart ? ` cartão "${m.fonteMinCartao.t}" ${fCart} px` : ''}`);
  // encostos, cortes e fora da área valem em todo nível (no 1º eles entram no P1)
  if (m.aberta && m.nivel !== 'menu-acoes' && (m.encosta.length || m.cortados.length || m.fora.length)) P.p1.push(`${rot}: ${[...m.encosta.slice(0, 2), ...m.cortados.slice(0, 2).map(c => 'cortado ' + c), ...m.fora.slice(0, 2).map(c => 'fora ' + c)].join('; ')}`);
}
/** O mundo parado com a pausa aberta (relógio manual: 60 quadros) e andando com ela fechada. */
async function mundoParado(pg) {
  return pg.evaluate(() => {
    const g = window.__golaco;
    g.relogio.usarManual(true);
    for (let i = 0; i < 5; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    g.abrirMenu();
    const t0 = g.estado().tick;
    for (let i = 0; i < 60; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    const t1 = g.estado().tick;
    g.fecharMenu();
    for (let i = 0; i < 10; i++) g.relogio.avancar(1000 / 60, { desenhar: false });
    const t2 = g.estado().tick;
    return { aberta: t1 - t0, fechada: t2 - t1 };
  });
}
/**
 * P3b (item 95): o quadro dos bastidores com a pausa aberta (desenhado pelo relógio manual) — a câmera, o assunto projetado e a
 * janela livre da página (da metade do degradê da faixa à borda do cartão) — e a volta da TV ao fechar. Devolve a medida e os
 * problemas.
 */
async function bastidoresNaTela(pg, rot) {
  const r = await pg.evaluate(() => {
    const g = window.__golaco, av = d => g.relogio.avancar(1000 / 60, { desenhar: d });
    g.relogio.usarManual(true);
    g.fecharMenu(); av(true);
    const tv = { ...g.render.camera };
    g.abrirMenu(); av(true); av(true);
    const b = g.pausa.bastidores ?? null, tela = g.pausa.bastidoresTela?.() ?? null, lente = { ...g.render.camera };
    const id = g.estado().controlado ?? null;
    const fx = document.querySelector('#menu .pausa-faixa')?.getBoundingClientRect(), ct = document.getElementById('pausa-time');
    const ctR = ct && !ct.hidden && ct.getClientRects().length ? ct.getBoundingClientRect() : null;
    const W = innerWidth, H = innerHeight, fade = (H <= 480 ? 0.12 : 0.18) * W;
    const janela = fx ? { a: fx.right + fade / 2, b: ctR ? ctR.left - 8 : W - 16 } : null;
    g.fecharMenu(); av(true);
    const volta = { ...g.render.camera };
    return { b, tela, id, tv, lente, volta, janela, cartao: ctR ? { x: ctR.left, y: ctR.top, b: ctR.bottom } : null, W, H, plano: g.planoCamera ?? null };
  });
  const p = [];
  const d = (u, v) => Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z);
  if (!r.b) p.push('sem a câmera de bastidores (__golaco.pausa.bastidores)');
  else {
    if (!r.b.ativo) p.push('com a pausa aberta o quadro não é o dos bastidores');
    if (r.id != null && r.b.id !== r.id) p.push(`o assunto é o ${r.b.id}, não o controlado ${r.id}`);
    const t = r.tela;
    if (!t) p.push('sem a caixa do assunto');
    else {
      const h = (t.y1 - t.y0) / r.H, cx = (t.x0 + t.x1) / 2;
      if (t.y0 < 0 || t.y1 > r.H || !t.frente) p.push(`o corpo sai da tela (y ${t.y0.toFixed(0)}–${t.y1.toFixed(0)} de ${r.H})`);
      if (h < 0.45) p.push(`o assunto com ${(h * 100).toFixed(0)}% da altura (< 45%)`);
      // (com JANELA — ≥ 40 px entre a metade do degradê e o cartão: o PC, 844, 915 e 932 —: o meio dele nela e o peito fora do cartão;
      // de 667 px para baixo a faixa encosta no cartão e o close fica atrás do degradê, como o jogo de antes)
      const temJanela = r.janela && r.janela.b - r.janela.a > 40;
      if (temJanela && (cx < r.janela.a - 0.06 * r.W || cx > r.janela.b + 0.06 * r.W)) p.push(`o meio dele em x ${cx.toFixed(0)}, fora da janela ${r.janela.a.toFixed(0)}–${r.janela.b.toFixed(0)}`);
      if (temJanela && r.cartao && t.peito[0] > r.cartao.x && t.peito[1] > r.cartao.y && t.peito[1] < r.cartao.b) p.push('o peito dele atrás do cartão do time');
    }
    if (d(r.lente, r.tv) < 3) p.push(`a lente a ${d(r.lente, r.tv).toFixed(1)} m da TV (não mudou de câmera)`);
    if (d(r.volta, r.tv) > 0.3) p.push(`ao fechar, a câmera a ${d(r.volta, r.tv).toFixed(2)} m da TV de antes (sem o corte)`);
  }
  const t = r.tela;
  const medido = `${rot}: ${r.b?.ativo ? 'bastidores' : 'TV'}${t ? `, o assunto ${((t.y1 - t.y0) / r.H * 100).toFixed(0)}% da altura em x ${((t.x0 + t.x1) / 2).toFixed(0)} (janela ${r.janela?.a.toFixed(0)}–${r.janela?.b.toFixed(0)}), rumo ${r.b.rumo}°, tapando ${r.b.tapando}` : ''}; a volta a ${d(r.volta, r.tv).toFixed(2)} m da TV`;
  P.p3b.push({ ok: !p.length, medido: p.length ? `${medido} — ${p.join('; ')}` : medido });
}
/** P3: a fração da tela com o jogo à vista (o print com a pausa × o print com o #menu escondido, no mesmo quadro). */
async function jogoAVista(pg, pagina) {
  await pg.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); g.relogio.avancar(1000 / 60, { desenhar: true }); });
  await quadros(pg, 2);
  const a = await pagina.screenshot({ type: 'png' });
  await pg.evaluate(() => { document.getElementById('menu').style.visibility = 'hidden'; });
  await quadros(pg, 2);
  const b = await pagina.screenshot({ type: 'png' });
  await pg.evaluate(() => { document.getElementById('menu').style.visibility = ''; });
  return pg.evaluate(async ([A, B]) => {
    const ler = async b64 => {
      const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height).data;
    };
    const a = await ler(A), b = await ler(B);
    let n = 0, vis = 0;
    for (let i = 0; i < a.length; i += 8) {
      const la = 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2], lb = 0.2126 * b[i] + 0.7152 * b[i + 1] + 0.0722 * b[i + 2];
      if (lb < 25) continue;
      n++; if (la >= 0.6 * lb) vis++;
    }
    return n ? vis / n : 0;
  }, [a.toString('base64'), b.toString('base64')]);
}
const centro = (pg, sel) => pg.evaluate(s => { const b = typeof s === 'string' ? document.querySelector(s) : null; if (!b || b.hidden || !b.getClientRects().length) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left }; }, sel);
const vistos = pg => pg.evaluate(() => window.__golaco.comandosVistos ?? null);
const chegou = (lista, c) => !!lista && lista.some(([cc, vv]) => cc === c.c && (c.range || c.v === undefined || vv === c.v));

/** P10 pelo toque: o ≡, (o item do submenu,) o alvo. Devolve {ok, toques} ou null (o comando não existe aqui). */
async function comandoPeloToque(pg, c) {
  await pg.evaluate(() => { const g = window.__golaco; g.fecharMenu(); g.limparComandosVistos?.(); });
  await quadros(pg, 2);
  const m = await centro(pg, '#btn-menu');
  if (!m) return { ok: false, toques: null, motivo: 'sem o ≡' };
  await pg.touchscreen.tap(m.x, m.y);
  await quadros(pg, 2);
  let toques = 1;
  if (c.sub) {
    const s = await centro(pg, c.sub);
    if (!s) return null;
    await pg.touchscreen.tap(s.x, s.y); toques++;
    await quadros(pg, 2);
  }
  const a = await centro(pg, c.sel);
  if (!a) return c.sub ? { ok: false, toques: null, motivo: 'não está à vista' } : null;
  // (no deslizante, longe da bolinha: tocar em cima dela não muda o valor)
  const fr = c.range ? await pg.evaluate(s => { const e = document.querySelector(s); return (e.value - e.min) / ((e.max - e.min) || 1); }, c.sel) : 0;
  await pg.touchscreen.tap(c.range ? a.l + a.w * (fr < 0.5 ? 0.85 : 0.15) : a.x, a.y); toques++;
  await quadros(pg, 2);
  const v = await vistos(pg);
  return { ok: chegou(v, c), toques };
}
/**
 * P10 pelo teclado ou pelo controle: abre (Esc | Start), anda com as setas | a cruz até o alvo (como a pessoa: para baixo se ele
 * está embaixo, para cima se está em cima, para o lado se está na mesma linha) e aperta (Enter | A; no deslizante, → | direita).
 */
async function comandoPorTeclas(pg, kb, c, meio) {
  await pg.evaluate(() => { const g = window.__golaco; g.fecharMenu(); g.limparComandosVistos?.(); document.activeElement?.blur?.(); });
  await quadros(pg, 2);
  const tecla = async k => {
    if (meio === 'teclado') await kb.press(k);
    else await pg.evaluate(a => window.__golaco.acao(a), { Escape: 'pausa', Enter: 'menu-ok', ArrowDown: 'menu-baixo', ArrowUp: 'menu-cima', ArrowLeft: 'menu-esq', ArrowRight: 'menu-dir' }[k]);
    await quadros(pg, 1);
  };
  let n = 0;
  await tecla('Escape'); n++;
  const ir = async sel => {
    for (let k = 0; k < 30; k++) {
      const r = await pg.evaluate(s => {
        const a = document.activeElement, t = document.querySelector(s);
        if (!t || t.hidden || !t.getClientRects().length) return { sem: true };
        if (a === t) return { ok: true };
        if (!a || a === document.body || !document.getElementById('menu').contains(a)) return { baixo: true };
        const ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect();
        if (rt.top >= ra.bottom - 1) return { k: 'ArrowDown' };
        if (rt.bottom <= ra.top + 1) return { k: 'ArrowUp' };
        // (item 117) num ciclo ‹ › ativo (a duração, a dificuldade) ← → mudam o valor: a linha dos ciclos anda por ↓ (o seguinte) e ↑
        if (a.dataset.ciclo != null && a.getAttribute('aria-disabled') !== 'true') return { k: rt.left > ra.left ? 'ArrowDown' : 'ArrowUp' };
        return { k: rt.left > ra.left ? 'ArrowRight' : 'ArrowLeft' };
      }, sel);
      if (r.sem) return false;
      if (r.ok) return true;
      await tecla(r.k ?? 'ArrowDown'); n++;
    }
    return false;
  };
  if (c.sub) {
    if (!(await ir(c.sub))) return null;
    await tecla('Enter'); n++;
  }
  if (!(await ir(c.sel))) return c.sub ? { ok: false, teclas: null, motivo: 'não chegou' } : null;
  await tecla(c.range ? 'ArrowRight' : 'Enter'); n++;
  const v = await vistos(pg);
  return { ok: chegou(v, c), teclas: n };
}

// ------------------------------------------------------------------ sessão: celular sem ?tm (toque + entalhe)
async function sessaoCelular() {
  const s = await abrir({ largura: 844, altura: 390, dpr: 1, toque: true });
  const pg = s.pagina;
  try {
    await pg.goto(`${srv.url}index.html?${Q}&toque=1&entalhe=1`, { waitUntil: 'load' });
    await pronta(pg);
    await carregarPausa(pg);
    await manual(pg);
    for (const modo of ['partida', 'fim', 'ataque', 'conducao', 'livre', 'penaltis']) {
      await pg.setViewportSize({ width: 844, height: 390 });
      if (modo !== 'partida') await trocarModo(pg, modo);
      if (modo !== 'fim') {
        const par = await mundoParado(pg);
        P.s1.push(`${modo} ${par.aberta}/${par.fechada}`);
        if (par.aberta !== 0 || par.fechada !== 10) P.s1.push(`FALHA ${modo}`);
      }
      const comCartao = modo === 'partida' || modo === 'fim' || modo === 'livre';
      for (const [W, H, tipo] of [...CEL, ...CEL_ALTAS]) {
        await pg.setViewportSize({ width: W, height: H });
        await entalheDaTela(pg, tipo);
        await pg.waitForTimeout(80);
        const r = await medirNiveis(pg);
        P.p1n++;
        const p1 = problemasP1(r.primeiro, ORDEM[modo], { cartao: comCartao, pc: false });
        if (p1.length) P.p1.push(`celular ${modo} ${W}×${H}: ${p1.join('; ')}`);
        conferirNivel(`celular ${modo} ${W}×${H} 1º`, r.primeiro, false);
        for (const [n, m] of Object.entries(r.subs)) conferirNivel(`celular ${modo} ${W}×${H} ${n}`, m, false);
        // P11 (item 33): na partida e no fim (fora do TM) à vista; nos treinos, no Livre e nos Pênaltis escondida
        if (modo === 'partida' || modo === 'fim' || W === 844) {
          const a = await pg.evaluate(LINHA_AJUSTES).catch(() => null);
          conferirAjustes(`celular ${modo} ${W}×${H}`, a, modo === 'partida' || modo === 'fim', { cel: true, titulo: 'Modo de jogo' });
          await pg.evaluate(() => window.__golaco.fecharMenu());
        }
        if (modo === 'partida') {
          await abrirPausa(pg);
          const f = await jogoAVista(pg, pg).catch(() => 0);
          P.p3.push({ tela: `${W}×${H}`, f, meta: META_P3[W], ok: f >= META_P3[W] });
          await bastidoresNaTela(pg, `celular ${W}×${H}`).catch(e => P.p3b.push({ ok: false, medido: `celular ${W}×${H}: ${e.message}` }));
        }
        if (modo === 'livre' && W === 844) {
          await abrirPausa(pg);
          const e = await pg.evaluate(() => ({ tela: window.__golaco.pausa?.tela, esc: window.__golaco.livre?.escolha?.() }));
          const n = e.tela?.fichas?.length ?? 0, esperado = e.esc ? (e.esc.linha[0] + (e.esc.goleiro[0] ? 1 : 0)) : null;
          P.p4.push({ nome: 'Livre: só quem está em campo', ok: !!e.tela?.visivel && n === esperado, medido: `${n} fichas (em campo ${esperado ?? '-'})` });
        }
        if ((modo === 'ataque' || modo === 'penaltis') && W === 844) {
          await abrirPausa(pg);
          const vis = await pg.evaluate(() => { const c = document.getElementById('pausa-time'); return !!c && !c.hidden && c.getClientRects().length > 0; });
          P.p4.push({ nome: `${modo}: sem o cartão`, ok: !vis && !!(await pg.evaluate(() => window.__golaco.pausa)), medido: vis ? 'cartão à vista' : 'sem cartão' });
        }
      }
      await pg.setViewportSize({ width: 844, height: 390 });
      await entalheDaTela(pg, 'iphone');
      await pg.waitForTimeout(80);
      // P10 pelo toque, nos comandos deste modo
      await pg.evaluate(l => window.__golaco.secarComandos?.(l), SECOS);
      const so = modo === 'partida' ? ['todos', 'partida', 'toque'] : modo === 'conducao' ? ['treino', 'conducao'] : modo === 'livre' ? ['livre'] : [];
      for (const c of COMANDOS.filter(c => so.includes(c.so))) {
        const r = await comandoPeloToque(pg, c).catch(e => ({ ok: false, motivo: e.message }));
        if (r === null) { P.p10.push(`toque ${c.nome}: não existe na pausa`); continue; }
        if (!r.ok) P.p10.push(`toque ${c.nome}: não chegou${r.motivo ? ` (${r.motivo})` : ''}`);
        P.p10custo.push({ meio: 'toque', nome: c.nome, n: r.toques });
      }
      await pg.evaluate(() => window.__golaco.secarComandos?.(null));
      await pg.evaluate(() => window.__golaco.fecharMenu());
      if (modo === 'partida') { await setasNosCiclos(pg, pg.keyboard, 'controle', 'celular'); await partidaCelular(s, pg); }
      if (modo === 'fim') await ciclosNoFim(pg);
    }
  } catch (e) { erros.push(`celular: ${e.stack ?? e}`); }
  finally { erros.push(...s.erros.map(x => `celular: ${x}`)); await s.navegador.close(); }
}

/**
 * P11 (revisão do item 33, A1): no fim do jogo (fora do TM) os ciclos ANDAM de verdade (sem os SECOS), pelo toque como a pessoa:
 * cada toque em "Duração" e em "Dificuldade" muda o rótulo e a escolha da página (__golaco.ajustes.estado) para o valor seguinte
 * do ciclo, a partir da escolha da página (e não da partida que acabou: o mundo do 'fim' tem 0,05 min); o "Jogar de novo" começa
 * com o que o rótulo mostrou. Lendo o mundo que já acabou, o ciclo travava (sempre o mesmo valor) e o rótulo não mudava.
 */
async function ciclosNoFim(pg) {
  const est = () => pg.evaluate(() => {
    const e = window.__golaco.ajustes.estado;
    return { min: e.minutosPorTempo, dif: e.dificuldade, rd: document.getElementById('estado-duracao')?.textContent ?? null,
      rf: document.getElementById('estado-dificuldade')?.textContent ?? null };
  });
  const DUR = [3, 4, 5, 6, 8, 10], NIV = ['facil', 'normal', 'dificil', 'lenda'], NOME = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil', lenda: 'Lenda' };
  const ant = (L, v) => L[(L.indexOf(v) + L.length - 1) % L.length];
  const txDur = v => `2 × ${String(v).replace('.', ',')} min`;
  await abrirPausa(pg);
  const bm = await centro(pg, '#btn-modos');
  if (!bm) { P.p11.push('fim: sem o "Modo de jogo"'); return; }
  await pg.touchscreen.tap(bm.x, bm.y);
  await quadros(pg, 2);
  let e = await est();
  const seq = [];
  for (const [sel, chave, rot, prox, texto] of [['#btn-duracao', 'min', 'rd', v => DUR[(DUR.indexOf(v) + 1) % DUR.length], txDur],
    ['#btn-dificuldade', 'dif', 'rf', v => NIV[(NIV.indexOf(v) + 1) % NIV.length], v => NOME[v]]]) {
    for (let k = 0; k < 3; k++) {
      P.p11n++;
      const esperado = prox(e[chave]);
      const c = await centro(pg, sel);
      if (!c) { P.p11.push(`fim: ${sel} fora da tela`); break; }
      await pg.touchscreen.tap(c.x, c.y);
      await quadros(pg, 2);
      e = await est();
      seq.push(`${e[chave]}/${e[rot]}`);
      if (e[chave] !== esperado) P.p11.push(`fim: o ${k + 1}º toque em ${sel} deu ${e[chave]} (esperado ${esperado}: o ciclo travou)`);
      if (e[rot] !== texto(e[chave])) P.p11.push(`fim: o rótulo de ${sel} "${e[rot]}" ≠ a escolha ${e[chave]}`);
    }
    // (revisão A3: o toque no terço da esquerda — o ‹ — VOLTA um valor)
    P.p11n++;
    const esperadoAnt = ant(chave === 'min' ? DUR : NIV, e[chave]);
    const c = await centro(pg, sel);
    if (c) {
      await pg.touchscreen.tap(c.l + c.w * 0.12, c.y);
      await quadros(pg, 2);
      e = await est();
      seq.push(`‹ ${e[chave]}/${e[rot]}`);
      if (e[chave] !== esperadoAnt || e[rot] !== texto(e[chave])) P.p11.push(`fim: o ‹ de ${sel} deu ${e[chave]} / "${e[rot]}" (esperado ${esperadoAnt})`);
    }
  }
  // o "Jogar de novo" (o 1º nível da pausa no fim) começa com o que a tela mostrou — pelo toque, como a pessoa (o click
  // programático logo depois dos toques seria engolido pela janela do toque-botao.js)
  await abrirPausa(pg);
  const jn = await centro(pg, '#btn-reiniciar-partida');
  if (jn) await pg.touchscreen.tap(jn.x, jn.y);
  await quadros(pg, 3);
  const r = await pg.evaluate(() => {
    const a = window.__golaco.ajustes.estado;
    return { min: a.duracaoMundo, dif: a.dificuldadeMundo };
  });
  r.clicou = !!jn;
  P.p11n++;
  if (!r.clicou) P.p11.push('fim: sem o "Jogar de novo" à vista');
  else if (r.min !== e.min || r.dif !== e.dif) P.p11.push(`fim: o "Jogar de novo" começou com ${r.min} min / ${r.dif} (a tela mostrava ${e.rd} / ${e.rf})`);
  console.log(`          (P11 no fim: ${seq.join(' → ')}; Jogar de novo ${r.min} min / ${r.dif})`);
  // de volta ao padrão (os modos seguintes não dependem dele, mas a escolha fica salva no aparelho)
  await pg.evaluate(() => { const g = window.__golaco; g.ajustes.duracao(4); g.ajustes.dificuldade('normal'); g.fecharMenu(); });
  await quadros(pg, 2);
}

/**
 * P11 (item 117; revisão A3 do item 33): ← → MUDAM a duração e a dificuldade com o foco no botão (como o ‹ › das linhas do "Match
 * Settings" do FC), pelo teclado (as setas de verdade) e pelo controle (as ações menu-*); o foco fica no botão; ↓ na Duração vai à
 * Dificuldade e ↑ volta (a linha dos ciclos anda por ↑ ↓, um de cada vez); quem chega à linha por cima cai na Duração e por baixo
 * na Dificuldade; ↓ na Dificuldade sai da linha. meio = 'teclado' | 'controle'. Na base as setas só moviam o foco (o valor não
 * mudava): reprova.
 */
async function setasNosCiclos(pg, kb, meio, rot) {
  const tecla = async k => {
    if (meio === 'teclado') await kb.press(k);
    else await pg.evaluate(a => window.__golaco.acao(a), { ArrowDown: 'menu-baixo', ArrowUp: 'menu-cima', ArrowLeft: 'menu-esq', ArrowRight: 'menu-dir' }[k]);
    await quadros(pg, 1);
  };
  const est = () => pg.evaluate(() => {
    const e = window.__golaco.ajustes.estado, a = document.activeElement;
    return { min: e.minutosPorTempo, dif: e.dificuldade, foco: a?.id || a?.dataset?.cmd || a?.tagName, rd: document.getElementById('estado-duracao')?.textContent, rf: document.getElementById('estado-dificuldade')?.textContent };
  });
  // (o submenu pela API: no celular o click programático logo depois de um toque é engolido — toque-botao.js, item 140)
  await pg.evaluate(() => { const g = window.__golaco; g.ajustes.duracao(4); g.ajustes.dificuldade('normal'); g.fecharMenu(); g.abrirMenu(); g.pausa.sub('modos'); });
  await quadros(pg, 2);
  await pg.evaluate(() => document.getElementById('btn-duracao')?.focus());
  const passos = [
    ['ArrowRight', { min: 5, foco: 'btn-duracao', rd: '2 × 5 min' }], ['ArrowLeft', { min: 4, foco: 'btn-duracao' }], ['ArrowLeft', { min: 3, foco: 'btn-duracao', rd: '2 × 3 min' }],
    ['ArrowRight', { min: 4 }], ['ArrowDown', { foco: 'btn-dificuldade', min: 4 }], ['ArrowRight', { dif: 'dificil', foco: 'btn-dificuldade', rf: 'Difícil' }],
    ['ArrowLeft', { dif: 'normal' }], ['ArrowLeft', { dif: 'facil', rf: 'Fácil' }], ['ArrowRight', { dif: 'normal' }],
    ['ArrowUp', { foco: 'btn-duracao', dif: 'normal', min: 4 }], ['ArrowDown', { foco: 'btn-dificuldade' }],
  ];
  const seq = [], ruins = [];
  for (const [k, quer] of passos) {
    await tecla(k);
    const e = await est();
    seq.push(`${k.replace('Arrow', '')}→${e.foco}:${e.min}/${e.dif}`);
    for (const [c, v] of Object.entries(quer)) if (e[c] !== v) ruins.push(`${k} deu ${c}=${e[c]} (esperado ${v})`);
  }
  // ↓ na Dificuldade sai da linha (para as cenas); ↑ de lá volta à Dificuldade (a última da linha); ↑ da Duração sai por cima e ↓ de
  // lá entra na Duração (a 1ª)
  await tecla('ArrowDown');
  let e = await est();
  if (['btn-duracao', 'btn-dificuldade'].includes(e.foco)) ruins.push(`↓ na Dificuldade não saiu da linha (${e.foco})`);
  await tecla('ArrowUp');
  e = await est();
  if (e.foco !== 'btn-dificuldade') ruins.push(`↑ de baixo chegou em ${e.foco} (esperada a Dificuldade)`);
  await tecla('ArrowUp'); await tecla('ArrowUp');
  e = await est();
  if (['btn-duracao', 'btn-dificuldade'].includes(e.foco)) ruins.push(`↑ na Duração não saiu da linha (${e.foco})`);
  await tecla('ArrowDown');
  e = await est();
  if (e.foco !== 'btn-duracao') ruins.push(`↓ de cima chegou em ${e.foco} (esperada a Duração)`);
  const fim = await est();
  if (fim.min !== 4 || fim.dif !== 'normal') ruins.push(`o valor andou fora do ← → (${fim.min}/${fim.dif})`);
  P.p11n++;
  if (ruins.length) P.p11.push(`${rot} ${meio}: ${ruins.slice(0, 4).join('; ')}`);
  console.log(`          (P11 ${rot} ${meio}: ${seq.join(' ')})`);
  await pg.evaluate(() => { const g = window.__golaco; g.ajustes.duracao(4); g.ajustes.dificuldade('normal'); g.fecharMenu(); });
  await quadros(pg, 2);
}

/** Na partida do celular (844×390): o campinho (P4), o toque (P9), o leitor de tela (P7) e a cara do TM (P8). */
async function partidaCelular(s, pg) {
  // ---- P9: o X no centro do ≡; o X fecha e não reabre; tocar no jogo fecha; tocar na faixa vazia não fecha
  await pg.evaluate(() => window.__golaco.fecharMenu());
  await quadros(pg, 2);
  const tri = await centro(pg, '#btn-menu');
  await pg.touchscreen.tap(tri.x, tri.y);
  await quadros(pg, 3);
  const abriu = await pg.evaluate(() => window.__golaco.estado().menuAberto);
  const x = await centro(pg, '#menu .btn-fechar[data-cmd="continuar"]');
  const dx = x ? Math.hypot(x.x - tri.x, x.y - tri.y) : Infinity;
  if (x) await pg.touchscreen.tap(x.x, x.y);
  await pg.waitForTimeout(700);
  const fechouX = !(await pg.evaluate(() => window.__golaco.estado().menuAberto));
  P.p9.push({ nome: 'o X no centro do ≡ (±4 px) fecha e não reabre', ok: abriu && dx <= 4 && fechouX, medido: `≡ abre ${abriu}; X a ${Number.isFinite(dx) ? dx.toFixed(1) : '-'} px do ≡; fechado depois de 0,7 s ${fechouX}` });
  await abrirPausa(pg);
  const m = await pg.evaluate(MEDIR);
  const ref = m.cartao ?? { r: m.W - 60, b: 200 };
  const ptJogo = { x: Math.min(m.W - 4, (ref.r + m.W) / 2), y: Math.min(m.H - 4, (ref.b + m.H) / 2) };
  await pg.touchscreen.tap(ptJogo.x, ptJogo.y);
  await pg.waitForTimeout(500);
  const fechouJogo = !(await pg.evaluate(() => window.__golaco.estado().menuAberto));
  await abrirPausa(pg);
  const ptFaixa = m.lista ? { x: m.lista.r + 6, y: m.lista.y + m.lista.h * 0.5 } : { x: 10, y: m.H / 2 };
  await pg.touchscreen.tap(ptFaixa.x, ptFaixa.y);
  await pg.waitForTimeout(500);
  const ficou = await pg.evaluate(() => window.__golaco.estado().menuAberto);
  P.p9.push({ nome: 'tocar no jogo fecha; tocar na faixa vazia (ao lado da lista) não fecha', ok: fechouJogo && ficou, medido: `jogo (${ptJogo.x.toFixed(0)}, ${ptJogo.y.toFixed(0)}) fecha ${fechouJogo}; faixa (${ptFaixa.x.toFixed(0)}, ${ptFaixa.y.toFixed(0)}) fica aberta ${ficou}` });
  // o toque que troca de nível deixa o foco (e o destaque) no que o nível escolhe — o mousedown de compatibilidade que o navegador
  // gera depois do toque, no ponto do dedo, dava o foco ao X (no lugar do ≡) ou a um controle do submenu que ficou embaixo do dedo
  // (revisão do item 58, F4): ≡ → "Voltar ao jogo"; Opções → o escolhido do 1º grupo; o Voltar do submenu → o item "Opções"
  for (const [W, H] of [[844, 390], [568, 320]]) {
    await pg.setViewportSize({ width: W, height: H });
    await pg.waitForTimeout(80);
    await pg.evaluate(() => { window.__golaco.fecharMenu(); document.activeElement?.blur?.(); });
    await quadros(pg, 2);
    const focoAgora = () => pg.evaluate(() => {
      const a = document.activeElement, sel = [...document.querySelectorAll('#menu .selecionado')];
      const nome = !a || a === document.body ? 'BODY' : (a.id || (a.closest('.segmentado') ? `${a.closest('.segmentado').dataset.grupo}:${a.dataset.valor}` : a.dataset?.cmd || a.className));
      const nivel = [...document.querySelectorAll('#menu .menu-acoes')].find(e => !e.hidden && e.getClientRects().length);
      const vis = nivel ? [...nivel.querySelectorAll('button, input[type="range"]')].filter(b => !b.disabled && !b.hidden && b.getClientRects().length && !b.classList.contains('btn-voltar')) : [];
      const esperado = vis.find(b => b.getAttribute('aria-pressed') === 'true') ?? vis[0] ?? null;
      return { nome, destaque: sel.length === 1 && sel[0] === a, esperadoSub: !!esperado && a === esperado, peso: getComputedStyle(document.getElementById('btn-continuar')).fontWeight };
    });
    const tri2 = await centro(pg, '#btn-menu');
    await pg.touchscreen.tap(tri2.x, tri2.y);
    await quadros(pg, 3);
    const f1 = await focoAgora();
    const op = await centro(pg, '#btn-opcoes');
    if (op) await pg.touchscreen.tap(op.x, op.y);
    await quadros(pg, 3);
    const f2 = await focoAgora();
    const vt = await centro(pg, '#menu-opcoes .btn-voltar');
    if (vt) await pg.touchscreen.tap(vt.x, vt.y);
    await quadros(pg, 3);
    const f3 = await focoAgora();
    P.p9.push({ nome: `${W}×${H}: o toque que troca de nível não deixa o foco no que ficou embaixo do dedo`,
      ok: f1.nome === 'btn-continuar' && f1.destaque && f1.peso === '800' && f2.esperadoSub && f2.destaque && f3.nome === 'btn-opcoes' && f3.destaque,
      medido: `≡ → foco ${f1.nome} (destaque ${f1.destaque}, peso ${f1.peso}); Opções → ${f2.nome} (o escolhido ${f2.esperadoSub}, destaque ${f2.destaque}); Voltar → ${f3.nome} (destaque ${f3.destaque})` });
  }
  await pg.evaluate(() => window.__golaco.fecharMenu());
  await pg.setViewportSize({ width: 844, height: 390 });
  await pg.waitForTimeout(80);

  // ---- P4: o campinho em 844×390, 667×375 e 568×320
  for (const [W, H] of [[844, 390], [667, 375], [568, 320]]) {
    await pg.setViewportSize({ width: W, height: H });
    await pg.waitForTimeout(80);
    await abrirPausa(pg);
    conferirCampinho(`${W}x${H}`, await medirCampinho(pg));
    if (W === 667) continue;
    const r = await pg.evaluate(async () => {
      const g = window.__golaco, t = g.pausa?.tela;
      if (!t || !t.visivel) return null;
      const { FORMACOES } = await import(new URL('js/formacoes.js', location.href).href);
      const { fichaDe } = await import(new URL('js/elenco.js', location.href).href);
      const d = g.pausa.dados();
      const vagas = FORMACOES[d.formacao].vagas.map(v => v.id);
      const prob = [];
      if (t.fichas.length !== 11) prob.push(`${t.fichas.length} fichas`);
      if (t.formacao !== d.formacao) prob.push(`cabeçalho "${t.formacao}" × ${d.formacao}`);
      if (JSON.stringify(t.fichas.map(f => f.vaga)) !== JSON.stringify(vagas)) prob.push('ordem das vagas');
      for (const f of t.fichas) {
        const fi = fichaDe(f.id);
        if (!fi) { prob.push(`ficha ${f.vaga} sem jogador`); continue; }
        if (f.num !== String(fi.num)) prob.push(`${f.vaga}: número ${f.num} × ${fi.num}`);
        if (f.nome !== fi.camisa) prob.push(`${f.vaga}: nome "${f.nome}" × "${fi.camisa}"`);
      }
      // em cima/embaixo pela fila (o goleiro na mais baixa) e da esquerda para a direita pelo col
      const cy = f => f.disco.y + f.disco.h / 2, cx = f => f.disco.x + f.disco.w / 2;
      for (const a of t.fichas) for (const b of t.fichas) {
        if (a === b) continue;
        if (a.fila < b.fila && !(cy(a) > cy(b))) prob.push(`${a.vaga} (fila ${a.fila}) não está abaixo de ${b.vaga}`);
        if (a.fila === b.fila && a.col < b.col && !(cx(a) < cx(b))) prob.push(`${a.vaga} não está à esquerda de ${b.vaga}`);
      }
      // sem encostar (≥ 2 px entre as fichas: o disco e o nome)
      const caixas = t.fichas.map(f => [f.disco, f.nomeCaixa].filter(Boolean));
      let enc = 0;
      for (let i = 0; i < caixas.length; i++) for (let k = i + 1; k < caixas.length; k++) for (const A of caixas[i]) for (const B of caixas[k]) {
        const gap = Math.max(B.x - (A.x + A.w), A.x - (B.x + B.w), B.y - (A.y + A.h), A.y - (B.y + B.h));
        if (gap < 2) enc++;
      }
      if (enc) prob.push(`${enc} encostos entre fichas`);
      const letra = Math.min(...t.fichas.map(f => Math.min(f.letra ?? 99, f.letraNum ?? 99)));
      const cortaSemReticencias = t.fichas.filter(f => f.nomeCortado).length && getComputedStyle(document.querySelector('.pt-nm')).textOverflow !== 'ellipsis';
      if (cortaSemReticencias) prob.push('nome cortado sem "…"');
      return { prob, letra, n: t.fichas.length, formacao: t.formacao, cortados: t.fichas.filter(f => f.nomeCortado).length };
    });
    const alvoLetra = W >= 640 ? 11 : 10;
    P.p4.push({ nome: `${W}×${H}: 11 fichas na ordem da formação, número e nome, sem encostar, letra ≥ ${alvoLetra}`, ok: !!r && r.prob.length === 0 && r.letra >= alvoLetra,
      medido: r ? `${r.n} fichas, ${r.formacao}, letra ${r.letra} px, ${r.cortados} nomes com "…"${r.prob.length ? ' — ' + r.prob.slice(0, 4).join('; ') : ''}` : 'sem o campinho' });
  }
  await pg.setViewportSize({ width: 844, height: 390 });
  await pg.waitForTimeout(80);
  // amarelo, entra, você e o expulso (vaga vazia)
  const marcas = await pg.evaluate(async () => {
    const g = window.__golaco;
    g.reiniciar({ modo: 'partida', semente: 9 });
    g.rodarPassos(200, 'demo');
    const ctl = g.estado().controlado;
    g.faltaDeTeste({ cartao: 'amarelo', doMeu: true });
    g.rodarPassos(5, 'demo');
    const amarelado = ctl;
    const t = g.estadoTime?.(0) ?? g.estado().times[0];
    const ed = { tipo: 'editarTime', time: 0, base: t.versao, formacao: t.formacao, vagas: { ...t.vagas, ATA: 22 }, substituicoes: [{ sai: t.vagas.ATA, entra: 22 }], tatica: { ...t.tatica } };
    g.editarTime(ed);
    g.abrirMenu();
    await new Promise(r => setTimeout(r, 200));
    const e1 = g.pausa?.tela;
    const voce = g.estado().controlado;
    const f = id => e1?.fichas.find(x => x.id === id);
    const r = { amarelo: !!f(amarelado)?.amarelo, entra: !!f(22)?.entra, voce: !!f(voce)?.voce, nVoce: e1?.fichas.filter(x => x.voce).length ?? 0 };
    g.fecharMenu();
    g.editarTime(null);
    // o vermelho direto no controlado
    const ctl2 = g.estado().controlado;
    g.faltaDeTeste({ cartao: 'vermelho', doMeu: true });
    g.rodarPassos(5, 'demo');
    g.abrirMenu();
    await new Promise(r => setTimeout(r, 200));
    const e2 = g.pausa?.tela;
    const fx = e2?.fichas.find(x => x.id === ctl2);
    r.expulso = !!fx?.vazia && !fx.nome && !fx.num;
    r.expulsoId = ctl2;
    g.fecharMenu();
    return r;
  }).catch(e => ({ erro: e.message }));
  P.p4.push({ nome: 'o amarelo, o ↑ de quem entra (substituição na fila), o anel de "você" e o expulso como vaga vazia', ok: marcas.amarelo && marcas.entra && marcas.voce && marcas.nVoce === 1 && marcas.expulso,
    medido: marcas.erro ?? `amarelo ${marcas.amarelo}, entra ${marcas.entra}, você ${marcas.voce} (${marcas.nVoce}), expulso vazio ${marcas.expulso}` });
  // tocar no cartão abre o Editar time
  await pg.evaluate(() => window.__golaco.reiniciar({ modo: 'partida', semente: 5 }));
  await pg.evaluate(() => window.__golaco.sobDemanda?.ja?.());
  await pg.waitForFunction(() => window.__golaco.sobDemanda?.estado?.editor, null, { timeout: 30000 }).catch(nada);
  await abrirPausa(pg);
  const c = await centro(pg, '#pausa-time');
  if (c) await pg.touchscreen.tap(c.x, c.y + c.h * 0.25);
  await pg.waitForTimeout(400);
  const editor = await pg.evaluate(() => !!window.__golaco.editor?.aberto);
  P.p4.push({ nome: 'tocar no cartão abre o Editar time (partida)', ok: !!c && editor, medido: c ? `editor ${editor ? 'aberto' : 'fechado'}` : 'sem o cartão' });
  if (editor) { await pg.evaluate(() => window.__golaco.editor.voltar()); await quadros(pg, 3); }

  // ---- P7: o leitor de tela (a árvore de acessibilidade do Playwright)
  await abrirPausa(pg);
  const a1 = await pg.locator('#menu').ariaSnapshot().catch(() => '');
  await pg.evaluate(() => document.getElementById('btn-opcoes')?.click());
  await quadros(pg, 2);
  const a2 = await pg.locator('#menu').ariaSnapshot().catch(() => '');
  await abrirPausa(pg);
  await pg.evaluate(() => document.getElementById('btn-estatisticas')?.click());
  await pg.waitForTimeout(300);
  const a3 = await pg.locator('#menu').ariaSnapshot().catch(() => '');
  const grupos = ['Qualidade', 'Horário', 'Câmera', 'Replays automáticos', 'Som da torcida'];
  const faltam = grupos.filter(gr => !new RegExp(`group "${gr}"`).test(a2));
  const dialogo = /dialog "Pausa: [^"]+"/.test(a1), regiao = /region "[^"]+"/.test(a1), resumo = /Goleiro: \d+ /.test(a1), tabela = /table "Estatísticas da partida"/.test(a3);
  // (item 97) o capitão no resumo
  const capRes = /Capitão: \d+ /.test(a1);
  P.p7.push({ ok: dialogo && regiao && resumo && capRes && tabela && faltam.length === 0, medido: `diálogo "Pausa: …" ${dialogo}; grupos sem nome: ${faltam.join(', ') || 'nenhum'}; cartão região ${regiao} com resumo ${resumo} (o capitão ${capRes}); Estatísticas tabela com legenda ${tabela}` });

  // ---- P8: a cara do TM sem ?tm (a Inter TM carregada, a barra verde, o contraste sobre a faixa)
  await abrirPausa(pg);
  const c8 = await pg.evaluate(async () => {
    await document.fonts.ready;
    const b = document.getElementById('btn-continuar');
    b.focus();
    const fam = getComputedStyle(b).fontFamily.split(',')[0].trim().replace(/["']/g, '');
    const barra = getComputedStyle(b, '::before').backgroundColor;
    const txt = getComputedStyle(document.querySelector('#menu-acoes [data-cmd="ajuda"]')).color;
    const fundo = getComputedStyle(document.querySelector('.janela-menu')).backgroundImage;
    // (item 125) a TM Cond 600 nos itens e 800 no foco, carregadas PELO JOGO: o check vem antes de qualquer pedido do teste (revisão
    // R7: com o load do teste antes do check a meta passava por construção) — o fonts.ready lá em cima só espera o que já foi pedido
    const famIt = getComputedStyle(document.querySelector('#menu-acoes [data-cmd="ajuda"]')).fontFamily.split(',')[0].trim().replace(/["']/g, '');
    return { fam, famIt, ok: document.fonts.check('600 15px "TM Cond"') && document.fonts.check('800 15px "TM Cond"'), barra, txt, fundo };
  });
  const rgb = t => (t.match(/[\d.]+/g) ?? []).map(Number);
  const L = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contraste = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // a faixa (a 1ª cor do degradê) sobre o pior quadro do jogo (branco); o texto com o alfa dele por cima
  const f0 = rgb(c8.fundo.match(/rgba?\([^)]*\)/)?.[0] ?? 'rgb(0,0,0)'), af = f0[3] ?? 1;
  const fundo = [0, 1, 2].map(i => f0[i] * af + 255 * (1 - af));
  const t0 = rgb(c8.txt), at = t0[3] ?? 1;
  const texto = [0, 1, 2].map(i => t0[i] * at + fundo[i] * (1 - at));
  const cTexto = contraste(texto, fundo), cBarra = contraste(rgb(c8.barra), fundo);
  // (item 125, T1) toda família pedida na pausa com @font-face ou do sistema (a régua do sistema tipográfico)
  const t8 = await pg.evaluate(medirTipografia, { sel: '#menu', limite: 11, ignorar: ['.sr', '.pt-sr'], sistema: FAMILIAS_SISTEMA });
  P.p8.push({ ok: t8.semFace.length === 0, medido: `T1: ${resumoTipografia(t8)}` });
  P.p8.push({ ok: c8.fam === 'TM Cond' && c8.famIt === 'TM Cond' && c8.ok && /34,\s*197,\s*94/.test(c8.barra) && cTexto >= 4.5 && cBarra >= 3,
    medido: `fonte do foco "${c8.fam}", do item "${c8.famIt}" (600 e 800 carregadas ${c8.ok}); barra ${c8.barra}; contraste do texto ${cTexto.toFixed(1)}:1, da barra ${cBarra.toFixed(1)}:1 (faixa sobre branco)` });
  await pg.evaluate(() => window.__golaco.fecharMenu());
}

// ------------------------------------------------------------------ sessão: PC sem toque (1280×720)
async function sessaoPC() {
  const s = await abrir({ largura: PC[0], altura: PC[1], dpr: 1, toque: false });
  const pg = s.pagina, kb = pg.keyboard;
  try {
    await pg.goto(`${srv.url}index.html?${Q}`, { waitUntil: 'load' });
    await pronta(pg);
    await carregarPausa(pg);
    await manual(pg);
    for (const modo of ['partida', 'conducao', 'livre']) {
      if (modo !== 'partida') await trocarModo(pg, modo);
      const r = await medirNiveis(pg);
      P.p1n++;
      const p1 = problemasP1(r.primeiro, ORDEM[modo], { cartao: modo !== 'conducao', pc: true });
      if (p1.length) P.p1.push(`PC ${modo}: ${p1.join('; ')}`);
      conferirNivel(`PC ${modo} 1º`, r.primeiro, true);
      for (const [n, m] of Object.entries(r.subs)) conferirNivel(`PC ${modo} ${n}`, m, true);
      {
        const a = await pg.evaluate(LINHA_AJUSTES).catch(() => null);
        conferirAjustes(`PC ${modo}`, a, modo === 'partida');
        await pg.evaluate(() => window.__golaco.fecharMenu());
      }
      if (modo === 'partida') {
        await abrirPausa(pg);
        const f = await jogoAVista(pg, pg).catch(() => 0);
        P.p3.push({ tela: `${PC[0]}×${PC[1]}`, f, meta: META_P3[PC[0]], ok: f >= META_P3[PC[0]] });
        await bastidoresNaTela(pg, `PC ${PC[0]}×${PC[1]}`).catch(e => P.p3b.push({ ok: false, medido: `PC: ${e.message}` }));
        // (item 125) o campinho maior no PC (P4, P12) e as letras dos submenus no PC grande (P13)
        for (const [W, H] of [[1280, 720], [1920, 1010], [1024, 768]]) {
          await pg.setViewportSize({ width: W, height: H });
          await pg.waitForTimeout(120);
          await abrirPausa(pg);
          conferirCampinho(`${W}x${H}`, await medirCampinho(pg));
          if (W === 1920) P.p13.push(...await letrasSubmenus(pg));
        }
        await pg.setViewportSize({ width: PC[0], height: PC[1] });
        await pg.waitForTimeout(120);
        await pcTeclado(pg, kb);
        await pcEditor(pg);
        // (item 117) ← → nos ciclos, pelo teclado e pelo controle
        for (const meio of ['teclado', 'controle']) await setasNosCiclos(pg, kb, meio, 'PC');
      }
      // P10 pelo teclado e pelo controle
      await pg.evaluate(l => window.__golaco.secarComandos?.(l), SECOS);
      const so = modo === 'partida' ? ['todos', 'partida'] : modo === 'conducao' ? ['treino', 'conducao'] : ['livre'];
      for (const meio of ['teclado', 'controle']) {
        for (const c of COMANDOS.filter(c => so.includes(c.so))) {
          const r2 = await comandoPorTeclas(pg, kb, c, meio).catch(e => ({ ok: false, motivo: e.message }));
          if (r2 === null) { P.p10.push(`${meio} ${c.nome}: não alcança`); continue; }
          if (!r2.ok) P.p10.push(`${meio} ${c.nome}: não chegou${r2.motivo ? ` (${r2.motivo})` : ''}`);
          P.p10custo.push({ meio, nome: c.nome, n: r2.teclas });
        }
      }
      await pg.evaluate(() => { window.__golaco.secarComandos?.(null); window.__golaco.fecharMenu(); });
    }
    // P1/P2/P6/S5 no PC fora do 16:9, baixo e estreito (o 1º nível com o foco em cada item e todos os submenus), começando no
    // Livre (o modo em que o laço acima termina)
    for (const modo of ['livre', 'conducao', 'partida', 'fim']) {
      if (modo !== 'livre') await trocarModo(pg, modo);
      for (const [W, H] of PC_MAIS) {
        await pg.setViewportSize({ width: W, height: H });
        await pg.waitForTimeout(80);
        const r = await medirNiveis(pg);
        P.p1n++;
        const p1 = problemasP1(r.primeiro, ORDEM[modo], { cartao: modo !== 'conducao', pc: true });
        if (p1.length) P.p1.push(`PC ${modo} ${W}×${H}: ${p1.join('; ')}`);
        conferirNivel(`PC ${modo} ${W}×${H} 1º`, r.primeiro, true);
        for (const [n, m] of Object.entries(r.subs)) conferirNivel(`PC ${modo} ${W}×${H} ${n}`, m, true);
        if (modo === 'partida' || modo === 'fim') {
          const a = await pg.evaluate(LINHA_AJUSTES).catch(() => null);
          conferirAjustes(`PC ${modo} ${W}×${H}`, a, true);
          await pg.evaluate(() => window.__golaco.fecharMenu());
        }
      }
    }
    await pg.setViewportSize({ width: PC[0], height: PC[1] });
  } catch (e) { erros.push(`PC: ${e.stack ?? e}`); }
  finally { erros.push(...s.erros.map(x => `PC: ${x}`)); await s.navegador.close(); }
}

/** P5 no PC: as setas, o Esc por nível, o Tab preso e o inert. */
async function pcTeclado(pg, kb) {
  await pg.evaluate(() => { window.__golaco.fecharMenu(); document.activeElement?.blur?.(); });
  await quadros(pg, 2);
  await kb.press('Escape');
  await quadros(pg, 2);
  const f0 = (await pg.evaluate(FOCO)).id;
  await kb.press('ArrowDown'); await quadros(pg, 1);
  const f1 = (await pg.evaluate(FOCO)).id;
  await kb.press('ArrowUp'); await quadros(pg, 1);
  const f2 = (await pg.evaluate(FOCO)).id;
  // o fundo inert: o #toque, o #cena e tudo do #hud MENOS o #aviso — ele continua à vista, fora do inert (o leitor de tela o
  // anuncia) e por cima da pausa (o #hud sobe acima do #menu; revisão do item 58, F6)
  const inert = await pg.evaluate(() => {
    const hud = document.getElementById('hud'), av = document.getElementById('aviso');
    const soltos = [...['toque', 'cena'].map(id => document.getElementById(id)).filter(e => e && e.inert !== true),
      ...[...hud.children].filter(e => e !== av && e.inert !== true)].map(e => e.id || String(e.className).split(' ')[0]);
    const aviso = !!av && !av.closest('[inert]') && getComputedStyle(av).visibility === 'visible'
      && (+getComputedStyle(hud).zIndex || 0) > (+getComputedStyle(document.getElementById('menu')).zIndex || 0);
    return soltos.length === 0 && aviso ? true : `não (soltos: ${soltos.join(', ') || '—'}; aviso fora do inert e por cima ${aviso})`;
  });
  // Opções pelo teclado, Esc volta ao 1º nível com o foco nele, Esc de novo fecha
  for (let k = 0; k < 10 && (await pg.evaluate(FOCO)).id !== 'opcoes'; k++) { await kb.press('ArrowDown'); await quadros(pg, 1); }
  await kb.press('Enter'); await quadros(pg, 2);
  const nivelSub = await pg.evaluate(() => window.__golaco.pausa?.nivel ?? null);
  await kb.press('Escape'); await quadros(pg, 2);
  const depoisEsc = await pg.evaluate(() => ({ aberta: window.__golaco.estado().menuAberto, nivel: window.__golaco.pausa?.nivel ?? null }));
  const fEsc = (await pg.evaluate(FOCO)).id;
  await kb.press('Escape'); await quadros(pg, 2);
  const fechou = !(await pg.evaluate(() => window.__golaco.estado().menuAberto));
  const inertDepois = await pg.evaluate(() => [...['hud', 'toque', 'cena'].map(id => document.getElementById(id)), ...document.getElementById('hud').children].every(e => !e || e.inert !== true));
  // 40 Tabs e 40 Shift+Tabs
  let saiu = 0, saiuTras = 0;
  await kb.press('Escape'); await quadros(pg, 2);
  for (let k = 0; k < 40; k++) { await kb.press('Tab'); if (!(await pg.evaluate(FOCO)).dentro) saiu++; }
  for (let k = 0; k < 40; k++) { await kb.press('Shift+Tab'); if (!(await pg.evaluate(FOCO)).dentro) saiuTras++; }
  await pg.evaluate(() => window.__golaco.fecharMenu());
  P.p5.push({ ok: f0 === 'continuar' && f1 === 'editar-time' && f2 === 'continuar' && nivelSub === 'opcoes' && depoisEsc.aberta && depoisEsc.nivel === 'acoes' && fEsc === 'opcoes' && fechou && saiu === 0 && saiuTras === 0 && inert === true && inertDepois,
    medido: `foco ${f0} → ↓ ${f1} → ↑ ${f2}; Enter no Opções → ${nivelSub}; Esc → ${depoisEsc.aberta ? depoisEsc.nivel : 'fechou'} (foco ${fEsc}); Esc → ${fechou ? 'fechou' : 'aberta'}; Tab fora ${saiu}/40, Shift+Tab fora ${saiuTras}/40; inert ${inert} (fechada: solto ${inertDepois})` });
}

/** P4 no PC: o Editar time com 4-4-2 → PRONTO → o cartão diz "4-4-2" antes de o jogo voltar. */
async function pcEditor(pg) {
  await pg.evaluate(() => window.__golaco.sobDemanda?.ja?.());
  await pg.waitForFunction(() => window.__golaco.sobDemanda?.estado?.editor, null, { timeout: 30000 }).catch(nada);
  await abrirPausa(pg);
  const antes = await pg.evaluate(() => window.__golaco.pausa?.tela?.formacao ?? null);
  await pg.click('#menu-acoes [data-cmd="editar-time"]').catch(nada);
  await pg.waitForFunction(() => window.__golaco.editor?.aberto, null, { timeout: 8000 }).catch(nada);
  await pg.click('#editar-time [data-aba="formacao"]').catch(nada);
  await pg.click('#editar-time [data-formacao="4-4-2"]').catch(nada);
  await pg.click('#editar-time [data-ed="pronto"]').catch(nada);
  await quadros(pg, 3);
  const r = await pg.evaluate(() => ({ aberta: window.__golaco.estado().menuAberto, forma: window.__golaco.pausa?.tela?.formacao ?? null, mundo: window.__golaco.estado().times?.[0]?.formacao, fichas: window.__golaco.pausa?.tela?.fichas?.map(f => f.vaga).join(',') ?? '' }));
  P.p4.push({ nome: 'Editar time 4-4-2 → PRONTO: o cartão diz "4-4-2" antes de o jogo voltar', ok: r.aberta && r.forma === '4-4-2' && r.mundo !== '4-4-2' && r.fichas.includes('ATE'),
    medido: `antes ${antes}; depois do PRONTO a pausa ${r.aberta ? 'aberta' : 'fechada'}, cartão "${r.forma}", mundo ${r.mundo}` });
  await pg.evaluate(() => { window.__golaco.editarTime(null); window.__golaco.fecharMenu(); });
}

// ------------------------------------------------------------------ sessão: ?tm num quadro com a meta viewport (como o TM)
async function sessaoTM(ped, modo, ordem, telas, opc = {}) {
  const s = await abrir({ largura: telas[0][0], altura: telas[0][1], dpr: 1, toque: !opc.pc });
  let pg = s.pagina;
  const rot = `?tm ${opc.rot ?? modo}`;
  try {
    const url = `index.html?tm=${ped.id}&${Q}${opc.pc ? '' : '&toque=1&entalhe=1'}`;
    const json = JSON.stringify(JSON.stringify(ped)).replace(/</g, '\\u003c');
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>TM</title></head><body style="margin:0;background:#000"><script>
localStorage.setItem('tm3d:pedido:' + ${JSON.stringify(ped.id)}, ${json});
localStorage.removeItem('tm3d:resultado:' + ${JSON.stringify(ped.id)});
const f = document.createElement('iframe'); f.id = 'q'; f.src = ${JSON.stringify(url)};
f.allow = 'fullscreen; autoplay; gamepad'; f.style.cssText = 'border:0;width:100vw;height:100vh;display:block';
document.body.appendChild(f);
</script></body></html>`;
    const u = `${srv.url}__quadro-${ped.id}.html`;
    await s.contexto.route(u, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
    await s.pagina.goto(u, { waitUntil: 'load' });
    let fr = null;
    for (let i = 0; i < 400 && !fr; i++) { fr = s.pagina.frames().find(f => /[?&]tm=/.test(f.url())); if (!fr) await s.pagina.waitForTimeout(50); }
    if (!fr) throw new Error('o quadro do jogo não abriu');
    pg = fr;
    await pronta(pg);
    await carregarPausa(pg);
    // o fim da partida do TM: o "Voltar ao Total Match" sobe para o 1º lugar com o foco (o item mais longo da lista)
    if (opc.fim) await trocarModo(pg, 'fim');
    if (modo === 'livre') {
      await pg.waitForFunction(() => !!document.getElementById('btn-livre-jogar'), null, { timeout: 60000 }).catch(nada);
      await pg.evaluate(() => { const b = document.getElementById('btn-livre-jogar'); if (b && b.offsetParent !== null) b.click(); });
    }
    for (const [W, H] of telas) {
      await s.pagina.setViewportSize({ width: W, height: H });
      await s.pagina.waitForTimeout(120);
      const r = await medirNiveis(pg);
      if (r.primeiro.W !== W) erros.push(`${rot}: o quadro mede ${r.primeiro.W} px, não ${W}`);
      P.p1n++;
      const p1 = problemasP1(r.primeiro, ordem, { cartao: modo !== 'penaltis', pc: !!opc.pc });
      if (p1.length) P.p1.push(`${rot} ${W}×${H}: ${p1.join('; ')}`);
      conferirNivel(`${rot} ${W}×${H} 1º`, r.primeiro, !!opc.pc);
      for (const [n, m] of Object.entries(r.subs)) conferirNivel(`${rot} ${W}×${H} ${n}`, m, !!opc.pc);
      // P11 (item 33): no TM o submenu é "Partida e cenas"; a linha à vista na partida sem ajustesFixos e fora do fim
      const a = await pg.evaluate(LINHA_AJUSTES).catch(() => null);
      // (revisão A6: com ajustesFixos a linha fica à vista, travada)
      const vis = modo === 'partida' && !opc.fim;
      // (no TM as linhas dos modos somem: a linha nova ocupa uma linha da grade — a altura cresce, sem rolar: o P2 confere)
      if (a?.submenu) conferirAjustes(`${rot} ${W}×${H}`, a, vis, { titulo: 'Partida e cenas', travada: !!ped.partida?.ajustesFixos });
      else if (modo === 'partida') P.p11.push(`${rot} ${W}×${H}: sem o submenu "Partida e cenas"`);
      await pg.evaluate(() => window.__golaco.fecharMenu());
    }
    if (opc.trava && ped.partida?.ajustesFixos) {
      // (item 117) travada (aria-disabled), ← → não mudam a duração nem a dificuldade (as setas movem o foco, como em toda a pausa)
      const r = await pg.evaluate(async () => {
        const g = window.__golaco, ant = { ...g.ajustes.estado };
        g.fecharMenu(); g.abrirMenu(); document.getElementById('btn-modos')?.click();
        await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
        document.getElementById('btn-duracao')?.focus();
        for (const a of ['menu-dir', 'menu-esq', 'menu-dir']) g.acao(a);
        document.getElementById('btn-dificuldade')?.focus();
        for (const a of ['menu-esq', 'menu-dir']) g.acao(a);
        const dep = g.ajustes.estado;
        g.fecharMenu();
        return { ant: `${ant.minutosPorTempo}/${ant.dificuldade}`, dep: `${dep.minutosPorTempo}/${dep.dificuldade}` };
      });
      P.p11n++;
      if (r.ant !== r.dep) P.p11.push(`${rot}: travada, as setas mudaram ${r.ant} → ${r.dep}`);
    }
    if (opc.trava) {
      await abrirPausa(pg);
      const c = await centro(pg, '#pausa-time');
      const ed = await pg.evaluate(() => document.getElementById('pausa-time')?.dataset.editavel ?? null);
      if (c) await s.pagina.touchscreen.tap(c.x, c.y + c.h * 0.25).catch(nada);
      await s.pagina.waitForTimeout(400);
      const aberto = await pg.evaluate(() => !!window.__golaco.editor?.aberto);
      P.p4.push({ nome: '?tm com a trava (Rumo ao Estrelato): o cartão aparece e não abre o editor', ok: !!c && ed === '0' && !aberto, medido: c ? `editável ${ed}, editor ${aberto ? 'aberto' : 'fechado'}` : 'sem o cartão' });
    }
    if (modo === 'partida' && !opc.trava && !opc.pc) {
      // a competição do pedido no topo da faixa
      const comp = await pg.evaluate(() => ({ t: document.getElementById('pausa-competicao')?.textContent ?? null, e: window.__golaco.pausa?.competicao?.() ?? null }));
      if (!comp.t || comp.t !== comp.e) P.p1.push(`${rot}: competição "${comp.t}" (esperada "${comp.e}")`);
    }
  } catch (e) { erros.push(`${rot}: ${e.stack ?? e}`); }
  finally { erros.push(...s.erros.map(x => `${rot}: ${x}`)); await s.navegador.close(); }
}

// ------------------------------------------------------------------ sessão: online 1×1 (duas abas pelo BroadcastChannel)
async function sessaoOnline() {
  const s = await abrir({ largura: 844, altura: 390, dpr: 1, toque: true });
  const sala = 'pausa' + Date.now();
  const q = lado => `${srv.url}index.html?online=${sala}&transporte=bc&lado=${lado}&ia=1&semente=7&q=baixa&replay=0&comemoracao=0&prejogo=0&D=4&toque=1&entalhe=1`;
  const A = s.pagina, B = await s.contexto.newPage();
  B.on('pageerror', e => s.erros.push(String(e)));
  try {
    await Promise.all([A.goto(q(0), { waitUntil: 'load' }), B.goto(q(1), { waitUntil: 'load' })]);
    await Promise.all([A, B].map(p => p.waitForFunction(() => window.__golaco && window.__golaco.pronto && window.__golaco.online, null, { timeout: 240000 })));
    await carregarPausa(B);
    // (também no PC: o online do TM roda no computador; o "Sair" armado — o 1º toque — é o texto mais longo da lista dele. Item 98:
    // também as telas 16:10 — 1440×900 e 1280×800 — e 5:4 — 1280×1024 — do PC, como as outras sessões do P1/P2)
    let primeiro = true, pausasMedidas = 0;
    const TELAS_ON = [[844, 390], [667, 375], [640, 360], [568, 320], [1280, 720], [1024, 768], [1440, 900], [1280, 800], [1280, 1024]];
    for (const [W, H] of TELAS_ON) {
      const pc = H > 480;
      await B.setViewportSize({ width: W, height: H });
      await B.waitForTimeout(150);
      // (com a pausa fechada o sinal da conexão — item 42; antes o selo "Conexão instável" — fica dentro da área segura: --sa-r/--sa-t,
      // o entalhe simulado)
      const seloFora = await B.evaluate(() => {
        const s = document.getElementById('online-sinal');
        if (!s) return 'sem o sinal da conexão';
        const r = s.getBoundingClientRect(), cs = getComputedStyle(document.documentElement);
        if (!(r.width > 0)) return 'o sinal da conexão escondido com a pausa fechada';
        const sr = parseFloat(cs.getPropertyValue('--sa-r')) || 0, st = parseFloat(cs.getPropertyValue('--sa-t')) || 0;
        return r.right > innerWidth - sr + 0.5 || r.top < st - 0.5 ? `x ${r.left.toFixed(0)}–${r.right.toFixed(0)} (área útil até ${innerWidth - sr})` : null;
      });
      await B.evaluate(() => window.__golaco.abrirMenu());
      await quadros(B, 2);
      const m = await B.evaluate(MEDIR);
      m.foco = await B.evaluate(FOCO_LARGURA);
      // o 1º clique no Sair só arma a confirmação (3 s): na 1ª tela pelo clique de verdade (o meio pelo #menu[data-entrada]); depois
      // os 4 textos armados — item 98: pelo meio que armou, "Toque…", "Clique…", "Enter…" e "Ⓐ de novo: sair" — pela API de teste
      // (o mesmo pintor do clique, sem armar: nenhum 2º toque sai), cada um com o foco
      if (primeiro) {
        const armado = await B.evaluate(() => { const b = document.getElementById('btn-online-sair'); b?.click(); return (b?.querySelector('.item-txt') ?? b?.firstChild)?.textContent ?? ''; });
        m.foco.push(...(await B.evaluate(FOCO_LARGURA)).filter(x => x.id === 'btn-online-sair').map(x => ({ ...x, id: `Sair armado pelo clique "${armado.trim()}"` })));
        await B.evaluate(() => window.__golaco.online.sairArmadoDeTeste?.(null));
        primeiro = false;
      }
      for (const meio of ['toque', 'mouse', 'teclado', 'pad']) {
        const tx = await B.evaluate(meio => { const g = window.__golaco.online; if (!g.sairArmadoDeTeste) return null; g.sairArmadoDeTeste(meio); return document.querySelector('#btn-online-sair .item-txt')?.textContent ?? ''; }, meio);
        if (tx == null) { P.p1.push(`online ${W}×${H}: sem o Sair armado pelo meio (${meio})`); break; }
        m.foco.push(...(await B.evaluate(FOCO_LARGURA)).filter(x => x.id === 'btn-online-sair').map(x => ({ ...x, id: `Sair armado (${meio}) "${tx.trim()}"` })));
      }
      await B.evaluate(() => window.__golaco.online.sairArmadoDeTeste?.(null));
      P.p1n++;
      const p1 = problemasP1(m, ORDEM.online, { cartao: true, pc });
      // o sinal da conexão (item 42; antes o selo "Conexão instável", online-pagina.js) com a pausa aberta: escondido como o ≡ — e, se
      // aparecesse, nunca por cima do X, da pílula nem do cartão (antes o selo ia para o canto do ≡, onde agora mora o X — revisão do
      // item 58, F5); o estado instável é forçado só no instante da medida
      const selo = await B.evaluate(() => {
        const s = document.getElementById('online-sinal');
        if (!s) return { falta: true };
        window.__golaco.online.sinalDeTeste?.({ estado: 'instavel', barras: 1 });
        const r = s.getBoundingClientRect(), vis = r.width > 0 && getComputedStyle(s).display !== 'none' && getComputedStyle(s).visibility !== 'hidden';
        window.__golaco.online.sinalDeTeste?.(null);
        if (!vis) return { vis };
        const enc = ['#menu .pausa-topo-dir .btn-fechar', '#pausa-placar', '#pausa-time'].map(q => document.querySelector(q)).filter(e => e && e.getClientRects().length)
          .filter(e => { const q = e.getBoundingClientRect(); return r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom; }).map(e => e.id || e.className);
        return { vis, enc };
      });
      if (seloFora) p1.push(`o sinal da conexão fora da área segura com a pausa fechada: ${seloFora}`);
      if (selo.falta) p1.push('sem o sinal da conexão do online');
      else if (selo.vis) p1.push(`o sinal da conexão à vista com a pausa aberta${selo.enc.length ? `, por cima de ${selo.enc.join(', ')}` : ''}`);
      if (p1.length) P.p1.push(`online ${W}×${H}: ${p1.join('; ')}`);
      conferirNivel(`online ${W}×${H} 1º`, m, pc);
      // P11 (item 33): no online não há o "Modo de jogo" (nem a duração nem a dificuldade)
      const aOn = await B.evaluate(() => { const b = document.getElementById('btn-modos'), l = document.getElementById('linha-ajustes'); const v = e => !!e && !e.hidden && e.getClientRects().length > 0; return { modos: v(b), linha: v(l) }; });
      P.p11n++;
      if (aOn.modos || aOn.linha) P.p11.push(`online ${W}×${H}: ${aOn.modos ? 'o Modo de jogo à vista' : 'a linha à vista'}`);
      await B.evaluate(() => window.__golaco.fecharMenu());
    }
    // P18 (item 98) num laço PRÓPRIO, depois do P1: as 9 telas seguidas, cada uma abrindo a pausa com a MINHA pausa combinada correndo
    // (a 1ª começa com a pausa aberta; a que tem menos de 15 s é trocada por outra, com as 3 do jogador renovadas pela API de teste)
    for (const [W, H] of TELAS_ON) {
      const pc = H > 480;
      await B.setViewportSize({ width: W, height: H });
      await B.waitForTimeout(150);
      await B.evaluate(() => window.__golaco.abrirMenu());
      await quadros(B, 2);
      // (item 98) a MINHA pausa combinada com a pausa aberta: o aviso dela sai; os segundos (m:ss, com o ícone) no título da faixa no
      // celular e na linha dos comandos no PC (teclado e controle), sem cortar o título nem encostar na pílula; o item "Pausar a
      // partida" vira "Continuar a partida" e cabe com o foco
      const pz = await B.evaluate(async () => {
        const g = window.__golaco, espera = () => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
        let pc0 = g.online.pausaCombinada;
        if (!pc0) return { falta: 'sem a pausa combinada na API' };
        // (a MINHA pausa dura 60 s: a que tem menos de 15 s volta — a contagem de 3 s — e outra começa; sem isso a pausa acabava NO
        // MEIO da medida — "os segundos não aparecem" — e, com a máquina carregada, as 3 de 60 s acabavam antes da 9ª tela)
        const seg = t => { const m = /^(\d+):(\d\d)$/.exec(t ?? ''); return m ? +m[1] * 60 + +m[2] : 0; };
        if (pc0.de === 'minha' && !pc0.contagem && pc0.tempo && seg(pc0.tempo) < 15) g.online.retomar();
        if (g.online.pausaCombinada.contagem) { const t0 = performance.now(); while (performance.now() - t0 < 8000 && g.online.pausaCombinada.de) await espera(); }
        // (as 3 de volta antes de cada pausa nova — pausasDeTeste, só no BroadcastChannel dos testes: a regra das 3 pausas é do
        // teste-online-tela, não desta medida)
        if (!g.online.pausaCombinada.de) { g.online.pausasDeTeste?.(3); if (!g.online.pausar()) return { falta: `sem pausas restantes (${g.online.pausasRestam ?? '?'})` }; }
        await espera(); await espera();
        if (g.online.pausaCombinada.de !== 'minha') return { falta: `a pausa acabou antes da medida (${JSON.stringify(g.online.pausaCombinada)})` };
        pc0 = g.online.pausaCombinada;
        const R = e => { if (!e) return null; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 ? { l: r.left, t: r.top, r: r.right, b: r.bottom, txt: e.textContent.trim() } : null; };
        const h2 = document.querySelector('#menu .janela-topo h2');
        return { pc: pc0, ent: document.getElementById('menu').dataset.entrada, tit: R(document.querySelector('#menu .janela-topo .online-pausa-tempo')), cmd: R(document.querySelector('#menu .pausa-comandos .pc-pausa-online')),
          topo: R(document.querySelector('#menu .pausa-faixa .janela-topo')), pilula: R(document.getElementById('pausa-placar')), cartao: R(document.getElementById('pausa-time')),
          h2corta: h2 ? h2.scrollWidth - h2.clientWidth : null, aviso: getComputedStyle(document.getElementById('online-aviso')).display,
          item: document.querySelector('#btn-online-pausar .item-txt')?.textContent ?? '', itemDesl: !!document.getElementById('btn-online-pausar')?.disabled, W: innerWidth, H: innerHeight };
      });
      const pzF = [];
      if (pz.falta) pzF.push(pz.falta);
      else {
        pausasMedidas++;
        const noTit = !pc || pz.ent === 'toque', lugar = noTit ? pz.tit : pz.cmd, outro = noTit ? pz.cmd : pz.tit;
        if (!lugar) pzF.push(`os segundos não aparecem ${noTit ? 'no título da faixa' : 'na linha dos comandos'}`);
        else if (!/^\d:\d\d$/.test(lugar.txt)) pzF.push(`os segundos "${lugar.txt}"`);
        if (outro) pzF.push(`os segundos também ${noTit ? 'na linha dos comandos' : 'no título'}`);
        if (pz.h2corta > 1) pzF.push(`o título da faixa cortado (${pz.h2corta} px)`);
        if (pz.tit && pz.topo && pz.tit.r > pz.topo.r + 0.5) pzF.push(`os segundos passam do topo da faixa (${(pz.tit.r - pz.topo.r).toFixed(1)} px)`);
        if (pz.tit && pz.pilula && pz.pilula.l - pz.tit.r < 8) pzF.push(`os segundos a ${(pz.pilula.l - pz.tit.r).toFixed(1)} px da pílula`);
        if (pz.cmd && (pz.cmd.r > pz.W || pz.cmd.b > pz.H)) pzF.push('os segundos da linha dos comandos fora da tela');
        if (pz.cmd && pz.cartao && pz.cmd.l < pz.cartao.r && pz.cartao.l < pz.cmd.r && pz.cmd.t < pz.cartao.b && pz.cartao.t < pz.cmd.b) pzF.push('os segundos por cima do cartão');
        if (pz.aviso !== 'none') pzF.push(`o aviso da pausa à vista com a pausa aberta (${pz.aviso})`);
        if (pz.pc.de === 'minha' && !pz.pc.contagem && (pz.item !== 'Continuar a partida' || pz.itemDesl)) pzF.push(`o item da pausa "${pz.item}"${pz.itemDesl ? ' desligado' : ''}`);
        const fz = (await B.evaluate(FOCO_LARGURA)).filter(x => x.sobra < 0);
        if (fz.length) pzF.push(`com a pausa, cortado com o foco: ${fz.map(x => `${x.id} (${x.sobra} px)`).join(', ')}`);
        P.p18.push(`${W}×${H}: ${lugar ? `"${lugar.txt}" ${noTit ? 'no título' : 'nos comandos'}` : '—'}${pzF.length ? ' — ' + pzF.join('; ') : ''}`);
      }
      if (pzF.length) P.p18f.push(`online ${W}×${H}: ${pzF.join('; ')}`);
      await B.evaluate(() => window.__golaco.fecharMenu());
    }
    if (pausasMedidas < 9) P.p18f.push(`a pausa combinada medida em ${pausasMedidas} de 9 telas`);
    // (a minha pausa combinada acaba antes do S1: o jogo tem de andar)
    await B.evaluate(async () => {
      const g = window.__golaco, espera = () => new Promise(ok => requestAnimationFrame(ok));
      g.online.retomar();
      const t0 = performance.now();
      while (performance.now() - t0 < 15000 && g.online.pausado) await espera();
    });
    // a vazão do lockstep entre duas abas varia com a carga da máquina (45 passos em 3 s sozinho, 10–26 com outro teste rodando):
    // a meta compara a mesma janela com a pausa fechada logo antes — com ela aberta o jogo anda (≥ 40% e ≥ 1 passo). Com a máquina
    // cheia a vazão oscila DENTRO dos 6 s (o deploy do #620: 15 aberta × 50 fechada; passou na nova rodada; a revisão do item 125:
    // 15 × 57 com outro teste junto, 35 × 20 sozinho): até 3 medidas, vale a 1ª que passar — o defeito que o S1 guarda (a pausa
    // parando o online) dá 0 passos nas três.
    // (item 45, C15) A régua é POR QUADRO do rAF de B, não por 3 s: a página roda no máximo MAX_PASSOS_POR_QUADRO (5) passos por
    // quadro (laco.js) e, com duas abas no Chromium sem GPU, o rAF de B cai de 2–5 para ~1 por segundo com a pausa aberta (a pausa
    // por cima do 3D custa mais no desenho por software) — os passos por 3 s mediam o desenho, não a pausa (reprovava na base e
    // no PR: 12/55, 8/34, 15/46 na sonda da revisão do bloco 4). Com a pausa aberta o online anda ≥ 1 passo e ≥ 40% dos passos
    // por quadro da janela fechada; o defeito (a pausa parando o online) continua dando 0 passos
    await B.evaluate(() => { if (window.__s1raf != null) return; window.__s1raf = 0; const f = () => { window.__s1raf++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const lerS1 = () => B.evaluate(() => ({ n: window.__golaco.online.n, q: window.__s1raf }));
    const porQuadro = x => (x.q > 0 ? x.p / x.q : 0);
    const medidas = [];
    let andou = false;
    for (let k = 0; k < 3 && !andou; k++) {
      const f0 = await lerS1();
      await B.waitForTimeout(3000);
      const f1 = await lerS1();
      await B.evaluate(() => window.__golaco.abrirMenu());
      await B.waitForTimeout(3000);
      const a1 = await lerS1();
      // (item 95) no online o jogo anda com a pausa aberta: o fundo é a TV, nunca os bastidores
      if (k === 0) { const bo = await B.evaluate(() => window.__golaco.pausa.bastidores ?? null); P.p3b.push({ ok: !!bo && !bo.ativo, medido: `online: ${bo ? (bo.ativo ? 'BASTIDORES' : 'a TV') : 'sem a API'}` }); }
      await B.evaluate(() => window.__golaco.fecharMenu());
      const fechada = { p: f1.n - f0.n, q: f1.q - f0.q }, aberta = { p: a1.n - f1.n, q: a1.q - f1.q };
      medidas.push(`${aberta.p}/${fechada.p} (${porQuadro(aberta).toFixed(1)}/${porQuadro(fechada).toFixed(1)} por quadro, em ${aberta.q}/${fechada.q} quadros)`);
      andou = aberta.p >= 1 && aberta.q >= 1 && porQuadro(aberta) >= 0.4 * porQuadro(fechada);
    }
    P.s1.push(`online: passos em 3 s com a pausa aberta/fechada ${medidas.join(', ')}`);
    // (de propósito: no online a IA joga pelo meu controlado e o outro lado não espera)
    if (!andou) P.s1.push('FALHA online (o jogo devia andar)');
  } catch (e) { erros.push(`online: ${e.stack ?? e}`); }
  finally { erros.push(...s.erros.map(x => `online: ${x}`)); await s.navegador.close(); }
}

// ------------------------------------------------------------------ sessão: as notas escondidas (o Modo Leilão do TM, PR 6; P14)
async function sessaoNotas() {
  const ruins = [], vistos = [];
  for (const [w, h, toque] of [[PC[0], PC[1], false], [844, 390, true]]) {
    const cartoes = {};
    for (const oc of [true, false]) {
      const s = await abrir({ largura: w, altura: h, dpr: toque ? 2 : 1, toque });
      const pg = s.pagina;
      try {
        await pg.goto(`${srv.url}index.html?${Q}${toque ? '&toque=1&entalhe=1' : ''}${oc ? '&notasOcultas=1' : ''}`, { waitUntil: 'load' });
        await pronta(pg);
        await carregarPausa(pg);
        await manual(pg);
        const r = await pg.evaluate(async () => {
          const g = window.__golaco, rx = /\b(nota|geral)\s*\d/i, out = { flag: g.notasOcultas, textos: [], el: 0 };
          g.abrirMenu();
          await new Promise(ok => setTimeout(ok, 250));
          const olha = rot => { const m = document.getElementById('menu'); const t = m ? m.innerText : ''; if (rx.test(t)) out.textos.push(rot + ': ' + (t.match(rx) || [''])[0]); out.el += document.querySelectorAll('#menu .pp-nota, #menu .c-nota, #pausa-time .pp-nota').length; };
          olha('1º nível');
          const card = document.getElementById('pausa-time');
          out.cartao = card ? [...card.querySelectorAll('.pt-ficha')].map(f => f.textContent.replace(/\s+/g, ' ').trim()).join(' | ') : '';
          for (const sel of ['#btn-opcoes', '#btn-modos', '#btn-estatisticas']) {
            const b = document.querySelector(sel); if (!b || b.offsetParent === null) continue;
            b.click(); await new Promise(ok => setTimeout(ok, 200)); olha(sel);
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); await new Promise(ok => setTimeout(ok, 150));
          }
          g.fecharMenu();
          return out;
        });
        cartoes[oc] = r.cartao;
        vistos.push(`${w}×${h}${oc ? ' escondidas' : ''}: ${r.cartao.split(' | ').length} fichas, ${r.textos.length} textos com nota, ${r.el} peças de nota`);
        if (r.textos.length || r.el) ruins.push(`${w}×${h}${oc ? ' escondidas' : ''}: ${r.textos.concat(r.el ? [r.el + ' peças de nota'] : []).slice(0, 3).join('; ')}`);
        if (r.flag !== oc) ruins.push(`${w}×${h}: __golaco.notasOcultas ${r.flag}`);
        if (s.erros && s.erros.length) ruins.push(`${w}×${h}: ${s.erros.length} erros no console`);
      } catch (e) {
        ruins.push(`${w}×${h}${oc ? ' escondidas' : ''}: ${e.message.slice(0, 120)}`);
      } finally { await s.navegador.close(); }
    }
    if (!cartoes.true || cartoes.true !== cartoes.false) ruins.push(`${w}×${h}: o cartão muda com as notas escondidas (${String(cartoes.true).slice(0, 60)} × ${String(cartoes.false).slice(0, 60)})`);
  }
  meta('P14 as notas escondidas (o Modo Leilão do TM, PR 6; ?notasOcultas=1): a pausa (o 1º nível com o cartão, as Opções, o Modo de jogo e as Estatísticas) sem nota nenhuma e o cartão igual ao sem o parâmetro',
    `${vistos.join(' · ')}${ruins.length ? ' — ' + ruins.slice(0, 4).join(' | ') : ''}`, 'nenhuma nota; o cartão igual', !ruins.length);
}

// ------------------------------------------------------------------ sessão: a linha da queda automática (item 45, C12)
/** P15: a linha da queda nas Opções (celular com toque e entalhe; o PC na Alta), sem ?q — a Automática —, depois da quedaDeTeste. */
async function sessaoQueda() {
  const PC_Q = [PC, [1366, 600], [1280, 520], [1000, 520], [800, 600]];
  for (const [toque, telas] of [[true, [...CEL, ...CEL_ALTAS]], [false, PC_Q]]) {
    const rot = toque ? 'queda celular' : 'queda PC';
    const s = await abrir({ largura: telas[0][0], altura: telas[0][1], dpr: 1, toque });
    const pg = s.pagina;
    try {
      await pg.goto(`${srv.url}index.html?replay=0&comemoracao=0&semente=5${toque ? '&toque=1&entalhe=1' : ''}`, { waitUntil: 'load' });
      await pronta(pg);
      await carregarPausa(pg);
      await manual(pg);
      const q = await pg.evaluate(() => (typeof window.__golaco.quedaDeTeste === 'function' ? window.__golaco.quedaDeTeste() : null));
      if (!q) { P.p15.push({ ok: false, medido: `${rot}: sem a __golaco.quedaDeTeste()` }); continue; }
      const esperado = toque ? /^Agora: Baixa \(o aparelho não segurou a Média; escolha Média para tentar de novo\)$/ : /^Agora: Média \(o aparelho não segurou a Alta; escolha Alta para tentar de novo\)$/;
      for (const [W, H, tipo] of telas) {
        await pg.setViewportSize({ width: W, height: H });
        if (toque) await entalheDaTela(pg, tipo);
        await pg.waitForTimeout(80);
        await abrirPausa(pg);
        await pg.evaluate(() => document.getElementById('btn-opcoes')?.click());
        await quadros(pg, 2);
        const m = await pg.evaluate(MEDIR);
        conferirNivel(`${rot} ${W}×${H} opções`, m, !toque);
        const l = await pg.evaluate(() => {
          const e = document.getElementById('info-qualidade');
          if (!e) return null;
          const cs = getComputedStyle(e), r = e.getBoundingClientRect();
          return { texto: e.textContent, vis: e.getClientRects().length > 0 && cs.display !== 'none' && cs.visibility !== 'hidden', linhas: Math.round(r.height / parseFloat(cs.lineHeight)), corta: e.scrollWidth > e.clientWidth + 1, f: parseFloat(cs.fontSize) };
        });
        const ok = !!l && l.vis && esperado.test(l.texto) && !l.corta && (!toque || l.linhas === 1) && m.rola <= 0;
        P.p15.push({ ok, medido: `${rot} ${W}×${H}: ${l ? `${l.vis ? 'à vista' : 'ESCONDIDA'}, ${l.linhas} linha(s), ${l.f} px${l.corta ? ', CORTADA' : ''}${esperado.test(l.texto) ? '' : `, "${l.texto}"`}` : 'sem a linha'}; rola ${m.rola}` });
      }
      await pg.evaluate(() => window.__golaco.fecharMenu());
    } catch (e) { erros.push(`${rot}: ${e.stack ?? e}`); }
    finally { erros.push(...s.erros.map(x => `${rot}: ${x}`)); await s.navegador.close(); }
  }
}

/**
 * P19 (item 140) o Ⓐ do controle logo depois de um toque: o toque no ≡ abre a pausa (aoTocar: o click que o navegador gera depois
 * desse toque é engolido por 450 ms) e, 200 ms depois do pointerup (marcado na própria página, sem depender da volta do
 * Playwright), o foco no "Voltar ao jogo" e o Ⓐ (a ação menu-ok, como o entrada.js manda: hud.navegarPad → o click do botão
 * em foco). O botão tem de agir: o comando 'continuar' chega e a pausa fecha. Antes, o click do controle era engolido como se fosse
 * o do toque (a pausa ficava aberta). O de controle: o Ⓐ 700 ms depois do toque (fora da janela) também age.
 */
async function sessaoControleToque() {
  const s = await abrir({ largura: 844, altura: 390, dpr: 1, toque: true });
  const pg = s.pagina;
  try {
    await pg.goto(`${srv.url}index.html?${Q}&toque=1&entalhe=1`, { waitUntil: 'load' });
    await pronta(pg);
    await carregarPausa(pg);
    await manual(pg);
    // (o de 200 ms só prova o que promete DENTRO da janela de 450 ms: no CI do #674 o setTimeout de 200 ms disparou 484 ms depois
    // do toque — a página ocupada — e o Ⓐ caiu fora dela; a premissa vira condição: o toque se repete, até 5 vezes, até um Ⓐ cair
    // dentro da janela, e só esse conta. O de 700 ms é o de controle, fora dela de qualquer jeito)
    const tentativas = [200, 200, 200, 200, 200, 700];
    let dentroVisto = false;
    for (let k = 0; k < tentativas.length; k++) {
      const ms = tentativas[k];
      if (ms === 200 && dentroVisto) continue;
      await pg.evaluate(() => { const g = window.__golaco; g.fecharMenu(); g.limparComandosVistos?.(); document.activeElement?.blur?.(); });
      await quadros(pg, 2);
      await pg.evaluate(ms => {
        window.__p19 = null;
        addEventListener('pointerup', e => {
          const tUp = e.timeStamp;
          setTimeout(() => {
            const g = window.__golaco, abertoAntes = g.estado().menuAberto, b = document.getElementById('btn-continuar');
            b?.focus();
            const focado = document.activeElement === b;
            g.acao('menu-ok');
            window.__p19 = { dt: performance.now() - tUp, abertoAntes, focado, abertoDepois: g.estado().menuAberto, vistos: g.comandosVistos.map(x => x[0]) };
          }, ms);
        }, { capture: true, once: true });
      }, ms);
      const m = await centro(pg, '#btn-menu');
      if (!m) { P.p19.push({ ok: false, medido: `${ms} ms: sem o ≡` }); continue; }
      await pg.touchscreen.tap(m.x, m.y);
      await pg.waitForFunction(() => window.__p19 != null, null, { timeout: 10000 }).catch(nada);
      await pg.waitForTimeout(100);
      const r = await pg.evaluate(() => ({ ...window.__p19, aberto: window.__golaco.estado().menuAberto }));
      const ok = !!r.abertoAntes && r.focado && !r.abertoDepois && !r.aberto && r.vistos?.includes('continuar') && (ms > 450 || r.dt < 450);
      // (o de 200 ms que caiu fora da janela: repetir; o último que ainda cair fora reprova)
      const fora = ms <= 450 && !(r.dt < 450);
      if (fora && tentativas.slice(k + 1).includes(200)) { P.p19fora = (P.p19fora ?? 0) + 1; continue; }
      if (ms === 200) dentroVisto = true;
      P.p19.push({ ok, medido: `Ⓐ ${Math.round(r.dt ?? -1)} ms depois do toque: a pausa ${r.abertoAntes ? 'aberta' : 'FECHADA'} pelo toque, o foco ${r.focado ? 'no Voltar ao jogo' : 'FORA'}, depois do Ⓐ ${r.abertoDepois || r.aberto ? 'AINDA ABERTA' : 'fechada'} (comandos: ${(r.vistos ?? []).join(', ') || 'nenhum'})` });
    }
  } catch (e) { erros.push(`P19: ${e.stack ?? e}`); }
  finally { erros.push(...s.erros.map(x => `P19: ${x}`)); await s.navegador.close(); }
}

// ------------------------------------------------------------------ sessão: a Ajuda como um nível da pausa (item 94; P17)
/** A Ajuda na tela agora: aberta como um nível da pausa?, o que rola fora da lista, as abas, o painel, a lista e o foco. Na página. */
const MEDIR_AJUDA = () => {
  const vis = e => !!e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const aj = document.getElementById('ajuda'), menu = document.getElementById('menu');
  if (!vis(aj)) return { aberta: false };
  const lista = aj.querySelector('.ajuda-conteudo');
  // o que rola fora da lista: a Ajuda, os pais dela e os filhos que não são a lista nem estão dentro dela (overflow que rola)
  const cands = [aj, ...aj.querySelectorAll('*')].filter(e => !lista || (e !== lista && !lista.contains(e)));
  for (let p = aj.parentElement; p && p !== document.documentElement; p = p.parentElement) cands.push(p);
  const rolam = cands.filter(e => { const o = getComputedStyle(e).overflowY; return /auto|scroll/.test(o) && e.scrollHeight - e.clientHeight > 1; })
    .map(e => `${e.id || String(e.className).split(' ')[0] || e.tagName} ${e.scrollHeight - e.clientHeight}`);
  const abas = [...aj.querySelectorAll('[role="tab"]')].filter(vis);
  const paineis = [...aj.querySelectorAll('[role="tabpanel"]')].filter(vis);
  const sel = abas.find(b => b.getAttribute('aria-selected') === 'true');
  const a = document.activeElement;
  return {
    aberta: true, nivel: !!menu && menu.contains(aj) && vis(menu), rolam, abas: abas.map(b => b.textContent.trim()), aba: sel?.dataset.aba ?? null,
    paineis: paineis.map(p => p.id), lista: lista ? { foco: lista.tabIndex >= 0, rola: lista.scrollHeight - lista.clientHeight, top: lista.scrollTop } : null,
    ativo: a ? (a.dataset?.aba ? `aba:${a.dataset.aba}` : a.classList?.contains('ajuda-conteudo') ? 'lista' : a.dataset?.cmd ?? a.id ?? a.tagName) : null,
    anelLista: lista && a === lista ? getComputedStyle(lista).boxShadow !== 'none' || getComputedStyle(lista).outlineStyle !== 'none' : null,
    entrada: menu?.dataset.entrada ?? null,
  };
};
/**
 * P17 (item 94): a "Ajuda e controles" como um nível da pausa — antes uma janela à parte que rolava no celular deitado. Em cada tela
 * do celular (844×390 com o entalhe, 667×375, 640×360 e 568×320) e do PC (1280×720, 1024×768, 800×600, 1366×600 e 1280×520): aberta
 * pelo item da pausa, ela é um NÍVEL da pausa (dentro do #menu), nada rola fora da lista (o nível e a página; a lista é a única que
 * rola), as 3 abas e UM painel, e o nível passa no P1/P2/P6/S5 (nada encosta nem corta, alvos, letras). No 844×390 (toque) e no
 * 1280×720 (teclado e controle): a aba de chegada é a do meio em uso (o toque → Toque, o teclado → Teclado, o controle → Controle);
 * ↓ das abas chega à lista e ↓ nela a ROLA (o contorno do foco à vista); → nela troca a aba; Esc / Ⓑ voltam ao 1º nível com o foco
 * em "Ajuda e controles" e de novo fecham; o H no jogo abre a pausa já na Ajuda e o Esc fecha tudo; tocar numa aba a escolhe. Na
 * base reprova (a janela à parte, que rola).
 */
async function sessaoAjuda() {
  const PC_A = [PC, [1024, 768], [800, 600], [1366, 600], [1280, 520]];
  for (const [toque, telas] of [[true, [...CEL, ...CEL_ALTAS]], [false, PC_A]]) {
    const rot = toque ? 'celular' : 'PC';
    const s = await abrir({ largura: telas[0][0], altura: telas[0][1], dpr: 1, toque });
    const pg = s.pagina;
    try {
      await pg.goto(`${srv.url}index.html?${Q}${toque ? '&toque=1&entalhe=1' : ''}`, { waitUntil: 'load' });
      await pronta(pg);
      await carregarPausa(pg);
      await manual(pg);
      const abrirAjudaPeloItem = async () => {
        await abrirPausa(pg);
        await pg.evaluate(() => document.querySelector('#menu-acoes [data-cmd="ajuda"]')?.click());
        await quadros(pg, 2);
      };
      for (const [W, H, tipo] of telas) {
        await pg.setViewportSize({ width: W, height: H });
        if (toque) await entalheDaTela(pg, tipo);
        await pg.waitForTimeout(80);
        await abrirAjudaPeloItem();
        const a = await pg.evaluate(MEDIR_AJUDA);
        const m = await pg.evaluate(MEDIR);
        if (a.aberta && a.nivel) { conferirNivel(`ajuda ${rot} ${W}×${H}`, m, !toque); const p = problemasP1({ ...m, linhas: [], foco: [] }, [], { cartao: false, pc: !toque }).filter(x => !/cartão|ordem|topo a/.test(x)); if (p.length) P.p1.push(`ajuda ${rot} ${W}×${H}: ${p.join('; ')}`); }
        const ok = a.aberta && a.nivel && a.rolam.length === 0 && a.abas.length === 3 && a.paineis.length === 1 && !!a.lista?.foco;
        P.p17.push({ ok, medido: `${rot} ${W}×${H}: ${!a.aberta ? 'não abriu' : `${a.nivel ? 'nível da pausa' : 'JANELA À PARTE'}; rolam ${a.rolam.join(', ') || 'nada'} fora da lista (a lista ${a.lista?.rola ?? '—'} px)`
          + `; ${a.abas.length} abas, ${a.paineis.length} painel`}` });
      }
      await pg.setViewportSize({ width: telas[0][0], height: telas[0][1] });
      await pg.waitForTimeout(80);
      // o meio de entrada em uso escolhe a aba de chegada; a navegação pelo teclado (PC) e pelo controle (os dois)
      const meios = toque ? ['toque', 'pad'] : ['teclado', 'pad'];
      for (const meio of meios) {
        // (2 quadros com a pausa fechada: o 1º depois dela solta tudo o que estava apertado — main.js pausaAntes)
        await pg.evaluate(() => { const g = window.__golaco; g.fecharMenu(); document.activeElement?.blur?.(); for (let i = 0; i < 2; i++) g.relogio.avancar(16.7, { desenhar: false }); });
        // (depois do toque, o controle espera a janela do toque-botao.js: o click do Ⓐ — o at.click() do navegarPad — que chega até
        // 450 ms depois do último dedo é engolido como o click de compatibilidade do toque; com a máquina leve o fluxo do toque
        // terminava antes e passava, com ela carregada não)
        if (meio === 'pad' && toque) await pg.waitForTimeout(600);
        await quadros(pg, 2);
        const kb = pg.keyboard;
        // o controle: um getGamepads falso (o padrão "standard": 0 Ⓐ, 1 Ⓑ, 9 Start, 12–15 a cruz), apertado com o relógio manual — o
        // meio em uso vira 'pad' como com um controle de verdade (entrada.js)
        if (meio === 'pad') await pg.evaluate(() => {
          const b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false }));
          window.__pad = { id: 'falso', index: 0, connected: true, mapping: 'standard', buttons: b, axes: [0, 0, 0, 0], timestamp: 0 };
          navigator.getGamepads = () => [window.__pad, null, null, null];
        });
        const BOTAO = { Escape: 1, Enter: 0, ArrowDown: 13, ArrowUp: 12, ArrowLeft: 14, ArrowRight: 15, Start: 9 };
        const passo = async k => {
          if (meio === 'teclado') { await kb.press(k); await pg.evaluate(() => window.__golaco.relogio.avancar(16.7, { desenhar: false })); }
          else await pg.evaluate(i => {
            const g = window.__golaco, bt = window.__pad.buttons[i];
            bt.pressed = true; bt.value = 1; g.relogio.avancar(16.7, { desenhar: false });
            bt.pressed = false; bt.value = 0; g.relogio.avancar(16.7, { desenhar: false }); g.relogio.avancar(16.7, { desenhar: false });
          }, BOTAO[k]);
          await quadros(pg, 1);
        };
        // abrir a pausa pelo meio e chegar à Ajuda como a pessoa
        let diag = '';
        if (meio === 'toque') {
          const b = await centro(pg, '#btn-menu');
          await pg.touchscreen.tap(b.x, b.y); await quadros(pg, 2);
          const it = await centro(pg, '#menu-acoes [data-cmd="ajuda"]');
          await pg.touchscreen.tap(it.x, it.y); await quadros(pg, 2);
        } else {
          await passo(meio === 'teclado' ? 'Escape' : 'Start');
          await quadros(pg, 2);
          let no = null;
          for (let k = 0; k < 12; k++) {
            no = await pg.evaluate(() => document.activeElement?.dataset?.cmd ?? null);
            if (no === 'ajuda') break;
            await passo('ArrowDown');
          }
          if (no !== 'ajuda') diag = `o foco não chegou ao item (${no}; pausa ${await pg.evaluate(() => !document.getElementById('menu').hidden)})`;
          await passo('Enter');
        }
        const a0 = await pg.evaluate(MEDIR_AJUDA);
        const esperada = meio === 'toque' ? 'toque' : meio;
        let r = `${meio}: chega na aba ${a0.aba ?? '—'} (${a0.entrada})${diag ? ` [${diag}]` : ''}`;
        let ok = a0.aberta && a0.aba === esperada;
        if (meio === 'toque') {
          // tocar numa aba a escolhe (e o painel dela)
          const t = await centro(pg, '#aba-ajuda-teclado');
          if (t) { await pg.touchscreen.tap(t.x, t.y); await quadros(pg, 2); }
          const a1 = await pg.evaluate(MEDIR_AJUDA);
          ok &&= a1.aba === 'teclado' && a1.paineis.join() === 'ajuda-teclado';
          r += `; o toque em Teclado → ${a1.aba} (${a1.paineis.join()})`;
          // o Voltar tocado volta ao 1º nível
          const v = await centro(pg, '#ajuda [data-cmd="fechar-ajuda"]');
          if (v) { await pg.touchscreen.tap(v.x, v.y); await quadros(pg, 2); }
          const st = await pg.evaluate(() => ({ menu: !document.getElementById('menu').hidden, ajuda: !document.getElementById('ajuda').hidden, nivel: window.__golaco.pausa.nivel }));
          ok &&= st.menu && !st.ajuda;
          r += `; o Voltar → ${st.menu ? `pausa (${st.nivel})` : 'fechou'}`;
        } else {
          // ↓ das abas até a lista; ↓ nela rola; → troca a aba; Esc volta ao 1º nível (o foco no item) e fecha
          for (let k = 0; k < 4; k++) { const x = await pg.evaluate(MEDIR_AJUDA); if (x.ativo === 'lista') break; await passo('ArrowDown'); }
          const b0 = await pg.evaluate(MEDIR_AJUDA);
          await passo('ArrowDown');
          const b1 = await pg.evaluate(MEDIR_AJUDA);
          await passo('ArrowRight');
          const b2 = await pg.evaluate(MEDIR_AJUDA);
          await passo('Escape');
          const b3 = await pg.evaluate(() => ({ menu: !document.getElementById('menu').hidden, ajuda: !document.getElementById('ajuda').hidden, foco: document.activeElement?.dataset?.cmd ?? null }));
          await passo('Escape');
          const b4 = await pg.evaluate(() => ({ menu: !document.getElementById('menu').hidden }));
          const abaDepois = { teclado: 'pad', pad: 'toque', toque: 'teclado' }[esperada];
          ok &&= b0.ativo === 'lista' && b0.anelLista && b1.lista?.top > b0.lista?.top && b2.aba === abaDepois && b2.ativo === 'lista' && b3.menu && !b3.ajuda && b3.foco === 'ajuda' && !b4.menu;
          r += `; ↓ até ${b0.ativo} (contorno ${b0.anelLista ? 'à vista' : 'NÃO'}), ↓ rola ${b0.lista?.top ?? '—'} → ${b1.lista?.top ?? '—'} px, → aba ${b2.aba}; Esc → ${b3.menu && !b3.ajuda ? `1º nível, foco ${b3.foco}` : 'não voltou'}; Esc → ${b4.menu ? 'aberta' : 'fechou'}`;
        }
        P.p17.push({ ok, medido: `${rot} ${r}` });
        if (meio === 'pad') await pg.evaluate(() => { navigator.getGamepads = () => [null, null, null, null]; });
      }
      // o H no jogo abre a pausa já na Ajuda; o Esc fecha tudo (PC)
      if (!toque) {
        await pg.evaluate(() => { window.__golaco.fecharMenu(); document.activeElement?.blur?.(); });
        await quadros(pg, 2);
        await pg.keyboard.press('KeyH'); await quadros(pg, 2);
        const h = await pg.evaluate(MEDIR_AJUDA);
        await pg.keyboard.press('Escape'); await quadros(pg, 2);
        const fim = await pg.evaluate(() => !document.getElementById('menu').hidden || !document.getElementById('ajuda').hidden);
        P.p17.push({ ok: h.aberta && h.nivel && !fim, medido: `PC: o H no jogo → ${h.aberta ? (h.nivel ? 'a pausa na Ajuda' : 'a janela à parte') : 'nada'}; o Esc → ${fim ? 'NÃO fechou' : 'o jogo'}` });
      }
    } catch (e) { erros.push(`ajuda ${rot}: ${e.stack ?? e}`); P.p17.push({ ok: false, medido: `${rot}: ${String(e.message ?? e).slice(0, 140)}` }); }
    finally { erros.push(...s.erros.map(x => `ajuda ${rot}: ${x}`)); await s.navegador.close(); }
  }
}

// ------------------------------------------------------------------ sessão: o 3D parado com a pausa aberta (item 96; P16)
/**
 * P16 (item 96): com o relógio de verdade (o laço do rAF), os desenhos do 3D por segundo (__golaco.pausa.desenhos3d) com a pausa
 * fechada, aberta (depois dos quadros da abertura: ≤ 1 por segundo — antes, os mesmos da fechada), depois de mudar o Horário nas
 * Opções (≥ 1 desenho e a tela muda: a noite mais escura no print), depois de mudar o tamanho da janela (≥ 1 desenho e a tela não
 * fica preta), com o Editar time aberto (≤ 1/s) e na volta dele (≥ 1), e fechada de novo (≥ 50% da taxa de antes). No celular
 * (844×390 com toque) e no PC (1280×720). O online anda por baixo (S1) e não para. Na base reprova (a pausa desenhava como o jogo).
 */
async function sessaoQuadros() {
  for (const [rot, W, H, toque] of [['celular', 844, 390, true], ['PC', PC[0], PC[1], false]]) {
    const s = await abrir({ largura: W, altura: H, dpr: 1, toque });
    const pg = s.pagina;
    try {
      // os QUADROS DESENHADOS contados no WebGL (a régua serve à base, que não tem o contador da página): um quadro do rAF com ao
      // menos uma chamada de desenho do contexto do jogo conta 1
      await pg.addInitScript(() => {
        const P = window.WebGL2RenderingContext?.prototype;
        if (!P) return;
        window.__quadrosGL = 0; let marcado = false;
        for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
          const f = P[k];
          if (typeof f === 'function') P[k] = function (...a) { if (!marcado) { marcado = true; window.__quadrosGL++; requestAnimationFrame(() => { marcado = false; }); } return f.apply(this, a); };
        }
      });
      await pg.goto(`${srv.url}index.html?${Q}&hora=dia${toque ? '&toque=1&entalhe=1' : ''}`, { waitUntil: 'load' });
      await pronta(pg);
      await carregarPausa(pg);
      const n = () => pg.evaluate(() => window.__quadrosGL ?? NaN);
      const porSegundo = async (ms = 1000) => { const a = await n(); await pg.waitForTimeout(ms); return ((await n()) - a) * 1000 / ms; };
      const luz = async () => {
        const b = await pg.screenshot({ type: 'png' });
        return pg.evaluate(async src => {
          const im = new Image(); im.src = src; await im.decode();
          const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
          const x = c.getContext('2d'); x.drawImage(im, 0, 0);
          // a metade da direita, abaixo do cartão: o jogo à vista (o gramado e a torcida), sem a faixa da lista
          const d = x.getImageData(Math.floor(im.width * 0.55), Math.floor(im.height * 0.05), Math.floor(im.width * 0.4), Math.floor(im.height * 0.12)).data;
          let soma = 0; for (let i = 0; i < d.length; i += 4) soma += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          return soma / (d.length / 4);
        }, `data:image/png;base64,${b.toString('base64')}`);
      };
      await pg.waitForTimeout(800);
      const fechada = await porSegundo(2000);
      await pg.evaluate(() => window.__golaco.abrirMenu());
      await pg.waitForTimeout(500);
      const aberta = await porSegundo(2000);
      const l0 = await luz();
      // o Horário nas Opções (um comando): desenha e a tela muda
      await pg.evaluate(() => { document.getElementById('btn-opcoes')?.click(); });
      await pg.waitForTimeout(150);
      const a1 = await n();
      await pg.evaluate(() => document.querySelector('.segmentado[data-grupo="hora"] button[data-valor="noite"]')?.click());
      await pg.waitForTimeout(900);
      const hora = (await n()) - a1;
      const l1 = await luz();
      const depoisHora = await porSegundo();
      // o tamanho da janela: desenha e a tela não fica preta
      const a2 = await n();
      await pg.setViewportSize({ width: W - 40, height: H - 20 });
      await pg.waitForTimeout(900);
      const tam = (await n()) - a2;
      const l2 = await luz();
      await pg.setViewportSize({ width: W, height: H });
      await pg.waitForTimeout(300);
      // o Editar time (pela pausa) e a volta dele
      await pg.evaluate(() => { const g = window.__golaco; g.fecharMenu(); g.abrirMenu(); document.querySelector('#menu-acoes [data-cmd="editar-time"]')?.click(); });
      await pg.waitForFunction(() => window.__golaco.editor?.aberto, null, { timeout: 15000 }).catch(nada);
      await pg.waitForTimeout(500);
      const editor = await porSegundo();
      const a3 = await n();
      await pg.evaluate(() => window.__golaco.editor?.voltar?.());
      await pg.waitForTimeout(900);
      const volta = (await n()) - a3;
      await pg.evaluate(() => window.__golaco.fecharMenu());
      await pg.waitForTimeout(500);
      const deNovo = await porSegundo(2000);
      // (a taxa da fechada depende da máquina — o SwiftShader carregado desenha 2–3 quadros/s —: a aberta ≤ 1/s E ≤ 30% dela, com
      // 1 quadro na janela sempre tolerado — no deploy do #676 a fechada veio 1,5/s e 30% dela dava menos de um quadro em 2 s: o
      // único quadro da aberta reprovou; a base, que desenhava aberta como fechada, continua reprovando)
      const parado = (v, ms) => v <= Math.min(1, Math.max(1000 / ms, 0.3 * fechada));
      const ok = fechada >= 1 && parado(aberta, 2000) && hora >= 1 && l1 < l0 - 3 && parado(depoisHora, 1000) && tam >= 1 && l2 > 8
        && parado(editor, 1000) && volta >= 1 && deNovo >= 0.5;
      P.p16.push({ ok, medido: `${rot}: fechada ${fechada.toFixed(1)}/s; aberta ${aberta.toFixed(1)}/s; o Horário ${hora} desenho(s), a luz ${l0.toFixed(0)} → ${l1.toFixed(0)}, depois ${depoisHora.toFixed(1)}/s; `
        + `o tamanho ${tam} desenho(s), a luz ${l2.toFixed(0)}; o editor ${editor.toFixed(1)}/s, a volta ${volta}; fechada de novo ${deNovo.toFixed(0)}/s` });
    } catch (e) { erros.push(`quadros ${rot}: ${e.stack ?? e}`); P.p16.push({ ok: false, medido: `${rot}: ${String(e.message ?? e).slice(0, 120)}` }); }
    finally { erros.push(...s.erros.map(x => `quadros ${rot}: ${x}`)); await s.navegador.close(); }
  }
}

// ------------------------------------------------------------------ as sessões
const t0 = Date.now();
if (!SO || SO === 'cel' || SO === 'toque') await sessaoControleToque();
if (!SO || SO === 'cel') await sessaoCelular();
if (!SO || SO === 'pc') await sessaoPC();
if (!SO || SO === 'tm') {
  const PED_L = { ...PED_A, id: 'pL', modo: 'livre', livre: { linha: [5, 5], goleiro: [true, true] } };
  const PED_P = { ...PED_A, id: 'pP', modo: 'penaltis' };
  await sessaoTM(PED_A, 'partida', ORDEM.tmPartida, [...CEL, [932, 430]], { rot: 'partida' });
  const PC_TM = [PC, [1024, 768], [1280, 1024], [1440, 900], [1280, 800], [800, 600]];
  await sessaoTM(PED_A, 'partida', ORDEM.tmPartida, PC_TM, { rot: 'partida PC', pc: true });
  await sessaoTM(PED_A, 'partida', ORDEM.tmFim, PC_TM, { rot: 'fim PC', pc: true, fim: true });
  // (a trava com o pedido travando a duração e a dificuldade: ajustesFixos — a linha à vista e travada; P11)
  await sessaoTM({ ...PED_B, partida: { ...PED_B.partida, ajustesFixos: true } }, 'partida', ORDEM.tmTrava, [[844, 390], [568, 320]], { rot: 'trava', trava: true });
  await sessaoTM(PED_L, 'livre', ORDEM.tmLivre, [[844, 390], [568, 320]], { rot: 'Livre' });
  await sessaoTM(PED_P, 'penaltis', ORDEM.tmPenaltis, [[844, 390], [568, 320]], { rot: 'Pênaltis' });
}
if (!SO || SO === 'online') await sessaoOnline();
if (!SO || SO === 'notas') await sessaoNotas();
if (!SO || SO === 'queda') await sessaoQueda();
if (!SO || SO === 'quadros') await sessaoQuadros();
if (!SO || SO === 'ajuda') await sessaoAjuda();
await srv.fechar();

// ------------------------------------------------------------------ as metas
console.log('');
const lista = (l, n = 8) => (l.length ? l.slice(0, n).join(' | ') + (l.length > n ? ` (+${l.length - n})` : '') : 'nenhum');
if (P.p1n) meta('P1 a lista à esquerda (uma coluna, na ordem do FC 24 por modo) e o cartão do time à direita; folgas ≥ 8 px, ≥ 2 px entre os botões, nada cortado nem fora da área segura',
  `${P.p1n} telas; problemas: ${lista(P.p1, 6)}`, 'nenhum', P.p1.length === 0);
if (P.p2n) meta('P2 sem rolar em todos os níveis × modos × telas (932, 915, 844, 667, 640, 568 com entalhe; 1280×720)', `${P.p2n} medidas; rolam: ${lista(P.p2)}`, 'nenhuma rola', P.p2.length === 0);
if (P.p3.length) meta('P3 o jogo à vista pelo print (luminância com a pausa ≥ 60% da sem ela; pixels com ≥ 25/255)', P.p3.map(x => `${x.tela} ${(x.f * 100).toFixed(1)}% (≥ ${Math.round(x.meta * 100)})`).join('; '), '≥ 40% PC, 25% 844, 17% 667/640, 14% 568', P.p3.every(x => x.ok));
if (P.p3b.length) meta('P3b (item 95) a câmera de bastidores no fundo da pausa: o close do controlado inteiro na tela (≥ 45% da altura), na janela entre a lista e o cartão; ao fechar, a TV por corte; no online, a TV',
  P.p3b.map(x => `${x.ok ? '' : 'FALHA '}${x.medido}`).join(' | '), 'todas', P.p3b.every(x => x.ok));
if (P.p4.length) meta('P4 o campinho do meu time (fichas, ordem, nomes, marcas, o editor pelo cartão, por modo)', P.p4.map(x => `${x.ok ? 'ok' : 'FALHA'} ${x.nome}: ${x.medido}`).join(' | '), 'todos ok', P.p4.every(x => x.ok));
if (P.p5.length) meta('P5 teclado: ↓/↑ andam, Esc volta um nível (o foco no item que abriu) e depois fecha, Tab preso, fundo inert', P.p5.map(x => x.medido).join(' | '), 'tudo certo', P.p5.every(x => x.ok));
if (P.p6n) meta('P6 alvos ≥ 44 × 32 px no celular (28 em 568×320) e altura ≥ 32 no PC; 44 × 44 nas Opções de 844×390 e em todo nível de 932×430 e 915×412 (item 99)', `${P.p6n} medidas; pequenos: ${lista(P.p6, 6)}`, 'nenhum', P.p6.length === 0);
if (P.p7.length) meta('P7 leitor de tela: "Pausa: …", grupos das Opções com nome, o cartão como região com resumo, Estatísticas em tabela', P.p7.map(x => x.medido).join(' | '), 'tudo certo', P.p7.every(x => x.ok));
if (P.p8.length) meta('P8 a cara do TM sem ?tm (a TM Cond 600/800 carregada nos itens, barra #22c55e, contraste ≥ 4,5:1 e ≥ 3:1)', P.p8.map(x => x.medido).join(' | '), 'tudo certo', P.p8.every(x => x.ok));
if (P.p12.length) meta('P12 nomes cortados ("…") no campinho (PC 0; 844 0; 667 ≤ 1; 568 ≤ 5)', P.p12.map(x => `${x.ok ? '' : 'FALHA '}${x.medido}`).join(' | '), 'nos limites', P.p12.every(x => x.ok));
if (P.p13.length) meta('P13 PC 1920×1010: a letra mínima dos submenus (rótulos ≥ 14, títulos ≥ 20, valores ≥ 20)', P.p13.map(x => `${x.ok ? '' : 'FALHA '}${x.medido}`).join(' | '), 'todas', P.p13.every(x => x.ok));
if (P.p19.length) meta('P19 o Ⓐ do controle 200 ms depois de um toque que agiu (o ≡) aperta o botão em foco (item 140; e 700 ms depois, o de controle)', P.p19.map(x => `${x.ok ? '' : 'FALHA '}${x.medido}`).join(' | ') + (P.p19fora ? ` (${P.p19fora} Ⓐ de 200 ms caíram fora da janela de 450 ms — a página ocupada — e o toque se repetiu)` : ''), 'a pausa fecha e o continuar chega nos dois', P.p19.every(x => x.ok));
if (P.p9.length) meta('P9 o toque: o X no lugar do ≡ fecha e não reabre; tocar no jogo fecha; a faixa vazia não', P.p9.map(x => `${x.ok ? 'ok' : 'FALHA'} ${x.nome}: ${x.medido}`).join(' | '), 'tudo certo', P.p9.every(x => x.ok));
if (P.p10custo.length || P.p10.length) {
  const custo = (meio, nome) => P.p10custo.find(x => x.meio === meio && x.nome === nome)?.n ?? null;
  const v = { tq: custo('toque', 'Voltar ao jogo'), te: custo('teclado', 'Voltar ao jogo'), co: custo('controle', 'Voltar ao jogo') };
  const e = { tq: custo('toque', 'Editar time'), te: custo('teclado', 'Editar time'), co: custo('controle', 'Editar time') };
  const okCusto = (SO && SO !== 'cel' ? true : v.tq != null && v.tq <= 2 && e.tq != null && e.tq <= 2) && (SO && SO !== 'pc' ? true : v.te != null && v.te <= 2 && v.co != null && v.co <= 2 && e.te != null && e.te <= 3 && e.co != null && e.co <= 3);
  meta('P10 todo comando pelos 3 meios (toque; teclado só com setas + Enter; controle pelas ações menu-*) chega ao comando(); Voltar ao jogo ≤ 2, Editar time ≤ 2 toques e ≤ 3 teclas/apertos',
    `falhas: ${lista(P.p10, 6)}; Voltar ao jogo ${v.tq}/${v.te}/${v.co}, Editar time ${e.tq}/${e.te}/${e.co} (toque/teclado/controle)`, 'nenhuma falha; custos no limite', P.p10.length === 0 && okCusto);
  const nomes = [...new Set(P.p10custo.map(x => x.nome))];
  console.log('          custos (toques / teclas / apertos do controle, a partir do jogo):');
  for (const n of nomes) console.log(`            ${n}: ${custo('toque', n) ?? '-'} / ${custo('teclado', n) ?? '-'} / ${custo('controle', n) ?? '-'}`);
}
if (P.p17.length) meta('P17 (item 94) a "Ajuda e controles" como um nível da pausa: nada rola fora da lista, 3 abas e 1 painel, a aba do meio em uso, a lista que rola pelas setas e pelo controle com o foco à vista, Esc um nível',
  P.p17.map(x => `${x.ok ? '' : 'FALHA '}${x.medido}`).join(' | '), 'tudo certo', P.p17.every(x => x.ok));
if (P.p16.length) meta('P16 (item 96) o 3D parado com a pausa aberta: ≤ 1 desenho/s aberta e com o editor; desenha na mudança (o Horário, o tamanho, a volta do editor) e volta a andar fechada',
  P.p16.map(x => `${x.ok ? '' : 'FALHA '}${x.medido}`).join(' | '), 'aberta ≤ 1/s e ≤ 30% da fechada (1 quadro na janela tolerado); ≥ 1 desenho em cada mudança; fechada de novo ≥ 0,5/s', P.p16.every(x => x.ok));
if (P.p15.length) meta('P15 a linha da queda automática da qualidade (item 45, C12): à vista nas Opções (também no celular), uma linha inteira no celular, sem rolar',
  P.p15.map(x => `${x.ok ? '' : 'FALHA '}${x.medido}`).join(' | '), 'todas', P.p15.every(x => x.ok));
if (P.p11n) meta('P11 a linha "Duração | Dificuldade" (item 33): à vista onde vale, escondida no resto; os rótulos inteiros; no celular a altura do nível igual',
  `${P.p11n} medidas; problemas: ${lista(P.p11, 6)}`, 'nenhum', P.p11.length === 0);
if (P.p18.length || P.p18f.length) meta('P18 a pausa combinada do online com a pausa aberta (item 98): o aviso dela sai; os segundos (m:ss) no título da faixa no celular e na linha dos comandos no PC, sem cortar o título nem encostar na pílula; "Continuar a partida" no lugar de "Pausar a partida", cabendo com o foco (9 telas, com as 16:10 e a 5:4)',
  `${P.p18.join(' · ')}${P.p18f.length ? ` — FALHAS: ${lista(P.p18f, 6)}` : ''}`, '9 telas, nenhuma falha', P.p18f.length === 0 && P.p18.length === 9);
if (P.s1.length) meta('S1 o mundo parado com a pausa aberta (0/60 passos; 10/10 fechada); no online o jogo anda', P.s1.join('; '), '0/10 fora do online', !P.s1.some(x => x.startsWith('FALHA')));
if (P.s5n) meta('S5 a menor letra da pausa ≥ 11 px (o campinho ≥ 10 em 568×320, ≥ 11 a partir de 640)', `${P.s5n} medidas; abaixo: ${lista(P.s5)}`, 'nenhuma', P.s5.length === 0);
meta('S2 0 erros no console', erros.length ? erros.slice(0, 4).join(' | ') : '0', '0', erros.length === 0);
console.log(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s; raiz ${RAIZ})`);
const ok = res.every(r => r.ok);
console.log(ok ? 'teste-pausa-tela: PASSOU' : 'teste-pausa-tela: REPROVOU');
process.exit(ok ? 0 : 1);
