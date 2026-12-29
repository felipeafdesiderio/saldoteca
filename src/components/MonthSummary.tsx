"use client";

import { formatCurrency } from "@/lib/money";
import { monthIndexOf, monthNameOfIndex, type MonthBalance } from "@/lib/closing";
import { MONTH_NAMES, summarize, type Entry } from "@/lib/entries";
import { MonthLimits } from "./Limits";
import { useAnimatedNumber } from "./useAnimatedNumber";

type Props = {
  year: number;
  month: number;
  list: Entry[];
  monthBalance: MonthBalance;
  totalInvested: number;
  onAdd: () => void;
  onClose: () => void;
  onReopen: () => void;
};

export function MonthSummary(props: Props) {
  const { year, month, list, monthBalance, totalInvested } = props;
  const { earned, spent, invested } = summarize(list);
  const { balance, carriedIn, origin, carriedOver } = monthBalance;
  const displayed = useAnimatedNumber(balance);
  const displayedInvested = useAnimatedNumber(totalInvested);
  const nextMonth = monthNameOfIndex(monthIndexOf(year, month) + 1);

  const slices = [
    { name: "Saiu", value: spent, color: "bg-expense" },
    { name: "Investi", value: Math.max(invested, 0), color: "bg-investment" },
    { name: "Saldo", value: Math.max(balance, 0), color: "bg-brand" },
  ];

  return (
    <header className="lg:sticky lg:top-10">
      <h1 className="font-semibold">
        {MONTH_NAMES[month]} de {year}
      </h1>
      <p className="mt-6 flex items-center gap-2 text-muted">
        {balance >= 0 && <span className="size-3 bg-brand" aria-hidden="true" />}
        {balance < 0 ? "Faltou" : "Saldo disponível"}
      </p>
      <p className="sr-only" data-testid="balance">
        {formatCurrency(Math.abs(balance))}
      </p>
      <p
        aria-hidden="true"
        className={`wide mt-1 text-[clamp(2.25rem,10vw,3.25rem)] leading-none font-extrabold tracking-tight whitespace-nowrap ${
          balance < 0 ? "text-expense" : ""
        }`}
      >
        {formatCurrency(Math.abs(displayed))}
      </p>

      <div className="mt-6 flex h-4 overflow-hidden rounded-sm bg-line" aria-hidden="true">
        {slices.map((slice) => (
          <div
            key={slice.name}
            className={`bar-slice basis-0 ${slice.color}`}
            style={{ flexGrow: slice.value }}
          />
        ))}
      </div>

      <div className="mt-3 grid gap-1 text-muted">
        {origin !== null && (
          <p>
            {carriedIn > 0
              ? `Inclui ${formatCurrency(carriedIn)} que vieram de ${monthNameOfIndex(origin)}.`
              : `Já desconta ${formatCurrency(-carriedIn)} que faltaram em ${monthNameOfIndex(origin)}.`}
          </p>
        )}
        {earned > 0 && (
          <p>
            {spent > earned
              ? "Você gastou mais do que recebeu neste mês."
              : `Você guardou ${Math.round(((earned - spent) / earned) * 100)}% do que recebeu, contando o que investiu.`}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={props.onAdd}
          className="h-12 flex-1 rounded bg-ink px-6 font-semibold whitespace-nowrap text-white hover:bg-[#1d4a53] sm:flex-none"
        >
          Adicionar lançamento
        </button>
        {list.length > 0 && balance !== 0 && !carriedOver && (
          <button
            type="button"
            onClick={props.onClose}
            className="h-12 rounded border border-ink px-5 font-semibold whitespace-nowrap hover:bg-desk"
          >
            Fechar mês
          </button>
        )}
      </div>
      {carriedOver && (
        <p className="mt-4">
          Mês fechado. {balance > 0 ? "O saldo foi" : "A falta foi"} para {nextMonth}.{" "}
          <button
            type="button"
            onClick={props.onReopen}
            className="min-h-10 font-semibold underline underline-offset-4"
          >
            Reabrir
          </button>
        </p>
      )}

      <MonthLimits list={list} />

      <div className="mt-8 border-t border-line pt-6">
        <h2 className="text-muted">
          Total investido até {MONTH_NAMES[month].toLowerCase()} de {year}
        </h2>
        <p className="sr-only" data-testid="total-invested">
          {formatCurrency(totalInvested)}
        </p>
        <p aria-hidden="true" className="wide mt-1 text-2xl font-bold text-investment">
          {formatCurrency(displayedInvested)}
        </p>
      </div>
    </header>
  );
}
