"use client";

import { useId, useRef, useState } from "react";
import { centavosParaCampo, lerValor } from "@/lib/dinheiro";
import type { Tipo } from "@/lib/lancamentos";
import { Etiquetas } from "./Etiquetas";
import { ORDEM, TEXTOS } from "./tipos";

export type Rascunho = { tipo: Tipo; descricao: string; centavos: number; dia: number };

type Props = {
  tipoInicial: Tipo;
  /** Preenchido quando é edição. */
  inicial?: Rascunho;
  /** Valor já preenchido em um lançamento novo. */
  centavosIniciais?: number;
  diaPadrao: number;
  ultimoDia: number;
  aoSalvar: (rascunho: Rascunho, continuar: boolean) => void;
  aoApagar?: () => void;
};

export function FormLancamento({
  tipoInicial,
  inicial,
  centavosIniciais,
  diaPadrao,
  ultimoDia,
  aoSalvar,
  aoApagar,
}: Props) {
  const id = useId();
  const [tipo, setTipo] = useState(tipoInicial);
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [valor, setValor] = useState(() => {
    const centavos = inicial?.centavos ?? centavosIniciais;
    return centavos ? centavosParaCampo(centavos) : "";
  });
  const [dia, setDia] = useState(String(inicial?.dia ?? diaPadrao));
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const campoDescricao = useRef<HTMLInputElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  const campoDia = useRef<HTMLInputElement>(null);

  function salvar(continuar: boolean) {
    const nome = descricao.trim();
    const centavos = lerValor(valor);
    const numeroDia = Number(dia);
    setAviso("");

    if (!nome) {
      setErro("Escreva o que é, por exemplo: Salário.");
      campoDescricao.current?.focus();
      return;
    }
    if (centavos === null) {
      setErro("Digite um valor maior que zero, por exemplo: 3.500,00.");
      campoValor.current?.focus();
      return;
    }
    if (!Number.isInteger(numeroDia) || numeroDia < 1 || numeroDia > ultimoDia) {
      setErro(`Neste mês o dia vai de 1 a ${ultimoDia}.`);
      campoDia.current?.focus();
      return;
    }

    setErro(null);
    aoSalvar({ tipo, descricao: nome, centavos, dia: numeroDia }, continuar);
    if (continuar) {
      setAviso(`${nome} adicionado.`);
      setDescricao("");
      setValor("");
      campoDescricao.current?.focus();
    }
  }

  const descritoPor = erro ? `${id}-erro` : undefined;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        salvar(false);
      }}
      className="grid grid-cols-1 gap-5"
    >
      <fieldset className="grid grid-cols-3 rounded bg-mesa p-1">
        <legend className="sr-only">Tipo de lançamento</legend>
        {ORDEM.map((t) => (
          <label
            key={t}
            className={`grid h-11 cursor-pointer place-items-center rounded-sm has-focus-visible:outline-3 has-focus-visible:outline-investimento ${
              t === tipo ? "bg-ficha font-bold" : "text-apoio"
            }`}
          >
            <input
              type="radio"
              name="tipo"
              className="sr-only"
              checked={t === tipo}
              onChange={() => setTipo(t)}
            />
            {TEXTOS[t].titulo}
          </label>
        ))}
      </fieldset>

      <div className="grid grid-cols-1 gap-4">
        {!inicial && (
          <Etiquetas
            key={tipo}
            tipo={tipo}
            escolhida={descricao}
            aoEscolher={(nome) => {
              setDescricao(nome);
              setErro(null);
              campoValor.current?.focus();
            }}
          />
        )}
        <label className="grid gap-1 text-sm text-apoio">
          O que é
          <input
            ref={campoDescricao}
            className="campo w-full text-tinta"
            value={descricao}
            maxLength={60}
            autoComplete="off"
            placeholder={inicial ? undefined : "Escolha uma etiqueta ou escreva"}
            aria-describedby={descritoPor}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </label>
      </div>

      <div className="grid grid-cols-[1fr_5rem] gap-3">
        <label className="grid gap-1 text-sm text-apoio">
          Valor (R$)
          <input
            ref={campoValor}
            className="campo w-full text-tinta"
            value={valor}
            inputMode="decimal"
            placeholder="0,00"
            autoComplete="off"
            aria-describedby={descritoPor}
            onChange={(e) => setValor(e.target.value)}
          />
        </label>
        <label className="grid gap-1 text-sm text-apoio">
          Dia
          <input
            ref={campoDia}
            className="campo w-full text-center text-tinta"
            value={dia}
            inputMode="numeric"
            maxLength={2}
            autoComplete="off"
            aria-describedby={descritoPor}
            onChange={(e) => setDia(e.target.value)}
          />
        </label>
      </div>

      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-sm font-medium text-gasto">
          {erro}
        </p>
      )}
      <p role="status" className="text-sm font-medium text-entrada empty:hidden">
        {aviso}
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="h-12 flex-1 rounded bg-tinta px-5 font-semibold whitespace-nowrap text-white hover:bg-[#1d4a53]"
        >
          {inicial ? "Salvar" : "Adicionar"}
        </button>
        {inicial ? (
          <button
            type="button"
            onClick={aoApagar}
            className="h-12 rounded px-4 font-semibold text-gasto hover:bg-gasto/10"
          >
            Apagar
          </button>
        ) : (
          <button
            type="button"
            onClick={() => salvar(true)}
            className="h-12 rounded px-4 font-semibold whitespace-nowrap hover:bg-mesa"
          >
            Adicionar e lançar outro
          </button>
        )}
      </div>
    </form>
  );
}
