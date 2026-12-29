import { MONTH_NAMES, summarize, type Entry } from "./entries";
import { createStore } from "./store";
import { isMonthKey, isCarriedOver, type Closings, type CarriedOver } from "./model";

/**
 * Closing rules:
 * - a month's balance is what came from the previous month + income - expenses - investments;
 * - a zero balance closes the month by itself;
 * - with money left over or missing, the person must allocate it or carry it over to the next
 *   month. Until then, the following months stay blocked.
 */

/** Sequential month count (year * 12 + month), so year changes need no special case. */
export type MonthIndex = number;

export const monthIndexOf = (year: number, month: number): MonthIndex => year * 12 + month;
export const yearOfIndex = (i: MonthIndex) => Math.floor(i / 12);
export const monthOfIndex = (i: MonthIndex) => i % 12;
export const monthNameOfIndex = (i: MonthIndex) => MONTH_NAMES[monthOfIndex(i)].toLowerCase();

const store = createStore<Closings>("closings", {
  defaultValue: {},
  parse: (saved) =>
    typeof saved === "object" && saved !== null
      ? Object.fromEntries(
          Object.entries(saved).filter(
            (pair): pair is [string, CarriedOver] => isMonthKey(pair[0]) && isCarriedOver(pair[1]),
          ),
        )
      : {},
  items: (all) => Object.entries(all),
});

const NO_CLOSINGS: Closings = {};

export function useClosings(): Closings {
  return store.useStoreValue() ?? NO_CLOSINGS;
}

export function carryOver(monthIndex: MonthIndex, balance: number) {
  store.save({ ...store.read(), [monthIndex]: balance > 0 ? "surplus" : "shortfall" });
}

export function reopenMonth(monthIndex: MonthIndex) {
  const remainingClosings = { ...store.read() };
  delete remainingClosings[monthIndex];
  store.save(remainingClosings);
}

export type MonthBalance = {
  /** Amount brought from the previous month (negative for a shortfall). */
  carriedIn: number;
  /** Month it came from. */
  origin: MonthIndex | null;
  balance: number;
  /** The person carried this balance over to the next month. */
  carriedOver: boolean;
};

export type PendingMonth = { monthIndex: MonthIndex; balance: number };

export function calculateBalances(entries: Entry[], closings: Closings) {
  const byMonth = new Map<MonthIndex, Entry[]>();
  for (const entry of entries) {
    const monthIndex = monthIndexOf(
      Number(entry.date.slice(0, 4)),
      Number(entry.date.slice(5, 7)) - 1,
    );
    const entriesOfMonth = byMonth.get(monthIndex);
    if (entriesOfMonth) entriesOfMonth.push(entry);
    else byMonth.set(monthIndex, [entry]);
  }

  // Months without entries do not need closing: the balance just passes through.
  const balances = new Map<MonthIndex, MonthBalance>();
  let carriedIn = 0;
  let origin: MonthIndex | null = null;
  let pending: PendingMonth | null = null;

  for (const monthIndex of [...byMonth.keys()].sort((a, b) => a - b)) {
    const balance = carriedIn + summarize(byMonth.get(monthIndex)!).remaining;
    const carriedOver =
      balance !== 0 && closings[monthIndex] === (balance > 0 ? "surplus" : "shortfall");
    balances.set(monthIndex, { carriedIn, origin, balance, carriedOver });
    if (balance !== 0 && !carriedOver) {
      pending = { monthIndex, balance };
      break;
    }
    carriedIn = balance;
    origin = balance === 0 ? null : monthIndex;
  }

  function balanceOf(monthIndex: MonthIndex): MonthBalance {
    const own = balances.get(monthIndex);
    if (own) return own;
    let previous: [MonthIndex, MonthBalance] | null = null;
    for (const pair of balances) if (pair[0] < monthIndex) previous = pair;
    const balance = previous?.[1].balance ?? 0;
    return {
      carriedIn: balance,
      origin: balance ? previous![0] : null,
      balance,
      carriedOver: false,
    };
  }

  /** Earlier month that still needs closing, or null if this month is open. */
  function blockerOf(monthIndex: MonthIndex): PendingMonth | null {
    return pending && monthIndex > pending.monthIndex ? pending : null;
  }

  return { balanceOf, blockerOf };
}
