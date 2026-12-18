# Missing-module stubs (app-ia)

app-ia ships only ui-login, ui-users, ui-layout, ui-common, ui-default and
ui-report (api-community#562). Some of those published packages still import
files from modules that are not installed here (ui-crm, ui-orders, ui-manager,
ui-shop, ui-logistic). Metro (`metro.config.js`) and Jest (`jest.config.cjs`)
redirect `@controleonline/<absent-module>/<path>` to the file with the same
path under this folder. Each stub keeps the real export names: components of
absent features render nothing and helpers return neutral values.
