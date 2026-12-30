// Catálogos do jogo: funções, sabotagens, modos e configurações da sala (com os limites que o servidor cobra).
import { mapa, MAPAS } from './maps/index.js';
export { MAPAS };
export const VERSAO = '0.1.0';
export const BASE = { vel: 4.3, visao: 7.5, alcanceUsar: 1.7, alcanceReportar: 3.2, alcanceMatar: [1.4, 2.0, 2.8] };

// tipo: nenhuma | passiva | si | perto (jogador ao alcance) | lista (escolhe na lista) | corpo | painel | reuniao | duto
// morto: só atua depois de eliminado.
export const FUNCOES = {
  tripulante: { eq: 'ino', tipo: 'nenhuma' },
  cientista: { eq: 'ino', tipo: 'painel', dur: 8, rec: 20 },
  engenheiro: { eq: 'ino', tipo: 'duto', dur: 12, rec: 20 },
  anjo: { eq: 'ino', tipo: 'lista', morto: true, dur: 10, rec: 35 },
  rastreador: { eq: 'ino', tipo: 'lista', dur: 12, rec: 30 },
  barulhento: { eq: 'ino', tipo: 'passiva', dur: 6 },
  detetive: { eq: 'ino', tipo: 'corpo', rec: 10 },
  influenciador: { eq: 'ino', tipo: 'lista', morto: true, usos: 3, rec: 5 },
  juiz: { eq: 'ino', tipo: 'reuniao', usos: 1, extra: { tarefas: 3 } },
  medico: { eq: 'ino', tipo: 'perto', dur: 15, rec: 30 },
  seguranca: { eq: 'ino', tipo: 'painel', dur: 12, rec: 20 },
  prefeito: { eq: 'ino', tipo: 'reuniao', usos: 1 },
  revelador: { eq: 'ino', tipo: 'perto', usos: 1, rec: 0 },
  analista: { eq: 'ino', tipo: 'si', usos: 2, rec: 40 },
  impostor: { eq: 'inf', tipo: 'nenhuma' },
  metamorfo: { eq: 'inf', tipo: 'lista', dur: 15, rec: 30 },
  fantasma: { eq: 'inf', tipo: 'si', dur: 8, rec: 30 },
  vibora: { eq: 'inf', tipo: 'passiva', dur: 12 },
  ilusionista: { eq: 'inf', tipo: 'si', dur: 10, rec: 30 },
  hacker: { eq: 'inf', tipo: 'lista', dur: 35, rec: 45 },
  teletransportador: { eq: 'inf', tipo: 'ponto', rec: 20 },
  camuflador: { eq: 'inf', tipo: 'si', dur: 10, rec: 35 },
  cronomante: { eq: 'inf', tipo: 'si', rec: 45 },
  distorcedor: { eq: 'inf', tipo: 'si', dur: 10, rec: 40 },
  copiador: { eq: 'ambas', tipo: 'copiar', usos: 1 },
};
export const LISTA_FUNCOES = Object.keys(FUNCOES);
export const SEM_HABILIDADE = ['tripulante', 'impostor', 'copiador'];
export const SIMBOLOS = ['casa', 'agua', 'raio', 'olho', 'correr', 'relogio', 'planta', 'maquina', 'porta', 'dupla', 'alerta', 'paz'];

// fim: 'reparo' (alguém conserta), 'tempo' (acaba sozinha); critica = contagem que dá a vitória aos infiltrados.
export const SABOTAGENS = {
  luz: { fim: 'reparo' }, com: { fim: 'reparo' }, portas: { fim: 'tempo', dur: 10 }, monitor: { fim: 'tempo', dur: 25 },
  critica: { fim: 'reparo', dur: 45, critica: true }, mapa: { fim: 'tempo', dur: 25 }, sobrecarga: { fim: 'tempo', dur: 20 },
  alarme: { fim: 'tempo', dur: 10 }, interferencia: { fim: 'tempo', dur: 25 },
  energia: { fim: 'reparo', mapa: 'condominio' }, oxigenio: { fim: 'reparo', dur: 50, critica: true, mapa: 'estacao' },
};
export const SAB_UNIVERSAIS = ['luz', 'com', 'portas', 'monitor', 'critica', 'mapa', 'sobrecarga', 'alarme', 'interferencia'];

export const MODOS = ['classico', 'esconde', 'infeccao', 'blackout', 'misterio', 'aleatorio'];
export const SEM_REUNIAO = ['esconde', 'infeccao'];

