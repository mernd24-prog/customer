import { createInFlightDeduper, stableRequestKey } from "../utils/requests/inFlight";
import axios from "axios";
import { endpoints } from "./endpoints";
import { normalizeApiError, normalizeApiResponse } from "./normalizeApiError";
import { tokenStorage } from "./tokenStorage";
import {
  createCacheKey,
  getCache,
  removeCache,
  setCache,
} from "../utils/cache";

const getDefaultApiBaseUrl = () => {
  if (typeof window === "undefined") return "http://localhost:4000";
  return `${window.location.protocol}//${window.location.hostname}:4000`;
};

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || getDefaultApiBaseUrl()
).replace(/\/+$/, "");

const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS || 15000);
const API_READ_TIMEOUT_MS = Number(
  import.meta.env.VITE_API_READ_TIMEOUT_MS || 7000,
);
const buildApiUrl = (path = "") =>
  `${API_BASE_URL}/${String(path).replace(/^\/+/, "")}`;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    Pragma: "no-cache",
  },
});

const shareInFlightRequest = createInFlightDeduper();
let refreshPromise = null;
const pendingCachedGetRequests = new Map();
let serviceUnavailable = false;
let availabilityCheckPromise = null;
        
export const getServiceFailureKind = (error = {}) => {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "offline";
  }
  if (["ECONNABORTED", "ETIMEDOUT"].includes(error?.code)) return "timeout";
  if (error?.code === "ERR_NETWORK" || (!error?.response && error?.request)) {
    return "unavailable";
  }
  if ([502, 504].includes(error?.response?.status)) return "unavailable";
  if (error?.response?.status === 503) {
    const data = error?.response?.data || {};
    const code = data?.code || data?.error?.code || "";
    const retryAfter = error?.response?.headers?.["retry-after"];
    if (
      retryAfter ||
      [
        "MAINTENANCE",
        "SERVICE_UNAVAILABLE",
        "DATABASE_UNAVAILABLE",
        "DATABASE_TIMEOUT",
      ].includes(code)
    ) {
      return "maintenance";
    }
  }
  return null;
};

export const isServiceUnavailable = () => serviceUnavailable;

const publishServiceAvailability = (available, detail = {}) => {
  if (typeof window === "undefined") return;
  if (available && !serviceUnavailable) return;
  serviceUnavailable = !available;
  window.dispatchEvent(
    new CustomEvent("service:availability", {
      detail: { available, ...detail },
    }),
  );
};

export const checkBackendAvailability = () => {
  if (availabilityCheckPromise) return availabilityCheckPromise;
  availabilityCheckPromise = (async () => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      publishServiceAvailability(false, { kind: "offline" });
      return false;
    }
    try {
      // Readiness includes database connectivity; /health only checks the process.
      await axios.get(`${API_BASE_URL}/ready`, {
        timeout: Math.min(API_TIMEOUT_MS, 8000),
        headers: { "Cache-Control": "no-store" },
      });
      publishServiceAvailability(true);
      return true;
    } catch (error) {
      publishServiceAvailability(false, {
        kind: getServiceFailureKind(error) || "unavailable",
      });
      return false;
    }
  })().finally(() => { availabilityCheckPromise = null; });
  return availabilityCheckPromise;
};

const FORCE_LOGOUT_CODES = new Set([
  "USER_NOT_FOUND",
  "USER_INACTIVE",
  "USER_BLOCKED",
  "USER_DELETED",
  "TOKEN_EXPIRED",
  "TOKEN_INVALID",
  "ROLE_CHANGED",
  "ROLE_INACTIVE",
  "PERMISSION_REMOVED",
  "SESSION_INVALID",
  "FORCE_LOGOUT",
]);

const FORCE_LOGOUT_MESSAGES = {
  USER_NOT_FOUND:
    "Your account no longer exists. Please contact administrator.",
  USER_DELETED: "Your account has been removed. Please contact administrator.",
  USER_INACTIVE:
    "Your account has been deactivated. Please contact administrator.",
  USER_BLOCKED: "Your account has been blocked. Please contact support.",
  TOKEN_EXPIRED: "Your session has expired. Please login again.",
  TOKEN_INVALID: "Invalid session. Please login again.",
  ROLE_CHANGED: "Your role was changed. Please login again.",
  ROLE_INACTIVE: "Your role is no longer active. Please contact administrator.",
  PERMISSION_REMOVED: "Your permissions were updated. Please login again.",
  SESSION_INVALID: "Your session is no longer valid. Please login again.",
  FORCE_LOGOUT: "Please login again to continue.",
};

const getAuthCode = (error = {}) => {
  const data = error?.response?.data || error?.data || error || {};
  return data?.code || data?.error?.code || null;
};

const getAuthMessage = (error = {}) => {
  const data = error?.response?.data || error?.data || error || {};
  const code = getAuthCode(error);
  return (
    data?.message ||
    data?.error?.message ||
    FORCE_LOGOUT_MESSAGES[code] ||
    "Your session has expired. Please login again."
  );
};

const forceLogout = (error = {}) => {
  const code = getAuthCode(error) || "SESSION_INVALID";
  const message = getAuthMessage(error);
  tokenStorage.clear();
  localStorage.setItem("logoutReason", JSON.stringify({ code, message }));
  window.dispatchEvent(
    new CustomEvent("auth:logout", { detail: { code, message } }),
  );
};

