import useProfileImage from "../hooks/useProfileImage";
import { Fragment, useEffect, useMemo, useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Bell,
  Camera,
  Lock,
  LogOut,
  Settings,
  ShoppingCart,
  ShoppingBag,
  Store,
  Truck,
  User,
  LifeBuoy,
  RefreshCcw,
} from "lucide-react";

import moreImage from "/image/png/MoreImage.png";
import ImageSkeleton from "../components/ui/Image";
import SearchBar from "../components/ui/SearchBar";
import IconButton from "../components/ui/buttons/IconButton";
import WishlistButton from "../modules/wishlist/components/WishlistButton";
import {
  CategoryMoreButton,
  DynamicButton,
} from "../components/ui/button";
import {PillButton ,GoldButton} from "../components/ui/button/buttonSpecialized";

import ConfirmModal from "../components/ui/overlay/ConfirmModal";
import HeaderDropdown from "./header/HeaderDropdown";
import MenuDropdown from "./header/MenuDropdown";
import { TopHeader } from "./header/TopHeader";
//import CategoryMegaMenu from "../modules/catalog/components/CategoryMegaMenu";
import { navbarIcons as navData } from "../constants/image.constant";
import { logout } from "../modules/auth/slices/authSlice";
import { useAuthModal } from "../modules/auth/context/AuthModalContext";
import { notify } from "../utils/notify";
import { fetchMe } from "../features/user/userSlice";
import { fetchNotifications } from "../modules/notifications/slices/notificationSlice";
import { asArray, hrefOr, keyOr, textOr } from "../utils/content";

const buildCategorySlug = (name = "category") =>
  String(name).trim().toLowerCase().replace(/\s+/g, "-");

import {
  dropdownIconMap,
  navbarIconLabels,
  baseAccountMenuItems,
  CATEGORY_MENU_OPEN_DELAY_MS,
  CATEGORY_MENU_CLOSE_DELAY_MS,
  HEADER_HEIGHT_VAR,
} from "../constants/header.constant";

const getNavbarIconPath = (item = {}) => {
  if (item.name === "IN") return "/account/addresses";
  return hrefOr(item.path);
};

const getNavbarIconLabel = (item = {}) =>
  item.tooltip ||
  navbarIconLabels[item.name] ||
  textOr(item.name, "Navigation");

function getHeaderHeight() {
  if (typeof window === "undefined") return 0;

  // Prefer reading inline style to avoid forced layout from getComputedStyle
  let value =
    document.documentElement.style.getPropertyValue(HEADER_HEIGHT_VAR);

  if (!value) {
    value = window
      .getComputedStyle(document.documentElement)
      .getPropertyValue(HEADER_HEIGHT_VAR);
  }

  return Number.parseFloat(value) || 0;
}

function getCategoryKey(item = {}) {
  return keyOr(
    item?.categoryKey,
    keyOr(item?.key, buildCategorySlug(textOr(item?.title, item?.name))),
  );
}

function normalizeCategoryNode(item = {}, parentKey = null) {
  const categoryKey = getCategoryKey(item);
  const title = textOr(item?.title, textOr(item?.name, "Category"));

  return {
    ...item,
    categoryKey,
    key: keyOr(item?.key, categoryKey),
    title,
    name: textOr(item?.name, title),
    parentKey: item?.parentKey ?? parentKey,
    imageUrl: item?.imageUrl || item?.img || item?.image || item?.iconUrl || "",
    image: item?.image || item?.imageUrl || item?.img || item?.iconUrl || "",
    slug: keyOr(item?.slug, categoryKey),
    children: [],
  };
}

function buildCategoryTree(list = []) {
  const items = Array.isArray(list) ? list : [list].filter(Boolean);
  const byKey = new Map();

  const sortByOrder = (a, b) =>
    Number(a?.sortOrder ?? 0) - Number(b?.sortOrder ?? 0);

  const visit = (item, parentKey = null) => {
    if (!item || typeof item !== "object") return;

    const node = normalizeCategoryNode(item, item?.parentKey ?? parentKey);

    if (!node.categoryKey) return;

    byKey.set(node.categoryKey, {
      ...byKey.get(node.categoryKey),
      ...node,
      children: [],
    });

    asArray(item?.children).forEach((child) => visit(child, node.categoryKey));
  };

  items.forEach((item) => visit(item, item?.parentKey ?? null));

  byKey.forEach((node) => {
    if (node?.parentKey && byKey.has(node.parentKey)) {
      byKey.get(node.parentKey).children.push(node);
    }
  });

  byKey.forEach((node) => {
    node.children.sort(sortByOrder);
  });

  return Array.from(byKey.values())
    .filter(
      (node) =>
        !node?.parentKey ||
        !byKey.has(node.parentKey) ||
        Number(node?.level ?? 0) === 0,
    )
    .sort(sortByOrder);
}

