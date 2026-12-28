import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { ambiente } from "./ambiente";

function conectar() {
  const pool = new Pool({
    connectionString: ambiente("DATABASE_URL"),
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  // O Neon encerra conexões paradas quando "dorme". Sem isto, o aviso derrubaria o servidor.
  pool.on("error", (erro) => console.warn("Conexão com o banco encerrada:", erro.message));
  return drizzle(pool);
}

// Em desenvolvimento, o Next recarrega os arquivos; guardar aqui evita abrir conexões repetidas.
const global = globalThis as typeof globalThis & { banco?: ReturnType<typeof conectar> };

export function banco() {
  return (global.banco ??= conectar());
}