// tempo mínimo (s) de cada minijogo: o servidor recusa conclusões mais rápidas que isto.
export const MINIJOGOS = { fios: 2, separar: 2.5, limpar: 4, encher: 2.5, ponteiro: 1.5, senha: 2, cartao: 1, transferir: 5, logica: 3, quebra: 3, diferencas: 3, alinhar: 1.5, sequencia: 5, escanear: 7, coop: 0, luz: 1.5, com: 1.5, critica: 2.5, tema: 2.5 };

const n = (min, max, passo, pad, gr) => ({ t: 'n', min, max, passo, pad, gr });
const b = (pad, gr) => ({ t: 'b', pad, gr });
const e = (ops, pad, gr) => ({ t: 'e', ops, pad, gr });
export const CONFIG = {
  modo: e(MODOS, 'classico', 'geral'), mapa: e(MAPAS, 'condominio', 'geral'), jogadores: n(4, 20, 1, 12, 'geral'), infiltrados: n(1, 5, 1, 1, 'geral'),
  duracaoMax: n(0, 60, 5, 0, 'geral'), rotacao: b(false, 'geral'), espectadores: b(true, 'geral'), inicioAuto: b(false, 'geral'), inatividade: b(true, 'geral'),
  velocidade: n(0.5, 3, 0.25, 1, 'jogador'), visaoIno: n(0.25, 5, 0.25, 1, 'jogador'), visaoInf: n(0.25, 5, 0.25, 1.5, 'jogador'),
  recargaMatar: n(10, 60, 2.5, 25, 'jogador'), distanciaMatar: e([0, 1, 2], 1, 'jogador'), noturno: b(false, 'jogador'),
  reunioes: n(0, 5, 1, 1, 'reuniao'), esperaReuniao: n(0, 60, 5, 15, 'reuniao'), discussao: n(0, 180, 5, 15, 'reuniao'), votacao: n(15, 180, 5, 60, 'reuniao'),
  confirmaExpulsao: b(true, 'reuniao'), confirmaEquipe: b(true, 'reuniao'), confirmaFuncao: b(false, 'reuniao'), votosAnonimos: b(false, 'reuniao'), votosEditaveis: b(true, 'reuniao'),
  podePular: b(true, 'reuniao'), segundoTurno: b(false, 'reuniao'), maioria: e(['simples', 'absoluta'], 'simples', 'reuniao'), defesa: b(false, 'reuniao'), tempoDefesa: n(10, 60, 5, 15, 'reuniao'),
  tarefas: n(1, 30, 1, 5, 'tarefa'), dificuldade: e([1, 2, 3], 2, 'tarefa'), tarefasVisuais: b(true, 'tarefa'), barra: e(['instante', 'reunioes', 'oculta'], 'instante', 'tarefa'), tarefasMortos: b(true, 'tarefa'), chatMortos: b(true, 'tarefa'),
  sabRecarga: n(10, 60, 5, 25, 'sabotagem'), sabDificuldade: e([1, 2, 3], 1, 'sabotagem'), sabParticipantes: n(1, 2, 1, 1, 'sabotagem'), sabSimultaneas: b(false, 'sabotagem'), sabMortos: b(false, 'sabotagem'),
  repetirFuncoes: b(false, 'funcoes'), balancear: b(true, 'funcoes'),
};
export function limpaConfig(c = {}, antes) {
  const r = {};
  for (const [k, d] of Object.entries(CONFIG)) {
    let v = c[k] ?? antes?.[k] ?? d.pad;
    if (d.t === 'b') v = v === true;
    else if (d.t === 'e') v = d.ops.includes(v) ? v : d.pad;
    else { v = Number(v); v = Number.isFinite(v) ? Math.min(d.max, Math.max(d.min, Math.round(v / d.passo) * d.passo)) : d.pad; v = +v.toFixed(2); }
    r[k] = v;
  }
  r.funcoes = {};
  for (const f of LISTA_FUNCOES) {
    if (f === 'tripulante' || f === 'impostor') continue;
    const d = FUNCOES[f], x = c.funcoes?.[f] ?? antes?.funcoes?.[f] ?? {};
    const lim = (v, a, z, p) => { v = Number(v); return Number.isFinite(v) ? Math.min(z, Math.max(a, Math.round(v))) : p; };
    r.funcoes[f] = { on: x.on !== false, ch: lim(x.ch, 0, 100, 50), max: lim(x.max, 1, 5, 1) };
    if (d.dur) r.funcoes[f].dur = lim(x.dur, 3, 60, d.dur);
    if (d.rec) r.funcoes[f].rec = lim(x.rec, 5, 90, d.rec);
    if (d.usos && f !== 'copiador' && f !== 'prefeito' && f !== 'juiz' && f !== 'revelador') r.funcoes[f].usos = lim(x.usos, 1, 5, d.usos);
    if (d.extra) r.funcoes[f].tarefas = lim(x.tarefas, 0, 10, d.extra.tarefas);
  }
  r.sabotagens = {};
  for (const s of Object.keys(SABOTAGENS)) {
    const x = c.sabotagens?.[s] ?? antes?.sabotagens?.[s] ?? {};
    r.sabotagens[s] = { on: x.on !== false };
    if (SABOTAGENS[s].dur) r.sabotagens[s].dur = Math.min(90, Math.max(5, Math.round(Number(x.dur)) || SABOTAGENS[s].dur));
  }
  return r;
}
// Código de compartilhamento: só o que difere do padrão, em base64.
export function codificar(c) {
  const p = limpaConfig(), d = {};
  for (const k of Object.keys(p)) if (JSON.stringify(p[k]) !== JSON.stringify(c[k])) d[k] = c[k];
  return 'INF1.' + btoa(JSON.stringify(d)).replace(/=+$/, '');
}
export function decodificar(s) {
  const m = /^INF1\.([A-Za-z0-9+/]+)$/.exec(String(s).trim());
  if (!m || m[1].length > 6000) return null;
  try { return limpaConfig(JSON.parse(atob(m[1]))); } catch { return null; }
}
// Avisos de combinação impossível (o anfitrião vê; o servidor corrige o que for obrigatório na distribuição).
export function avisosConfig(c, jogadores) {
  const a = [];
  if (c.infiltrados >= jogadores / 2) a.push('av_infiltrados');
  if (c.tarefas > mapa(c.mapa).tarefas.length) a.push('av_tarefas');
  const certas = Object.entries(c.funcoes).filter(([f, x]) => x.on && x.ch === 100 && FUNCOES[f].eq === 'inf').length;
  if (certas > c.infiltrados) a.push('av_funcoesInf');
  if (c.votosEditaveis === false && c.votacao < 20) a.push('av_votacao');
  return a;
}

