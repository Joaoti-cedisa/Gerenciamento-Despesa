# Documentação do Banco de Dados

## Tecnologia

PostgreSQL 14+ com Prisma ORM (type-safe). Schema em `backend/prisma/schema.prisma`.

**Database:** `pagamento_nf`

---

## Enums

### FormaPagamento
| Valor | Descrição |
|---|---|
| `DDA` | Débito Direto Autorizado (confirmação automática ao lançar NF) |
| `DEPOSITO` | Depósito bancário (requer envio de e-mail de agendamento) |

### Frequencia
| Valor | Descrição |
|---|---|
| `MENSAL` | Dispara todo mês |
| `TRIMESTRAL` | Dispara a cada 3 meses a partir de `mes_inicio` |
| `SEMESTRAL` | Dispara a cada 6 meses a partir de `mes_inicio` |
| `ANUAL` | Dispara uma vez por ano no `mes_inicio` |
| `EVENTUAL` | Nunca dispara automaticamente nas pendências |

---

## Tabelas

### fornecedores

| Campo | Tipo Prisma | Tipo SQL | Restrições | Descrição |
|---|---|---|---|---|
| `id` | `String` | `UUID` | PK, default `uuid()` | Identificador único |
| `nome` | `String` | `VARCHAR` | UNIQUE, uppercase | Nome do fornecedor (sempre em maiúsculas) |
| `createdAt` | `DateTime` | `TIMESTAMP` | default `now()` | Data de criação |
| `updatedAt` | `DateTime` | `TIMESTAMP` | auto `@updatedAt` | Data da última atualização |

---

### cobracas

> Nome da tabela no banco: `cobracas` (sem o "n", mapeado via `@@map("cobracas")`)

| Campo | Tipo Prisma | Tipo SQL | Restrições | Descrição |
|---|---|---|---|---|
| `id` | `String` | `UUID` | PK, default `uuid()` | Identificador único |
| `fornecedorId` | `String` | `UUID` | FK → `fornecedores.id` (Cascade) | Referência ao fornecedor |
| `descricao` | `String` | `VARCHAR` | NOT NULL | Descrição da cobrança |
| `valor_sugerido` | `Decimal?` | `DECIMAL(15,2)` | nullable | Valor esperado de pagamento |
| `tem_contrato` | `Boolean` | `BOOLEAN` | default `false` | Indica se há contrato formal |
| `forma_pagamento` | `FormaPagamento` | `ENUM` | NOT NULL | `DDA` ou `DEPOSITO` |
| `padrao_emissao` | `Int?` | `INTEGER` | nullable | Dia do mês em que a NF costuma ser emitida |
| `prazo_vencimento` | `Int?` | `INTEGER` | nullable | Dias entre emissão e vencimento |
| `frequencia` | `Frequencia` | `ENUM` | NOT NULL | Frequência de disparo |
| `mes_inicio` | `Int` | `INTEGER` | default `1` | Mês inicial para cálculo de frequência (1–12) |
| `observacoes` | `String?` | `TEXT` | nullable | Observações gerais |
| `ativa` | `Boolean` | `BOOLEAN` | default `true` | `false` = soft-delete (não aparece nas pendências) |
| `createdAt` | `DateTime` | `TIMESTAMP` | default `now()` | Data de criação |
| `updatedAt` | `DateTime` | `TIMESTAMP` | auto `@updatedAt` | Data da última atualização |

---

### lancamentos

