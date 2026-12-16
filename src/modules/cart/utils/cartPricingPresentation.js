import { buildItemPaymentSummaries } from '../../orders/utils/itemPaymentSummary';

// One presentation model for the item footers and the cart summary.
export function getCartPricingPresentation(selectedItems, pricing) {
  const { quote, amounts } = pricing;
  const quotedItems = Array.isArray(quote?.items) ? quote.items : [];
  const paymentItems = selectedItems.map(item => {
    const quoted = quotedItems.find(candidate => String(candidate.productId) === String(item.productId) &&
      (!(item.variantId || item.variantSku) ||
        (item.variantId && String(candidate.variantId || '') === String(item.variantId)) ||
        (item.variantSku && String(candidate.variantSku || '') === String(item.variantSku))));
    return {
      ...item, ...quoted, id: item.id,
      line_total: quoted?.lineTotal ?? item.price * item.quantity,
      product_snapshot: quoted?.productSnapshot || item._resolvedProduct,
    };
  });
  const shares = quote ? buildItemPaymentSummaries(paymentItems, {
    shipping: amounts.quoteShipping,
    shippingGroups: quote.deliveryChargeBreakup?.sellers,
    platformFee: amounts.customerPlatformFee,
    platformFeeTax: amounts.customerPlatformFeeTax,
    discount: amounts.quoteDiscount,
    walletDiscount: amounts.quoteWallet,
    taxPayable: Number(quote.summary?.taxPayableAmount ?? quote.quote?.taxPayableAmount ?? 0),
  }) : new Map();
  const unallocatedShipping = quote ? Math.max(0, Math.round((amounts.quoteShipping - [...shares.values()].reduce((sum, value) => sum + value.shipping, 0)) * 100) / 100) : 0;
  return { shares, unallocatedShipping };
}
