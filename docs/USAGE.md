# Como Utilizar

## Pré-requisitos
- Node.js 20+
- PostgreSQL 14+
- npm 10+

## Instalação

```bash
# Instalar dependências de backend e frontend
npm install
```

## Variáveis de Ambiente

```bash
cp backend/.env.example backend/.env
# Preencha DATABASE_URL com as credenciais do PostgreSQL
```

## Banco de Dados

```bash
# Criar tabelas (primeira vez)
npm run db:push --prefix backend

# Importar dados legados (opcional)
npm run migrate:data --prefix backend
```

## Rodando localmente

```bash
# Backend (porta 3001) e Frontend (porta 5173) separadamente:
npm run dev --prefix backend
npm run dev --prefix frontend

# O frontend proxy /api/* para http://localhost:3001 automaticamente
```

## Rodando em produção

```bash
# Build completo (frontend + backend)
npm run build

# Iniciar servidor
npm start

# Via pm2
pm2 start npm --name "gerenciamento-despesas" -- start
pm2 save
```

## Funcionalidades Principais

### Pendências
- Lista cobranças do mês corrente filtradas por frequência
- Alertas de urgência: DDA ≤ 3 dias / Depósito ≤ 7 dias
- Fluxo DDA: lançar NF → marca automaticamente como confirmado
- Fluxo Depósito: lançar NF → gerar e-mail de agendamento → confirmar

### Dashboard
- KPIs: Total Orçado vs Realizado vs Variação
- Gráfico de tendência mensal vs limite anual
- Top 10 fornecedores: orçado vs realizado
- Tabela de desvios por fornecedor com alertas coloridos

### Cadastros
- Fornecedores, Cobranças, Orçamentos e Limites
- Interface de abas com CRUD completo

### Lançamentos
- Histórico paginado de NFs lançadas
- Filtros por competência, fornecedor, número de NF e status
