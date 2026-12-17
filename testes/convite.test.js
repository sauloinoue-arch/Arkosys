// Convite do portal (reteste de 15/12/2026, E29): destino, uso único, reemissão, isolamento e sigilo do token.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq } from 'drizzle-orm';
import * as schema from '../server/db/schema.js';
import { criarApp } from '../server/app.js';
import { carregarConsumidor } from '../server/core/auth.js';
import { ESCOPOS_PADRAO } from '../server/core/escopos.js';
import { urlPublica } from '../server/core/url-publica.js';

let db, socio, agora = new Date('2026-12-15T16:00:00Z');
const env = { VERCEL: '1', VERCEL_ENV: 'production', URL_PUBLICA: 'https://arkosys.vercel.app' };
const senhas = new Map(); const excluidos = []; let contas = 0;
const autenticacaoAdmin = {
  async criarUsuario(_e, senha) { contas++; const id = randomUUID(); senhas.set(id, senha); return { id }; },
  async trocarSenha(id, senha) { senhas.set(id, senha); },
  async excluirUsuario(id) { excluidos.push(id); },
};
let app;
const montar = (e = env) => criarApp({ db, env: e, autenticacaoAdmin, agora: () => agora,
  resolverConsumidor: async (r) => carregarConsumidor(db, r.headers.get('authorization')?.slice(7)) });

before(async () => {
  db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: './server/db/migracoes' });
  socio = randomUUID();
  await db.insert(schema.usuario).values({ id: socio, nome: 'S', email: 's@t.local', tipo: 'socio' });
  await db.insert(schema.usuarioEscopo).values(ESCOPOS_PADRAO.socio.map((escopo) => ({ usuarioId: socio, escopo })));
  app = montar();
});
async function chamar(caminho, corpo, { quem, em = app, metodo = 'POST' } = {}) {
  const headers = { 'content-type': 'application/json', 'idempotency-key': randomUUID(), 'x-forwarded-for': '1.1.1.1' };
  if (quem) headers.authorization = `Bearer ${quem}`;
  const r = await em.handle(new Request(`http://local${caminho}`, { method: metodo, headers, body: metodo === 'GET' ? undefined : JSON.stringify(corpo ?? {}) }));
  return { status: r.status, corpo: await r.json() };
}
async function clienteComContrato(email) {
  const [c] = await db.insert(schema.contato).values({ nome: email, email, origem: 'presencial' }).returning();
  const [o] = await db.insert(schema.oportunidade).values({ contatoId: c.id, estado: 'contrato_assinado', origem: 'presencial' }).returning();
  await db.insert(schema.contrato).values({ contatoId: c.id, oportunidadeId: o.id, objeto: `Sistema ${email}`, valorTotalCentavos: 1000,
    dataAssinatura: '2026-12-15', prazoDiasCorridos: 30, diasGarantia: 30, estadoProjeto: 'entregue' });
  return c.id;
}
const liberar = (id, opcoes = { quem: socio }) => chamar(`/api/contatos/${id}/liberar-acesso`, {}, opcoes);
const tokenDe = (r) => r.corpo.linkConvite.split('#')[1];
const consultar = (token) => chamar('/api/publico/convite/consultar', { token });
const definir = (token, novaSenha = 'Portal-Cliente-2026') => chamar('/api/publico/convite/definir-senha', { token, novaSenha });

test('Endereço do convite: produção recusa local, HTTP ou ausente, e não grava nada', async () => {
  assert.equal(urlPublica(env), 'https://arkosys.vercel.app');
  assert.equal(urlPublica({}), 'http://localhost:5173', 'fora da Vercel pode ser local');
  for (const URL_PUBLICA of [undefined, '', 'http://localhost:3000', 'https://localhost', 'https://127.0.0.1', 'https://[::1]', 'http://arkosys.vercel.app', 'x']) {
    assert.throws(() => urlPublica({ VERCEL: '1', URL_PUBLICA }), /URL_PUBLICA/, String(URL_PUBLICA));
  }
  const id = await clienteComContrato('config@example.com');
  const antes = contas;
  const r = await liberar(id, { quem: socio, em: montar({ VERCEL: '1', URL_PUBLICA: 'http://localhost:3000' }) });
  assert.equal(r.corpo.codigo, 'endereco_publico_invalido');
  assert.equal(contas, antes);
});

