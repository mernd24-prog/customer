import { getItemLineTotal, getOrderItemId } from '../../../utils/pages/orderUtils';
import { getItemDiscountAmount } from '../../../utils/pages/returnUtils';
import { allocateMoney, roundMoney } from './moneyAllocation';

const parseSnapshot = value => {
  if (typeof value !== 'string') return value || {};
  try { return JSON.parse(value); } catch { return {}; }
};

// A zero is an explicit allocation, not missing shipping information.
export function itemShippingWeight(item = {}) {
  const explicit = item.shipping_amount ?? item.shipping_fee_amount;
  if (explicit !== undefined && explicit !== null) return Math.max(Number(explicit) || 0, 0);
  const shipping = parseSnapshot(item.product_snapshot ?? item.productSnapshot).shipping;
  if (!shipping) return null;
  if (shipping.freeShipping === true || shipping.free_shipping === true) return 0;
  const charge = shipping.shippingCharge ?? shipping.shipping_charge ?? shipping.additionalCost ?? shipping.additional_cost;
  return charge == null ? null : Math.max(Number(charge) || 0, 0);
}

const groupKey = item => `${item.seller_id || item.sellerId || ''}:${item.organization_id || item.organizationId || 'default'}`;

export function allocateItemShipping(items, amount, groups = []) {
  const weights = items.map(item => itemShippingWeight(item) ?? Math.max(Number(getItemLineTotal(item)) || 0, 1));
  if (!Array.isArray(groups) || !groups.length) return allocateMoney(amount, weights);
  const groupAmounts = allocateMoney(amount, groups.map(group => group.chargeAmount));
  const result = items.map(() => 0);
  groups.forEach((group, index) => {
    const shares = allocateMoney(groupAmounts[index], items.map((item, i) => groupKey(item) === groupKey(group) ? weights[i] : 0));
    shares.forEach((value, i) => { result[i] = roundMoney(result[i] + value); });
  });
  return result;
}

export function buildItemPaymentSummaries(items = [], summary = {}) {
  items = [...items].sort((a, b) => String(getOrderItemId(a)).localeCompare(String(getOrderItemId(b))));
  const values = items.map(item => Math.max(Number(getItemLineTotal(item)) || 0, 0));
  const weights = values.some(Boolean) ? values : items.map(item => Math.max(Number(item.quantity) || 1, 1));
  const knownDiscounts = items.map(item => Math.max(getItemDiscountAmount(item), 0));
  const knownTotal = knownDiscounts.reduce((sum, value) => sum + value, 0);
  const discountTotal = Math.max(Number(summary.discount) || 0, 0);
  const discounts = knownTotal > discountTotal
    ? allocateMoney(discountTotal, knownDiscounts)
    : allocateMoney(discountTotal - knownTotal, weights).map((value, index) => roundMoney(value + knownDiscounts[index]));
  const shipping = allocateItemShipping(items, summary.shipping, summary.shippingGroups);
  const fields = ['walletDiscount', 'platformFee', 'platformFeeTax', 'taxPayable', 'codCharge',
    'sellerFundedDiscountAmount', 'marketplaceFundedDiscountAmount', 'paymentPartnerFundedDiscountAmount'];
  const allocated = Object.fromEntries(fields.map(field => [field, allocateMoney(summary[field], weights)]));
  return new Map(items.map((item, index) => {
    const result = Object.fromEntries(fields.map(field => [field, allocated[field][index]]));
    return [String(getOrderItemId(item)), {
      ...result,
      subtotal: values[index], discount: discounts[index], shipping: shipping[index],
      sellerFundedDiscount: result.sellerFundedDiscountAmount,
      marketplaceFundedDiscount: result.marketplaceFundedDiscountAmount,
      paymentPartnerFundedDiscount: result.paymentPartnerFundedDiscountAmount,
      amount: roundMoney(values[index] - discounts[index] - result.walletDiscount + shipping[index] +
        result.platformFee + result.platformFeeTax + result.taxPayable + result.codCharge),
    }];
  }));
}
