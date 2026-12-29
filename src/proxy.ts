import type { NextRequest } from "next/server";
import { auth } from "@/server/auth";

/**
 * Completes the Google redirect and refreshes the session. It does not decide who can see the
 * data: src/server/access.ts checks that on every read and write.
 */
export default function proxy(request: NextRequest) {
  return auth().middleware({ publicRoutes: ["/"] })(request);
}

export const config = { matcher: "/" };
