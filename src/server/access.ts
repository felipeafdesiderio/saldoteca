import "server-only";
import { auth } from "./auth";

export type Access =
  | { status: "signedOut" }
  | { status: "denied"; email: string }
  | { status: "granted"; userId: string; email: string };

/**
 * Anyone can have a Google account, so signing in is not enough: the email must be listed in
 * ALLOWED_EMAILS and verified by Google. An empty list lets nobody in.
 */
function isEmailAllowed(email: string): boolean {
  return (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.trim().toLowerCase());
}

export async function getAccess(): Promise<Access> {
  const { data } = await auth().getSession();
  const user = data?.user;
  if (!user) return { status: "signedOut" };
  if (!user.emailVerified || !isEmailAllowed(user.email)) {
    return { status: "denied", email: user.email };
  }
  return { status: "granted", userId: user.id, email: user.email };
}