export const CORES = ['#e23b3b', '#3b6fe2', '#2fa84f', '#f2c230', '#e88a1f', '#8b4fd0', '#ec6fae', '#29b7c7', '#7a4a2b', '#f4f1ea', '#33363f', '#9ad13b', '#0f6e6e', '#a3123d', '#1d2f6f', '#c9a27a', '#ff7b66', '#6f7f8f', '#b8e0ff', '#d9b3ff', '#5b7a1f', '#ffd9a0', '#c21fa0', '#00e0a4', '#8c1c13', '#4e2a84', '#b5b8c0', '#e5e84f', '#144d2a', '#f59fc0'];
export const PELES = ['#f7d7bf', '#e9b98f', '#cf9466', '#a86b42', '#7b4a2c', '#4f2f1d'];
export const VISUAL = { cabelo: 8, chapeu: 11, rosto: 8, roupa: 6, mochila: 6, calcado: 4 };
// o que falta é sorteado dentro do estilo oficial (capuz, boné, gorro, óculos de proteção, fones); cartola, coroa e asas só por escolha
const ESTILO = { chapeu: [1, 1, 2, 3, 3, 4, 4, 5, 5, 0], rosto: [0, 0, 0, 0, 3, 7], roupa: [0, 0, 0, 1, 2, 4], mochila: [0, 0, 1, 1], calcado: [0, 1, 2, 3] };
export const OFICIAL = { cor: 0, pele: 0, corCabelo: 0, cabelo: 1, chapeu: 1, rosto: 0, roupa: 0, mochila: 1, calcado: 0 };
export function limpaVisual(v = {}, r = Math.random) {
  const k = (x, m) => (Number.isInteger(x) && x >= 0 && x < m ? x : Math.floor(r() * m));
  const o = { cor: k(v.cor, CORES.length), pele: k(v.pele, PELES.length), corCabelo: k(v.corCabelo, 8) };
  for (const [p, m] of Object.entries(VISUAL)) o[p] = Number.isInteger(v[p]) && v[p] >= 0 && v[p] < m ? v[p] : ESTILO[p] ? ESTILO[p][Math.floor(r() * ESTILO[p].length)] : k(null, m);
  return o;
}
