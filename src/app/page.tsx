import { connection } from "next/server";
import { Suspense } from "react";
import { Abrindo } from "@/components/Abrindo";
import { Entrar } from "@/components/Entrar";
import { Saldoteca } from "@/components/Saldoteca";
import { verAcesso } from "@/server/acesso";
import { carregarDados } from "@/server/dados";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<Abrindo />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Daqui para baixo tudo depende de quem está acessando, então nada é gerado no build.
  await connection();
  const acesso = await verAcesso();
  if (acesso.situacao === "recusado") return <Entrar recusado={acesso.email} />;
  if (acesso.situacao === "fora") {
    return <Entrar houveErro={(await searchParams).error !== undefined} />;
  }
  const dados = await carregarDados(acesso.usuarioId);
  return <Saldoteca inicial={dados} email={acesso.email} />;
}
