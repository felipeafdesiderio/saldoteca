import { somar, type Lancamento, type Tipo } from "./lancamentos";
import { criarLoja } from "./loja";

type Etiquetas = Record<Tipo, string[]>;

export const TAMANHO_MAXIMO = 30;

/** Ponto de partida. A pessoa pode apagar estas e criar as dela. */
const INICIAIS: Etiquetas = {
  entrada: ["Salário CLT", "Segundo emprego", "Extra"],
  gasto: ["Cartão de crédito", "Apartamento", "Carro", "Mercado", "Luz", "Internet"],
  investimento: ["Reserva de emergência", "Tesouro Direto", "CDB"],
};

const loja = criarLoja<Etiquetas>("saldoteca:etiquetas:v1", INICIAIS, (salvo) => {
  const dados = (salvo ?? {}) as Partial<Record<Tipo, unknown>>;
  const lista = (tipo: Tipo) => {
    const nomes = dados[tipo];
    return Array.isArray(nomes)
      ? nomes.filter((n): n is string => typeof n === "string")
      : INICIAIS[tipo];
  };
  return {
    entrada: lista("entrada"),
    gasto: lista("gasto"),
    investimento: lista("investimento"),
  };
});

export function useEtiquetas(tipo: Tipo): string[] {
  return loja.useValor()?.[tipo] ?? [];
}

/** "Condomínio", "condominio" e " CONDOMÍNIO " contam como a mesma etiqueta. */
export function mesmaEtiqueta(a: string, b: string): boolean {
  return a.trim().localeCompare(b.trim(), "pt-BR", { sensitivity: "base" }) === 0;
}

/** Cria a etiqueta e devolve o nome dela. Se já existir uma igual, devolve a que existe. */
export function criarEtiqueta(tipo: Tipo, nome: string): string {
  const limpo = nome.trim().replace(/\s+/g, " ");
  const todas = loja.ler();
  const existente = todas[tipo].find((e) => mesmaEtiqueta(e, limpo));
  if (existente) return existente;
  loja.gravar({ ...todas, [tipo]: [...todas[tipo], limpo] });
  return limpo;
}

/** Apaga só o atalho. Os lançamentos já feitos com esse nome continuam iguais. */
export function apagarEtiqueta(tipo: Tipo, nome: string) {
  const todas = loja.ler();
  loja.gravar({ ...todas, [tipo]: todas[tipo].filter((e) => e !== nome) });
  if (tipo === "gasto") definirLimite(nome, null);
}

/** Quanto a pessoa quer gastar, no máximo, por mês com uma etiqueta de gasto. */
export type Limite = { nome: string; centavos: number };

const SEM_LIMITES: Limite[] = [];

const lojaLimites = criarLoja<Limite[]>("saldoteca:limites:v1", SEM_LIMITES, (salvo) =>
  Array.isArray(salvo)
    ? salvo.filter(
        (l): l is Limite =>
          typeof l?.nome === "string" && Number.isInteger(l.centavos) && l.centavos > 0,
      )
    : SEM_LIMITES,
);

export function useLimites(): Limite[] {
  return lojaLimites.useValor() ?? SEM_LIMITES;
}

/** Passe null para tirar o limite. */
export function definirLimite(nome: string, centavos: number | null) {
  const outros = lojaLimites.ler().filter((l) => !mesmaEtiqueta(l.nome, nome));
  lojaLimites.gravar(centavos === null ? outros : [...outros, { nome, centavos }]);
}

export function gastoCom(nome: string, lista: Lancamento[]): number {
  return somar(
    lista.filter((l) => mesmaEtiqueta(l.descricao, nome)),
    "gasto",
  );
}

/** A partir de 80% do limite o app avisa que está perto. */
export function situacaoDoLimite(gasto: number, limite: number): "livre" | "perto" | "passou" {
  if (gasto > limite) return "passou";
  return gasto >= limite * 0.8 ? "perto" : "livre";
}
