import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/esquema.ts",
  out: "./migracoes",
  // Alterar tabelas exige a conexão direta, sem o intermediário que o app usa.
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
});
