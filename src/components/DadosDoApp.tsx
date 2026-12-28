"use client";

import { useRef, useState } from "react";
import { baixarCopia, baixarPlanilha, lerCopia, restaurarCopia, type Copia } from "@/lib/exportar";
import type { Lancamento } from "@/lib/lancamentos";
import { Opcao } from "./OpcoesFechamento";

type Props = { lancamentos: Lancamento[]; aoTerminar: () => void };

const contar = (n: number) => (n === 1 ? "1 lançamento" : `${n} lançamentos`);

export function DadosDoApp({ lancamentos, aoTerminar }: Props) {
  const arquivo = useRef<HTMLInputElement>(null);
  const [copia, setCopia] = useState<Copia | null>(null);
  const [erro, setErro] = useState(false);

  if (copia) {
    return (
      <div>
        <p>
          Esta cópia é de {copia.criadaEm.toLocaleDateString("pt-BR")} e tem{" "}
          <strong>{contar(copia.quantidade)}</strong>. Ela vai substituir tudo que está no app agora
          ({contar(lancamentos.length)}), e isso não pode ser desfeito.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              restaurarCopia(copia);
              aoTerminar();
            }}
            className="h-12 rounded bg-gasto px-5 font-semibold text-white hover:bg-[#96213a]"
          >
            Substituir tudo
          </button>
          <button
            type="button"
            onClick={() => setCopia(null)}
            className="h-12 rounded px-4 font-semibold hover:bg-mesa"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <Opcao
        titulo="Baixar planilha"
        detalhe="Todos os lançamentos, para abrir no Excel ou no Google Planilhas"
        aoClicar={() => baixarPlanilha(lancamentos)}
      />
      <Opcao
        titulo="Baixar cópia de segurança"
        detalhe="Guarda tudo: lançamentos, etiquetas, limites e meses fechados"
        aoClicar={baixarCopia}
      />
      <Opcao
        titulo="Restaurar uma cópia"
        detalhe="Traz de volta o que está em uma cópia de segurança"
        aoClicar={() => arquivo.current?.click()}
      />
      <input
        ref={arquivo}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (e) => {
          const escolhido = e.target.files?.[0];
          e.target.value = "";
          if (!escolhido) return;
          const lida = lerCopia(await escolhido.text());
          setCopia(lida);
          setErro(lida === null);
        }}
      />
      {erro && (
        <p role="alert" className="mt-2 text-sm font-medium text-gasto">
          Este arquivo não é uma cópia da Saldoteca. Escolha um que comece com “saldoteca-copia”.
        </p>
      )}
    </div>
  );
}
