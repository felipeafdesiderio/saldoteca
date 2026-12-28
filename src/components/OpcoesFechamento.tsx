import { formatarReais } from "@/lib/dinheiro";
import { nomeDoIndice, type Pendencia } from "@/lib/fechamento";
import type { Tipo } from "@/lib/lancamentos";

type Props = {
  pendencia: Pendencia;
  /** Abre o formulário já com o valor do saldo. */
  aoLancar: (tipo: Tipo, resgate?: boolean) => void;
  /** Se há dinheiro investido que possa cobrir uma falta. */
  podeResgatar: boolean;
  aoLevar: () => void;
};

/** As saídas para o dinheiro que sobrou (ou faltou) em um mês. */
export function OpcoesFechamento({ pendencia, podeResgatar, aoLancar, aoLevar }: Props) {
  const { indice, saldo } = pendencia;
  const mes = nomeDoIndice(indice);
  const proximo = nomeDoIndice(indice + 1);
  const valor = formatarReais(Math.abs(saldo));

  return (
    <div>
      <p>
        {saldo > 0 ? (
          <>
            Ainda há <strong>{valor}</strong> na conta em {mes}. O que você vai fazer com esse
            dinheiro?
          </>
        ) : (
          <>
            Faltaram <strong className="text-gasto">{valor}</strong> em {mes}. Como você cobriu?
          </>
        )}
      </p>
      <div className="mt-5 grid gap-2">
        {saldo > 0 ? (
          <>
            <Opcao
              titulo="Investir"
              detalhe="Tudo ou só uma parte"
              aoClicar={() => aoLancar("investimento")}
            />
            <Opcao
              titulo="Lançar um gasto que faltou"
              detalhe="O dinheiro já saiu da conta"
              aoClicar={() => aoLancar("gasto")}
            />
            <Opcao
              titulo={`Deixar na conta e levar para ${proximo}`}
              detalhe={`${proximo[0].toUpperCase()}${proximo.slice(1)} começa com ${valor}`}
              aoClicar={aoLevar}
            />
          </>
        ) : (
          <>
            <Opcao
              titulo="Lançar uma entrada que faltou"
              detalhe="Entrou dinheiro e não foi anotado"
              aoClicar={() => aoLancar("entrada")}
            />
            {podeResgatar && (
              <Opcao
                titulo="Resgatar de um investimento"
                detalhe="Usou dinheiro que estava investido"
                aoClicar={() => aoLancar("investimento", true)}
              />
            )}
            <Opcao
              titulo={`Levar a falta para ${proximo}`}
              detalhe={`${proximo[0].toUpperCase()}${proximo.slice(1)} começa devendo ${valor}`}
              aoClicar={aoLevar}
            />
          </>
        )}
      </div>
    </div>
  );
}

export function Opcao(props: { titulo: string; detalhe: string; aoClicar: () => void }) {
  return (
    <button
      type="button"
      onClick={props.aoClicar}
      className="rounded border border-divisoria px-4 py-3 text-left hover:border-tinta hover:bg-mesa/40"
    >
      <span className="block font-semibold">{props.titulo}</span>
      <span className="block text-sm text-apoio">{props.detalhe}</span>
    </button>
  );
}
