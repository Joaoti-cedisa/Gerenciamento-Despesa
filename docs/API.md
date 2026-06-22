# Documentação da API

## Base URL

| Ambiente | URL |
|---|---|
| HMG | `https://gerenciamento-despesas.hmg.cedisa.com.br` |
| PROD | `https://gerenciamento-despesas.cedisa.com.br` |
| Local | `http://localhost:3001` |

## Autenticação

SSO Cedisa. Todas as rotas são acessíveis apenas na rede interna corporativa.

## Convenções

- Todos os endpoints de dados estão sob o prefixo `/api/`.
- Respostas de sucesso retornam JSON. Erros retornam `{ "error": "mensagem" }`.
- Valores monetários são sempre `number` (não string) nas respostas.
- Datas de vencimento são retornadas como ISO 8601 (`"2024-01-15T00:00:00.000Z"`).
- Competência usa o formato `YYYY-MM` (ex: `"2024-01"`).

### Códigos de status

| Código | Significado |
|---|---|
| 200 | OK |
| 201 | Criado |
| 204 | Sem conteúdo (DELETE com sucesso) |
| 400 | Requisição inválida (campos obrigatórios ausentes ou formato inválido) |
| 404 | Recurso não encontrado |
| 409 | Conflito (ex: fornecedor já cadastrado) |
| 500 | Erro interno do servidor |

---

## Health Check

### `GET /health`

Verifica se o servidor está no ar.

**Response 200:**
```json
{ "status": "ok" }
```

---

## Pendências

### `GET /api/pendencias`

Retorna as cobranças ativas que devem ser pagas no mês especificado, filtradas por frequência.  
O resultado é ordenado por data de vencimento crescente.

**Query params:**

| Param | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `competencia` | `string` | não | Mês no formato `YYYY-MM`. Padrão: mês atual |

**Response 200:**
```json
{
  "competencia": "2024-01",
  "pendencias": [
    {
      "cobrancaId": "uuid",
      "fornecedor": "NOME DO FORNECEDOR",
      "descricao": "Descrição da cobrança",
      "valor_sugerido": 1500.00,
      "forma_pagamento": "DDA",
      "frequencia": "MENSAL",
      "tem_contrato": true,
      "data_vencimento": "2024-01-15T00:00:00.000Z",
      "dias_restantes": 5,
      "urgente": false,
      "lancamento": null
    }
  ]
}
```

> **`urgente`:** `true` se `dias_restantes ≤ 3` para DDA, ou `≤ 7` para DEPOSITO.  
> **`lancamento`:** objeto com dados do lançamento existente para a competência, ou `null` se ainda não lançado.

**Response 400:** Competência em formato inválido.

---

## Lançamentos

### `GET /api/lancamentos`

Lista o histórico de notas fiscais com paginação server-side.  
Ordenado por `competencia DESC`, depois `createdAt DESC`.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | `number` | Página (padrão: 1) |
| `limit` | `number` | Itens por página (padrão: 50) |
| `competencia` | `string` | Filtro exato por `YYYY-MM` |
| `fornecedor` | `string` | Filtro parcial (case-insensitive) pelo nome do fornecedor |
| `nf_numero` | `string` | Filtro parcial (case-insensitive) pelo número da NF |
| `nf_lancada` | `boolean` | Filtra por status de lançamento da NF |
| `dda_confirmado` | `boolean` | Filtra por confirmação de DDA |
| `email_enviado` | `boolean` | Filtra por envio de e-mail |

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "competencia": "2024-01",
      "fornecedor": "NOME DO FORNECEDOR",
      "descricao": "Descrição da cobrança",
      "forma_pagamento": "DDA",
      "nf_numero": "12345",
      "valor_realizado": 1500.00,
      "data_vencimento": "2024-01-15T00:00:00.000Z",
      "nf_lancada": true,
      "dda_confirmado": true,
      "email_enviado": false,
      "observacoes": null,
      "createdAt": "2024-01-10T14:30:00.000Z",
      "updatedAt": "2024-01-10T14:30:00.000Z"
    }
  ],
  "total": 120,
  "page": 1,
  "limit": 50
}
```

---

### `GET /api/lancamentos/:id`

Retorna um lançamento pelo ID, incluindo dados da cobrança e do fornecedor.

**Response 200:** Objeto completo do lançamento com relações aninhadas.  
**Response 404:** Lançamento não encontrado.

---

### `POST /api/lancamentos`

Registra ou atualiza uma NF para uma cobrança/competência.  
**Comportamento:** Upsert — se já existe lançamento para `(cobrancaId, competencia)`, atualiza os campos enviados; caso contrário, cria um novo.

**Body:**
```json
{
  "cobrancaId": "uuid",
  "competencia": "2024-01",
  "nf_numero": "12345",
  "valor_realizado": 1500.00,
  "data_vencimento": "2024-01-15",
  "nf_lancada": true,
  "dda_confirmado": false,
  "email_enviado": false,
  "observacoes": ""
}
```

| Campo | Obrigatório | Descrição |
|---|---|---|
| `cobrancaId` | **sim** | UUID da cobrança |
| `competencia` | **sim** | Mês no formato `YYYY-MM` |
| `nf_numero` | não | Número da NF |
| `valor_realizado` | não | Valor pago |
| `data_vencimento` | não | Data de vencimento (`YYYY-MM-DD`) |
| `nf_lancada` | não | Padrão: `false` |
| `dda_confirmado` | não | Padrão: `false` |
| `email_enviado` | não | Padrão: `false` |
| `observacoes` | não | Texto livre |

**Response 201:** Objeto do lançamento criado/atualizado com relações.  
**Response 400:** `cobrancaId` ou `competencia` ausentes.

---

### `PATCH /api/lancamentos/:id`

Atualiza campos de um lançamento existente. Todos os campos são opcionais.

**Body:** qualquer subconjunto dos campos de `POST /api/lancamentos` (exceto `cobrancaId` e `competencia`).

**Response 200:** Lançamento atualizado.  
**Response 404:** Lançamento não encontrado.

---

### `DELETE /api/lancamentos/:id`

Remove um lançamento.

**Response 204:** Removido com sucesso.  
**Response 404:** Lançamento não encontrado.

---

## Fornecedores

### `GET /api/fornecedores`

Lista todos os fornecedores em ordem alfabética, incluindo contagem de cobranças.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "nome": "NOME DO FORNECEDOR",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "_count": { "cobracas": 3 }
  }
]
```

