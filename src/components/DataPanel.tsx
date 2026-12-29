"use client";

import { useRef, useState } from "react";
import {
  downloadBackup,
  downloadSpreadsheet,
  parseBackup,
  restoreBackup,
  type Backup,
} from "@/lib/export";
import type { Entry } from "@/lib/entries";
import { OptionButton } from "./ClosingOptions";

type Props = { entries: Entry[]; onDone: () => void };

const formatEntryCount = (n: number) => (n === 1 ? "1 lançamento" : `${n} lançamentos`);

export function DataPanel({ entries, onDone }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [error, setError] = useState(false);

  if (backup) {
    return (
      <div>
        <p>
          Esta cópia é de {backup.createdAt.toLocaleDateString("pt-BR")} e tem{" "}
          <strong>{formatEntryCount(backup.entryCount)}</strong>. Ela vai substituir tudo que está
          no app agora ({formatEntryCount(entries.length)}), e isso não pode ser desfeito.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              restoreBackup(backup);
              onDone();
            }}
            className="h-12 rounded bg-expense px-5 font-semibold text-white hover:bg-[#96213a]"
          >
            Substituir tudo
          </button>
          <button
            type="button"
            onClick={() => setBackup(null)}
            className="h-12 rounded px-4 font-semibold hover:bg-desk"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <OptionButton
        title="Baixar planilha"
        detail="Todos os lançamentos, para abrir no Excel ou no Google Planilhas"
        onClick={() => downloadSpreadsheet(entries)}
      />
      <OptionButton
        title="Baixar cópia de segurança"
        detail="Guarda tudo: lançamentos, etiquetas, limites e meses fechados"
        onClick={downloadBackup}
      />
      <OptionButton
        title="Restaurar uma cópia"
        detail="Traz de volta o que está em uma cópia de segurança"
        onClick={() => fileInput.current?.click()}
      />
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (e) => {
          const chosenFile = e.target.files?.[0];
          e.target.value = "";
          if (!chosenFile) return;
          const parsed = parseBackup(await chosenFile.text());
          setBackup(parsed);
          setError(parsed === null);
        }}
      />
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-expense">
          Este arquivo não é uma cópia da Saldoteca. Escolha um que comece com “saldoteca-copia”.
        </p>
      )}
    </div>
  );
}
