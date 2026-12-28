import type { NextRequest } from "next/server";
import { auth } from "@/server/auth";

/**
 * Conclui a volta do Google e renova a sessão. Não decide quem pode ver os dados: isso é
 * conferido em src/server/acesso.ts, a cada leitura e gravação.
 */
export default function proxy(request: NextRequest) {
  return auth().middleware({ publicRoutes: ["/"] })(request);
}

export const config = { matcher: "/" };
