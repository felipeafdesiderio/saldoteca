"use client";

import { useId, useRef, useState } from "react";
import { centsToInput, formatCurrency, parseAmount } from "@/lib/money";
import { monthNameOfIndex, yearOfIndex, type MonthIndex } from "@/lib/closing";
import { dayOf, type Entry, type EntryType } from "@/lib/entries";
import { LimitNotice } from "./Limits";
import { Tags } from "./Tags";
import { ENTRY_TYPES, ENTRY_LABELS } from "./entryLabels";

export type EntryDraft = {
  type: EntryType;
  description: string;
  cents: number;
  day: number;
  withdrawal: boolean;
  /** 1 when not split into installments. */
  installments: number;
  /** When editing or deleting an installment: only it, or it and the following ones. */
  scope: InstallmentScope;
};

export type InstallmentScope = "this" | "following";

export const MAX_INSTALLMENTS = 99;

type Props = {
  initialType: EntryType;
  /** Set when editing. */
  initial?: Entry;
  /** Starts with "Resgatei" selected. */
  initialWithdrawal?: boolean;
  /** Prefilled amount for a new entry. */
  initialCents?: number;
  monthIndex: MonthIndex;
  defaultDay: number;
  lastDay: number;
  /** Other entries of the month, used to check the tag limit. */
  otherMonthEntries: Entry[];
  /** Total invested until this month, excluding the entry being edited. */
  invested: number;
  onSave: (draft: EntryDraft, keepOpen: boolean) => void;
  onDelete?: (scope: InstallmentScope) => void;
};

