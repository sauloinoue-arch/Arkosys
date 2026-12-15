// Estados e transições do funil comercial.
// Origem: descrição do processo pelo usuário em 17/11/2026 e acréscimos da etapa 5
// (cadastro no site → orçamento gerado). Na Fase 1, toda transição é feita por pessoa.

export const ESTADOS_ENTRADA = Object.freeze({
  site: 'cadastro_site',          // pelo site/simulador
  outros: 'contato_recebido',     // pelos demais canais, lançado à mão
});

// 'cadastro_site' também vai direto para 'reuniao_agendada' (como 'contato_recebido'): quem se
// cadastrou no site sem gerar orçamento ficava sem caminho até o contrato, porque
// 'orcamento_gerado' só é criado pelo simulador (reteste 15/12/2026: nenhum estado sem saída).
const SEQUENCIA = {
  cadastro_site: ['orcamento_gerado', 'reuniao_agendada'],
  orcamento_gerado: ['reuniao_agendada'],
  contato_recebido: ['reuniao_agendada'],
  reuniao_agendada: ['reuniao_realizada'],
  reuniao_realizada: ['proposta_contrato_enviados'],
  proposta_contrato_enviados: ['contrato_assinado'],
  contrato_assinado: [],
  aguardando_retorno: [],         // retorno tratado à parte: volta ao estado anterior
  desistiu: [],                   // encerrado
};

const ABERTOS = new Set(Object.keys(SEQUENCIA).filter((e) => !['contrato_assinado', 'aguardando_retorno', 'desistiu'].includes(e)));

/**
 * Diz se a transição é permitida.
 * - Sequência normal: só para o próximo estado.
 * - Qualquer estado aberto pode ir para 'aguardando_retorno' ou 'desistiu'.
 * - 'aguardando_retorno' só pode voltar ao estado anterior ou ir para 'desistiu'.
 */
export function transicaoPermitida({ de, para, estadoAnterior }) {
  if (de === para) return false;
  if (ABERTOS.has(de) && (para === 'aguardando_retorno' || para === 'desistiu')) return true;
  if (de === 'aguardando_retorno') return para === 'desistiu' || (estadoAnterior && para === estadoAnterior);
  return (SEQUENCIA[de] ?? []).includes(para);
}

// Transições que a mudança simples de estado aceita (as outras são feitas por rotas próprias:
// 'orcamento_gerado' pelo simulador, 'contrato_assinado' pelo registro do contrato).
const MANUAIS = ['reuniao_agendada', 'reuniao_realizada', 'proposta_contrato_enviados', 'aguardando_retorno', 'desistiu', 'cadastro_site', 'contato_recebido'];

/**
 * Mudança que uma pessoa pode pedir na ficha. 'orcamento_gerado' só entra como retorno de
 * 'aguardando_retorno'; sem isso, quem esperava resposta do orçamento só podia ir para 'desistiu'.
 */
export function mudancaManualPermitida({ de, para, estadoAnterior }) {
  if (!transicaoPermitida({ de, para, estadoAnterior })) return false;
  return MANUAIS.includes(para) || (para === 'orcamento_gerado' && de === 'aguardando_retorno');
}

/** Lista calculada na API para a tela só exibir os botões válidos (R1). */
export function proximosEstados(op) {
  return Object.keys(SEQUENCIA).filter((para) => mudancaManualPermitida({ de: op.estado, para, estadoAnterior: op.estadoAnterior }));
}
