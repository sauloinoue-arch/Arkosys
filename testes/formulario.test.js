// Defeitos provados no teste de ponta a ponta de 15/12/2026 (E12, E13 e queda de sessão).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { campoFaltando, dataHoraFortaleza, destinoDaFalha, faltaParaContrato, MENSAGEM_SOMA_PARCELAS, somaDasParcelasConfere, validarMudancaDeEstado } from '../src/lib/formulario.js';
import { proximosEstados } from '../server/regras/funil.js';
import { criarApp } from '../server/app.js';

test('Mudar estado: mensagens exatas junto ao campo', () => {
  assert.deepEqual(validarMudancaDeEstado({ para: 'reuniao_agendada', dataReuniao: '' }), { campo: 'dataReuniao', mensagem: 'Informe a data da reunião.' });
  assert.equal(validarMudancaDeEstado({ para: '' }).mensagem, 'Selecione o novo estado.');
  assert.equal(validarMudancaDeEstado({ para: 'reuniao_agendada', dataReuniao: '2026-12-16T10:00' }), null);
  assert.equal(campoFaltando([{ nome: 'a', rotulo: 'Nome' }, { nome: 'b', rotulo: 'X', opcional: true }], { a: ' ', b: '' }).campo, 'a');
});

test('Data da reunião: horário de Fortaleza em qualquer fuso do aparelho', () => {
  assert.equal(dataHoraFortaleza('2026-12-16T10:00'), '2026-12-16T13:00:00.000Z');
  assert.equal(dataHoraFortaleza('2026-12-16T22:30:00'), '2026-12-17T01:30:00.000Z');
  assert.equal(dataHoraFortaleza(''), undefined);
});

test('Funil: quem aguarda retorno do orçamento pode voltar; orçamento não é criado à mão', () => {
  assert.deepEqual(proximosEstados({ estado: 'aguardando_retorno', estadoAnterior: 'orcamento_gerado' }).sort(), ['desistiu', 'orcamento_gerado']);
  // Cadastro no site sem orçamento agenda reunião direto (antes ficava sem saída até o contrato).
  assert.deepEqual(proximosEstados({ estado: 'cadastro_site' }).sort(), ['aguardando_retorno', 'desistiu', 'reuniao_agendada']);
  assert.deepEqual(proximosEstados({ estado: 'orcamento_gerado' }).sort(), ['aguardando_retorno', 'desistiu', 'reuniao_agendada']);
  assert.deepEqual(proximosEstados({ estado: 'contrato_assinado' }), []);
});

test('Sessão: só 401 leva ao login; falha de banco ou rede não desloga', () => {
  assert.equal(destinoDaFalha(401), 'entrar');
  for (const s of [0, 403, 500, 503, undefined]) assert.equal(destinoDaFalha(s), 'tentar_de_novo');
});

test('Nenhuma tela usa janela nativa, e o erro 500 traz a mesma referência na tela e no log', async () => {
  const arquivos = readdirSync('src', { recursive: true }).filter((f) => /\.jsx?$/.test(f));
  for (const f of arquivos) {
    const codigo = readFileSync(join('src', f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    assert.doesNotMatch(codigo, /window\.(confirm|alert|prompt)\(/, f);
  }
  const original = console.error; let linha = '';
  console.error = (...a) => { linha = a.join(' '); };
  try {
    const app = criarApp({ db: { execute: async () => { throw Object.assign(new Error('segredo'), { code: '42P01' }); } }, resolverConsumidor: async () => null });
    const { mensagem } = await (await app.handle(new Request('http://local/api/saude'))).json();
    const ref = /referência (\w{8})/.exec(mensagem)[1];
    assert.ok(linha.includes(ref) && linha.includes('/api/saude') && linha.includes('42P01'));
    assert.ok(!linha.includes('segredo') && !mensagem.includes('segredo'));
  } finally { console.error = original; }
});

test('Contrato: todo estado aberto chega a "Proposta e contrato enviados" pelas mudanças da ficha', () => {
  // Percorre só mudanças que a ficha oferece (proximosEstados), sem voltar a estados já vistos.
  const alcanca = (estado, vistos = new Set()) => {
    if (estado === 'proposta_contrato_enviados') return true;
    vistos.add(estado);
    return proximosEstados({ estado, estadoAnterior: null })
      .filter((e) => !vistos.has(e) && e !== 'aguardando_retorno' && e !== 'desistiu')
      .some((e) => alcanca(e, vistos));
  };
  for (const e of ['cadastro_site', 'orcamento_gerado', 'contato_recebido', 'reuniao_agendada', 'reuniao_realizada']) {
    assert.ok(alcanca(e), `${e} não chega ao estado que libera o contrato`);
  }
  // Aguardando retorno volta ao anterior e segue dali.
  assert.ok(proximosEstados({ estado: 'aguardando_retorno', estadoAnterior: 'reuniao_agendada' }).includes('reuniao_agendada'));
});

test('Contrato: a ficha diz o que falta para liberar o registro', () => {
  assert.equal(faltaParaContrato({ estado: 'orcamento_gerado' }),
    'O registro do contrato assinado é liberado em "Proposta e contrato enviados". Falta avançar, em "Novo estado": Reunião agendada → Reunião realizada → Proposta e contrato enviados.');
  assert.match(faltaParaContrato({ estado: 'reuniao_realizada' }), /Falta avançar, em "Novo estado": Proposta e contrato enviados\.$/);
  assert.match(faltaParaContrato({ estado: 'aguardando_retorno', estadoAnterior: 'reuniao_agendada' }), /volte para "Reunião agendada"/);
  assert.match(faltaParaContrato({ estado: 'desistiu' }), /não aceita registro de contrato/);
  assert.equal(faltaParaContrato({ estado: 'proposta_contrato_enviados' }), null);
  assert.equal(faltaParaContrato({ estado: 'contrato_assinado' }), null);
});

test('Contrato: soma das parcelas conferida antes de enviar, com a mensagem exata', () => {
  assert.equal(MENSAGEM_SOMA_PARCELAS, 'A soma das parcelas difere do valor total.');
  assert.equal(somaDasParcelasConfere(310000, [155000, 155000]), true);
  assert.equal(somaDasParcelasConfere(310000, [155000, 150000]), false);
  assert.equal(somaDasParcelasConfere(310000, [155000, 155001]), false);
});
