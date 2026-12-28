"use client";

import { useEffect, useRef, useState } from "react";
import { formatarReais } from "@/lib/dinheiro";
import {
  anoDoIndice,
  calcularSaldos,
  indiceDe,
  levarParaProximo,
  mesDoIndice,
  nomeDoIndice,
  reabrir,
  useFechamentos,
  type Pendencia,
} from "@/lib/fechamento";
import {
  adicionar,
  atualizar,
  diaDe,
  diasNoMes,
  doMes,
  MESES,
  investidoAte,
  montarData,
  nomeDe,
  novoId,
  separarParcelasFuturas,
  remover,
  restaurar,
  resumir,
  useLancamentos,
  type Lancamento,
  type Tipo,
} from "@/lib/lancamentos";
import { iniciarLojas } from "@/lib/loja";
import type { Dados } from "@/lib/modelo";
import { sair } from "@/server/acoes";
import { Abrindo } from "./Abrindo";
import { AbasMeses } from "./AbasMeses";
import { DadosDoApp } from "./DadosDoApp";
import { FormLancamento, type Alcance, type Rascunho } from "./FormLancamento";
import { JanelaLancamento } from "./JanelaLancamento";
import { Logo } from "./Logo";
import { OpcoesFechamento } from "./OpcoesFechamento";
import { ResumoMes } from "./ResumoMes";
import { ResumoAno } from "./ResumoAno";
import { Secao } from "./Secao";
import { AvisoSincronia } from "./AvisoSincronia";
import { DadosAntigos } from "./DadosAntigos";
import { ORDEM } from "./tipos";
import { useManterAtualizado } from "./useManterAtualizado";

type Janela =
  | { modo: "lancar"; tipo: Tipo; editando?: Lancamento; centavos?: number; resgate?: boolean }
  | { modo: "dados" }
  | { modo: "fechar"; pendencia: Pendencia };

export function Saldoteca({ inicial, email }: { inicial: Dados; email: string }) {
  // Só no navegador: no servidor, a memória é compartilhada entre pessoas diferentes.
  useState(() => {
    if (typeof window !== "undefined") iniciarLojas(inicial);
  });
  useManterAtualizado();

  const lancamentos = useLancamentos();
  if (!lancamentos) return <Abrindo />;
  return <Painel lancamentos={lancamentos} email={email} />;
}

