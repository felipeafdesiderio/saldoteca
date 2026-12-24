"use client";

import { useEffect, useRef } from "react";
import { formatarCurto } from "@/lib/dinheiro";
import { indiceDe, type calcularSaldos } from "@/lib/fechamento";
import { doMes, MESES, type Lancamento } from "@/lib/lancamentos";

type Props = {
  ano: number;
  /** Mês aberto, ou "ano" para o resumo do ano. */
  aberta: number | "ano";
  lista: Lancamento[];
  saldos: ReturnType<typeof calcularSaldos>;
  aoEscolher: (aba: number | "ano") => void;
};

export function AbasMeses({ ano, aberta, lista, saldos, aoEscolher }: Props) {
  const trilho = useRef<HTMLDivElement>(null);

  // No celular as abas rolam para o lado: deixa o mês aberto sempre visível.
  useEffect(() => {
    const el = trilho.current;
    if (aberta === "ano") {
      if (el) el.scrollLeft = 0;
      return;
    }
    const aba = el?.children[aberta + 1] as HTMLElement | undefined;
    if (el && aba) el.scrollLeft = aba.offsetLeft - (el.clientWidth - aba.clientWidth) / 2;
  }, [aberta]);

  return (
    <nav aria-label="Resumo do ano e meses">
      <div ref={trilho} className="relative flex items-end gap-1 overflow-x-auto px-1 pt-1">
        {/* Fica presa à esquerda quando as abas rolam no celular. */}
        <button
          type="button"
          aria-current={aberta === "ano" ? "true" : undefined}
          onClick={() => aoEscolher("ano")}
          className={`estreito sticky left-0 z-1 min-w-[4.75rem] flex-1 rounded-t-md border-t-4 px-2 text-left shadow-[4px_0_0_var(--color-mesa),-4px_0_0_var(--color-mesa)] -outline-offset-4 ${
            aberta === "ano"
              ? "border-marca bg-ficha pt-2 pb-4"
              : "border-transparent bg-tinta pt-2 pb-2 text-white hover:bg-[#1d4a53]"
          }`}
        >
          <span className="block font-bold">Ano</span>
          <span className="block text-sm">Resumo</span>
        </button>
        {MESES.map((nome, i) => {
          const lancamentos = doMes(lista, ano, i);
          const bloqueado = saldos.bloqueioDe(indiceDe(ano, i)) !== null;
          const { saldo } = saldos.saldoDe(indiceDe(ano, i));
          const aberto = i === aberta;
          return (
            <button
              key={nome}
              type="button"
              aria-current={aberto ? "true" : undefined}
              aria-label={bloqueado ? `${nome}, bloqueado` : nome}
              onClick={() => aoEscolher(i)}
              className={`estreito min-w-[4.75rem] flex-1 rounded-t-md border-t-4 px-2 text-left -outline-offset-4 ${
                aberto
                  ? "border-marca bg-ficha pt-2 pb-4"
                  : "border-transparent bg-divisoria pt-2 pb-2 hover:bg-[#c9d8da]"
              }`}
            >
              <span className={`block ${aberto ? "font-bold" : "font-medium"}`}>
                {nome.slice(0, 3)}
              </span>
              <span
                className={`block text-sm ${!bloqueado && saldo < 0 ? "text-[#96213a]" : "text-[#3b5559]"}`}
              >
                {bloqueado ? <Cadeado /> : lancamentos.length > 0 ? formatarCurto(saldo) : "\u00a0"}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function Cadeado() {
  return (
    <svg viewBox="0 0 16 16" className="my-1 size-3" aria-hidden="true">
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M3 7h10v7H3z" fill="currentColor" />
    </svg>
  );
}
