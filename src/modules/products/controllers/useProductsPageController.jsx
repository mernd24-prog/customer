import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useCartActions, useWishlistActions } from "./actions";
import { fetchProducts } from "../slices/productSlice";
import {
  buildRatingCountMap,
  getAvailabilityCounts,
  calculateAbsolutePriceLimits,
  getProductListFromResponse,
  sortProducts,
} from "../../../utils/ecommerce";
import {
  parseMultiValue,
  serializeMultiValue,
  getFacetList,
  normalizeFacetOption,
  formatCategoryOptionsForTree,
  getPagination,
  normalizeCatalogSearchTerm,
} from "../../../utils/filterUtils";
import { getFilterSections } from "./getFilterSections";
import { decodeProductFilterToken } from "../utils/productFilterToken";
import { useCatalogFilters } from "./useCatalogFilters";
import { fetchCategories } from "../../../features/catalog/catalogSlice";

export function useProductsPageController() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode] = useState("grid");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [productFacets, setProductFacets] = useState({});
  const [pageInfo, setPageInfo] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [firstLoadDone, setFirstLoadDone] = useState(false);
  // null means facets have never been hydrated. Using an empty string here
  // made the unfiltered first request look like an already-loaded context.
  const [facetsContextKey, setFacetsContextKey] = useState(null);
  const [globalPriceLimits, setGlobalPriceLimits] = useState({
    min: 0,
    max: 0,
  });
  const sentinelRef = useRef(null);
  const requestSequenceRef = useRef(0);
  const facetRequestSequenceRef = useRef(0);
  const productState = useSelector((s) => s.product);
  const addToCart = useCartActions();
  const { isWishlisted, toggleWishlist } = useWishlistActions();
  const globalCategories = useSelector(
    (state) => state.catalog?.globalCategories,
  );
  const catalogCategoryList = useMemo(
    () => (Array.isArray(globalCategories) ? globalCategories : []),
    [globalCategories],
  );

  useEffect(() => {
    if (!catalogCategoryList.length) dispatch(fetchCategories());
  }, [catalogCategoryList.length, dispatch]);
  const hiddenParams = useMemo(
    () => decodeProductFilterToken(searchParams.get("f")),
    [searchParams],
  );

  const selectedBrands = useMemo(
    () => parseMultiValue(searchParams.get("brand")),
    [searchParams],
  );
  const selectedRatings = useMemo(
    () => parseMultiValue(searchParams.get("rating")),
    [searchParams],
  );

  const products = items;
  const totalPages = pageInfo.totalPages || 1;
  const currentPage = pageInfo.page || 1;
  const effectiveSort = searchParams.get("sort") || hiddenParams.sort || "";
  const pageSize = Number(
    searchParams.get("limit") || hiddenParams.limit || 10,
  );

  const availabilityCounts = useMemo(
    () => getAvailabilityCounts(products, productFacets),
    [products, productFacets],
  );

  const ratingCounts = useMemo(() => buildRatingCountMap(products), [products]);

  const facetCategoryOptions = useMemo(
    () =>
      getFacetList(productFacets, ["category", "categories"]).map(
        normalizeFacetOption,
      ),
    [productFacets],
  );

  const facetBrandOptions = useMemo(() => {
    const options = getFacetList(productFacets, ["brand", "brands"]).map(
      normalizeFacetOption,
    );
    // Once a brand is selected, the result total is authoritative for that
    // brand. Some facet responses contain a stale pre-filter count (for
    // example 2 while the filtered result contains 3 products).
    if (selectedBrands.length) {
      return options.map((option) => {
        const value = String(option?.value ?? option?.id ?? option?.slug ?? "");
        return selectedBrands.includes(value)
          ? { ...option, count: pageInfo.total }
          : option;
      });
    }
    return options;
  }, [pageInfo.total, productFacets, selectedBrands]);

  const facetRatingCounts = useMemo(() => {
    const ratings = getFacetList(productFacets, ["ratings", "rating"]);
    return ratings.reduce((counts, option) => {
      const value =
        option.value ?? option.rating ?? option.stars ?? option.key ?? "";
      if (value) counts[String(value)] = option.count ?? option.doc_count ?? 0;
      return counts;
    }, {});
  }, [productFacets]);

  const effectiveRatingCounts = Object.keys(facetRatingCounts).length
    ? facetRatingCounts
    : ratingCounts;

  const attributeFacets = useMemo(
    () =>
      (productFacets.attributes || [])
        .filter((attribute) => attribute.variant === true)
        .map((attribute) => ({
          key: String(attribute.key || ""),
          label: attribute.label || attribute.key,
          values: (attribute.values || []).filter(
            (option) => option.value && Number(option.count || 0) > 0,
          ),
        }))
        .filter((attribute) => attribute.key && attribute.values.length),
    [productFacets.attributes],
  );

  const collectionOptions = useMemo(
    () =>
      (productFacets.collections || []).filter(
        (option) => option.value && Number(option.count || 0) > 0,
      ),
    [productFacets.collections],
  );

  const currentContextKey = useMemo(() => {
    const p = new URLSearchParams();
    if (searchParams.has("category"))
      p.set("category", searchParams.get("category"));
    if (searchParams.has("q")) p.set("q", searchParams.get("q"));
    if (searchParams.has("collectionIds"))
      p.set("collectionIds", searchParams.get("collectionIds"));
    return p.toString();
  }, [searchParams]);

  const absolutePriceLimits = useMemo(() => {
    if (
      productFacets?.price_range?.min !== undefined &&
      productFacets?.price_range?.max !== undefined
    ) {
      return {
        min: productFacets.price_range.min,
        max: productFacets.price_range.max,
      };
    }
    return globalPriceLimits.max > 0
      ? globalPriceLimits
      : calculateAbsolutePriceLimits(products);
  }, [productFacets?.price_range, globalPriceLimits, products]);

  const categoryOptions = useMemo(() => {
    if (facetCategoryOptions.length) {
      return formatCategoryOptionsForTree(
        facetCategoryOptions.filter((option) => Number(option.count || 0) > 0),
        catalogCategoryList,
      );
    }
    return [];
  }, [catalogCategoryList, facetCategoryOptions]);

  const brandOptions = useMemo(() => {
    if (facetBrandOptions.length) return facetBrandOptions;
    return [];
  }, [facetBrandOptions]);

  const getParams = useCallback(() => {
    const params = { ...hiddenParams };
    for (const [key, value] of searchParams.entries()) {
      if (key === "f") continue;
      if (key === "q") {
        params[key] = normalizeCatalogSearchTerm(value);
        continue;
      }
      if (params[key]) {
        params[key] = [].concat(params[key], value);
      } else {
        params[key] = value;
      }
    }
    return params;
  }, [hiddenParams, searchParams]);

  const mergeUniqueProducts = useCallback(
    (currentItems = [], nextItems = []) => {
      const seen = new Set();
      return [...currentItems, ...nextItems].filter((product, index) => {
        const key =
          product?._id || product?.id || product?.slug || `product-${index}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },
    [],
  );

  const {
    updateParam,
    updateParams,
    handlePriceChange,
    removeFilter,
    handleClearFilters,
    activeFilters,
    clearFiltersAction,
  } = useCatalogFilters({
    attributeFacets,
    absolutePriceLimits,
    brandOptions,
    categoryOptions,
    clearExceptions: ["q", "collectionIds", "f"],
  });

  const handleFilterChange = useCallback(
    (key, value) => updateParam(key, value),
    [updateParam],
  );

  const handlePriceFilterChange = useCallback(
    (min, max) => handlePriceChange(min, max),
    [handlePriceChange],
  );

  const handleSortChange = useCallback(
    (value) => updateParam("sort", value),
    [updateParam],
  );

  const clearAllFilters = useCallback(() => {
    handleClearFilters();
  }, [handleClearFilters]);

  // Fetch products whenever search params change
  useEffect(() => {
    const seq = ++requestSequenceRef.current;
    const params = { ...getParams(), page: 1, limit: pageSize, view: "cards" };
    setIsLoadingMore(true);

    const timer = setTimeout(() => {
      dispatch(fetchProducts(params))
        .unwrap()
        .then((payload) => {
          if (seq !== requestSequenceRef.current) return;
          const list = getProductListFromResponse(payload);
          const sorted = sortProducts(list, params.sort);

          const newContextKey = currentContextKey;
          setItems(sorted);
          setIsLoadingMore(false);

          setGlobalPriceLimits((prev) => {
            if (prev.max === 0) return calculateAbsolutePriceLimits(sorted);
            return prev;
          });

          setFirstLoadDone(true);
          setPageInfo(getPagination(payload, sorted));

          if (newContextKey !== facetsContextKey) {
            const facetRequestSequence = ++facetRequestSequenceRef.current;
            dispatch(fetchProducts({ ...getParams(), page: 1, limit: 1, view: "facets" }))
              .unwrap()
              .then((facetPayload) => {
                if (facetRequestSequence !== facetRequestSequenceRef.current)
                  return;
                setProductFacets(
                  facetPayload?.meta?.facets ||
                    facetPayload?.data?.facets ||
                    facetPayload?.facets ||
                    {},
                );
                setFacetsContextKey(newContextKey);
              })
              .catch(() => {});
          }
        })
        .catch(() => {
          if (seq !== requestSequenceRef.current) return;
          setIsLoadingMore(false);
          setFirstLoadDone(true);
        });
    }, 300);

    return () => clearTimeout(timer);
  }, [dispatch, searchParams, getParams, currentContextKey, pageSize]);

  const loadNextPage = useCallback(() => {
    if (isLoadingMore || !firstLoadDone || currentPage >= totalPages) return;
    const seq = requestSequenceRef.current;
    const nextPage = currentPage + 1;
    const params = { ...getParams(), page: nextPage, limit: pageSize, view: "cards" };
    setIsLoadingMore(true);

    dispatch(fetchProducts(params))
      .unwrap()
      .then((payload) => {
        if (seq !== requestSequenceRef.current) return;
        const list = getProductListFromResponse(payload);
        const sorted = sortProducts(list, params.sort);
        setItems((prev) => {
          const merged = mergeUniqueProducts(prev, list);
          return sortProducts(merged, params.sort);
        });
        setPageInfo(getPagination(payload, sorted));
        setIsLoadingMore(false);
      })
      .catch(() => {
        if (seq !== requestSequenceRef.current) return;
        setIsLoadingMore(false);
      });
  }, [
    currentPage,
    dispatch,
    firstLoadDone,
    getParams,
    isLoadingMore,
    mergeUniqueProducts,
    pageSize,
    totalPages,
  ]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || currentPage >= totalPages) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadNextPage();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [currentPage, loadNextPage, totalPages]);

  const isSearchMode = Boolean(searchParams.get("q"));
  const pageTitle = isSearchMode
    ? 'Search: "' + searchParams.get("q") + '"'
    : searchParams.get("category")
      ? searchParams.get("category") + " Products"
      : "All Products";

  const filterSections = getFilterSections({
    categoryOptions,
    brandOptions,
    collectionOptions,
    productFacets,
    attributeFacets,
    availabilityCounts,
    absolutePriceLimits,
    effectiveRatingCounts,
    searchParams,
    updateParam,
    updateParams,
    handlePriceChange,
  });

  return {
    firstLoadDone,
    searchParams,
    setSearchParams,
    effectiveSort,
    viewMode,
    sidebarOpen,
    setSidebarOpen,
    products,
    availabilityCounts,
    attributeFacets,
    collectionOptions,
    absolutePriceLimits,
    categoryOptions,
    brandOptions,
    effectiveRatingCounts,
    handleFilterChange,
    handlePriceFilterChange,
    clearAllFilters,
    handleSortChange,
    productState,
    isLoadingMore,
    totalPages,
    currentPage,
    pageSize,
    sentinelRef,
    addToCart,
    isWishlisted,
    toggleWishlist,
    filterSections,
    activeFilters,
    removeFilter,
    clearFiltersAction,
    pageTitle,
    onLoadMore: loadNextPage,
  };
}
