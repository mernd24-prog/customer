
import { Link } from "react-router-dom";
import { Grid2X2 } from "lucide-react";
import CUSTOMER_ROUTES from "../../../constants/routes";
import { applyImageFallback } from "../../../utils/ecommerce";
import {
  getCategoryKey,
  getCategoryLabel,
  getCategoryImage,
  getCategoryCount,
} from "../../../utils/pages/categoryUtils";

export function SubCategoryStrip({ categories = [], loading }) {
  const visibleCategories = categories
    .map((category) => ({
      key: getCategoryKey(category),
      name: getCategoryLabel(category),
      image: getCategoryImage(category),
      count: getCategoryCount(category),
    }))
    .filter((category) => category.key && category.name);

  if (!loading && !visibleCategories.length) return null;

  return (
    <section className="bg-white">
      <div className="my-3 w-full overflow-x-auto [scrollbar-width:none] md:my-5 [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max gap-2 px-0 sm:gap-4 sm:px-0">
          {loading
            ? Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={`skeleton-${index}`}
                  className="w-14 shrink-0 text-center sm:w-[80px]"
                >
                  <div className="h-[60px] w-14 animate-pulse rounded-lg border-b-[3px] border-[#2F4384]/30 bg-[#F0F1FA] sm:h-[90px] sm:w-[80px] sm:rounded-[20px] sm:border-b-[6px]" />
                  <div className="mx-auto mt-1.5 h-3 w-3/4 animate-pulse rounded bg-gray-100 sm:mt-2" />
                </div>
              ))
            : visibleCategories.map((category) => (
                <Link
                  key={category.key}
                  to={CUSTOMER_ROUTES.category(category.key)}
                  className="group w-14 shrink-0 text-center sm:w-[80px]"
                >
                  <div className="relative flex h-[56px] w-14 items-center justify-center overflow-hidden rounded-lg border-b-[3px] border-[#d1b165] bg-[#F0F1FA] p-1 transition-colors duration-200 group-hover:bg-[#E7E9F8] sm:h-[85px] sm:w-[82px] sm:rounded-[15px] sm:border-b-[6px] sm:p-2">
                    {category.image ? (
                      <img
                        width="400"
                        height="400"
                        src={category.image}
                        alt={category.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain"
                        onError={(event) =>
                          applyImageFallback(event, category.name, "category")
                        }
                      />
                    ) : (
                      <>
                        <Grid2X2
                          size={26}
                          strokeWidth={1.7}
                          className="text-[#2F4384] sm:hidden"
                        />
                        <Grid2X2
                          size={36}
                          strokeWidth={1.7}
                          className="hidden text-[#2F4384] sm:block"
                        />
                      </>
                    )}
                  </div>

                  <p className="mt-1 line-clamp-2 min-h-6 text-[10px] font-semibold leading-3 text-[var(--customer-ink)] sm:mt-2 sm:min-h-[32px] sm:text-xs sm:leading-4">
                    {category.name}
                  </p>
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
}
