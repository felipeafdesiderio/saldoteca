import { useSyncExternalStore } from "react";
import { persistChanges } from "@/server/actions";
import { MAX_CHANGES_PER_REQUEST, type Change } from "./model";

/**
 * Save queue. Groups nearby changes into one request and, if the connection drops, keeps them and
 * retries. The latest version of each item replaces the queued one.
 */

export type SyncStatus = "saved" | "saving" | "error" | "session";

const DEBOUNCE_MS = 300;
const RETRY_MS = 5000;

const queue = new Map<string, Change>();
const listeners = new Set<() => void>();
let status: SyncStatus = "saved";
let timer: ReturnType<typeof setTimeout> | undefined;
let isFlushing = false;
let version = 0;

function setStatus(next: SyncStatus) {
  status = next;
  listeners.forEach((notify) => notify());
}

export function enqueue(changes: Change[]) {
  if (changes.length === 0) return;
  version++;
  for (const change of changes) queue.set(`${change.collection}/${change.key}`, change);
  if (status === "saved") setStatus("saving");
  schedule(DEBOUNCE_MS);
}

function schedule(delay: number) {
  clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

export async function flush() {
  if (isFlushing || queue.size === 0) return;
  isFlushing = true;
  clearTimeout(timer);
  const batch = [...queue].slice(0, MAX_CHANGES_PER_REQUEST);
  const result = await persistChanges(batch.map(([, change]) => change)).catch(
    () => "error" as const,
  );
  isFlushing = false;

  if (result === "ok") {
    // If the item changed again while saving, the newer version stays queued.
    for (const [key, change] of batch) if (queue.get(key) === change) queue.delete(key);
    setStatus(queue.size === 0 ? "saved" : "saving");
    if (queue.size > 0) schedule(0);
  } else {
    setStatus(result);
    if (result === "error") schedule(RETRY_MS);
  }
}

export const hasPendingChanges = () => queue.size > 0 || isFlushing;

/** Changes on every local edit. Tells whether something changed during a fetch. */
export const localVersion = () => version;

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    () => status,
    () => "saved",
  );
}
