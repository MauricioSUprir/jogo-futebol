// Os closes do ROSTO REAL no jogo (a edição pro do Total Match, o corpo humano, Alta e dia por padrão), para a medida da
// parecença (tools/rostos-reais/medir_jogo.py) e as folhas para o dono. Cada página leva dois clubes do índice (o mandante e
// o visitante: o nome do time = o clube, o nome de cada jogador = a chave da foto do TM, a mesma conta do main.js
// ligarRostosReais), espera todos os rostos chegarem e tira, de cada jogador com rosto real:
//   <chave>-frente.png  de frente, a 0,9 m e 22° de campo (o close que o dono vê; o SFace × a foto do TM);
//   <chave>-foto.png    na POSE da foto de origem (o yaw e o pitch do MediaPipe guardados no índice, foto.av), de longe
//                       (2,6 m, 7,5°: a teleobjetiva da foto) — a fidelidade "copia e cola" × a foto, no rosto alinhado;
//   <chave>-tres4.png   a 3/4 (35° para o lado do rosto), a 0,9 m.
// A ordem das páginas e quem vai em cada lado é fixa (os clubes em ordem alfabética, de dois em dois): antes e depois
// medem os mesmos jogadores com a mesma luz (o mandante e o visitante olham para lados opostos do sol).
// A página abre com o relógio manual (?prints=1): a partida só anda os 30 passos do script, e cada jogador fica no mesmo
// lugar e com o mesmo rumo em toda rodada (sem ele, o laço corria o tempo de verdade da carga — a pose e o ângulo do sol mudavam
// de uma rodada para outra com a máquina carregada: Etapa 5.4).
//   node tools/rostos-reais/closes-jogo.mjs <pasta> [--q alta] [--hora dia] [--chaves a,b] [--vistas frente,foto,tres4] [--lado 720]
//     [--suor 0–1] (a pele dos closes, Etapa 5.4: o suor de todos forçado pelo rosto vivo — a calibração contra as fotos em jogo)
//     [--sem-pele] (a página com ?pele=0: a luz e o relevo da pele de antes)
//     [--liga br] (item 54: o índice da liga, assets/rostos-reais/<liga>.json; a chave "<liga>-<clube>__<jogador>")
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from '../lib/navegador.mjs';
import { timeTM } from '../lib/pedidos-tm.mjs';

const args = process.argv.slice(2);
const opc = (n, pad) => (args.includes(n) ? args[args.indexOf(n) + 1] : pad);
const saida = path.resolve(args[0] ?? 'closes-jogo');
const Q = opc('--q', 'alta'), HORA = opc('--hora', 'dia'), LADO = +opc('--lado', 720);
const VISTAS = opc('--vistas', 'frente,foto,tres4').split(',');
const SUOR = opc('--suor', null), SEM_PELE = args.includes('--sem-pele');
// os sinais da pose da foto na câmera (conferidos pelo medir_jogo.py: a pose medida no render × a da foto)
const SY = +opc('--sinal-yaw', 1), SP = +opc('--sinal-pitch', 1);
fs.mkdirSync(saida, { recursive: true });
const LIGA = opc('--liga', 'br');
const indice = JSON.parse(fs.readFileSync(path.join(RAIZ, `assets/rostos-reais/${LIGA}.json`), 'utf8'));
// (--chaves só escolhe quem é FOTOGRAFADO: as páginas e os lados saem sempre do índice inteiro — a mesma luz de antes)
const so = opc('--chaves', null)?.split(',');
const chaves = Object.keys(indice).sort();
// os clubes em ordem e, em cada um, no máximo 11 por página (os que sobram vão para a página seguinte do mesmo clube)
const porClube = {};
for (const k of chaves) (porClube[k.slice(LIGA.length + 1).split('__')[0]] ??= []).push(k);
const grupos = [];
for (const [cl, ks] of Object.entries(porClube).sort()) for (let i = 0; i < ks.length; i += 11) grupos.push({ clube: cl, chaves: ks.slice(i, i + 11) });
const paginas = [];
for (let i = 0; i < grupos.length; i += 2) paginas.push([grupos[i], grupos[i + 1]].filter(Boolean));

