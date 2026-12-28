"use client";

import { useId, useRef, useState } from "react";
import { centavosParaCampo, formatarReais, lerValor } from "@/lib/dinheiro";
import { nomeDoIndice, anoDoIndice, type IndiceMes } from "@/lib/fechamento";
import { diaDe, type Lancamento, type Tipo } from "@/lib/lancamentos";
import { AvisoLimite } from "./Limites";
import { Etiquetas } from "./Etiquetas";
import { ORDEM, TEXTOS } from "./tipos";

export type Rascunho = {
  tipo: Tipo;
  descricao: string;
  centavos: number;
  dia: number;
  resgate: boolean;
  /** 1 quando não é parcelado. */
  parcelas: number;
  /** Ao editar ou apagar uma parcela: só ela, ou ela e as próximas. */
  alcance: Alcance;
};

export type Alcance = "esta" | "proximas";

export const MAXIMO_PARCELAS = 99;

type Props = {
  tipoInicial: Tipo;
  /** Preenchido quando é edição. */
  inicial?: Lancamento;
  /** Abre em "Resgatei". */
  resgateInicial?: boolean;
  /** Valor já preenchido em um lançamento novo. */
  centavosIniciais?: number;
  indice: IndiceMes;
  diaPadrao: number;
  ultimoDia: number;
  /** Outros lançamentos do mês, para conferir o limite da etiqueta. */
  outrosDoMes: Lancamento[];
  /** Quanto há investido até este mês, sem contar o lançamento que está sendo editado. */
  investido: number;
  aoSalvar: (rascunho: Rascunho, continuar: boolean) => void;
  aoApagar?: (alcance: Alcance) => void;
};

