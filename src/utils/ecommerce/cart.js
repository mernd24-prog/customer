import {
  CHECKOUT_CART_ITEM_IDS_STORAGE_KEY,
  GUEST_CART_STORAGE_KEY,
  SAVED_FOR_LATER_STORAGE_KEY,
  SELECTED_CHECKOUT_STORAGE_KEY,
} from "../../constants";
import {
  getAvailableStock,
  getImageFallbackSrc,
  getProductAvailableStock,
  getProductId,
  getProductImage,
  getProductMrp,
  getProductPrice,
  getProductTitle,
  getProductBrandName,
  getVariantPrice,
} from "./product";

export function normalizeId(value) {
  return getProductId(value);
}

const MONGO_OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function normalizeObjectId(value) {
  if (value && typeof value === "object") {
    value = value._id || value.id || value;
  }
  const text = String(value || "").trim();
  return MONGO_OBJECT_ID_PATTERN.test(text) ? text : "";
}

function getWritableProductId(value) {
    if (!value) return "";
  if (typeof value !== "object") return normalizeObjectId(value);

  const nestedProduct = value.productId || value.product;
  if (nestedProduct && nestedProduct !== value) {
    const resolvedNested = getWritableProductId(nestedProduct);
    if (resolvedNested) return resolvedNested;
  }

  const directId = normalizeObjectId(value._id || value.id || value.productId);
  if (directId) return directId;

  return "";
}

export function normalizeWishlistItem(value) {
  const item =
    typeof value === "object" && value !== null ? value : { productId: value };
  const wishlistEntry =
    item.wishlistEntry || item.wishlist || item.entry || item.productEntry || {};

  const productRef =
    wishlistEntry.productId ||
    item.productId ||
    item.product ||
    wishlistEntry.product ||
    item;
  const productId = getWritableProductId(productRef);

  const savedVariantId = normalizeObjectId(
    wishlistEntry.variantId || item.variantId || "",
  );
  const savedVariantSku = wishlistEntry.variantSku || item.variantSku || "";
  const savedVariantTitle =
    wishlistEntry.variantTitle || item.variantTitle || "";

  const candidateVariant =
    item.selectedVariant ||
    item.variant ||
    wishlistEntry.selectedVariant ||
    wishlistEntry.variant ||
    null;

  const matchingVariant =
    candidateVariant &&
    (String(candidateVariant?._id || candidateVariant?.id || "") ===
      String(savedVariantId) ||
      candidateVariant?.sku === savedVariantSku)
      ? candidateVariant
      : null;

  const variant =
    matchingVariant ||
    candidateVariant ||
    getDefaultVariant(item) ||
    getDefaultVariant(wishlistEntry) ||
    null;
  const variantId =
    savedVariantId || normalizeObjectId(variant?._id || variant?.id);
  const variantSku = savedVariantSku || variant?.sku || "";

  return {
    productId,
    variantId,
    variantSku,
    variantTitle: savedVariantTitle || variant?.title || "",
    attributes:
      item.attributes ||
      wishlistEntry.attributes ||
      variant?.attributes ||
      {},
  };
}

export function wishlistItemKey(value) {
  const item = normalizeWishlistItem(value);
  return [item.productId, item.variantId || item.variantSku || ""].join(":");
}

function cartItemProductId(item) {
  return getWritableProductId(item?.productId || item?.product || item);
}

function cartItemKey(item) {
  return [
    cartItemProductId(item),
    item?.variantId || item?.variantSku || "",
  ].join(":");
}

function getDefaultVariant(product) {
  if (!Array.isArray(product?.variants) || product.variants.length === 0) {
    return null;
  }
  const activeVariants = product.variants.filter(
    (variant) => variant?.status !== "inactive" && variant?.status !== "out_of_stock",
  );
  const inStockVariants = activeVariants.filter(
    (variant) => (getAvailableStock(variant) ?? 0) > 0,
  );
  const lowestPricedVariant = (items = []) =>
    [...items].sort(
      (left, right) =>
        (getVariantPrice(left) ?? Number.POSITIVE_INFINITY) -
        (getVariantPrice(right) ?? Number.POSITIVE_INFINITY),
    )[0];

  return (
    inStockVariants.find((variant) => variant.isDefault) ||
    lowestPricedVariant(inStockVariants) ||
    activeVariants.find((variant) => variant.isDefault) ||
    activeVariants[0] ||
    product.variants[0]
  );
}

