import { montar } from './construtor.js';
// Saguão onde os jogadores andam enquanto esperam.
export default () => montar({
  id: 'lobby', w: 26, h: 15, tema: 'espaco', inicio: [13, 8.5], botao: null,
  salas: [{ id: 'saguao', r: [1, 1, 24, 13], piso: 'lobby', portas: [] }],
  moveis: [{ t: 'sofa', x: 4, y: 3, w: 4, h: 1 }, { t: 'sofa', x: 18, y: 3, w: 4, h: 1 }, { t: 'holograma', x: 12, y: 4, w: 2, h: 2 }, { t: 'planta', x: 2, y: 11, w: 1, h: 1 }, { t: 'planta', x: 23, y: 11, w: 1, h: 1 }, { t: 'caixas', x: 21, y: 11, w: 2, h: 1 }, { t: 'mesa', x: 4, y: 10, w: 3, h: 2 }],
  dutos: [], teleportes: [], cameras: [], paineis: {}, reparos: {}, tarefas: [],
});
