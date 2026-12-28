"use client";

import { formatarReais } from "@/lib/dinheiro";
import { indiceDe, nomeDoIndice, type SaldoMes } from "@/lib/fechamento";
import { MESES, resumir, type Lancamento } from "@/lib/lancamentos";
import { LimitesDoMes } from "./Limites";
import { useNumeroAnimado } from "./useNumeroAnimado";

type Props = {
  ano: number;
  mes: number;
  lista: Lancamento[];
  saldoMes: SaldoMes;
  totalInvestido: number;
  aoAdicionar: () => void;
  aoFechar: () => void;
  aoReabrir: () => void;
};

export function ResumoMes(props: Props) {
  const { ano, mes, lista, saldoMes, totalInvestido } = props;
  const { entrou, saiu, investido } = resumir(lista);
  const { saldo, trazido, origem, levado } = saldoMes;
  const mostrado = useNumeroAnimado(saldo);
  const investidoMostrado = useNumeroAnimado(totalInvestido);
  const proximo = nomeDoIndice(indiceDe(ano, mes) + 1);

  const fatias = [
    { nome: "Saiu", valor: saiu, cor: "bg-gasto" },
    { nome: "Investi", valor: Math.max(investido, 0), cor: "bg-investimento" },
    { nome: "Saldo", valor: Math.max(saldo, 0), cor: "bg-marca" },
  ];

  return (
    <header className="lg:sticky lg:top-10">
      <h1 className="font-semibold">
        {MESES[mes]} de {ano}
      </h1>
      <p className="mt-6 flex items-center gap-2 text-apoio">
        {saldo >= 0 && <span className="size-3 bg-marca" aria-hidden="true" />}
        {saldo < 0 ? "Faltou" : "Saldo disponível"}
      </p>
      <p className="sr-only" data-testid="sobrou">
        {formatarReais(Math.abs(saldo))}
      </p>
      <p
        aria-hidden="true"
        className={`largo mt-1 text-[clamp(2.25rem,10vw,3.25rem)] leading-none font-extrabold tracking-tight whitespace-nowrap ${
          saldo < 0 ? "text-gasto" : ""
        }`}
      >
        {formatarReais(Math.abs(mostrado))}
      </p>

      <div className="mt-6 flex h-4 overflow-hidden rounded-sm bg-linha" aria-hidden="true">
        {fatias.map((f) => (
          <div key={f.nome} className={`fatia basis-0 ${f.cor}`} style={{ flexGrow: f.valor }} />
        ))}
      </div>

      <div className="mt-3 grid gap-1 text-apoio">
        {origem !== null && (
          <p>
            {trazido > 0
              ? `Inclui ${formatarReais(trazido)} que vieram de ${nomeDoIndice(origem)}.`
              : `Já desconta ${formatarReais(-trazido)} que faltaram em ${nomeDoIndice(origem)}.`}
          </p>
        )}
        {entrou > 0 && (
          <p>
            {saiu > entrou
              ? "Você gastou mais do que recebeu neste mês."
              : `Você guardou ${Math.round(((entrou - saiu) / entrou) * 100)}% do que recebeu, contando o que investiu.`}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={props.aoAdicionar}
          className="h-12 flex-1 rounded bg-tinta px-6 font-semibold whitespace-nowrap text-white hover:bg-[#1d4a53] sm:flex-none"
        >
          Adicionar lançamento
        </button>
        {lista.length > 0 && saldo !== 0 && !levado && (
          <button
            type="button"
            onClick={props.aoFechar}
            className="h-12 rounded border border-tinta px-5 font-semibold whitespace-nowrap hover:bg-mesa"
          >
            Fechar mês
          </button>
        )}
      </div>
      {levado && (
        <p className="mt-4">
          Mês fechado. {saldo > 0 ? "O saldo foi" : "A falta foi"} para {proximo}.{" "}
          <button
            type="button"
            onClick={props.aoReabrir}
            className="min-h-10 font-semibold underline underline-offset-4"
          >
            Reabrir
          </button>
        </p>
      )}

      <LimitesDoMes lista={lista} />

      <div className="mt-8 border-t border-linha pt-6">
        <h2 className="text-apoio">
          Total investido até {MESES[mes].toLowerCase()} de {ano}
        </h2>
        <p className="sr-only" data-testid="investido-total">
          {formatarReais(totalInvestido)}
        </p>
        <p aria-hidden="true" className="largo mt-1 text-2xl font-bold text-investimento">
          {formatarReais(investidoMostrado)}
        </p>
      </div>
    </header>
  );
}
