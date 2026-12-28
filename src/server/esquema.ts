import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { Levado, Tipo } from "../lib/modelo";

/** Uma linha por pessoa, criada no primeiro acesso. O id é o do login (Neon Auth). */
export const contas = pgTable("contas", {
  usuarioId: uuid("usuario_id").primaryKey(),
  criadaEm: timestamp("criada_em", { withTimezone: true }).notNull().defaultNow(),
});

const dono = () =>
  uuid("usuario_id")
    .notNull()
    .references(() => contas.usuarioId, { onDelete: "cascade" });

export const lancamentos = pgTable(
  "lancamentos",
  {
    usuarioId: dono(),
    id: text("id").notNull(),
    tipo: text("tipo").$type<Tipo>().notNull(),
    descricao: text("descricao").notNull(),
    /** Centavos em número inteiro, para nunca haver erro de arredondamento. */
    centavos: bigint("centavos", { mode: "number" }).notNull(),
    data: date("data", { mode: "string" }).notNull(),
    resgate: boolean("resgate").notNull().default(false),
    parcelaCompra: text("parcela_compra"),
    parcelaNumero: smallint("parcela_numero"),
    parcelaTotal: smallint("parcela_total"),
    /** clock_timestamp() muda a cada linha e preserva a ordem de um envio com vários itens. */
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t) => [
    primaryKey({ columns: [t.usuarioId, t.id] }),
    index("lancamentos_usuario_data").on(t.usuarioId, t.data),
    check("lancamentos_tipo", sql`${t.tipo} in ('entrada', 'gasto', 'investimento')`),
    check("lancamentos_centavos", sql`${t.centavos} > 0`),
    check("lancamentos_resgate", sql`not ${t.resgate} or ${t.tipo} = 'investimento'`),
    check(
      "lancamentos_parcela",
      sql`num_nulls(${t.parcelaCompra}, ${t.parcelaNumero}, ${t.parcelaTotal}) in (0, 3)`,
    ),
  ],
);

export const etiquetas = pgTable(
  "etiquetas",
  {
    usuarioId: dono(),
    tipo: text("tipo").$type<Tipo>().notNull(),
    nome: text("nome").notNull(),
    ordem: integer("ordem").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.usuarioId, t.tipo, t.nome] }),
    check("etiquetas_tipo", sql`${t.tipo} in ('entrada', 'gasto', 'investimento')`),
  ],
);

export const limites = pgTable(
  "limites",
  {
    usuarioId: dono(),
    nome: text("nome").notNull(),
    centavos: bigint("centavos", { mode: "number" }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.usuarioId, t.nome] }),
    check("limites_centavos", sql`${t.centavos} > 0`),
  ],
);

export const fechamentos = pgTable(
  "fechamentos",
  {
    usuarioId: dono(),
    /** ano * 12 + mês (janeiro = 0) */
    mes: integer("mes").notNull(),
    levado: text("levado").$type<Levado>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.usuarioId, t.mes] }),
    check("fechamentos_levado", sql`${t.levado} in ('sobra', 'falta')`),
  ],
);
