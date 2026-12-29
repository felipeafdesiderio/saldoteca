"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { parseChanges, type UserData } from "@/lib/model";
import { getAccess } from "./access";
import { auth } from "./auth";
import { loadUserData, saveChanges } from "./user-data";

// Anyone on the internet can call these functions, so each one checks access.

export type SaveResult = "ok" | "session" | "error";

export async function persistChanges(input: unknown): Promise<SaveResult> {
  const access = await getAccess();
  if (access.status !== "granted") return "session";
  const changes = parseChanges(input);
  if (!changes) return "error";
  try {
    await saveChanges(access.userId, changes);
    return "ok";
  } catch (error) {
    console.error("Could not save changes:", error instanceof Error ? error.message : error);
    return "error";
  }
}

export async function fetchUserData(): Promise<UserData | null> {
  const access = await getAccess();
  return access.status === "granted" ? loadUserData(access.userId) : null;
}

export async function signInWithGoogle() {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  if (!origin) redirect("/?error=origin");
  const { data, error } = await auth().signIn.social({
    provider: "google",
    callbackURL: `${origin}/`,
    errorCallbackURL: `${origin}/`,
  });
  if (error || !data?.url) {
    console.error("Could not start the sign-in:", error?.message);
    redirect("/?error=sign-in");
  }
  redirect(data.url);
}

export async function signOut() {
  await auth().signOut();
  redirect("/");
}
