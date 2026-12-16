import { build } from 'esbuild';
import assert from 'node:assert/strict';
const result = await build({ entryPoints: ['src/modules/orders/utils/itemPaymentSummary.js'], bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.js': 'jsx' }, define: { 'import.meta.env': '{}' } });
const { buildItemPaymentSummaries } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const items = [
  { id: 'a', seller_id: 's1', line_total: 600, quantity: 1, product_snapshot: { shipping: { freeShipping: true } } },
  { id: 'b', seller_id: 's1', line_total: 400, quantity: 2, product_snapshot: { shipping: { shippingCharge: 79 } } },
];
const totals = { discount: 10, walletDiscount: 20, shipping: 79, platformFee: 84.75, platformFeeTax: 15.25, taxPayable: 18, codCharge: 5 };
const summaries = buildItemPaymentSummaries(items, totals);
assert.equal(summaries.get('a').shipping, 0);
assert.equal(summaries.get('b').shipping, 79);
assert.equal(summaries.get('a').platformFee, 50.85);
assert.equal(summaries.get('b').platformFee, 33.9);
assert.equal(Math.round([...summaries.values()].reduce((sum, item) => sum + item.amount, 0) * 100), 117200);
for (const field of ['discount', 'walletDiscount', 'shipping', 'platformFee', 'platformFeeTax', 'taxPayable', 'codCharge']) {
  assert.equal(Math.round([...summaries.values()].reduce((sum, item) => sum + item[field], 0) * 100), Math.round(totals[field] * 100), field);
}
const mixed = buildItemPaymentSummaries([...items, { id: 'c', seller_id: 's2', line_total: 100 }], { shipping: 99, shippingGroups: [{ sellerId: 's1', chargeAmount: 79 }, { sellerId: 's2', chargeAmount: 20 }] });
assert.equal(mixed.get('a').shipping, 0);
assert.equal(mixed.get('b').shipping, 79);
assert.equal(mixed.get('c').shipping, 20);
assert.equal(buildItemPaymentSummaries([], totals).size, 0);
console.log('Item payment summary checks passed');
const { requestItemRefundAmount } = await import('../src/modules/orders/utils/orderRequestDetails.js');
const request = { refund_amount: 1179, items: [
  { orderItemId: 'a', refundAmount: 600 }, { orderItemId: 'b', refundAmount: 400 },
], metadata: { itemRefundAllocations: { a: { amount: 660 }, b: { amount: 519 } } } };
assert.equal(requestItemRefundAmount(request, request.items[0], 'cancellation'), 660);
assert.equal(requestItemRefundAmount(request, request.items[1], 'cancellation'), 519);
const legacy = { ...request, metadata: {} };
assert.equal(requestItemRefundAmount(legacy, legacy.items[0], 'cancellation') + requestItemRefundAmount(legacy, legacy.items[1], 'cancellation'), 1179);
const reversed = buildItemPaymentSummaries([...items].reverse(), totals);
assert.deepEqual([...reversed], [...summaries]);
console.log('Cancellation item allocations and stable rounding checks passed');
