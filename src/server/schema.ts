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
import type { CarriedOver, EntryType } from "../lib/model";

/** One row per person, created on first access. The id comes from Neon Auth. */
export const accounts = pgTable("accounts", {
  userId: uuid("user_id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

const ownerId = () =>
  uuid("user_id")
    .notNull()
    .references(() => accounts.userId, { onDelete: "cascade" });

export const entries = pgTable(
  "entries",
  {
    userId: ownerId(),
    id: text("id").notNull(),
    type: text("type").$type<EntryType>().notNull(),
    description: text("description").notNull(),
    /** Integer cents, so there are never rounding errors. */
    cents: bigint("cents", { mode: "number" }).notNull(),
    date: date("date", { mode: "string" }).notNull(),
    withdrawal: boolean("withdrawal").notNull().default(false),
    installmentPurchaseId: text("installment_purchase_id"),
    installmentNumber: smallint("installment_number"),
    installmentTotal: smallint("installment_total"),
    /** clock_timestamp() changes per row, which keeps the order of a multi-item insert. */
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    index("entries_user_date").on(t.userId, t.date),
    check("entries_type", sql`${t.type} in ('income', 'expense', 'investment')`),
    check("entries_cents", sql`${t.cents} > 0`),
    check("entries_withdrawal", sql`not ${t.withdrawal} or ${t.type} = 'investment'`),
    check(
      "entries_installment",
      sql`num_nulls(${t.installmentPurchaseId}, ${t.installmentNumber}, ${t.installmentTotal}) in (0, 3)`,
    ),
  ],
);

export const tags = pgTable(
  "tags",
  {
    userId: ownerId(),
    type: text("type").$type<EntryType>().notNull(),
    name: text("name").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.type, t.name] }),
    check("tags_type", sql`${t.type} in ('income', 'expense', 'investment')`),
  ],
);

export const limits = pgTable(
  "limits",
  {
    userId: ownerId(),
    name: text("name").notNull(),
    cents: bigint("cents", { mode: "number" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.name] }), check("limits_cents", sql`${t.cents} > 0`)],
);

export const closings = pgTable(
  "closings",
  {
    userId: ownerId(),
    /** year * 12 + month (January = 0) */
    monthIndex: integer("month_index").notNull(),
    carriedOver: text("carried_over").$type<CarriedOver>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.monthIndex] }),
    check("closings_carried_over", sql`${t.carriedOver} in ('surplus', 'shortfall')`),
  ],
);
