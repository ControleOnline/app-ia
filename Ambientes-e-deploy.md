# Ambientes e deploy

O deploy web (`.github/workflows/deploy.yml`) só está liberado para **dev**.
Staging e master ficam bloqueados no passo Configure. Motivo: `STAGING_HOST`/`USER`/`PASS` são secrets da organização e apontam para o servidor de staging do app-community.

Para dev, o DevOps precisa configurar:
- variáveis do repositório `IA_DEV_API_ENTRYPOINT` (URL do api-ia em dev), `IA_DEV_SOCKET` e `IA_DEV_APP_DOMAIN`;
- secrets `DEV_HOST`, `DEV_USER` e `DEV_PASS` (FTP de dev do app-ia).

Os builds nativos (Android e LG webOS) continuam no workflow, mas desligados.

## Histórico

O repositório nasceu de um único commit com a árvore de `app-community@49444c0`, sem o histórico (mesmo processo do api-ia).
