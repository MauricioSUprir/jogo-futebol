// Chat rápido: o que viaja é a chave da frase e os argumentos; cada um lê no próprio idioma.
// arg: j = jogador, l = local (sala do mapa), f = função, t = tarefa genérica
export const RAPIDO = {
  acusacao: [['q_acho', 'j'], ['q_vimatar', 'j'], ['q_estranho', 'j'], ['q_duto', 'j'], ['q_seguindo', 'j']],
  defesa: [['q_naofui'], ['q_estavacom', 'j'], ['q_provo'], ['q_porque']],
  perguntas: [['q_onde'], ['q_onde_j', 'j'], ['q_quem'], ['q_quemviu', 'j'], ['q_corpo'], ['q_suafuncao', 'j']],
  informacoes: [['q_vi', 'jl'], ['q_corpoem', 'l'], ['q_ninguem', 'l'], ['q_juntos', 'j']],
  funcoes: [['q_minha', 'f'], ['q_diz', 'jf'], ['q_naodigo']],
  votacao: [['q_votar', 'j'], ['q_pular'], ['q_esperem'], ['q_votei']],
  confianca: [['q_confio', 'j'], ['q_naoconfio', 'j'], ['q_limpo', 'j']],
  respostas: [['q_sim'], ['q_nao'], ['q_talvez'], ['q_naosei'], ['q_ola'], ['q_bj']],
  tarefas: [['q_tarefa'], ['q_tarefaem', 'l'], ['q_acabei'], ['q_visual', 'j']],
  sabotagens: [['q_consertei'], ['q_consertando'], ['q_sabem', 'l']],
  locais: [['q_estava', 'l'], ['q_indo', 'l'], ['q_passei', 'l']],
};
const POR = new Map(Object.values(RAPIDO).flat().map((x) => [x[0], x[1] || '']));
export function validaRapido(m, jogo, funcoes) {
  const a = POR.get(m?.k); if (a === undefined) return null;
  const o = { k: m.k };
  if (a.includes('j')) { if (!Number.isInteger(m.j) || !jogo?.js.some((p) => p.i === m.j)) return null; o.j = m.j; }
  if (a.includes('l')) { if (!jogo?.mapa.salas.some((s) => s.id === m.l)) return null; o.l = m.l; }
  if (a.includes('f')) { if (!funcoes.includes(m.f)) return null; o.f = m.f; }
  return o;
}