function normalizeCartItemForWrite(item) {
  const productObj =
    item?.productId && typeof item.productId === "object"
      ? item.productId
      : item?.product;
  const productId = cartItemProductId(item);
  const image =
    item?.image ||
    item?.imageUrl ||
    getProductImage(productObj) ||
    (typeof item?.productId === "object"
      ? getProductImage(item.productId)
      : "");
  const title =
    item?.title ||
    getProductTitle(productObj) ||
    (typeof item?.productId === "object"
      ? getProductTitle(item.productId)
      : "");
  return {
    ...item,
    productId,
    // Existing legacy product-level lines must remain product-level. Inferring
    // today's default variant here changes their identity on every cart write.
    variantId: normalizeObjectId(item?.variantId),
    variantSku: item?.variantSku || "",
    variantTitle: item?.variantTitle || "",
    attributes: item?.attributes || {},
    quantity: Number(item?.quantity) > 0 ? Number(item.quantity) : 1,
    price:
      getProductPrice(item) ??
      getProductPrice(productObj) ??
      0,
    image,
    title,
  };
}

function mergeCartItems(items = []) {
  const byKey = new Map();

  items
    .map(normalizeCartItemForWrite)
    .filter((item) => Boolean(item.productId))
    .forEach((item) => {
      const key = cartItemKey(item);
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, item);
        return;
      }

      byKey.set(key, {
        ...existing,
        ...item,
        quantity: Number(existing.quantity || 0) + Number(item.quantity || 0),
        price: item.price ?? existing.price,
        image: item.image || existing.image,
        title: item.title || existing.title,
      });
    });

  return [...byKey.values()].map((item) => ({
    ...item,
    quantity: Math.min(Number(item.quantity) > 0 ? Number(item.quantity) : 1, 10),
  }));
}

export function normalizeCartPayloadForWrite(cart = {}) {
  const items = mergeCartItems(cart?.items || []);
  const uniqueWishlistItems = new Map();
  (cart?.wishlist || []).forEach((value) => {
    const item = normalizeWishlistItem(value);
    if (item.productId) uniqueWishlistItems.set(wishlistItemKey(item), item);
  });
  const wishlist = [...uniqueWishlistItems.values()];
  return { items, wishlist };
}

export function buildCartItem(product, quantity = 1) {
  const variant = product?.selectedVariant || getDefaultVariant(product);
  const image =
    getProductImage(
      product?.selectedVariant
        ? { ...product, selectedVariant: variant }
        : product,
    ) || getProductImage(product);
  const title = getProductTitle(product);
  return {
    productId: getWritableProductId(product),
    variantId: normalizeObjectId(variant?._id || variant?.id),
    variantSku: variant?.sku || "",
    variantTitle: variant?.title || "",
    attributes: variant?.attributes || {},
    quantity: Math.min(quantity, 10),
    price: getProductPrice(product) ?? getVariantPrice(variant),
    mrp: getProductMrp(product),
    deal: product?.deal || null,
    image,
    title,
  };
}

