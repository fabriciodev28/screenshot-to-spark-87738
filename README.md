# Print Up Manager

Interface em React/TanStack Start para o serviço REST externo da Print Up. Os registros não são mais armazenados em memória nem gerados como demonstração.

## Endereço da API

Sem configuração, as requisições vão para `/api` no domínio da interface. Para uma API em outro domínio, configure `VITE_API_BASE_URL` com a origem, opcionalmente incluindo o prefixo de implantação, **sem `/api` no final**. Exemplo de desenvolvimento: `VITE_API_BASE_URL=http://localhost:3000`.

A API externa deve permitir CORS para o domínio da interface, `credentials: true` e os métodos GET, POST, DELETE e PATCH. O cliente envia cookies com `credentials: include`; nenhum token ou chave privada é incluído no código. O serviço externo continua responsável por autenticação, autorização e validações finais de estoque.

## Contrato adotado

O pedido especificou endpoints, mas não os corpos de resposta. O adaptador assume JSON direto ou `{ "data": ... }`, com os seguintes formatos (validados em `src/lib/manager/contracts.ts`):

- `GET /api/sales?period&search&payment`: `Sale[]`.
- `GET /api/transactions?period&search&category&type`: `Transaction[]`.
- `GET /api/filaments?search&material&low=true`: `Filament[]`.
- `GET /api/stock-movements?filamentId&limit`: `StockMovement[]`.
- `GET /api/settings`: `Settings`.
- `GET /api/summary?period`: `{ income, expense, result, weight, count, sold, average, transactionCount }`. `weight` em kg; `count` é a quantidade de vendas; os valores financeiros são números em reais.
- `GET /api/dashboard?period`: `{ summary, previousSummary, filamentCount, chartData, categories, recentSales, recentTransactions, lowStock }`. Os resumos seguem o formato acima; `chartData` é `[{ month, income, expense }]`; `categories` é `[{ name, value }]`.

`Sale`, `Transaction`, `Filament`, `StockMovement` e `Settings` mantêm os campos de `src/lib/manager/domain.ts`, com IDs string, pesos em gramas, datas `YYYY-MM-DD` e valores numéricos. `notes` ausente equivale a texto vazio.

POST de vendas, transações e filamentos envia os campos editáveis, sem `id`. `POST /api/stock-movements` envia `{ filamentId, type, quantity, date, notes, cost }`, sem saldos calculados pelo cliente. Para `adjust`, `quantity` representa o novo peso absoluto. `PATCH /api/settings` envia apenas os campos alterados. Exclusões usam `DELETE /api/sales/:id` e `DELETE /api/transactions/:id`.

Respostas de escrita podem ser vazias (incluindo 204) ou conter JSON; o cliente não depende do corpo, pois invalida e relê as consultas. Erros HTTP podem retornar `{ "message": "..." }`. Não existe fallback para dados demonstrativos quando o serviço falha.

## Consultas e alterações

As páginas usam consultas com cache de 30 segundos e carregamento inicial pelo TanStack Router no navegador. Os filtros são enviados à API; indicadores vêm de `/summary` e `/dashboard`. Toda escrita bem-sucedida invalida o grupo `manager`, atualizando listas filtradas, histórico, configurações e indicadores. Erros de escrita mantêm o formulário aberto e não anunciam sucesso.

## Desenvolvimento e testes

```sh
bun install
bun run dev
bunx vitest run --maxWorkers=2
```

A confirmação da URL e a validação dos formatos contra o serviço real continuam necessárias. Testes HTTP usam respostas controladas para verificar o contrato do cliente, sem criar endpoints fictícios na aplicação.
