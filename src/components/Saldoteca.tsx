"use client";

import { useEffect, useRef, useState } from "react";
import { formatCurrency } from "@/lib/money";
import {
  yearOfIndex,
  calculateBalances,
  monthIndexOf,
  carryOver,
  monthOfIndex,
  monthNameOfIndex,
  reopenMonth,
  useClosings,
  type PendingMonth,
} from "@/lib/closing";
import {
  addEntries,
  updateEntries,
  dayOf,
  daysInMonth,
  entriesOfMonth,
  MONTH_NAMES,
  investedUntil,
  buildDate,
  entryLabel,
  createId,
  splitUpcomingInstallments,
  removeEntries,
  restore,
  summarize,
  useEntries,
  type Entry,
  type EntryType,
} from "@/lib/entries";
import { hydrateStores } from "@/lib/store";
import type { UserData } from "@/lib/model";
import { signOut } from "@/server/actions";
import { Loading } from "./Loading";
import { MonthTabs } from "./MonthTabs";
import { DataPanel } from "./DataPanel";
import { EntryForm, type InstallmentScope, type EntryDraft } from "./EntryForm";
import { Modal } from "./Modal";
import { Logo } from "./Logo";
import { ClosingOptions } from "./ClosingOptions";
import { MonthSummary } from "./MonthSummary";
import { YearSummary } from "./YearSummary";
import { EntrySection } from "./EntrySection";
import { SyncNotice } from "./SyncNotice";
import { LegacyDataPrompt } from "./LegacyDataPrompt";
import { ENTRY_TYPES } from "./entryLabels";
import { useAutoRefresh } from "./useAutoRefresh";

type DialogState =
  | { mode: "entry"; type: EntryType; editing?: Entry; cents?: number; withdrawal?: boolean }
  | { mode: "data" }
  | { mode: "close"; pendingMonth: PendingMonth };

export function Saldoteca({ initial, email }: { initial: UserData; email: string }) {
  // Browser only: on the server, memory is shared between different people.
  useState(() => {
    if (typeof window !== "undefined") hydrateStores(initial);
  });
  useAutoRefresh();

  const entries = useEntries();
  if (!entries) return <Loading />;
  return <Dashboard entries={entries} email={email} />;
}

