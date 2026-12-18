// app-ia stub for ui-orders (not installed, api-community#562). ui-layout uses
// these to open order details from the delivery queue, which app-ia lacks.
const getOrderRouteId = value => {
  if (!value) return '';
  if (typeof value === 'object') return getOrderRouteId(value.id || value['@id'] || value.value);
  const matches = String(value).trim().match(/\d+/g);
  return matches ? matches[matches.length - 1] : '';
};

export const isPdvRouteContext = () => false;

export const buildOrderDetailsRouteParams = (orderOrId, extraParams = {}) => {
  const orderId = getOrderRouteId(orderOrId);
  return orderId ? {...extraParams, id: orderId} : {...extraParams};
};
