"use client";

import { useState } from "react";
import { anoAAno, doAno, gastosPorNome, mesesComLancamento } from "@/lib/ano";
import { formatarReais } from "@/lib/dinheiro";
import { diaDe, nomeDe, resumir, somar, valorDe, type Lancamento } from "@/lib/lancamentos";
import { ORDEM, TEXTOS } from "./tipos";

type Props = {
  ano: number;
  lancamentos: Lancamento[];
  /** Parcelas de meses que ainda não chegaram; não entram nos totais. */
  futuras: Lancamento[];
  aoAbrirMes: (mes: number) => void;
  aoAbrirAno: (ano: number) => void;
};

/** Página só de consulta: nada aqui altera os lançamentos. */
export function ResumoAno({ ano, lancamentos, futuras, aoAbrirMes, aoAbrirAno }: Props) {
  const lista = doAno(lancamentos, ano);
  const total = resumir(lista);
  const meses = mesesComLancamento(lancamentos, ano);
  const anos = anoAAno(lancamentos);
  const aVencer = somar(doAno(futuras, ano), "gasto");
  const maior = Math.max(1, ...meses.flatMap((m) => [m.entrou, m.saiu]));

  return (
    <div className="rounded-b-md bg-ficha px-4 py-6 sm:px-10 sm:py-10">
      <h1 className="text-2xl font-bold">Resumo de {ano}</h1>
      {aVencer > 0 && (
        <p className="mt-2 text-apoio">
          Ainda vão vencer <strong className="text-tinta">{formatarReais(aVencer)}</strong> em
          parcelas neste ano. Elas só entram na conta quando o mês chegar.
        </p>
      )}

      {lista.length === 0 ? (
        <p className="mt-3 text-apoio">
          Nenhum lançamento em {ano}. Quando você lançar algo em um dos meses, o resumo aparece
          aqui.
        </p>
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-x-3 sm:gap-x-6 gap-y-5 lg:grid-cols-4">
            <Total nome="Entrou" valor={total.entrou} />
            <Total nome="Saiu" valor={total.saiu} />
            <Total nome="Guardei" valor={total.entrou - total.saiu} />
            <Total nome="Investi" valor={total.investido} />
          </dl>

          <section className="mt-12" aria-labelledby="mes-a-mes">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 id="mes-a-mes" className="text-lg font-bold">
                Mês a mês
              </h2>
              <p className="text-sm text-apoio">Toque em um mês para ver os lançamentos</p>
            </div>
            <div className={`${COLUNAS} mt-3 hidden pb-2 text-sm text-apoio sm:grid`} aria-hidden>
              <span />
              <span />
              <span className="flex items-center justify-end gap-2">
                <span className="size-2.5 bg-entrada-barra" /> Entrou
              </span>
              <span className="flex items-center justify-end gap-2">
                <span className="size-2.5 bg-gasto" /> Saiu
              </span>
              <span className="text-right">Guardei</span>
              <span />
            </div>
            <div className="mt-3 border-t border-linha sm:mt-0">
              {meses.map((m) => (
                <details key={m.mes} className="group border-b border-linha">
                  <summary
                    className={`${COLUNAS} cursor-pointer list-none items-center py-3 hover:bg-mesa/40 [&::-webkit-details-marker]:hidden`}
                  >
                    <span className="col-span-2 font-semibold sm:col-span-1">{m.nome}</span>
                    <span
                      className="order-last col-span-3 grid gap-0.5 sm:order-none sm:col-span-1"
                      aria-hidden
                    >
                      <Barra cor="bg-entrada-barra" fracao={m.entrou / maior} />
                      <Barra cor="bg-gasto" fracao={m.saiu / maior} />
                    </span>
                    <Celula nome="Entrou" cor="bg-entrada-barra" valor={m.entrou} />
                    <Celula nome="Saiu" cor="bg-gasto" valor={m.saiu} />
                    <Celula nome="Guardei" valor={m.entrou - m.saiu} />
                    <svg
                      viewBox="0 0 16 16"
                      className="order-first col-start-3 row-start-1 size-4 justify-self-end text-apoio group-open:rotate-180 sm:order-none sm:col-start-auto sm:row-start-auto"
                      aria-hidden
                    >
                      <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.75" />
                    </svg>
                  </summary>
                  <div className="grid gap-x-10 gap-y-6 pt-2 pb-6 md:grid-cols-3">
                    {ORDEM.map((tipo) => {
                      const itens = m.itens.filter((l) => l.tipo === tipo);
                      return (
                        <div key={tipo}>
                          <h3 className="flex items-center gap-2 border-b border-linha pb-1.5 font-semibold">
                            <span className={`size-2.5 ${TEXTOS[tipo].fundo}`} aria-hidden />
                            <span className="flex-1">{TEXTOS[tipo].titulo}</span>
                            {formatarReais(somar(itens, tipo))}
                          </h3>
                          <ul className="mt-1.5 grid gap-1.5 text-sm">
                            {itens.map((l) => (
                              <li key={l.id} className="flex items-baseline gap-3">
                                <span className="min-w-0 flex-1 break-words">
                                  {nomeDe(l)}{" "}
                                  <span className="whitespace-nowrap text-apoio">
                                    dia {diaDe(l)}
                                  </span>
                                </span>
                                <span>{formatarReais(valorDe(l))}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => aoAbrirMes(m.mes)}
                      className="min-h-10 justify-self-start font-semibold underline underline-offset-4"
                    >
                      Abrir {m.nome.toLowerCase()} para editar
                    </button>
                  </div>
                </details>
              ))}
            </div>
          </section>

          <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-2">
            {total.saiu > 0 && <Destinos key={ano} lista={lista} saiu={total.saiu} />}
            {anos.length > 1 && (
              <section aria-labelledby="ano-a-ano">
                <h2 id="ano-a-ano" className="mb-3 text-lg font-bold">
                  Ano a ano
                </h2>
                <table className="estreito w-full text-right text-sm sm:text-base sm:[font-stretch:100%]">
                  <thead>
                    <tr className="border-b border-linha text-sm text-apoio">
                      <th className="pb-2 text-left font-normal">Ano</th>
                      <th className="pb-2 font-normal">Entrou</th>
                      <th className="pb-2 font-normal">Saiu</th>
                      <th className="pb-2 font-normal">Guardei</th>
                    </tr>
                  </thead>
                  <tbody>
                    {anos.map((a) => (
                      <tr key={a.ano} className="border-b border-linha">
                        <th className="text-left">
                          {a.ano === ano ? (
                            <span className="grid min-h-11 content-center font-bold">{a.ano}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => aoAbrirAno(a.ano)}
                              aria-label={`Ver o resumo de ${a.ano}`}
                              className="min-h-11 pr-3 font-normal underline underline-offset-4"
                            >
                              {a.ano}
                            </button>
                          )}
                        </th>
                        <td>{formatarReais(a.entrou)}</td>
                        <td>{formatarReais(a.saiu)}</td>
                        <td>{formatarReais(a.entrou - a.saiu)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const COLUNAS =
  "grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-[5.5rem_minmax(3rem,1fr)_7.5rem_7.5rem_7.5rem_1rem] sm:gap-x-4";

function Total({ nome, valor }: { nome: string; valor: number }) {
  return (
    <div>
      <dt className="text-apoio">{nome}</dt>
      <dd
        className={`largo text-[clamp(0.95rem,4.8vw,1.625rem)] font-bold whitespace-nowrap ${valor < 0 ? "text-gasto" : ""}`}
        data-testid={`ano-${nome.toLowerCase()}`}
      >
        {formatarReais(valor)}
      </dd>
    </div>
  );
}

function Barra({ cor, fracao }: { cor: string; fracao: number }) {
  return (
    <span className="block h-2">
      <span className={`block h-2 rounded-r-sm ${cor}`} style={{ width: `${fracao * 100}%` }} />
    </span>
  );
}

function Celula({ nome, valor, cor }: { nome: string; valor: number; cor?: string }) {
  return (
    <span className="text-sm whitespace-nowrap sm:text-right sm:text-base">
      <span className="flex items-center gap-1.5 text-apoio sm:sr-only">
        {cor && <span className={`size-2 ${cor}`} aria-hidden />}
        {nome}{" "}
      </span>
      <span className={valor < 0 ? "text-gasto" : undefined}>{formatarReais(valor)}</span>
    </span>
  );
}

const QUANTOS = 8;

function Destinos({ lista, saiu }: { lista: Lancamento[]; saiu: number }) {
  const [todos, setTodos] = useState(false);
  const grupos = gastosPorNome(lista);
  const visiveis = todos ? grupos : grupos.slice(0, QUANTOS);

  return (
    <section aria-labelledby="destinos">
      <h2 id="destinos" className="mb-3 text-lg font-bold">
        Para onde foi o dinheiro
      </h2>
      <ul className="grid gap-3">
        {visiveis.map((g) => (
          <li key={g.nome}>
            <div className="mb-1 flex items-baseline gap-3">
              <span className="min-w-0 flex-1 break-words">{g.nome}</span>
              <span className="text-sm text-apoio">{porcentagem(g.total / saiu)}</span>
              <span className="min-w-24 text-right font-semibold">{formatarReais(g.total)}</span>
            </div>
            <Barra cor="bg-gasto" fracao={g.total / grupos[0].total} />
          </li>
        ))}
      </ul>
      {grupos.length > QUANTOS && (
        <button
          type="button"
          onClick={() => setTodos(!todos)}
          className="mt-3 min-h-11 font-semibold underline underline-offset-4"
        >
          {todos ? "Mostrar só os maiores" : `Ver todos os ${grupos.length}`}
        </button>
      )}
    </section>
  );
}

function porcentagem(fracao: number): string {
  return fracao < 0.01 ? "menos de 1%" : `${Math.round(fracao * 100)}%`;
}
