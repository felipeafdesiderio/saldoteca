import { formatarReais } from "@/lib/dinheiro";
import { gastoCom, mesmaEtiqueta, situacaoDoLimite, useLimites } from "@/lib/etiquetas";
import type { Lancamento } from "@/lib/lancamentos";

const CORES = { livre: "bg-tinta", perto: "bg-marca", passou: "bg-gasto" };

/** Só aparece quando existe algum limite definido. */
export function LimitesDoMes({ lista }: { lista: Lancamento[] }) {
  const limites = useLimites()
    .map(({ nome, centavos }) => ({ nome, limite: centavos, gasto: gastoCom(nome, lista) }))
    .sort((a, b) => b.gasto / b.limite - a.gasto / a.limite);
  if (limites.length === 0) return null;

  return (
    <section className="mt-8 border-t border-linha pt-6" aria-labelledby="limites">
      <h2 id="limites" className="mb-3 text-apoio">
        Limites do mês
      </h2>
      <ul className="grid gap-4">
        {limites.map(({ nome, limite, gasto }) => {
          const situacao = situacaoDoLimite(gasto, limite);
          return (
            <li key={nome}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">{nome}</span>
                <span className="text-sm">
                  {formatarReais(gasto)} de {formatarReais(limite)}
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-sm bg-linha" aria-hidden="true">
                <div
                  className={`h-2 rounded-sm ${CORES[situacao]}`}
                  style={{ width: `${Math.min(gasto / limite, 1) * 100}%` }}
                />
              </div>
              {situacao !== "livre" && (
                <p
                  className={`mt-1 text-sm font-medium ${situacao === "passou" ? "text-gasto" : ""}`}
                >
                  {situacao === "passou"
                    ? `Passou ${formatarReais(gasto - limite)} do limite`
                    : gasto === limite
                      ? "Chegou no limite"
                      : `Perto do limite: restam ${formatarReais(limite - gasto)}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Dentro do formulário: avisa antes de salvar, mas não impede. */
export function AvisoLimite(props: { nome: string; centavos: number; outrosDoMes: Lancamento[] }) {
  const { nome, centavos, outrosDoMes } = props;
  const limite = useLimites().find((l) => mesmaEtiqueta(l.nome, nome));
  if (!limite) return null;

  const total = gastoCom(limite.nome, outrosDoMes) + centavos;
  const passou = total > limite.centavos;
  return (
    <p role="status" className={`text-sm ${passou ? "font-medium text-gasto" : ""}`}>
      {passou
        ? `${limite.nome} vai passar ${formatarReais(total - limite.centavos)} do limite de ${formatarReais(limite.centavos)}.`
        : `${limite.nome}: ${formatarReais(total)} do limite de ${formatarReais(limite.centavos)}.`}
    </p>
  );
}
