// Servidor MCP público e textos para IA (llms.txt / index.md): preços vêm do banco,
// orçamento traz as condições de parcelamento e os textos não divergem da tabela.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from '../server/db/schema.js';
import { criarApp } from '../server/app.js';
import { tabelaVigente } from '../server/rotas/publico.js';
import { PRECOS_REFERENCIA, llmsTxt, indexMd, cartaoMcp } from '../server/conteudo/ia.js';

let db, app;
const hoje = new Date('2026-12-08T12:00:00Z');

before(async () => {
  db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: './server/db/migracoes' });
  app = criarApp({ db, resolverConsumidor: async () => null, agora: () => hoje, env: {} });
});

async function rpc(corpo, caminho = '/mcp') {
  const r = await app.handle(new Request(`http://local${caminho}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo),
  }));
  const texto = await r.text();
  return { status: r.status, cors: r.headers.get('access-control-allow-origin'), corpo: texto ? JSON.parse(texto) : null };
}

test('Textos para IA: preços de referência iguais à tabela vigente no banco', async () => {
  const { itens } = await tabelaVigente(db);
  const banco = Object.fromEntries(itens.map((i) => [i.codigo, i.precoCentavos]));
  assert.equal(PRECOS_REFERENCIA.length, itens.length);
  for (const p of PRECOS_REFERENCIA) assert.equal(p.reais * 100, banco[p.codigo], `preço de ${p.codigo} divergente`);
});

test('Textos para IA: contato atual, sem e-mail sem MX e sem promessa de nota fiscal', () => {
  for (const texto of [llmsTxt(), indexMd(), JSON.stringify(cartaoMcp())]) {
    assert.ok(!texto.includes('atendimento@arkosys.com.br'));
    assert.ok(!/emissão de notas/i.test(texto));
  }
  assert.ok(llmsTxt().includes('atendimentoarkosys@gmail.com'));
  assert.ok(llmsTxt().includes('5598987071948'));
});

test('MCP: initialize, ping, GET e notificação', async () => {
  const ini = await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.equal(ini.status, 200);
  assert.equal(ini.cors, '*');
  assert.equal(ini.corpo.result.serverInfo.name, 'arkosys-mcp');
  assert.deepEqual((await rpc({ jsonrpc: '2.0', id: 2, method: 'ping' })).corpo.result, {});
  const notif = await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' });
  assert.equal(notif.status, 202);
  assert.equal(notif.corpo, null);
  const get = await app.handle(new Request('http://local/api/mcp'));
  assert.equal((await get.json()).name, 'arkosys-mcp');
  const opt = await app.handle(new Request('http://local/mcp', { method: 'OPTIONS' }));
  assert.equal(opt.status, 204);
});

test('MCP: simulação usa o banco e devolve parcelamento com total a prazo', async () => {
  const lista = await rpc({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
  const enumModulos = lista.corpo.result.tools[0].inputSchema.properties.addons.items.enum;
  assert.deepEqual([...enumModulos].sort(), ['agendamentos', 'app_mobile', 'financeiro', 'relatorios', 'whatsapp']);

  const r = await rpc({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'simulate_project_budget', arguments: { addons: ['financeiro', 'relatorios', 'financeiro', 'inexistente'] } } });
  const s = r.corpo.result.structuredContent;
  assert.equal(s.totalPrice, 3200);
  assert.deepEqual(s.selectedModules.map((m) => m.id).sort(), ['financeiro', 'relatorios']);
  assert.deepEqual(s.unknownModules, ['inexistente']);
  assert.equal(s.installments.count, 12);
  assert.equal(s.installments.installment, 306.67);
  assert.equal(s.installments.totalOnCredit, 3680.04);
  assert.equal(s.installments.validUntil, '2026-12-15');
  assert.match(s.disclaimer, /sem caráter vinculante/);
  assert.ok(s.whatsappQuoteUrl.startsWith('https://wa.me/5598987071948?text='));
  assert.ok(!s.selectedModules.find((m) => m.id === 'financeiro').description.includes('emissão de notas'));
});

test('MCP: contatos, recursos e erros', async () => {
  const c = await rpc({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'get_arkosys_contact_info' } });
  assert.equal(c.corpo.result.structuredContent.email, 'atendimentoarkosys@gmail.com');
  assert.equal(c.corpo.result.structuredContent.pages['sistema-erp-gestao'], 'https://www.arkosys.com.br/sistema-erp-gestao');

  const rec = await rpc({ jsonrpc: '2.0', id: 6, method: 'resources/read', params: { uri: 'arkosys://llms.txt' } });
  assert.equal(rec.corpo.result.contents[0].text, llmsTxt());

  assert.equal((await rpc({ jsonrpc: '2.0', id: 7, method: 'resources/read', params: { uri: 'file:///etc/passwd' } })).corpo.error.code, -32602);
  assert.equal((await rpc({ jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'x' } })).corpo.error.code, -32602);
  assert.equal((await rpc({ jsonrpc: '2.0', id: 9, method: 'nada' })).corpo.error.code, -32601);
  const invalido = await rpc({ ola: 1 });
  assert.equal(invalido.status, 400);
  assert.equal(invalido.corpo.error.code, -32600);
});
