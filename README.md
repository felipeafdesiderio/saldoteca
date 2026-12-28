<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-escura.svg">
  <img src="docs/logo-clara.svg" alt="Saldoteca" width="340">
</picture>

Controle pessoal de quanto entrou, saiu, foi investido e sobrou em cada mês.

**[Abrir o app: saldoteca.vercel.app](https://saldoteca.vercel.app)**

![Next.js 16](https://img.shields.io/badge/Next.js-16-12333a)
![React 19](https://img.shields.io/badge/React-19-12333a)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-12333a)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-12333a)

</div>

![Tela de um mês, com saldo, limites e lançamentos](docs/tela-mes.png)

<sub>Os valores das imagens são de exemplo.</sub>

## Sumário

- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Como rodar](#como-rodar)
- [Arquitetura](#arquitetura)
- [Modelo de dados](#modelo-de-dados)
- [Regras de negócio](#regras-de-negócio)
- [Publicação](#publicação)
- [Fluxo de branches](#fluxo-de-branches)
- [Próximos passos](#próximos-passos)

## Funcionalidades

- **Lançamentos por mês:** entradas, gastos e investimentos, com edição, exclusão e desfazer.
- **Fechamento de mês:** o mês seguinte fica bloqueado enquanto houver saldo sem destino.
- **Parcelas:** uma compra parcelada aparece sozinha nos meses seguintes.
- **Etiquetas e limites:** atalhos personalizados e um teto de gasto mensal por etiqueta.
- **Investimentos:** total acumulado entre os anos, com aportes e resgates.
- **Resumo do ano:** totais, comparação mês a mês, gastos por nome e comparação entre anos.
- **Exportação:** planilha CSV e cópia de segurança JSON, que pode ser restaurada.
- **Instalável no celular:** manifest e ícones para adicionar à tela de início.

<details>
<summary>Ver a tela do resumo do ano</summary>

![Resumo do ano, com totais, meses e gastos por nome](docs/tela-ano.png)

</details>

## Tecnologias

| Camada | Tecnologia | Versão | Papel no projeto |
| --- | --- | --- | --- |
| Framework | [Next.js](https://nextjs.org) (App Router) | 16.5 | Rotas, build com Turbopack, metadados, ícones e manifest |
| Interface | [React](https://react.dev) | 19.3 | Componentes e estado; `useSyncExternalStore` liga a tela aos dados |
| Linguagem | [TypeScript](https://www.typescriptlang.org) | 5.9 | Tipagem em modo `strict` |
| Estilo | [Tailwind CSS](https://tailwindcss.com) | 4.3 | Classes utilitárias; cores e fonte definidas com `@theme` em `globals.css` |
| Fonte | [Archivo](https://fontsource.org/fonts/archivo) (Fontsource) | 5.3 | Fonte variável em peso e largura, servida pelo próprio app |
| Qualidade | [ESLint](https://eslint.org) | 10 | Regras `core-web-vitals` e `typescript` do Next.js |
| Dados | `localStorage` | - | Persistência no navegador |
| Hospedagem | [Vercel](https://vercel.com) | - | Publicação do site |

Não há biblioteca de componentes, de gráficos nem de estado. Os gráficos são HTML e CSS, as
janelas usam o elemento nativo `<dialog>` e as animações respeitam `prefers-reduced-motion`.

## Como rodar

**Requisitos:** [Node.js](https://nodejs.org) 20.19 ou mais novo na linha 20, 22.13 ou mais novo na
linha 22, ou 24 em diante. O npm já vem junto.

```bash
git clone https://github.com/felipeafdesiderio/saldoteca.git
cd saldoteca
npm install
npm run dev
```

Depois, abra <http://localhost:3000>. Não é preciso configurar variáveis de ambiente.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento, com atualização automática |
| `npm run build` | Gera a versão de produção e confere os tipos |
| `npm run start` | Serve a versão gerada por `npm run build` |
| `npm run lint` | Verifica o código com o ESLint |

## Arquitetura

O app tem uma única rota, `/`, gerada de forma estática. Tudo que depende dos dados é renderizado
no navegador, porque é lá que eles estão. As regras ficam em `src/lib`, separadas da interface.

```mermaid
flowchart LR
  C["Componentes<br/>src/components"] -->|adicionar, atualizar, remover| R["Regras<br/>src/lib"]
  R --> L["loja.ts"]
  L <--> S[("localStorage")]
  L -->|useSyncExternalStore| C
```

```text
src/
├── app/
│   ├── layout.tsx            Estrutura da página, metadados e fonte
│   ├── page.tsx              Rota /
│   ├── manifest.ts           Dados para instalar no celular
│   ├── globals.css           Cores, fonte e animações
│   ├── icon.svg              Ícone da aba do navegador
│   └── apple-icon.png        Ícone no iPhone
├── components/
│   ├── Saldoteca.tsx         Tela principal e estado da navegação
│   ├── AbasMeses.tsx         Abas do ano e dos 12 meses
│   ├── ResumoMes.tsx         Saldo, barra do mês e total investido
│   ├── ResumoAno.tsx         Resumo do ano, só para consulta
│   ├── Secao.tsx             Lista de entradas, gastos ou investimentos
│   ├── FormLancamento.tsx    Formulário de criar e editar
│   ├── Etiquetas.tsx         Seleção e organização das etiquetas
│   ├── Limites.tsx           Limites do mês e aviso no formulário
│   ├── OpcoesFechamento.tsx  Destinos possíveis para o saldo
│   ├── DadosDoApp.tsx        Exportar e restaurar
│   ├── JanelaLancamento.tsx  Janela sobre a tela, com <dialog>
│   ├── Logo.tsx              Logo do cabeçalho
│   ├── tipos.ts              Textos e cores de cada tipo
│   └── useNumeroAnimado.ts   Animação do saldo
└── lib/
    ├── loja.ts               Leitura e gravação, com validação
    ├── lancamentos.ts        Tipos, somas e alterações de lançamentos
    ├── fechamento.ts         Saldo entre meses e bloqueio
    ├── etiquetas.ts          Etiquetas e limites
    ├── ano.ts                Agrupamentos do resumo do ano
    ├── exportar.ts           CSV, cópia de segurança e restauração
    └── dinheiro.ts           Leitura e formatação de valores em reais
```

### Decisões técnicas

- **Dinheiro em centavos.** Todo valor é um número inteiro, o que evita erros de arredondamento.
- **Persistência isolada.** Só `loja.ts` acessa o `localStorage`, para facilitar a troca por um banco.
- **Dados validados na leitura.** Registros inválidos são descartados em vez de quebrar a tela.
- **Sincronia entre abas.** O evento `storage` atualiza as outras abas abertas do navegador.

## Modelo de dados

```ts
type Lancamento = {
  id: string;
  tipo: "entrada" | "gasto" | "investimento";
  descricao: string;
  centavos: number; // sempre inteiro e positivo
  data: string; // "2027-01-05"
  resgate?: boolean; // só em investimento: o dinheiro voltou para a conta
  parcela?: { compra: string; numero: number; total: number }; // só em gasto
};
```

| Chave no `localStorage` | Conteúdo |
| --- | --- |
| `saldoteca:v1` | Lançamentos |
| `saldoteca:etiquetas:v1` | Etiquetas de cada tipo |
| `saldoteca:limites:v1` | Limite mensal por etiqueta de gasto |
| `saldoteca:fechamentos:v1` | Meses cujo saldo foi levado para o seguinte |

> [!IMPORTANT]
> Os dados ficam somente no navegador em uso. Eles não aparecem em outro aparelho nem em outro
> endereço, e limpar os dados do navegador apaga tudo. Use **Exportar meus dados**, no rodapé, para
> baixar uma cópia de segurança.

## Regras de negócio

- **Saldo do mês** = saldo trazido + entradas − gastos − investimentos + resgates.
- **Bloqueio:** com saldo diferente de zero, os meses seguintes só abrem depois que o valor for
  lançado ou levado para o próximo mês. Meses sem lançamentos não precisam ser fechados.
- **Mudança de sinal:** se uma correção transforma a sobra de um mês fechado em falta, ou o
  contrário, o app pede uma nova decisão.
- **Guardado** = entradas − gastos. Inclui o que foi investido e não conta o saldo trazido.
- **Parcelas futuras** ficam fora dos totais do ano até o mês chegar ou receber outro lançamento.
- **Resgate** não pode passar do total investido até o mês. O rendimento entra como entrada.
- **Limites** avisam a partir de 80% e ao passar do valor, mas não impedem o lançamento.

## Publicação

O site está na Vercel, em **<https://saldoteca.vercel.app>**. O Next.js não exige configuração
adicional ali, e o projeto ainda não usa variáveis de ambiente.

Para instalar no celular, abra o endereço no navegador e escolha **Adicionar à tela de início**.

## Fluxo de branches

| Branch | Uso |
| --- | --- |
| `main` | Versão estável |
| `develop` | Integração do que está pronto |
| `feature/*`, `docs/*` | Uma branch por mudança, criada a partir da `develop` |

O caminho é sempre `feature/*` → `develop` → `main`, por pull request. As mensagens de commit
seguem o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/).

## Próximos passos

- [ ] Banco de dados Postgres no [Neon](https://neon.com)
- [ ] Login, para acessar os mesmos dados no computador e no celular
- [ ] Meta de economia
- [ ] Contas fixas automáticas
