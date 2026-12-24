import type { Tipo } from "@/lib/lancamentos";

export const ORDEM: Tipo[] = ["entrada", "gasto", "investimento"];

export const TEXTOS: Record<
  Tipo,
  { titulo: string; vazio: string; novo: string; cor: string; fundo: string }
> = {
  entrada: {
    titulo: "Entrou",
    vazio: "Nada recebido ainda",
    novo: "Adicionar entrada",
    cor: "text-entrada",
    fundo: "bg-entrada-barra",
  },
  gasto: {
    titulo: "Saiu",
    vazio: "Nenhum gasto ainda",
    novo: "Adicionar gasto",
    cor: "text-gasto",
    fundo: "bg-gasto",
  },
  investimento: {
    titulo: "Investi",
    vazio: "Nada investido ainda",
    novo: "Adicionar investimento",
    cor: "text-investimento",
    fundo: "bg-investimento",
  },
};