test('Reemissão: invalida o anterior, sem duplicar usuário, contato ou contrato', async () => {
  const id = await clienteComContrato('a@example.com');
  const r1 = await liberar(id); const r2 = await liberar(id);
  assert.equal(r1.status, 201); assert.equal(r2.status, 201, JSON.stringify(r2.corpo));
  assert.ok(r2.corpo.linkConvite.startsWith('https://arkosys.vercel.app/convite#'));
  assert.equal(r1.corpo.usuarioId, r2.corpo.usuarioId);
  assert.equal((await consultar(tokenDe(r1))).corpo.codigo, 'convite_revogado');
  assert.equal((await definir(tokenDe(r1))).status, 410);
  assert.equal((await db.select().from(schema.usuario).where(eq(schema.usuario.clienteId, id))).length, 1);
  assert.equal((await chamar(`/api/contatos/${id}`, null, { quem: socio, metodo: 'GET' })).corpo.acessoPortal, 'convite_pendente');

  // Abrir (ou a prévia do WhatsApp abrir) não consome; senha recusada também não.
  for (let i = 0; i < 3; i++) assert.equal((await consultar(tokenDe(r2))).corpo.email, 'a@example.com');
  const curta = await definir(tokenDe(r2), 'curta');
  assert.equal(curta.status, 422); assert.match(curta.corpo.mensagem, /pelo menos 12 caracteres/);
  assert.equal((await definir(tokenDe(r2))).status, 200);
  assert.equal(senhas.get(r2.corpo.usuarioId), 'Portal-Cliente-2026');

  const usado = await definir(tokenDe(r2), 'Outra-Senha-2026');
  assert.equal(usado.corpo.codigo, 'convite_usado'); assert.match(usado.corpo.mensagem, /novo convite/);
  assert.equal(senhas.get(r2.corpo.usuarioId), 'Portal-Cliente-2026');
  assert.equal((await liberar(id)).status, 409, 'quem já tem senha não recebe outro convite');
});

test('Uso simultâneo: só um define a senha', async () => {
  const t = tokenDe(await liberar(await clienteComContrato('corrida@example.com')));
  const rs = await Promise.all([definir(t), definir(t, 'Segunda-Senha-2026')]);
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 410]);
});

test('Convite vencido, inválido ou de acesso desativado não concede acesso e orienta', async () => {
  const r = await liberar(await clienteComContrato('venc@example.com'));
  const antes = agora; agora = new Date(agora.getTime() + 72 * 3_600_000);
  const v = await definir(tokenDe(r)); agora = antes;
  assert.equal(v.corpo.codigo, 'convite_expirado'); assert.match(v.corpo.mensagem, /novo convite/);
  for (const t of ['', null, 'x', 'A'.repeat(43), { a: 1 }]) assert.equal((await consultar(t)).corpo.codigo, 'convite_invalido');
  await db.update(schema.usuario).set({ ativo: false }).where(eq(schema.usuario.id, r.corpo.usuarioId));
  assert.equal((await definir(tokenDe(r))).status, 410);
});

test('Autorização e isolamento: cliente não gera convite; e-mail de outro acesso não é vinculado', async () => {
  const a = await clienteComContrato('iso-a@example.com'); const b = await clienteComContrato('iso-b@example.com');
  const r = await liberar(a); await definir(tokenDe(r));
  for (const alvo of [a, b]) assert.equal((await liberar(alvo, { quem: r.corpo.usuarioId })).status, 403);
  assert.equal((await liberar(b, {})).status, 401);
  const meu = await chamar('/api/portal/meu-projeto', null, { quem: r.corpo.usuarioId, metodo: 'GET' });
  assert.deepEqual(meu.corpo.projetos.map((p) => p.objeto), ['Sistema iso-a@example.com']);
  const c = await clienteComContrato('s@t.local'); // mesmo e-mail de um sócio
  assert.equal((await liberar(c)).status, 409);
});

test('Sigilo: token e senha não ficam em Eventos, idempotência, convite nem log', async () => {
  const original = console.error; let log = ''; console.error = (...a) => { log += a.join(' '); };
  let t;
  try {
    t = tokenDe(await liberar(await clienteComContrato('sigilo@example.com')));
    const falha = autenticacaoAdmin.trocarSenha;
    autenticacaoAdmin.trocarSenha = async () => { throw new Error(`falhou ${t}`); };
    const erro = await definir(t, 'Senha-Secreta-2026'); autenticacaoAdmin.trocarSenha = falha;
    assert.equal(erro.status, 500); assert.ok(!JSON.stringify(erro.corpo).includes(t));
    assert.equal((await definir(t, 'Senha-Secreta-2026')).status, 200, 'falha não gasta o convite');
  } finally { console.error = original; }
  const tudo = JSON.stringify([await db.select().from(schema.evento), await db.select().from(schema.chaveIdempotencia), await db.select().from(schema.convite)]) + log;
  assert.ok(!tudo.includes(t) && !tudo.includes('Senha-Secreta-2026'));
});

test('Nenhum código gera link de autenticação do Supabase', () => {
  for (const pasta of ['server', 'src', 'api']) {
    for (const f of readdirSync(pasta, { recursive: true }).filter((x) => /\.jsx?$/.test(x))) {
      const codigo = readFileSync(join(pasta, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*/g, '');
      assert.doesNotMatch(codigo, /generateLink|inviteUserByEmail|resetPasswordForEmail|signInWithOtp|signInWithOAuth|auth\.signUp|emailRedirectTo/, f);
    }
  }
});

test('Páginas não carregam recurso do Google (fontes): nenhum IP de visitante vai a terceiro sem aviso', () => {
  for (const f of ['index.html', ...readdirSync('src', { recursive: true }).filter((x) => /\.(jsx?|css)$/.test(x)).map((x) => join('src', x))]) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /googleapis\.com|gstatic\.com|googletagmanager/, f);
  }
});