| Campo | Tipo Prisma | Tipo SQL | Restrições | Descrição |
|---|---|---|---|---|
| `id` | `String` | `UUID` | PK, default `uuid()` | Identificador único |
| `cobrancaId` | `String` | `UUID` | FK → `cobracas.id` (Cascade) | Referência à cobrança |
| `competencia` | `String` | `VARCHAR` | NOT NULL | Mês de competência no formato `YYYY-MM` |
| `nf_numero` | `String?` | `VARCHAR` | nullable | Número da nota fiscal |
| `valor_realizado` | `Decimal?` | `DECIMAL(15,2)` | nullable | Valor efetivamente pago |
| `data_vencimento` | `DateTime?` | `DATE` | nullable | Data de vencimento da NF |
| `nf_lancada` | `Boolean` | `BOOLEAN` | default `false` | NF registrada no sistema |
| `dda_confirmado` | `Boolean` | `BOOLEAN` | default `false` | Pagamento DDA confirmado (setado automaticamente para DDA) |
| `email_enviado` | `Boolean` | `BOOLEAN` | default `false` | E-mail de agendamento enviado (para DEPOSITO) |
| `observacoes` | `String?` | `TEXT` | nullable | Observações do lançamento |
| `createdAt` | `DateTime` | `TIMESTAMP` | default `now()` | Data de criação |
| `updatedAt` | `DateTime` | `TIMESTAMP` | auto `@updatedAt` | Data da última atualização |

**Constraint única:** `(cobrancaId, competencia)` — um lançamento por cobrança por mês.

---

### orcamentos

| Campo | Tipo Prisma | Tipo SQL | Restrições | Descrição |
|---|---|---|---|---|
| `id` | `String` | `UUID` | PK, default `uuid()` | Identificador único |
| `fornecedorId` | `String` | `UUID` | FK → `fornecedores.id` (Cascade) | Referência ao fornecedor |
| `ano` | `Int` | `INTEGER` | NOT NULL | Ano de referência |
| `valor_anual` | `Decimal` | `DECIMAL(15,2)` | NOT NULL | Valor orçado para o ano |
| `createdAt` | `DateTime` | `TIMESTAMP` | default `now()` | Data de criação |
| `updatedAt` | `DateTime` | `TIMESTAMP` | auto `@updatedAt` | Data da última atualização |

**Constraint única:** `(fornecedorId, ano)` — um orçamento por fornecedor por ano.

---

### limites

| Campo | Tipo Prisma | Tipo SQL | Restrições | Descrição |
|---|---|---|---|---|
| `id` | `String` | `UUID` | PK, default `uuid()` | Identificador único |
| `ano` | `Int` | `INTEGER` | UNIQUE | Ano de referência |
| `valor_anual` | `Decimal` | `DECIMAL(15,2)` | NOT NULL | Teto global de gastos para o ano |
| `createdAt` | `DateTime` | `TIMESTAMP` | default `now()` | Data de criação |
| `updatedAt` | `DateTime` | `TIMESTAMP` | auto `@updatedAt` | Data da última atualização |

---

## Relacionamentos

```
fornecedores (1) ──< cobracas    (N)   onDelete: Cascade
fornecedores (1) ──< orcamentos  (N)   onDelete: Cascade
cobracas     (1) ──< lancamentos (N)   onDelete: Cascade
```

Ao deletar um fornecedor, todas as suas cobranças e orçamentos são removidos em cascata.  
Ao deletar uma cobrança, todos os seus lançamentos são removidos em cascata.

---

## Comandos Prisma

```bash
# Sincronizar schema com o banco sem criar migration versionada (dev)
npm run db:push --prefix backend

# Criar migration versionada (usar em produção)
npm run db:migrate --prefix backend

# Explorar dados via Prisma Studio (UI)
npm run db:studio --prefix backend

# Importar dados legados do Excel + SQLite
npm run migrate:data --prefix backend
```

---

## Convenções

- IDs são sempre UUIDs gerados automaticamente pelo Prisma.
- Nomes de fornecedores são normalizados para maiúsculas (`toUpperCase()`) na camada de aplicação.
- Deleção de cobranças via `DELETE /api/cobrancas/:id` é hard-delete. Para desativar sem remover, use `PATCH` com `{ "ativa": false }`.
- `POST /api/lancamentos` faz upsert: se já existe um lançamento para `(cobrancaId, competencia)`, atualiza; caso contrário, cria.
- `POST /api/orcamentos` faz upsert: se já existe orçamento para `(fornecedorId, ano)`, atualiza o valor.
- `POST /api/limites` faz upsert: se já existe limite para `ano`, atualiza o valor.
