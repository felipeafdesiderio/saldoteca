"use client";

import { useState } from "react";
import { yearByYear, entriesOfYear, expensesByName, monthsWithEntries } from "@/lib/year";
import { formatCurrency } from "@/lib/money";
import { dayOf, entryLabel, summarize, sumByType, signedCents, type Entry } from "@/lib/entries";
import { ENTRY_TYPES, ENTRY_LABELS } from "./entryLabels";

type Props = {
  year: number;
  entries: Entry[];
  /** Installments of months that have not started; left out of the totals. */
  upcomingInstallments: Entry[];
  onOpenMonth: (month: number) => void;
  onOpenYear: (year: number) => void;
};

/** Read-only page: nothing here changes the entries. */
export function YearSummary({
  year,
  entries,
  upcomingInstallments,
  onOpenMonth,
  onOpenYear,
}: Props) {
  const list = entriesOfYear(entries, year);
  const total = summarize(list);
  const months = monthsWithEntries(entries, year);
  const years = yearByYear(entries);
  const upcoming = sumByType(entriesOfYear(upcomingInstallments, year), "expense");
  const largest = Math.max(1, ...months.flatMap((m) => [m.earned, m.spent]));

  return (
    <div className="rounded-b-md bg-card px-4 py-6 sm:px-10 sm:py-10">
      <h1 className="text-2xl font-bold">Resumo de {year}</h1>
      {upcoming > 0 && (
        <p className="mt-2 text-muted">
          Ainda vão vencer <strong className="text-ink">{formatCurrency(upcoming)}</strong> em
          parcelas neste ano. Elas só entram na conta quando o mês chegar.
        </p>
      )}

      {list.length === 0 ? (
        <p className="mt-3 text-muted">
          Nenhum lançamento em {year}. Quando você lançar algo em um dos meses, o resumo aparece
          aqui.
        </p>
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-x-3 sm:gap-x-6 gap-y-5 lg:grid-cols-4">
            <Total name="Entrou" value={total.earned} />
            <Total name="Saiu" value={total.spent} />
            <Total name="Guardei" value={total.earned - total.spent} />
            <Total name="Investi" value={total.invested} />
          </dl>

          <section className="mt-12" aria-labelledby="month-by-month">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 id="month-by-month" className="text-lg font-bold">
                Mês a mês
              </h2>
              <p className="text-sm text-muted">Toque em um mês para ver os lançamentos</p>
            </div>
            <div className={`${ROW_GRID} mt-3 hidden pb-2 text-sm text-muted sm:grid`} aria-hidden>
              <span />
              <span />
              <span className="flex items-center justify-end gap-2">
                <span className="size-2.5 bg-income-bar" /> Entrou
              </span>
              <span className="flex items-center justify-end gap-2">
                <span className="size-2.5 bg-expense" /> Saiu
              </span>
              <span className="text-right">Guardei</span>
              <span />
            </div>
            <div className="mt-3 border-t border-line sm:mt-0">
              {months.map((m) => (
                <details key={m.month} className="group border-b border-line">
                  <summary
                    className={`${ROW_GRID} cursor-pointer list-none items-center py-3 hover:bg-desk/40 [&::-webkit-details-marker]:hidden`}
                  >
                    <span className="col-span-2 font-semibold sm:col-span-1">{m.name}</span>
                    <span
                      className="order-last col-span-3 grid gap-0.5 sm:order-none sm:col-span-1"
                      aria-hidden
                    >
                      <Bar color="bg-income-bar" fraction={m.earned / largest} />
                      <Bar color="bg-expense" fraction={m.spent / largest} />
                    </span>
                    <Cell name="Entrou" color="bg-income-bar" value={m.earned} />
                    <Cell name="Saiu" color="bg-expense" value={m.spent} />
                    <Cell name="Guardei" value={m.earned - m.spent} />
                    <svg
                      viewBox="0 0 16 16"
                      className="order-first col-start-3 row-start-1 size-4 justify-self-end text-muted group-open:rotate-180 sm:order-none sm:col-start-auto sm:row-start-auto"
                      aria-hidden
                    >
                      <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.75" />
                    </svg>
                  </summary>
                  <div className="grid gap-x-10 gap-y-6 pt-2 pb-6 md:grid-cols-3">
                    {ENTRY_TYPES.map((type) => {
                      const items = m.items.filter((entry) => entry.type === type);
                      return (
                        <div key={type}>
                          <h3 className="flex items-center gap-2 border-b border-line pb-1.5 font-semibold">
                            <span
                              className={`size-2.5 ${ENTRY_LABELS[type].background}`}
                              aria-hidden
                            />
                            <span className="flex-1">{ENTRY_LABELS[type].title}</span>
                            {formatCurrency(sumByType(items, type))}
                          </h3>
                          <ul className="mt-1.5 grid gap-1.5 text-sm">
                            {items.map((entry) => (
                              <li key={entry.id} className="flex items-baseline gap-3">
                                <span className="min-w-0 flex-1 break-words">
                                  {entryLabel(entry)}{" "}
                                  <span className="whitespace-nowrap text-muted">
                                    dia {dayOf(entry)}
                                  </span>
                                </span>
                                <span>{formatCurrency(signedCents(entry))}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => onOpenMonth(m.month)}
                      className="min-h-10 justify-self-start font-semibold underline underline-offset-4"
                    >
                      Abrir {m.name.toLowerCase()} para editar
                    </button>
                  </div>
                </details>
              ))}
            </div>
          </section>

          <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-2">
            {total.spent > 0 && <SpendingBreakdown key={year} list={list} spent={total.spent} />}
            {years.length > 1 && (
              <section aria-labelledby="year-by-year">
                <h2 id="year-by-year" className="mb-3 text-lg font-bold">
                  Ano a ano
                </h2>
                <table className="narrow w-full text-right text-sm sm:text-base sm:[font-stretch:100%]">
                  <thead>
                    <tr className="border-b border-line text-sm text-muted">
                      <th className="pb-2 text-left font-normal">Ano</th>
                      <th className="pb-2 font-normal">Entrou</th>
                      <th className="pb-2 font-normal">Saiu</th>
                      <th className="pb-2 font-normal">Guardei</th>
                    </tr>
                  </thead>
                  <tbody>
                    {years.map((a) => (
                      <tr key={a.year} className="border-b border-line">
                        <th className="text-left">
                          {a.year === year ? (
                            <span className="grid min-h-11 content-center font-bold">{a.year}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenYear(a.year)}
                              aria-label={`Ver o resumo de ${a.year}`}
                              className="min-h-11 pr-3 font-normal underline underline-offset-4"
                            >
                              {a.year}
                            </button>
                          )}
                        </th>
                        <td>{formatCurrency(a.earned)}</td>
                        <td>{formatCurrency(a.spent)}</td>
                        <td>{formatCurrency(a.earned - a.spent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const ROW_GRID =
  "grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-[5.5rem_minmax(3rem,1fr)_7.5rem_7.5rem_7.5rem_1rem] sm:gap-x-4";

function Total({ name, value }: { name: string; value: number }) {
  return (
    <div>
      <dt className="text-muted">{name}</dt>
      <dd
        className={`wide text-[clamp(0.95rem,4.8vw,1.625rem)] font-bold whitespace-nowrap ${value < 0 ? "text-expense" : ""}`}
        data-testid={`year-${name.toLowerCase()}`}
      >
        {formatCurrency(value)}
      </dd>
    </div>
  );
}

function Bar({ color, fraction }: { color: string; fraction: number }) {
  return (
    <span className="block h-2">
      <span className={`block h-2 rounded-r-sm ${color}`} style={{ width: `${fraction * 100}%` }} />
    </span>
  );
}

function Cell({ name, value, color }: { name: string; value: number; color?: string }) {
  return (
    <span className="text-sm whitespace-nowrap sm:text-right sm:text-base">
      <span className="flex items-center gap-1.5 text-muted sm:sr-only">
        {color && <span className={`size-2 ${color}`} aria-hidden />}
        {name}{" "}
      </span>
      <span className={value < 0 ? "text-expense" : undefined}>{formatCurrency(value)}</span>
    </span>
  );
}

const INITIAL_COUNT = 8;

function SpendingBreakdown({ list, spent }: { list: Entry[]; spent: number }) {
  const [showAll, setShowAll] = useState(false);
  const groups = expensesByName(list);
  const visibleGroups = showAll ? groups : groups.slice(0, INITIAL_COUNT);

  return (
    <section aria-labelledby="spending-breakdown">
      <h2 id="spending-breakdown" className="mb-3 text-lg font-bold">
        Para onde foi o dinheiro
      </h2>
      <ul className="grid gap-3">
        {visibleGroups.map((group) => (
          <li key={group.name}>
            <div className="mb-1 flex items-baseline gap-3">
              <span className="min-w-0 flex-1 break-words">{group.name}</span>
              <span className="text-sm text-muted">{formatPercentage(group.total / spent)}</span>
              <span className="min-w-24 text-right font-semibold">
                {formatCurrency(group.total)}
              </span>
            </div>
            <Bar color="bg-expense" fraction={group.total / groups[0].total} />
          </li>
        ))}
      </ul>
      {groups.length > INITIAL_COUNT && (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="mt-3 min-h-11 font-semibold underline underline-offset-4"
        >
          {showAll ? "Mostrar só os maiores" : `Ver todos os ${groups.length}`}
        </button>
      )}
    </section>
  );
}

function formatPercentage(fraction: number): string {
  return fraction < 0.01 ? "menos de 1%" : `${Math.round(fraction * 100)}%`;
}
