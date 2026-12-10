// Marcadores das 3 opções do lateral (pedido do dono, seção 8: "lateral: três opções de passe e marcadores nelas").
// Com o humano cobrando o lateral (a bola nas mãos dele, antes do arremesso): um anel no gramado sob cada uma das
// opções (lateral.js opcoesLateral). Desde o item 91 com a cara da mira nova (item 65; render/traco-tm.js): o traço fino e de
// largura constante na tela, com o contorno preto do TM — a opção que o analógico escolhe (lateral.js opcaoMirada; solto, a
// 1ª) VERDE do TM, maior, pulsando e com a onda; as outras BRANCAS (a cor da linha da mira) e mais apagadas; nada amarelo e
// sem texto (sem narração). Numa malha só: 1 chamada de desenho (antes até 4: 3 anéis e a onda, amarela 0xffd84a e clara, com
// a largura em metros). Só lê o mundo: não muda o hash.
import * as THREE from 'three';
import { lateralSegurando, opcoesLateral, opcaoMirada } from '../lateral.js';
import { jogadorPorId } from '../sim.js';
import { criarTraco, TRACO_TM, pxTela, contornoMarca } from './traco-tm.js';

/** O anel (raio m), a escolhida (× escala, pulsando ±6% a cada 0,7 s) e a onda (de 1,15 a 2 × o raio, a cada 0,9 s). */
export const MARCAS_LATERAL = {
  raio: 0.7, lados: 32, y: 0.03, escolhida: 1.15, outras: 0.9, alfaOutras: 0.8,
  pulso: { amp: 0.06, periodo: 0.7 }, onda: { de: 1.15, ate: 2.0, periodo: 0.9, alfa: 0.7 }, entra: 0.15,
};
const VERDE = new THREE.Color(TRACO_TM.verde), BRANCO = new THREE.Color(TRACO_TM.branco);

export function criarMarcasLateral(cena) {
  const M = MARCAS_LATERAL;
  const T = criarTraco(cena, 4 * (M.lados + 1), { nome: 'opcoes-lateral', ...TRACO_TM.marca, renderOrder: 4, profundidade: true, deslocar: true, chao: 0.012 });
  const ops = [];
  let vis = 0, mirada = -1;
  const ids = [-1, -1, -1];

  return {
    /** A malha (uma chamada de desenho). */
    malha: T.malha,
    /** Estado (testes): {visivel, ids (as opções), mirada (índice da escolhida)}. */
    get estado() { return { visivel: vis > 0.001 && ids[0] >= 0, ids: ids.filter(i => i >= 0), mirada }; },
    /**
     * mundo: estado da simulação; pos(id) → {x, z} desenhado (interpolado) ou null; t: s; dt: s; cam: a câmera three do
     * quadro (a largura em px; sem ela, nada desenhado).
     */
    atualizar(mundo, pos, t, dt, cam) {
      const pr = mundo?.parada;
      let ativo = false;
      ops.length = 0;
      if (pr && lateralSegurando(mundo) && !pr.arremesso) {
        const c = jogadorPorId(mundo, pr.cobrador);
        if (c && mundo.humanos?.includes(c.time) && mundo.controlado?.[c.time] === c.id) {
          opcoesLateral(mundo, c, ops);
          mirada = opcaoMirada(mundo, c, ops);
          ativo = ops.length > 0;
        }
      }
      vis = Math.max(0, Math.min(1, vis + (ativo ? dt / M.entra : -dt / M.entra)));
      if (ativo) for (let i = 0; i < 3; i++) ids[i] = ops[i] ? ops[i].id : -1;
      let algum = false;
      if (vis > 0.001 && cam) {
        const H = Math.max(1, window.innerHeight);
        const mV = pxTela(TRACO_TM.verdeLargura.miolo, H), mB = pxTela(TRACO_TM.linha.miolo, H), cM = contornoMarca(H);
        const meiaV = mV / 2 + cM, meiaB = mB / 2 + cM;
        const pulso = 1 + M.pulso.amp * Math.sin(t * Math.PI * 2 / M.pulso.periodo);
        T.inicio(cam, H);
        // as outras primeiro, a escolhida por cima (a mesma malha: a ordem dos triângulos)
        for (const esc of [false, true]) for (let i = 0; i < 3; i++) {
          if ((i === mirada) !== esc || ids[i] < 0) continue;
          const p = pos(ids[i]);
          if (!p) continue;
          algum = true;
          if (esc) {
            T.anel(p.x, M.y, p.z, M.raio * M.escolhida * pulso, M.lados, meiaV, mV / 2, VERDE, vis);
            const f = (t / M.onda.periodo) % 1, a = M.onda.alfa * (1 - f) * vis;
            if (a > 0.01) T.anel(p.x, M.y, p.z, M.raio * (M.onda.de + (M.onda.ate - M.onda.de) * f), M.lados, meiaV, mV / 2, VERDE, a);
          } else T.anel(p.x, M.y, p.z, M.raio * M.outras, M.lados, meiaB, mB / 2, BRANCO, M.alfaOutras * vis);
        }
        T.fim();
      }
      T.malha.visible = algum;
      if (!ativo && vis <= 0.001) { ids[0] = ids[1] = ids[2] = -1; mirada = -1; }
    },
  };
}
