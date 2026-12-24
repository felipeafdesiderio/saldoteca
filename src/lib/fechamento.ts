import { MESES, resumir, type Lancamento } from "./lancamentos";
import { criarLoja } from "./loja";

/**
 * Regra do fechamento:
 * - o saldo de um mês é o que veio do mês anterior + entrou - saiu - investi;
 * - saldo zero fecha o mês sozinho;
 * - se sobrou ou faltou dinheiro, a pessoa precisa dar um destino a ele ou levá-lo para o mês
 *   seguinte. Até lá, os meses seguintes ficam bloqueados.
 */

/** Conta meses em sequência (ano * 12 + mês), para atravessar a virada do ano sem casos especiais. */
export type IndiceMes = number;

export const indiceDe = (ano: number, mes: number): IndiceMes => ano * 12 + mes;
export const anoDoIndice = (i: IndiceMes) => Math.floor(i / 12);
export const mesDoIndice = (i: IndiceMes) => i % 12;
export const nomeDoIndice = (i: IndiceMes) => MESES[mesDoIndice(i)].toLowerCase();

/** O que a pessoa aceitou levar. Se a sobra virar falta (ou o contrário), o app pergunta de novo. */
type Levado = "sobra" | "falta";
type Fechamentos = Record<string, Levado>;

const loja = criarLoja<Fechamentos>("saldoteca:fechamentos:v1", {}, (salvo) =>
  typeof salvo === "object" && salvo !== null
    ? (Object.fromEntries(
        Object.entries(salvo).filter(([, v]) => v === "sobra" || v === "falta"),
      ) as Fechamentos)
    : {},
);

const SEM_FECHAMENTOS: Fechamentos = {};

export function useFechamentos(): Fechamentos {
  return loja.useValor() ?? SEM_FECHAMENTOS;
}

export function levarParaProximo(indice: IndiceMes, saldo: number) {
  loja.gravar({ ...loja.ler(), [indice]: saldo > 0 ? "sobra" : "falta" });
}

export function reabrir(indice: IndiceMes) {
  const restantes = { ...loja.ler() };
  delete restantes[indice];
  loja.gravar(restantes);
}

export type SaldoMes = {
  /** Quanto veio do mês anterior (negativo se faltou). */
  trazido: number;
  /** De qual mês veio. */
  origem: IndiceMes | null;
  saldo: number;
  /** A pessoa mandou este saldo para o mês seguinte. */
  levado: boolean;
};

export type Pendencia = { indice: IndiceMes; saldo: number };

export function calcularSaldos(lancamentos: Lancamento[], fechamentos: Fechamentos) {
  const porMes = new Map<IndiceMes, Lancamento[]>();
  for (const l of lancamentos) {
    const indice = indiceDe(Number(l.data.slice(0, 4)), Number(l.data.slice(5, 7)) - 1);
    const doMes = porMes.get(indice);
    if (doMes) doMes.push(l);
    else porMes.set(indice, [l]);
  }

  // Meses sem lançamento não precisam ser fechados: o saldo só passa por eles.
  const saldos = new Map<IndiceMes, SaldoMes>();
  let trazido = 0;
  let origem: IndiceMes | null = null;
  let pendente: Pendencia | null = null;

  for (const indice of [...porMes.keys()].sort((a, b) => a - b)) {
    const saldo = trazido + resumir(porMes.get(indice)!).sobrou;
    const levado = saldo !== 0 && fechamentos[indice] === (saldo > 0 ? "sobra" : "falta");
    saldos.set(indice, { trazido, origem, saldo, levado });
    if (saldo !== 0 && !levado) {
      pendente = { indice, saldo };
      break;
    }
    trazido = saldo;
    origem = saldo === 0 ? null : indice;
  }

  function saldoDe(indice: IndiceMes): SaldoMes {
    const direto = saldos.get(indice);
    if (direto) return direto;
    let anterior: [IndiceMes, SaldoMes] | null = null;
    for (const par of saldos) if (par[0] < indice) anterior = par;
    const saldo = anterior?.[1].saldo ?? 0;
    return { trazido: saldo, origem: saldo ? anterior![0] : null, saldo, levado: false };
  }

  /** Mês anterior que ainda precisa ser fechado, ou null se este mês está liberado. */
  function bloqueioDe(indice: IndiceMes): Pendencia | null {
    return pendente && indice > pendente.indice ? pendente : null;
  }

  return { saldoDe, bloqueioDe };
}
