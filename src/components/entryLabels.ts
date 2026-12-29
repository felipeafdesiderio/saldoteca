import type { EntryType } from "@/lib/entries";

export const ENTRY_TYPES: EntryType[] = ["income", "expense", "investment"];

export const ENTRY_LABELS: Record<
  EntryType,
  { title: string; emptyLabel: string; addLabel: string; color: string; background: string }
> = {
  income: {
    title: "Entrou",
    emptyLabel: "Nada recebido ainda",
    addLabel: "Adicionar entrada",
    color: "text-income",
    background: "bg-income-bar",
  },
  expense: {
    title: "Saiu",
    emptyLabel: "Nenhum gasto ainda",
    addLabel: "Adicionar gasto",
    color: "text-expense",
    background: "bg-expense",
  },
  investment: {
    title: "Investi",
    emptyLabel: "Nada investido ainda",
    addLabel: "Adicionar investimento",
    color: "text-investment",
    background: "bg-investment",
  },
};
