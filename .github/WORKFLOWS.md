# CI/CD (app-ia)

Deploys e verificações do app-ia. Pipelines **independentes** — sem trigger cruzado.

| Arquivo | Produto |
|---------|---------|
| `deploy.yml` | **app-ia** (web) |
| `pull-request-checks.yml` | CI de PR |
| `native-build-checks.yml` | Verificação do build Android herdado |
| `integration-source-gate.yml` | Trava de fontes de integração |

## `deploy.yml`

```
1 · Configure (dev | staging | master)
2 · Web: um produto `ia` (APP_TYPE IA), um domínio por ambiente
3 · Testes de navegador de staging
Android / LG webOS: mantidos no arquivo, desligados (publish_native=false)
```

### Variáveis do repositório (DevOps)

O passo Configure falha com mensagem explícita se alguma estiver vazia.

| Ambiente | Variáveis |
|----------|-----------|
| dev | `IA_DEV_API_ENTRYPOINT`, `IA_DEV_SOCKET`, `IA_DEV_APP_DOMAIN` |
| staging | `IA_STAGING_API_ENTRYPOINT`, `IA_STAGING_SOCKET`, `IA_STAGING_APP_DOMAIN` |
| master | `IA_PROD_API_ENTRYPOINT`, `IA_PROD_SOCKET`, `IA_PROD_APP_DOMAIN` |

`*_API_ENTRYPOINT` aponta para a api-ia do ambiente; `*_APP_DOMAIN` é o vhost
publicado (também enviado como `App-Domain` ao carregar `/themes-colors.css`).

### Segredos de FTP

- dev: `DEV_HOST`, `DEV_USER`, `DEV_PASS`
- staging: `STAGING_HOST`, `STAGING_USER`, `STAGING_PASS`
- master: `IA_HOST`, `IA_USER`, `IA_PASS`

### Disparo manual com etapas desligadas

- `skip_web`: pula a publicação web (FTP); os testes de staging também não rodam.
- `skip_tests`: pula os testes de navegador de staging.

Um deploy de staging sem os testes **não** libera a produção; publicar em produção
sem staging continua exigindo `force_deploy`.
