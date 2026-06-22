# Secrets

Configure os secrets abaixo no repositório antes de executar o pipeline.
Acesse: **Settings → Secrets and variables → Actions → New repository secret**

## Obrigatórios (deploy)

| Secret | Descrição | Ambiente |
|---|---|---|
| `HMG_PORT` | Porta do serviço no servidor HMG | hmg |
| `PROD_HOST` | IP ou hostname do servidor de PROD | production |
| `PROD_USER` | Usuário SSH do servidor de PROD | production |
| `PROD_SSH_KEY` | Chave SSH privada para acesso ao PROD | production |
| `PROD_PORT` | Porta do serviço no servidor de PROD | production |

## Específicos do projeto

| Secret | Descrição | Ambiente |
|---|---|---|
| `DATABASE_URL` | Connection string PostgreSQL (`postgresql://user:pass@host:5432/pagamento_nf`) | hmg, production |

## Como gerar a chave SSH

```bash
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/github_actions -N ""
```

- **Chave privada** (`github_actions`) → valor do secret `PROD_SSH_KEY`
- **Chave pública** (`github_actions.pub`) → adicionar no servidor PROD em `~/.ssh/authorized_keys`
