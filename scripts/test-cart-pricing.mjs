import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createInFlightDeduper, stableRequestKey } from '../src/utils/requests/inFlight.js';
import { getCartItemIssue } from '../src/modules/cart/utils/cartValidation.js';
import { getQuotePricing, getCartQuotePricing } from '../src/modules/checkout/utils/quotePricing.js';

assert.equal(stableRequestKey({ b: 2, a: { y: 2, x: 1 } }), stableRequestKey({ a: { x: 1, y: 2 }, b: 2 }));
const share = createInFlightDeduper();
let calls = 0;
let release;
const execute = () => { calls++; return new Promise(resolve => { release = resolve; }); };
const first = share('same', execute);
const second = share('same', execute);
assert.equal(first, second);
await Promise.resolve();
assert.equal(calls, 1);
release('ok');
assert.equal(await second, 'ok');
assert.equal(await share('same', () => { calls++; return 'fresh'; }), 'fresh');
assert.equal(calls, 2, 'settled quotes are never reused');
await assert.rejects(share('failure', () => Promise.reject(new Error('failed'))));
assert.equal(await share('failure', () => 'retried'), 'retried');

assert.equal(getCartItemIssue({ stock: 0 }), 'Out of stock');
assert.equal(getCartItemIssue({ stock: 2, quantity: 3 }), 'Only 2 units available');
assert.equal(getCartItemIssue({ stock: null, quantity: 1 }), '');
assert.equal(getCartItemIssue({ stock: 50, quantity: 6, maxQuantity: 5 }), 'Maximum 5 units per order');
assert.equal(getCartItemIssue({ _resolvedProduct: { status: 'inactive' } }), 'Product unavailable');
assert.equal(getCartItemIssue({ variantId: 'missing', _resolvedProduct: { hasVariants: true, variants: [] } }), 'Selected variant unavailable');
assert.equal(getCartItemIssue({ variantSku: 'sku', _resolvedProduct: { variants: [{ id: 'v', sku: 'sku', status: 'inactive' }] } }), 'Selected variant unavailable');
assert.equal(getCartItemIssue({ variantId: 'v', stock: 5, _resolvedProduct: { variants: [{ id: 'v', status: 'active' }] } }), '');

const pricing = getQuotePricing({ summary: { itemAmount: 1000, deliveryChargeAmount: 79, customerPlatformFeeAmount: 84.75, customerPlatformFeeTaxAmount: 15.25, customerPayableAmount: 1179 } });
assert.equal(pricing.quoteSubtotal, 1000);
assert.equal(pricing.quoteShipping, 79);
assert.equal(pricing.customerPlatformFeeTax, 15.25);
assert.equal(pricing.quotedPayable, 1179);
assert.equal(getQuotePricing({ summary: { deliveryChargeAmount: 0 } }).hasQuoteShipping, true);
assert.equal(getQuotePricing(null).hasQuoteShipping, false);
assert.equal(getCartQuotePricing({ summary: { customerPlatformFeeAmount: 0, platformFeeAmount: 90 } }).customerPlatformFee, 0);
assert.equal(getCartQuotePricing({ summary: { platformFeeAmount: 90 } }).customerPlatformFee, 0);


// Exercise the real API client's opt-in deduplication with an Axios adapter:
// no network, backend data or credentials are used.
const temporary = await mkdtemp(join(tmpdir(), 'cart-pricing-check-'));
const originalStorage = globalThis.localStorage;
const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
try {
  const bundled = await build({ entryPoints: ['src/api/client.js'], bundle: true, write: false, platform: 'browser', format: 'esm', define: { 'import.meta.env': '{}' } });
  const compiled = join(temporary, 'client.mjs');
  await writeFile(compiled, bundled.outputFiles[0].text);
  const { apiRequest, default: api } = await import(pathToFileURL(compiled));
  let networkCalls = 0;
  let finish;
  api.defaults.adapter = config => {
    networkCalls++;
    return new Promise(resolve => { finish = () => resolve({ data: { success: true, data: { total: 1179 } }, status: 200, statusText: 'OK', headers: {}, config }); });
  };
  const request = { method: 'post', url: '/test-quote', data: { quantity: 1 }, dedupe: true };
  const one = apiRequest(request);
  const two = apiRequest({ ...request, data: { quantity: 1 } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(networkCalls, 1);
  finish();
  assert.equal((await one).data.total, 1179);
  await two;
  const fresh = apiRequest(request);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(networkCalls, 2);
  finish();
  await fresh;
  api.defaults.adapter = async config => { networkCalls++; return { data: {}, status: 200, statusText: 'OK', headers: {}, config }; };
  const before = networkCalls;
  await Promise.all([apiRequest({ method: 'post', url: '/test-mutation' }), apiRequest({ method: 'post', url: '/test-mutation' })]);
  assert.equal(networkCalls - before, 2, 'mutations remain separate');
  const scopeBefore = networkCalls;
  storage.set('sam_global_access_token', 'test-session-a');
  const sessionA = apiRequest(request);
  storage.set('sam_global_access_token', 'test-session-b');
  const sessionB = apiRequest(request);
  await Promise.all([sessionA, sessionB]);
  assert.equal(networkCalls - scopeBefore, 2, 'sessions do not share a pending quote');
} finally {
  globalThis.localStorage = originalStorage;
  await rm(temporary, { recursive: true, force: true });
}
console.log('Cart validation, quote parsing, in-flight deduplication, retry, session isolation and mutation checks passed');
