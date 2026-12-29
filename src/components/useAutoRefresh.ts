import { useEffect } from "react";
import { hydrateStores } from "@/lib/store";
import { flush, hasPendingChanges, localVersion } from "@/lib/sync";
import { fetchUserData } from "@/server/actions";

const MIN_REFRESH_INTERVAL_MS = 15_000;

/** When the person returns to the app, fetches changes made on other devices. */
export function useAutoRefresh() {
  useEffect(() => {
    let lastRefresh = Date.now();

    async function refresh() {
      if (document.visibilityState !== "visible") return;
      if (hasPendingChanges()) return void flush();
      if (Date.now() - lastRefresh < MIN_REFRESH_INTERVAL_MS) return;
      lastRefresh = Date.now();
      const version = localVersion();
      const data = await fetchUserData().catch(() => null);
      // If something changed locally during the fetch, the screen is newer.
      if (data && version === localVersion()) hydrateStores(data);
    }

    function warnBeforeLeaving(e: BeforeUnloadEvent) {
      if (hasPendingChanges()) e.preventDefault();
    }

    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", flush);
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", flush);
      window.removeEventListener("beforeunload", warnBeforeLeaving);
    };
  }, []);
}
