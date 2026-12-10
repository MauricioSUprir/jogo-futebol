// Marcas no gramado: ponto de queda da bola alta (lançamento, cruzamento, enfiada pelo alto) DO TIME DO HUMANO
// (tela limpa, 11/10: a bola alta do adversário não ganha marca — o humano lê a trajetória, como na TV).
// O anel em m.voo.alvo enquanto a bola está no ar (m.voo.alto); some quando a bola chega (voo encerrado, tick de chegada
// passado ou bola no chão perto do alvo). Desde o item 91 com a cara da mira nova (item 65; render/traco-tm.js): o anel VERDE
// do TM (#22c55e) com o contorno preto do TM, fino e de largura constante na tela (a do anel do alvo da mira: o raio 0,9 m), e
// uma onda do mesmo traço que abre e apaga (1 por 0,8 s), sem o ponto do meio e sem texto — numa malha só: 1 chamada de
// desenho (antes 3: o anel fixo, a onda e o ponto, verde 0x19e07a sem contorno, com a largura em metros).
import * as THREE from 'three';
import { criarTraco, TRACO_TM, pxTela, contornoMarca } from './traco-tm.js';

// chute pelo alto (cavadinha) não ganha marca: o alvo é o gol, não um ponto de recepção
const SEM_MARCA = new Set(['chute', 'colocado', 'cavadinha']);
/** O anel (o da mira: raio 0,9 m, 32 lados, a 3 cm do chão) e a onda (abre de 1 a 1,6 × o raio e apaga, a cada 0,8 s). */
export const MARCA_QUEDA = { raio: 0.9, lados: 32, y: 0.03, onda: { de: 1.0, ate: 1.6, periodo: 0.8, alfa: 0.7 }, entra: 0.12, sai: 0.2 };
const COR = new THREE.Color(TRACO_TM.verde);

/** opc.timeHumano: o time do jogador (só a bola alta dele ganha marca; null = os dois times). */
export function criarMarcas(cena, opc = {}) {
  const timeHumano = opc.timeHumano === undefined ? 0 : opc.timeHumano;
  const M = MARCA_QUEDA;
  const T = criarTraco(cena, 2 * (M.lados + 1), { nome: 'queda-da-bola', ...TRACO_TM.marca, renderOrder: 4, profundidade: true, deslocar: true, chao: 0.012 });
  const grupo = T.malha;
  let vis = 0;          // 0–1 (aparece e some suave)
  const ultimo = { x: 0, z: 0, ok: false }; // último alvo mostrado (some no mesmo lugar)
  const alvo = { x: 0, z: 0 };

  return {
    /** A malha (main.js esconde nas cenas e no replay: grupo.visible). */
    grupo,
    /** O ponto da marca agora ({x, z}) ou null (escondida). */
    get alvo() { return grupo.visible ? alvo : null; },
    /**
     * mundo: estado da simulação (lê m.voo, m.tick, m.bola). bola: posição DESENHADA (interpolada).
     * t: tempo em s (pulso); dt: s do quadro; cam: a câmera three do quadro (a largura em px).
     */
    atualizar(mundo, bola, t, dt, cam) {
      const v = mundo?.voo;
      let ativo = !!(v && v.alto && !SEM_MARCA.has(v.tipo) && v.alvo && Number.isFinite(v.alvo.x) && Number.isFinite(v.alvo.z))
        && (timeHumano == null || v.time === timeHumano);
      if (ativo && v.tickChegada != null && mundo.tick > v.tickChegada + 6) ativo = false;
      if (ativo && bola && bola.y < 0.3 && Math.hypot(bola.x - v.alvo.x, bola.z - v.alvo.z) < 1.2) ativo = false;
      if (ativo) { ultimo.x = v.alvo.x; ultimo.z = v.alvo.z; ultimo.ok = true; }
      vis = Math.max(0, Math.min(1, vis + (ativo ? dt / M.entra : -dt / M.sai)));
      grupo.visible = vis > 0.001 && ultimo.ok && !!cam;
      if (!grupo.visible) return;
      alvo.x = ultimo.x; alvo.z = ultimo.z;
      const H = Math.max(1, window.innerHeight);
      const miolo = pxTela(TRACO_TM.verdeLargura.miolo, H), meia = miolo / 2 + contornoMarca(H);
      T.inicio(cam, H);
      T.anel(alvo.x, M.y, alvo.z, M.raio, M.lados, meia, miolo / 2, COR, vis);
      // a onda: abre e apaga (o mesmo traço, mais transparente)
      const f = (t / M.onda.periodo) % 1;
      const a = M.onda.alfa * (1 - f) * vis;
      if (a > 0.01) T.anel(alvo.x, M.y, alvo.z, M.raio * (M.onda.de + (M.onda.ate - M.onda.de) * f), M.lados, meia, miolo / 2, COR, a);
      T.fim();
    },
  };
}
