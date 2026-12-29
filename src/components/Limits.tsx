import { formatCurrency } from "@/lib/money";
import { spentOn, isSameTag, limitStatus, useLimits } from "@/lib/tags";
import type { Entry } from "@/lib/entries";

const STATUS_COLORS = { free: "bg-ink", near: "bg-brand", over: "bg-expense" };

/** Only shown when at least one limit is set. */
export function MonthLimits({ list }: { list: Entry[] }) {
  const limits = useLimits()
    .map(({ name, cents }) => ({ name, limit: cents, spent: spentOn(name, list) }))
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit);
  if (limits.length === 0) return null;

  return (
    <section className="mt-8 border-t border-line pt-6" aria-labelledby="limits">
      <h2 id="limits" className="mb-3 text-muted">
        Limites do mês
      </h2>
      <ul className="grid gap-4">
        {limits.map(({ name, limit, spent }) => {
          const status = limitStatus(spent, limit);
          return (
            <li key={name}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">{name}</span>
                <span className="text-sm">
                  {formatCurrency(spent)} de {formatCurrency(limit)}
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-sm bg-line" aria-hidden="true">
                <div
                  className={`h-2 rounded-sm ${STATUS_COLORS[status]}`}
                  style={{ width: `${Math.min(spent / limit, 1) * 100}%` }}
                />
              </div>
              {status !== "free" && (
                <p
                  className={`mt-1 text-sm font-medium ${status === "over" ? "text-expense" : ""}`}
                >
                  {status === "over"
                    ? `Passou ${formatCurrency(spent - limit)} do limite`
                    : spent === limit
                      ? "Chegou no limite"
                      : `Perto do limite: restam ${formatCurrency(limit - spent)}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Shown inside the form: warns before saving but does not block. */
export function LimitNotice(props: { name: string; cents: number; otherMonthEntries: Entry[] }) {
  const { name, cents, otherMonthEntries } = props;
  const limit = useLimits().find((entry) => isSameTag(entry.name, name));
  if (!limit) return null;

  const total = spentOn(limit.name, otherMonthEntries) + cents;
  const over = total > limit.cents;
  return (
    <p role="status" className={`text-sm ${over ? "font-medium text-expense" : ""}`}>
      {over
        ? `${limit.name} vai passar ${formatCurrency(total - limit.cents)} do limite de ${formatCurrency(limit.cents)}.`
        : `${limit.name}: ${formatCurrency(total)} do limite de ${formatCurrency(limit.cents)}.`}
    </p>
  );
}
