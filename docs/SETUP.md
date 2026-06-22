# Setup — Cedisa Gerenciamento de Despesas

## 1. Criar repositório a partir do template

1. Acessa `github.com/Cedisa-Inovation/template-service`
2. Clica em **Use this template → Create a new repository**
3. Nome do repositório: `gerenciamento-despesas`
4. Visibilidade: Privado
5. Clica em **Create repository**

---

## 2. Configurar Environments

Acessa **Settings → Environments** no repositório.

### `hmg`
1. **New environment** → Nome: `hmg`
2. Deixa **Required reviewers** vazio — deploy automático após merge
3. **Save protection rules**

### `production`
1. **New environment** → Nome: `production`
2. Marca **Required reviewers**
3. Adiciona aprovadores do deploy
4. **Save protection rules**

---

## 3. Configurar Secrets

Acessa **Settings → Secrets and variables → Actions → New repository secret**

| Secret | Descrição |
|---|---|
| `HMG_PORT` | Porta do serviço no servidor HMG |
| `PROD_HOST` | IP ou hostname do servidor de PROD |
| `PROD_USER` | Usuário SSH do servidor de PROD |
| `PROD_SSH_KEY` | Chave SSH privada para acesso ao PROD |
| `PROD_PORT` | Porta do serviço no servidor de PROD |
| `DATABASE_URL` | Connection string do PostgreSQL em cada ambiente |

---

## 4. Clonar nos servidores

```bash
sudo su - github-runner
cd /var/dev
git clone git@github.com:Cedisa-Inovation/gerenciamento-despesas.git
cd gerenciamento-despesas
cp backend/.env.example backend/.env
# preencher backend/.env com variáveis do ambiente
```

---

## 5. Banco de dados (primeira vez)

```bash
npm run db:push --prefix backend
# Opcional: importar dados legados
npm run migrate:data --prefix backend
```

---

## 6. Configurar pm2 (primeira vez)

```bash
sudo su - github-runner
cd /var/dev/gerenciamento-despesas

npm install
npm run build

pm2 start npm --name "gerenciamento-despesas" -- start
pm2 save
```

---

## 7. Primeiro deploy

Abre um PR para `main`. O pipeline vai:

1. **Quality gate** — verifica documentação, build e `/health`
2. **Deploy HMG** — automático após merge
3. **Deploy PROD** — aguarda aprovação manual no GitHub

---

## 8. Health check

O endpoint `/health` já está implementado no backend:

```
GET /health → 200 OK
{ "status": "ok" }
```

O arquivo `.healthcheck` está na raiz do projeto para ativar o smoke test.
