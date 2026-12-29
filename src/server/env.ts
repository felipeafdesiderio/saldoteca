import "server-only";

/** Reads a variable only when it is used, so the build does not need secrets. */
export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See the README.`);
  return value;
}
