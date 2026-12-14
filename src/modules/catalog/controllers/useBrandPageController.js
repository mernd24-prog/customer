import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchProducts } from "../../../modules/products/slices/productSlice";
import { fetchBrands } from "../../../features/catalog/catalogSlice";
import {
  buildRatingCountMap,
  getAvailabilityCounts,
  calculateAbsolutePriceLimits,
} from "../../../utils/ecommerce";
import {
  brandToSlug,
  parseMultiValue,
  slugToBrandName,
} from "../../../utils/ecommerce/brand";
import {
  getNormalizedAttributeFacets,
  getPagination,
} from "../../../utils/filterUtils";
import { getBrandName } from "../../../utils/pages/brandUtils";
import { getFilterSections } from "../../../modules/products/controllers/getFilterSections";
import { useCatalogFilters } from "../../../modules/products/controllers/useCatalogFilters";

export default function useBrandPageController() {
  const { brandSlug } = useParams();
  const decodedBrandSlug = decodeURIComponent(brandSlug || "");
  const dispatch = useDispatch();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [brand, setBrand] = useState(null);
  const [brandLoading, setBrandLoading] = useState(true);
  const [brandError, setBrandError] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [productFacets, setProductFacets] = useState({});
  const [facetsContextKey, setFacetsContextKey] = useState("");

  const [pageInfo, setPageInfo] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [firstLoadDone, setFirstLoadDone] = useState(false);
  const sentinelRef = useRef(null);
  const requestSequenceRef = useRef(0);
  const facetRequestSequenceRef = useRef(0);
  const productState = useSelector((s) => s.product);

  const selectedRatings = useMemo(
    () => parseMultiValue(searchParams.get("rating")),
    [searchParams],
  );

  const totalPages = pageInfo.totalPages || 1;
  const currentPage = pageInfo.page || 1;
  const availabilityCounts = useMemo(
    () => getAvailabilityCounts(items, productFacets),
    [items, productFacets],
  );
  const ratingCounts = useMemo(() => buildRatingCountMap(items), [items]);

  const attributeFacets = useMemo(
    () => getNormalizedAttributeFacets(productFacets?.attributes, true),
    [productFacets?.attributes],
  );

  const currentContextKey = useMemo(() => {
    const p = new URLSearchParams(searchParams);
    p.delete("minPrice");
    p.delete("maxPrice");
    p.delete("page");
    return p.toString();
  }, [searchParams]);

  const [absolutePriceLimits, setAbsolutePriceLimits] = useState({
    min: null,
    max: null,
    key: "",
  });

  useEffect(() => {
    if (currentContextKey !== facetsContextKey) return;

    const { min: currentMin, max: currentMax } = calculateAbsolutePriceLimits(
      productFacets,
      items,
    );

    if (currentMin != null && currentMax != null) {
      setAbsolutePriceLimits((prev) => {
        if (prev.key !== currentContextKey) {
          return { min: currentMin, max: currentMax, key: currentContextKey };
        }
        const newMin =
          prev.min == null ? currentMin : Math.min(prev.min, currentMin);
        const newMax =
          prev.max == null ? currentMax : Math.max(prev.max, currentMax);

        if (newMin !== prev.min || newMax !== prev.max) {
          return { min: newMin, max: newMax, key: currentContextKey };
        }
        return prev;
      });
    }
  }, [productFacets?.price, items, currentContextKey, facetsContextKey]);

  useEffect(() => {
    let cancelled = false;
    const pageSize = 200;

    setBrandLoading(true);
    setBrandError(null);
    setBrand(null);
    setItems([]);
    setFirstLoadDone(false);

    const loadBrandPages = async () => {
      try {
        const brands = [];
        let page = 1;
        let total = null;

        while (true) {
          const response = await dispatch(
            fetchBrands({ page, limit: pageSize, cache: true }),
          ).unwrap();
          const data = response?.data;
          const list = Array.isArray(data)
            ? data
            : Array.isArray(data?.items)
              ? data.items
              : Array.isArray(data?.list)
                ? data.list
                : [];

          brands.push(...list);
          total = Number(
            data?.total ?? data?.pagination?.total ?? response?.meta?.total,
          );

          const exactMatch = list.find((b) => {
            const name = b?.name || b?.brandName || b?.title || "";
            return (
              brandToSlug(name) === brandToSlug(decodedBrandSlug) ||
              name.toLowerCase() === decodedBrandSlug.toLowerCase()
            );
          });
          if (exactMatch) break;

          if (list.length < pageSize || (total > 0 && page * pageSize >= total)) {
            break;
          }
          page += 1;
        }

        if (cancelled) return;

        const nameGuess = slugToBrandName(decodedBrandSlug);
        const matched =
          brands.find((b) => {
            const name = b?.name || b?.brandName || b?.title || "";
            return (
              brandToSlug(name) === brandToSlug(decodedBrandSlug) ||
              name.toLowerCase() === decodedBrandSlug.toLowerCase()
            );
          }) ||
          brands.find(
            (b) =>
              (b?.name || b?.brandName || b?.title || "").toLowerCase() ===
              nameGuess.toLowerCase(),
          );

        if (matched) {
          setBrand(matched);
        } else {
          // Let the product listing use the slug-derived name if no brand record matches.
          setBrand(null);
        }
        setBrandLoading(false);
      } catch {
        if (cancelled) return;
        setBrandError("Failed to load brand");
        setBrandLoading(false);
      }
    };

    loadBrandPages();
    return () => {
      cancelled = true;
    };
  }, [decodedBrandSlug, dispatch]);

  const brandName = getBrandName(brand) || slugToBrandName(brandSlug);

  const getParams = useCallback(
    (pageOverride) => {
      const params = {
        brand: brandName,
        minPrice: searchParams.get("minPrice") || undefined,
        maxPrice: searchParams.get("maxPrice") || undefined,
        rating: searchParams.get("rating") || undefined,
        featured: searchParams.get("featured") || undefined,
        bestSeller: searchParams.get("bestSeller") || undefined,
        newArrival: searchParams.get("newArrival") || undefined,
        sort: searchParams.get("sort") || undefined,
        inStock: searchParams.get("inStock") === "true" ? "true" : undefined,
        outOfStock:
          searchParams.get("outOfStock") === "true" ? "true" : undefined,
        page: pageOverride || 1,
        limit: Number(searchParams.get("limit") || 10),
      };
      searchParams.forEach((value, key) => {
        if (!key.startsWith("attr_") || !value) return;
        params[key] = value;
      });
      return params;
    },
    [searchParams, brandName],
  );

  const loadProducts = useCallback(
    async ({ page = 1, append = false } = {}) => {
      const params = { ...getParams(page), view: "cards" };
      const requestSequence = append
        ? requestSequenceRef.current
        : ++requestSequenceRef.current;
      if (append) setIsLoadingMore(true);
      try {
        const result = await dispatch(fetchProducts(params)).unwrap();
        if (requestSequence !== requestSequenceRef.current) return [];
        const data = result?.data || {};
        const list =
          data.hits ||
          data.products ||
          data.results ||
          data.items ||
          data.list ||
          (Array.isArray(data) ? data : []);

        const p = new URLSearchParams(searchParams);
        p.delete("minPrice");
        p.delete("maxPrice");
        p.delete("page");
        const ctxKey = p.toString();

        const meta = getPagination(result, {
          page: params.page || 1,
          totalPages: 1,
          total: list.length || 0,
        });
        setPageInfo({
          page: Number(meta.page || meta.currentPage || 1),
          totalPages: Number(meta.totalPages || meta.pages || 1),
          total: Number(meta.total || meta.count || 0),
        });
        if (!append) {
          const facetRequestSequence = ++facetRequestSequenceRef.current;
          dispatch(fetchProducts({ ...getParams(1), page: 1, limit: 1, view: "facets" }))
            .unwrap()
            .then((facetResult) => {
              if (facetRequestSequence !== facetRequestSequenceRef.current)
                return;
              setProductFacets(facetResult?.meta?.facets || facetResult?.meta?.filters || {});
              setFacetsContextKey(ctxKey);
            })
            .catch(() => {});
        }
        setItems((prev) => (append ? [...prev, ...list] : list));
        setFirstLoadDone(true);
        return list;
      } finally {
        if (requestSequence === requestSequenceRef.current) {
          setIsLoadingMore(false);
        }
      }
    },
    [dispatch, getParams, searchParams],
  );

  useEffect(() => {
    if (!brandName || brandLoading) return;
    loadProducts({ page: Number(searchParams.get("page") || 1) });
  }, [brandName, brandLoading, loadProducts, searchParams]);

  useEffect(() => {
    if (
      !sentinelRef.current ||
      !firstLoadDone ||
      productState.loading ||
      isLoadingMore ||
      currentPage >= totalPages
    ) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          loadProducts({ page: currentPage + 1, append: true });
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px 300px 0px" },
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [
    currentPage,
    firstLoadDone,
    isLoadingMore,
    loadProducts,
    productState.loading,
    totalPages,
  ]);

  const {
    updateParam,
    updateParams,
    handlePriceChange,
    removeFilter,
    clearFiltersAction,
    activeFilters,
  } = useCatalogFilters({
    attributeFacets,
    absolutePriceLimits,
    clearExceptions: ["brand"],
    scrollTargetId: "brand-results",
  });

  const filterSections = useMemo(() => {
    return getFilterSections({
      categoryOptions: [],
      brandOptions: [],
      collectionOptions: [],
      productFacets: productFacets || {},
      attributeFacets,
      availabilityCounts,
      absolutePriceLimits,
      effectiveRatingCounts: ratingCounts,
      searchParams,
      updateParam,
      updateParams,
      handlePriceChange,
    });
  }, [
    productFacets,
    attributeFacets,
    availabilityCounts,
    ratingCounts,
    absolutePriceLimits,
    searchParams,
    updateParam,
    updateParams,
    handlePriceChange,
  ]);

  const loadMore = useCallback(() => {
    if (isLoadingMore || productState.loading || currentPage >= totalPages) return;
    loadProducts({ page: currentPage + 1, append: true });
  }, [isLoadingMore, productState.loading, currentPage, totalPages, loadProducts]);

  return {
    brandSlug,
    decodedBrandSlug,
    brand,
    brandLoading,
    brandError,
    brandName,
    items,
    pageInfo,
    productState,
    firstLoadDone,
    isLoadingMore,
    sidebarOpen,
    setSidebarOpen,
    sentinelRef,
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
