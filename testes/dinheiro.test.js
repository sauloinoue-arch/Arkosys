// Valor digitado no painel → centavos (achado de 15/12/2026: "1000.00" virava R$ 100.000,00).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paraCentavos } from '../src/lib/dinheiro.js';

test('Dinheiro: formatos aceitos', () => {
  const casos = { '1550': 155000, '1550,00': 155000, '1.550,00': 155000, 'R$ 1.550,00': 155000, '1550.00': 155000,
    '1000.5': 100050, '1.550': 155000, '1.234.567,89': 123456789, '0,07': 7, '19,9': 1990, '1.875,00': 187500 };
  for (const [texto, centavos] of Object.entries(casos)) assert.equal(paraCentavos(texto), centavos, texto);
});

test('Dinheiro: formato ambíguo ou inválido é recusado', () => {
  for (const texto of ['', 'abc', '1,550.00', '1.55.0', '1550,000', '-10', '1.5500', undefined]) {
    assert.throws(() => paraCentavos(texto), /formato inválido/, String(texto));
  }
});
