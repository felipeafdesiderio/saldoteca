import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "./env";

function connect() {
  const pool = new Pool({
    connectionString: env("DATABASE_URL"),
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  // Neon closes idle connections when it suspends. Unhandled, that would crash the server.
  pool.on("error", (error) => console.warn("Database connection closed:", error.message));
  return drizzle(pool);
}

// Next reloads files in development; keeping it here avoids opening extra pools.
const global = globalThis as typeof globalThis & { database?: ReturnType<typeof connect> };

export function database() {
  return (global.database ??= connect());
}
