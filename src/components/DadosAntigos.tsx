"use client";

import { useState } from "react";
import { lerDadosAntigos, restaurarCopia } from "@/lib/exportar";

/** Oferece levar para a conta o que foi lançado antes de existir o banco de dados. */
export function DadosAntigos() {
  const [antigos, setAntigos] = useState(lerDadosAntigos);
  if (!antigos) return null;
  const quantos = antigos.quantidade === 1 ? "1 lançamento" : `${antigos.quantidade} lançamentos`;

  return (
    <section className="mb-6 rounded-md bg-tinta p-5 text-white sm:px-10">
      <h2 className="text-lg font-bold">Este navegador tem {quantos} de antes do login</h2>
      <p className="mt-1">Leve para a sua conta e veja tudo também no celular.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => restaurarCopia(antigos)}
          className="h-11 rounded bg-marca px-5 font-semibold text-tinta hover:bg-[#ffd666]"
        >
          Levar para a minha conta
        </button>
        <button
          type="button"
          onClick={() => setAntigos(null)}
          className="h-11 rounded px-4 font-semibold hover:bg-white/10"
        >
          Agora não
        </button>
      </div>
    </section>
  );
}
