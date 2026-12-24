import { useSyncExternalStore } from "react";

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

  return { ler, gravar, useValor };
}
