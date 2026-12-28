import { useEffect } from "react";
import { iniciarLojas } from "@/lib/loja";
import { enviar, temPendencias, versaoLocal } from "@/lib/sincronia";
import { buscarDoBanco } from "@/server/acoes";

const INTERVALO_MINIMO = 15_000;

/** Ao voltar para o app, busca o que foi lançado em outro aparelho. */
export function useManterAtualizado() {
  useEffect(() => {
    let ultima = Date.now();

    async function atualizar() {
      if (document.visibilityState !== "visible") return;
      if (temPendencias()) return void enviar();
      if (Date.now() - ultima < INTERVALO_MINIMO) return;
      ultima = Date.now();
      const versao = versaoLocal();
      const dados = await buscarDoBanco().catch(() => null);
      // Se a pessoa mexeu em algo durante a busca, o que está na tela é mais novo.
      if (dados && versao === versaoLocal()) iniciarLojas(dados);
    }

    function avisarAntesDeSair(e: BeforeUnloadEvent) {
      if (temPendencias()) e.preventDefault();
    }

    document.addEventListener("visibilitychange", atualizar);
    window.addEventListener("online", enviar);
    window.addEventListener("beforeunload", avisarAntesDeSair);
    return () => {
      document.removeEventListener("visibilitychange", atualizar);
      window.removeEventListener("online", enviar);
      window.removeEventListener("beforeunload", avisarAntesDeSair);
    };
  }, []);
}
