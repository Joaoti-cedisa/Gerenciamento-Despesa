# Cedisa Gerenciamento de Despesas

## Descrição
Sistema de controle de pagamentos de Notas Fiscais e gestão orçamentária da Cedisa — Central de Ação S.A. Substitui o sistema legado em Python/Streamlit/SQLite por uma stack moderna React + Express + PostgreSQL.

**Funcionalidades principais:**
- Pendências mensais de pagamento por frequência (mensal, trimestral, semestral, anual)
- Fluxo de lançamento de NFs para DDA e Depósito (com envio de e-mail de agendamento)
- Dashboard financeiro: orçado vs realizado, tendência mensal, top 10 fornecedores
- CRUD de fornecedores, cobranças, orçamentos e limites anuais
- Migração de dados legados (Excel + SQLite)

## Tecnologias
- [x] Node.js

| Camada | Tecnologia |
|---|---|
| Frontend | React 18 + Vite + TypeScript |
| Estilização | Tailwind CSS + Radix UI |
| Backend | Express.js + TypeScript |
| ORM | Prisma |
| Banco de dados | PostgreSQL 14+ |
| Charts | Recharts |
| Estado | TanStack Query v5 + Zustand |

## Documentação
- [Como utilizar](docs/USAGE.md)
- [API](docs/API.md)
- [Banco de dados](docs/DATABASE.md)
- [Setup completo](docs/SETUP.md)
- [Secrets](docs/SECRETS.md)

## Environments
| Ambiente | URL |
|---|---|
| HMG | https://gerenciamento-despesas.hmg.cedisa.com.br |
| PROD | https://gerenciamento-despesas.cedisa.com.br |

## Health Check

GET /health → 200 OK
```json
{ "status": "ok" }
```

## Estrutura do Projeto

```
PagamentoNFsso/
├── backend/          # Express API + Prisma + PostgreSQL
│   ├── prisma/       # Schema do banco de dados
│   ├── src/
│   │   ├── routes/   # 8 endpoints REST
│   │   ├── utils/    # Lógica de negócio (vencimentos, frequência)
│   │   └── scripts/  # Migração de dados legados
│   └── .env.example
├── frontend/         # React + Vite SPA
│   └── src/
│       ├── pages/    # Pendências, Lançamentos, Dashboard, Cadastros
│       └── components/
├── docs/             # Documentação técnica
└── .github/          # CI/CD workflows
```

## Início rápido

```bash
# 1. Configurar variáveis de ambiente
cp backend/.env.example backend/.env

# 2. Instalar dependências
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

# 3. Criar tabelas no banco
npm run db:push --prefix backend

# 4. Rodar localmente
npm run dev --prefix backend   # porta 3001
npm run dev --prefix frontend  # porta 5173
```
