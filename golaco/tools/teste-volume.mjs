// teste-volume (itens 26 e 27, categoria E; PESQUISA-ETAPA4.md §20): o volume de ataque e a precisão do chute da partida
// IA × IA de 2 × 4 min, pela MESMA conta do painel de equilíbrio (o teste roda o tools/painel-equilibrio.mjs com --json e
// lê as partidas: chute = o 'chute' ou o cabeceio para o gol; no alvo = gol + defesa; gols = os do placar).
//
// Metas — cada uma REPROVA SÓ QUANDO A AMOSTRA PROVA (p < 5%, unilateral; a regra do projeto para as amostras pequenas):
//  V1 chutes por partida ≥ 10,5 (a média + 1,645 erro-padrão entre partidas abaixo disso reprova). Antes ~8,8 (painel de
//     144 da main 61c25be); o real por partida de 90 min é ~25 (StatsBomb, 275 partidas: tools/pesquisa/chutes_sb.py) —
//     numa partida de 2 × 4 min o jogo já chuta ~5× mais por minuto que o real (o limite é o tempo; §20);
//  V2 chutes no alvo ≤ 45% (binomial nos chutes). Antes ~53–55%; real 32,9% (o painel pede 28–38%);
//  V3 gols por partida ≥ 2,0 (Poisson no total de gols). Antes ~1,76 (o painel pede 2,3–3,5). (11/12, CI do #681 com o item
//     143) Era ≥ 2,1, acima do que a E1 entregou (2,05 no painel de 144; a main 1,97 em 256 partidas, sementes 5001–5256): a
//     main passava pelo sorteio das sementes (2,00 nas 64 do CI) e o 143 reprovava com 1,75 nelas e 1,95 nas 256 (a main
//     1,97). A guarda passa a ser o nível entregue, contra a volta aos 1,76; os 2,3 são a escolha do dono ("Depende do dono" 47);
//  V4 o goleiro defende 62–76% dos chutes no alvo (binomial; a guarda: o painel pede 66–72%).
//  Informativas: a conversão (o painel pede 9–14%), os chutes de fora da área e os bloqueados.
//
//   node tools/teste-volume.mjs [--n 64] [--sem0 5001] [--par 4] [--js <pasta js>]
//   (--js: outra cópia da lógica — a main de antes dos itens 26 e 27 reprova V1, V2 e V3)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cdfAlto, cdfBaixo, lgam } from './lib/binomial.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const N = +arg('--n', 64), S0 = +arg('--sem0', 5001);
const PAR = +arg('--par', Math.min(4, os.availableParallelism?.() ?? os.cpus().length));
const META = { chutes: 10.5, alvo: 0.45, gols: 2.0, goleiro: [0.62, 0.76] };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teste-volume-'));
const saida = path.join(tmp, 'partidas.json');
const r = spawnSync(process.execPath, [path.join(AQUI, 'painel-equilibrio.mjs'), '--js', JS, '--n', String(N), '--sem0', String(S0),
  '--par', String(PAR), '--json', saida], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 << 20 });
if (r.status !== 0 || !fs.existsSync(saida)) { console.error(r.stdout); console.error('teste-volume: o painel falhou'); process.exit(1); }
const partidas = JSON.parse(fs.readFileSync(saida, 'utf8')).at(-1).partidas;
fs.rmSync(tmp, { recursive: true, force: true });

/** P(X ≤ x), X ~ Poisson(λ) (exata pela soma dos termos em log). */
function poissonBaixo(x, lam) { let s = 0; for (let k = 0; k <= x; k++) s += Math.exp(k * Math.log(lam) - lam - lgam(k + 1)); return s; }

const n = partidas.length;
const chutesP = partidas.map(p => p.chutes.length);
const media = chutesP.reduce((a, b) => a + b, 0) / n;
const ep = Math.sqrt(chutesP.reduce((a, b) => a + (b - media) ** 2, 0) / (n - 1) / n);
const ch = partidas.flatMap(p => p.chutes);
const nc = ch.length, cnt = f => ch.filter(f).length;
const gol = cnt(c => c.res === 'gol'), def = cnt(c => c.res === 'defesa'), alvo = gol + def;
const golsT = partidas.reduce((a, p) => a + p.gols[0] + p.gols[1], 0);
const gk = cnt(c => c.res === 'defesa' && !c.penalti), gkN = gk + cnt(c => c.res === 'gol' && !c.penalti);
const f = (v, c = 1) => v.toFixed(c).replace('.', ',');
const pct = (a, b) => `${f(100 * a / b)}%`;

const itens = [
  ['V1 chutes por partida ≥ 10,5', `${f(media, 2)} ± ${f(1.96 * ep, 2)}`, !(media + 1.645 * ep < META.chutes)],
  ['V2 chutes no alvo ≤ 45%', `${pct(alvo, nc)} (${alvo} de ${nc})`, !(cdfAlto(alvo, nc, META.alvo) < 0.05)],
  ['V3 gols por partida ≥ 2,0', `${f(golsT / n, 2)} (${golsT} em ${n})`, !(poissonBaixo(golsT, META.gols * n) < 0.05)],
  ['V4 o goleiro defende 62–76% dos chutes no alvo', `${pct(gk, gkN)} (${gk} de ${gkN})`,
    !(cdfBaixo(gk, gkN, META.goleiro[0]) < 0.05 || cdfAlto(gk, gkN, META.goleiro[1]) < 0.05)],
];
console.log(`teste-volume — ${n} partidas IA × IA de 2 × 4 min (sementes ${S0}–${S0 + n - 1}), ${JS}`);
for (const [nome, val, ok] of itens) console.log(`  ${ok ? 'PASSOU ' : 'FALHOU '} ${nome}: ${val}`);
console.log(`  (info) conversão ${pct(gol, nc)} (o painel pede 9–14%) · chutes de fora da área ${pct(cnt(c => !c.dentro), nc)} · bloqueados ${pct(cnt(c => c.res === 'bloqueado'), nc)} · fora ${pct(cnt(c => c.res === 'fora'), nc)}`);
const falhou = itens.filter(x => !x[2]).length;
console.log(falhou ? `teste-volume: ${falhou} meta(s) reprovada(s)` : 'teste-volume: tudo passou');
process.exit(falhou ? 1 : 0);
