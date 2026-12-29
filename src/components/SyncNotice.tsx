"use client";

import { flush, useSyncStatus } from "@/lib/sync";

/** Only shown when something could not be saved. */
export function SyncNotice() {
  const status = useSyncStatus();
  if (status !== "error" && status !== "session") return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-expense px-4 py-2 text-white"
    >
      {status === "error" ? (
        <>
          <span>Sua última mudança ainda não foi salva. Não feche esta página.</span>
          <button
            type="button"
            onClick={flush}
            className="min-h-11 font-semibold underline underline-offset-4"
          >
            Tentar agora
          </button>
        </>
      ) : (
        <>
          <span>Sua sessão terminou, e a última mudança não foi salva.</span>
          {/* In another tab, so unsaved changes in this one are kept. */}
          <a
            href="/"
            target="_blank"
            className="grid min-h-11 content-center font-semibold underline underline-offset-4"
          >
            Entrar em outra aba
          </a>
          <button
            type="button"
            onClick={flush}
            className="min-h-11 font-semibold underline underline-offset-4"
          >
            Já entrei, salvar
          </button>
        </>
      )}
    </div>
  );
}
