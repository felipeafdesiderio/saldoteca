import { nomeDoIndice } from "./fechamento";
import type { Lancamento } from "./lancamentos";
import { lerTudo, restaurarTudo } from "./loja";

const CHAVE_LANCAMENTOS = "saldoteca:v1";

function baixar(conteudo: string, tipo: string, nome: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function hojeNoNome(): string {
  const d = new Date();
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** Aspas em volta de tudo; o apóstrofo impede o Excel de ler um texto como fórmula. */
function celula(texto: string): string {
  const seguro = /^[=+\-@]/.test(texto) ? `'${texto}` : texto;
  return `"${seguro.replace(/"/g, '""')}"`;
}

const TIPOS = { entrada: "Entrada", gasto: "Gasto", investimento: "Investimento" };

/** Separado por ponto e vírgula e com vírgula nos centavos, como o Excel em português espera. */
export function montarPlanilha(lancamentos: Lancamento[]): string {
  const linhas = [...lancamentos]
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((l) => {
      const [ano, mes, dia] = l.data.split("-");
      return [
        `${dia}/${mes}/${ano}`,
        ano,
        celula(nomeDoIndice(Number(mes) - 1)),
        celula(l.resgate ? "Resgate" : TIPOS[l.tipo]),
        celula(l.descricao),
        (l.centavos / 100).toFixed(2).replace(".", ","),
        // "3 de 10" e não "3/10", que o Excel transformaria em data.
        celula(l.parcela ? `${l.parcela.numero} de ${l.parcela.total}` : ""),
      ].join(";");
    });
  // O \uFEFF no começo faz o Excel reconhecer os acentos.
  return "\uFEFF" + ["Data;Ano;Mês;Tipo;Descrição;Valor;Parcela", ...linhas].join("\r\n") + "\r\n";
}

export function baixarPlanilha(lancamentos: Lancamento[]) {
  baixar(montarPlanilha(lancamentos), "text/csv;charset=utf-8", `saldoteca-${hojeNoNome()}.csv`);
}

export function baixarCopia() {
  const copia = { app: "saldoteca", criadaEm: new Date().toISOString(), dados: lerTudo() };
  baixar(
    JSON.stringify(copia, null, 2),
    "application/json",
    `saldoteca-copia-${hojeNoNome()}.json`,
  );
}

export type Copia = { criadaEm: Date; quantidade: number; dados: Record<string, unknown> };

/** Devolve null se o arquivo não for uma cópia da Saldoteca. */
export function lerCopia(texto: string): Copia | null {
  try {
    const copia = JSON.parse(texto);
    const criadaEm = new Date(copia?.criadaEm);
    const lancamentos = copia?.dados?.[CHAVE_LANCAMENTOS];
    if (copia?.app !== "saldoteca" || !Array.isArray(lancamentos) || isNaN(criadaEm.getTime())) {
      return null;
    }
    return { criadaEm, quantidade: lancamentos.length, dados: copia.dados };
  } catch {
    return null;
  }
}

export function restaurarCopia(copia: Copia) {
  restaurarTudo(copia.dados);
}

/** O que ficou guardado neste navegador de quando o app ainda não tinha banco de dados. */
export function lerDadosAntigos(): Copia | null {
  try {
    const dados: Record<string, unknown> = {};
    for (const chave of Object.keys(lerTudo())) {
      const texto = localStorage.getItem(chave);
      if (texto !== null) dados[chave] = JSON.parse(texto);
    }
    const lancamentos = dados[CHAVE_LANCAMENTOS];
    if (!Array.isArray(lancamentos) || lancamentos.length === 0) return null;
    return { criadaEm: new Date(), quantidade: lancamentos.length, dados };
  } catch {
    return null;
  }
}
