/**
 * Data model and validation. Shared by the browser and the server, so it depends on neither
 * React nor the database.
 */

export type EntryType = "income" | "expense" | "investment";

export type Entry = {
  id: string;
  type: EntryType;
  description: string;
  cents: number;
  /** "2027-01-05" */
  date: string;
  /** Investments only: money that went back to the bank account. */
  withdrawal?: boolean;
  /** Split expenses only. purchaseId is shared by all installments of a purchase. */
  installment?: { purchaseId: string; number: number; total: number };
};

export type Tags = Record<EntryType, string[]>;

/** Maximum the person wants to spend per month on an expense tag. */
export type Limit = { name: string; cents: number };

/** What was carried over. If a surplus becomes a shortfall (or vice versa), the app asks again. */
export type CarriedOver = "surplus" | "shortfall";
export type Closings = Record<string, CarriedOver>;

/** Everything a person has in the app. */
export type UserData = {
  entries: Entry[];
  tags: Tags;
  limits: Limit[];
  closings: Closings;
};

/** Starting point. People can delete these and create their own. */
export const DEFAULT_TAGS: Tags = {
  income: ["Salário CLT", "Segundo emprego", "Extra"],
  expense: ["Cartão de crédito", "Apartamento", "Carro", "Mercado", "Luz", "Internet"],
  investment: ["Reserva de emergência", "Tesouro Direto", "CDB"],
};

/** A single write. A null value deletes the item. */
export type Change =
  | { collection: "entries"; key: string; value: Entry | null }
  | {
      collection: "tags";
      key: string;
      value: { type: EntryType; name: string; position: number } | null;
    }
  | { collection: "limits"; key: string; value: Limit | null }
  | { collection: "closings"; key: string; value: CarriedOver | null };

const MAX_TEXT_LENGTH = 200;
const MAX_CENTS = 100_000_000_000;

type PlainObject = Record<string, unknown>;
const isPlainObject = (x: unknown): x is PlainObject => typeof x === "object" && x !== null;
const isText = (x: unknown): x is string =>
  typeof x === "string" && x.length > 0 && x.length <= MAX_TEXT_LENGTH;
const isIntegerBetween = (x: unknown, min: number, max: number): x is number =>
  Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const isCents = (x: unknown) => isIntegerBetween(x, 1, MAX_CENTS);

export const isEntryType = (x: unknown): x is EntryType =>
  x === "income" || x === "expense" || x === "investment";
export const isCarriedOver = (x: unknown): x is CarriedOver => x === "surplus" || x === "shortfall";

/** Also rejects dates that do not exist, such as February 31. */
function isDate(x: unknown): x is string {
  if (typeof x !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const date = new Date(`${x}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().startsWith(x);
}

function isInstallment(x: unknown): boolean {
  return (
    isPlainObject(x) &&
    isText(x.purchaseId) &&
    isIntegerBetween(x.number, 1, 999) &&
    isIntegerBetween(x.total, 1, 999)
  );
}

export function isEntry(x: unknown): x is Entry {
  return (
    isPlainObject(x) &&
    isText(x.id) &&
    isEntryType(x.type) &&
    isText(x.description) &&
    isCents(x.cents) &&
    isDate(x.date) &&
    (x.withdrawal === undefined || typeof x.withdrawal === "boolean") &&
    (x.installment === undefined || isInstallment(x.installment))
  );
}

export function isLimit(x: unknown): x is Limit {
  return isPlainObject(x) && isText(x.name) && isCents(x.cents);
}

/** Month index (year * 12 + month) stored as text. */
export const isMonthKey = (x: string) => /^\d{5}$/.test(x);

export const tagKey = (type: EntryType, name: string) => `${type}:${name}`;

function isChange(x: unknown): x is Change {
  if (!isPlainObject(x) || typeof x.key !== "string" || x.key.length > MAX_TEXT_LENGTH + 20) {
    return false;
  }
  const { key, value } = x;
  switch (x.collection) {
    case "entries":
      return isText(key) && (value === null || (isEntry(value) && value.id === key));
    case "tags":
      if (value === null) return isEntryType(key.split(":")[0]);
      return (
        isPlainObject(value) &&
        isEntryType(value.type) &&
        isText(value.name) &&
        isIntegerBetween(value.position, 0, 10_000) &&
        key === tagKey(value.type, value.name)
      );
    case "limits":
      return isText(key) && (value === null || (isLimit(value) && value.name === key));
    case "closings":
      return isMonthKey(key) && (value === null || isCarriedOver(value));
    default:
      return false;
  }
}

export const MAX_CHANGES_PER_REQUEST = 1000;

/** The server never trusts the browser: either everything is valid or nothing is saved. */
export function parseChanges(x: unknown): Change[] | null {
  return Array.isArray(x) && x.length <= MAX_CHANGES_PER_REQUEST && x.every(isChange) ? x : null;
}
