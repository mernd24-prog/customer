import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getPublicDealProducts } from "../../../api/deals";
import {
  buildRatingCountMap,
  getAvailabilityCounts,
  sortProducts,
  getProductBrandName,
} from "../../../utils/ecommerce";
import {
  parseMultiValue,
  unwrapProducts,
  getPagination,
  getResponseFacets,
  getFacetList,
  normalizeFacetOption,
  formatCategoryOptionsForTree,
} from "../../../utils/filterUtils";
import { getFilterSections } from "../../../modules/products/controllers/getFilterSections";
import { useCatalogFilters } from "../../../modules/products/controllers/useCatalogFilters";
import { fetchCategories } from "../../../features/catalog/catalogSlice";

export default function useDealsPageController() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pageInfo, setPageInfo] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [firstLoadDone, setFirstLoadDone] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dealFacets, setDealFacets] = useState({});

  const sentinelRef = useRef(null);
  const requestSequenceRef = useRef(0);
  const activeAppendRef = useRef(false);

  const selectedBrands = useMemo(
    () => parseMultiValue(searchParams.get("brand")),
    [searchParams],
  );

  const selectedRatings = useMemo(
    () => parseMultiValue(searchParams.get("rating")),
    [searchParams],
  );

  const availabilityCounts = useMemo(
    () => getAvailabilityCounts(products, dealFacets),
    [dealFacets, products],
  );

  const ratingCounts = useMemo(() => buildRatingCountMap(products), [products]);

  const dealCategoryOptions = useMemo(
    () =>
      getFacetList(dealFacets, ["categories", "category"])
        .map(normalizeFacetOption)
        .filter(Boolean),
    [dealFacets],
  );

  const dealBrandOptions = useMemo(
    () =>
      getFacetList(dealFacets, ["brands", "brand"])
        .map(normalizeFacetOption)
        .filter(Boolean),
    [dealFacets],
  );

  const dealRatingCounts = useMemo(() => {
    const ratings = getFacetList(dealFacets, ["ratings", "rating"]);
    return ratings.reduce((counts, option) => {
      const value =
        option.value ?? option.rating ?? option.stars ?? option.key ?? "";
      if (value) counts[String(value)] = option.count ?? option.doc_count ?? 0;
      return counts;
    }, {});
  }, [dealFacets]);

  const globalCategories = useSelector((state) => state.catalog?.globalCategories);
  const globalBrands = useSelector((state) => state.catalog?.globalBrands);

  const catalogCategoryList = useMemo(
    () => (Array.isArray(globalCategories) ? globalCategories : []),
    [globalCategories],
  );

  useEffect(() => {
    if (!catalogCategoryList.length) dispatch(fetchCategories());
  }, [catalogCategoryList.length, dispatch]);

  const categoryOptions = useMemo(() => {
    return formatCategoryOptionsForTree(
      dealCategoryOptions.filter((option) => Number(option.count || 0) > 0),
      catalogCategoryList,
    );
  }, [catalogCategoryList, dealCategoryOptions]);

  const brandOptions = useMemo(() => {
    return dealBrandOptions.filter(
      (option) => Boolean(option?.label) && Number(option?.count || 0) > 0,
    );
  }, [dealBrandOptions]);

  const effectiveRatingCounts = Object.keys(dealRatingCounts).length
    ? dealRatingCounts
    : ratingCounts;

  const attributeFacets = useMemo(() => (dealFacets.attributes || [])
    .filter(attribute => attribute.variant === true)
    .map(attribute => ({ ...attribute, values: (attribute.values || []).filter(option => option.value && option.count > 0) }))
    .filter(attribute => attribute.values.length), [dealFacets.attributes]);

  const pageSize = Number(searchParams.get("limit") || 10);
  const currentPage = Number(pageInfo.page || 1);
  const totalPages = Number(pageInfo.totalPages || 1);

  const getParams = useCallback(
    (pageOverride) => ({
      ...Object.fromEntries([...searchParams.entries()].filter(([key]) => key.startsWith("attr_") || key.startsWith("attribute."))),
      page: pageOverride || 1,
      limit: pageSize,
      category: searchParams.get("category") || undefined,
      brand: searchParams.get("brand") || undefined,
      sort: searchParams.get("sort") || "ending_soon",
      minPrice: searchParams.get("minPrice") || undefined,
      maxPrice: searchParams.get("maxPrice") || undefined,
      rating: searchParams.get("rating") || undefined,
      inStock: searchParams.get("inStock") === "true" ? "true" : undefined,
      outOfStock:
        searchParams.get("outOfStock") === "true" ? "true" : undefined,
    }),
    [pageSize, searchParams],
  );

  const loadDeals = useCallback(
    async ({ page = 1, append = false } = {}) => {
      if (append && activeAppendRef.current) return;
      const sequence = append ? requestSequenceRef.current : ++requestSequenceRef.current;
      if (append) { activeAppendRef.current = true; setLoadingMore(true); }
      else { activeAppendRef.current = false; setLoadingMore(false); setLoading(true); }
      setError("");

      try {
        const params = getParams(page);
        const response = await getPublicDealProducts(params);
        if (sequence !== requestSequenceRef.current) return;
        const rawList = unwrapProducts(response);
        const responseFacets = getResponseFacets(response);
        const brandNameByReference = new Map();
        [...(Array.isArray(globalBrands) ? globalBrands : []), ...getFacetList(responseFacets, ["brands", "brand"])].forEach((brand) => {
          const name = brand?.name || brand?.brandName || brand?.title || brand?.label;
          if (!name || /^[a-f\d]{24}$/i.test(String(name).trim())) return;
          [brand?._id, brand?.id, brand?.value, brand?.brandId, brand?.brand_id, brand?.slug]
            .filter((reference) => reference != null && reference !== "")
            .forEach((reference) => brandNameByReference.set(String(reference), String(name).trim()));
        });
        const listWithBrands = rawList.map((product) => {
          if (getProductBrandName(product)) return product;
          const references = [
            product?.brandId,
            product?.brand_id,
            product?.brandRef,
            product?.brand,
            product?.metadata?.brandId,
            product?.metadata?.brand_id,
          ];
          const brandName = references
            .map((reference) => {
              if (reference && typeof reference === "object") {
                const directName = reference.name || reference.brandName || reference.title || reference.label;
                if (directName && !/^[a-f\d]{24}$/i.test(String(directName).trim())) {
                  return String(directName).trim();
                }
                reference = reference._id || reference.id || reference.value || reference.slug;
              }
              return reference == null ? "" : brandNameByReference.get(String(reference)) || "";
            })
            .find(Boolean);
          return brandName ? { ...product, brandName } : product;
        });
        const sortKey = params.sort || searchParams.get("sort") || "";
        const list = sortProducts(listWithBrands, sortKey);
        const pagination = getPagination(response, {
          page,
          limit: pageSize,
          total: list.length,
          totalPages: 1,
        });

        setProducts((current) =>
          append ? sortProducts([...current, ...list], sortKey) : list,
        );
        setDealFacets(responseFacets);
        setPageInfo({
          page: Number(pagination.page || page),
          totalPages: Number(pagination.totalPages || pagination.pages || 1),
          total: Number(pagination.total || list.length || 0),
        });
      } catch (err) {
        if (sequence !== requestSequenceRef.current) return;
        setError(
          err?.response?.data?.message ||
          err?.message ||
          "Failed to load deal products",
        );
      } finally {
        if (sequence === requestSequenceRef.current) {
          activeAppendRef.current = false;
          setLoading(false);
          setLoadingMore(false);
          setFirstLoadDone(true);
        }
      }
    },
    [getParams, globalBrands, pageSize, searchParams],
  );

  useEffect(() => {
    loadDeals({ page: Number(searchParams.get("page") || 1), append: false });
  }, [loadDeals, searchParams]);

  useEffect(() => {
    if (
      !sentinelRef.current ||
      !firstLoadDone ||
      error ||
      loading ||
      loadingMore ||
      currentPage >= totalPages
    ) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          loadDeals({ page: currentPage + 1, append: true });
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px 300px 0px" },
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [currentPage, firstLoadDone, error, loadDeals, loading, loadingMore, totalPages]);

  const {
    updateParam,
    updateParams,
    handlePriceChange,
    removeFilter,
    clearFiltersAction,
    activeFilters,
  } = useCatalogFilters({
    attributeFacets,
    brandOptions,
    categoryOptions,
    absolutePriceLimits: {
      min: dealFacets.priceStats?.min ?? dealFacets.price?.min ?? 0,
      max: dealFacets.priceStats?.max ?? dealFacets.price?.max ?? 150000,
    },
    clearExceptions: [],
    scrollTargetId: "deals-results",
  });

  const filterSections = useMemo(() => {
    return getFilterSections({
      categoryOptions,
      brandOptions,
      collectionOptions: [],
      productFacets: dealFacets,
      attributeFacets,
      availabilityCounts,
      absolutePriceLimits: {
        min: dealFacets.priceStats?.min ?? dealFacets.price?.min,
        max: dealFacets.priceStats?.max ?? dealFacets.price?.max,
      },
      effectiveRatingCounts,
      searchParams,
      updateParam,
      updateParams,
      handlePriceChange,
    });
  }, [
    categoryOptions,
    brandOptions,
    dealFacets,
    attributeFacets,
    availabilityCounts,
    effectiveRatingCounts,
    searchParams,
    updateParam,
    updateParams,
    handlePriceChange,
  ]);

  const loadMore = useCallback(() => {
    if (loadingMore || loading || currentPage >= totalPages) return;
    loadDeals({ page: currentPage + 1, append: true });
  }, [loadingMore, loading, currentPage, totalPages, loadDeals]);

  return {
    products,
    pageInfo,
    loading,
    loadingMore,
    error,
    firstLoadDone,
    sidebarOpen,
    setSidebarOpen,
    sentinelRef,
    pageSize,
    currentPage,
    totalPages,
    updateParam,
    removeFilter,
    clearFiltersAction,
    activeFilters,
    filterSections,
    searchParams,
    onLoadMore: loadMore,
  };
}
