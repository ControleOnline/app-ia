// app-ia stub for ui-orders (not installed, api-community#562).
export const resolveMarketplaceOrderCode = order => {
  const id = order?.id ?? order?.['@id'];
  return id ? String(id).replace(/^.*\//, '') : '';
};
