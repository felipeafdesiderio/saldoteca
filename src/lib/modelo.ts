/**
 * Formato dos dados e suas validações. Usado no navegador e no servidor, por isso não depende
 * de React nem do banco.
 */

export type Tipo = "entrada" | "gasto" | "investimento";

export type Lancamento = {
  id: string;
  tipo: Tipo;
  descricao: string;
  centavos: number;
  /** "2027-01-05" */
  data: string;
  /** Só em investimentos: dinheiro que voltou para a conta. */
  resgate?: boolean;
  /** Só em gastos parcelados. "compra" é igual em todas as parcelas da mesma compra. */
  parcela?: { compra: string; numero: number; total: number };
};

export type Etiquetas = Record<Tipo, string[]>;

/** Quanto a pessoa quer gastar, no máximo, por mês com uma etiqueta de gasto. */
export type Limite = { nome: string; centavos: number };

/** O que a pessoa aceitou levar. Se a sobra virar falta (ou o contrário), o app pergunta de novo. */
export type Levado = "sobra" | "falta";
export type Fechamentos = Record<string, Levado>;

/** Tudo que uma pessoa tem no app. */
export type Dados = {
  lancamentos: Lancamento[];
  etiquetas: Etiquetas;
  limites: Limite[];
  fechamentos: Fechamentos;
};

/** Ponto de partida. A pessoa pode apagar estas e criar as dela. */
export const ETIQUETAS_INICIAIS: Etiquetas = {
  entrada: ["Salário CLT", "Segundo emprego", "Extra"],
  gasto: ["Cartão de crédito", "Apartamento", "Carro", "Mercado", "Luz", "Internet"],
  investimento: ["Reserva de emergência", "Tesouro Direto", "CDB"],
};

/** Uma gravação no banco. Com valor null, o item é apagado. */
export type Mudanca =
  | { colecao: "lancamentos"; chave: string; valor: Lancamento | null }
  | {
      colecao: "etiquetas";
      chave: string;
      valor: { tipo: Tipo; nome: string; ordem: number } | null;
    }
  | { colecao: "limites"; chave: string; valor: Limite | null }
  | { colecao: "fechamentos"; chave: string; valor: Levado | null };

const TEXTO_MAXIMO = 200;
const CENTAVOS_MAXIMO = 100_000_000_000;

type Objeto = Record<string, unknown>;
const ehObjeto = (x: unknown): x is Objeto => typeof x === "object" && x !== null;
const ehTexto = (x: unknown): x is string =>
  typeof x === "string" && x.length > 0 && x.length <= TEXTO_MAXIMO;
const ehInteiroAte = (x: unknown, min: number, max: number): x is number =>
  Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const ehCentavos = (x: unknown) => ehInteiroAte(x, 1, CENTAVOS_MAXIMO);

export const ehTipo = (x: unknown): x is Tipo =>
  x === "entrada" || x === "gasto" || x === "investimento";
export const ehLevado = (x: unknown): x is Levado => x === "sobra" || x === "falta";

/** Recusa também datas que não existem, como 31 de fevereiro. */
function ehData(x: unknown): x is string {
  if (typeof x !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const data = new Date(`${x}T00:00:00Z`);
  return !isNaN(data.getTime()) && data.toISOString().startsWith(x);
}

function ehParcela(x: unknown): boolean {
  return (
    ehObjeto(x) &&
    ehTexto(x.compra) &&
    ehInteiroAte(x.numero, 1, 999) &&
    ehInteiroAte(x.total, 1, 999)
  );
}

export function ehLancamento(x: unknown): x is Lancamento {
  return (
    ehObjeto(x) &&
    ehTexto(x.id) &&
    ehTipo(x.tipo) &&
    ehTexto(x.descricao) &&
    ehCentavos(x.centavos) &&
    ehData(x.data) &&
    (x.resgate === undefined || typeof x.resgate === "boolean") &&
    (x.parcela === undefined || ehParcela(x.parcela))
  );
}

export function ehLimite(x: unknown): x is Limite {
  return ehObjeto(x) && ehTexto(x.nome) && ehCentavos(x.centavos);
}

/** Índice do mês (ano * 12 + mês), guardado como texto. */
export const ehChaveDeMes = (x: string) => /^\d{5}$/.test(x);

export const chaveDaEtiqueta = (tipo: Tipo, nome: string) => `${tipo}:${nome}`;

function ehMudanca(x: unknown): x is Mudanca {
  if (!ehObjeto(x) || typeof x.chave !== "string" || x.chave.length > TEXTO_MAXIMO + 20) {
    return false;
  }
  const { chave, valor } = x;
  switch (x.colecao) {
    case "lancamentos":
      return ehTexto(chave) && (valor === null || (ehLancamento(valor) && valor.id === chave));
    case "etiquetas":
      if (valor === null) return ehTipo(chave.split(":")[0]);
      return (
        ehObjeto(valor) &&
        ehTipo(valor.tipo) &&
        ehTexto(valor.nome) &&
        ehInteiroAte(valor.ordem, 0, 10_000) &&
        chave === chaveDaEtiqueta(valor.tipo, valor.nome)
      );
    case "limites":
      return ehTexto(chave) && (valor === null || (ehLimite(valor) && valor.nome === chave));
    case "fechamentos":
      return ehChaveDeMes(chave) && (valor === null || ehLevado(valor));
    default:
      return false;
  }
}

export const MAXIMO_POR_ENVIO = 1000;

/** O servidor nunca confia no que chega do navegador: ou tudo é válido, ou nada é gravado. */
export function validarMudancas(x: unknown): Mudanca[] | null {
  return Array.isArray(x) && x.length <= MAXIMO_POR_ENVIO && x.every(ehMudanca) ? x : null;
}
