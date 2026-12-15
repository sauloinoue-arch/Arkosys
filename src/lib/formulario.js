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
