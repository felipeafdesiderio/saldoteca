"use client";

import { useRef, useState } from "react";
import {
  apagarEtiqueta,
  criarEtiqueta,
  mesmaEtiqueta,
  TAMANHO_MAXIMO,
  useEtiquetas,
} from "@/lib/etiquetas";
import type { Tipo } from "@/lib/lancamentos";

type Props = {
  tipo: Tipo;
  /** O que está escrito no campo, para marcar a etiqueta correspondente. */
  escolhida: string;
  aoEscolher: (nome: string) => void;
};

const FORMATO = "min-h-10 rounded-full border px-3 text-sm";

export function Etiquetas({ tipo, escolhida, aoEscolher }: Props) {
  const etiquetas = useEtiquetas(tipo);
  const [organizando, setOrganizando] = useState(false);
  const [nova, setNova] = useState<string | null>(null);
  const botaoOrganizar = useRef<HTMLButtonElement>(null);
  const botaoNova = useRef<HTMLButtonElement>(null);

  function criar() {
    if (!nova?.trim()) return;
    const nome = criarEtiqueta(tipo, nova);
    setNova(null);
    aoEscolher(nome);
  }

  function cancelar() {
    setNova(null);
    requestAnimationFrame(() => botaoNova.current?.focus());
  }

  return (
    <div role="group" aria-labelledby="titulo-etiquetas">
      <div className="flex min-h-10 items-center justify-between">
        <span id="titulo-etiquetas" className="text-sm text-apoio">
          Etiquetas
        </span>
        {(etiquetas.length > 0 || organizando) && (
          <button
            ref={botaoOrganizar}
            type="button"
            onClick={() => {
              setOrganizando(!organizando);
              setNova(null);
            }}
            className="-mr-2 min-h-10 rounded px-2 text-sm font-semibold hover:bg-mesa"
          >
            {organizando ? "Pronto" : "Organizar"}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {etiquetas.map((nome) => {
          if (organizando) {
            return (
              <button
                key={nome}
                type="button"
                aria-label={`Apagar etiqueta ${nome}`}
                onClick={() => {
                  apagarEtiqueta(tipo, nome);
                  botaoOrganizar.current?.focus();
                }}
                className={`${FORMATO} flex items-center gap-2 border-gasto text-gasto hover:bg-gasto/10`}
              >
                {nome}
                <svg viewBox="0 0 16 16" className="size-3" aria-hidden="true">
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
            );
          }
          const marcada = mesmaEtiqueta(nome, escolhida);
          return (
            <button
              key={nome}
              type="button"
              aria-pressed={marcada}
              onClick={() => aoEscolher(nome)}
              className={`${FORMATO} ${
                marcada ? "border-tinta bg-tinta text-white" : "border-divisoria hover:border-tinta"
              }`}
            >
              {nome}
            </button>
          );
        })}

        {!organizando && nova === null && (
          <button
            ref={botaoNova}
            type="button"
            onClick={() => setNova("")}
            className={`${FORMATO} border-dashed border-apoio font-semibold hover:bg-mesa`}
          >
            + Nova etiqueta
          </button>
        )}
      </div>

      {organizando && (
        <p className="mt-2 text-sm text-apoio">
          Toque em uma etiqueta para apagar. Seus lançamentos não mudam.
        </p>
      )}

      {nova !== null && (
        <div className="mt-3 flex gap-2">
          <input
            autoFocus
            aria-label="Nome da nova etiqueta"
            placeholder="Nome da etiqueta"
            className="campo flex-1"
            value={nova}
            maxLength={TAMANHO_MAXIMO}
            autoComplete="off"
            onChange={(e) => setNova(e.target.value)}
            onKeyDown={(e) => {
              // Sem isto, Enter salvaria o lançamento e Esc fecharia a janela inteira.
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                criar();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelar();
              }
            }}
          />
          <button
            type="button"
            onClick={criar}
            disabled={!nova.trim()}
            className="h-11 rounded border border-tinta px-3 font-semibold hover:bg-mesa disabled:opacity-40"
          >
            Criar
          </button>
          <button type="button" onClick={cancelar} className="h-11 rounded px-2 hover:bg-mesa">
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}
