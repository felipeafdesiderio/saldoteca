"use client";

import { useEffect, type RefObject } from "react";

type Props = {
  dialog: RefObject<HTMLDialogElement | null>;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

/** Centered on desktop; slides up from the bottom on phones. */
export function Modal({ dialog, title, onClose, children }: Props) {
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, [dialog]);

  // Closing through <dialog> returns focus to the button that opened it.
  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      aria-labelledby="modal-title"
      onClose={onClose}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="modal mx-auto mt-auto mb-0 w-full max-w-full rounded-t-xl bg-card text-ink sm:my-auto sm:max-w-[30rem] sm:rounded-md"
    >
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="modal-title" className="text-xl font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Fechar"
            className="-mr-2 grid size-11 place-items-center rounded hover:bg-desk"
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
