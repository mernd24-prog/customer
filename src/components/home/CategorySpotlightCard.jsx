import { Link } from "react-router-dom";
import CUSTOMER_ROUTES from "../../constants/routes";
import { applyImageFallback, getImageFallbackSrc, getImageUrlFromValue } from "../../utils/ecommerce";

export default function CategorySpotlightCard({ category, maxSubcategories = 4 }) {
  const children = category.children.slice(0, Math.max(1, Math.min(4, maxSubcategories)));

  return (
    <article className="min-w-0 overflow-hidden rounded-lg border border-[#EAD8B5] bg-[#F5ECD5]">
      <Link
        to={CUSTOMER_ROUTES.category(category.routeKey)}
        className="flex min-h-[60px] items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-[#EFE1BE] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#3E4093]"
      >
        <h3 className="min-w-0 text-[13px] font-bold leading-5 text-[#303030] sm:text-sm">
          {category.displayName}
        </h3>
        <span className="shrink-0 rounded-full border border-[#CE9F2D]/60 bg-white px-2.5 py-1 text-[10px] font-medium leading-none text-[#A97810]">
          View all
        </span>
      </Link>

      <div className="grid aspect-[4/3] grid-cols-2 grid-rows-2 gap-px overflow-hidden bg-[#EAD8B5]">
        {children.map((child, index) => {
          const image =
            getImageUrlFromValue(child.imageUrl) ||
            getImageUrlFromValue(child.image) ||
            getImageUrlFromValue(child.bannerUrl) ||
            getImageUrlFromValue(child.thumbnailUrl) ||
            getImageUrlFromValue(child.thumbnail) ||
            getImageUrlFromValue(child.coverImage) ||
            getImageFallbackSrc(child.displayName, "category");
          const spanClass = children.length === 1
            ? "col-span-2 row-span-2"
            : children.length === 2
              ? "row-span-2"
              : children.length === 3 && index === 2
                ? "col-span-2"
                : "";

          return (
            <Link
              key={child.routeKey}
              to={CUSTOMER_ROUTES.category(child.routeKey)}
              className={`group/tile relative min-h-0 min-w-0 overflow-hidden bg-[#F6F3EB] focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#3E4093] ${spanClass}`}
            >
              <img
                src={image}
                alt=""
                width="320"
                height="240"
                loading="lazy"
                decoding="async"
                onError={(event) => applyImageFallback(event, child.displayName, "category")}
                className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover/tile:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
              <span className="absolute bottom-2 left-2 right-2 flex">
                <span className="max-w-full truncate rounded-full border border-white/50 bg-black/30 px-2.5 py-1 text-xs font-medium leading-none text-white backdrop-blur-sm">
                  {child.displayName}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </article>
  );
}
