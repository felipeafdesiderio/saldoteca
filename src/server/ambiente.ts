import "server-only";

/** Lê uma variável só quando ela é usada, para o build não depender das senhas. */
export function ambiente(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Falta a variável de ambiente ${nome}. Veja o README.`);
  return valor;
}