---

### `GET /api/fornecedores/:id`

Retorna um fornecedor com suas cobranças e orçamentos.

**Response 200:** Objeto do fornecedor com `cobracas` e `orcamentos` aninhados.  
**Response 404:** Fornecedor não encontrado.

---

### `POST /api/fornecedores`

Cria um fornecedor. O nome é normalizado para maiúsculas automaticamente.

**Body:**
```json
{ "nome": "Nome do Fornecedor" }
```

**Response 201:** Fornecedor criado.  
**Response 400:** Nome ausente ou vazio.  
**Response 409:** Fornecedor com esse nome já cadastrado.

---

### `PATCH /api/fornecedores/:id`

Atualiza o nome de um fornecedor.

**Body:**
```json
{ "nome": "Novo Nome" }
```

**Response 200:** Fornecedor atualizado.  
**Response 404:** Fornecedor não encontrado.

---

### `DELETE /api/fornecedores/:id`

Remove um fornecedor e, em cascata, todas as suas cobranças e orçamentos.

**Response 204:** Removido com sucesso.  
**Response 404:** Fornecedor não encontrado.

---

## Cobranças

### `GET /api/cobrancas`

Lista cobranças (ativas e inativas), com dados do fornecedor, ordenado por fornecedor e descrição.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `fornecedorId` | `string` | Filtro exato por UUID do fornecedor |

**Response 200:** Array de cobranças com `fornecedor` aninhado.

---

### `GET /api/cobrancas/:id`

Retorna uma cobrança pelo ID com dados do fornecedor.

**Response 200:** Objeto da cobrança.  
**Response 404:** Cobrança não encontrada.

---

### `POST /api/cobrancas`

Cria uma cobrança.

**Body:**
```json
{
  "fornecedorId": "uuid",
  "descricao": "Aluguel do servidor",
  "valor_sugerido": 1200.00,
  "tem_contrato": true,
  "forma_pagamento": "DDA",
  "padrao_emissao": 5,
  "prazo_vencimento": 10,
  "frequencia": "MENSAL",
  "mes_inicio": 1,
  "observacoes": ""
}
```

| Campo | Obrigatório | Descrição |
|---|---|---|
| `fornecedorId` | **sim** | UUID do fornecedor |
| `descricao` | **sim** | Texto descritivo |
| `forma_pagamento` | **sim** | `DDA` ou `DEPOSITO` |
| `frequencia` | **sim** | `MENSAL`, `TRIMESTRAL`, `SEMESTRAL`, `ANUAL` ou `EVENTUAL` |
| `valor_sugerido` | não | Valor esperado |
| `tem_contrato` | não | Padrão: `false` |
| `padrao_emissao` | não | Dia do mês de emissão da NF |
| `prazo_vencimento` | não | Dias até vencimento após emissão |
| `mes_inicio` | não | Mês base para frequência (1–12). Padrão: `1` |
| `observacoes` | não | Texto livre |

**Response 201:** Cobrança criada com `fornecedor` aninhado.

---

### `PATCH /api/cobrancas/:id`

Atualiza campos de uma cobrança. Todos os campos são opcionais, incluindo `ativa` para ativar/desativar.

