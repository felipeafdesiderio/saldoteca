"use client";

import { useEffect, type RefObject } from "react";

type Props = {
  janela: RefObject<HTMLDialogElement | null>;
  titulo: string;
  aoFechar: () => void;
  children: React.ReactNode;
};

/** No computador abre no centro; no celular sobe da parte de baixo da tela. */
export function JanelaLancamento({ janela, titulo, aoFechar, children }: Props) {
  useEffect(() => {
    if (!janela.current?.open) janela.current?.showModal();
  }, [janela]);

  // Fechar pelo próprio <dialog> devolve o foco para o botão que abriu.
  const fechar = () => janela.current?.close();

  return (
    <dialog
      ref={janela}
      aria-labelledby="titulo-janela"
      onClose={aoFechar}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) fechar();
      }}
      className="janela mx-auto mt-auto mb-0 w-full max-w-full rounded-t-xl bg-ficha text-tinta sm:my-auto sm:max-w-[30rem] sm:rounded-md"
    >
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="titulo-janela" className="text-xl font-bold">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={fechar}
            aria-label="Fechar"
            className="-mr-2 grid size-11 place-items-center rounded hover:bg-mesa"
          >
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.75" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
