import {
  Bell,
  Camera,
  Lock,
  LogOut,
  Settings,
  ShoppingBag,
  Store,
  Truck,
  User,
  LifeBuoy,
  RefreshCcw,
} from "lucide-react";

export const CATEGORY_MENU_OPEN_DELAY_MS = 350;
export const CATEGORY_MENU_CLOSE_DELAY_MS = 160;
export const HEADER_HEIGHT_VAR = "--customer-header-height";

export const dropdownIconMap = {
  bell: Bell,
  camera: Camera,
  lock: Lock,
  logOut: LogOut,
  settings: Settings,
  shoppingBag: ShoppingBag,
  store: Store,
  truck: Truck,
  user: User,
  lifeBuoy: LifeBuoy,
  refreshCcw: RefreshCcw,
};

export const navbarIconLabels = {
  IN: "Deliver to address",
  Word: "Language and region",
  Account: "Account",
  Cart: "Cart",
};

export const baseAccountMenuItems = [
  { label: "My Profile", path: "/account/profile", icon: "user" },
  { label: "My Orders", path: "/orders", icon: "shoppingBag" },
  { label: "Returns & Refunds", path: "/returns-refunds", icon: "refreshCcw" },
  { label: "Wallet", path: "/wallet", icon: "lock" },
  { label: "Notifications", path: "/notifications", icon: "bell" },
  // { label: "Settings", path: "/notification-preferences", icon: "settings" },
  { label: "Sign Out", path: "/sign-out", icon: "logOut" },
];

export const DEFAULT_TOP_NAV_LINKS = [
  { name: "Deals", path: "/deals" },
  { name: "Shop by Brand", path: "/brand-outlet" },
];

export const DEFAULT_FASHION_MENU = { leftSections: [], promo: null };
