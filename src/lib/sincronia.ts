import { useSyncExternalStore } from "react";
import { salvarNoBanco } from "@/server/acoes";
import { MAXIMO_POR_ENVIO, type Mudanca } from "./modelo";

/**
 * Fila de gravações. Junta mudanças próximas em um envio só e, se a internet cair, guarda e tenta
 * de novo. A última versão de cada item substitui a anterior na fila.
 */

export type Situacao = "salvo" | "salvando" | "erro" | "sessao";

const ESPERA = 300;
const NOVA_TENTATIVA = 5000;

const fila = new Map<string, Mudanca>();
const ouvintes = new Set<() => void>();
let situacao: Situacao = "salvo";
let relogio: ReturnType<typeof setTimeout> | undefined;
let enviando = false;
let versao = 0;

function mudarSituacao(nova: Situacao) {
  situacao = nova;
  ouvintes.forEach((avisar) => avisar());
}

export function enfileirar(mudancas: Mudanca[]) {
  if (mudancas.length === 0) return;
  versao++;
  for (const m of mudancas) fila.set(`${m.colecao}/${m.chave}`, m);
  if (situacao === "salvo") mudarSituacao("salvando");
  agendar(ESPERA);
}

function agendar(espera: number) {
  clearTimeout(relogio);
  relogio = setTimeout(enviar, espera);
}

export async function enviar() {
  if (enviando || fila.size === 0) return;
  enviando = true;
  clearTimeout(relogio);
  const lote = [...fila].slice(0, MAXIMO_POR_ENVIO);
  const resultado = await salvarNoBanco(lote.map(([, m]) => m)).catch(() => "erro" as const);
  enviando = false;

  if (resultado === "ok") {
    // Se o item mudou de novo durante o envio, a versão nova continua na fila.
    for (const [chave, m] of lote) if (fila.get(chave) === m) fila.delete(chave);
    mudarSituacao(fila.size === 0 ? "salvo" : "salvando");
    if (fila.size > 0) agendar(0);
  } else {
    mudarSituacao(resultado);
    if (resultado === "erro") agendar(NOVA_TENTATIVA);
  }
}

export const temPendencias = () => fila.size > 0 || enviando;

/** Muda a cada alteração local. Serve para saber se algo mudou durante uma leitura do banco. */
export const versaoLocal = () => versao;

export function useSituacao(): Situacao {
  return useSyncExternalStore(
    (avisar) => {
      ouvintes.add(avisar);
      return () => {
        ouvintes.delete(avisar);
      };
    },
    () => situacao,
    () => "salvo",
  );
}
