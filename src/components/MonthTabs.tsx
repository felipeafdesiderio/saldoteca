"use client";

import { useEffect, useRef } from "react";
import { formatShort } from "@/lib/money";
import { monthIndexOf, type calculateBalances } from "@/lib/closing";
import { entriesOfMonth, MONTH_NAMES, type Entry } from "@/lib/entries";

type Props = {
  year: number;
  /** Open month, or "year" for the year summary. */
  activeTab: number | "year";
  list: Entry[];
  balances: ReturnType<typeof calculateBalances>;
  onSelect: (tab: number | "year") => void;
};

export function MonthTabs({ year, activeTab, list, balances, onSelect }: Props) {
  const track = useRef<HTMLDivElement>(null);

  // Tabs scroll sideways on phones: keep the open month visible.
  useEffect(() => {
    const el = track.current;
    if (activeTab === "year") {
      if (el) el.scrollLeft = 0;
      return;
    }
    const tab = el?.children[activeTab + 1] as HTMLElement | undefined;
    if (el && tab) el.scrollLeft = tab.offsetLeft - (el.clientWidth - tab.clientWidth) / 2;
  }, [activeTab]);

  return (
    <nav aria-label="Resumo do ano e meses">
      <div ref={track} className="relative flex items-end gap-1 overflow-x-auto px-1 pt-1">
        {/* Sticks to the left while the tabs scroll on phones. */}
        <button
          type="button"
          aria-current={activeTab === "year" ? "true" : undefined}
          onClick={() => onSelect("year")}
          className={`narrow sticky left-0 z-1 min-w-[4.75rem] flex-1 rounded-t-md border-t-4 px-2 text-left shadow-[4px_0_0_var(--color-desk),-4px_0_0_var(--color-desk)] -outline-offset-4 ${
            activeTab === "year"
              ? "border-brand bg-card pt-2 pb-4"
              : "border-transparent bg-ink pt-2 pb-2 text-white hover:bg-[#1d4a53]"
          }`}
        >
          <span className="block font-bold">Ano</span>
          <span className="block text-sm">Resumo</span>
        </button>
        {MONTH_NAMES.map((name, i) => {
          const entries = entriesOfMonth(list, year, i);
          const isBlocked = balances.blockerOf(monthIndexOf(year, i)) !== null;
          const { balance } = balances.balanceOf(monthIndexOf(year, i));
          const isActive = i === activeTab;
          return (
            <button
              key={name}
              type="button"
              aria-current={isActive ? "true" : undefined}
              aria-label={isBlocked ? `${name}, bloqueado` : name}
              onClick={() => onSelect(i)}
              className={`narrow min-w-[4.75rem] flex-1 rounded-t-md border-t-4 px-2 text-left -outline-offset-4 ${
                isActive
                  ? "border-brand bg-card pt-2 pb-4"
                  : "border-transparent bg-divider pt-2 pb-2 hover:bg-[#c9d8da]"
              }`}
            >
              <span className={`block ${isActive ? "font-bold" : "font-medium"}`}>
                {name.slice(0, 3)}
              </span>
              <span
                className={`block text-sm ${!isBlocked && balance < 0 ? "text-[#96213a]" : "text-[#3b5559]"}`}
              >
                {isBlocked ? <LockIcon /> : entries.length > 0 ? formatShort(balance) : "\u00a0"}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="my-1 size-3" aria-hidden="true">
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M3 7h10v7H3z" fill="currentColor" />
    </svg>
  );
}
