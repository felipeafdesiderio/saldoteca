// Every amount is stored as integer cents, so there are never rounding errors.

const currencyFormat = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const shortFormat = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0,
});

export function formatCurrency(cents: number): string {
  return currencyFormat.format(cents / 100);
}

/** Short version without cents, used in the month tabs. */
export function formatShort(cents: number): string {
  return shortFormat.format(Math.trunc(cents / 100));
}

/** Fills the amount field when editing: 350050 becomes "3.500,50". */
export function centsToInput(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
}

/**
 * Parses what was typed: "3500", "3.500", "3500,50", "R$ 3.500,50" or "3500.50".
 * Returns null unless the amount is greater than zero.
 */
export function parseAmount(text: string): number | null {
  let cleaned = text.replace(/R\$|\s/g, "");
  if (cleaned.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{0,2})?$/.test(cleaned)) return null;
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  }
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  return cents > 0 ? cents : null;
}
