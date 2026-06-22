## O que foi alterado
Implementação inicial do sistema Cedisa Gerenciamento de Despesas — substitui o sistema legado Python/Streamlit/SQLite. Inclui backend Express + Prisma + PostgreSQL, frontend React + Vite + Tailwind, e pipeline CI/CD com quality gate e deploy HMG/PROD.

## Motivação
O sistema legado em Python/Streamlit apresentava limitações de performance e não comportava as funcionalidades necessárias (workflow DDA/depósito, dashboard financeiro, orçamentos por fornecedor). A migração moderniza a stack e centraliza o controle de pagamentos de NFs da Cedisa.

## Como testar
```bash
cp backend/.env.example backend/.env
# Preencher DATABASE_URL com banco PostgreSQL local
npm run db:push --prefix backend
npm run dev --prefix backend   # http://localhost:3001
npm run dev --prefix frontend  # http://localhost:5173
```
1. Acessar `http://localhost:5173` — tela de Pendências do mês atual deve carregar
2. Lançar uma NF em uma cobrança pendente e verificar que o status atualiza
3. Confirmar `GET /health` retorna `{ "status": "ok" }`
4. Abrir o Dashboard e verificar KPIs e gráfico mensal
5. Na aba Cadastros, criar um fornecedor, uma cobrança e um orçamento

## Checklist
- [x] `backend/.env.example` atualizado (se necessário)
- [x] `docs/API.md` atualizado (se necessário)
- [x] `docs/DATABASE.md` atualizado (se necessário)
- [x] `docs/USAGE.md` atualizado (se necessário)
- [x] Testado localmente (backend + frontend)
- [x] Endpoint `/health` funcionando
- [x] Schema Prisma atualizado e `npm run db:push` executado (se alterou o banco)
