# Módulos e compatibilidade

## Módulos

- Pedidos no escopo: `ui-login`, `ui-users`, `ui-layout`, `ui-common`, `ui-default`, `ui-report`.
- Também ficam `ui-people` e `ui-translate`, só como stores. A inicialização e o layout precisam delas, e o api-ia atende esses endpoints.
- O `APP_TYPE` é sempre `IA` (`src/appType.js`), sem troca de tipo de app. Os menus vêm de `menus-people` com `appType=IA`.

## Stubs dos módulos ausentes

Alguns pacotes que ficaram importam módulos que saíram. Por exemplo, o `DefaultLayout` do `ui-layout` usa carrinho, filtro de empresa e fila de entregas, e várias páginas do `ui-common` usam o toast do `ui-crm`.

O Metro (`metro.config.js`) e o Jest (`jest.config.cjs`) redirecionam `@controleonline/ui-(crm|orders|manager|shop|logistic)/<caminho>` para `src/compat/missing-modules/<módulo>/<caminho>`. Caminho sem stub falha no build com uma mensagem clara.

| Módulo | Stub | Comportamento |
| --- | --- | --- |
| ui-crm | `hooks/useToastMessage` | cópia funcional |
| ui-crm | `AudioPlayer`, `GeneralSettings.shared` | não renderiza nada / configuração vazia |
| ui-orders | `BottomCart`, `PosKioskBarcodeListener` | não renderiza nada |
| ui-orders | `orderRoute`, `orderIdentity`, `OrderProducts.utils`, `orderProductsFetchPolicy` | valores neutros |
| ui-manager | `CompanyFilter` | não renderiza nada; a empresa padrão vem da store de people |
| ui-shop | `ShopBottomCart` | não renderiza nada |
| ui-logistic | `deliveryAcceptanceQueue`, `deliveryIdentity` | funções puras reais, sem fila |

Nove stores que os pacotes chamam, mas que o api-ia não atende (pedidos, produtos, carteira etc.), são inertes e retornam vazio (`src/store/inertStore.js`).