function getCategoryListFromResponse(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.list)) return data.list;
  if (Array.isArray(data?.categories)) return data.categories;

  if (data?.category && typeof data.category === "object") {
    return [data.category];
  }

  if (data?.data) return getCategoryListFromResponse(data.data);

  return [data];
}

function withIcons(items) {
  return asArray(items).map((item) => {
    const Icon = dropdownIconMap[item.icon];

    return {
      ...item,
      icon: Icon ? <Icon size={18} /> : null,
    };
  });
}

export const Navbar = ({ icons: propIcons }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const prevPathnameRef = useRef(location.pathname);
  const { openGuestOtpModal } = useAuthModal();

  const currentUser = useSelector((s) => s.auth.current);
  const profileUser = useSelector((s) => s.user.current) || currentUser;
  const cartItems = useSelector((s) => s.cart.current?.items) || [];
  const notifications = useSelector((s) => s.notification?.list) || [];
  const isNotificationsPage = location.pathname.startsWith("/notifications");
  const notificationSeenKey = `notification_indicator_seen_at:${
    currentUser?.id || currentUser?._id || currentUser?.email || "current-user"
  }`;
  const [notificationIndicatorSeenAt, setNotificationIndicatorSeenAt] =
    useState(0);
  const hasUnreadNotifications =
    !isNotificationsPage &&
    notifications.some(
      (notification) => {
        const createdAt = new Date(
          notification.createdAt || notification.created_at || 0,
        ).getTime();
        return (
          !notification.read &&
          !notification.isRead &&
          createdAt > notificationIndicatorSeenAt
        );
      },
    );

  const displayIcons = propIcons || navData;

  const utilityIcons = asArray(displayIcons).filter(
    (item) => !["IN", "Word", "Account", "Cart"].includes(item?.name),
  );

  const [searchQuery, setSearchQuery] = useState("");
  const searchOriginRef = useRef("");
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const accountLabel = profileUser?.profile?.firstName
    ? `${profileUser.profile.firstName} ${
        profileUser.profile.lastName || ""
      }`.trim()
    : profileUser?.firstName || profileUser?.email?.split("@")[0] || "My Sam";

  const profileAvatar = useProfileImage(
    profileUser?.profile?.avatarUrl ||
      profileUser?.profile?.avatar ||
      "/image/png/person.png",
    profileUser?.updatedAt,
  );

  const handleLogout = () => {
    dispatch(logout());
    setShowLogoutModal(false);

    notify.success("Logged out successfully");
    navigate("/", { replace: true });
  };

  const accountMenuItems = withIcons([
    ...baseAccountMenuItems.map((item) => {
      if (item.path === "/notifications") {
        return { ...item, hasUnread: hasUnreadNotifications };
      }
      if (item.path === "/sign-out" || item.label === "Sign Out") {
        return {
          ...item,
          path: undefined,
          action: () => setShowLogoutModal(true),
        };
      }

      return item;
    }),
  ]);

  const cartItemCount = Array.isArray(cartItems) ? cartItems.length : 0;

  const cartState = useSelector((s) => s.cart);
  const cart = cartState.current || {};

  const cartItemsLength = useMemo(() => cart.items?.length || 0, [cart.items]);

  const wishlistCount = useMemo(
    () => (Array.isArray(cart.wishlist) ? cart.wishlist.length : 0),
    [cart.wishlist],
  );

  useEffect(() => {
    if (currentUser) {
      dispatch(fetchMe());
    }
  }, [currentUser, dispatch]);

  useEffect(() => {
    const seenAt = Number(window.localStorage.getItem(notificationSeenKey)) || 0;
    setNotificationIndicatorSeenAt(seenAt);
  }, [notificationSeenKey]);

  useEffect(() => {
    if (!isNotificationsPage) return;

    const seenAt = Date.now();
    window.localStorage.setItem(notificationSeenKey, String(seenAt));
    setNotificationIndicatorSeenAt(seenAt);
  }, [isNotificationsPage, notificationSeenKey]);

  useEffect(() => {
    if (!currentUser) return undefined;

    const refreshNotifications = () =>
      dispatch(fetchNotifications({ params: { page: 1, limit: 20 } }));

    refreshNotifications();
    const intervalId = window.setInterval(refreshNotifications, 60_000);
    return () => window.clearInterval(intervalId);
  }, [currentUser, dispatch]);

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const q = urlParams.get("q") || "";

    if (location.pathname === "/search") {
      setSearchQuery(q);
      if (location.state?.searchOrigin) {
        searchOriginRef.current = location.state.searchOrigin;
      }
    } else {
      setSearchQuery("");
    }
  }, [location.pathname, location.search, location.state]);

  const handleWishlistClick = (event) => {
    if (currentUser) return;

    event.preventDefault();
    event.stopPropagation();
    openGuestOtpModal(() => navigate("/wishlist"));
  };

  const handleSearch = (nextQuery = searchQuery, category = null) => {
    const trimmedQuery = nextQuery.trim();
    const searchOrigin =
      location.pathname === "/search"
        ? location.state?.searchOrigin || searchOriginRef.current || "/"
        : `${location.pathname}${location.search}${location.hash}`;

    const categoryKey = category
      ? category.categoryKey ||
        category.key ||
        category.slug ||
        buildCategorySlug(textOr(category?.title, category?.name))
      : "";

    if (!trimmedQuery && categoryKey) {
      navigate(`/categories/${encodeURIComponent(categoryKey)}`);
      return;
    }

    let url = `/search?q=${encodeURIComponent(trimmedQuery)}`;

    if (category) {
      const catKey =
        category.categoryKey ||
        category.key ||
        category.slug ||
        category.categoryId ||
        category.id ||
        category._id;

      const catName = category.title || category.name || category.label;

      if (catKey) {
        url += `&category=${encodeURIComponent(catKey)}`;
      }

      if (catName) {
        url += `&categoryName=${encodeURIComponent(catName)}`;
      }
    }

    if (trimmedQuery || category) {
      searchOriginRef.current = searchOrigin;
      navigate(url, { state: { searchOrigin } });
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    if (location.pathname !== "/search") return;

    const searchOrigin =
      location.state?.searchOrigin || searchOriginRef.current || "/";
    searchOriginRef.current = "";
    navigate(searchOrigin, { replace: true });
  };

  return (
    <>
      <header className="customer-container w-full">
        <div className="flex h-auto flex-wrap items-center justify-between gap-x-2 gap-y-3 py-3 min-[375px]:gap-x-3 sm:gap-4 min-[650px]:flex-nowrap min-[650px]:gap-2 lg:h-[90px] lg:gap-5">
          <div className="order-1 flex min-w-0 shrink items-center gap-3 min-[375px]:gap-4 sm:gap-6">
            <Link
              to="/"
              aria-label="Sam Global Home"
              aria-current={location.pathname === "/" ? "page" : undefined}
            >
              <picture>
                <source
                  srcSet="/image/png/logo-small.avif 1x, /image/png/logo.avif 2x"
                  type="image/avif"
                />

                <source
                  srcSet="/image/png/logo-small.svg 1x, /image/png/logo.webp 2x"
                  type="image/webp"
                />

                <img
                  loading="lazy"
                  src="/image/png/logo-small.svg"
                  alt="Sam Global"
                  width="130"
                  height="72"
                  fetchpriority="high"
                  className="h-auto w-[74px] object-contain min-[375px]:w-[86px] min-[425px]:w-[98px] sm:w-[100px] md:w-[100px] lg:w-[100px] xl:w-[100px]"
                />
              </picture>
            </Link>

            <span className="pointer-events-none absolute top-full z-50 mt-2 whitespace-nowrap rounded bg-[var(--customer-black)] px-2 py-1 text-xs font-semibold text-white opacity-0 shadow-lg transition-all duration-300 ease-in-out group-hover:opacity-100 group-focus-visible:opacity-100">
              Menu
            </span>
          </div>

          <SearchBar
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onSearch={handleSearch}
            onClear={handleClearSearch}
            enableCategoryDropdown
            enableAutocomplete
            autocompleteLimit={8}
            autocompleteMinLength={1}
            autocompleteDebounceMs={300}
            placeholder="Search for Products, Brands and Categories..."
            showButtonLabel={false}
            className="order-3 my-2 w-full min-w-0 min-[650px]:order-2 min-[650px]:my-0 min-[650px]:w-auto min-[650px]:flex-1 lg:order-2 lg:my-0"
          />

          {/* Actions */}
          <div className="order-2 flex items-center gap-2 min-[375px]:gap-2.5 sm:gap-3 min-[650px]:order-3 min-[650px]:gap-2 lg:gap-4">
            <div className="flex items-center gap-2 sm:gap-5">
              {utilityIcons.map((item, iconIndex) => (
                <Fragment key={keyOr(item?.name, `icon-${iconIndex}`)}>
                  <DynamicButton
                    variant="headerIcon"
                    size="icon"
                    shape="circle"
                    to={getNavbarIconPath(item)}
                    aria-current={
                      location.pathname === getNavbarIconPath(item)
                        ? "page"
                        : undefined
                    }
                    aria-label={getNavbarIconLabel(item)}
                    className={`transition-colors hover:bg-[#CE9F2D]/15 ${
                      location.pathname === getNavbarIconPath(item)
                        ? "bg-[#CE9F2D]/15"
                        : ""
                    }`}
                  >
                    <img
                      loading="lazy"
                      width="400"
                      height="400"
                      src={item?.img}
                      alt={getNavbarIconLabel(item)}
                      className={`object-contain border ${
                        item?.name === "IN"
                          ? "h-[22px] w-[24px]"
                          : "h-[17px] w-[17px]"
                      }`}
                    />

                    <span className="pointer-events-none absolute top-full z-50 mt-2 whitespace-nowrap rounded bg-[var(--customer-black)] px-2 py-1 text-xs font-semibold text-[#FFFFFF] opacity-0 shadow-lg transition-all duration-300 ease-in-out group-hover:opacity-100 group-focus-visible:opacity-100">
                      {getNavbarIconLabel(item)}
                    </span>
                  </DynamicButton>

                  {iconIndex < utilityIcons.length - 1 && (
                    <div className="hidden h-6 w-px bg-[var(--customer-border)] lg:block" />
                  )}
                </Fragment>
              ))}

              {utilityIcons.length > 0 && (
                <div className="hidden h-6 w-px bg-[var(--customer-border)] lg:block" />
              )}
              <IconButton
                to="/cart"
                className="relative overflow-visible"
                aria-label={`Cart with ${cartItemCount} ${
                  cartItemCount === 1 ? "item" : "items"
                }`}
              >
                <ShoppingCart className="h-4 w-4 fill-current md:h-5 md:w-5" />

                {cartItemCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-white bg-[#CE9F2D] px-0.5 text-[10px] font-extrabold leading-none text-white shadow-sm md:-right-1.5 md:-top-1.5 md:h-[18px] md:min-w-[18px] md:border-2 md:px-1 md:text-[11px]">
                    {cartItemCount > 99 ? "99+" : cartItemCount}
                  </span>
                )}
              </IconButton>

              <WishlistButton
                variant="filledHeart"
                size="icon"
                buttonAppearance="header"
                label="wishlist"
                ariaLabel={`Watchlist with ${wishlistCount} ${
                  wishlistCount === 1 ? "item" : "items"
                }`}
                to="/wishlist"
                onClick={handleWishlistClick}
                className="relative overflow-visible"
              >
                {wishlistCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-white bg-[#CE9F2D] px-0.5 text-[10px] font-extrabold leading-none text-white shadow-sm md:-right-1.5 md:-top-1.5 md:h-[18px] md:min-w-[18px] md:border-2 md:px-1 md:text-[11px]">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </WishlistButton>
            </div>

            {currentUser ? (
              <HeaderDropdown
                label={accountLabel}
                ariaLabel="Open account menu"
                iconOnly
                showChevron
                icon={
                  <div className="flex items-center gap-2.5">
                    <span className="relative inline-flex shrink-0">
                      <img
                        loading="lazy"
                        width="400"
                        height="400"
                        src={profileAvatar}
                        alt=""
                        className="h-8 w-8 rounded-full object-cover min-[375px]:h-9 min-[375px]:w-9 md:h-10 md:w-10"
                        onError={(event) => {
                          event.currentTarget.src = "/image/png/person.png";
                        }}
                      />
                      {/* {hasUnreadNotifications && (
                        <span
                          aria-label="Unread notifications"
                          title="You have unread notifications"
                          className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#CE9F2D]"
                        />
                      )} */}
                    </span>

                    <span className="hidden min-w-0 flex-col text-left leading-tight lg:flex">
                      <span className="capitalize max-w-[130px] truncate text-[16px] font-bold text-[#2E2E2E]">
                        {accountLabel}
                      </span>

                      <span className=" max-w-[160px] truncate text-[15px] font-medium text-[#2E2E2E]">
                        {profileUser?.email || ""}
                      </span>
                    </span>
                  </div>
                }
                path="/account/profile"
                className="ml-1 h-8 w-8 overflow-hidden rounded-full bg-white p-0 min-[375px]:h-9 min-[375px]:w-9 md:h-10 md:w-10 lg:h-auto lg:w-auto lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent"
                chevronClassName="hidden !text-[#1B1D60] lg:block lg:self-top"
              >
                <MenuDropdown title="My Account" items={accountMenuItems} />
              </HeaderDropdown>
            ) : (
              <PillButton
                size="sm"
                shape="square"
                className="ml-1 !text-[#03014D] hover:!text-[#03014D] px-12 sm:px-12 py-4 sm:py-5 !text-[16px] "
                onClick={() => navigate("/login")}
              >
                Login
              </PillButton>
            )}
          </div>
        </div>
      </header>

      <ConfirmModal
        open={showLogoutModal}
        title="Sign Out"
        icon={LogOut}
        iconBgClassName="bg-red-50"
        iconClassName="text-red-600"
        iconSize={22}
        description="Are you sure you want to sign out of your account?"
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutModal(false)}
        maxWidth="max-w-md"
        confirmClassName="bg-[#DC2626] text-white hover:bg-[#B91C1C]"
      />
    </>
  );
};

export const CategoryBar = ({
  headerData,
  compact = false,
  loading = false,
}) => {
  const dispatch = useDispatch();
  const location = useLocation();

  const globalCategories = useSelector(
    (state) => state.catalog.globalCategories,
  );

  const catalogLoading = useSelector(
    (state) =>
      state.catalog?.categoriesLoading ||
      state.catalog?.discoveryNavigationLoading,
  );

  const [categoriesList, setCategoriesList] = useState([]);

  useEffect(() => {
    const list = getCategoryListFromResponse(globalCategories);

    const actualCategories = list.filter(
      (item) => item && (item.categoryKey || item.parentKey),
    );

    setCategoriesList(actualCategories);
  }, [globalCategories]);

  const catalogCategories = useMemo(() => categoriesList, [categoriesList]);

  const [activeMenu, setActiveMenu] = useState(null);
  const [isPinned, setIsPinned] = useState(false);

  const categoryBarRef = useRef(null);
  const isPinnedRef = useRef(false);
  const openTimeoutRef = useRef(null);
  const closeTimeoutRef = useRef(null);

  const handleCategoryMouseEnter = (item) => {
    if (window.innerWidth < 1024) return;

    if (openTimeoutRef.current) {
      clearTimeout(openTimeoutRef.current);
    }

    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }

    setActiveMenu(item);
  };

  const handleCategoryMouseLeave = () => {
    if (window.innerWidth < 1024) return;

    if (openTimeoutRef.current) {
      clearTimeout(openTimeoutRef.current);
    }

    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }

    closeTimeoutRef.current = setTimeout(() => {
      setActiveMenu(null);
    }, 150);
  };

  useEffect(() => {
    setActiveMenu(null);
  }, [location.pathname]);

  useEffect(() => {
    if (!activeMenu) return undefined;

    const handleDocumentPointerDown = (event) => {
      if (!categoryBarRef.current?.contains(event.target)) {
        setActiveMenu(null);
      }
    };

    const handleDocumentKeyDown = (event) => {
      if (event.key === "Escape") {
        setActiveMenu(null);
      }
    };

    document.addEventListener("pointerdown", handleDocumentPointerDown);

    document.addEventListener("keydown", handleDocumentKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleDocumentPointerDown);

      document.removeEventListener("keydown", handleDocumentKeyDown);
    };
  }, [activeMenu]);

  useEffect(() => {
    return () => {
      if (openTimeoutRef.current) {
        clearTimeout(openTimeoutRef.current);
      }

      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!categoryBarRef.current) return;

      if (!ticking) {
        window.requestAnimationFrame(() => {
          const headerOffset = getHeaderHeight();
          const { bottom } = categoryBarRef.current.getBoundingClientRect();

          const nextPinned = isPinnedRef.current
            ? bottom <= headerOffset + 16
            : bottom <= headerOffset - 8;

          if (nextPinned !== isPinnedRef.current) {
            isPinnedRef.current = nextPinned;
            setIsPinned(nextPinned);
          }

          ticking = false;
        });

        ticking = true;
      }
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });

    window.addEventListener("resize", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);

      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  const catalogTree = useMemo(
    () => buildCategoryTree(catalogCategories),
    [catalogCategories],
  );

  const categories = useMemo(() => {
    let result = [];

    const headerCategories = getCategoryListFromResponse(headerData);

    if (headerCategories.length) {
      result = buildCategoryTree(headerCategories);
    } else if (catalogTree.length) {
      const fullTree = buildCategoryTree(globalCategories) || [];

      const findInTree = (nodes, key) => {
        if (!Array.isArray(nodes)) return null;

        for (const n of nodes) {
          if (n.categoryKey === key) return n;

          if (n.children && n.children.length > 0) {
            const found = findInTree(n.children, key);

            if (found) return found;
          }
        }

        return null;
      };

      result = catalogTree.map((cat) => {
        const globalNode = findInTree(fullTree, cat.categoryKey);

        const catChildren =
          Array.isArray(globalNode?.children) && globalNode.children.length > 0
            ? globalNode.children
            : asArray(cat?.children);

        return {
          ...cat,
          name: textOr(cat?.name, textOr(cat?.title, "Category")),
          img: cat?.imageUrl || cat?.image || cat?.img,
          slug: keyOr(cat?.slug, getCategoryKey(cat)),
          categoryKey: getCategoryKey(cat),
          children: catChildren,
        };
      });
    }

    return result;
  }, [catalogTree, headerData, globalCategories]);

  const visibleCategories = useMemo(
    () => asArray(categories).slice(0, 10),
    [categories],
  );

  const isLoading = false;

  if (isLoading) {
    if (compact) {
      return (
        <nav
          aria-label="Category Navigation Loading"
          style={{
            top: `var(${HEADER_HEIGHT_VAR}, 0px)`,
          }}
          className="fixed left-0 z-40 w-full border-b border-[var(--customer-border)] customer-category-surface"
        >
          <div className="customer-container relative mx-auto w-full">
            <div className="hide-scrollbar w-full overflow-x-auto">
              <div className="mx-auto flex h-[44px] w-max animate-pulse items-center gap-5 whitespace-nowrap px-4 sm:gap-7 sm:px-6 lg:h-[46px]">
                {[64, 52, 58, 80, 48, 70, 46, 88, 68, 56].map((w, i) => (
                  <div
                    key={`compact-cat-skel-${i}`}
                    className="h-3.5 rounded-full bg-slate-200/80 sm:h-4"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </nav>
      );
    }

    return (
      <header className="relative left-1/2 right-1/2 mb-8 -ml-[50vw] -mr-[50vw] flex min-h-[85px] w-screen items-stretch border-b border-[#EAD8B5] customer-category-surface sm:min-h-[112px] lg:min-h-[140px]">
        <div className="customer-container relative z-20 mx-auto flex w-full items-stretch px-2 sm:px-4">
          <div className="hide-scrollbar flex w-full items-stretch overflow-x-auto">
            <div className="mx-auto flex w-full min-w-max items-stretch justify-between gap-1 py-3 sm:gap-1.5 sm:pb-2.5 sm:pt-4 lg:gap-2.5 lg:pb-3 lg:pt-4.5">
              {[54, 46, 50, 68, 42, 58, 38, 72, 62, 58].map((w, index) => (
                <div
                  key={`category-skeleton-${index}`}
                  className="flex min-w-[62px] flex-1 flex-col items-center justify-center px-1 sm:min-w-[88px] sm:px-2 lg:min-w-[105px] lg:px-3"
                >
                  <div className="flex h-[44px] w-[48px] items-center justify-center rounded-lg bg-[#EAD8B5]/60 sm:h-[56px] sm:w-[60px] lg:h-[64px] lg:w-[68px]" />

                  <div
                    className="mt-3 h-2.5 rounded-full bg-[#EAD8B5]/75 sm:mt-4 sm:h-3 lg:mt-4.5 lg:h-3.5"
                    style={{
                      width: `${w}px`,
                      maxWidth: "85%",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>
    );
  }

  if (!categories.length) return null;

  if (compact) {
    return (
      <>
      <div aria-hidden="true" className="h-[45px] lg:h-[47px]" />
      <nav
        ref={categoryBarRef}
        aria-label="Category Navigation"
        style={{
          top: `var(${HEADER_HEIGHT_VAR}, 0px)`,
        }}
        className="fixed left-0 z-40 w-full border-b border-[var(--customer-border)] customer-category-surface"
      >
        <div className="customer-container relative mx-auto w-full">
          <div className="hide-scrollbar w-full overflow-x-auto">
            <div className="mx-auto flex h-[44px] w-max items-center gap-5 whitespace-nowrap px-4 sm:gap-7 sm:px-6 lg:h-[46px]">
              {visibleCategories.map((item, index) => {
                const categoryHref = `/categories/${
                  item?.categoryKey ||
                  keyOr(
                    item?.slug,
                    buildCategorySlug(textOr(item?.name, "category")),
                  )
                }`;

                const isActive =
                  activeMenu?.categoryKey === item?.categoryKey ||
                  location.pathname === categoryHref ||
                  location.pathname.startsWith(categoryHref + "/");

                return (
                  <Link
                    key={keyOr(item?.name, `compact-category-${index}`)}
                    to={categoryHref}
                    aria-current={isActive ? "page" : undefined}
                    onMouseEnter={() => handleCategoryMouseEnter(item)}
                    onMouseLeave={handleCategoryMouseLeave}
                    className={`relative flex h-full shrink-0 items-center text-sm font-semibold transition-all duration-200 ease-in-out hover:text-[#03014D] sm:text-base ${
                      isActive ? "!text-[#03014D]" : "text-[#2E2E2E]"
                    }`}
                  >
                    <span className="max-w-[250px] truncate xl:max-w-none">
                      {textOr(item?.name, "Category")}
                    </span>

                    <span
                      className={`absolute bottom-0 left-0 h-[3px] rounded-md bg-[#CE9F2D] transition-all duration-300 ${
                        isActive ? "w-full opacity-100" : "w-0 opacity-0"
                      }`}
                    />
                  </Link>
                );
              })}

              {categories.length > 10 && (
                <Link
                  to="/categories"
                  aria-current={
                    location.pathname === "/categories" ? "page" : undefined
                  }
                  className={`relative flex h-full shrink-0 items-center text-sm font-semibold transition-all duration-200 ease-in-out hover:text-[#03014D] sm:text-base ${
                    location.pathname === "/categories"
                      ? "!text-[#03014D]"
                      : "text-[#2E2E2E]"
                  }`}
                >
                  More
                  <span
                    className={`absolute bottom-0 left-0 h-[3px] rounded-full bg-[#CE9F2D] transition-all duration-300 ${
                      location.pathname === "/categories"
                        ? "w-full opacity-100"
                        : "w-0 opacity-0"
                    }`}
                  />
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>
      </>
    );
  }

  return (
    <header
      ref={categoryBarRef}
      className="relative left-1/2 right-1/2 mb-8 flex min-h-[85px] w-screen -ml-[50vw] -mr-[50vw] items-stretch border-b border-[#EAD8B5] customer-category-surface sm:min-h-[112px] lg:min-h-[140px]"
    >
      <div className="customer-container relative z-20 mx-auto flex w-full items-stretch px-2 sm:px-4">
        <div className="hide-scrollbar flex w-full items-stretch overflow-x-auto">
          <div className="mx-auto flex w-full min-w-max items-stretch justify-between gap-1 sm:gap-1.5 lg:gap-2.5 xl:min-w-0">
            {visibleCategories.map((item, index) => {
              const categoryHref = `/categories/${
                item?.categoryKey ||
                keyOr(
                  item?.slug,
                  buildCategorySlug(textOr(item?.name, "category")),
                )
              }`;

              const isActive =
                activeMenu?.categoryKey === item?.categoryKey ||
                location.pathname === categoryHref ||
                location.pathname.startsWith(categoryHref + "/");

              const rawName = textOr(item?.name, "Category");

              const categoryTitle = /^beauty/i.test(rawName)
                ? "Beauty"
                : /^food/i.test(rawName)
                  ? "Food"
                  : rawName;

              return (
                <div
                  key={keyOr(item?.name, `category-${index}`)}
                  className="relative flex h-full min-w-[62px] flex-1 items-stretch sm:min-w-[88px] lg:min-w-[105px]"
                  onMouseEnter={() => handleCategoryMouseEnter(item)}
                  onMouseLeave={handleCategoryMouseLeave}
                >
                  <Link
                    to={categoryHref}
                    aria-current={isActive ? "page" : undefined}
                    className={`group relative flex h-full w-full flex-col items-center justify-center px-1 pb-2 pt-3 transition-all duration-200 ease-in-out sm:px-2 sm:pb-2.5 sm:pt-4 lg:px-3 lg:pb-3 lg:pt-4.5 ${
                      isActive
                        ? "bg-[linear-gradient(180deg,rgba(206,159,45,0)_0%,rgba(206,159,45,0.4)_100%)]"
                        : "hover:bg-[linear-gradient(180deg,rgba(206,159,45,0)_0%,rgba(206,159,45,0.4)_100%)]"
                    }`}
                  >
                    <div className="flex h-[38px] w-[44px] items-center justify-center transition-transform duration-200 sm:h-[52px] sm:w-[58px] lg:h-[74px] lg:w-[74px]">
                      {item?.iconUrl ||
                      item?.img ||
                      item?.imageUrl ||
                      item?.image ? (
                        <ImageSkeleton
                          src={
                            item?.iconUrl ||
                            item?.img ||
                            item?.imageUrl ||
                            item?.image
                          }
                          alt={categoryTitle}
                          imageClassName="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#2D347D]">
                          <ShoppingBag className="h-8 w-8 sm:h-10 sm:w-10" />
                        </div>
                      )}
                    </div>

                    <span
                      className={`mt-3 whitespace-normal text-center text-xs leading-tight transition-colors duration-200 sm:mt-2 sm:text-sm md:text-base lg:text-[15px] 2xl:whitespace-nowrap ${
                        isActive
                          ? "font-bold text-[#1E204A]"
                          : "font-semibold text-[#2D2D2D] group-hover:text-[#1E204A]"
                      }`}
                    >
                      {categoryTitle}
                    </span>

                    {isActive && (
                      <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#2D347D] sm:h-[4px]" />
                    )}
                  </Link>
                </div>
              );
            })}

            {categories.length > 10 && (
              <CategoryMoreButton
                to="/categories"
                active={location.pathname === "/categories"}
                icon={moreImage}
              />
            )}
          </div>
        </div>
      </div>

      <nav
        aria-label="Sticky Category Navigation"
        style={{
          top: `var(${HEADER_HEIGHT_VAR}, 0px)`,
        }}
        className={`fixed left-0 z-40 !block w-full customer-category-surface shadow-[0_8px_18px_rgba(17,24,39,0.08)] transition-all duration-300 ease-in-out ${
          isPinned
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-full opacity-0"
        }`}
      >
        <div className="customer-container relative mx-auto w-full">
          <div className="hide-scrollbar w-full overflow-x-auto">
            <div className="mx-auto flex h-[44px] w-max items-center gap-5 whitespace-nowrap px-4 sm:gap-7 sm:px-6 lg:h-[46px]">
              {visibleCategories.map((item, index) => {
                const categoryHref = `/categories/${
                  item?.categoryKey ||
                  keyOr(
                    item?.slug,
                    buildCategorySlug(textOr(item?.name, "category")),
                  )
                }`;

                const isActive =
                  activeMenu?.categoryKey === item?.categoryKey ||
                  location.pathname === categoryHref ||
                  location.pathname.startsWith(categoryHref + "/");

                return (
                  <Link
                    key={keyOr(item?.name, `sticky-category-${index}`)}
                    to={categoryHref}
                    aria-current={isActive ? "page" : undefined}
                    onMouseEnter={() => handleCategoryMouseEnter(item)}
                    onMouseLeave={handleCategoryMouseLeave}
                    className={`relative flex h-full shrink-0 items-center text-sm font-semibold transition-all duration-200 ease-in-out hover:text-[#03014D] sm:text-base ${
                      isActive ? "!text-[#03014D]" : "text-[#2E2E2E]"
                    }`}
                  >
                    <span className="max-w-[250px] truncate xl:max-w-none">
                      {textOr(item?.name, "Category")}
                    </span>

                    <span
                      className={`absolute bottom-0 left-0 h-[3px] rounded-full bg-[#CE9F2D] transition-all duration-300 ${
                        isActive ? "w-full opacity-100" : "w-0 opacity-0"
                      }`}
                    />
                  </Link>
                );
              })}

              {categories.length > 10 && (
                <Link
                  to="/categories"
                  aria-current={
                    location.pathname === "/categories" ? "page" : undefined
                  }
                  className={`relative flex h-full shrink-0 items-center text-sm font-semibold transition-all duration-200 ease-in-out hover:text-[#03014D] sm:text-base ${
                    location.pathname === "/categories"
                      ? "!text-[#03014D]"
                      : "text-[#2E2E2E]"
                  }`}
                >
                  More
                  <span
                    className={`absolute bottom-0 left-0 h-[3px] rounded-full bg-[#CE9F2D] transition-all duration-300 ${
                      location.pathname === "/categories"
                        ? "w-full opacity-100"
                        : "w-0 opacity-0"
                    }`}
                  />
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};

export const Header = () => {
  const headerRef = useRef(null);

  useEffect(() => {
    const updateHeaderHeight = () => {
      const height = headerRef.current?.offsetHeight || 0;

      const currentHeight = Number.parseFloat(
        document.documentElement.style.getPropertyValue(HEADER_HEIGHT_VAR),
      );

      if (height !== currentHeight) {
        document.documentElement.style.setProperty(
          HEADER_HEIGHT_VAR,
          `${height}px`,
        );
      }
    };

    updateHeaderHeight();

    if (!headerRef.current) {
      return undefined;
    }

    const observer = new ResizeObserver(updateHeaderHeight);

    observer.observe(headerRef.current);

    window.addEventListener("resize", updateHeaderHeight);

    return () => {
      observer.disconnect();

      window.removeEventListener("resize", updateHeaderHeight);

      document.documentElement.style.removeProperty(HEADER_HEIGHT_VAR);
    };
  }, []);

  return (
    <div
      className="fixed left-0 top-0 z-50 w-full bg-white shadow-[0_2px_10px_rgba(17,24,39,0.08)]"
      ref={headerRef}
    >
      <TopHeader />
      <Navbar />
    </div>
  );
};

export default Header;
