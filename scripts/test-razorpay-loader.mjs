import assert from 'node:assert/strict';
import { loadRazorpayCheckout } from '../src/utils/razorpay.js';

let currentScript;
let onTimeout;
const originalSetTimeout = globalThis.setTimeout;
const originalClearTimeout = globalThis.clearTimeout;
globalThis.window = {};
globalThis.setTimeout = callback => { onTimeout = callback; return 1; };
globalThis.clearTimeout = () => {};
globalThis.document = {
  querySelector: () => currentScript,
  createElement: () => ({
    listeners: {},
    addEventListener(type, callback) { this.listeners[type] = callback; },
    removeEventListener(type) { delete this.listeners[type]; },
    remove() { currentScript = undefined; },
  }),
  body: { appendChild(script) { currentScript = script; } },
};
try {
  const stalled = loadRazorpayCheckout();
  assert.equal(loadRazorpayCheckout(), stalled);
  onTimeout();
  await assert.rejects(stalled, /could not be loaded/);
  assert.equal(currentScript, undefined);

  const failed = loadRazorpayCheckout();
  currentScript.listeners.error();
  await assert.rejects(failed, /could not be loaded/);

  const recovered = loadRazorpayCheckout();
  window.Razorpay = function Razorpay() {};
  currentScript.listeners.load();
  assert.equal(await recovered, window.Razorpay);
  assert.equal(await loadRazorpayCheckout(), window.Razorpay);
  console.log('PASS: stalled and failed Razorpay loads can retry and recover.');
} finally {
  globalThis.setTimeout = originalSetTimeout;
  globalThis.clearTimeout = originalClearTimeout;
  delete globalThis.window;
  delete globalThis.document;
}
