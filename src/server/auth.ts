import { createNeonAuth } from "@neon/auth/next/server";
import { ambiente } from "./ambiente";

let instancia: ReturnType<typeof createNeonAuth> | undefined;

export function auth() {
  return (instancia ??= createNeonAuth({
    baseUrl: ambiente("NEON_AUTH_BASE_URL"),
    cookies: { secret: ambiente("NEON_AUTH_COOKIE_SECRET") },
  }));
}