function Dashboard({ entries, email }: { entries: Entry[]; email: string }) {
  const [today] = useState(() => new Date());
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [showYear, setShowYear] = useState(false);
  const [deleted, setDeleted] = useState<Entry[] | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [recentId, setRecentId] = useState<string | null>(null);

  useEffect(() => {
    if (!deleted) return;
    const timeout = setTimeout(() => setDeleted(null), 8000);
    return () => clearTimeout(timeout);
  }, [deleted]);

  const list = entriesOfMonth(entries, year, month);
  const { countedEntries, upcomingInstallments } = splitUpcomingInstallments(entries, today);
  const entriesOfYear = countedEntries.filter((entry) => entry.date.startsWith(`${year}-`));
  const yearTotals = summarize(entriesOfYear);

  const monthIndex = monthIndexOf(year, month);
  const balances = calculateBalances(entries, useClosings());
  const monthBalance = balances.balanceOf(monthIndex);
  const blocker = balances.blockerOf(monthIndex);

  const previousMonth = month === 0 ? 11 : month - 1;
  const previousMonthYear = month === 0 ? year - 1 : year;
  // Installments already show up in every month, and withdrawals do not repeat.
  const entriesToCopy = entriesOfMonth(entries, previousMonthYear, previousMonth).filter(
    (entry) => !entry.installment && !entry.withdrawal,
  );
  const isMonthUnfilled = list.every((entry) => entry.installment);

  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
  const defaultDay = isCurrentMonth ? today.getDate() : 1;

  function openTab(tab: number | "year") {
    setShowYear(tab === "year");
    if (tab !== "year") setMonth(tab);
  }

  function copyPreviousMonth() {
    addEntries(
      entriesToCopy.map((entry) => ({
        type: entry.type,
        description: entry.description,
        cents: entry.cents,
        date: buildDate(year, month, dayOf(entry)),
      })),
    );
  }

  /** The installment and, if requested, the following ones of the same purchase. */
  function affectedEntries(entry: Entry, scope: InstallmentScope): Entry[] {
    const { installment } = entry;
    if (!installment || scope === "this") return [entry];
    return entries.filter(
      (other) =>
        other.installment?.purchaseId === installment.purchaseId &&
        other.installment.number >= installment.number,
    );
  }

  function saveEntry(draft: EntryDraft) {
    const { type, description, cents, day, installments, scope } = draft;
    const data = { type, description, cents, ...(draft.withdrawal && { withdrawal: true }) };

    if (dialog?.mode === "entry" && dialog.editing) {
      const { editing } = dialog;
      updateEntries(
        affectedEntries(editing, scope).map((entry) => ({
          ...data,
          id: entry.id,
          date: buildDate(Number(entry.date.slice(0, 4)), Number(entry.date.slice(5, 7)) - 1, day),
          ...(entry.installment && { installment: entry.installment }),
        })),
      );
      setRecentId(editing.id);
      return;
    }

    const purchaseId = createId();
    const created = addEntries(
      Array.from({ length: installments }, (_, i) => ({
        ...data,
        date: buildDate(yearOfIndex(monthIndex + i), monthOfIndex(monthIndex + i), day),
        ...(installments > 1 && {
          installment: { purchaseId, number: i + 1, total: installments },
        }),
      })),
    );
    setRecentId(created[0].id);
  }

  const investedAtIndex = (i: number) => investedUntil(entries, yearOfIndex(i), monthOfIndex(i));

  /** Goes to the pending month and opens the form with the amount left to allocate. */
  function resolvePendingMonth(pendingMonth: PendingMonth, type: EntryType, withdrawal = false) {
    setYear(yearOfIndex(pendingMonth.monthIndex));
    setMonth(monthOfIndex(pendingMonth.monthIndex));
    setDialog({ mode: "entry", type, withdrawal, cents: Math.abs(pendingMonth.balance) });
  }

  return (
    <main className="mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 sm:gap-x-8 px-1">
        <Logo />
        <div className="flex items-center gap-1">
          <YearButton
            text="Ano anterior"
            iconPath="M10 3L5 8l5 5"
            onClick={() => setYear(year - 1)}
          />
          <span className="w-14 text-center text-xl font-bold" aria-live="polite">
            {year}
          </span>
          <YearButton
            text="Próximo ano"
            iconPath="M6 3l5 5-5 5"
            onClick={() => setYear(year + 1)}
          />
        </div>
        <p className={showYear ? "invisible hidden sm:block" : "w-full sm:w-auto"}>
          Guardado em {year}:{" "}
          <strong data-testid="saved-in-year">
            {formatCurrency(yearTotals.earned - yearTotals.spent)}
          </strong>
        </p>
      </div>

      {entries.length === 0 && <LegacyDataPrompt />}

      <MonthTabs
        year={year}
        activeTab={showYear ? "year" : month}
        list={entries}
        balances={balances}
        onSelect={openTab}
      />

      {showYear ? (
        <YearSummary
          year={year}
          entries={countedEntries}
          upcomingInstallments={upcomingInstallments}
          onOpenMonth={openTab}
          onOpenYear={setYear}
        />
      ) : blocker ? (
        <div className="rounded-b-md bg-card px-4 py-8 sm:px-10 sm:py-12">
          <div className="max-w-[30rem]">
            <h1 className="mb-3 text-2xl font-bold">
              Feche {monthNameOfIndex(blocker.monthIndex)} para liberar{" "}
              {MONTH_NAMES[month].toLowerCase()}
            </h1>
            <ClosingOptions
              pendingMonth={blocker}
              canWithdraw={investedAtIndex(blocker.monthIndex) > 0}
              onAddEntry={(type, withdrawal) => resolvePendingMonth(blocker, type, withdrawal)}
              onCarryOver={() => carryOver(blocker.monthIndex, blocker.balance)}
            />
            {list.length > 0 && (
              <p className="mt-5 text-muted">
                O que você já lançou em {MONTH_NAMES[month].toLowerCase()} está guardado e volta a
                aparecer depois disso.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-16 gap-y-10 rounded-b-md bg-card px-4 py-6 sm:px-10 sm:py-10 lg:grid-cols-[25rem_1fr]">
          <div>
            <MonthSummary
              year={year}
              month={month}
              list={list}
              monthBalance={monthBalance}
              totalInvested={investedUntil(entries, year, month)}
              onClose={() =>
                setDialog({
                  mode: "close",
                  pendingMonth: { monthIndex, balance: monthBalance.balance },
                })
              }
              onReopen={() => reopenMonth(monthIndex)}
              onAdd={() =>
                setDialog({ mode: "entry", type: list.length === 0 ? "income" : "expense" })
              }
            />
          </div>

          <div className="grid grid-cols-1 content-start gap-8">
            {isMonthUnfilled && entriesToCopy.length > 0 && (
              <div className="border-l-4 border-brand py-1 pl-4">
                <p>
                  Quer começar com os lançamentos de {MONTH_NAMES[previousMonth].toLowerCase()}?
                </p>
                <button
                  type="button"
                  onClick={copyPreviousMonth}
                  className="mt-3 h-11 rounded border border-ink px-4 font-semibold hover:bg-desk"
                >
                  Copiar {MONTH_NAMES[previousMonth].toLowerCase()}
                </button>
              </div>
            )}
            {ENTRY_TYPES.map((type) => (
              <EntrySection
                key={type}
                type={type}
                list={list}
                recentId={recentId}
                onAdd={() => setDialog({ mode: "entry", type })}
                onEdit={(entry) => setDialog({ mode: "entry", type, editing: entry })}
              />
            ))}
          </div>
        </div>
      )}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-1">
        <p className="min-w-0 break-words text-muted">{email}</p>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setDialog({ mode: "data" })}
            className="min-h-11 rounded underline underline-offset-4"
          >
            Exportar meus dados
          </button>
          <form action={signOut}>
            <button className="min-h-11 rounded underline underline-offset-4">Sair</button>
          </form>
        </div>
      </footer>
      <SyncNotice />

      {dialog?.mode === "data" && (
        <Modal key="data" dialog={dialogRef} title="Seus dados" onClose={() => setDialog(null)}>
          <DataPanel entries={entries} onDone={() => dialogRef.current?.close()} />
        </Modal>
      )}

      {dialog?.mode === "close" && (
        <Modal
          key="close"
          dialog={dialogRef}
          title={`Fechar ${monthNameOfIndex(dialog.pendingMonth.monthIndex)}`}
          onClose={() => setDialog(null)}
        >
          <ClosingOptions
            pendingMonth={dialog.pendingMonth}
            canWithdraw={investedAtIndex(dialog.pendingMonth.monthIndex) > 0}
            onAddEntry={(type, withdrawal) =>
              resolvePendingMonth(dialog.pendingMonth, type, withdrawal)
            }
            onCarryOver={() => {
              carryOver(dialog.pendingMonth.monthIndex, dialog.pendingMonth.balance);
              dialogRef.current?.close();
            }}
          />
        </Modal>
      )}

      {dialog?.mode === "entry" && (
        <Modal
          key="entry"
          dialog={dialogRef}
          title={
            dialog.editing ? "Editar lançamento" : `Novo em ${MONTH_NAMES[month].toLowerCase()}`
          }
          onClose={() => setDialog(null)}
        >
          <EntryForm
            initialType={dialog.type}
            initial={dialog.editing}
            initialWithdrawal={dialog.withdrawal}
            initialCents={dialog.cents}
            defaultDay={defaultDay}
            lastDay={daysInMonth(year, month)}
            monthIndex={monthIndex}
            otherMonthEntries={list.filter((entry) => entry.id !== dialog.editing?.id)}
            invested={investedUntil(
              entries.filter((entry) => entry.id !== dialog.editing?.id),
              year,
              month,
            )}
            onSave={(draft, keepOpen) => {
              saveEntry(draft);
              if (!keepOpen) dialogRef.current?.close();
            }}
            onDelete={(scope) => {
              if (!dialog.editing) return;
              const deletedEntries = affectedEntries(dialog.editing, scope);
              removeEntries(deletedEntries);
              setDeleted(deletedEntries);
              dialogRef.current?.close();
            }}
          />
        </Modal>
      )}

      <div role="status" className="fixed inset-x-0 bottom-4 z-10 flex justify-center px-4">
        {deleted && (
          <div className="flex items-center gap-4 rounded bg-ink py-2 pr-2 pl-4 text-white">
            <span className="min-w-0 break-words">
              {deleted.length > 1
                ? `${deleted.length} parcelas de ${deleted[0].description} apagadas.`
                : `${entryLabel(deleted[0])} apagado.`}
            </span>
            <button
              type="button"
              className="h-11 shrink-0 rounded px-3 font-semibold text-brand hover:bg-white/10"
              onClick={() => {
                restore(deleted);
                setDeleted(null);
              }}
            >
              Desfazer
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

function YearButton(props: { text: string; iconPath: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={props.text}
      title={props.text}
      onClick={props.onClick}
      className="grid size-11 place-items-center rounded hover:bg-divider"
    >
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
        <path d={props.iconPath} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  );
}
