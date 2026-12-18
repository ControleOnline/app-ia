[![Scrutinizer Code Quality](https://scrutinizer-ci.com/g/controleonline/app-ia/badges/quality-score.png?b=master)](https://scrutinizer-ci.com/g/controleonline/app-ia/?branch=master)

# App IA - Controle Online

Frontend (Expo / React Native Web) do orquestrador de agentes de IA da Controle Online.
É um fork do [app-community](https://github.com/ControleOnline/app-community) que instala
só os módulos de plataforma usados pelos agentes e conversa com a
[api-ia](https://github.com/ControleOnline/api-ia) (épico api-community#561, app: api-community#562).

## Escopo

- Módulos instalados: ui-login, ui-users, ui-layout, ui-common, ui-default e ui-report.
- Dependências só de store: ui-people (empresa/domínio/menus) e ui-translate (bootstrap de traduções).
- APP_TYPE único: `IA` (sem troca de aplicação).
- Telas: login, home com o menu vindo da API (`menus-people`), usuários, fluxogramas e relatórios.
- Fora deste fork: orders, products, shop, crm, logistic, financial, manager e os demais `ui-*`.
  Imports residuais dos pacotes publicados para esses módulos caem em stubs de
  `src/compat/missing-modules` (ver o README da pasta).

## Comandos

```bash
npm install --legacy-peer-deps --ignore-scripts
npm run web            # app:prepare + expo start --web
npm run export:web     # app:prepare + expo export --platform web
npm test
```

`config/env.local.js` é gerado a partir de `config/env.local.sample` (API da api-ia, socket e domínio).

## Documentação

[Wiki do app-ia](https://github.com/ControleOnline/app-ia/wiki)
