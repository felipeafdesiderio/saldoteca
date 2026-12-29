"use client";

import { useState } from "react";
import { readLegacyData, restoreBackup } from "@/lib/export";

/** Offers to import entries created before the app had a database. */
export function LegacyDataPrompt() {
  const [legacy, setLegacy] = useState(readLegacyData);
  if (!legacy) return null;
  const countLabel = legacy.entryCount === 1 ? "1 lançamento" : `${legacy.entryCount} lançamentos`;

  return (
    <section className="mb-6 rounded-md bg-ink p-5 text-white sm:px-10">
      <h2 className="text-lg font-bold">Este navegador tem {countLabel} de antes do login</h2>
      <p className="mt-1">Leve para a sua conta e veja tudo também no celular.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => restoreBackup(legacy)}
          className="h-11 rounded bg-brand px-5 font-semibold text-ink hover:bg-[#ffd666]"
        >
          Levar para a minha conta
        </button>
        <button
          type="button"
          onClick={() => setLegacy(null)}
          className="h-11 rounded px-4 font-semibold hover:bg-white/10"
        >
          Agora não
        </button>
      </div>
    </section>
  );
}
