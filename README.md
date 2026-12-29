<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img src="docs/logo-light.svg" alt="Saldoteca" width="340">
</picture>

Controle pessoal de quanto entrou, saiu, foi investido e sobrou em cada mês.

**[Abrir o app: saldoteca.vercel.app](https://saldoteca.vercel.app)**

![Next.js 16](https://img.shields.io/badge/Next.js-16-12333a)
![React 19](https://img.shields.io/badge/React-19-12333a)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-12333a)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-12333a)

</div>

![Tela de um mês, com saldo, limites e lançamentos](docs/screenshot-month.png)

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
- **Login com o Google:** os mesmos dados no computador e no celular, só para e-mails autorizados.
- **Instalável no celular:** manifest e ícones para adicionar à tela de início.

<details>
<summary>Ver a tela do resumo do ano</summary>

![Resumo do ano, com totais, meses e gastos por nome](docs/screenshot-year.png)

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
| Banco de dados | [Neon](https://neon.com) (Postgres) | 18 | Lançamentos, etiquetas, limites e fechamentos |
| Acesso ao banco | [Drizzle ORM](https://orm.drizzle.team) + `pg` | 0.45 | Tabelas tipadas, consultas e migrações |
| Login | [Neon Auth](https://neon.com/docs/auth/overview) | 0.10 | Entrada com a conta do Google e sessão em cookie |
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
cp .env.example .env.local   # preencha antes de continuar
npm run dev
```

### Variáveis de ambiente

O app precisa de um banco e do login para abrir. Copie `.env.example` para `.env.local` e preencha:

| Variável | Para que serve |
| --- | --- |
| `DATABASE_URL` | Conexão usada pelo app |
| `DATABASE_URL_UNPOOLED` | Conexão direta, usada só nas migrações |
| `NEON_AUTH_BASE_URL` | Endereço do Neon Auth |
| `NEON_AUTH_COOKIE_SECRET` | Assina os cookies da sessão; gere com `openssl rand -base64 32` |
| `ALLOWED_EMAILS` | E-mails do Google que podem entrar, separados por vírgula |

Com o projeto ligado ao Neon (`npx neon@latest link`), as três primeiras vêm de
`npx neon@latest env pull`. Em um banco novo, crie as tabelas com `npm run db:migrate`.

> [!WARNING]
> O `.env.local` contém a senha do banco e nunca deve ir para o Git.

Depois, abra <http://localhost:3000>.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento, com atualização automática |
| `npm run build` | Gera a versão de produção e confere os tipos |
| `npm run start` | Serve a versão gerada por `npm run build` |
| `npm run lint` | Verifica o código com o ESLint |
| `npm run db:generate` | Cria uma migração a partir de mudanças em `schema.ts` |
| `npm run db:migrate` | Aplica no banco as migrações pendentes |

## Arquitetura

O app tem uma única página, `/`. O servidor confere a sessão e envia os dados da pessoa. A partir
daí, cada mudança aparece na tela na hora e é gravada no banco em segundo plano.

```mermaid
flowchart LR
  C["Componentes"] -->|adicionar, remover| L["store.ts<br/>memória"]
  L -->|useSyncExternalStore| C
  L -->|só o que mudou| F["sync.ts<br/>fila"]
  F -->|server action| A["access.ts<br/>confere sessão e e-mail"]
  A --> D["user-data.ts"]
  D --> N[("Neon Postgres")]
```

```text
src/
├── proxy.ts                  Conclui a volta do Google e renova a sessão
├── app/
│   ├── layout.tsx            Estrutura da página, metadados e fonte
│   ├── page.tsx              Rota /
│   ├── error.tsx             Tela de erro quando o servidor não responde
│   ├── manifest.ts           Dados para instalar no celular
│   ├── globals.css           Cores, fonte e animações
│   ├── icon.svg              Ícone da aba do navegador
│   └── apple-icon.png        Ícone no iPhone
├── components/
│   ├── SignIn.tsx            Tela de login
│   ├── Saldoteca.tsx         Tela principal e estado da navegação
│   ├── MonthTabs.tsx         Abas do ano e dos 12 meses
│   ├── MonthSummary.tsx      Saldo, barra do mês e total investido
│   ├── YearSummary.tsx       Resumo do ano, só para consulta
│   ├── EntrySection.tsx      Lista de entradas, gastos ou investimentos
│   ├── EntryForm.tsx         Formulário de criar e editar
│   ├── Tags.tsx              Seleção e organização das etiquetas
│   ├── Limits.tsx            Limites do mês e aviso no formulário
│   ├── ClosingOptions.tsx    Destinos possíveis para o saldo
│   ├── DataPanel.tsx         Exportar e restaurar
│   ├── LegacyDataPrompt.tsx  Leva para a conta o que estava só no navegador
│   ├── SyncNotice.tsx        Aviso de mudança não salva
│   ├── Loading.tsx           Tela de espera
│   ├── Modal.tsx             Janela sobre a tela, com <dialog>
│   ├── Logo.tsx              Logo do cabeçalho
│   ├── entryLabels.ts        Textos e cores de cada tipo
│   ├── useAutoRefresh.ts     Busca mudanças de outro aparelho
│   └── useAnimatedNumber.ts  Animação do saldo
├── server/
│   ├── access.ts             Quem pode entrar
│   ├── actions.ts            Server actions: salvar, buscar, entrar e sair
│   ├── env.ts                Leitura das variáveis de ambiente
│   ├── auth.ts               Configuração do Neon Auth
│   ├── database.ts           Conexão com o Postgres
│   ├── user-data.ts          Consultas, sempre filtradas por usuário
│   └── schema.ts             Tabelas
└── lib/
    ├── model.ts              Formato dos dados e validações
    ├── store.ts              Dados em memória e o que mudou
    ├── sync.ts               Fila de gravação, com novas tentativas
    ├── entries.ts            Tipos, somas e alterações de lançamentos
    ├── closing.ts            Saldo entre meses e bloqueio
    ├── tags.ts               Etiquetas e limites
    ├── year.ts               Agrupamentos do resumo do ano
    ├── export.ts             CSV, cópia de segurança e restauração
    ├── legacy.ts             Lê cópias e dados do formato antigo, em português
    └── money.ts              Leitura e formatação de valores em reais
```

### Decisões técnicas

- **Dinheiro em centavos.** Todo valor é um número inteiro, o que evita erros de arredondamento.
- **Gravação por item.** Só o lançamento alterado vai para o banco. Assim, o celular e o computador
  não sobrescrevem um ao outro. Se os dois mudarem o mesmo item, vale a última gravação.
- **Falha não perde dados.** Sem internet, a mudança fica na fila, o app avisa e tenta de novo.
- **Acesso conferido no servidor.** Cada leitura e gravação confere a sessão e se o e-mail,
  confirmado pelo Google, está em `ALLOWED_EMAILS`. Lista vazia não libera ninguém.
- **Validação dupla.** O servidor recusa o envio inteiro se um item for inválido, e o banco tem
  restrições próprias.

## Modelo de dados

```ts
type Entry = {
  id: string;
  type: "income" | "expense" | "investment";
  description: string;
  cents: number; // sempre inteiro e positivo
  date: string; // "2027-01-05"
  withdrawal?: boolean; // só em investimento: o dinheiro voltou para a conta
  installment?: { purchaseId: string; number: number; total: number }; // só em gasto
};
```

| Tabela | Conteúdo | Chave |
| --- | --- | --- |
| `accounts` | Uma linha por pessoa, criada no primeiro acesso | `user_id` |
| `entries` | Entradas, gastos, investimentos e resgates | `user_id`, `id` |
| `tags` | Etiquetas de cada tipo | `user_id`, `type`, `name` |
| `limits` | Limite mensal por etiqueta de gasto | `user_id`, `name` |
| `closings` | Meses cujo saldo foi levado para o seguinte | `user_id`, `month_index` |

O histórico de mudanças nas tabelas fica em `migrations/`. Os dados de login ficam no schema
`neon_auth`, mantido pelo Neon.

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

O site está na Vercel, em **<https://saldoteca.vercel.app>**. Lá, cadastre em
**Settings > Environment Variables** todas as variáveis da tabela acima, menos
`DATABASE_URL_UNPOOLED`. O endereço do site também precisa estar entre os domínios confiáveis do
Neon Auth.

Para instalar no celular, abra o endereço no navegador e escolha **Adicionar à tela de início**.

## Fluxo de branches

| Branch | Uso |
| --- | --- |
| `main` | Versão estável |
| `develop` | Integração do que está pronto |
| `feature/*`, `docs/*` | Uma branch por mudança, criada a partir da `develop` |

O caminho é sempre `feature/*` → `develop` → `main`, por pull request. Arquivos,
código, tabelas, branches e commits são em inglês; os textos da tela, em português. As mensagens de
commit seguem o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/).

## Próximos passos

- [ ] Meta de economia
- [ ] Contas fixas automáticas
