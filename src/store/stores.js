import acl from '@controleonline/ui-common/src/store/acl';
import auth from '@controleonline/ui-login/src/store/modules/auth';
import categories from '@controleonline/ui-common/src/store/categories';
import category_file from '@controleonline/ui-common/src/store/categories/category_file';
import city from '@controleonline/ui-common/src/store/address/city';
import configs from '@controleonline/ui-common/src/store/configs';
import connections from '@controleonline/ui-common/src/store/connections';
import device from '@controleonline/ui-common/src/store/device';
import device_config from '@controleonline/ui-common/src/store/device_config';
import entity_log from '@controleonline/ui-common/src/store/entity_log';
import file from '@controleonline/ui-common/src/store/file';
import flowcharts from '@controleonline/ui-report/src/store/flowcharts';
import imports from '@controleonline/ui-common/src/store/imports';
import integration from '@controleonline/ui-common/src/store/integration';
import print from '@controleonline/ui-common/src/store/print';
import printer from '@controleonline/ui-common/src/store/printer';
import report from '@controleonline/ui-report/src/store/report';
import runtime_debug from '@controleonline/ui-common/src/store/runtime_debug';
import status from '@controleonline/ui-common/src/store/status';
import theme from '@controleonline/ui-layout/src/store/theme';
import themes from '@controleonline/ui-common/src/store/themes';
import timezones from '@controleonline/ui-common/src/store/timezones';
import users from '@controleonline/ui-users/src/store/users';
import websocket from '@controleonline/ui-common/src/store/websocket';
// Store-only dependencies: ui-common/ui-layout/ui-login read the current
// company from `people` and the UI texts from `translate` (both served by
// api-ia). No screen of ui-people or ui-translate is routed in app-ia.
import people from '@controleonline/ui-people/src/store/people';
import people_link from '@controleonline/ui-people/src/store/people_link';
import people_domains from '@controleonline/ui-people/src/store/people_domains';
import people_domains_api from '@controleonline/ui-people/src/store/people_domains_api';
import translate from '@controleonline/ui-translate/src/store/translate';
import {createInertStore} from './inertStore';

export default {
  acl,
  auth,
  categories,
  category_file,
  city,
  configs,
  connections,
  device,
  device_config,
  entity_log,
  file,
  flowcharts,
  imports,
  integration,
  people,
  people_domains,
  people_domains_api,
  people_link,
  print,
  printer,
  report,
  runtime_debug,
  status,
  theme,
  themes,
  timezones,
  translate,
  users,
  websocket,
  // Absent modules (orders, products, financial, logistic, ppc): inert stores.
  delivery_orders: createInertStore('delivery_orders'),
  displays: createInertStore('displays'),
  invoice: createInertStore('invoice'),
  order_products: createInertStore('order_products'),
  orders: createInertStore('orders'),
  paymentType: createInertStore('payment_types'),
  products: createInertStore('products'),
  wallet: createInertStore('wallets'),
  walletPaymentType: createInertStore('wallet_payment_types'),
};
