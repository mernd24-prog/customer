// Only server-supplied charge lines are displayed; older quotes retain their total.
export function getShippingBreakdown(quote) {
  const breakup = quote?.deliveryChargeBreakup;
  if (breakup?.breakdownVersion !== 1) return [];
  return (breakup.sellers || []).flatMap((seller, index) =>
    (seller.chargeLines || []).map((line, lineIndex) => ({
      ...line, sellerId: seller.sellerId, organizationId: seller.organizationId,
      sellerLabel: `Seller ${index + 1}`, id: `${index}:${lineIndex}`,
    })),
  );
}

const matchesProduct = (reference, item) => String(reference.productId) === String(item.productId) &&
  (item.variantId ? String(reference.variantId) === String(item.variantId) : item.variantSku ? String(reference.variantSku) === String(item.variantSku) : !reference.variantId && !reference.variantSku);

export function getProductShippingLines(lines, item) {
  return lines.filter(line =>
    (line.type === 'product' && matchesProduct(line, item) ||
      line.type === 'profile' && line.items?.length === 1 && matchesProduct(line.items[0], item)) &&
    (!item.sellerId || String(line.sellerId) === String(item.sellerId)) &&
    (!item.organizationId || String(line.organizationId || '') === String(item.organizationId)));
}

export const getSharedShippingLines = lines => lines.filter(line =>
  line.type !== 'product' && !(line.type === 'profile' && line.items?.length === 1));
