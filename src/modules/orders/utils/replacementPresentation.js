export const isReplacementOrder = (order = {}) =>
  String(order.payment_provider || order.paymentProvider || '').toLowerCase() === 'replacement' ||
  order.metadata?.orderType === 'replacement';

export const replacementStatus = status => {
  const value = String(status || '').toLowerCase();
  if (['delivered', 'fulfilled', 'completed', 'replaced', 'replacement_delivered'].includes(value)) return 'replaced';
  if (['cancelled', 'failed_delivery', 'returned', 'lost', 'damaged'].includes(value)) return value;
  if (['shipped', 'picked_up', 'in_transit', 'out_for_delivery', 'replacement_shipped'].includes(value)) return 'replacement_shipped';
  return 'replacement_created';
};
export const replacementDescription = status => status === 'replaced'
  ? 'Your replacement has been delivered.'
  : status === 'replacement_shipped'
    ? 'Your replacement is on its way.'
    : status === 'replacement_created'
      ? 'Your replacement is being prepared.'
      : 'View your replacement order for details.';
