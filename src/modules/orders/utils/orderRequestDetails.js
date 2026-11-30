const first = (...values) => values.find(value => value !== undefined && value !== null && value !== '');
export const requestAmount = (...values) => {
  const value = first(...values);
  if (value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};
export const requestItemId = item => String(item?.orderItemId ?? item?.order_item_id ?? item?.id ?? '');
export const requestItemDetails = (entry = {}, orderItems = []) => {
  const source = orderItems.find(item => requestItemId(item) === requestItemId(entry));
  const item = source || entry;
  const attributes = item.attributes && typeof item.attributes === 'object' ? item.attributes : {};
  return {
    id: requestItemId(entry),
    title: item.product_title || item.productTitle || item.title || item.product?.title || 'Order item',
    variant: item.variant_title || item.variantTitle || item.variant?.title || '',
    sku: item.variant_sku || item.variantSku || item.product_sku || item.productSku || item.sku || '',
    attributes: Object.entries(attributes).filter(([, value]) => ['string', 'number'].includes(typeof value)).map(([key, value]) => `${key}: ${value}`).join(' · '),
    quantity: first(entry.requestedQuantity, entry.requested_quantity, entry.quantity),
    approved: first(entry.approvedQuantity, entry.approved_quantity),
    received: first(entry.receivedQuantity, entry.received_quantity),
    collected: first(entry.collectedQuantity, entry.collected_quantity),
    refundAmount: requestAmount(entry.refundAmount, entry.refund_amount),
  };
};
export const requestRefundDetails = (record = {}, type) => {
  const refund = record.refund || {};
  const cancellation = type === 'cancellation';
  return {
    status: first(refund.status, record.refund_status, record.refundStatus),
    requested: requestAmount(refund.requestedAmount),
    approved: requestAmount(refund.approvedAmount),
    total: requestAmount(record.refundAmount, record.refund_amount, refund.amount, record.refundBreakup?.totalRefundAmount),
    refunded: cancellation
      ? (first(record.refund_status, record.refundStatus) === 'completed' ? requestAmount(record.refund_amount, record.refundAmount) : null)
      : requestAmount(refund.refundedAmount),
    wallet: requestAmount(refund.walletAmount, record.wallet_refund_amount, record.walletRefundAmount),
    provider: requestAmount(refund.providerAmount, record.provider_refund_amount, record.providerRefundAmount),
    method: first(refund.method, record.refundMethod, record.refund_method),
    reference: first(refund.referenceId, record.refundReferenceId, refund.providerRefundId, record.providerRefundId, record.provider_refund_id),
    processedAt: first(refund.processedAt, record.refundedAt),
  };
};

export const returnVisitSchedule = (request = {}) => {
  const status = String(request.status || '').toLowerCase();
  if (['pickup_failed', 'return_pickup_failed', 'rejected', 'cancelled', 'refunded', 'closed', 'replaced', 'replacement_delivered', 'returned', 'received', 'in_reverse_transit', 'picked_up'].includes(status) ||
      request.collectionQc?.collectedAt || request.reverseShipment?.pickedUpAt || request.collectionQc?.exchangeCompletionConfirmed) return null;
  const value = request.reverseShipment?.pickupScheduledAt || request.metadata?.pickupScheduledAt;
  if (!value || Number.isNaN(new Date(value).getTime())) return null;
  return {
    label: ['replacement', 'exchange'].includes(request.resolution) ? 'Exchange visit scheduled for' : 'Pickup scheduled for',
    value,
  };
};
