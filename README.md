# Saldoteca

Controle pessoal de quanto entrou, saiu, foi investido e sobrou em cada mês.

## Rodar no computador

Precisa do Node.js 20.9 ou mais novo.

```bash
npm install
npm run dev
```

Depois abra http://localhost:3000.

## Onde ficam os dados

Por enquanto, só no navegador em que você usa o app (localStorage). Limpar os dados do
navegador apaga os lançamentos. A troca para banco de dados acontece em `src/lib/loja.ts`.

Em **Exportar meus dados**, no rodapé, dá para baixar uma planilha (CSV) e uma cópia de
segurança (JSON) que pode ser restaurada em outro navegador ou endereço.
