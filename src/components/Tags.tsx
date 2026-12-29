"use client";

import { useRef, useState } from "react";
import { centsToInput, parseAmount } from "@/lib/money";
import {
  deleteTag,
  createTag,
  setLimit,
  isSameTag,
  MAX_TAG_LENGTH,
  useTags,
  useLimits,
} from "@/lib/tags";
import type { EntryType } from "@/lib/entries";

type Props = {
  type: EntryType;
  /** Current text of the description field, used to highlight the matching tag. */
  currentName: string;
  onSelect: (name: string) => void;
};

const CHIP_CLASSES = "min-h-10 rounded-full border px-3 text-sm";

export function Tags({ type, currentName, onSelect }: Props) {
  const tags = useTags(type);
  const [isOrganizing, setIsOrganizing] = useState(false);
  const [newTag, setNewTag] = useState<string | null>(null);
  const organizeButton = useRef<HTMLButtonElement>(null);
  const newTagButton = useRef<HTMLButtonElement>(null);

  function create() {
    if (!newTag?.trim()) return;
    const name = createTag(type, newTag);
    setNewTag(null);
    onSelect(name);
  }

  function cancel() {
    setNewTag(null);
    requestAnimationFrame(() => newTagButton.current?.focus());
  }

  return (
    <div role="group" aria-labelledby="tags-title">
      <div className="flex min-h-10 items-center justify-between">
        <span id="tags-title" className="text-sm text-muted">
          Etiquetas
        </span>
        {(tags.length > 0 || isOrganizing) && (
          <button
            ref={organizeButton}
            type="button"
            onClick={() => {
              setIsOrganizing(!isOrganizing);
              setNewTag(null);
            }}
            className="-mr-2 min-h-10 rounded px-2 text-sm font-semibold hover:bg-desk"
          >
            {isOrganizing ? "Pronto" : type === "expense" ? "Organizar e limites" : "Organizar"}
          </button>
        )}
      </div>

      {isOrganizing && (
        <>
          <ul className="border-t border-line">
            {tags.map((name) => (
              <li key={name} className="flex items-center gap-2 border-b border-line py-1">
                <span className="min-w-0 flex-1 break-words">{name}</span>
                {type === "expense" && <LimitField name={name} />}
                <button
                  type="button"
                  aria-label={`Apagar etiqueta ${name}`}
                  title="Apagar etiqueta"
                  onClick={() => {
                    deleteTag(type, name);
                    organizeButton.current?.focus();
                  }}
                  className="grid size-11 shrink-0 place-items-center rounded text-muted hover:bg-desk hover:text-expense"
                >
                  <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                    <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">
            {type === "expense" && "O limite vale para cada mês; deixe vazio para não ter. "}
            Apagar uma etiqueta não muda seus lançamentos.
          </p>
        </>
      )}

      <div className={isOrganizing ? "hidden" : "flex flex-wrap gap-2"}>
        {tags.map((name) => {
          const isSelected = isSameTag(name, currentName);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(name)}
              className={`${CHIP_CLASSES} ${
                isSelected ? "border-ink bg-ink text-white" : "border-divider hover:border-ink"
              }`}
            >
              {name}
            </button>
          );
        })}

        {newTag === null && (
          <button
            ref={newTagButton}
            type="button"
            onClick={() => setNewTag("")}
            className={`${CHIP_CLASSES} border-dashed border-muted font-semibold hover:bg-desk`}
          >
            + Nova etiqueta
          </button>
        )}
      </div>

      {newTag !== null && (
        <div className="mt-3 flex gap-2">
          <input
            autoFocus
            aria-label="Nome da nova etiqueta"
            placeholder="Nome da etiqueta"
            className="field flex-1"
            value={newTag}
            maxLength={MAX_TAG_LENGTH}
            autoComplete="off"
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => {
              // Otherwise Enter would save the entry and Esc would close the whole modal.
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                create();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancel();
              }
            }}
          />
          <button
            type="button"
            onClick={create}
            disabled={!newTag.trim()}
            className="h-11 rounded border border-ink px-3 font-semibold hover:bg-desk disabled:opacity-40"
          >
            Criar
          </button>
          <button type="button" onClick={cancel} className="h-11 rounded px-2 hover:bg-desk">
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}

/** Saves while typing, so there is no button to forget. */
function LimitField({ name }: { name: string }) {
  const current = useLimits().find((l) => isSameTag(l.name, name));
  const [text, setText] = useState(current ? centsToInput(current.cents) : "");
  const isInvalid = text.trim() !== "" && parseAmount(text) === null;

  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      <span className="hidden sm:inline">Limite R$</span>
      <input
        aria-label={`Limite por mês para ${name}, em reais`}
        aria-invalid={isInvalid}
        className={`field w-26 text-right text-ink ${isInvalid ? "border-expense!" : ""}`}
        value={text}
        inputMode="decimal"
        placeholder="sem limite"
        autoComplete="off"
        onChange={(e) => {
          setText(e.target.value);
          setLimit(name, parseAmount(e.target.value));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
      />
    </label>
  );
}
