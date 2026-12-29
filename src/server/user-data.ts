import "server-only";
import { and, asc, eq, inArray, or, sql } from "drizzle-orm";
import {
  isEntryType,
  DEFAULT_TAGS,
  type UserData,
  type Entry,
  type Change,
  type EntryType,
} from "@/lib/model";
import { database } from "./database";
import { accounts, tags, closings, entries, limits } from "./schema";

// Every query in this file filters by userId, which always comes from the session.

/** On first access, creates the account with the default tags. */
async function ensureAccount(userId: string) {
  await database().transaction(async (tx) => {
    const created = await tx.insert(accounts).values({ userId }).onConflictDoNothing().returning();
    if (created.length === 0) return;
    await tx
      .insert(tags)
      .values(
        Object.entries(DEFAULT_TAGS).flatMap(([type, names]) =>
          names.map((name, position) => ({ userId, type: type as EntryType, name, position })),
        ),
      );
  });
}

export async function loadUserData(userId: string): Promise<UserData> {
  const db = database();
  const account = await db.select().from(accounts).where(eq(accounts.userId, userId));
  if (account.length === 0) await ensureAccount(userId);

  const [rows, names, limitRows, closingRows] = await Promise.all([
    db.select().from(entries).where(eq(entries.userId, userId)).orderBy(asc(entries.createdAt)),
    db.select().from(tags).where(eq(tags.userId, userId)).orderBy(asc(tags.position)),
    db.select().from(limits).where(eq(limits.userId, userId)).orderBy(asc(limits.name)),
    db.select().from(closings).where(eq(closings.userId, userId)),
  ]);

  const namesOfType = (type: EntryType) =>
    names.filter((tag) => tag.type === type).map((tag) => tag.name);

  return {
    entries: rows.map(toEntry),
    tags: {
      income: namesOfType("income"),
      expense: namesOfType("expense"),
      investment: namesOfType("investment"),
    },
    limits: limitRows.map(({ name, cents }) => ({ name, cents })),
    closings: Object.fromEntries(
      closingRows.map((row) => [String(row.monthIndex), row.carriedOver]),
    ),
  };
}

function toEntry(row: typeof entries.$inferSelect): Entry {
  const { id, type, description, cents, date } = row;
  return {
    id,
    type,
    description,
    cents,
    date,
    ...(row.withdrawal && { withdrawal: true }),
    ...(row.installmentPurchaseId !== null &&
      row.installmentNumber !== null &&
      row.installmentTotal !== null && {
        installment: {
          purchaseId: row.installmentPurchaseId,
          number: row.installmentNumber,
          total: row.installmentTotal,
        },
      }),
  };
}

type ChangeOf<C extends Change["collection"]> = Extract<Change, { collection: C }>;

/** Saves everything in one transaction: all of it or nothing. */
export async function saveChanges(userId: string, changes: Change[]) {
  const splitChanges = <C extends Change["collection"]>(collection: C) => {
    const items = changes.filter(
      (change): change is ChangeOf<C> => change.collection === collection,
    );
    return {
      save: items.flatMap((change) => (change.value === null ? [] : [change])),
      remove: items.filter((change) => change.value === null).map((change) => change.key),
    };
  };
  const entryChanges = splitChanges("entries");
  const tagChanges = splitChanges("tags");
  const limitChanges = splitChanges("limits");
  const closingChanges = splitChanges("closings");

  await database().transaction(async (tx) => {
    if (entryChanges.remove.length > 0) {
      await tx
        .delete(entries)
        .where(and(eq(entries.userId, userId), inArray(entries.id, entryChanges.remove)));
    }
    if (entryChanges.save.length > 0) {
      await tx
        .insert(entries)
        .values(
          entryChanges.save.map((change) => {
            const row = change.value as Entry;
            return {
              userId,
              id: row.id,
              type: row.type,
              description: row.description,
              cents: row.cents,
              date: row.date,
              withdrawal: row.withdrawal ?? false,
              installmentPurchaseId: row.installment?.purchaseId ?? null,
              installmentNumber: row.installment?.number ?? null,
              installmentTotal: row.installment?.total ?? null,
            };
          }),
        )
        .onConflictDoUpdate({
          target: [entries.userId, entries.id],
          set: {
            type: sql`excluded.type`,
            description: sql`excluded.description`,
            cents: sql`excluded.cents`,
            date: sql`excluded.date`,
            withdrawal: sql`excluded.withdrawal`,
            installmentPurchaseId: sql`excluded.installment_purchase_id`,
            installmentNumber: sql`excluded.installment_number`,
            installmentTotal: sql`excluded.installment_total`,
          },
        });
    }

    const deletedTags = tagChanges.remove.flatMap((key) => {
      const separatorIndex = key.indexOf(":");
      const type = key.slice(0, separatorIndex);
      return isEntryType(type) ? [{ type, name: key.slice(separatorIndex + 1) }] : [];
    });
    if (deletedTags.length > 0) {
      await tx
        .delete(tags)
        .where(
          and(
            eq(tags.userId, userId),
            or(...deletedTags.map((tag) => and(eq(tags.type, tag.type), eq(tags.name, tag.name)))),
          ),
        );
    }
    if (tagChanges.save.length > 0) {
      await tx
        .insert(tags)
        .values(tagChanges.save.map((change) => ({ userId, ...change.value! })))
        .onConflictDoUpdate({
          target: [tags.userId, tags.type, tags.name],
          set: { position: sql`excluded.position` },
        });
    }

    if (limitChanges.remove.length > 0) {
      await tx
        .delete(limits)
        .where(and(eq(limits.userId, userId), inArray(limits.name, limitChanges.remove)));
    }
    if (limitChanges.save.length > 0) {
      await tx
        .insert(limits)
        .values(limitChanges.save.map((change) => ({ userId, ...change.value! })))
        .onConflictDoUpdate({
          target: [limits.userId, limits.name],
          set: { cents: sql`excluded.cents` },
        });
    }

    if (closingChanges.remove.length > 0) {
      await tx
        .delete(closings)
        .where(
          and(
            eq(closings.userId, userId),
            inArray(closings.monthIndex, closingChanges.remove.map(Number)),
          ),
        );
    }
    if (closingChanges.save.length > 0) {
      await tx
        .insert(closings)
        .values(
          closingChanges.save.map((change) => ({
            userId,
            monthIndex: Number(change.key),
            carriedOver: change.value!,
          })),
        )
        .onConflictDoUpdate({
          target: [closings.userId, closings.monthIndex],
          set: { carriedOver: sql`excluded.carried_over` },
        });
    }
  });
}
