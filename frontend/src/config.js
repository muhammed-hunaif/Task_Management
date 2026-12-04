// Runtime configuration. Every import.meta.env read happens here.

const DEV_API_URL = 'http://localhost:5000/api'; // matches the backend's default PORT, used only by `npm run dev`
const PROD_FALLBACK_API_URL = '/api'; // same-origin path served by the Vercel rewrite proxy

const resolveApiUrl = () => {
  const fromEnv = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '');
  if (fromEnv) return fromEnv;
  if (import.meta.env.DEV) return DEV_API_URL;
  console.warn(`VITE_API_URL is not set; falling back to "${PROD_FALLBACK_API_URL}"`);
  return PROD_FALLBACK_API_URL;
};

const toPositiveInt = (value, fallback) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

const config = Object.freeze({
  apiUrl: resolveApiUrl(),
  apiTimeoutMs: toPositiveInt(import.meta.env.VITE_API_TIMEOUT_MS, 20000),
});

export default config;
