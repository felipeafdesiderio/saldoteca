import { mesmaEtiqueta } from "./etiquetas";
import { doMes, MESES, resumir, type Lancamento } from "./lancamentos";

const anoDe = (l: Lancamento) => Number(l.data.slice(0, 4));

export function doAno(lista: Lancamento[], ano: number): Lancamento[] {
  return lista.filter((l) => anoDe(l) === ano);
}

/** Só os meses que têm algum lançamento. */
export function mesesComLancamento(lista: Lancamento[], ano: number) {
  return MESES.map((nome, mes) => {
    const itens = doMes(lista, ano, mes);
    return { nome, mes, itens, ...resumir(itens) };
  }).filter((m) => m.itens.length > 0);
}

/** Soma os gastos com o mesmo nome, do maior para o menor. */
export function gastosPorNome(lista: Lancamento[]) {
  const grupos: { nome: string; total: number }[] = [];
  for (const l of lista) {
    if (l.tipo !== "gasto") continue;
    const grupo = grupos.find((g) => mesmaEtiqueta(g.nome, l.descricao));
    if (grupo) grupo.total += l.centavos;
    else grupos.push({ nome: l.descricao, total: l.centavos });
  }
  return grupos.sort((a, b) => b.total - a.total);
}

/** Totais de cada ano que tem lançamento, do mais recente para o mais antigo. */
export function anoAAno(lista: Lancamento[]) {
  return [...new Set(lista.map(anoDe))]
    .sort((a, b) => b - a)
    .map((ano) => ({ ano, ...resumir(doAno(lista, ano)) }));
}