export function FormLancamento({
  tipoInicial,
  inicial,
  resgateInicial = false,
  centavosIniciais,
  indice,
  diaPadrao,
  ultimoDia,
  outrosDoMes,
  investido,
  aoSalvar,
  aoApagar,
}: Props) {
  const id = useId();
  const [tipo, setTipo] = useState(tipoInicial);
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [valor, setValor] = useState(() => {
    const centavos = inicial?.centavos ?? centavosIniciais;
    return centavos ? centavosParaCampo(centavos) : "";
  });
  const [dia, setDia] = useState(String(inicial ? diaDe(inicial) : diaPadrao));
  const [resgate, setResgate] = useState(inicial?.resgate ?? resgateInicial);
  const [parcelas, setParcelas] = useState("1");
  const [alcance, setAlcance] = useState<Alcance>("esta");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const campoDescricao = useRef<HTMLInputElement>(null);
  const campoValor = useRef<HTMLInputElement>(null);
  const campoParcelas = useRef<HTMLInputElement>(null);
  const campoDia = useRef<HTMLInputElement>(null);

  const podeParcelar = tipo === "gasto" && !inicial;
  const numeroParcelas = podeParcelar ? Number(parcelas) : 1;
  const parcelasValidas =
    Number.isInteger(numeroParcelas) && numeroParcelas >= 1 && numeroParcelas <= MAXIMO_PARCELAS;
  const centavosLidos = lerValor(valor);
  const ehResgate = tipo === "investimento" && resgate;

  function salvar(continuar: boolean) {
    const nome = descricao.trim();
    const centavos = centavosLidos;
    const numeroDia = Number(dia);
    setAviso("");

    if (!nome) {
      setErro("Escreva o que é, por exemplo: Salário.");
      campoDescricao.current?.focus();
      return;
    }
    if (centavos === null) {
      setErro("Digite um valor maior que zero, por exemplo: 3.500,00.");
      campoValor.current?.focus();
      return;
    }
    if (ehResgate && centavos > investido) {
      setErro(
        investido > 0
          ? `Você tem ${formatarReais(investido)} investidos até aqui. Se resgatou mais por causa do rendimento, lance a diferença em Entrou.`
          : "Você ainda não tem nada investido até este mês para resgatar.",
      );
      campoValor.current?.focus();
      return;
    }
    if (!parcelasValidas) {
      setErro(`O número de parcelas vai de 1 a ${MAXIMO_PARCELAS}.`);
      campoParcelas.current?.focus();
      return;
    }
    if (!Number.isInteger(numeroDia) || numeroDia < 1 || numeroDia > ultimoDia) {
      setErro(`Neste mês o dia vai de 1 a ${ultimoDia}.`);
      campoDia.current?.focus();
      return;
    }

    setErro(null);
    aoSalvar(
      {
        tipo,
        descricao: nome,
        centavos,
        dia: numeroDia,
        resgate: ehResgate,
        parcelas: numeroParcelas,
        alcance,
      },
      continuar,
    );
    if (continuar) {
      setAviso(`${nome} adicionado.`);
      setDescricao("");
      setValor("");
      setParcelas("1");
      campoDescricao.current?.focus();
    }
  }

  const descritoPor = erro ? `${id}-erro` : undefined;

  return (
    <form
      noValidate
      onInput={() => setErro(null)}
      onSubmit={(e) => {
        e.preventDefault();
        salvar(false);
      }}
      className="grid grid-cols-1 gap-5"
    >
      {!inicial?.parcela && (
        <Escolha
          legenda="Tipo de lançamento"
          nome="tipo"
          opcoes={ORDEM.map((t) => ({ valor: t, texto: TEXTOS[t].titulo }))}
          valor={tipo}
          aoMudar={setTipo}
        />
      )}
      {tipo === "investimento" && (
        <Escolha
          legenda="O dinheiro foi ou voltou"
          nome="resgate"
          opcoes={[
            { valor: "nao", texto: "Investi" },
            { valor: "sim", texto: "Resgatei" },
          ]}
          valor={resgate ? "sim" : "nao"}
          aoMudar={(v) => {
            setResgate(v === "sim");
            setErro(null);
          }}
        />
      )}
      {inicial?.parcela && (
        <Escolha
          legenda={`Parcela ${inicial.parcela.numero} de ${inicial.parcela.total}. O que mudar aqui vale para:`}
          mostrarLegenda
          nome="alcance"
          opcoes={[
            { valor: "esta", texto: "Só esta" },
            { valor: "proximas", texto: "Esta e as próximas" },
          ]}
          valor={alcance}
          aoMudar={setAlcance}
        />
      )}

      <div className="grid grid-cols-1 gap-4">
        {!inicial && (
          <Etiquetas
            key={tipo}
            tipo={tipo}
            escolhida={descricao}
            aoEscolher={(nome) => {
              setDescricao(nome);
              setErro(null);
              campoValor.current?.focus();
            }}
          />
        )}
        <label className="grid gap-1 text-sm text-apoio">
          O que é
          <input
            ref={campoDescricao}
            className="campo w-full text-tinta"
            value={descricao}
            maxLength={60}
            autoComplete="off"
            placeholder={inicial ? undefined : "Escolha uma etiqueta ou escreva"}
            aria-describedby={descritoPor}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </label>
      </div>

      <div
        className={`grid gap-3 ${podeParcelar ? "grid-cols-[1fr_4.75rem_4.25rem]" : "grid-cols-[1fr_5rem]"}`}
      >
        <label className="grid gap-1 text-sm text-apoio">
          {podeParcelar && numeroParcelas > 1 ? "Valor da parcela (R$)" : "Valor (R$)"}
          <input
            ref={campoValor}
            className="campo w-full text-tinta"
            value={valor}
            inputMode="decimal"
            placeholder="0,00"
            autoComplete="off"
            aria-describedby={descritoPor}
            onChange={(e) => setValor(e.target.value)}
          />
        </label>
        {podeParcelar && (
          <label className="grid gap-1 text-sm text-apoio">
            Parcelas
            <input
              ref={campoParcelas}
              className="campo w-full text-center text-tinta"
              value={parcelas}
              inputMode="numeric"
              maxLength={2}
              autoComplete="off"
              aria-describedby={descritoPor}
              onChange={(e) => setParcelas(e.target.value)}
              onFocus={(e) => e.target.select()}
            />
          </label>
        )}
        <label className="grid gap-1 text-sm text-apoio">
          Dia
          <input
            ref={campoDia}
            className="campo w-full text-center text-tinta"
            value={dia}
            inputMode="numeric"
            maxLength={2}
            autoComplete="off"
            aria-describedby={descritoPor}
            onChange={(e) => setDia(e.target.value)}
          />
        </label>
      </div>

      {podeParcelar && parcelasValidas && numeroParcelas > 1 && centavosLidos !== null && (
        <p className="text-sm">
          {numeroParcelas}x de {formatarReais(centavosLidos)}, total de{" "}
          <strong>{formatarReais(centavosLidos * numeroParcelas)}</strong>. A última cai em{" "}
          {nomeDoIndice(indice + numeroParcelas - 1)} de {anoDoIndice(indice + numeroParcelas - 1)}.
        </p>
      )}
      {tipo === "gasto" && (
        <AvisoLimite nome={descricao} centavos={centavosLidos ?? 0} outrosDoMes={outrosDoMes} />
      )}
      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-sm font-medium text-gasto">
          {erro}
        </p>
      )}
      <p role="status" className="text-sm font-medium text-entrada empty:hidden">
        {aviso}
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="h-12 flex-1 rounded bg-tinta px-5 font-semibold whitespace-nowrap text-white hover:bg-[#1d4a53]"
        >
          {inicial ? "Salvar" : "Adicionar"}
        </button>
        {inicial ? (
          <button
            type="button"
            onClick={() => aoApagar?.(alcance)}
            className="h-12 rounded px-4 font-semibold text-gasto hover:bg-gasto/10"
          >
            Apagar
          </button>
        ) : (
          <button
            type="button"
            onClick={() => salvar(true)}
            className="h-12 rounded px-4 font-semibold whitespace-nowrap hover:bg-mesa"
          >
            Adicionar e lançar outro
          </button>
        )}
      </div>
    </form>
  );
}

function Escolha<T extends string>(props: {
  legenda: string;
  mostrarLegenda?: boolean;
  nome: string;
  opcoes: { valor: T; texto: string }[];
  valor: T;
  aoMudar: (valor: T) => void;
}) {
  return (
    <fieldset>
      <legend className={props.mostrarLegenda ? "mb-2 text-sm text-apoio" : "sr-only"}>
        {props.legenda}
      </legend>
      <div className="flex rounded bg-mesa p-1">
        {props.opcoes.map((o) => (
          <label
            key={o.valor}
            className={`grid h-11 flex-1 cursor-pointer place-items-center rounded-sm has-focus-visible:outline-3 has-focus-visible:outline-investimento ${
              o.valor === props.valor ? "bg-ficha font-bold" : "text-apoio"
            }`}
          >
            <input
              type="radio"
              name={props.nome}
              className="sr-only"
              checked={o.valor === props.valor}
              onChange={() => props.aoMudar(o.valor)}
            />
            {o.texto}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
