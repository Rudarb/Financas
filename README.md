# 💰 Finanças+ | Gestão Financeira Pessoal

Projeto Final da disciplina **Programação Full Stack**.

## 📌 Descrição

O **Finanças+** é uma aplicação web para **gestão financeira pessoal**. Cada usuário cria sua conta, faz login e passa a ter acesso somente aos próprios dados financeiros.

**Problema resolvido:** muita gente não sabe para onde vai o próprio dinheiro. A aplicação centraliza receitas e despesas e mostra a situação financeira mês a mês. Ela segue os padrões dos apps de finanças pessoais mais comuns: categorias, orçamento por categoria (método dos envelopes / regra 50-30-20) e metas de economia.

### Funcionalidades

| Módulo | O que faz |
|---|---|
| **Autenticação** | Cadastro, login com JWT, sessão de 7 dias, edição de perfil/senha e exclusão de conta |
| **Visão geral (dashboard)** | Saldo acumulado, receitas, despesas, resultado e taxa de poupança do mês. Também traz gráfico de 6 meses, gráfico de despesas por categoria, últimas transações e cotações |
| **Transações** (CRUD) | Cadastrar, listar, editar e excluir receitas/despesas, com filtros por mês, tipo, categoria e busca por texto |
| **Categorias** (CRUD) | Categorias de receita/despesa com cor. Dez categorias padrão são criadas no cadastro |
| **Orçamentos** (CRUD) | Limite mensal por categoria de despesa, com barra de progresso e alerta ao passar de 80% e de 100% |
| **Metas** (CRUD) | Objetivos de economia com valor alvo, prazo, progresso e quanto guardar por mês |
| **Cotações** (API externa) | Dólar, Euro, Libra e Bitcoin em tempo real, com conversor para Real |

## 🛠️ Tecnologias utilizadas

