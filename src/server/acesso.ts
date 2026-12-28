import "server-only";
import { auth } from "./auth";

export type Acesso =
  | { situacao: "fora" }
  | { situacao: "recusado"; email: string }
  | { situacao: "dentro"; usuarioId: string; email: string };

/**
 * Qualquer pessoa pode ter uma conta Google, então entrar não basta: o e-mail precisa estar em
 * EMAILS_PERMITIDOS e ter sido confirmado pelo Google. Lista vazia não libera ninguém.
 */
function emailPermitido(email: string): boolean {
  return (process.env.EMAILS_PERMITIDOS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.trim().toLowerCase());
}

export async function verAcesso(): Promise<Acesso> {
  const { data } = await auth().getSession();
  const usuario = data?.user;
  if (!usuario) return { situacao: "fora" };
  if (!usuario.emailVerified || !emailPermitido(usuario.email)) {
    return { situacao: "recusado", email: usuario.email };
  }
  return { situacao: "dentro", usuarioId: usuario.id, email: usuario.email };
}
