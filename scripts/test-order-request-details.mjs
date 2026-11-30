import assert from 'node:assert/strict';
import { requestAmount, requestItemDetails, requestRefundDetails } from '../src/modules/orders/utils/orderRequestDetails.js';
assert.equal(requestAmount(undefined, null), null);
assert.equal(requestAmount(0, 2000), 0);
assert.equal(requestAmount('invalid'), null);
const items = [
  { id: 'black', product_title: 'Phone', variant_title: 'Black / 256 GB', attributes: { Color: 'Black', Storage: '256 GB' }, variant_sku: 'BLACK-256' },
  { id: 'blue', product_title: 'Phone', variant_title: 'Blue / 128 GB' },
];
const entry = requestItemDetails({ orderItemId: 'blue', quantity: 1, approvedQuantity: 0, refundAmount: 0 }, items);
assert.equal(entry.variant, 'Blue / 128 GB');
assert.equal(entry.refundAmount, 0);
assert.equal(entry.approved, 0);
assert.equal(requestItemDetails({ orderItemId: 'missing' }, items).title, 'Order item');
const refund = requestRefundDetails({ refundAmount: 2000, refund: { requestedAmount: 2000, approvedAmount: 1500, refundedAmount: 0, status: 'pending' } }, 'return');
assert.equal(refund.refunded, 0);
assert.equal(refund.approved, 1500);
assert.equal(requestRefundDetails({ refund_amount: 2000, refund_status: 'pending' }, 'cancellation').refunded, null);
assert.equal(requestRefundDetails({ refund_amount: 2000, refund_status: 'completed' }, 'cancellation').refunded, 2000);
assert.equal(requestRefundDetails({}, 'return').total, null);
console.log('PASS: variant matching, partial refunds, unknown amounts and explicit zero amounts.');
const { returnVisitSchedule } = await import('../src/modules/orders/utils/orderRequestDetails.js');
const visit = { resolution: 'replacement', status: 'reverse_pickup_scheduled', reverseShipment: { pickupScheduledAt: '2026-12-02T09:25:00Z' } };
assert.equal(returnVisitSchedule(visit).label, 'Exchange visit scheduled for');
assert.equal(returnVisitSchedule(visit).value, '2026-12-02T09:25:00Z');
assert.equal(returnVisitSchedule({ ...visit, resolution: 'refund' }).label, 'Pickup scheduled for');
assert.equal(returnVisitSchedule({ ...visit, status: 'pickup_failed' }), null);
assert.equal(returnVisitSchedule({ ...visit, collectionQc: { collectedAt: '2026-12-02' } }), null);
assert.equal(returnVisitSchedule({ status: 'approved' }), null);
console.log('PASS: exchange and refund pickup schedules use recorded visits, excluding failed or completed pickups.');
