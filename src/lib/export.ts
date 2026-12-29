import { monthNameOfIndex } from "./closing";
import type { Entry } from "./entries";
import { convertLegacyBackup, convertLegacyData, LEGACY_KEYS } from "./legacy";
import { readAllStores, restoreAllStores } from "./store";

function download(content: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function todayForFileName(): string {
  const d = new Date();
  const twoDigits = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${twoDigits(d.getMonth() + 1)}-${twoDigits(d.getDate())}`;
}

/** Quotes everything; the apostrophe stops Excel from reading text as a formula. */
function csvCell(text: string): string {
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

const CSV_TYPE_LABELS = { income: "Entrada", expense: "Gasto", investment: "Investimento" };

/** Semicolon-separated with decimal commas, as Excel in Portuguese expects. */
export function buildSpreadsheet(entries: Entry[]): string {
  const rows = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => {
      const [year, month, day] = entry.date.split("-");
      return [
        `${day}/${month}/${year}`,
        year,
        csvCell(monthNameOfIndex(Number(month) - 1)),
        csvCell(entry.withdrawal ? "Resgate" : CSV_TYPE_LABELS[entry.type]),
        csvCell(entry.description),
        (entry.cents / 100).toFixed(2).replace(".", ","),
        // "3 de 10" instead of "3/10", which Excel would turn into a date.
        csvCell(
          entry.installment ? `${entry.installment.number} de ${entry.installment.total}` : "",
        ),
      ].join(";");
    });
  // The leading \uFEFF makes Excel detect UTF-8 accents.
  return "\uFEFF" + ["Data;Ano;Mês;Tipo;Descrição;Valor;Parcela", ...rows].join("\r\n") + "\r\n";
}

export function downloadSpreadsheet(entries: Entry[]) {
  download(
    buildSpreadsheet(entries),
    "text/csv;charset=utf-8",
    `saldoteca-${todayForFileName()}.csv`,
  );
}

export function downloadBackup() {
  const backup = { app: "saldoteca", createdAt: new Date().toISOString(), data: readAllStores() };
  download(
    JSON.stringify(backup, null, 2),
    "application/json",
    `saldoteca-copia-${todayForFileName()}.json`,
  );
}

export type Backup = { createdAt: Date; entryCount: number; data: Record<string, unknown> };

/** Returns null if the file is not a Saldoteca backup. */
export function parseBackup(text: string): Backup | null {
  try {
    const file = JSON.parse(text);
    if (file?.app !== "saldoteca") return null;
    const { createdAt, data } = convertLegacyBackup(file) ?? file;
    const date = new Date(createdAt);
    if (!Array.isArray(data?.entries) || isNaN(date.getTime())) return null;
    return { createdAt: date, entryCount: data.entries.length, data };
  } catch {
    return null;
  }
}

export function restoreBackup(backup: Backup) {
  restoreAllStores(backup.data);
}

/** Data left in this browser from before the app had a database. */
export function readLegacyData(): Backup | null {
  try {
    const saved: Record<string, unknown> = {};
    for (const key of LEGACY_KEYS) {
      const text = localStorage.getItem(key);
      if (text !== null) saved[key] = JSON.parse(text);
    }
    const data = convertLegacyData(saved);
    if (data.entries.length === 0) return null;
    return { createdAt: new Date(), entryCount: data.entries.length, data };
  } catch {
    return null;
  }
}
