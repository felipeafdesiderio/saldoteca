import { useSyncExternalStore } from "react";
import type { Dados, Mudanca } from "./modelo";
import { enfileirar } from "./sincronia";

type Colecao = keyof Dados;
type Registro = {
  chaveDaCopia: string;
  ler: () => unknown;
  iniciar: (valor: never) => void;
  restaurar: (salvo: unknown) => void;
};
const registros = new Map<Colecao, Registro>();

/** Troca o que está na memória pelo que veio do banco, sem gravar nada. */
export function iniciarLojas(dados: Dados) {
  registros.forEach((r, colecao) => r.iniciar(dados[colecao] as never));
}

/** Tudo que o app guarda. Usado na cópia de segurança. */
export function lerTudo(): Record<string, unknown> {
  return Object.fromEntries([...registros.values()].map((r) => [r.chaveDaCopia, r.ler()]));
}

/** Substitui tudo. O que não estiver na cópia volta ao padrão. */
export function restaurarTudo(dados: Record<string, unknown>) {
  registros.forEach((r) => r.restaurar(dados[r.chaveDaCopia]));
}

type Opcoes<T> = {
  /** Nome usado nos arquivos de cópia de segurança, inclusive os antigos. */
  chaveDaCopia: string;
  padrao: T;
  validar: (salvo: unknown) => T;
  /** Divide o valor em itens, para gravar no banco só o que mudou. */
  itens: (valor: T) => [chave: string, item: NonNullable<Mudanca["valor"]>][];
};

/**
 * Guarda uma coleção na memória e avisa a tela quando ela muda. Cada gravação aparece na hora e
 * segue para o banco em segundo plano.
 */
export function criarLoja<T>(colecao: Colecao, opcoes: Opcoes<T>) {
  let atual: { valor: T } | null = null;
  const ouvintes = new Set<() => void>();

  const ler = (): T => atual?.valor ?? opcoes.padrao;

  function trocar(valor: T) {
    atual = { valor };
    ouvintes.forEach((avisar) => avisar());
  }

  function gravar(valor: T) {
    const antes = new Map(opcoes.itens(ler()));
    const depois = new Map(opcoes.itens(valor));
    trocar(valor);

    const mudancas: Mudanca[] = [];
    const mudou = (chave: string, item: Mudanca["valor"]) =>
      mudancas.push({ colecao, chave, valor: item } as Mudanca);
    depois.forEach((item, chave) => {
      if (JSON.stringify(antes.get(chave)) !== JSON.stringify(item)) mudou(chave, item);
    });
    antes.forEach((_, chave) => {
      if (!depois.has(chave)) mudou(chave, null);
    });
    enfileirar(mudancas);
  }

  function assinar(avisar: () => void) {
    ouvintes.add(avisar);
    return () => {
      ouvintes.delete(avisar);
    };
  }

  /** Devolve null enquanto os dados não chegaram ao navegador. */
  function useValor(): T | null {
    return useSyncExternalStore<T | null>(
      assinar,
      () => atual?.valor ?? null,
      () => null,
    );
  }

  registros.set(colecao, {
    chaveDaCopia: opcoes.chaveDaCopia,
    ler,
    iniciar: (valor: T) => trocar(valor),
    restaurar: (salvo) => gravar(salvo === undefined ? opcoes.padrao : opcoes.validar(salvo)),
  } as Registro);

  return { ler, gravar, useValor };
}
