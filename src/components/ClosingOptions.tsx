import { formatCurrency } from "@/lib/money";
import { monthNameOfIndex, type PendingMonth } from "@/lib/closing";
import type { EntryType } from "@/lib/entries";

type Props = {
  pendingMonth: PendingMonth;
  /** Opens the form prefilled with the balance. */
  onAddEntry: (type: EntryType, withdrawal?: boolean) => void;
  /** Whether there is invested money to cover a shortfall. */
  canWithdraw: boolean;
  onCarryOver: () => void;
};

/** What can be done with the money left over (or missing) in a month. */
export function ClosingOptions({ pendingMonth, canWithdraw, onAddEntry, onCarryOver }: Props) {
  const { monthIndex, balance } = pendingMonth;
  const month = monthNameOfIndex(monthIndex);
  const nextMonth = monthNameOfIndex(monthIndex + 1);
  const value = formatCurrency(Math.abs(balance));

  return (
    <div>
      <p>
        {balance > 0 ? (
          <>
            Ainda há <strong>{value}</strong> na conta em {month}. O que você vai fazer com esse
            dinheiro?
          </>
        ) : (
          <>
            Faltaram <strong className="text-expense">{value}</strong> em {month}. Como você cobriu?
          </>
        )}
      </p>
      <div className="mt-5 grid gap-2">
        {balance > 0 ? (
          <>
            <OptionButton
              title="Investir"
              detail="Tudo ou só uma parte"
              onClick={() => onAddEntry("investment")}
            />
            <OptionButton
              title="Lançar um gasto que faltou"
              detail="O dinheiro já saiu da conta"
              onClick={() => onAddEntry("expense")}
            />
            <OptionButton
              title={`Deixar na conta e levar para ${nextMonth}`}
              detail={`${nextMonth[0].toUpperCase()}${nextMonth.slice(1)} começa com ${value}`}
              onClick={onCarryOver}
            />
          </>
        ) : (
          <>
            <OptionButton
              title="Lançar uma entrada que faltou"
              detail="Entrou dinheiro e não foi anotado"
              onClick={() => onAddEntry("income")}
            />
            {canWithdraw && (
              <OptionButton
                title="Resgatar de um investimento"
                detail="Usou dinheiro que estava investido"
                onClick={() => onAddEntry("investment", true)}
              />
            )}
            <OptionButton
              title={`Levar a falta para ${nextMonth}`}
              detail={`${nextMonth[0].toUpperCase()}${nextMonth.slice(1)} começa devendo ${value}`}
              onClick={onCarryOver}
            />
          </>
        )}
      </div>
    </div>
  );
}

export function OptionButton(props: { title: string; detail: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className="rounded border border-divider px-4 py-3 text-left hover:border-ink hover:bg-desk/40"
    >
      <span className="block font-semibold">{props.title}</span>
      <span className="block text-sm text-muted">{props.detail}</span>
    </button>
  );
}
