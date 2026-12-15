// Conexão de produção com o Postgres do Supabase pelo pooler compartilhado.
// Fonte: https://supabase.com/docs/guides/database/drizzle (consultado em 17/11/2026):
// usar a URI do "Shared pooler" em DATABASE_URL e `prepare: false`.
// A credencial vive só na variável de ambiente (Restrição 11).
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema.js';

// Por que cada opção existe (incidente de 15/12/2026: login com "Erro interno." e telas travadas 300 s):
// - max_pipeline 1: por padrão o postgres.js envia a próxima consulta sem esperar o fim da anterior, na
//   mesma conexão. No pooler em modo transação (porta 6543) isso mistura mensagens e a consulta nunca
//   termina. Cada conexão passa a ter uma consulta por vez; max 3 mantém o paralelismo das telas.
// - query_timeout / queue_timeout / connect_timeout (segundos): se o banco não responder, a chamada falha
//   logo e a conexão presa é descartada, em vez de segurar a função até o limite da Vercel.
export const OPCOES_CONEXAO = Object.freeze({
  prepare: false, max: 3, max_pipeline: 1, idle_timeout: 20, connect_timeout: 10, query_timeout: 12, queue_timeout: 12,
});

let instancia;
export function obterDb(env = process.env) {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL não configurada');
  if (!instancia) {
    validarEndereco(env.DATABASE_URL);
    const sql = postgres(env.DATABASE_URL, { ...OPCOES_CONEXAO });
    instancia = drizzle(sql, { schema });
  }
  return instancia;
}

// Confere o formato sem nunca repetir o valor (que contém a senha) em mensagem ou log.
// Falha típica: senha com @ # / ? % sem codificação, que desloca o "host" para dentro da senha.
export function validarEndereco(url) {
  let u;
  try { u = new URL(url); } catch { throw new Error('DATABASE_URL inválida: formato não reconhecido'); }
  if (!/^postgres(ql)?:$/.test(u.protocol)) throw new Error('DATABASE_URL inválida: protocolo deve ser postgresql://');
  if (!u.hostname.endsWith('.pooler.supabase.com')) {
    throw new Error('DATABASE_URL inválida: o endereço não é o do pooler do Supabase. Se a senha tiver @ # / ? %, eles precisam ser codificados.');
  }
  if (u.port !== '6543') throw new Error('DATABASE_URL inválida: use a porta 6543 (Transaction pooler)');
}
