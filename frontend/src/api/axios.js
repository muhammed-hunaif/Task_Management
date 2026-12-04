import axios from 'axios';
import config from '../config';

const baseURL = config.apiUrl;
const timeout = config.apiTimeoutMs;

/* ------------------------------------------------------------------ *
 * Access token: kept ONLY in memory (never localStorage/sessionStorage),
 * so an XSS payload cannot lift a long-lived credential from storage.
 * The refresh token lives in an HttpOnly cookie the browser sends to /api/auth.
 * ------------------------------------------------------------------ */
let accessToken = null;
export const getAccessToken = () => accessToken;
export const setAccessToken = (token) => {
  accessToken = token || null;
};

const api = axios.create({
  baseURL,
  withCredentials: true, // send/receive the refresh cookie
  headers: { 'Content-Type': 'application/json' },
  timeout,
});

// Bare client without interceptors for refresh/logout, so a failing refresh can never recurse
export const authClient = axios.create({ baseURL, withCredentials: true, timeout });

/* AuthContext registers these so the interceptor can update React state */
const handlers = { refreshed: () => {}, expired: () => {} };
export const setSessionHandlers = ({ refreshed, expired }) => {
  if (refreshed) handlers.refreshed = refreshed;
  if (expired) handlers.expired = expired;
};

/**
 * Single-flight refresh. While a refresh is in progress every caller (the
 * app-load bootstrap, and every request that failed with 401) awaits the SAME
 * promise. That is the queue: concurrent failures trigger exactly one
 * POST /auth/refresh and are all retried once it settles.
 */
let refreshPromise = null;
export const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = authClient
      .post('/auth/refresh')
      .then(({ data }) => {
        setAccessToken(data.accessToken);
        handlers.refreshed(data.user);
        return data;
      })
      .catch((error) => {
        setAccessToken(null);
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

// Attach the in-memory access token to every request
api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// Endpoints whose 401 means "bad credentials", not "access token expired"
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const shouldRefresh =
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !NO_REFRESH.some((path) => original.url?.includes(path));

    if (!shouldRefresh) return Promise.reject(error);
    original._retry = true; // retry each request at most once

    try {
      // If another request already refreshed while this one was in flight, reuse that token
      const sentToken = String(original.headers?.Authorization || '').replace('Bearer ', '');
      if (!accessToken || sentToken === accessToken) await refreshSession();
      original.headers.Authorization = `Bearer ${accessToken}`;
      return api(original);
    } catch (refreshError) {
      // Log out only when the server rejected the refresh token (401/403).
      // A network blip leaves the session in place, and the next request will try again.
      const status = refreshError.response?.status;
      if (status === 401 || status === 403) handlers.expired();
      return Promise.reject(refreshError.response ? refreshError : error);
    }
  }
);

// Extracts a readable message from an Axios error
export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  (error?.code === 'ECONNABORTED' ? 'Request timed out' : null) ||
  (error?.request && !error.response ? 'Cannot reach the server. Is the API running?' : null) ||
  error?.message ||
  'Something went wrong';

export default api;
