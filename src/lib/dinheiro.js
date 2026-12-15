/**
 * Converte o valor digitado em centavos. Aceita "1550", "1550,00", "1.550,00", "R$ 1.550,00" e "1550.00".
 * Ponto seguido de exatamente 3 algarismos é separador de milhar ("1.550" = mil quinhentos e cinquenta);
 * ponto seguido de 1 ou 2 algarismos no fim é decimal. Formato ambíguo é recusado, nunca adivinhado.
 */
export function paraCentavos(texto) {
  const t = String(texto ?? '').replace(/R\$/i, '').replace(/\s/g, '');
  const m = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(t) ?? /^(\d+)\.(\d{1,2})$/.exec(t);
  if (!m) throw new Error('Valor em formato inválido. Digite assim: 1.550,00.');
  return Number(m[1].replace(/\./g, '')) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}
