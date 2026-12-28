import { useSyncExternalStore } from "react";

type Registro = { ler: () => unknown; restaurar: (salvo: unknown) => void };
const registros = new Map<string, Registro>();

/** Tudo que o app guarda, por chave. Usado na cópia de segurança. */
export function lerTudo(): Record<string, unknown> {
  return Object.fromEntries([...registros].map(([chave, r]) => [chave, r.ler()]));
}

/** Substitui tudo. O que não estiver na cópia volta ao padrão. */
export function restaurarTudo(dados: Record<string, unknown>) {
  registros.forEach((r, chave) => r.restaurar(dados[chave]));
}

/**
 * Guarda um dado no navegador (localStorage) e avisa a tela quando ele muda.
 * Quando o banco de dados entrar, é este arquivo que será trocado.
 */
export function criarLoja<T>(chave: string, padrao: T, validar: (salvo: unknown) => T) {
  let cache: { valor: T } | null = null;
  const ouvintes = new Set<() => void>();

  function ler(): T {
    if (!cache) {
      try {
        const texto = localStorage.getItem(chave);
        cache = { valor: texto === null ? padrao : validar(JSON.parse(texto)) };
      } catch {
        cache = { valor: padrao };
      }
    }
    return cache.valor;
  }

  function gravar(valor: T) {
    localStorage.setItem(chave, JSON.stringify(valor));
    cache = { valor };
    ouvintes.forEach((avisar) => avisar());
  }

  function assinar(avisar: () => void) {
    // Mantém duas abas do navegador abertas em sincronia.
    const aoMudarEmOutraAba = (e: StorageEvent) => {
      if (e.key !== chave && e.key !== null) return;
      cache = null;
      avisar();
    };
    ouvintes.add(avisar);
    window.addEventListener("storage", aoMudarEmOutraAba);
    return () => {
      ouvintes.delete(avisar);
      window.removeEventListener("storage", aoMudarEmOutraAba);
    };
  }

  /** Devolve null enquanto a página ainda não carregou no navegador. */
  function useValor(): T | null {
    return useSyncExternalStore<T | null>(assinar, ler, () => null);
  }

  registros.set(chave, {
    ler,
    restaurar: (salvo) => gravar(salvo === undefined ? padrao : validar(salvo)),
  });

  return { ler, gravar, useValor };
}