export function EntryForm({
  initialType,
  initial,
  initialWithdrawal = false,
  initialCents,
  monthIndex,
  defaultDay,
  lastDay,
  otherMonthEntries,
  invested,
  onSave,
  onDelete,
}: Props) {
  const id = useId();
  const [type, setType] = useState(initialType);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [amount, setAmount] = useState(() => {
    const cents = initial?.cents ?? initialCents;
    return cents ? centsToInput(cents) : "";
  });
  const [day, setDay] = useState(String(initial ? dayOf(initial) : defaultDay));
  const [withdrawal, setWithdrawal] = useState(initial?.withdrawal ?? initialWithdrawal);
  const [installments, setInstallments] = useState("1");
  const [scope, setScope] = useState<InstallmentScope>("this");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const descriptionInput = useRef<HTMLInputElement>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const installmentsInput = useRef<HTMLInputElement>(null);
  const dayInput = useRef<HTMLInputElement>(null);

  const canSplit = type === "expense" && !initial;
  const installmentCount = canSplit ? Number(installments) : 1;
  const areInstallmentsValid =
    Number.isInteger(installmentCount) &&
    installmentCount >= 1 &&
    installmentCount <= MAX_INSTALLMENTS;
  const parsedCents = parseAmount(amount);
  const isWithdrawal = type === "investment" && withdrawal;

  function submit(keepOpen: boolean) {
    const name = description.trim();
    const cents = parsedCents;
    const dayNumber = Number(day);
    setNotice("");

    if (!name) {
      setError("Escreva o que é, por exemplo: Salário.");
      descriptionInput.current?.focus();
      return;
    }
    if (cents === null) {
      setError("Digite um valor maior que zero, por exemplo: 3.500,00.");
      amountInput.current?.focus();
      return;
    }
    if (isWithdrawal && cents > invested) {
      setError(
        invested > 0
          ? `Você tem ${formatCurrency(invested)} investidos até aqui. Se resgatou mais por causa do rendimento, lance a diferença em Entrou.`
          : "Você ainda não tem nada investido até este mês para resgatar.",
      );
      amountInput.current?.focus();
      return;
    }
    if (!areInstallmentsValid) {
      setError(`O número de parcelas vai de 1 a ${MAX_INSTALLMENTS}.`);
      installmentsInput.current?.focus();
      return;
    }
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > lastDay) {
      setError(`Neste mês o dia vai de 1 a ${lastDay}.`);
      dayInput.current?.focus();
      return;
    }

    setError(null);
    onSave(
      {
        type,
        description: name,
        cents,
        day: dayNumber,
        withdrawal: isWithdrawal,
        installments: installmentCount,
        scope,
      },
      keepOpen,
    );
    if (keepOpen) {
      setNotice(`${name} adicionado.`);
      setDescription("");
      setAmount("");
      setInstallments("1");
      descriptionInput.current?.focus();
    }
  }

  const describedBy = error ? `${id}-error` : undefined;

  return (
    <form
      noValidate
      onInput={() => setError(null)}
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="grid grid-cols-1 gap-5"
    >
      {!initial?.installment && (
        <Choice
          legend="Tipo de lançamento"
          name="type"
          options={ENTRY_TYPES.map((t) => ({ value: t, text: ENTRY_LABELS[t].title }))}
          value={type}
          onChange={setType}
        />
      )}
      {type === "investment" && (
        <Choice
          legend="O dinheiro foi ou voltou"
          name="withdrawal"
          options={[
            { value: "no", text: "Investi" },
            { value: "yes", text: "Resgatei" },
          ]}
          value={withdrawal ? "yes" : "no"}
          onChange={(v) => {
            setWithdrawal(v === "yes");
            setError(null);
          }}
        />
      )}
      {initial?.installment && (
        <Choice
          legend={`Parcela ${initial.installment.number} de ${initial.installment.total}. O que mudar aqui vale para:`}
          showLegend
          name="scope"
          options={[
            { value: "this", text: "Só esta" },
            { value: "following", text: "Esta e as próximas" },
          ]}
          value={scope}
          onChange={setScope}
        />
      )}

      <div className="grid grid-cols-1 gap-4">
        {!initial && (
          <Tags
            key={type}
            type={type}
            currentName={description}
            onSelect={(name) => {
              setDescription(name);
              setError(null);
              amountInput.current?.focus();
            }}
          />
        )}
        <label className="grid gap-1 text-sm text-muted">
          O que é
          <input
            ref={descriptionInput}
            className="field w-full text-ink"
            value={description}
            maxLength={60}
            autoComplete="off"
            placeholder={initial ? undefined : "Escolha uma etiqueta ou escreva"}
            aria-describedby={describedBy}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
      </div>

      <div
        className={`grid gap-3 ${canSplit ? "grid-cols-[1fr_4.75rem_4.25rem]" : "grid-cols-[1fr_5rem]"}`}
      >
        <label className="grid gap-1 text-sm text-muted">
          {canSplit && installmentCount > 1 ? "Valor da parcela (R$)" : "Valor (R$)"}
          <input
            ref={amountInput}
            className="field w-full text-ink"
            value={amount}
            inputMode="decimal"
            placeholder="0,00"
            autoComplete="off"
            aria-describedby={describedBy}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        {canSplit && (
          <label className="grid gap-1 text-sm text-muted">
            Parcelas
            <input
              ref={installmentsInput}
              className="field w-full text-center text-ink"
              value={installments}
              inputMode="numeric"
              maxLength={2}
              autoComplete="off"
              aria-describedby={describedBy}
              onChange={(e) => setInstallments(e.target.value)}
              onFocus={(e) => e.target.select()}
            />
          </label>
        )}
        <label className="grid gap-1 text-sm text-muted">
          Dia
          <input
            ref={dayInput}
            className="field w-full text-center text-ink"
            value={day}
            inputMode="numeric"
            maxLength={2}
            autoComplete="off"
            aria-describedby={describedBy}
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
      </div>

      {canSplit && areInstallmentsValid && installmentCount > 1 && parsedCents !== null && (
        <p className="text-sm">
          {installmentCount}x de {formatCurrency(parsedCents)}, total de{" "}
          <strong>{formatCurrency(parsedCents * installmentCount)}</strong>. A última cai em{" "}
          {monthNameOfIndex(monthIndex + installmentCount - 1)} de{" "}
          {yearOfIndex(monthIndex + installmentCount - 1)}.
        </p>
      )}
      {type === "expense" && (
        <LimitNotice
          name={description}
          cents={parsedCents ?? 0}
          otherMonthEntries={otherMonthEntries}
        />
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-expense">
          {error}
        </p>
      )}
      <p role="status" className="text-sm font-medium text-income empty:hidden">
        {notice}
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="h-12 flex-1 rounded bg-ink px-5 font-semibold whitespace-nowrap text-white hover:bg-[#1d4a53]"
        >
          {initial ? "Salvar" : "Adicionar"}
        </button>
        {initial ? (
          <button
            type="button"
            onClick={() => onDelete?.(scope)}
            className="h-12 rounded px-4 font-semibold text-expense hover:bg-expense/10"
          >
            Apagar
          </button>
        ) : (
          <button
            type="button"
            onClick={() => submit(true)}
            className="h-12 rounded px-4 font-semibold whitespace-nowrap hover:bg-desk"
          >
            Adicionar e lançar outro
          </button>
        )}
      </div>
    </form>
  );
}

function Choice<T extends string>(props: {
  legend: string;
  showLegend?: boolean;
  name: string;
  options: { value: T; text: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className={props.showLegend ? "mb-2 text-sm text-muted" : "sr-only"}>
        {props.legend}
      </legend>
      <div className="flex rounded bg-desk p-1">
        {props.options.map((o) => (
          <label
            key={o.value}
            className={`grid h-11 flex-1 cursor-pointer place-items-center rounded-sm has-focus-visible:outline-3 has-focus-visible:outline-investment ${
              o.value === props.value ? "bg-card font-bold" : "text-muted"
            }`}
          >
            <input
              type="radio"
              name={props.name}
              className="sr-only"
              checked={o.value === props.value}
              onChange={() => props.onChange(o.value)}
            />
            {o.text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
