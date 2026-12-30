// Contas: e-mail e senha (scrypt), sessões revogáveis (só o hash fica no banco) e código de recuperação (não depende de e-mail).
import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto'; import { promisify } from 'node:util';
import { limpaNome } from './filtro.js'; import { limpaVisual } from '../shared/config.js'; import { nivelDe, zerado } from '../shared/progresso.js';
const sc = promisify(scrypt), DIAS = 60;
export const hash = (t) => createHash('sha256').update(t).digest('hex');
const cripto = async (s) => { const sal = randomBytes(16); return sal.toString('hex') + ':' + (await sc(s.normalize('NFKC'), sal, 32)).toString('hex'); };
const confere = async (s, h) => { const [a, b] = h.split(':'); return timingSafeEqual(await sc(s.normalize('NFKC'), Buffer.from(a, 'hex'), 32), Buffer.from(b, 'hex')); };
const FALSO = await cripto('x'); // mesma demora quando o e-mail não existe
const novoCodigo = () => randomBytes(10).toString('hex').toUpperCase().match(/.{5}/g).join('-');
export const FAIXAS = ['menor', '13', '18'];
export function publica(c) { const { senha, rec, email, ...r } = c; return { ...r, email: email.replace(/^(.).*(@.*)$/, '$1***$2'), nivel: nivelDe(c.xp || 0) }; }
export function criarContas(banco) {
  const abre = async (id) => { const t = randomBytes(32).toString('base64url'); await banco.criaSessao(hash(t), id, Date.now() + DIAS * 864e5); return t; };
  const email = (e) => { e = String(e ?? '').trim().toLowerCase(); return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120 ? e : null; };
  const senhaOk = (s) => typeof s === 'string' && s.length >= 8 && s.length <= 100;
  const erro = (k, st = 400) => Object.assign(new Error(k), { k, st });
  return {
    async cadastrar(d) {
      const e = email(d.email), nome = limpaNome(d.nome); if (!e) throw erro('e_email'); if (!senhaOk(d.senha)) throw erro('e_senha'); if (!nome) throw erro('e_nome'); if (!FAIXAS.includes(d.faixa)) throw erro('e_faixa');
      const cod = novoCodigo();
      const c = { id: randomBytes(5).toString('hex').toUpperCase(), email: e, nome, faixa: d.faixa, senha: await cripto(d.senha), rec: await cripto(cod), visual: limpaVisual(d.visual), xp: 0, ic: 0, est: zerado(), criada: Date.now() };
      if (!(await banco.criaConta(c))) throw erro('e_existe', 409);
      return { token: await abre(c.id), conta: publica(c), recuperacao: cod };
    },
    async entrar(d) {
      const c = await banco.contaPorEmail(email(d.email) || '-'); const ok = await confere(String(d.senha ?? ''), c?.senha || FALSO);
      if (!c || !ok) throw erro('e_login', 401); return { token: await abre(c.id), conta: publica(c) };
    },
    async recuperar(d) {
      const c = await banco.contaPorEmail(email(d.email) || '-'); const ok = await confere(String(d.codigo ?? '').trim().toUpperCase(), c?.rec || FALSO);
      if (!c || !ok) throw erro('e_codigo', 401); if (!senhaOk(d.senha)) throw erro('e_senha');
      const cod = novoCodigo(), s = await cripto(d.senha), r = await cripto(cod); await banco.mudaConta(c.id, (x) => { x.senha = s; x.rec = r; }); await banco.apagaSessoes(c.id);
      return { token: await abre(c.id), conta: publica(c), recuperacao: cod };
    },
    async porToken(t) { if (typeof t !== 'string' || t.length > 100) return null; const id = await banco.sessao(hash(t)); return id ? (await banco.conta(id)) || null : null; },
    sair: (t) => banco.apagaSessao(hash(String(t))),
    async apagar(t, senha) { const c = await this.porToken(t); if (!c) throw erro('e_login', 401); if (!(await confere(String(senha ?? ''), c.senha))) throw erro('e_login', 401); await banco.apagaConta(c.id); },
    async mudar(id, d) {
      const n = d.nome !== undefined ? limpaNome(d.nome) : undefined; if (n === null) throw erro('e_nome');
      return publica(await banco.mudaConta(id, (c) => { if (n) c.nome = n; if (d.visual) c.visual = limpaVisual(d.visual); if (d.prefs && JSON.stringify(d.prefs).length < 4000) c.prefs = d.prefs; }));
    },
  };
}
