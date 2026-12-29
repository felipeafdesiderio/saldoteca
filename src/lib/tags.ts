import { sumByType, type Entry, type EntryType } from "./entries";
import { createStore } from "./store";
import { tagKey, isLimit, DEFAULT_TAGS, type Tags, type Limit } from "./model";

export const MAX_TAG_LENGTH = 30;

const store = createStore<Tags>("tags", {
  defaultValue: DEFAULT_TAGS,
  parse: (saved) => {
    const data = (saved ?? {}) as Partial<Record<EntryType, unknown>>;
    const list = (type: EntryType) => {
      const names = data[type];
      return Array.isArray(names)
        ? names.filter((n): n is string => typeof n === "string" && n !== "")
        : DEFAULT_TAGS[type];
    };
    return {
      income: list("income"),
      expense: list("expense"),
      investment: list("investment"),
    };
  },
  items: (all) =>
    (Object.keys(all) as EntryType[]).flatMap((type) =>
      all[type].map(
        (name, position): [string, { type: EntryType; name: string; position: number }] => [
          tagKey(type, name),
          { type, name, position },
        ],
      ),
    ),
});

export function useTags(type: EntryType): string[] {
  return store.useStoreValue()?.[type] ?? [];
}

/** "Condomínio", "condominio" and " CONDOMÍNIO " count as the same tag. */
export function isSameTag(a: string, b: string): boolean {
  return a.trim().localeCompare(b.trim(), "pt-BR", { sensitivity: "base" }) === 0;
}

/** Creates the tag and returns its name, or returns the existing one if it matches. */
export function createTag(type: EntryType, name: string): string {
  const cleaned = name.trim().replace(/\s+/g, " ");
  const all = store.read();
  const existing = all[type].find((tag) => isSameTag(tag, cleaned));
  if (existing) return existing;
  store.save({ ...all, [type]: [...all[type], cleaned] });
  return cleaned;
}

/** Deletes only the shortcut. Entries that use this name stay the same. */
export function deleteTag(type: EntryType, name: string) {
  const all = store.read();
  store.save({ ...all, [type]: all[type].filter((tag) => tag !== name) });
  if (type === "expense") setLimit(name, null);
}

const NO_LIMITS: Limit[] = [];

const limitStore = createStore<Limit[]>("limits", {
  defaultValue: NO_LIMITS,
  parse: (saved) => (Array.isArray(saved) ? saved.filter(isLimit) : NO_LIMITS),
  items: (list) => list.map((l) => [l.name, l]),
});

export function useLimits(): Limit[] {
  return limitStore.useStoreValue() ?? NO_LIMITS;
}

/** Pass null to remove the limit. */
export function setLimit(name: string, cents: number | null) {
  const others = limitStore.read().filter((l) => !isSameTag(l.name, name));
  limitStore.save(cents === null ? others : [...others, { name, cents }]);
}

export function spentOn(name: string, list: Entry[]): number {
  return sumByType(
    list.filter((l) => isSameTag(l.description, name)),
    "expense",
  );
}

/** From 80% of the limit on, the app warns that it is close. */
export function limitStatus(spent: number, limit: number): "free" | "near" | "over" {
  if (spent > limit) return "over";
  return spent >= limit * 0.8 ? "near" : "free";
}
