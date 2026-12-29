import { signInWithGoogle, signOut } from "@/server/actions";
import { Logo } from "./Logo";

type Props = { deniedEmail?: string; hasError?: boolean };

export function SignIn({ deniedEmail, hasError }: Props) {
  return (
    <main className="grid min-h-dvh content-center justify-items-center px-4 py-10">
      <div className="w-full max-w-[26rem] rounded-md border-t-4 border-brand bg-card p-7 sm:p-10">
        <Logo />
        {deniedEmail ? (
          <>
            <h1 className="mt-8 text-xl font-bold">Esta conta não tem acesso</h1>
            <p className="mt-2 break-words">
              Você entrou como <strong>{deniedEmail}</strong>. Saia e entre com a conta certa.
            </p>
            <form action={signOut} className="mt-6">
              <button className="h-12 w-full rounded bg-ink px-6 font-semibold text-white hover:bg-[#1d4a53]">
                Sair
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="mt-8 text-xl font-bold">Entre para ver suas contas</h1>
            <p className="mt-2 text-muted">Seus lançamentos no computador e no celular.</p>
            {hasError && (
              <p role="alert" className="mt-4 font-medium text-expense">
                Não foi possível entrar. Tente de novo.
              </p>
            )}
            <form action={signInWithGoogle} className="mt-6">
              <button className="h-12 w-full rounded bg-ink px-6 font-semibold text-white hover:bg-[#1d4a53]">
                Entrar com o Google
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
