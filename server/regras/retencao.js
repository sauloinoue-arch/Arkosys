// Prazos do aviso de privacidade (aprovados por Saulo em 17/12/2026) e a rotina que os cumpre.
// Se mudar um prazo aqui, mude também o texto em src/paginas/Privacidade.jsx (testes/retencao.test.js confere).
import { eq, isNotNull, lt } from 'drizzle-orm';
import { chaveIdempotencia, contato, contrato, documento, evento, limiteEnvio, oportunidade, orcamento, usuario } from '../db/schema.js';

export const MESES_SEM_CONTRATACAO = 6;
export const DIAS_IP = 30;
const POR_EXECUCAO = 50;

export function somarMeses(data, meses) {
  const d = new Date(data);
  const dia = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return d;
}

/**
 * Contatos sem contrato e sem usuário, com a data do último movimento registrado (cadastro, orçamento,
 * mudança de estado, reunião, documento). Conversa de WhatsApp não conta: o sistema não a enxerga.
 */
export async function contatosSemContratacao(db) {
  const comContrato = new Set((await db.select({ id: contrato.contatoId }).from(contrato)).map((x) => x.id));
  const comUsuario = new Set((await db.select({ id: usuario.clienteId }).from(usuario).where(isNotNull(usuario.clienteId))).map((x) => x.id));
  const ultimo = new Map();
  const nomes = new Map();
  const ver = (id, ...datas) => { for (const d of datas) if (d && (!ultimo.has(id) || d > ultimo.get(id))) ultimo.set(id, d); };
  for (const c of await db.select().from(contato)) {
    if (comContrato.has(c.id) || comUsuario.has(c.id)) continue;
    nomes.set(c.id, c.nome); ver(c.id, c.criadoEm, c.atualizadoEm);
  }
  for (const o of await db.select().from(oportunidade)) if (nomes.has(o.contatoId)) ver(o.contatoId, o.criadoEm, o.atualizadoEm, o.dataReuniao);
  for (const o of await db.select({ contatoId: orcamento.contatoId, criadoEm: orcamento.criadoEm }).from(orcamento)) if (nomes.has(o.contatoId)) ver(o.contatoId, o.criadoEm);
  for (const d of await db.select({ contatoId: documento.contatoId, criadoEm: documento.criadoEm }).from(documento)) if (nomes.has(d.contatoId)) ver(d.contatoId, d.criadoEm);
  return [...nomes].map(([id, nome]) => ({ id, nome, excluirEm: somarMeses(ultimo.get(id), MESES_SEM_CONTRATACAO) }));
}

export async function executarRetencao({ db, armazenamento, agora }) {
  // 1. Endereço IP e respostas guardadas para repetição (podem trazer nome e e-mail).
  const corte = new Date(agora.getTime() - DIAS_IP * 86_400_000);
  await db.delete(limiteEnvio).where(lt(limiteEnvio.janela, corte));
  await db.delete(chaveIdempotencia).where(lt(chaveIdempotencia.criadaEm, corte));

  // 2. Quem não contratou.
  const vencidos = (await contatosSemContratacao(db)).filter((c) => c.excluirEm <= agora).slice(0, POR_EXECUCAO);
  let excluidos = 0;
  for (const { id } of vencidos) {
    const arquivos = await db.select({ caminho: documento.caminho }).from(documento).where(eq(documento.contatoId, id));
    // Arquivos primeiro: se o armazenamento falhar, o cadastro fica e a rotina tenta de novo no dia seguinte.
    try { if (arquivos.length) await armazenamento.excluir(arquivos.map((a) => a.caminho)); }
    catch { console.error('[retencao] arquivos não excluídos | contato:', id); continue; }
    await db.transaction(async (tx) => {
      const [c] = await tx.select({ id: contato.id }).from(contato).where(eq(contato.id, id)).for('update');
      const [k] = await tx.select({ id: contrato.id }).from(contrato).where(eq(contrato.contatoId, id)).limit(1);
      if (!c || k) return; // contratou entre a consulta e agora
      await tx.delete(documento).where(eq(documento.contatoId, id));
      await tx.delete(orcamento).where(eq(orcamento.contatoId, id));
      await tx.delete(oportunidade).where(eq(oportunidade.contatoId, id));
      await tx.delete(contato).where(eq(contato.id, id));
      await tx.insert(evento).values({ atorTipo: 'sistema', via: 'sistema', entidade: 'contato', entidadeId: id,
        acao: 'excluir_por_prazo', depois: { meses: MESES_SEM_CONTRATACAO, arquivos: arquivos.length } });
      excluidos++;
    });
  }
  return { excluidos };
}

// Campos que identificam pessoas: o registro de eventos não pode ser apagado, então eles não entram nele.
const PESSOAIS = new Set(['nome', 'nomeComercial', 'email', 'telefone', 'cidade', 'pais', 'origemDetalhe', 'idConversaExterna',
  'textoExterno', 'motivoDesistencia', 'nomeArquivo', 'caminho']);
export function semDadosPessoais(v) {
  if (Array.isArray(v)) return v.map(semDadosPessoais);
  if (!v || typeof v !== 'object' || v instanceof Date) return v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, PESSOAIS.has(k) && x != null ? '[omitido]' : semDadosPessoais(x)]));
}
