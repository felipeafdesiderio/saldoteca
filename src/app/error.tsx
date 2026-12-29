"use client";

/** Shown when the database or the auth server does not respond. */
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh content-center justify-items-center px-4 text-center">
      <h1 className="text-xl font-bold">Não foi possível abrir a Saldoteca</h1>
      <p className="mt-2 max-w-[28rem]">
        O servidor não respondeu. Seus dados continuam guardados. Confira a internet e tente de
        novo.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 h-12 rounded bg-ink px-6 font-semibold text-white hover:bg-[#1d4a53]"
      >
        Tentar de novo
      </button>
    </main>
  );
}
