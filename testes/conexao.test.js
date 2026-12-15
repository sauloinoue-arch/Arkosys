// Incidente de 15/12/2026: consultas simultâneas travavam no pooler e o login mostrava "Erro interno.".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPCOES_CONEXAO } from '../server/db/cliente.js';
import { criarApp } from '../server/app.js';

test('Conexão: uma consulta por vez em cada conexão, sem prepared statements e com limite de tempo', () => {
  assert.equal(OPCOES_CONEXAO.max_pipeline, 1);
  assert.equal(OPCOES_CONEXAO.prepare, false);
  assert.ok(OPCOES_CONEXAO.max >= 2);
  for (const o of ['query_timeout', 'queue_timeout', 'connect_timeout']) assert.ok(OPCOES_CONEXAO[o] > 0 && OPCOES_CONEXAO[o] <= 15, o);
});

test('API: banco sem resposta vira 503 com mensagem clara; outra falha continua 500', async () => {
  const chamar = async (code) => {
    const falha = Object.assign(new Error('Failed query'), { cause: { code } });
    const app = criarApp({ db: { execute: async () => { throw falha; } }, resolverConsumidor: async () => null });
    const r = await app.handle(new Request('http://local/api/saude'));
    return { status: r.status, codigo: (await r.json()).codigo };
  };
  for (const c of ['57014', 'QUERY_TIMEOUT', 'QUEUE_TIMEOUT']) assert.deepEqual(await chamar(c), { status: 503, codigo: 'banco_indisponivel' });
  assert.deepEqual(await chamar('42P01'), { status: 500, codigo: 'erro_interno' });
});
