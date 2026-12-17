// Prazos do aviso de privacidade: o que o texto promete, a rotina cumpre.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq } from 'drizzle-orm';
import * as s from '../server/db/schema.js';
import { criarApp } from '../server/app.js';
import { carregarConsumidor } from '../server/core/auth.js';
import { ESCOPOS_PADRAO } from '../server/core/escopos.js';
import { DIAS_IP, executarRetencao, MESES_SEM_CONTRATACAO, somarMeses } from '../server/regras/retencao.js';

let db, socio; const agora = new Date('2027-06-20T07:00:00Z');
const antigo = new Date('2026-12-19T12:00:00Z'); const recente = new Date('2026-12-21T12:00:00Z');
let apagados = []; let falhar = false;
const armazenamento = { async excluir(c) { if (falhar) throw new Error('x'); apagados.push(...c); } };
before(async () => {
  db = drizzle(new PGlite(), { schema: s }); await migrate(db, { migrationsFolder: './server/db/migracoes' });
  socio = randomUUID(); await db.insert(s.usuario).values({ id: socio, nome: 'S', email: 's@t.local', tipo: 'socio' });
  await db.insert(s.usuarioEscopo).values(ESCOPOS_PADRAO.socio.map((escopo) => ({ usuarioId: socio, escopo })));
});
async function contato(nome, em, { opEm = em, contrato = false, doc = false } = {}) {
  const [c] = await db.insert(s.contato).values({ nome, email: `${nome}@t.local`, origem: 'presencial', criadoEm: em, atualizadoEm: em }).returning();
  const [o] = await db.insert(s.oportunidade).values({ contatoId: c.id, estado: 'orcamento_gerado', origem: 'presencial', criadoEm: em, atualizadoEm: opEm }).returning();
  await db.insert(s.orcamento).values({ contatoId: c.id, oportunidadeId: o.id, itens: [], totalCentavos: 1, versaoTabela: 1, textoAviso: 'x', criadoEm: em });
  if (contrato) await db.insert(s.contrato).values({ contatoId: c.id, oportunidadeId: o.id, objeto: 'x', valorTotalCentavos: 1, dataAssinatura: '2026-12-01', prazoDiasCorridos: 30, diasGarantia: 30, estadoProjeto: 'aguardando_primeiro_pagamento' });
  if (doc) await db.insert(s.documento).values({ contatoId: c.id, tipo: 'proposta', nomeArquivo: 'p.pdf', caminho: `clientes/${c.id}/p.pdf`, enviadoPor: socio, criadoEm: em });
  return c.id;
}
const existe = async (id) => (await db.select().from(s.contato).where(eq(s.contato.id, id))).length === 1;

test('Texto do aviso e rotina usam os mesmos prazos', () => {
  const t = readFileSync('src/paginas/Privacidade.jsx', 'utf8');
  assert.ok(t.includes(`${MESES_SEM_CONTRATACAO} meses após o último contato`) && t.includes(`IP: ${DIAS_IP} dias`));
  assert.equal(somarMeses(new Date('2026-08-31T10:00:00Z'), 6).toISOString().slice(0, 10), '2027-02-28');
});

test('Apaga só quem não contratou e está parado há 6 meses, com arquivos', async () => {
  const velho = await contato('velho', antigo, { doc: true });
  const ativo = await contato('ativo', antigo, { opEm: recente });
  const cliente = await contato('cliente', antigo, { contrato: true, doc: true });
  falhar = true; await executarRetencao({ db, armazenamento, agora }); assert.ok(await existe(velho), 'falha no arquivo preserva o cadastro');
  falhar = false; assert.equal((await executarRetencao({ db, armazenamento, agora })).excluidos, 1);
  assert.deepEqual([await existe(velho), await existe(ativo), await existe(cliente)], [false, true, true]);
  assert.deepEqual(apagados, [`clientes/${velho}/p.pdf`]);
  const [e] = await db.select().from(s.evento).where(eq(s.evento.entidadeId, velho));
  assert.equal(e.acao, 'excluir_por_prazo');
});

test('Rotina pela API: IP e respostas com mais de 30 dias somem; uma vez por dia; exige segredo se houver', async () => {
  const dia = (n) => new Date(agora.getTime() - n * 86_400_000);
  await db.insert(s.limiteEnvio).values([{ chave: 'ip:1.1.1.1', janela: dia(31), total: 1 }, { chave: 'ip:2.2.2.2', janela: dia(29), total: 1 }]);
  await db.insert(s.chaveIdempotencia).values({ chave: randomUUID(), consumidor: 'publico:1.1.1.1', operacao: 'x', hashRequisicao: 'h', resposta: {}, criadaEm: dia(31) });
  const ir = (env, h = {}) => criarApp({ db, armazenamento, env, agora: () => agora, resolverConsumidor: async () => null })
    .handle(new Request('http://l/api/rotinas/retencao', { headers: h }));
  assert.equal((await ir({ CRON_SECRET: 'z' })).status, 401);
  const r = await ir({}); assert.deepEqual(await r.json(), { ok: true });
  assert.deepEqual((await db.select().from(s.limiteEnvio)).map((x) => x.chave).sort(), ['ip:2.2.2.2', 'rotina:retencao']);
  assert.equal((await db.select().from(s.chaveIdempotencia)).length, 0);
  const outro = await contato('outro', antigo); await ir({}); assert.ok(await existe(outro), 'segunda chamada no mesmo dia não roda');
});

test('Eventos não guardam nome, e-mail, telefone nem nome de arquivo; alerta avisa antes de excluir', async () => {
  const app = criarApp({ db, armazenamento, env: {}, agora: () => agora, resolverConsumidor: async () => carregarConsumidor(db, socio) });
  const r = await app.handle(new Request('http://l/api/contatos', { method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': randomUUID() },
    body: JSON.stringify({ nome: 'Fulano Sigiloso', email: 'fulano@t.local', telefone: '98999990000', origem: 'whatsapp', textoExterno: 'mensagem privada' }) }));
  assert.equal(r.status, 201);
  const ev = JSON.stringify(await db.select().from(s.evento));
  for (const x of ['Fulano', 'fulano@', '98999990000', 'mensagem privada']) assert.ok(!ev.includes(x), x);
  const al = await (await app.handle(new Request('http://l/api/alertas'))).json();
  assert.ok(al.itens.some((a) => a.tipo === 'exclusao_por_prazo' && a.cliente === 'ativo' && a.diasRestantes === 1));
  assert.ok(!al.itens.some((a) => a.tipo === 'exclusao_por_prazo' && a.cliente === 'cliente'));
});

test('Site não promete propriedade do sistema nem mostra selo de rascunho', () => {
  for (const f of ['src/conteudo/home.js', 'src/conteudo/produtos.js', 'src/paginas/publicas.jsx', 'src/paginas/Privacidade.jsx']) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /código de propriedade|pertence à sua empresa|detém a propriedade|Código proprietário|Rascunho para aprovação|PENDENTE/, f);
  }
});
