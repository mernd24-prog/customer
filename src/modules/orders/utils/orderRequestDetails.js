const first = (...values) => values.find(value => value !== undefined && value !== null && value !== '');
export const requestAmount = (...values) => {
  const value = first(...values);
  if (value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};
export const requestItemId = item => String(item?.orderItemId ?? item?.order_item_id ?? item?.id ?? '');
// Cancellation item snapshots contain product value only. Allocate the request's
// eligible shipping/fees in paise so item refunds add up to its actual total.
export const requestItemRefundAmount = (record = {}, entry = {}, type = 'return') => {
  const entries = Array.isArray(record.items) ? record.items : [];
  const total = requestAmount(record.refundAmount, record.refund_amount, record.refund?.amount, record.refundBreakup?.totalRefundAmount);
  const own = requestAmount(entry.refundAmount, entry.refund_amount);
  if (type !== 'cancellation') return own ?? (entries.length === 1 ? total : null);
  const allocation = requestAmount(record.metadata?.itemRefundAllocations?.[requestItemId(entry)]?.amount);
  if (allocation !== null) return allocation;
  if (total === null || !entries.length) return own;
  const index = entries.indexOf(entry) >= 0 ? entries.indexOf(entry) : entries.findIndex(item => requestItemId(item) === requestItemId(entry));
  if (index < 0) return own;
  if (entries.length === 1) return total;
  const weights = entries.map(item => requestAmount(item.refundAmount, item.refund_amount));
  if (weights.some(amount => amount === null)) return own;
  const sum = weights.reduce((amount, value) => amount + value, 0);
  if (sum === 0) return total === 0 ? 0 : null;
  const totalPaise = Math.round(total * 100);
  // Allocate by cumulative rounding to preserve the exact request total.
  const before = weights.slice(0, index).reduce((amount, value) => amount + value, 0);
  return (Math.round(totalPaise * (before + weights[index]) / sum) - Math.round(totalPaise * before / sum)) / 100;
};

export const returnedItemRefundAmount = (item = {}, returns = []) => {
  const records = returns.filter(record => !['rejected', 'cancelled', 'qc_failure_upheld'].includes(String(record.status || '').toLowerCase()) &&
    !['replacement', 'exchange'].includes(record.resolution));
  let amount = null;
  for (const record of records) {
    const entry = record.items?.find(candidate => requestItemId(candidate) === requestItemId(item));
    if (!entry) continue;
    const value = requestItemRefundAmount(record, entry, 'return');
    if (value !== null) amount = Math.round(((amount ?? 0) + value) * 100) / 100;
  }
  if (amount !== null) return amount;
  const lifecycle = item.return_lifecycle || item.returnLifecycle || {};
  if (['replacement', 'exchange'].includes(lifecycle.resolution) || ['rejected', 'cancelled', 'qc_failure_upheld'].includes(lifecycle.status)) return null;
  return requestAmount(lifecycle.refundAmount, lifecycle.refund_amount);
};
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
