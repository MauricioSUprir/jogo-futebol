// Persistência. Com DATABASE_URL usa PostgreSQL; sem ele, um arquivo JSON em DADOS (desenvolvimento e servidor de uma máquina só).
import fs from 'node:fs'; import path from 'node:path';
const ESQUEMA = `
create table if not exists inf_contas (id text primary key, email text unique not null, criada timestamptz default now(), doc jsonb not null);
create table if not exists inf_sessoes (hash text primary key, conta text not null references inf_contas(id) on delete cascade, ate timestamptz not null);
create table if not exists inf_partidas (id bigserial primary key, conta text not null references inf_contas(id) on delete cascade, em timestamptz default now(), doc jsonb not null);
create index if not exists inf_partidas_conta on inf_partidas (conta, id desc);
create table if not exists inf_denuncias (id bigserial primary key, em timestamptz default now(), doc jsonb not null);`;
export async function abrirBanco({ url = process.env.DATABASE_URL, pasta = process.env.DADOS || 'dados' } = {}) {
  return url ? pg(url) : arquivo(pasta);
}
async function pg(url) {
  const { default: P } = await import('pg');
  const local = /localhost|127\.0\.0\.1|\/var\/|@dpg-[a-z0-9-]+\//.test(url);
  const p = new P.Pool({ connectionString: url, max: 5, ssl: local ? false : { rejectUnauthorized: process.env.PG_CA_ESTRITA === '1' } });
  p.on('error', (e) => console.error('banco:', e.message));
  await p.query(ESQUEMA);
  const um = async (q, a) => (await p.query(q, a)).rows[0];
  return {
    tipo: 'postgres',
    contaPorEmail: async (e) => (await um('select doc from inf_contas where email=$1', [e]))?.doc,
    conta: async (id) => (await um('select doc from inf_contas where id=$1', [id]))?.doc,
    async criaConta(c) { const r = await p.query('insert into inf_contas(id,email,doc) values($1,$2,$3) on conflict do nothing', [c.id, c.email, c]); return r.rowCount === 1; },
    // troca atômica: duas partidas terminando juntas não apagam o ganho uma da outra
    async mudaConta(id, f) {
      const k = await p.connect();
      try { await k.query('begin'); const r = await k.query('select doc from inf_contas where id=$1 for update', [id]); if (!r.rowCount) { await k.query('rollback'); return null; } const d = r.rows[0].doc; f(d); await k.query('update inf_contas set doc=$2 where id=$1', [id, d]); await k.query('commit'); return d; } catch (e) { await k.query('rollback').catch(() => {}); throw e; } finally { k.release(); }
    },
    apagaConta: (id) => p.query('delete from inf_contas where id=$1', [id]),
    criaSessao: (h, c, ate) => p.query('insert into inf_sessoes values($1,$2,$3)', [h, c, new Date(ate)]),
    sessao: async (h) => (await um('select conta from inf_sessoes where hash=$1 and ate>now()', [h]))?.conta,
    apagaSessao: (h) => p.query('delete from inf_sessoes where hash=$1', [h]),
    apagaSessoes: (c) => p.query('delete from inf_sessoes where conta=$1', [c]),
    guardaPartida: (c, d) => p.query('insert into inf_partidas(conta,doc) values($1,$2)', [c, d]),
    partidas: async (c, n = 30) => (await p.query('select doc from inf_partidas where conta=$1 order by id desc limit $2', [c, n])).rows.map((r) => r.doc),
    denuncia: (d) => p.query('insert into inf_denuncias(doc) values($1)', [d]),
    fecha: () => p.end(),
  };
}
function arquivo(pasta) {
  fs.mkdirSync(pasta, { recursive: true }); const arq = path.join(pasta, 'infiltrated.json');
  let d = { contas: {}, sessoes: {}, partidas: {}, denuncias: [] };
  try { d = JSON.parse(fs.readFileSync(arq, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const grava = () => { fs.writeFileSync(arq + '.tmp', JSON.stringify(d)); fs.renameSync(arq + '.tmp', arq); };
  const cp = (x) => (x ? structuredClone(x) : undefined);
  return {
    tipo: 'arquivo',
    contaPorEmail: async (e) => cp(Object.values(d.contas).find((c) => c.email === e)), conta: async (id) => cp(d.contas[id]),
    async criaConta(c) { if (Object.values(d.contas).some((x) => x.email === c.email)) return false; d.contas[c.id] = cp(c); grava(); return true; },
    async mudaConta(id, f) { if (!d.contas[id]) return null; f(d.contas[id]); grava(); return cp(d.contas[id]); },
    async apagaConta(id) { delete d.contas[id]; delete d.partidas[id]; for (const h of Object.keys(d.sessoes)) if (d.sessoes[h].conta === id) delete d.sessoes[h]; grava(); },
    async criaSessao(h, conta, ate) { d.sessoes[h] = { conta, ate }; grava(); }, sessao: async (h) => (d.sessoes[h]?.ate > Date.now() ? d.sessoes[h].conta : undefined),
    async apagaSessao(h) { delete d.sessoes[h]; grava(); }, async apagaSessoes(c) { for (const h of Object.keys(d.sessoes)) if (d.sessoes[h].conta === c) delete d.sessoes[h]; grava(); },
    async guardaPartida(c, x) { (d.partidas[c] ||= []).unshift(x); d.partidas[c].length = Math.min(100, d.partidas[c].length); grava(); }, partidas: async (c, n = 30) => cp((d.partidas[c] || []).slice(0, n)),
    async denuncia(x) { d.denuncias.push(x); grava(); }, async fecha() {},
  };
}