function Painel({ lancamentos, email }: { lancamentos: Lancamento[]; email: string }) {
  const [hoje] = useState(() => new Date());
  const [ano, setAno] = useState(hoje.getFullYear());
  const [mes, setMes] = useState(hoje.getMonth());
  const [verAno, setVerAno] = useState(false);
  const [apagado, setApagado] = useState<Lancamento[] | null>(null);
  const [janela, setJanela] = useState<Janela | null>(null);
  const refJanela = useRef<HTMLDialogElement>(null);
  const [recente, setRecente] = useState<string | null>(null);

  useEffect(() => {
    if (!apagado) return;
    const tempo = setTimeout(() => setApagado(null), 8000);
    return () => clearTimeout(tempo);
  }, [apagado]);

  const lista = doMes(lancamentos, ano, mes);
  const { feitos, futuras } = separarParcelasFuturas(lancamentos, hoje);
  const doAno = feitos.filter((l) => l.data.startsWith(`${ano}-`));
  const totalAno = resumir(doAno);

  const indice = indiceDe(ano, mes);
  const saldos = calcularSaldos(lancamentos, useFechamentos());
  const saldoMes = saldos.saldoDe(indice);
  const bloqueio = saldos.bloqueioDe(indice);

  const mesAnterior = mes === 0 ? 11 : mes - 1;
  const anoDoAnterior = mes === 0 ? ano - 1 : ano;
  // Parcelas já aparecem sozinhas em cada mês, e resgate não se repete.
  const paraCopiar = doMes(lancamentos, anoDoAnterior, mesAnterior).filter(
    (l) => !l.parcela && !l.resgate,
  );
  const mesSemPreencher = lista.every((l) => l.parcela);

  const ehMesAtual = ano === hoje.getFullYear() && mes === hoje.getMonth();
  const diaPadrao = ehMesAtual ? hoje.getDate() : 1;

  function abrirAba(aba: number | "ano") {
    setVerAno(aba === "ano");
    if (aba !== "ano") setMes(aba);
  }

  function copiarMesAnterior() {
    adicionar(
      paraCopiar.map((l) => ({
        tipo: l.tipo,
        descricao: l.descricao,
        centavos: l.centavos,
        data: montarData(ano, mes, diaDe(l)),
      })),
    );
  }

  /** A parcela e, se pedido, as seguintes da mesma compra. */
  function alcancados(l: Lancamento, alcance: Alcance): Lancamento[] {
    const { parcela } = l;
    if (!parcela || alcance === "esta") return [l];
    return lancamentos.filter(
      (o) => o.parcela?.compra === parcela.compra && o.parcela.numero >= parcela.numero,
    );
  }

  function salvar(rascunho: Rascunho) {
    const { tipo, descricao, centavos, dia, parcelas, alcance } = rascunho;
    const dados = { tipo, descricao, centavos, ...(rascunho.resgate && { resgate: true }) };

    if (janela?.modo === "lancar" && janela.editando) {
      const { editando } = janela;
      atualizar(
        alcancados(editando, alcance).map((l) => ({
          ...dados,
          id: l.id,
          data: montarData(Number(l.data.slice(0, 4)), Number(l.data.slice(5, 7)) - 1, dia),
          ...(l.parcela && { parcela: l.parcela }),
        })),
      );
      setRecente(editando.id);
      return;
    }

    const compra = novoId();
    const criados = adicionar(
      Array.from({ length: parcelas }, (_, i) => ({
        ...dados,
        data: montarData(anoDoIndice(indice + i), mesDoIndice(indice + i), dia),
        ...(parcelas > 1 && { parcela: { compra, numero: i + 1, total: parcelas } }),
      })),
    );
    setRecente(criados[0].id);
  }

  const investidoNoIndice = (i: number) =>
    investidoAte(lancamentos, anoDoIndice(i), mesDoIndice(i));

  /** Vai até o mês pendente e abre o formulário com o valor que precisa de destino. */
  function lancarPendencia(pendencia: Pendencia, tipo: Tipo, resgate = false) {
    setAno(anoDoIndice(pendencia.indice));
    setMes(mesDoIndice(pendencia.indice));
    setJanela({ modo: "lancar", tipo, resgate, centavos: Math.abs(pendencia.saldo) });
  }

  return (
    <main className="mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 sm:gap-x-8 px-1">
        <Logo />
        <div className="flex items-center gap-1">
          <BotaoAno texto="Ano anterior" desenho="M10 3L5 8l5 5" aoClicar={() => setAno(ano - 1)} />
          <span className="w-14 text-center text-xl font-bold" aria-live="polite">
            {ano}
          </span>
          <BotaoAno texto="Próximo ano" desenho="M6 3l5 5-5 5" aoClicar={() => setAno(ano + 1)} />
        </div>
        <p className={verAno ? "invisible hidden sm:block" : "w-full sm:w-auto"}>
          Guardado em {ano}:{" "}
          <strong data-testid="guardado-ano">
            {formatarReais(totalAno.entrou - totalAno.saiu)}
          </strong>
        </p>
      </div>

      {lancamentos.length === 0 && <DadosAntigos />}

      <AbasMeses
        ano={ano}
        aberta={verAno ? "ano" : mes}
        lista={lancamentos}
        saldos={saldos}
        aoEscolher={abrirAba}
      />

      {verAno ? (
        <ResumoAno
          ano={ano}
          lancamentos={feitos}
          futuras={futuras}
          aoAbrirMes={abrirAba}
          aoAbrirAno={setAno}
        />
      ) : bloqueio ? (
        <div className="rounded-b-md bg-ficha px-4 py-8 sm:px-10 sm:py-12">
          <div className="max-w-[30rem]">
            <h1 className="mb-3 text-2xl font-bold">
              Feche {nomeDoIndice(bloqueio.indice)} para liberar {MESES[mes].toLowerCase()}
            </h1>
            <OpcoesFechamento
              pendencia={bloqueio}
              podeResgatar={investidoNoIndice(bloqueio.indice) > 0}
              aoLancar={(tipo, resgate) => lancarPendencia(bloqueio, tipo, resgate)}
              aoLevar={() => levarParaProximo(bloqueio.indice, bloqueio.saldo)}
            />
            {lista.length > 0 && (
              <p className="mt-5 text-apoio">
                O que você já lançou em {MESES[mes].toLowerCase()} está guardado e volta a aparecer
                depois disso.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-16 gap-y-10 rounded-b-md bg-ficha px-4 py-6 sm:px-10 sm:py-10 lg:grid-cols-[25rem_1fr]">
          <div>
            <ResumoMes
              ano={ano}
              mes={mes}
              lista={lista}
              saldoMes={saldoMes}
              totalInvestido={investidoAte(lancamentos, ano, mes)}
              aoFechar={() =>
                setJanela({ modo: "fechar", pendencia: { indice, saldo: saldoMes.saldo } })
              }
              aoReabrir={() => reabrir(indice)}
              aoAdicionar={() =>
                setJanela({ modo: "lancar", tipo: lista.length === 0 ? "entrada" : "gasto" })
              }
            />
          </div>

          <div className="grid grid-cols-1 content-start gap-8">
            {mesSemPreencher && paraCopiar.length > 0 && (
              <div className="border-l-4 border-marca py-1 pl-4">
                <p>Quer começar com os lançamentos de {MESES[mesAnterior].toLowerCase()}?</p>
                <button
                  type="button"
                  onClick={copiarMesAnterior}
                  className="mt-3 h-11 rounded border border-tinta px-4 font-semibold hover:bg-mesa"
                >
                  Copiar {MESES[mesAnterior].toLowerCase()}
                </button>
              </div>
            )}
            {ORDEM.map((tipo) => (
              <Secao
                key={tipo}
                tipo={tipo}
                lista={lista}
                recente={recente}
                aoAdicionar={() => setJanela({ modo: "lancar", tipo })}
                aoEditar={(l) => setJanela({ modo: "lancar", tipo, editando: l })}
              />
            ))}
          </div>
        </div>
      )}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-1">
        <p className="min-w-0 break-words text-apoio">{email}</p>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setJanela({ modo: "dados" })}
            className="min-h-11 rounded underline underline-offset-4"
          >
            Exportar meus dados
          </button>
          <form action={sair}>
            <button className="min-h-11 rounded underline underline-offset-4">Sair</button>
          </form>
        </div>
      </footer>
      <AvisoSincronia />

      {janela?.modo === "dados" && (
        <JanelaLancamento
          key="dados"
          janela={refJanela}
          titulo="Seus dados"
          aoFechar={() => setJanela(null)}
        >
          <DadosDoApp lancamentos={lancamentos} aoTerminar={() => refJanela.current?.close()} />
        </JanelaLancamento>
      )}

      {janela?.modo === "fechar" && (
        <JanelaLancamento
          key="fechar"
          janela={refJanela}
          titulo={`Fechar ${nomeDoIndice(janela.pendencia.indice)}`}
          aoFechar={() => setJanela(null)}
        >
          <OpcoesFechamento
            pendencia={janela.pendencia}
            podeResgatar={investidoNoIndice(janela.pendencia.indice) > 0}
            aoLancar={(tipo, resgate) => lancarPendencia(janela.pendencia, tipo, resgate)}
            aoLevar={() => {
              levarParaProximo(janela.pendencia.indice, janela.pendencia.saldo);
              refJanela.current?.close();
            }}
          />
        </JanelaLancamento>
      )}

      {janela?.modo === "lancar" && (
        <JanelaLancamento
          key="lancar"
          janela={refJanela}
          titulo={janela.editando ? "Editar lançamento" : `Novo em ${MESES[mes].toLowerCase()}`}
          aoFechar={() => setJanela(null)}
        >
          <FormLancamento
            tipoInicial={janela.tipo}
            inicial={janela.editando}
            resgateInicial={janela.resgate}
            centavosIniciais={janela.centavos}
            diaPadrao={diaPadrao}
            ultimoDia={diasNoMes(ano, mes)}
            indice={indice}
            outrosDoMes={lista.filter((l) => l.id !== janela.editando?.id)}
            investido={investidoAte(
              lancamentos.filter((l) => l.id !== janela.editando?.id),
              ano,
              mes,
            )}
            aoSalvar={(rascunho, continuar) => {
              salvar(rascunho);
              if (!continuar) refJanela.current?.close();
            }}
            aoApagar={(alcance) => {
              if (!janela.editando) return;
              const apagados = alcancados(janela.editando, alcance);
              remover(apagados);
              setApagado(apagados);
              refJanela.current?.close();
            }}
          />
        </JanelaLancamento>
      )}

      <div role="status" className="fixed inset-x-0 bottom-4 z-10 flex justify-center px-4">
        {apagado && (
          <div className="flex items-center gap-4 rounded bg-tinta py-2 pr-2 pl-4 text-white">
            <span className="min-w-0 break-words">
              {apagado.length > 1
                ? `${apagado.length} parcelas de ${apagado[0].descricao} apagadas.`
                : `${nomeDe(apagado[0])} apagado.`}
            </span>
            <button
              type="button"
              className="h-11 shrink-0 rounded px-3 font-semibold text-marca hover:bg-white/10"
              onClick={() => {
                restaurar(apagado);
                setApagado(null);
              }}
            >
              Desfazer
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

function BotaoAno(props: { texto: string; desenho: string; aoClicar: () => void }) {
  return (
    <button
      type="button"
      aria-label={props.texto}
      title={props.texto}
      onClick={props.aoClicar}
      className="grid size-11 place-items-center rounded hover:bg-divisoria"
    >
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
        <path d={props.desenho} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  );
}
