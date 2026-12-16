export function getCartItemIssue(item = {}) {
  const product = item._resolvedProduct || item._raw?.productId || {};
  const status = String(product.status || '').toLowerCase();
  if (product.isActive === false || product.active === false || product.isDeleted === true ||
      ['inactive', 'disabled', 'deleted', 'draft', 'rejected', 'blocked', 'archived'].includes(status)) return 'Product unavailable';
  const variantKey = item.variantId || item.variantSku;
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const variant = variantKey ? variants.find(value =>
    (item.variantId && String(value._id || value.id || '') === String(item.variantId)) ||
    (item.variantSku && String(value.sku || '') === String(item.variantSku))) : null;
  if ((product.hasVariants || variants.length) && !variant) return 'Selected variant unavailable';
  if (variant?.status && variant.status !== 'active') return 'Selected variant unavailable';
  const quantity = Math.max(Number(item.quantity) || 1, 1);
  const stock = item.stock == null ? null : Number(item.stock);
  if (Number.isFinite(stock) && stock <= 0) return 'Out of stock';
  if (Number.isFinite(stock) && quantity > stock) return `Only ${stock} ${stock === 1 ? 'unit' : 'units'} available`;
  if (Number.isFinite(Number(item.maxQuantity)) && item.maxQuantity != null && quantity > Number(item.maxQuantity)) return `Maximum ${item.maxQuantity} units per order`;
  return '';
}
