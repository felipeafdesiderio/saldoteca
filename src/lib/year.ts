import { isSameTag } from "./tags";
import { entriesOfMonth, MONTH_NAMES, summarize, type Entry } from "./entries";

const yearOf = (entry: Entry) => Number(entry.date.slice(0, 4));

export function entriesOfYear(list: Entry[], year: number): Entry[] {
  return list.filter((entry) => yearOf(entry) === year);
}

/** Only months that have entries. */
export function monthsWithEntries(list: Entry[], year: number) {
  return MONTH_NAMES.map((name, month) => {
    const items = entriesOfMonth(list, year, month);
    return { name, month, items, ...summarize(items) };
  }).filter((month) => month.items.length > 0);
}

/** Adds up expenses with the same name, largest first. */
export function expensesByName(list: Entry[]) {
  const groups: { name: string; total: number }[] = [];
  for (const entry of list) {
    if (entry.type !== "expense") continue;
    const group = groups.find((group) => isSameTag(group.name, entry.description));
    if (group) group.total += entry.cents;
    else groups.push({ name: entry.description, total: entry.cents });
  }
  return groups.sort((a, b) => b.total - a.total);
}

/** Totals of every year that has entries, newest first. */
export function yearByYear(list: Entry[]) {
  return [...new Set(list.map(yearOf))]
    .sort((a, b) => b - a)
    .map((year) => ({ year, ...summarize(entriesOfYear(list, year)) }));
}
