import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { getShippingBreakdown, getProductShippingLines } from '../src/modules/checkout/utils/shippingBreakdown.js';
const compiled = await build({ entryPoints: ['src/modules/cart/utils/cartPricingPresentation.js'], bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.js': 'jsx' }, define: { 'import.meta.env': '{}' } });
const { getCartPricingPresentation } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const items = [{ id: 'a', productId: 'a', sellerId: 's1', quantity: 2, price: 100 }, { id: 'b', productId: 'b', sellerId: 's1', quantity: 1, price: 100 }, { id: 'c', productId: 'c', sellerId: 's2', quantity: 1, price: 100 }, { id: 'd', productId: 'd', sellerId: 's2', quantity: 1, price: 100 }];
const quote = { items, deliveryChargeBreakup: { breakdownVersion: 1, sellers: [
  { sellerId: 's1', chargeAmount: 250, chargeLines: [{ type: 'product', productId: 'a', amount: 200 }, { type: 'product', productId: 'b', amount: 50 }] },
  { sellerId: 's2', chargeAmount: 50, chargeLines: [{ type: 'product', productId: 'c', amount: 50 }] },
] } };
let display = getCartPricingPresentation(items, { quote, amounts: { quoteShipping: 300 } });
assert.deepEqual([...display.shares.values()].map(s => s.shipping), [200, 50, 50, 0]);
assert.equal(display.shippingLines.reduce((s, line) => s + line.amount, 0), 300);
const shared = { items, deliveryChargeBreakup: { breakdownVersion: 1, sellers: [{ sellerId: 's1', chargeAmount: 59, chargeLines: [{ type: 'profile', label: 'Profile', amount: 49, items: items.slice(0, 2) }, { type: 'seller', amount: 10 }] }] } };
display = getCartPricingPresentation(items, { quote: shared, amounts: { quoteShipping: 59 } });
assert([...display.shares.values()].every(s => s.shipping === 0));
assert.equal(display.shippingLines.length, 2);
assert.equal(display.shippingLines.reduce((s, line) => s + line.amount, 0), 59);
assert.deepEqual(getShippingBreakdown({ deliveryChargeBreakup: { sellers: [{ chargeAmount: 49 }] } }), []);
assert.equal(getProductShippingLines([{ type: 'product', productId: 'a', variantId: 'v', variantSku: 'sku', sellerId: 's1', amount: 20 }], { productId: 'a', variantId: 'v', sellerId: 's1' }).length, 1);
assert.equal(getProductShippingLines([{ type: 'product', productId: 'a', sellerId: 's2', amount: 20 }], items[0]).length, 0);
console.log('Customer shipping: exact quantities, seller separation, shared profile/handling, variants and older quotes passed');
const singleProfile = { items, deliveryChargeBreakup: { breakdownVersion: 1, sellers: [{ sellerId: 's1', chargeLines: [
  { type: 'profile', label: 'Local', amount: 0, items: [items[0]] },
  { type: 'profile', label: 'Heavy', amount: 149, items: [items[1]] },
] }] } };
display = getCartPricingPresentation(items, { quote: singleProfile, amounts: { quoteShipping: 149 } });
assert.equal(display.shares.get('a').shippingLines[0].amount, 0);
assert.equal(display.shares.get('b').shipping, 149);
assert.equal(display.shares.get('c').shippingLines.length, 0);
const { getSharedShippingLines } = await import('../src/modules/checkout/utils/shippingBreakdown.js');
assert.equal(getSharedShippingLines(display.shippingLines).length, 0);
assert.equal(getSharedShippingLines(getShippingBreakdown(shared)).length, 2);
console.log('Product profile charges: FREE and paid charges placed on their products; shared charges stay once');
