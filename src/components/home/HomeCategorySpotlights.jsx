import { useMemo } from "react";
import SectionContainer from "../ui/SectionContainer";
import CategorySpotlightCard from "./CategorySpotlightCard";
import { buildHomeCategoryGroups } from "../../utils/pages/homeCategoryGroups";

export default function HomeCategorySpotlights({
  categories = [],
  title = "",
  maxCategories = 4,
  maxSubcategories = 4,
  className = "my-6 sm:my-8",
}) {
  const groups = useMemo(
    () => buildHomeCategoryGroups(categories, maxCategories),
    [categories, maxCategories],
  );

  if (!groups.length) return null;

  return (
    <SectionContainer title={title} className={className} disablePadding>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4 xl:gap-6">
        {groups.map((category) => (
          <CategorySpotlightCard
            key={category.routeKey}
            category={category}
            maxSubcategories={maxSubcategories}
          />
        ))}
      </div>
    </SectionContainer>
  );
}
