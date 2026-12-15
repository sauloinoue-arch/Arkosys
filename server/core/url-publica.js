// Endereço público usado nos links enviados a clientes. Vem só da configuração do ambiente (URL_PUBLICA).
// Em qualquer implantação na Vercel, endereço ausente, sem HTTPS ou local é recusado ANTES de gerar o link:
// em 15/12/2026 um convite de produção saiu apontando para localhost:3000.
import { ErroApi } from './erros.js';

const LOCAL = /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|\[?::1\]?$)|\.(local|localhost|test)$/i;

export function urlPublica(env) {
  const implantado = Boolean(env.VERCEL || env.VERCEL_ENV);
  const bruto = env.URL_PUBLICA || (implantado ? '' : 'http://localhost:5173');
  let url = null;
  try { url = new URL(bruto); } catch { /* tratado abaixo */ }
  if (!url || (implantado && (url.protocol !== 'https:' || LOCAL.test(url.hostname)))) {
    throw new ErroApi(500, 'endereco_publico_invalido', 'O endereço público do sistema não está configurado corretamente (URL_PUBLICA). Nenhum link foi gerado.');
  }
  return url.origin;
}