export function addProductToCartPayload(cart, product, quantity = 1) {
  const nextItem = buildCartItem(product, quantity);
  const key = cartItemKey(nextItem);
  const existing = mergeCartItems(cart?.items || []);

  const items = existing.some((item) => cartItemKey(item) === key)
    ? existing.map((item) =>
        cartItemKey(item) === key
          ? { ...item, quantity: Math.min(item.quantity + quantity, 10) }
          : item,
      )
    : [nextItem, ...existing];

  return normalizeCartPayloadForWrite({
    wishlist: cart?.wishlist || [],
    items,
  });
}
export function wishlistPayload(cart, product, remove = false, includeItems = true) {
  const entry = normalizeWishlistItem(product);
  const key = wishlistItemKey(entry);
  const current = (cart?.wishlist || [])
    .map(normalizeWishlistItem)
    .filter((item) => item.productId);

  const nextWishlist =
    remove || !entry.productId
      ? current.filter((item) => wishlistItemKey(item) !== key)
      : [entry, ...current.filter((item) => wishlistItemKey(item) !== key)];

  return {
    ...(includeItems
      ? { items: mergeCartItems(cart?.items || []) }
      : {}),
    wishlist: nextWishlist,
  };
}

export function normalizeCartItemId(value) {
  if (!value) return "";

  if (typeof value === "string") {
    const [rawProductId, ...variantParts] = value.split(":");
    const productId = normalizeId(rawProductId);
    const variantId = normalizeId(variantParts.join(":"));
    return [productId, variantId].filter(Boolean).join(":");
  }

  if (typeof value === "object") {
    const productId = normalizeId(
      value.productId ||
        value.product ||
        value._raw?.productId ||
        value.id ||
        value,
    );
    const variantId = normalizeId(
      value.variantId ||
        value.variantSku ||
        value._raw?.variantId ||
        value._raw?.variantSku ||
        "",
    );
    return [productId, variantId].filter(Boolean).join(":");
  }

  return normalizeId(value);
}

export function normalizeCartItemIds(values = []) {
  return Array.from(
    new Set(values.map((value) => normalizeCartItemId(value)).filter(Boolean)),
  );
}

function getNumericValue(...values) {
  const value = values.find(
    (entry) => entry !== undefined && entry !== null && entry !== "",
  );
  if (value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function getCartItemStock(item = {}, product = {}) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const matchingVariant = variants.find(
    (variant) =>
      String(variant?._id || variant?.id || "") ===
        String(item.variantId || "") ||
      String(variant?.sku || "") === String(item.variantSku || ""),
  );

  return getNumericValue(
    getAvailableStock(matchingVariant),
    getProductAvailableStock(product),
    getAvailableStock(item.variant),
    item.availableStock,
    item.stock,
  );
}

export function cartLineKey(item) {
  const product =
    item.productId && typeof item.productId === "object"
      ? item.productId
      : item.product;
  const productId = normalizeId(item.productId || item.product);
  const defaultVariant =
    !item.variantId && !item.variantSku && Array.isArray(product?.variants)
      ? getDefaultVariant(product)
      : null;
  return normalizeCartItemId({
    productId,
    variantId:
      item.variantId || defaultVariant?._id || defaultVariant?.id || "",
    variantSku: item.variantSku || defaultVariant?.sku || "",
  });
}

export function mergeDisplayCartItems(items = []) {
  const byKey = new Map();

  items.forEach((item) => {
    const key = cartLineKey(item);
    if (!key) return;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      return;
    }

    byKey.set(key, {
      ...existing,
      ...item,
      productId:
        typeof existing.productId === "object"
          ? existing.productId
          : item.productId,
      image: existing.image || item.image,
      title: existing.title || item.title,
      quantity: Number(existing.quantity || 0) + Number(item.quantity || 0),
    });
  });

  return [...byKey.values()];
}

export function buildSavedProductView(wishlistProduct, resolvedProduct) {
  const product =
    resolvedProduct ||
    (typeof wishlistProduct === "object" ? wishlistProduct : null);
  const id = getProductId(product || wishlistProduct);
  const title = product
    ? getProductTitle(product, "Saved product")
    : "Saved product";
  const image = product ? getProductImage(product) : "";

  return {
    id,
    title,
    image: image || getImageFallbackSrc(title, "saved"),
    price: product?.price ?? product?.sellingPrice ?? product?.salePrice,
    brand:
      getProductBrandName(product) || product?.seller?.name || "",
    productForCart: product || wishlistProduct,
  };
}