const srv = await servidor(0, RAIZ);
const nav = await abrir({ largura: LADO, altura: LADO });
const mapa = {};
const t0 = Date.now();
for (const [np, pg] of paginas.entries()) {
  if (so && !pg.some(g => g.chaves.some(k => so.includes(k)))) continue;
  const times = pg.map((g, lado) => {
    const t = timeTM(g.clube, lado ? 'VIS' : 'CAS', '4-3-3', 80, lado ? 23 : 11);
    t.name = g.clube; // o slug do nome do time = o clube da chave
    // o goleiro do pedido fica com o 1º (a vaga 0): o rosto não depende da posição
    g.chaves.forEach((k, i) => { t.players[i].nomeCompleto = k.split('__')[1]; });
    return t;
  });
  if (times.length < 2) times.push(timeTM('Visitante Teste', 'VIS', '4-2-3-1', 80, 23));
  const id = 'cj' + np;
  const ped = { v: 2, id, titulo: 'R', origem: 'teste', userSide: 'home', controle: null, edicao: 'pro',
    partida: { neutro: true, publico: 0.8, classico: false, nomeClassico: null, competicao: 'Teste' }, home: times[0], away: times[1] };
  await nav.contexto.addInitScript(([id, j]) => { localStorage.setItem('tm3d:pedido:' + id, j); }, [id, JSON.stringify(ped)]);
  await nav.pagina.goto(srv.url + `index.html?tm=${id}&q=${Q}&replay=0&comemoracao=0&prejogo=0&prints=1&hora=${HORA}&corpo=humano${SEM_PELE ? '&pele=0' : ''}`, { waitUntil: 'load' });
  await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 240000 });
  await nav.pagina.waitForFunction(() => window.__golaco.estadio.corpo?.cabelos?.pronto || window.__golaco.estadio.corpo?.cabelos?.erro, null, { timeout: 120000 });
  await nav.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60); g.pausar(true); document.documentElement.classList.add('sem-hud'); });
  await nav.pagina.waitForFunction(() => { const r = window.__golaco.estadio.corpo?.rostos; window.__golaco.relogio.avancar(0.01); window.__golaco.desenhar(); return r && r.pedidos > 0 && r.carregados >= r.pedidos; }, null, { timeout: 60000, polling: 250 }).catch(() => {});
  // a pele: as texturas prontas (as fatias do tempo ocioso) e o suor forçado (--suor)
  await nav.pagina.waitForFunction(() => {
    let o = window.__golaco.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
    let p = null; o?.traverse(x => { if (!p && /^humano-lod/.test(x.name)) p = x.material?.userData?.pele; });
    window.__golaco.relogio.avancar(0.01); window.__golaco.desenhar();
    return !p || !p.estado().ligada || p.estado().relevo;
  }, null, { timeout: 60000, polling: 250 }).catch(() => {});
  if (SUOR != null) await nav.pagina.evaluate(s => { const g = window.__golaco; g.estadio.vivo.forcar(Object.fromEntries(g.mundo.jogadores.map(j => [j.id, { suor: s }]))); g.relogio.avancar(0.01); g.desenhar(); }, +SUOR);
  const rostos = await nav.pagina.evaluate(() => window.__golaco.estadio.corpo.rostos);
  const alvos = await nav.pagina.evaluate(() => {
    const g = window.__golaco, ls = g.estadio.cabelos.lista() ?? [];
    return g.mundo.jogadores.map(j => ({ id: j.id, time: j.time, ...(ls.find(x => x.id === j.id) ?? {}) }));
  });
  for (const al of alvos) {
    if (!al.chave || !indice[al.chave] || (so && !so.includes(al.chave))) continue;
    const av = indice[al.chave].foto?.av ?? {};
    const vs = { frente: { ang: 0, el: 0.022, d: 0.9, fov: 22 }, tres4: { ang: 0.61, el: 0.03, d: 0.9, fov: 22 },
      // a pose da foto: a câmera gira o yaw do MediaPipe no rumo e sobe pelo pitch (os sinais: --sinal-yaw/--sinal-pitch)
      foto: { ang: SY * ((av.yaw ?? 0) * Math.PI) / 180, el: SP * Math.tan(((av.pitch ?? 0) * Math.PI) / 180), d: 2.6, fov: 7.5 } };
    mapa[al.chave] = { pagina: np, time: al.time, id: al.id, estilo: al.estilo, rostos };
    for (const nome of VISTAS) {
      const v = vs[nome];
      await nav.pagina.evaluate(async ([id, v]) => {
        const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
        const j = g.mundo.jogadores.find(x => x.id === id);
        const po = g.estadio.cabelos.pose(id) ?? A.pose(j, g.mundo, new Float32Array(A.NJ * 3)), c = A.J.cabeca * 3;
        // o centro do rosto: 3 cm acima e 4 cm à frente da junta da cabeça desenhada
        const cx = po[c] + Math.cos(j.rumo) * 0.04, cy = po[c + 1] + 0.03, cz = po[c + 2] + Math.sin(j.rumo) * 0.04;
        const a = j.rumo + v.ang, h = Math.hypot(1, v.el);
        g.cameraLivre({ de: [cx + (Math.cos(a) * v.d) / h, cy + (v.el * v.d) / h, cz + (Math.sin(a) * v.d) / h], para: [cx, cy, cz], fov: v.fov });
        g.relogio.avancar(0.01); g.desenhar();
      }, [al.id, v]);
      await nav.pagina.screenshot({ path: path.join(saida, `${al.chave}-${nome}.png`), timeout: 180000 });
    }
  }
  console.log(`página ${np + 1}/${paginas.length} (${pg.map(g => g.clube).join(' × ')}): rostos ${rostos.carregados}/${rostos.pedidos}, ${Math.round((Date.now() - t0) / 1000)} s`);
}
// (com --chaves, junta ao mapa que já houver na pasta)
const antigo = so && fs.existsSync(path.join(saida, 'mapa.json')) ? JSON.parse(fs.readFileSync(path.join(saida, 'mapa.json'), 'utf8')).jogadores : {};
fs.writeFileSync(path.join(saida, 'mapa.json'), JSON.stringify({ q: Q, hora: HORA, lado: LADO, vistas: VISTAS, jogadores: { ...antigo, ...mapa } }, null, 1));
const erros = nav.erros.filter(e => !/favicon/.test(e));
if (erros.length) console.log('erros da página:', erros.slice(0, 5));
await nav.navegador.close(); await srv.fechar();
