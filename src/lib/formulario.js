// Regras de formulário sem tela: testáveis fora do navegador (testes/formulario.test.js).

/** Data e hora digitadas são sempre de São Luís/Fortaleza (UTC-3, sem horário de verão), em qualquer aparelho. */
export const dataHoraFortaleza = (valor) => (valor ? new Date(`${valor.slice(0, 16)}:00-03:00`).toISOString() : undefined);

/** Validação da mudança de estado. Devolve { campo, mensagem } ou null. */
export function validarMudancaDeEstado(v) {
  if (!v.para) return { campo: 'para', mensagem: 'Selecione o novo estado.' };
  if (v.para === 'reuniao_agendada' && !v.dataReuniao) return { campo: 'dataReuniao', mensagem: 'Informe a data da reunião.' };
  return null;
}

/** Primeiro campo obrigatório vazio, com a mensagem a mostrar junto dele. */
export function campoFaltando(campos, valores) {
  const c = campos.find((x) => !x.opcional && !String(valores[x.nome] ?? '').trim());
  return c ? { campo: c.nome, mensagem: `Preencha o campo "${c.rotulo}".` } : null;
}

/** O que a tela faz com uma falha ao carregar o perfil: só sessão recusada encerra o acesso. */
export function destinoDaFalha(status) {
  return status === 401 ? 'entrar' : 'tentar_de_novo';
}

export const AVISO_SESSAO_EXPIRADA = 'Sua sessão expirou. Entre novamente.';

// Registro do contrato assinado: liberado só em 'proposta_contrato_enviados' (regra da API em
// server/rotas/contratos.js). A ficha diz o que falta em vez de esconder o botão em silêncio
// (reteste 15/12/2026: "sem caminho para registrar contrato").
export const ESTADO_QUE_LIBERA_CONTRATO = 'proposta_contrato_enviados';
const ROTULO = {
  orcamento_gerado: 'Orçamento gerado', reuniao_agendada: 'Reunião agendada', reuniao_realizada: 'Reunião realizada',
  proposta_contrato_enviados: 'Proposta e contrato enviados',
};
const CAMINHO = {
  cadastro_site: ['reuniao_agendada', 'reuniao_realizada', 'proposta_contrato_enviados'],
  orcamento_gerado: ['reuniao_agendada', 'reuniao_realizada', 'proposta_contrato_enviados'],
  contato_recebido: ['reuniao_agendada', 'reuniao_realizada', 'proposta_contrato_enviados'],
  reuniao_agendada: ['reuniao_realizada', 'proposta_contrato_enviados'],
  reuniao_realizada: ['proposta_contrato_enviados'],
};

/** Texto do que falta para liberar "Registrar contrato assinado", ou null se já está liberado ou já há contrato. */
export function faltaParaContrato(op) {
  if (op.estado === ESTADO_QUE_LIBERA_CONTRATO || op.estado === 'contrato_assinado') return null;
  if (op.estado === 'desistiu') return 'Oportunidade encerrada ("Desistiu"): não aceita registro de contrato.';
  const liberado = `O registro do contrato assinado é liberado em "${ROTULO[ESTADO_QUE_LIBERA_CONTRATO]}".`;
  if (op.estado === 'aguardando_retorno') {
    const anterior = ROTULO[op.estadoAnterior] ?? 'o estado anterior';
    return `${liberado} Primeiro volte para "${anterior}" em "Novo estado" e siga as etapas a partir dali.`;
  }
  const passos = CAMINHO[op.estado];
  if (!passos) return liberado;
  return `${liberado} Falta avançar, em "Novo estado": ${passos.map((e) => ROTULO[e]).join(' → ')}.`;
}

/** Mesma conta da API: a soma das parcelas tem de bater com o total, centavo a centavo. */
export function somaDasParcelasConfere(totalCentavos, parcelasCentavos) {
  if (!Number.isInteger(totalCentavos) || parcelasCentavos.some((v) => !Number.isInteger(v))) return true; // valor inválido: a validação do campo responde
  return parcelasCentavos.reduce((t, v) => t + v, 0) === totalCentavos;
}
export const MENSAGEM_SOMA_PARCELAS = 'A soma das parcelas difere do valor total.';
