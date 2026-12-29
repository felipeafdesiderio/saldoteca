import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/schema.ts",
  out: "./migrations",
  // Changing tables needs the direct connection, not the pooled one the app uses.
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
});