**Frontend**
- [React 18](https://react.dev/) + [Vite](https://vitejs.dev/)
- [React Router](https://reactrouter.com/) (rotas e rotas protegidas)
- [Axios](https://axios-http.com/) (requisições assíncronas ao backend)
- [Recharts](https://recharts.org/) (gráficos)
- CSS puro com tema escuro (preto/cinza) e amarelo, responsivo

**Backend**
- [Node.js](https://nodejs.org/) + [Express](https://expressjs.com/) (API REST)
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) (autenticação JWT)
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js) (hash de senhas)
- [node-postgres (pg)](https://node-postgres.com/)

**Banco de dados**
- PostgreSQL no [Supabase](https://supabase.com/) (produção)
- PostgreSQL via [Docker](https://www.docker.com/) (opcional, para desenvolvimento local)

**API externa**
- [AwesomeAPI de Moedas](https://docs.awesomeapi.com.br/api-de-moedas): cotações em tempo real, gratuita e sem chave

**Hospedagem (gratuita)**
- Frontend: [Vercel](https://vercel.com/)
- Backend: [Render](https://render.com/)
- Banco: [Supabase](https://supabase.com/)

## 🏗️ Arquitetura

```
┌──────────────────┐   HTTPS + JSON (axios)   ┌──────────────────┐     SQL      ┌──────────────┐
│  React (Vercel)  │ ───────────────────────▶ │ Express (Render) │ ───────────▶ │  PostgreSQL  │
│                  │ ◀─────────────────────── │    API REST      │ ◀─────────── │  (Supabase)  │
└──────────────────┘   Authorization: Bearer  └────────┬─────────┘              └──────────────┘
                                                       │ fetch
                                                       ▼
                                              ┌──────────────────┐
                                              │    AwesomeAPI    │
                                              │   (cotações)     │
                                              └──────────────────┘
```

O frontend nunca acessa o banco diretamente: tudo passa pela API. A cotação também é consultada pelo backend, que guarda o resultado em cache por 1 minuto.

```
financas-app/
├── backend/
│   ├── db/schema.sql          # criação das tabelas
│   └── src/
│       ├── server.js          # configuração do Express e rotas
│       ├── db.js              # conexão com o PostgreSQL
│       ├── migrate.js         # cria as tabelas automaticamente
│       ├── middleware/auth.js # validação do token JWT
│       └── routes/            # auth, transactions, categories, budgets, goals, dashboard, rates
├── frontend/
│   ├── vercel.json            # redireciona rotas do React Router
│   └── src/
│       ├── api.js             # cliente axios + token
│       ├── context/           # AuthContext (login/logout)
│       ├── components/        # Layout, Modal, ícones...
│       └── pages/             # Login, Cadastro, Dashboard, Transações...
├── docker-compose.yml         # PostgreSQL local (opcional)
└── render.yaml                # blueprint de deploy no Render (opcional)
```

### Endpoints da API

Todas as rotas, exceto `/api/auth/register`, `/api/auth/login`, `/api/rates` e `/api/health`, exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/register` | Cadastra usuário e retorna token |
| POST | `/api/auth/login` | Autentica e retorna token |
| GET / PUT / DELETE | `/api/auth/me` | Ver, editar ou excluir o próprio perfil |
| GET | `/api/dashboard?month=AAAA-MM` | Resumo do mês |
| GET / POST | `/api/transactions` | Listar (filtros: `month`, `type`, `category_id`, `search`) / criar |
| GET / PUT / DELETE | `/api/transactions/:id` | Consultar / alterar / excluir |
| GET / POST | `/api/categories` | Listar / criar |
| PUT / DELETE | `/api/categories/:id` | Alterar / excluir |
| GET / POST | `/api/budgets?month=AAAA-MM` | Listar (com valor gasto) / criar |
| PUT / DELETE | `/api/budgets/:id` | Alterar / excluir |
| GET / POST | `/api/goals` | Listar / criar |
| PUT / DELETE | `/api/goals/:id` | Alterar / excluir |
| GET | `/api/rates` | Cotações (AwesomeAPI) |
| GET | `/api/rates/convert?from=USD&amount=100` | Converte para BRL |

## ▶️ Instruções para execução (local)

**Pré-requisitos:** Node.js 18+ e um banco PostgreSQL (Supabase **ou** Docker).

### 1. Banco de dados

**Opção A: Docker**
```bash
docker compose up -d
```
Isso cria um PostgreSQL em `localhost:5433` (usuário/senha/banco: `financas`).

**Opção B: Supabase**
1. Crie um projeto em [supabase.com](https://supabase.com).
2. Clique em **Connect** (topo da página) e copie a *connection string* do **Session pooler**. Ela começa com `postgresql://postgres.xxxx:...@aws-0-...pooler.supabase.com:5432/postgres`. Substitua `[YOUR-PASSWORD]` pela senha do banco.

> As tabelas são criadas **automaticamente** quando o backend inicia. Se preferir, cole o conteúdo de `backend/db/schema.sql` no **SQL Editor** do Supabase.

### 2. Backend
```bash
cd backend
cp .env.example .env     # edite DATABASE_URL, DATABASE_SSL e JWT_SECRET
npm install
npm run dev              # API em http://localhost:3333
```
Com Supabase, use `DATABASE_SSL=true`.
No desenvolvimento local, o CORS permite as origens `localhost:5173`, `localhost:5174` e `localhost:4173`.

### 3. Frontend
```bash
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:3333/api
npm install
npm run dev              # site em http://localhost:5173
```

## 🚀 Deploy (publicação gratuita)

Faça nesta ordem: **Supabase → Render → Vercel → voltar ao Render**.

### 1. Supabase (banco)
Crie o projeto e copie a connection string do **Session pooler**, como no passo acima.

### 2. Render (backend)
1. Suba o projeto para o GitHub.
2. No Render: **New + → Web Service** → conecte o repositório.
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Em **Environment**, adicione:
   | Variável | Valor |
   |---|---|
   | `DATABASE_URL` | connection string do Supabase |
   | `DATABASE_SSL` | `true` |
   | `JWT_SECRET` | um texto longo e aleatório |
   | `CORS_ORIGIN` | `*` por enquanto (será trocado no passo 4) |
5. Após o deploy, teste `https://SEU-APP.onrender.com/api/health`.

> Alternativa: **New + → Blueprint** usa o arquivo `render.yaml` e já preenche essas configurações.

### 3. Vercel (frontend)
1. Na Vercel: **Add New → Project** → importe o repositório.
2. **Root Directory:** `frontend` (o Framework Preset "Vite" é detectado sozinho).
3. Em **Environment Variables**: `VITE_API_URL` = `https://SEU-APP.onrender.com/api`
4. **Deploy**.

### 4. Liberar o CORS
No Render, troque `CORS_ORIGIN` pela URL da Vercel (ex.: `https://financas-mais.vercel.app`, sem barra no final). O serviço reinicia sozinho.

> ⚠️ **Plano gratuito do Render:** o servidor "dorme" depois de 15 minutos sem uso, e a primeira requisição pode levar cerca de 50 segundos. **Antes da apresentação, abra `/api/health` uns minutos antes** para acordá-lo.

## 🎤 Roteiro sugerido para a apresentação (10 min)

1. **Cadastro e login** (autenticação): criar conta, mostrar o token no DevTools (Application → Local Storage) e o cabeçalho `Authorization` na aba Network.
2. **Transações** (CRUD completo): criar, filtrar, editar e excluir.
3. **Comunicação front ↔ back:** abrir a aba Network e mostrar as requisições `GET/POST/PUT/DELETE` para a API do Render.
4. **Orçamentos e metas:** mostrar a barra mudando de cor ao passar do limite.
5. **Cotações** (API externa): mostrar `/api/rates` e o conversor.
6. **Banco:** abrir o Table Editor do Supabase e mostrar os registros criados.
7. **Deploy:** tudo isso rodando nas URLs públicas da Vercel e do Render.

## 👥 Integrantes

- Nome do integrante 1
- Nome do integrante 2
