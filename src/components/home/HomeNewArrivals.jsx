import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SectionContainer from "../ui/SectionContainer";
import Rating from "../../modules/products/components/Rating";
import Price from "../../modules/products/components/Price";
import { apiRequest } from "../../api/client";
import { PRODUCT_API_ENDPOINTS } from "../../modules/products/routes/apiRoutes";
import { buildNewArrivalGroups } from "../../utils/pages/newArrivalGroups";
import {
  applyImageFallback,
  getProductId,
  getProductImage,
  getProductListFromResponse,
  getProductMrp,
  getProductPrice,
  getProductPublicPath,
  getProductRatingValue,
  getProductReviewCount,
  getProductTitle,
} from "../../utils/ecommerce";

function ArrivalProduct({ product }) {
  const title = getProductTitle(product);
  const rating = Math.max(0, Math.min(5, Number(getProductRatingValue(product)) || 0));
  const reviews = Number(getProductReviewCount(product)) || 0;

  return (
    <Link
      to={getProductPublicPath(product)}
      className="flex min-h-24 items-center gap-3 p-3 sm:p-3.5 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#3E4093]"
    >
      <img
        src={getProductImage(product)}
        alt=""
        width="64"
        height="64"
        loading="lazy"
        decoding="async"
        onError={(event) => applyImageFallback(event, title)}
        className="h-16 w-16 shrink-0 rounded-md bg-slate-100 object-cover"
      />
      <div className="min-w-0">
        <h4 className="line-clamp-2 text-sm font-medium leading-5 text-[#171A3A]" title={title}>{title}</h4>
        <Price
          price={getProductPrice(product)}
          oldPrice={getProductMrp(product)}
          currency={product.currency}
          className="mt-1.5 flex-wrap gap-x-1.5"
          priceClassName="!text-sm sm:!text-base !font-bold !text-[#1B1D60]"
          oldPriceClassName="!text-xs sm:!text-sm !text-slate-400"
        />
        <Rating value={rating} count={reviews || undefined} className="mt-2 flex-wrap" />
      </div>
    </Link>
  );
}

export default function HomeNewArrivals({ products = [], categories = [], loading = false }) {
  const [latestProducts, setLatestProducts] = useState([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest({
      method: "get",
      url: PRODUCT_API_ENDPOINTS.discover,
      params: { sort: "newest", page: 1, view: "cards", limit: 48 },
    }).then((result) => {
      if (active) setLatestProducts(getProductListFromResponse(result));
    }).catch(() => {}).finally(() => {
      if (active) setFetching(false);
    });
    return () => { active = false; };
  }, []);

  const pool = latestProducts.length ? latestProducts : products;
  const groups = useMemo(() => buildNewArrivalGroups(pool, categories), [pool, categories]);
  const isLoading = (loading || fetching) && !groups.length;
  const displayCollections = isLoading
    ? Array.from({ length: 3 }, (_, index) => ({ key: `loading-${index}`, items: [] }))
    : groups;

  if (!displayCollections.length) return null;

  return (
    <SectionContainer
      title="New Arrivals"
      subtitle="Explore the latest products by category"
      actionLabel="View Shop"
      actionHref="/products?sort=newest"
      actionStyle="icon"
      mobileActionStyle="button"
      mobileActionFullWidth
      className="my-6 sm:my-8"
      disablePadding
    >
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3 xl:gap-6">
        {displayCollections?.map((collection) => {
          const items = collection.items;
          return (
            <article key={collection.key} className="min-w-0 overflow-hidden rounded-lg border border-[#CE9F2D]/60 bg-white">
              {isLoading ? (
                <div className="flex min-h-[88px] items-center justify-between gap-3 bg-[#1B1D60] px-3.5 py-3 motion-safe:animate-pulse" aria-hidden="true">
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="h-5 w-32 rounded bg-white/20" />
                    <div className="h-4 w-10 shrink-0 rounded-full bg-white/20" />
                  </div>
                  <div className="h-4 w-12 shrink-0 rounded bg-white/20" />
                </div>
              ) : (
              <Link to={collection.href} className="flex min-h-[88px] items-center justify-between gap-3 bg-[#1B1D60] px-3.5 py-3 text-white hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#CE9F2D]">
                <div className="flex min-w-0 items-center gap-2">
                  <h3 className="min-w-0 truncate text-[13px] font-bold leading-5 text-white sm:text-sm">{collection.title}</h3>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#CE9F2D] px-2.5 py-1 text-[10px] font-medium leading-none text-white"><span aria-hidden="true">✦</span>New</span>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-xs font-medium leading-4 text-white transition-colors hover:text-[#CE9F2D]">See all <ArrowRight size={12} aria-hidden="true" /></span>
              </Link>
              )}
              <div className="divide-y divide-[#EAD8B5]" aria-busy={isLoading}>
                {isLoading ? Array.from({ length: 2 }, (_, index) => (
                  <div key={index} className="flex h-24 items-center gap-3 p-3 sm:p-3.5 motion-safe:animate-pulse" aria-hidden="true">
                    <div className="h-16 w-16 rounded-md bg-slate-100" />
                    <div className="flex-1 space-y-2"><div className="h-3 w-4/5 rounded bg-slate-100" /><div className="h-3 w-1/2 rounded bg-slate-100" /></div>
                  </div>
                )) : items.map((product) => <ArrivalProduct key={getProductId(product)} product={product} />)}
              </div>
            </article>
          );
        })}
      </div>
    </SectionContainer>
  );
}
