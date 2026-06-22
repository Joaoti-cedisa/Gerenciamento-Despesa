# Setup — Pagamento NF

## 1. Banco de dados local (Docker)

```bash
docker-compose up -d
```

PostgreSQL ficará disponível em `localhost:5432`.
pgAdmin em `http://localhost:5050` (admin@cedisa.com.br / admin123).

## 2. Backend

```bash
cd backend
npm install
npm run db:push          # cria as tabelas no PostgreSQL
npm run migrate:data     # importa dados do SQLite + xlsx
npm run dev              # inicia em http://localhost:3001
```

## 3. Frontend

```bash
cd frontend
npm install
npm run dev              # inicia em http://localhost:5173
```

## Variáveis de ambiente (backend/.env)

```
DATABASE_URL="postgresql://pagamento:pagamento123@localhost:5432/pagamento_nf"
PORT=3001
FRONTEND_URL=http://localhost:5173
```

## Servidor de produção (PostgreSQL existente)

Altere `DATABASE_URL` no `backend/.env` para apontar para o servidor da Cedisa.
O resto do processo é idêntico.

## Scripts úteis

```bash
# Backend
npm run db:studio        # abre Prisma Studio (visualizador do banco)
npm run db:migrate       # cria migration versionada

# Reconstruir banco do zero (apaga tudo!)
npx prisma migrate reset
npm run migrate:data
```
