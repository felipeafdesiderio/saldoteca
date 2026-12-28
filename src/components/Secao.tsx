import { formatarReais } from "@/lib/dinheiro";
import { diaDe, nomeDe, somar, valorDe, type Lancamento, type Tipo } from "@/lib/lancamentos";
import { TEXTOS } from "./tipos";

type Props = {
  tipo: Tipo;
  lista: Lancamento[];
  recente: string | null;
  aoAdicionar: () => void;
  aoEditar: (lancamento: Lancamento) => void;
};

export function Secao({ tipo, lista, recente, aoAdicionar, aoEditar }: Props) {
  const textos = TEXTOS[tipo];
  const itens = lista.filter((l) => l.tipo === tipo);

  return (
    <section aria-labelledby={`titulo-${tipo}`}>
      <div className="flex items-center gap-3">
        <span className={`size-3 ${textos.fundo}`} aria-hidden="true" />
        <h2 id={`titulo-${tipo}`} className="flex-1 text-lg font-bold">
          {textos.titulo}
        </h2>
        <p className={`text-lg font-bold ${textos.cor}`} data-testid={`total-${tipo}`}>
          {formatarReais(somar(itens, tipo))}
        </p>
        <button
          type="button"
          onClick={aoAdicionar}
          aria-label={textos.novo}
          title={textos.novo}
          className="-mr-3 grid size-11 place-items-center rounded text-apoio hover:bg-mesa hover:text-tinta"
        >
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
            <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.75" />
          </svg>
        </button>
      </div>

      {itens.length === 0 ? (
        <p className="pl-6 text-apoio">{textos.vazio}</p>
      ) : (
        <ul>
          {itens.map((l) => (
            <li key={l.id} className={l.id === recente ? "recente" : undefined}>
              <button
                type="button"
                onClick={() => aoEditar(l)}
                title="Editar ou apagar"
                className="flex min-h-11 w-full items-baseline gap-4 rounded py-2 pr-11 pl-6 text-left hover:bg-mesa/50"
              >
                <span className="min-w-0 flex-1 break-words">
                  {nomeDe(l)}
                  <span className="ml-2 text-sm whitespace-nowrap text-apoio">dia {diaDe(l)}</span>
                </span>
                <span className="shrink-0">{formatarReais(valorDe(l))}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
