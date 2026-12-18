// app-ia stub for ui-logistic (not installed, api-community#562). ui-layout's
// DefaultLayout only drives the DELIVERY app queue with these helpers; app-ia
// has no delivery app, so there is never a queue head nor a workflow route.
export const normalizeDeliveryOrderId = value =>
  String(value ?? '').trim().replace(/\D+/g, '');

export const resolveDeliveryWorkflowHead = () => null;

export const resolveDeliveryWorkflowRouteName = () => null;