const isPublicAuthEndpoint = (url = "") =>
  [
    endpoints.auth.login,
    endpoints.auth.register,
    endpoints.auth.registerOtp,
    endpoints.auth.verifyRegistration,
    endpoints.auth.social,
    endpoints.auth.sendOtp,
    endpoints.auth.verifyOtp,
    endpoints.auth.resendOtp,
    endpoints.auth.otpAuth,
    endpoints.auth.forgotPassword,
    endpoints.auth.resetPassword,
  ].some((endpoint) => String(url || "").includes(endpoint));

const requestWithReadRetry = async (config) => {
  // Retrying a failed public read doubles the time a skeleton remains on
  // screen. Let callers render cached/static content and retry explicitly.
  return api.request(config);
};

api.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  config.headers["Cache-Control"] = "no-store";
  config.headers.Pragma = "no-cache";
  const token = tokenStorage.getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (
    typeof globalThis.FormData !== "undefined" &&
    config.data instanceof globalThis.FormData
  ) {
    if (typeof config.headers?.delete === "function") {
      config.headers.delete("Content-Type");
    } else if (config.headers) {
      delete config.headers["Content-Type"];
      delete config.headers["content-type"];
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (serviceUnavailable && !response.config?._skipServiceAvailability) {
      void checkBackendAvailability();
    }
    return response;
  },
  async (error) => {
    const failureKind = getServiceFailureKind(error);
    if (failureKind && !error.config?._skipServiceAvailability) {
      // A single slow endpoint is not proof of a site-wide outage.
      // Keep the endpoint error, but confirm readiness before blocking the site.
      void checkBackendAvailability();
    }
    const originalRequest = error.config;
    if (isPublicAuthEndpoint(originalRequest?.url)) {
      return Promise.reject(error);
    }
    const authCode = getAuthCode(error);
    const shouldForceLogout =
      FORCE_LOGOUT_CODES.has(authCode) || error?.response?.status === 401;
    if (
      error?.response?.status !== 401 ||
      (authCode &&
        authCode !== "TOKEN_EXPIRED" &&
        authCode !== "TOKEN_INVALID") ||
      originalRequest?._retry ||
      originalRequest?.url === endpoints.auth.refresh
    ) {
      if (
        shouldForceLogout &&
        originalRequest?.url !== endpoints.auth.refresh
      ) {
        forceLogout(error);
      }
      return Promise.reject(error);
    }

    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) {
      forceLogout(error);
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    try {
      refreshPromise =
        refreshPromise ||
        axios
          .post(buildApiUrl(endpoints.auth.refresh), { refreshToken })
          .then((response) => normalizeApiResponse(response).data);
      const session = await refreshPromise;
      refreshPromise = null;
      const tokens = session?.tokens || session || {};
      tokenStorage.setTokens(tokens);
      originalRequest.headers.Authorization = `Bearer ${tokens?.accessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      refreshPromise = null;
      forceLogout(refreshError);
      return Promise.reject(refreshError);
    }
  },
);

export async function apiRequest({
  method = "get",
  url,
  data,
  params,
  cache = false,
  cacheTtl,
  cacheKey,
  dedupe = false,
}) {
  const normalizedMethod = method.toLowerCase();
  const shouldCache = cache && normalizedMethod === "get";
  const resolvedCacheKey =
    cacheKey || createCacheKey("api", [normalizedMethod, url, params]);

  let staleCachedResult;
  if (shouldCache) {
    staleCachedResult = getCache(resolvedCacheKey, {
      allowExpired: true,
      fallback: undefined,
    });
    const cached = getCache(resolvedCacheKey);
    if (cached) return cached;

    const pending = pendingCachedGetRequests.get(resolvedCacheKey);
    if (pending) return pending;
  }

  const execute = async () => {
    const response = await requestWithReadRetry({
      method,
      url,
      data,
      params,
      timeout:
        normalizedMethod === "get" ? API_READ_TIMEOUT_MS : API_TIMEOUT_MS,
    });
    const result = normalizeApiResponse(response);

    if (shouldCache) {
      setCache(resolvedCacheKey, result, { ttl: cacheTtl });
    } else if (normalizedMethod !== "get") {
      removeCache(resolvedCacheKey);
    }

    return result;
  };
  // Opt in only for reads and non-mutating pricing quotes, scoped to session.
  const requestPromise = dedupe
    ? shareInFlightRequest(stableRequestKey([tokenStorage.getAccessToken() || 'guest', normalizedMethod, url, params, data]), execute)
    : execute();

  if (shouldCache) {
    pendingCachedGetRequests.set(resolvedCacheKey, requestPromise);
  }

  try {
    return await requestPromise;
  } catch (error) {
    if (shouldCache && staleCachedResult !== undefined) {
      return staleCachedResult;
    }
    throw new Error(normalizeApiError(error));
  } finally {
    if (shouldCache && pendingCachedGetRequests.get(resolvedCacheKey) === requestPromise) {
      pendingCachedGetRequests.delete(resolvedCacheKey);
    }
  }
}

export default api;
