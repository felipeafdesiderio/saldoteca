// Todo valor é guardado em centavos (número inteiro) para nunca errar conta por arredondamento.

const formatoCompleto = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatoCurto = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0,
});

export function formatarReais(centavos: number): string {
  return formatoCompleto.format(centavos / 100);
}

/** Versão curta, sem centavos, usada nas abas dos meses. */
export function formatarCurto(centavos: number): string {
  return formatoCurto.format(Math.trunc(centavos / 100));
}

/** Para preencher o campo de valor ao editar: 350050 vira "3.500,50". */
export function centavosParaCampo(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
}

/**
 * Lê o que a pessoa digitou: "3500", "3.500", "3500,50", "R$ 3.500,50" ou "3500.50".
 * Devolve null se não for um valor maior que zero.
 */
export function lerValor(texto: string): number | null {
  let limpo = texto.replace(/R\$|\s/g, "");
  if (limpo.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{0,2})?$/.test(limpo)) return null;
    limpo = limpo.replace(/\./g, "").replace(",", ".");
  }
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(limpo)) return null;
  const centavos = Math.round(Number(limpo) * 100);
  return centavos > 0 ? centavos : null;
}
