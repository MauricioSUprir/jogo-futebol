// Folhas de conferência do CABELO 3D com os jogadores de verdade (a edição pro do Total Match, o corpo humano): um pedido do TM
// por clube do Brasileirão com os jogadores que têm foto (legacy-total-match/assets/jogadores/br-<clube>__<nome>.jpg), e de cada
// titular de linha o close de FRENTE, de PERFIL e de 3/4 atrás com a luz do jogo (dia), o de frente também SEM o cabelo 3D
// (o "antes": o penteado 'nenhum'), e a foto do TM ao lado. As imagens vão para <pasta>/<chave>-{frente,perfil,tras,antes}.png
// e a folha (a foto + os 4) para <pasta>/folha-<clube>.png. A medida de identidade (SFace, antes → depois) lê os de frente:
// tools/humano/sface_cabelos.py.
//   node tools/prints-cabelos.mjs <pasta> [--clubes a,b] [--q alta]
import fs from 'node:fs';
import path from 'node:path';
import { servidor, abrir, RAIZ } from './lib/navegador.mjs';
import { timeTM } from './lib/pedidos-tm.mjs';

const args = process.argv.slice(2);
const saida = path.resolve(args[0] ?? 'prints-cabelos');
const Q = args.includes('--q') ? args[args.indexOf('--q') + 1] : 'alta';
fs.mkdirSync(saida, { recursive: true });
const FOTOS = path.join(RAIZ, '../legacy-total-match/assets/jogadores');
const cab = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/rostos-reais/br-cabelo.json'), 'utf8')).jogadores;
const rostos = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/rostos-reais/br.json'), 'utf8'));
const porClube = {};
for (const k of Object.keys(cab)) { const [cl, jo] = k.slice(3).split('__'); (porClube[cl] ??= []).push({ k, jo, rosto: !!rostos[k] }); }
// os clubes: os pedidos (ou os com mais rostos reais)
const clubes = args.includes('--clubes') ? args[args.indexOf('--clubes') + 1].split(',')
  : Object.entries(porClube).sort((a, b) => b[1].filter(x => x.rosto).length - a[1].filter(x => x.rosto).length).slice(0, 2).map(e => e[0]);
const titulo = s => s.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

const srv = await servidor(0, RAIZ);
const nav = await abrir({ largura: 720, altura: 720 });
const erros = [];
for (const clube of clubes) {
  // os de rosto real primeiro (a identidade só se mede neles); o goleiro do pedido fica com o 1º sem rosto
  const lista = [...porClube[clube]].sort((a, b) => b.rosto - a.rosto);
  const casa = timeTM(titulo(clube), 'CAS', '4-3-3', 80, 11), fora = timeTM('Visitante Teste', 'VIS', '4-2-3-1', 80, 23);
  const linha = casa.players.map((p, i) => i).filter(i => casa.players[i].pos !== 'GOL');
  lista.slice(0, linha.length).forEach((x, n) => { casa.players[linha[n]].nomeCompleto = titulo(x.jo); });
  const ped = { v: 2, id: 'pc' + clube.slice(0, 12), titulo: 'C', origem: 'teste', userSide: 'home', controle: null, edicao: 'pro',
    partida: { neutro: true, publico: 0.8, classico: false, nomeClassico: null, competicao: 'Teste' }, home: casa, away: fora };
  await nav.contexto.addInitScript(([id, j]) => { localStorage.setItem('tm3d:pedido:' + id, j); }, [ped.id, JSON.stringify(ped)]);
  await nav.pagina.goto(srv.url + `index.html?tm=${ped.id}&q=${Q}&replay=0&comemoracao=0&prejogo=0&hora=dia&corpo=humano`, { waitUntil: 'load' });
  await nav.pagina.waitForFunction(() => window.__golaco && window.__golaco.pronto, null, { timeout: 180000 });
  await nav.pagina.waitForFunction(() => window.__golaco.estadio.corpo?.cabelos?.pronto || window.__golaco.estadio.corpo?.cabelos?.erro, null, { timeout: 120000 });
  await nav.pagina.evaluate(() => { const g = window.__golaco; g.relogio.usarManual(true); for (let i = 0; i < 30; i++) g.relogio.avancar(1000 / 60); g.pausar(true); document.documentElement.classList.add('sem-hud'); });
  // os rostos chegam um a um: espera todos (ou 20 s)
  await nav.pagina.waitForFunction(() => { const r = window.__golaco.estadio.corpo?.rostos; window.__golaco.relogio.avancar(0.01); window.__golaco.desenhar(); return r && r.pedidos > 0 && r.carregados >= r.pedidos; }, null, { timeout: 20000, polling: 200 }).catch(() => {});
  const alvos = await nav.pagina.evaluate(() => {
    const g = window.__golaco, ls = g.estadio.cabelos.lista() ?? [];
    return g.mundo.jogadores.filter(j => j.time === 0 && !j.goleiro).map(j => ({ id: j.id, ...(ls.find(x => x.id === j.id) ?? {}) }));
  });
  const tiros = async (id, vistas) => nav.pagina.evaluate(async ([id, vistas]) => {
    const g = window.__golaco, A = await import(new URL('js/anim.js', location.href).href);
    const j = g.mundo.jogadores.find(x => x.id === id);
    // a cabeça DESENHADA (a postura do corpo humano endireita a cabeça: a junta do jogo fica uns cm à frente)
    const po = g.estadio.cabelos.pose(id) ?? A.pose(j, g.mundo, new Float32Array(A.NJ * 3)), c = A.J.cabeca * 3;
    const v = vistas[0], a = j.rumo + v.ang;
    // o centro da cabeça com o cabelo: 3 cm acima e 3 cm à frente da junta da cabeça
    const cx = po[c] + Math.cos(j.rumo) * 0.03, cy = po[c + 1] + 0.03, cz = po[c + 2] + Math.sin(j.rumo) * 0.03;
    g.cameraLivre({ de: [cx + Math.cos(a) * v.d, cy + v.dy, cz + Math.sin(a) * v.d], para: [cx, cy, cz], fov: v.fov });
    g.relogio.avancar(0.01); g.desenhar();
  }, [id, vistas]);
  const VISTAS = { frente: { ang: 0, d: 0.9, dy: 0.02, fov: 22 }, perfil: { ang: Math.PI / 2, d: 0.9, dy: 0.02, fov: 22 }, tras: { ang: Math.PI * 0.8, d: 0.9, dy: 0.05, fov: 22 } };
  for (const al of alvos) {
    if (!al.chave) continue;
    for (const [nome, v] of Object.entries(VISTAS)) {
      await tiros(al.id, [v]);
      await nav.pagina.screenshot({ path: path.join(saida, `${al.chave}-${nome}.png`), timeout: 180000 });
    }
    // o antes: sem o cabelo 3D (o penteado 'nenhum' só neste jogador)
    await nav.pagina.evaluate(id => window.__golaco.estadio.cabelos.forcar({ [id]: { estilo: 'nenhum', cor: '#000000' } }), al.id);
    await tiros(al.id, [VISTAS.frente]);
    await nav.pagina.screenshot({ path: path.join(saida, `${al.chave}-antes.png`), timeout: 180000 });
    await nav.pagina.evaluate(() => window.__golaco.estadio.cabelos.forcar(null));
    console.log(al.chave, al.estilo, al.origem);
  }
  erros.push(...nav.erros.splice(0));
}
console.log('erros', erros.slice(0, 5));
await nav.navegador.close(); await srv.fechar();
