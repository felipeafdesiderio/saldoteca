import { criarLoja } from "./loja";

export type Tipo = "entrada" | "gasto" | "investimento";

export type Lancamento = {
  id: string;
  tipo: Tipo;
  descricao: string;
  centavos: number;
  /** "2027-01-05" */
  data: string;
};

export const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

/** mes vai de 0 (janeiro) a 11 (dezembro). */
export function diasNoMes(ano: number, mes: number): number {
  return new Date(ano, mes + 1, 0).getDate();
}

export function montarData(ano: number, mes: number, dia: number): string {
  const diaValido = Math.min(dia, diasNoMes(ano, mes));
  return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(diaValido).padStart(2, "0")}`;
}

export function diaDe(lancamento: Lancamento): number {
  return Number(lancamento.data.slice(8, 10));
}

export function doMes(lista: Lancamento[], ano: number, mes: number): Lancamento[] {
  const prefixo = montarData(ano, mes, 1).slice(0, 8);
  return lista
    .filter((l) => l.data.startsWith(prefixo))
    .sort((a, b) => a.data.localeCompare(b.data));
}

export function somar(lista: Lancamento[], tipo: Tipo): number {
  return lista.reduce((total, l) => (l.tipo === tipo ? total + l.centavos : total), 0);
}

/** Tudo que já foi investido, desde o primeiro lançamento até o fim do mês informado. */
export function investidoAte(lista: Lancamento[], ano: number, mes: number): number {
  const fim = montarData(ano, mes, 31);
  return somar(
    lista.filter((l) => l.data <= fim),
    "investimento",
  );
}

export function resumir(lista: Lancamento[]) {
  const entrou = somar(lista, "entrada");
  const saiu = somar(lista, "gasto");
  const investido = somar(lista, "investimento");
  return { entrou, saiu, investido, sobrou: entrou - saiu - investido };
}

function ehLancamento(x: unknown): x is Lancamento {
  if (typeof x !== "object" || x === null) return false;
  const l = x as Record<string, unknown>;
  return (
    typeof l.id === "string" &&
    (l.tipo === "entrada" || l.tipo === "gasto" || l.tipo === "investimento") &&
    typeof l.descricao === "string" &&
    Number.isInteger(l.centavos) &&
    typeof l.data === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(l.data)
  );
}

const loja = criarLoja<Lancamento[]>("saldoteca:v1", [], (salvo) =>
  Array.isArray(salvo) ? salvo.filter(ehLancamento) : [],
);

export const useLancamentos = loja.useValor;

function novoId(): string {
  // randomUUID não existe quando o site é aberto por http na rede local (ex.: pelo celular).
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  );
}

/** Devolve os lançamentos criados, já com id. */
export function adicionar(novos: Omit<Lancamento, "id">[]): Lancamento[] {
  const criados = novos.map((l) => ({ ...l, id: novoId() }));
  loja.gravar([...loja.ler(), ...criados]);
  return criados;
}

export function atualizar(lancamento: Lancamento) {
  loja.gravar(loja.ler().map((l) => (l.id === lancamento.id ? lancamento : l)));
}

export function remover(id: string) {
  loja.gravar(loja.ler().filter((l) => l.id !== id));
}

export function restaurar(lancamento: Lancamento) {
  loja.gravar([...loja.ler(), lancamento]);
}
