import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { TEXTOS, LINGUAS } from '../shared/i18n.js'; import { limpaConfig, codificar, decodificar, limpaVisual, MAPAS, FUNCOES, LISTA_FUNCOES, SABOTAGENS, MINIJOGOS, MODOS, CONFIG } from '../shared/config.js';
import { mapa } from '../shared/maps/index.js'; import { Nav } from '../shared/nav.js'; import { ofensivo, limpaTexto, limpaNome } from '../server/filtro.js'; import { nivelDe } from '../shared/progresso.js'; import { criarRng } from '../shared/rng.js'; import { RAPIDO } from '../shared/chatrapido.js';
const JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/js');
test('traduções: toda chave tem os 3 idiomas e as mesmas variáveis', () => {
  const v = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  for (const [k, l] of TEXTOS) { assert.equal(l.length, LINGUAS.length, k); for (const s of l) { assert.ok(s.trim(), k); assert.equal(v(s), v(l[0]), k); } }
});
test('traduções: toda chave usada no cliente existe', () => {
  const falta = new Set(), q = (k) => { if (!TEXTOS.has(k)) falta.add(k); };
  for (const a of fs.readdirSync(JS)) { const s = fs.readFileSync(path.join(JS, a), 'utf8'); for (const m of s.matchAll(/\bt\('(\w+[^_\W])'(?=[,)])/g)) q(m[1]); for (const m of s.matchAll(/\bt\([^()]*\? '(\w+)' : '(\w+)'/g)) for (const x of [m[1], m[2]]) if (!x.endsWith('_')) q(x); }
  for (const f of LISTA_FUNCOES) { q('f_' + f); q('fd_' + f); } for (const k of Object.keys(SABOTAGENS)) { q('sb_' + k); q('sa_' + k); } for (const m of MODOS) { q('modo_' + m); q('md_' + m); } for (const k of Object.keys(CONFIG)) q('c_' + k);
  for (const id of MAPAS) { q('mapa_' + id); for (const s of mapa(id).salas) q('s_' + s.id); for (const x of mapa(id).tarefas) q('t_' + x.id); } for (const [c, l] of Object.entries(RAPIDO)) { q('cr_' + c); for (const [k] of l) q(k); }
  for (const k of ['cor', 'pele', 'cabelo', 'corCabelo', 'chapeu', 'rosto', 'roupa', 'mochila', 'calcado']) q(k + 'R'); for (const k of ['encontrar', 'criarSala', 'porCodigo', 'treino']) q('d_' + k); for (const k of ['musica', 'efeitos', 'ambiente', 'daltonico', 'menosMov', 'menosFlash', 'minSimples', 'ql_auto', 'ql_alta', 'ql_baixa', 'um_ino', 'um_inf', 'obj_ino', 'obj_inf', 'eq_ino', 'eq_inf', 'proteger', 'rastrear', 'imitar', 'bloquear', 'revelar', 'vitais', 'ocupacao', 'cameras', 'duracao', 'chance', 'maximo', 'recarga', 'usos', 'tarefasNec', 'm_ofensa', 'm_trapaca', 'm_nome', 'm_spam', 'm_outro', 'faixa_menor', 'faixa_13', 'faixa_18', 'mk_0', 'mk_1', 'mk_2', 'mk_3', 'gr_geral', 'gr_jogador', 'gr_reuniao', 'gr_tarefa', 'gr_sabotagem', 'gr_funcoes']) q(k);
  for (const k of ['jogadas', 'vitorias', 'derrotas', 'aprov', 'horas', 'inocente', 'infiltrado', 'tarefas', 'eliminacoes', 'eliminado', 'sabotagens', 'consertos', 'habilidades', 'votosCertos', 'votosErrados', 'pulos', 'reunioes', 'reportes', 'maiorSeq']) q('st_' + k);
  // chaves que o motor e o servidor mandam por aviso, erro e etapa
  const srv = ['../shared/game.js', '../server/index.js', '../server/salas.js', '../server/contas.js'].map((f) => fs.readFileSync(path.join(JS, '../../client', f), 'utf8')).join('\n'); for (const m of srv.matchAll(/t: 'aviso', k: '(\w+)'/g)) q('a_' + m[1]); for (const m of srv.matchAll(/'(e_\w+)'/g)) q(m[1]); for (const m of srv.matchAll(/etapa\('(\w+)'/g)) q('et_' + m[1]); for (const m of srv.matchAll(/termina\([^)]*?'(\w+)'\)/g)) q('fm_' + m[1]);
  assert.deepEqual([...falta], []);
});
test('configuração: valores absurdos são corrigidos e o código de regras vai e volta', () => {
  const c = limpaConfig({ jogadores: 999, infiltrados: -3, velocidade: 'x', mapa: '../etc', modo: 'hack', funcoes: { juiz: { on: true, tarefas: 1e9 } }, __proto__: { a: 1 } }); assert.ok(c.jogadores <= 20 && c.infiltrados >= 1); assert.ok(MAPAS.includes(c.mapa) && MODOS.includes(c.modo)); assert.ok(c.funcoes.juiz.tarefas <= 20);
  assert.deepEqual(decodificar(codificar(c)), c); assert.ok(!decodificar('INF1.xxxx')); assert.ok(!decodificar(''));
});
test('aparência: índices fora da lista não passam', () => { const v = limpaVisual({ cor: 9999, chapeu: -1, roupa: '<b>', extra: 1 }); assert.ok(v.cor < 30 && v.chapeu >= 0 && Number.isInteger(v.roupa) && !('extra' in v)); });
test('mapas: tudo é alcançável a pé e todo minijogo existe', () => {
  for (const id of MAPAS) { const m = mapa(id), n = new Nav(m), P = [...m.tarefas.flatMap((x) => x.passos.map((p) => [x.id, p[1], p[2], 1.7])), ...Object.entries(m.paineis).map(([k, v]) => [k, ...v, 1.7]), ...Object.entries(m.reparos).flatMap(([k, l]) => l.map((p) => [k, ...p, 1.7])), ...m.dutos.flat().map((p) => ['duto', ...p, 0.9]), ...m.teleportes.map((p) => ['tele', ...p, 1.7]), ['botao', ...m.botao, 2.4]];
    for (const [k, x, y, r] of P) { const f = n.caminho(...m.inicio, x, y).at(-1) || m.inicio; assert.ok(Math.hypot(f[0] - x, f[1] - y) <= r, `${id} ${k} a ${Math.hypot(f[0] - x, f[1] - y).toFixed(2)}`); }
    for (const x of m.tarefas) for (const p of x.passos) assert.ok(MINIJOGOS[p[0]] !== undefined, p[0]); assert.equal(m.tarefas.length, 16); }
});
test('25 funções, nenhuma neutra', () => { assert.equal(LISTA_FUNCOES.length, 25); for (const f of LISTA_FUNCOES) assert.ok(['ino', 'inf', 'ambas'].includes(FUNCOES[f].eq)); });
test('filtro: segura ofensa e dado pessoal, sem travar conversa normal', () => {
  for (const s of ['caralho', 'c a r a l h o', 'fuuuck you', 'm1erda'.replace('1', 'i'), 'P0rra', 'filho da puta']) assert.ok(ofensivo(s), s); for (const s of ['vi o corpo na cozinha', 'foi enviado por razão nenhuma', 'computador', 'eu acho que é o vermelho', 'não fui eu', 'class pass', 'sus na sala']) assert.ok(!ofensivo(s), s);
  assert.ok(!limpaTexto('me chama 11 98765-4321').includes('98765')); assert.ok(!limpaTexto('entra em https://golpe.com/x').includes('golpe')); assert.equal(limpaNome('Admin'), null); assert.equal(limpaNome('<b>Zé</b>'), 'bZéb');
});
test('nível sobe com a experiência e o gerador é repetível', () => { let a = 0; for (let x = 0; x < 50000; x += 500) { const n = nivelDe(x).n; assert.ok(n >= a); a = n; } const p = criarRng(7), q = criarRng(7); for (let i = 0; i < 20; i++) assert.equal(p(), q()); });
