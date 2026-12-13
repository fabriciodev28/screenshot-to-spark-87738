# Screenshot To Spark

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7226222e-fd6a-4c05-ba59-e21d9ebc3b2a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Backend (Print Up API)

Os dados (vendas, financeiro, estoque e configurações) vêm da **Print Up API** (projeto `print-up-api`), não mais de dados em memória.

```sh
cp .env.example .env   # ajuste VITE_API_URL se a API não estiver em http://localhost:3333
npm run dev
```

- A API precisa estar no ar e permitir a origem deste front no `CORS_ORIGIN` dela.
- Os dados são carregados uma vez e recarregados após cada gravação; se a API estiver fora do ar, o app mostra um aviso com o botão "Tentar novamente".
- O mês selecionado ao abrir é o mês atual.
