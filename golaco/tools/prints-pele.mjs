// As folhas da PELE DOS CLOSES (Etapa 5.4; contrato "A pele dos closes — Etapa 5.4") para o dono: a página de verdade, a edição
// pro do Total Match com o corpo humano, o Palmeiras (a casa: de costas para o sol no começo, o rosto na sombra) × o Santos (de
// fora: de frente para o sol). De cada um dos ESCOLHIDOS (as chaves das fotos do TM: o Gustavo Gómez e o Emiliano Martínez na
// casa, o Neymar fora) tira, com o rosto vivo parado e a página parada:
//   <chave>-frente.png  de frente a 0,9 m (22°: o close do jogo);
//   <chave>-tres4.png   a 3/4 (35°) a 0,9 m;
//   <chave>-perto.png   de frente a 0,62 m e 12° (o close mais fechado: os poros e as linhas; o plano próximo da câmera é 0,5 m);
//   tv.png              a câmera de TV do jogo (o celular deitado na Média: --lado 844x390 --q media).
// A página abre com o relógio manual (?prints=1): o antes e o depois com a mesma pose e a mesma luz.
// Com --suor s o suor de todos fica em s (o meio do jogo: 0,5). Para o ANTES, rode esta cópia numa árvore da base (a pele de
// antes) ou com --sem-pele (a luz e o relevo da pele de antes; o piso de luz e o contato da cabeça continuam os de agora).
//   node tools/prints-pele.mjs <pasta> [--hora dia|noite] [--q alta] [--lado 1280x720] [--suor 0.5] [--sem-pele]
//     [--chaves br-palmeiras__gustavo-gomez,br-palmeiras__emiliano-martinez,br-santos__neymar]
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { timeTM } from './lib/pedidos-tm.mjs';

const args = process.argv.slice(2);
const opc = (n, pad) => (args.includes(n) ? args[args.indexOf(n) + 1] : pad);
const saida = path.resolve(args[0] ?? 'prints-pele');
const HORA = opc('--hora', 'dia'), Q = opc('--q', 'alta'), [LW, LH] = opc('--lado', '1280x720').split('x').map(Number);
const SUOR = opc('--suor', null), SEM_PELE = args.includes('--sem-pele');
const CHAVES = opc('--chaves', 'br-palmeiras__gustavo-gomez,br-palmeiras__emiliano-martinez,br-santos__neymar').split(',');
fs.mkdirSync(saida, { recursive: true });
const indice = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/rostos-reais/br.json'), 'utf8'));
// os dois clubes dos escolhidos (o 1º na casa); cada time com até 11 do índice, os escolhidos primeiro
const clubes = [...new Set(CHAVES.map(k => k.slice(3).split('__')[0]))];
while (clubes.length < 2) clubes.push(clubes[0] === 'santos' ? 'palmeiras' : 'santos');
const times = clubes.slice(0, 2).map((cl, lado) => {
  const ks = Object.keys(indice).filter(k => k.slice(3).split('__')[0] === cl).sort((a, b) => (CHAVES.includes(b) ? 1 : 0) - (CHAVES.includes(a) ? 1 : 0)).slice(0, 11);
  const t = timeTM(cl, lado ? 'VIS' : 'CAS', '4-3-3', 80, lado ? 23 : 11);
  t.name = cl;
  // o goleiro do pedido é o 1º (a vaga 0): o Emiliano Martínez vai para a vaga 0 da casa
  const ord = ks.sort((a, b) => (/emiliano/.test(b) ? 1 : 0) - (/emiliano/.test(a) ? 1 : 0));
  ord.forEach((k, i) => { t.players[i].nomeCompleto = k.split('__')[1]; });
  return t;
});
const ped = { v: 2, id: 'pp1', titulo: 'R', origem: 'teste', userSide: 'home', controle: null, edicao: 'pro',
  partida: { neutro: true, publico: 0.8, classico: false, nomeClassico: null, competicao: 'Teste' }, home: times[0], away: times[1] };
