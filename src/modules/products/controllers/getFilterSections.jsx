import React from "react";
import {
  CheckboxListFilter,
  OptionFilter,
  PriceRangeFilter,
  RatingFilter,
} from "../components/ProductFilterSidebar";
import {
  parseMultiValue,
  serializeMultiValue,
} from "../../../utils/filterUtils";

const packSizeValueInGrams = (value) => {
  const match = String(value || "").match(/([0-9]+(?:\.[0-9]+)?)\s*(kg|kgs|kilograms?|g|grams?)?/i);
  if (!match) return null;
  const amount = Number(match[1]);
  const unit = String(match[2] || "g").toLowerCase();
  if (!Number.isFinite(amount)) return null;
  return unit.startsWith("k") ? amount * 1000 : amount;
};

const sortPackSizeOptions = (options = []) =>
  [...options].sort((left, right) => {
    const leftValue = packSizeValueInGrams(left.label || left.value);
    const rightValue = packSizeValueInGrams(right.label || right.value);
    if (leftValue == null && rightValue == null) {
      return String(left.label || left.value).localeCompare(
        String(right.label || right.value),
        undefined,
        { numeric: true, sensitivity: "base" },
      );
    }
    if (leftValue == null) return 1;
    if (rightValue == null) return -1;
    return leftValue - rightValue;
  });

