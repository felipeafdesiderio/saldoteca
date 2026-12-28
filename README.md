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
- **Login com o Google:** os mesmos dados no computador e no celular, só para e-mails autorizados.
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
| `EMAILS_PERMITIDOS` | E-mails do Google que podem entrar, separados por vírgula |

Com o projeto ligado ao Neon (`npx neon@latest link`), as três primeiras vêm de
`npx neon@latest env pull`. Em um banco novo, crie as tabelas com `npm run db:migrar`.

> [!WARNING]
> O `.env.local` contém a senha do banco e nunca deve ir para o Git.

Depois, abra <http://localhost:3000>.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento, com atualização automática |
| `npm run build` | Gera a versão de produção e confere os tipos |
| `npm run start` | Serve a versão gerada por `npm run build` |
| `npm run lint` | Verifica o código com o ESLint |
| `npm run db:gerar` | Cria uma migração a partir de mudanças em `esquema.ts` |
| `npm run db:migrar` | Aplica no banco as migrações pendentes |

## Arquitetura

O app tem uma única página, `/`. O servidor confere a sessão e envia os dados da pessoa. A partir
daí, cada mudança aparece na tela na hora e é gravada no banco em segundo plano.

```mermaid
flowchart LR
  C["Componentes"] -->|adicionar, remover| L["loja.ts<br/>memória"]
  L -->|useSyncExternalStore| C
  L -->|só o que mudou| F["sincronia.ts<br/>fila"]
  F -->|server action| A["acesso.ts<br/>confere sessão e e-mail"]
  A --> D["dados.ts"]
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
│   ├── Entrar.tsx            Tela de login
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
│   ├── DadosAntigos.tsx      Leva para a conta o que estava só no navegador
│   ├── AvisoSincronia.tsx    Aviso de mudança não salva
│   ├── Abrindo.tsx           Tela de espera
│   ├── JanelaLancamento.tsx  Janela sobre a tela, com <dialog>
│   ├── Logo.tsx              Logo do cabeçalho
│   ├── tipos.ts              Textos e cores de cada tipo
│   ├── useManterAtualizado.ts  Busca mudanças de outro aparelho
│   └── useNumeroAnimado.ts   Animação do saldo
├── server/
│   ├── acesso.ts             Quem pode entrar
│   ├── acoes.ts              Server actions: salvar, buscar, entrar e sair
│   ├── ambiente.ts           Leitura das variáveis de ambiente
│   ├── auth.ts               Configuração do Neon Auth
│   ├── banco.ts              Conexão com o Postgres
│   ├── dados.ts              Consultas, sempre filtradas por usuário
│   └── esquema.ts            Tabelas
└── lib/
    ├── modelo.ts             Formato dos dados e validações
    ├── loja.ts               Dados em memória e o que mudou
    ├── sincronia.ts          Fila de gravação, com novas tentativas
    ├── lancamentos.ts        Tipos, somas e alterações de lançamentos
    ├── fechamento.ts         Saldo entre meses e bloqueio
    ├── etiquetas.ts          Etiquetas e limites
    ├── ano.ts                Agrupamentos do resumo do ano
    ├── exportar.ts           CSV, cópia de segurança e restauração
    └── dinheiro.ts           Leitura e formatação de valores em reais
```

### Decisões técnicas

- **Dinheiro em centavos.** Todo valor é um número inteiro, o que evita erros de arredondamento.
- **Gravação por item.** Só o lançamento alterado vai para o banco. Assim, o celular e o computador
  não sobrescrevem um ao outro. Se os dois mudarem o mesmo item, vale a última gravação.
- **Falha não perde dados.** Sem internet, a mudança fica na fila, o app avisa e tenta de novo.
- **Acesso conferido no servidor.** Cada leitura e gravação confere a sessão e se o e-mail,
  confirmado pelo Google, está em `EMAILS_PERMITIDOS`. Lista vazia não libera ninguém.
- **Validação dupla.** O servidor recusa o envio inteiro se um item for inválido, e o banco tem
  restrições próprias.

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

| Tabela | Conteúdo | Chave |
| --- | --- | --- |
| `contas` | Uma linha por pessoa, criada no primeiro acesso | `usuario_id` |
| `lancamentos` | Entradas, gastos, investimentos e resgates | `usuario_id`, `id` |
| `etiquetas` | Etiquetas de cada tipo | `usuario_id`, `tipo`, `nome` |
| `limites` | Limite mensal por etiqueta de gasto | `usuario_id`, `nome` |
| `fechamentos` | Meses cujo saldo foi levado para o seguinte | `usuario_id`, `mes` |

O histórico de mudanças nas tabelas fica em `migracoes/`. Os dados de login ficam no schema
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

O caminho é sempre `feature/*` → `develop` → `main`, por pull request. As mensagens de commit
seguem o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/).

## Próximos passos

- [ ] Meta de economia
- [ ] Contas fixas automáticas
