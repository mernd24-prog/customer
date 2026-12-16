// Shared interpretation of the existing server pricing response.
export function getQuotePricing(quote, { subtotal = 0, total = 0 } = {}) {
  const quoteSummary = quote?.summary || {};
  const quoteAmounts = quote?.quote || {};
  const quotedSubtotal = Number(
    quoteSummary.itemAmount ?? quoteAmounts.subtotalAmount ?? subtotal,
  );
  const quoteSubtotal =
    quotedSubtotal > 0 || subtotal <= 0 ? quotedSubtotal : subtotal;
  const quoteDiscount = Number(
    quoteSummary.discountAmount ?? quoteAmounts.discountAmount ?? 0,
  );
  const quoteWallet = Number(
    quoteSummary.walletDiscountAmount ?? quoteAmounts.walletAppliedAmount ?? 0,
  );
  const quoteCouponDiscount = Number(
    quoteSummary.couponDiscountAmount ??
      quoteSummary.coupon_discount_amount ??
      quoteAmounts.couponDiscountAmount ??
      quoteAmounts.coupon_discount_amount ??
      0,
  );

  const customerSpecificPlatformFee = Number(
    quoteSummary.customerPlatformFeeAmount ??
      quoteAmounts.customerPlatformFeeAmount ??
      0,
  );
  const quotedPlatformFee = Number(
    quoteSummary.platformFeeAmount ??
      quoteSummary.platform_fee_amount ??
      quoteAmounts.platformFeeAmount ??
      quoteAmounts.platform_fee_amount ??
      0,
  );
  const customerPlatformFee =
    customerSpecificPlatformFee > 0
      ? customerSpecificPlatformFee
      : quotedPlatformFee;
  const customerPlatformFeeTax = Number(
    quoteSummary.customerPlatformFeeTaxAmount ??
      quoteAmounts.customerPlatformFeeTaxAmount ??
      0,
  );
  const hasQuoteShipping =
    quoteSummary.deliveryChargeAmount !== undefined ||
    quoteSummary.shippingFeeAmount !== undefined ||
    quoteAmounts.deliveryChargeAmount !== undefined ||
    quoteAmounts.shippingFeeAmount !== undefined;
  // Only the server quote reflects the seller's actual delivery-charge
  // settings; the client-side `shipping` estimate is derived from the
  // product's own (often stale/unrelated) shipping metadata and must never
  // be shown as if it were the real charge.
  const quoteShipping = hasQuoteShipping
    ? Number(
        quoteSummary.deliveryChargeAmount ??
          quoteSummary.shippingFeeAmount ??
          quoteAmounts.deliveryChargeAmount ??
          quoteAmounts.shippingFeeAmount,
      )
    : 0;
  const quotedPayable = Number(
    quoteSummary.customerPayableAmount ?? quoteAmounts.payableAmount ?? total,
  );
  return { quoteSubtotal, quoteDiscount, quoteWallet, quoteCouponDiscount, customerPlatformFee, customerPlatformFeeTax, hasQuoteShipping, quoteShipping, quotedPayable };
}

export function getCartQuotePricing(quote) {
  const pricing = getQuotePricing(quote);
  // Cart estimates must never substitute seller commission for a zero or
  // missing customer fee. Keep existing checkout response handling unchanged.
  return {
    ...pricing,
    customerPlatformFee: Number(quote?.summary?.customerPlatformFeeAmount ?? quote?.quote?.customerPlatformFeeAmount ?? 0),
  };
}
