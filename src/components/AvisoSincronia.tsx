"use client";

import { enviar, useSituacao } from "@/lib/sincronia";

/** Só aparece quando algo não foi salvo. */
export function AvisoSincronia() {
  const situacao = useSituacao();
  if (situacao !== "erro" && situacao !== "sessao") return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-gasto px-4 py-2 text-white"
    >
      {situacao === "erro" ? (
        <>
          <span>Sua última mudança ainda não foi salva. Não feche esta página.</span>
          <button
            type="button"
            onClick={enviar}
            className="min-h-11 font-semibold underline underline-offset-4"
          >
            Tentar agora
          </button>
        </>
      ) : (
        <>
          <span>Sua sessão terminou, e a última mudança não foi salva.</span>
          {/* Em outra aba, para não perder o que está nesta. */}
          <a
            href="/"
            target="_blank"
            className="grid min-h-11 content-center font-semibold underline underline-offset-4"
          >
            Entrar em outra aba
          </a>
          <button
            type="button"
            onClick={enviar}
            className="min-h-11 font-semibold underline underline-offset-4"
          >
            Já entrei, salvar
          </button>
        </>
      )}
    </div>
  );
}
