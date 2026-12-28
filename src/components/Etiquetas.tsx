"use client";

import { useRef, useState } from "react";
import { centavosParaCampo, lerValor } from "@/lib/dinheiro";
import {
  apagarEtiqueta,
  criarEtiqueta,
  definirLimite,
  mesmaEtiqueta,
  TAMANHO_MAXIMO,
  useEtiquetas,
  useLimites,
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
            {organizando ? "Pronto" : tipo === "gasto" ? "Organizar e limites" : "Organizar"}
          </button>
        )}
      </div>

      {organizando && (
        <>
          <ul className="border-t border-linha">
            {etiquetas.map((nome) => (
              <li key={nome} className="flex items-center gap-2 border-b border-linha py-1">
                <span className="min-w-0 flex-1 break-words">{nome}</span>
                {tipo === "gasto" && <CampoLimite nome={nome} />}
                <button
                  type="button"
                  aria-label={`Apagar etiqueta ${nome}`}
                  title="Apagar etiqueta"
                  onClick={() => {
                    apagarEtiqueta(tipo, nome);
                    botaoOrganizar.current?.focus();
                  }}
                  className="grid size-11 shrink-0 place-items-center rounded text-apoio hover:bg-mesa hover:text-gasto"
                >
                  <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                    <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-apoio">
            {tipo === "gasto" && "O limite vale para cada mês; deixe vazio para não ter. "}
            Apagar uma etiqueta não muda seus lançamentos.
          </p>
        </>
      )}

      <div className={organizando ? "hidden" : "flex flex-wrap gap-2"}>
        {etiquetas.map((nome) => {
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

        {nova === null && (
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

/** Salva enquanto a pessoa digita, assim não há botão para esquecer de apertar. */
function CampoLimite({ nome }: { nome: string }) {
  const atual = useLimites().find((l) => mesmaEtiqueta(l.nome, nome));
  const [texto, setTexto] = useState(atual ? centavosParaCampo(atual.centavos) : "");
  const invalido = texto.trim() !== "" && lerValor(texto) === null;

  return (
    <label className="flex items-center gap-2 text-sm text-apoio">
      <span className="hidden sm:inline">Limite R$</span>
      <input
        aria-label={`Limite por mês para ${nome}, em reais`}
        aria-invalid={invalido}
        className={`campo w-26 text-right text-tinta ${invalido ? "border-gasto!" : ""}`}
        value={texto}
        inputMode="decimal"
        placeholder="sem limite"
        autoComplete="off"
        onChange={(e) => {
          setTexto(e.target.value);
          definirLimite(nome, lerValor(e.target.value));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
      />
    </label>
  );
}