export function getFilterSections({
  categoryOptions = [],
  brandOptions = [],
  collectionOptions = [],
  tagOptions = [],
  productFacets = {},
  attributeFacets = [],
  availabilityCounts = {},
  absolutePriceLimits = { min: 0, max: 0 },
  effectiveRatingCounts = {},
  searchParams,
  updateParam,
  updateParams,
  handlePriceChange,
}) {
  const selectedBrands = parseMultiValue(searchParams.get("brand"));
  const selectedRatings = parseMultiValue(searchParams.get("rating"));
  const rawRatingFacet = productFacets?.ratings || productFacets?.rating;
  const facetRatingCounts = Array.isArray(rawRatingFacet)
    ? rawRatingFacet.reduce((counts, option) => {
        const value = option.value ?? option.rating ?? option.stars ?? option.key;
        if (value != null) counts[String(value)] = Number(option.count ?? option.doc_count ?? 0);
        return counts;
      }, {})
    : rawRatingFacet && typeof rawRatingFacet === "object"
      ? rawRatingFacet
      : {};
  const hasFacetRatingCounts = Object.values(facetRatingCounts).some(
    (count) => Number(count) > 0,
  );
  const ratingCounts = hasFacetRatingCounts
    ? facetRatingCounts
    : effectiveRatingCounts;
  const brandGroups = new Map();
  for (const option of brandOptions) {
    const key = String(option.label || option.name || option.value).trim().toLowerCase();
    const group = brandGroups.get(key) || [];
    group.push(option);
    brandGroups.set(key, group);
  }
  const brandRows = Array.from(brandGroups.values(), (group) => {
    const selected = selectedBrands.filter((value) =>
      group.some((option) => String(option.value) === value),
    );
    const representative = group.find((option) => String(option.value) === selected[0]) || group[0];
    return {
      option: group.length === 1 ? representative : {
        ...representative,
        count: group.reduce((total, item) => total + (Number(item.count ?? item.doc_count) || 0), 0),
      },
      selected,
    };
  });

  return [
    categoryOptions.length > 0 && {
      key: "category",
      title: "Category",
      content: (
        <OptionFilter
          name="category"
          options={categoryOptions}
          selected={parseMultiValue(searchParams.get("category"))}
          multiple
          onChange={(values) =>
            updateParam("category", serializeMultiValue(values))
          }
        />
      ),
    },
    brandOptions.length > 0 && {
      key: "brand",
      title: "Brand",
      content: (
        <OptionFilter
          name="brand"
          options={brandRows.length === brandOptions.length ? brandOptions : brandRows.map(({ option }) => option)}
          selected={selectedBrands}
          multiple
          onChange={(values) => {
            const removedAliases = new Set(brandRows.flatMap(({ option, selected }) =>
              selected.length && !values.includes(String(option.value)) ? selected : [],
            ));
            updateParam("brand", serializeMultiValue(values.filter((value) => !removedAliases.has(value))));
          }}
        />
      ),
    },
    collectionOptions.length > 0 && {
      key: "collectionIds",
      title: "Collections",
      content: (
        <OptionFilter
          name="collectionIds"
          options={collectionOptions}
          selected={parseMultiValue(searchParams.get("collectionIds"))}
          multiple
          onChange={(values) =>
            updateParam("collectionIds", serializeMultiValue(values))
          }
        />
      ),
    },
    tagOptions.length > 0 && {
      key: "tags",
      title: "Tags",
      content: (
        <OptionFilter
          name="tags"
          options={tagOptions}
          selected={parseMultiValue(searchParams.get("tags"))}
          multiple
          onChange={(values) =>
            updateParam("tags", serializeMultiValue(values))
          }
        />
      ),
    },
    Object.values(productFacets.merchandising || {}).some(
      (count) => Number(count) > 0,
    ) && {
      key: "merchandising",
      title: "Discover",
      content: (
        <CheckboxListFilter
          name="merchandising"
          options={[
            {
              value: "featured",
              label: "Featured",
              count: productFacets.merchandising?.featured,
            },
            {
              value: "bestSeller",
              label: "Best Seller",
              count: productFacets.merchandising?.bestSeller,
            },
            {
              value: "newArrival",
              label: "New Arrival",
              count: productFacets.merchandising?.newArrival,
            },
          ].filter((option) => Number(option.count || 0) > 0)}
          selected={["featured", "bestSeller", "newArrival"].filter(
            (value) => searchParams.get(value) === "true",
          )}
          onChange={(values) => {
            const selectedValues = new Set(values);
            updateParams([
              ["featured", selectedValues.has("featured") ? "true" : undefined],
              [
                "bestSeller",
                selectedValues.has("bestSeller") ? "true" : undefined,
              ],
              [
                "newArrival",
                selectedValues.has("newArrival") ? "true" : undefined,
              ],
            ]);
          }}
        />
      ),
    },
    absolutePriceLimits.min != null &&
      absolutePriceLimits.max != null &&
      absolutePriceLimits.max > 0 &&
      absolutePriceLimits.min < absolutePriceLimits.max && {
        key: "price",
        title: "Price",
        content: (
          <PriceRangeFilter
            min={searchParams.get("minPrice")}
            max={searchParams.get("maxPrice")}
            minLimit={absolutePriceLimits.min}
            maxLimit={absolutePriceLimits.max}
            onChange={handlePriceChange}
          />
        ),
      },
    Object.values(ratingCounts).some((count) => Number(count) > 0) && {
      key: "rating",
      title: "Rating",
      content: (
        <RatingFilter
          selected={selectedRatings}
          multiple
          counts={ratingCounts}
          onChange={(values) =>
            updateParam("rating", serializeMultiValue(values))
          }
        />
      ),
    },
    ...attributeFacets.map((attribute) => {
      const isPackSize = /pack\s*size|weight|volume/i.test(
        `${attribute.key} ${attribute.label}`,
      );
      const values = isPackSize
        ? sortPackSizeOptions(attribute.values)
        : attribute.values;
      return {
        key: `attr_${attribute.key}`,
        title: attribute.label,
        content: (
          <OptionFilter
            name={`attr_${attribute.key}`}
            options={values}
            selected={parseMultiValue(searchParams.get(`attr_${attribute.key}`))}
            multiple
            onChange={(selectedValues) =>
              updateParam(`attr_${attribute.key}`, serializeMultiValue(selectedValues))
            }
          />
        ),
      };
    }),

    availabilityCounts.inStock > 0 || availabilityCounts.outOfStock > 0
      ? {
          key: "inStock",
          title: "Availability",
          content: (
            <CheckboxListFilter
              name="availability"
              options={[
                {
                  value: "inStock",
                  label: "In Stock",
                  count: availabilityCounts.inStock,
                },
                {
                  value: "outOfStock",
                  label: "Out of Stock",
                  count: availabilityCounts.outOfStock,
                },
              ].filter((option) => Number(option.count || 0) > 0)}
              selected={["inStock", "outOfStock"].filter(
                (value) => searchParams.get(value) === "true",
              )}
              onChange={(values) => {
                const selectedValues = new Set(values);
                updateParams([
                  [
                    "inStock",
                    selectedValues.has("inStock") ? "true" : undefined,
                  ],
                  [
                    "outOfStock",
                    selectedValues.has("outOfStock") ? "true" : undefined,
                  ],
                ]);
              }}
            />
          ),
        }
      : false,
  ].filter(Boolean);
}
