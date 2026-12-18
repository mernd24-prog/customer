import { getShippingBreakdown, getProductShippingLines } from '../../checkout/utils/shippingBreakdown';
import { buildItemPaymentSummaries } from '../../orders/utils/itemPaymentSummary';

// One presentation model for the item footers and the cart summary.
export function getCartPricingPresentation(selectedItems, pricing) {
  const { quote, amounts } = pricing;
  const shippingLines = getShippingBreakdown(quote);
  const quotedItems = Array.isArray(quote?.items) ? quote.items : [];
  const paymentItems = selectedItems.map(item => {
    const quoted = quotedItems.find(candidate => String(candidate.productId) === String(item.productId) &&
      (!(item.variantId || item.variantSku) ||
        (item.variantId && String(candidate.variantId || '') === String(item.variantId)) ||
        (item.variantSku && String(candidate.variantSku || '') === String(item.variantSku))));
    const paymentItem = {
      ...item, ...quoted, id: item.id,
      line_total: quoted?.lineTotal ?? item.price * item.quantity,
      product_snapshot: quoted?.productSnapshot || item._resolvedProduct,
    };
    // Shipping is added below from authoritative server charge lines.
    paymentItem.shipping_amount = 0;
    return paymentItem;
  });
  const shares = quote ? buildItemPaymentSummaries(paymentItems, {
    shipping: 0,
    platformFee: amounts.customerPlatformFee,
    platformFeeTax: amounts.customerPlatformFeeTax,
    discount: amounts.quoteDiscount,
    walletDiscount: amounts.quoteWallet,
    taxPayable: Number(quote.summary?.taxPayableAmount ?? quote.quote?.taxPayableAmount ?? 0),
  }) : new Map();
  // Item shipping is an exact server charge, never an allocated seller total.
  for (const item of paymentItems) {
    const share = shares.get(String(item.id));
    if (share) {
      share.shippingLines = getProductShippingLines(shippingLines, item);
      share.shipping = share.shippingLines.reduce((sum, line) => sum + Number(line.amount || 0), 0);
      share.amount = Math.round((share.amount + share.shipping) * 100) / 100;
    }
  }
  return { shares, shippingLines };
}
