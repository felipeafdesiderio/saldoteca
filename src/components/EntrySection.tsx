import { formatCurrency } from "@/lib/money";
import {
  dayOf,
  entryLabel,
  sumByType,
  signedCents,
  type Entry,
  type EntryType,
} from "@/lib/entries";
import { ENTRY_LABELS } from "./entryLabels";

type Props = {
  type: EntryType;
  list: Entry[];
  recentId: string | null;
  onAdd: () => void;
  onEdit: (entry: Entry) => void;
};

export function EntrySection({ type, list, recentId, onAdd, onEdit }: Props) {
  const labels = ENTRY_LABELS[type];
  const items = list.filter((entry) => entry.type === type);

  return (
    <section aria-labelledby={`title-${type}`}>
      <div className="flex items-center gap-3">
        <span className={`size-3 ${labels.background}`} aria-hidden="true" />
        <h2 id={`title-${type}`} className="flex-1 text-lg font-bold">
          {labels.title}
        </h2>
        <p className={`text-lg font-bold ${labels.color}`} data-testid={`total-${type}`}>
          {formatCurrency(sumByType(items, type))}
        </p>
        <button
          type="button"
          onClick={onAdd}
          aria-label={labels.addLabel}
          title={labels.addLabel}
          className="-mr-3 grid size-11 place-items-center rounded text-muted hover:bg-desk hover:text-ink"
        >
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
            <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.75" />
          </svg>
        </button>
      </div>

      {items.length === 0 ? (
        <p className="pl-6 text-muted">{labels.emptyLabel}</p>
      ) : (
        <ul>
          {items.map((entry) => (
            <li key={entry.id} className={entry.id === recentId ? "just-added" : undefined}>
              <button
                type="button"
                onClick={() => onEdit(entry)}
                title="Editar ou apagar"
                className="flex min-h-11 w-full items-baseline gap-4 rounded py-2 pr-11 pl-6 text-left hover:bg-desk/50"
              >
                <span className="min-w-0 flex-1 break-words">
                  {entryLabel(entry)}
                  <span className="ml-2 text-sm whitespace-nowrap text-muted">
                    dia {dayOf(entry)}
                  </span>
                </span>
                <span className="shrink-0">{formatCurrency(signedCents(entry))}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
