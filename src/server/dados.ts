import "server-only";
import { and, asc, eq, inArray, or, sql } from "drizzle-orm";
import {
  ehTipo,
  ETIQUETAS_INICIAIS,
  type Dados,
  type Lancamento,
  type Mudanca,
  type Tipo,
} from "@/lib/modelo";
import { banco } from "./banco";
import { contas, etiquetas, fechamentos, lancamentos, limites } from "./esquema";

// Toda consulta deste arquivo filtra por usuarioId, que vem sempre da sessão.

/** No primeiro acesso, cria a conta com as etiquetas iniciais. */
async function garantirConta(usuarioId: string) {
  await banco().transaction(async (tx) => {
    const criada = await tx.insert(contas).values({ usuarioId }).onConflictDoNothing().returning();
    if (criada.length === 0) return;
    await tx
      .insert(etiquetas)
      .values(
        Object.entries(ETIQUETAS_INICIAIS).flatMap(([tipo, nomes]) =>
          nomes.map((nome, ordem) => ({ usuarioId, tipo: tipo as Tipo, nome, ordem })),
        ),
      );
  });
}

export async function carregarDados(usuarioId: string): Promise<Dados> {
  const db = banco();
  const conta = await db.select().from(contas).where(eq(contas.usuarioId, usuarioId));
  if (conta.length === 0) await garantirConta(usuarioId);

  const [linhas, nomes, tetos, fechados] = await Promise.all([
    db
      .select()
      .from(lancamentos)
      .where(eq(lancamentos.usuarioId, usuarioId))
      .orderBy(asc(lancamentos.criadoEm)),
    db
      .select()
      .from(etiquetas)
      .where(eq(etiquetas.usuarioId, usuarioId))
      .orderBy(asc(etiquetas.ordem)),
    db.select().from(limites).where(eq(limites.usuarioId, usuarioId)).orderBy(asc(limites.nome)),
    db.select().from(fechamentos).where(eq(fechamentos.usuarioId, usuarioId)),
  ]);

  const doTipo = (tipo: Tipo) => nomes.filter((e) => e.tipo === tipo).map((e) => e.nome);

  return {
    lancamentos: linhas.map(paraLancamento),
    etiquetas: {
      entrada: doTipo("entrada"),
      gasto: doTipo("gasto"),
      investimento: doTipo("investimento"),
    },
    limites: tetos.map(({ nome, centavos }) => ({ nome, centavos })),
    fechamentos: Object.fromEntries(fechados.map((f) => [String(f.mes), f.levado])),
  };
}

function paraLancamento(l: typeof lancamentos.$inferSelect): Lancamento {
  const { id, tipo, descricao, centavos, data } = l;
  return {
    id,
    tipo,
    descricao,
    centavos,
    data,
    ...(l.resgate && { resgate: true }),
    ...(l.parcelaCompra !== null &&
      l.parcelaNumero !== null &&
      l.parcelaTotal !== null && {
        parcela: { compra: l.parcelaCompra, numero: l.parcelaNumero, total: l.parcelaTotal },
      }),
  };
}

type De<C extends Mudanca["colecao"]> = Extract<Mudanca, { colecao: C }>;

/** Grava tudo em uma transação: ou entra o envio inteiro, ou nada. */
export async function gravarMudancas(usuarioId: string, mudancas: Mudanca[]) {
  const separar = <C extends Mudanca["colecao"]>(colecao: C) => {
    const itens = mudancas.filter((m): m is De<C> => m.colecao === colecao);
    return {
      gravar: itens.flatMap((m) => (m.valor === null ? [] : [m])),
      apagar: itens.filter((m) => m.valor === null).map((m) => m.chave),
    };
  };
  const doLancamento = separar("lancamentos");
  const daEtiqueta = separar("etiquetas");
  const doLimite = separar("limites");
  const doFechamento = separar("fechamentos");

  await banco().transaction(async (tx) => {
    if (doLancamento.apagar.length > 0) {
      await tx
        .delete(lancamentos)
        .where(
          and(eq(lancamentos.usuarioId, usuarioId), inArray(lancamentos.id, doLancamento.apagar)),
        );
    }
    if (doLancamento.gravar.length > 0) {
      await tx
        .insert(lancamentos)
        .values(
          doLancamento.gravar.map((m) => {
            const l = m.valor as Lancamento;
            return {
              usuarioId,
              id: l.id,
              tipo: l.tipo,
              descricao: l.descricao,
              centavos: l.centavos,
              data: l.data,
              resgate: l.resgate ?? false,
              parcelaCompra: l.parcela?.compra ?? null,
              parcelaNumero: l.parcela?.numero ?? null,
              parcelaTotal: l.parcela?.total ?? null,
            };
          }),
        )
        .onConflictDoUpdate({
          target: [lancamentos.usuarioId, lancamentos.id],
          set: {
            tipo: sql`excluded.tipo`,
            descricao: sql`excluded.descricao`,
            centavos: sql`excluded.centavos`,
            data: sql`excluded.data`,
            resgate: sql`excluded.resgate`,
            parcelaCompra: sql`excluded.parcela_compra`,
            parcelaNumero: sql`excluded.parcela_numero`,
            parcelaTotal: sql`excluded.parcela_total`,
          },
        });
    }

    const etiquetasApagadas = daEtiqueta.apagar.flatMap((chave) => {
      const corte = chave.indexOf(":");
      const tipo = chave.slice(0, corte);
      return ehTipo(tipo) ? [{ tipo, nome: chave.slice(corte + 1) }] : [];
    });
    if (etiquetasApagadas.length > 0) {
      await tx
        .delete(etiquetas)
        .where(
          and(
            eq(etiquetas.usuarioId, usuarioId),
            or(
              ...etiquetasApagadas.map((e) =>
                and(eq(etiquetas.tipo, e.tipo), eq(etiquetas.nome, e.nome)),
              ),
            ),
          ),
        );
    }
    if (daEtiqueta.gravar.length > 0) {
      await tx
        .insert(etiquetas)
        .values(daEtiqueta.gravar.map((m) => ({ usuarioId, ...m.valor! })))
        .onConflictDoUpdate({
          target: [etiquetas.usuarioId, etiquetas.tipo, etiquetas.nome],
          set: { ordem: sql`excluded.ordem` },
        });
    }

    if (doLimite.apagar.length > 0) {
      await tx
        .delete(limites)
        .where(and(eq(limites.usuarioId, usuarioId), inArray(limites.nome, doLimite.apagar)));
    }
    if (doLimite.gravar.length > 0) {
      await tx
        .insert(limites)
        .values(doLimite.gravar.map((m) => ({ usuarioId, ...m.valor! })))
        .onConflictDoUpdate({
          target: [limites.usuarioId, limites.nome],
          set: { centavos: sql`excluded.centavos` },
        });
    }

    if (doFechamento.apagar.length > 0) {
      await tx
        .delete(fechamentos)
        .where(
          and(
            eq(fechamentos.usuarioId, usuarioId),
            inArray(fechamentos.mes, doFechamento.apagar.map(Number)),
          ),
        );
    }
    if (doFechamento.gravar.length > 0) {
      await tx
        .insert(fechamentos)
        .values(
          doFechamento.gravar.map((m) => ({ usuarioId, mes: Number(m.chave), levado: m.valor! })),
        )
        .onConflictDoUpdate({
          target: [fechamentos.usuarioId, fechamentos.mes],
          set: { levado: sql`excluded.levado` },
        });
    }
  });
}
