import { criarLoja } from "./loja";
import { ehLancamento, type Lancamento, type Tipo } from "./modelo";

export type { Lancamento, Tipo };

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

/** Resgate diminui o que está investido, então conta como negativo. */
export function valorDe(l: Lancamento): number {
  return l.resgate ? -l.centavos : l.centavos;
}

export function nomeDe(l: Lancamento): string {
  if (l.resgate) return `Resgate: ${l.descricao}`;
  if (l.parcela) return `${l.descricao} ${l.parcela.numero}/${l.parcela.total}`;
  return l.descricao;
}

/**
 * Parcelas de meses que ainda não chegaram nem começaram a ser preenchidos são compromisso, não
 * gasto feito. Ficam fora dos totais do ano até o mês chegar.
 */
export function separarParcelasFuturas(lista: Lancamento[], hoje: Date) {
  const mesAtual = montarData(hoje.getFullYear(), hoje.getMonth(), 1).slice(0, 7);
  const comecados = new Set(lista.filter((l) => !l.parcela).map((l) => l.data.slice(0, 7)));
  const futura = (l: Lancamento) => {
    const mes = l.data.slice(0, 7);
    return Boolean(l.parcela) && mes > mesAtual && !comecados.has(mes);
  };
  return { feitos: lista.filter((l) => !futura(l)), futuras: lista.filter(futura) };
}

export function somar(lista: Lancamento[], tipo: Tipo): number {
  return lista.reduce((total, l) => (l.tipo === tipo ? total + valorDe(l) : total), 0);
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

const loja = criarLoja<Lancamento[]>("lancamentos", {
  chaveDaCopia: "saldoteca:v1",
  padrao: [],
  validar: (salvo) => (Array.isArray(salvo) ? salvo.filter(ehLancamento) : []),
  itens: (lista) => lista.map((l) => [l.id, l]),
});

export const useLancamentos = loja.useValor;

export function novoId(): string {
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

export function atualizar(alterados: Lancamento[]) {
  const porId = new Map(alterados.map((l) => [l.id, l]));
  loja.gravar(loja.ler().map((l) => porId.get(l.id) ?? l));
}

export function remover(apagados: Lancamento[]) {
  const ids = new Set(apagados.map((l) => l.id));
  loja.gravar(loja.ler().filter((l) => !ids.has(l.id)));
}

export function restaurar(apagados: Lancamento[]) {
  loja.gravar([...loja.ler(), ...apagados]);
}
