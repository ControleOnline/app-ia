// app-ia stub for ui-orders (not installed, api-community#562).
export const hasOrderProducts = orderProducts =>
  Array.isArray(orderProducts) && orderProducts.length > 0;

export const needsDetailedOrderProductsFetch = () => false;