export function readSavedForLaterItems() {
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(SAVED_FOR_LATER_STORAGE_KEY) || "[]",
    );
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeSavedForLaterItems(items) {
  window.localStorage.setItem(
    SAVED_FOR_LATER_STORAGE_KEY,
    JSON.stringify(items),
  );
}

export function readSelectedCheckoutItemIds() {
  try {
    const storedValue = window.sessionStorage.getItem(
      SELECTED_CHECKOUT_STORAGE_KEY,
    );
    if (storedValue === null) return null;
    const parsed = JSON.parse(storedValue);
    return Array.isArray(parsed) ? normalizeCartItemIds(parsed) : null;
  } catch {
    return null;
  }
}

export function writeSelectedCheckoutItemIds(itemIds) {
  window.sessionStorage.setItem(
    SELECTED_CHECKOUT_STORAGE_KEY,
    JSON.stringify(itemIds),
  );
}

export function readCheckoutCartItemIds() {
  try {
    const parsed = JSON.parse(
      window.sessionStorage.getItem(CHECKOUT_CART_ITEM_IDS_STORAGE_KEY) || "[]",
    );
    return Array.isArray(parsed) ? normalizeCartItemIds(parsed) : [];
  } catch {
    return [];
  }
}

export function writeCheckoutCartItemIds(itemIds) {
  window.sessionStorage.setItem(
    CHECKOUT_CART_ITEM_IDS_STORAGE_KEY,
    JSON.stringify(itemIds),
  );
}

export function readGuestCart() {
  try {
    const stored = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!stored) return { items: [], wishlist: [] };
    const parsed = JSON.parse(stored);
    return {
      items: Array.isArray(parsed?.items) ? parsed.items : [],
      wishlist: Array.isArray(parsed?.wishlist) ? parsed.wishlist : [],
    };
  } catch {
    return { items: [], wishlist: [] };
  }
}

export function writeGuestCart(cart = {}) {
  try {
    const payload = normalizeCartPayloadForWrite(cart);
    window.localStorage.setItem(
      GUEST_CART_STORAGE_KEY,
      JSON.stringify(payload),
    );
    return payload;
  } catch {
    return cart;
  }
}

export function clearGuestCart() {
  try {
    window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {}
}

export async function syncGuestCartWithServer(
  dispatch,
  { fetchCartAction, updateCartAction },
) {
  const guestCart = readGuestCart();
  const hasGuestItems =
    Array.isArray(guestCart?.items) && guestCart.items.length > 0;
  const hasGuestWishlist =
    Array.isArray(guestCart?.wishlist) && guestCart.wishlist.length > 0;

  // A wishlist-only cart still contains user data that must be merged. The old
  // items-only check treated it as empty and deleted it during sign-in.
  if (!hasGuestItems && !hasGuestWishlist) {
    clearGuestCart();
    if (fetchCartAction) {
      await dispatch(fetchCartAction())
        .unwrap()
        .catch(() => null);
    }
    return;
  }

  try {
    let existingServerCart = {};
    if (fetchCartAction) {
      const serverRes = await dispatch(fetchCartAction())
        .unwrap()
        .catch(() => null);
      existingServerCart = serverRes?.data || serverRes || {};
    }

    const mergedItems = mergeCartItems([
      ...(existingServerCart.items || []),
      ...(guestCart.items || []),
    ]);

    const mergedPayload = {
      items: mergedItems,
      wishlist: Array.from(
        new Map(
          [
            ...(existingServerCart.wishlist || []).map(normalizeWishlistItem),
            ...(guestCart.wishlist || []).map(normalizeWishlistItem),
          ]
            .filter((item) => item.productId)
            .map((item) => [wishlistItemKey(item), item]),
        ).values(),
      ),
    };

    if (updateCartAction) {
      await dispatch(updateCartAction(mergedPayload)).unwrap();
    }
    clearGuestCart();
  } catch (err) {
    if (fetchCartAction) {
      await dispatch(fetchCartAction()).catch(() => {});
    }
  }
}
