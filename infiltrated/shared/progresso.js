// Progressão: XP, níveis (1 a 100), IC e estatísticas. O servidor calcula; o cliente só mostra.
export const XP = { partida: 100, vitoria: 150, tarefa: 10, conserto: 25, habilidade: 20 };
export const IC = { partida: 25, vitoria: 25, nivel: 100 };
export const xpDoNivel = (n) => 200 + (n - 1) * 25; // quanto falta do nível n para o n+1
export function nivelDe(xp) { let n = 1; while (n < 100 && xp >= xpDoNivel(n)) { xp -= xpDoNivel(n); n++; } return { n, xp, falta: n < 100 ? xpDoNivel(n) : 0 }; }
export const zerado = () => ({ jogadas: 0, vitorias: 0, seg: 0, inocente: [0, 0], infiltrado: [0, 0], tarefas: 0, eliminacoes: 0, eliminado: 0, sabotagens: 0, consertos: 0, habilidades: 0, votosCertos: 0, votosErrados: 0, pulos: 0, reunioes: 0, reportes: 0, seq: 0, maiorSeq: 0, funcoes: {}, mapas: {}, modos: {} });
export function ganho(j) {
  const e = j.est;
  return { xp: XP.partida + (j.venceu ? XP.vitoria : 0) + j.tarefas * (j.equipe === 'ino' ? XP.tarefa : 0) + Math.min(6, e.consertos) * XP.conserto + Math.min(6, e.hab) * XP.habilidade, ic: IC.partida + (j.venceu ? IC.vitoria : 0) };
}
export function aplica(conta, fim, j) {
  const s = (conta.est = { ...zerado(), ...conta.est }), e = j.est, v = j.venceu ? 1 : 0, g = ganho(j);
  s.jogadas++; s.vitorias += v; s.seg += fim.dur; const q = j.equipe === 'inf' ? s.infiltrado : s.inocente; q[0]++; q[1] += v;
  if (j.equipe === 'ino') s.tarefas += j.tarefas;
  s.eliminacoes += e.mortes; if (!j.vivo) s.eliminado++; s.sabotagens += e.sab; s.consertos += e.consertos; s.habilidades += e.hab; s.votosCertos += e.votosCertos; s.votosErrados += e.votosErrados; s.pulos += e.pulos; s.reunioes += e.reunioes; s.reportes += e.reportes;
  s.seq = v ? s.seq + 1 : 0; s.maiorSeq = Math.max(s.maiorSeq, s.seq);
  for (const [o, k] of [[s.funcoes, j.funcao], [s.mapas, fim.mapa], [s.modos, fim.modo]]) { o[k] ||= [0, 0]; o[k][0]++; o[k][1] += v; }
  const antes = nivelDe(conta.xp || 0).n; conta.xp = (conta.xp || 0) + g.xp; const nivel = nivelDe(conta.xp).n;
  g.ic += (nivel - antes) * IC.nivel; conta.ic = (conta.ic || 0) + g.ic;
  return { ...g, nivel, subiu: nivel - antes };
}
