import { somar, type Lancamento, type Tipo } from "./lancamentos";
import { criarLoja } from "./loja";
import {
  chaveDaEtiqueta,
  ehLimite,
  ETIQUETAS_INICIAIS,
  type Etiquetas,
  type Limite,
} from "./modelo";

export const TAMANHO_MAXIMO = 30;

const loja = criarLoja<Etiquetas>("etiquetas", {
  chaveDaCopia: "saldoteca:etiquetas:v1",
  padrao: ETIQUETAS_INICIAIS,
  validar: (salvo) => {
    const dados = (salvo ?? {}) as Partial<Record<Tipo, unknown>>;
    const lista = (tipo: Tipo) => {
      const nomes = dados[tipo];
      return Array.isArray(nomes)
        ? nomes.filter((n): n is string => typeof n === "string" && n !== "")
        : ETIQUETAS_INICIAIS[tipo];
    };
    return {
      entrada: lista("entrada"),
      gasto: lista("gasto"),
      investimento: lista("investimento"),
    };
  },
  itens: (todas) =>
    (Object.keys(todas) as Tipo[]).flatMap((tipo) =>
      todas[tipo].map((nome, ordem): [string, { tipo: Tipo; nome: string; ordem: number }] => [
        chaveDaEtiqueta(tipo, nome),
        { tipo, nome, ordem },
      ]),
    ),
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

const SEM_LIMITES: Limite[] = [];

const lojaLimites = criarLoja<Limite[]>("limites", {
  chaveDaCopia: "saldoteca:limites:v1",
  padrao: SEM_LIMITES,
  validar: (salvo) => (Array.isArray(salvo) ? salvo.filter(ehLimite) : SEM_LIMITES),
  itens: (lista) => lista.map((l) => [l.nome, l]),
});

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
