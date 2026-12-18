import * as defaultActions from '@controleonline/ui-default/src/store/default/actions';
import * as getters from '@controleonline/ui-default/src/store/default/getters';
import mutations from '@controleonline/ui-default/src/store/default/mutations';

/**
 * app-ia (api-community#562) ships without ui-orders, ui-products,
 * ui-financial, ui-logistic and ui-ppc, and api-ia has no endpoints for them.
 * Shared providers of ui-common/ui-layout still read those stores (e.g.
 * DefaultProvider -> walletPaymentType, DefaultLayout -> delivery_orders).
 *
 * An inert store keeps the default state shape and the local setters of
 * ui-default, while every remote read/write resolves empty without calling
 * the API.
 */
const emptyList = async () => [];
const emptyItem = async () => null;

const REMOTE_ACTIONS = {
  getItems: emptyList,
  getOnlineItems: emptyList,
  getOfflineItems: emptyList,
  get: emptyItem,
  save: emptyItem,
  remove: emptyItem,
  saveOffline: emptyItem,
  executeQueue: emptyItem,
  addToQueue: emptyItem,
  initQueue: emptyItem,
  // Custom actions called by ui-common screens on financial stores.
  fetchInvoices: emptyList,
  getCashRegister: emptyItem,
  getInflow: emptyList,
  openCashRegister: emptyItem,
  closeCashRegister: emptyItem,
};

const LOCAL_SETTER_FALLBACKS = {
  setFilterDueDate: () => undefined,
  setFilterId: () => undefined,
};

export const createInertStore = resourceEndpoint => ({
  namespaced: true,
  state: {
    item: {},
    items: [],
    resourceEndpoint,
    isLoading: false,
    isSaving: false,
    error: '',
    violations: null,
    totalItems: 0,
    messages: [],
    message: {},
    summary: {},
    filters: {},
    columns: [],
  },
  actions: {
    ...defaultActions,
    ...LOCAL_SETTER_FALLBACKS,
    ...REMOTE_ACTIONS,
  },
  getters,
  mutations,
});
