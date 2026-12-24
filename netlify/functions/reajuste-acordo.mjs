export function aniversarioAcordo(data, ano) {
  const [, mes, dia] = String(data).slice(0, 10).split('-').map(Number);
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return `${ano}-${String(mes).padStart(2, '0')}-${String(Math.min(dia, ultimoDia)).padStart(2, '0')}`;
}

/* Correção de acordo (Luis 23/12/2026): corrige junto com todo mundo, na virada do ano (1º de janeiro),
   só depois de o acordo completar 12 meses. Acordo de 17/11/2026 completa 12 meses em 17/11/2027,
   então a primeira correção é a de janeiro/2028, para as parcelas que vencem a partir de 01/01/2028. */
export function primeiroAnoReajuste(data) {
  const d = String(data).slice(0, 10), y = Number(d.slice(0, 4));
  return d.slice(5) === '01-01' ? y + 1 : y + 2;
}

export function valorReajustadoAcordo(valor, vencimento, data, reajustes) {
  let atualizado = Number(valor);
  if (!data || !vencimento || reajustes == null) return { valor: atualizado };
  const venc = String(vencimento).slice(0, 10);
  for (let ano = primeiroAnoReajuste(data); `${ano}-01-01` <= venc; ano++) {
    if (!Object.hasOwn(reajustes, ano)) return { valor: atualizado, anoPendente: ano };
    atualizado = Math.round(atualizado * (1 + Number(reajustes[ano]) / 100) * 100) / 100;
  }
  return { valor: atualizado };
}
