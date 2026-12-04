import Seo from "../../../components/ui/Seo";
import { SORT_OPTIONS } from "../../../constants/data.constant";
import ProductListingLayout from "../components/ProductListingLayout";
import {
  CollectionToolbar,
  ProductResultsLayout,
  CheckboxListFilter,
  OptionFilter,
  PriceRangeFilter,
  RatingFilter,
} from "../components";
import { useProductsPageController } from "../controllers";

export default function ProductsPage() {
  const {
    firstLoadDone,
    searchParams,
    viewMode,
    sidebarOpen,
    setSidebarOpen,
    products,
    effectiveSort,
    handleSortChange,
    handleFilterChange,
    handlePriceFilterChange,
    clearAllFilters,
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
    onLoadMore,
  } = useProductsPageController();

  const isSearchMode = Boolean(searchParams.get("q"));

  return (
    <ProductListingLayout
      pageTitle={pageTitle}
      seoDescription="Browse products with filters, sort, and pagination."
      totalResults={products.length}
      pageSize={pageSize}
      sortValue={effectiveSort}
      sortOptions={SORT_OPTIONS}
      onSortChange={handleSortChange}
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      filterSections={filterSections}
      activeFilters={activeFilters}
      onRemoveFilter={removeFilter}
      onClearFilters={clearFiltersAction}
      loading={
        (productState.loading && !products.length) ||
        (!firstLoadDone && !products.length)
      }
      // Facets load in the background through the same Redux thunk. Do not
      // replace the populated grid (and unmount its infinite-scroll sentinel)
      // while that independent request is running.
      refreshing={false}
      error={products.length === 0 && firstLoadDone ? productState.error : null}
      empty={!products.length && !productState.loading && firstLoadDone}
      emptyTitle={isSearchMode ? "No results found" : "No Products Found"}
      emptyText={
        isSearchMode
          ? "Try different keywords or remove filters."
          : "Try adjusting your filters or browse other categories."
      }
      products={products}
      viewMode={viewMode}
      onAddToCart={addToCart}
      onWishlist={toggleWishlist}
      isWishlisted={isWishlisted}
      currentPage={currentPage}
      totalPages={totalPages}
      loadingMore={isLoadingMore}
      onLoadMore={onLoadMore}
      sentinelRef={sentinelRef}
    />
  );
}
