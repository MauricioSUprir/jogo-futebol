import condominio from './condominio.js';
import estacao from './estacao.js';
import lobby from './lobby.js';
const FABRICAS = { condominio, estacao, lobby };
export const MAPAS = ['condominio', 'estacao'];
const cache = new Map();
export function mapa(id) {
  if (!FABRICAS[id]) throw new Error('mapa desconhecido: ' + id);
  if (!cache.has(id)) cache.set(id, FABRICAS[id]());
  return cache.get(id);
}
