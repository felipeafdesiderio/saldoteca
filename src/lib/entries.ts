import { createStore } from "./store";
import { isEntry, type Entry, type EntryType } from "./model";

export type { Entry, EntryType };

export const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

/** month goes from 0 (January) to 11 (December). */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function buildDate(year: number, month: number, day: number): string {
  const validDay = Math.min(day, daysInMonth(year, month));
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(validDay).padStart(2, "0")}`;
}

export function dayOf(entry: Entry): number {
  return Number(entry.date.slice(8, 10));
}

export function entriesOfMonth(list: Entry[], year: number, month: number): Entry[] {
  const prefix = buildDate(year, month, 1).slice(0, 8);
  return list
    .filter((entry) => entry.date.startsWith(prefix))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Withdrawals reduce what is invested, so they count as negative. */
export function signedCents(entry: Entry): number {
  return entry.withdrawal ? -entry.cents : entry.cents;
}

export function entryLabel(entry: Entry): string {
  if (entry.withdrawal) return `Resgate: ${entry.description}`;
  if (entry.installment)
    return `${entry.description} ${entry.installment.number}/${entry.installment.total}`;
  return entry.description;
}

/**
 * Installments of months that have neither arrived nor been started are commitments, not
 * spending. They stay out of the year totals until the month comes.
 */
export function splitUpcomingInstallments(list: Entry[], today: Date) {
  const currentMonth = buildDate(today.getFullYear(), today.getMonth(), 1).slice(0, 7);
  const startedMonths = new Set(
    list.filter((entry) => !entry.installment).map((entry) => entry.date.slice(0, 7)),
  );
  const isUpcoming = (entry: Entry) => {
    const month = entry.date.slice(0, 7);
    return Boolean(entry.installment) && month > currentMonth && !startedMonths.has(month);
  };
  return {
    countedEntries: list.filter((entry) => !isUpcoming(entry)),
    upcomingInstallments: list.filter(isUpcoming),
  };
}

export function sumByType(list: Entry[], type: EntryType): number {
  return list.reduce(
    (total, entry) => (entry.type === type ? total + signedCents(entry) : total),
    0,
  );
}

/** Everything invested from the first entry until the end of the given month. */
export function investedUntil(list: Entry[], year: number, month: number): number {
  const end = buildDate(year, month, 31);
  return sumByType(
    list.filter((entry) => entry.date <= end),
    "investment",
  );
}

export function summarize(list: Entry[]) {
  const earned = sumByType(list, "income");
  const spent = sumByType(list, "expense");
  const invested = sumByType(list, "investment");
  return { earned, spent, invested, remaining: earned - spent - invested };
}

const store = createStore<Entry[]>("entries", {
  defaultValue: [],
  parse: (saved) => (Array.isArray(saved) ? saved.filter(isEntry) : []),
  items: (list) => list.map((entry) => [entry.id, entry]),
});

export const useEntries = store.useStoreValue;

export function createId(): string {
  // randomUUID is missing when the site is opened over http on a local network.
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  );
}

/** Returns the created entries, including their ids. */
export function addEntries(newEntries: Omit<Entry, "id">[]): Entry[] {
  const created = newEntries.map((entry) => ({ ...entry, id: createId() }));
  store.save([...store.read(), ...created]);
  return created;
}

export function updateEntries(updated: Entry[]) {
  const byId = new Map(updated.map((entry) => [entry.id, entry]));
  store.save(store.read().map((entry) => byId.get(entry.id) ?? entry));
}

export function removeEntries(deletedEntries: Entry[]) {
  const ids = new Set(deletedEntries.map((entry) => entry.id));
  store.save(store.read().filter((entry) => !ids.has(entry.id)));
}

export function restore(deletedEntries: Entry[]) {
  store.save([...store.read(), ...deletedEntries]);
}
