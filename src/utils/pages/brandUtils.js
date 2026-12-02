import { getImageUrlFromValue } from "../../utils/ecommerce/index.js";
import { brandToSlug } from "../ecommerce/brand.js";

export const isReferenceId = (value) => /^[a-f\d]{24}$/i.test(String(value || "").trim());

export function listFromPayload(payload) {
  const data = payload?.data ?? payload;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.list)) return data.list;
  if (Array.isArray(data?.brands)) return data.brands;
  if (Array.isArray(data?.results)) return data.results;
  if (data?.data) return listFromPayload(data.data);
  return [];
}

export function getBrandName(brand) {
  if (!brand) return "";
  const candidates = typeof brand === "string"
    ? [brand]
    : [brand.name, brand.brandName, brand.title, brand.label, brand.code];
  return (
    candidates
      .map((value) => String(value || "").trim())
      .find((value) => value && !isReferenceId(value)) || ""
  );
}


export function matchesBrandSearch(brand, searchText = "") {
  const rawQuery = String(searchText ?? "").trim();
  if (!rawQuery) return true;

  const query = rawQuery.toLowerCase();
  const searchableText = [
    getBrandName(brand),
    brand?.slug,
    brand?.code,
    brand?._id,
    brand?.brandId,
    brand?.brandName,
  ]
    .filter((value) => value !== undefined && value !== null && value !== "")
    .join(" ")
    .toLowerCase();

  return searchableText.includes(query);
}

export function filterBrandList(brands = [], searchText = "") {
  const normalizedList = Array.isArray(brands) ? brands : [];
  const query = String(searchText ?? "").trim();

  return normalizedList.filter((brand) => {
    const productCount = getBrandProductCount(brand);
    if (!Number.isFinite(productCount) || productCount < 1) return false;

    return matchesBrandSearch(brand, query);
  });
}

export function slugifyBrand(value = "") {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getBrandRouteKey(brand) {
  if (!brand) return "";
  if (typeof brand === "string") return brandToSlug(brand);
  // Use the same canonical name-based slug everywhere. Provider/API slugs
  // may encode punctuation differently (for example H&M -> h-m), while the
  // brand route and search resolver use H&M -> hm.
  return brandToSlug(getBrandName(brand)) || (isReferenceId(brand.code) ? "" : brand.code);
}

export function getBrandLogo(brand) {
  if (!brand || typeof brand === "string") return "";
  return (
    getImageUrlFromValue(brand.logo) ||
    getImageUrlFromValue(brand.logoUrl) ||
    getImageUrlFromValue(brand.imageUrl) ||
    ""
  );
}

export function getBrandProductCount(brand) {
  if (!brand || typeof brand === "string") return undefined;
  const count =
    brand.productCount ??
    brand.count ??
    brand.productsCount ??
    brand.product_count ??
    brand.products_count ??
    brand.counts?.products ??
    brand.meta?.productCount ??
    brand.totalProducts ??
    brand.total_products;
  return count !== undefined && count !== null ? Number(count) : undefined;
}