**Body:** qualquer subconjunto dos campos de `POST /api/cobrancas`, mais `ativa: boolean`.

**Response 200:** Cobrança atualizada.  
**Response 404:** Cobrança não encontrada.

---

### `DELETE /api/cobrancas/:id`

Remove permanentemente uma cobrança e seus lançamentos (cascade).  
Para desativar sem remover, use `PATCH` com `{ "ativa": false }`.

**Response 204:** Removida com sucesso.  
**Response 404:** Cobrança não encontrada.

---

## Orçamentos

### `GET /api/orcamentos`

Lista orçamentos com dados do fornecedor, ordenado por nome do fornecedor.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `ano` | `number` | Filtro por ano de referência |

**Response 200:** Array de orçamentos com `fornecedor` aninhado.

---

### `POST /api/orcamentos`

Cria ou atualiza (upsert) o orçamento de um fornecedor para um ano.  
Se já existe orçamento para `(fornecedorId, ano)`, atualiza o `valor_anual`.

**Body:**
```json
{
  "fornecedorId": "uuid",
  "ano": 2024,
  "valor_anual": 15000.00
}
```

Todos os campos são obrigatórios.

**Response 201:** Orçamento criado ou atualizado.

---

### `PATCH /api/orcamentos/:id`

Atualiza o valor de um orçamento pelo ID.

**Body:**
```json
{ "valor_anual": 18000.00 }
```

**Response 200:** Orçamento atualizado.  
**Response 404:** Orçamento não encontrado.

---

### `DELETE /api/orcamentos/:id`

Remove um orçamento.

**Response 204:** Removido com sucesso.  
**Response 404:** Orçamento não encontrado.

---

### `POST /api/orcamentos/copiar`

Copia todos os orçamentos de um ano para outro. Ignora fornecedores que já possuem orçamento no ano destino.

**Body:**
```json
{
  "anoOrigem": 2024,
  "anoDestino": 2025
}
```

**Response 200:**
```json
{
  "copiados": 12,
  "ignorados": 3,
  "total": 15
}
```

**Response 400:** `anoOrigem` ou `anoDestino` ausentes.  
**Response 404:** Nenhum orçamento encontrado no `anoOrigem`.

---

## Limites

### `GET /api/limites`

Lista os limites anuais de gastos, ordenados por ano decrescente.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `ano` | `number` | Filtro por ano |

**Response 200:**
```json
[
  {
    "id": "uuid",
    "ano": 2024,
    "valor_anual": 600000.00,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

---

### `POST /api/limites`

Cria ou atualiza (upsert) o limite global de gastos para um ano.

**Body:**
```json
{
  "ano": 2024,
  "valor_anual": 600000.00
}
```

Todos os campos são obrigatórios.

**Response 201:** Limite criado ou atualizado.

---

### `DELETE /api/limites/:id`

Remove um limite anual.

**Response 204:** Removido com sucesso.  
**Response 404:** Limite não encontrado.

---

## Dashboard

### `GET /api/dashboard`

Retorna dados consolidados para o dashboard financeiro do ano especificado.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `ano` | `number` | Ano de referência (padrão: ano atual) |

**Response 200:**
```json
{
  "ano": 2024,
  "totalOrcado": 500000.00,
  "totalRealizado": 320000.00,
  "desvioTotal": -180000.00,
  "limiteAnual": 600000.00,
  "limiteMensal": 50000.00,
  "porFornecedor": [
    {
      "fornecedor": "NOME DO FORNECEDOR",
      "orcado": 15000.00,
      "realizado": 16200.00,
      "desvio": 1200.00,
      "desvioPercentual": 8.0
    }
  ],
  "porMes": [
    { "competencia": "2024-01", "realizado": 28000.00 },
    { "competencia": "2024-02", "realizado": 31500.00 }
  ]
}
```

> `limiteAnual` e `limiteMensal` são `null` se não houver limite cadastrado para o ano.  
> `desvioPercentual` é `null` se `orcado = 0`.  
> `porFornecedor` inclui fornecedores com orçamento, com lançamentos, ou com ambos — ordenado por `realizado DESC`.  
> `porMes` sempre retorna os 12 meses do ano (com `realizado: 0` para meses sem lançamentos).

---

## Export

### `GET /api/export/lancamentos`

Exporta os lançamentos em formato Excel (`.xlsx`) com layout Cedisa (agrupado por fornecedor, com subtotais).

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `competencia` | `string` | Filtro por `YYYY-MM` |
| `fornecedor` | `string` | Filtro parcial (case-insensitive) |
| `nf_numero` | `string` | Filtro parcial (case-insensitive) |
| `nf_lancada` | `boolean` | Filtro por status da NF |

**Response:** Arquivo `.xlsx` com `Content-Disposition: attachment`.  
Nome do arquivo: `cedisa-lancamentos-YYYY-MM-DD.xlsx`.
