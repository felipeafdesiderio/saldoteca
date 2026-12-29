import { useSyncExternalStore } from "react";
import type { UserData, Change } from "./model";
import { enqueue } from "./sync";

type Collection = keyof UserData;
type StoreHandle = {
  read: () => unknown;
  hydrate: (value: never) => void;
  restore: (saved: unknown) => void;
};
const stores = new Map<Collection, StoreHandle>();

/** Replaces the in-memory data with what came from the database, saving nothing. */
export function hydrateStores(data: UserData) {
  stores.forEach((store, collection) => store.hydrate(data[collection] as never));
}

/** Everything the app stores. Used for backups. */
export function readAllStores(): Record<string, unknown> {
  return Object.fromEntries([...stores].map(([collection, store]) => [collection, store.read()]));
}

/** Replaces everything. Whatever the backup lacks goes back to its default. */
export function restoreAllStores(data: Record<string, unknown>) {
  stores.forEach((store, collection) => store.restore(data[collection]));
}

type StoreOptions<T> = {
  defaultValue: T;
  parse: (saved: unknown) => T;
  /** Splits the value into items, so only what changed is saved. */
  items: (value: T) => [key: string, item: NonNullable<Change["value"]>][];
};

/**
 * Keeps a collection in memory and notifies the UI when it changes. Every write shows up at once
 * and goes to the database in the background.
 */
export function createStore<T>(collection: Collection, options: StoreOptions<T>) {
  let current: { value: T } | null = null;
  const listeners = new Set<() => void>();

  const read = (): T => current?.value ?? options.defaultValue;

  function replace(value: T) {
    current = { value };
    listeners.forEach((notify) => notify());
  }

  function save(value: T) {
    const before = new Map(options.items(read()));
    const after = new Map(options.items(value));
    replace(value);

    const changes: Change[] = [];
    const recordChange = (key: string, item: Change["value"]) =>
      changes.push({ collection, key, value: item } as Change);
    after.forEach((item, key) => {
      if (JSON.stringify(before.get(key)) !== JSON.stringify(item)) recordChange(key, item);
    });
    before.forEach((_, key) => {
      if (!after.has(key)) recordChange(key, null);
    });
    enqueue(changes);
  }

  function subscribe(notify: () => void) {
    listeners.add(notify);
    return () => {
      listeners.delete(notify);
    };
  }

  /** Returns null until the data has reached the browser. */
  function useStoreValue(): T | null {
    return useSyncExternalStore<T | null>(
      subscribe,
      () => current?.value ?? null,
      () => null,
    );
  }

  stores.set(collection, {
    read,
    hydrate: (value: T) => replace(value),
    restore: (saved) => save(saved === undefined ? options.defaultValue : options.parse(saved)),
  } as StoreHandle);

  return { read, save, useStoreValue };
}
