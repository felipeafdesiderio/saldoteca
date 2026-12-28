"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { validarMudancas, type Dados } from "@/lib/modelo";
import { verAcesso } from "./acesso";
import { auth } from "./auth";
import { carregarDados, gravarMudancas } from "./dados";

// Cada função daqui pode ser chamada por qualquer um pela internet: todas conferem o acesso.

export type Resultado = "ok" | "sessao" | "erro";

export async function salvarNoBanco(entrada: unknown): Promise<Resultado> {
  const acesso = await verAcesso();
  if (acesso.situacao !== "dentro") return "sessao";
  const mudancas = validarMudancas(entrada);
  if (!mudancas) return "erro";
  try {
    await gravarMudancas(acesso.usuarioId, mudancas);
    return "ok";
  } catch (erro) {
    console.error("Não foi possível gravar:", erro instanceof Error ? erro.message : erro);
    return "erro";
  }
}

export async function buscarDoBanco(): Promise<Dados | null> {
  const acesso = await verAcesso();
  return acesso.situacao === "dentro" ? carregarDados(acesso.usuarioId) : null;
}

export async function entrarComGoogle() {
  const cabecalhos = await headers();
  const origem = cabecalhos.get("origin");
  if (!origem) redirect("/?error=origem");
  const { data, error } = await auth().signIn.social({
    provider: "google",
    callbackURL: `${origem}/`,
    errorCallbackURL: `${origem}/`,
  });
  if (error || !data?.url) {
    console.error("Não foi possível iniciar o login:", error?.message);
    redirect("/?error=login");
  }
  redirect(data.url);
}

export async function sair() {
  await auth().signOut();
  redirect("/");
}