const srv = await servidor(0, RAIZ);
const nav = await abrir({ largura: LW, altura: LH, toque: LW < 900 });
await nav.contexto.addInitScript(([id, j]) => { localStorage.setItem('tm3d:pedido:' + id, j); }, [ped.id, JSON.stringify(ped)]);
await nav.pagina.goto(srv.url + `index.html?tm=${ped.id}&q=${Q}&replay=0&comemoracao=0&prejogo=0&prints=1&hora=${HORA}&corpo=humano${SEM_PELE ? '&pele=0' : ''}`, { waitUntil: 'load' });
await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 240000 });
await nav.pagina.waitForFunction(() => window.__golaco.estadio.corpo?.cabelos?.pronto || window.__golaco.estadio.corpo?.cabelos?.erro, null, { timeout: 120000 });
await nav.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60); });
// os rostos e a pele prontos
await nav.pagina.waitForFunction(() => {
  const g = window.__golaco, r = g.estadio.corpo?.rostos;
  let o = g.estadio.torcidaObj?.mesh ?? null; while (o && o.parent) o = o.parent;
  let p = null; o?.traverse(x => { if (!p && /^humano-lod/.test(x.name)) p = x.material?.userData?.pele; });
  g.relogio.avancar(0.01); g.desenhar();
  return r && r.pedidos > 0 && r.carregados >= r.pedidos && (!p || !p.estado().ligada || p.estado().relevo);
}, null, { timeout: 90000, polling: 250 }).catch(() => {});
// a TV (antes de parar: a câmera do jogo num lance) e depois os closes com a página parada e o rosto vivo parado
await nav.pagina.evaluate(() => { const g = window.__golaco; for (let i = 0; i < 240; i++) g.relogio.avancar(1000 / 60); g.pausar(true); g.relogio.avancar(0.01); g.desenhar(); });
await nav.pagina.screenshot({ path: path.join(saida, 'tv.png'), timeout: 180000 });
await nav.pagina.evaluate(sv => {
  const g = window.__golaco, z = { piscar: 0, boca: 0, olhar: [0, 0], tecido: [0, 0, 0], labio: [0, 0, 0], cabelo: [0, 0, 0] };
  if (sv != null) z.suor = sv;
  g.estadio.vivo.forcar(Object.fromEntries(g.mundo.jogadores.map(j => [j.id, z]))); g.relogio.avancar(0.01); g.desenhar();
  document.documentElement.classList.add('sem-hud');
}, SUOR == null ? null : +SUOR);
const alvos = await nav.pagina.evaluate(() => {
  const g = window.__golaco, ls = g.estadio.cabelos.lista() ?? [];
  return g.mundo.jogadores.map(j => ({ id: j.id, time: j.time, chave: ls.find(x => x.id === j.id)?.chave ?? null }));
});
const feitos = [];
for (const al of alvos) {
  if (!al.chave || !CHAVES.includes(al.chave)) continue;
  for (const [nome, v] of Object.entries({ frente: { ang: 0, d: 0.9, el: 0.022, fov: 22 }, tres4: { ang: 0.61, d: 0.9, el: 0.03, fov: 22 }, perto: { ang: 0.3, d: 0.62, el: 0.04, fov: 12 } })) {
    await nav.pagina.evaluate(async ([id, v]) => {
      const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
      const j = g.mundo.jogadores.find(x => x.id === id);
      const po = g.estadio.cabelos.pose(id) ?? A.pose(j, g.mundo, new Float32Array(A.NJ * 3)), c = A.J.cabeca * 3;
      const cx = po[c] + Math.cos(j.rumo) * 0.04, cy = po[c + 1] + 0.03, cz = po[c + 2] + Math.sin(j.rumo) * 0.04;
      const a = j.rumo + v.ang, h = Math.hypot(1, v.el);
      g.cameraLivre({ de: [cx + (Math.cos(a) * v.d) / h, cy + (v.el * v.d) / h, cz + (Math.sin(a) * v.d) / h], para: [cx, cy, cz], fov: v.fov });
      g.relogio.avancar(0.01); g.desenhar();
    }, [al.id, v]);
    await nav.pagina.screenshot({ path: path.join(saida, `${al.chave}-${nome}.png`), timeout: 180000 });
  }
  feitos.push(`${al.chave} (${al.time ? 'fora: ao sol' : 'casa: na sombra'})`);
}
const erros = nav.erros.filter(e => !/favicon/.test(e));
console.log(`prints-pele: ${HORA}, ${Q}, ${LW}×${LH}${SUOR != null ? ', suor ' + SUOR : ''}${SEM_PELE ? ', sem a pele' : ''}: ${feitos.join('; ')}${erros.length ? '; erros: ' + erros.slice(0, 3).join(' | ') : ''}`);
await nav.navegador.close(); await srv.fechar();
