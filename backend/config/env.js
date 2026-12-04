// Single source of truth for configuration: every process.env read happens here,
// with defaults and validation, so the rest of the code never hardcodes settings.
require('dotenv').config();
const jwt = require('jsonwebtoken');

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

const fail = (message) => {
  console.error(`Configuration error: ${message}`);
  process.exit(1);
};

const str = (name, fallback) => {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
};

const int = (name, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) => {
  const raw = str(name);
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) fail(`${name} must be an integer between ${min} and ${max}`);
  return n;
};

const duration = (name, fallback) => {
  const value = str(name, fallback);
  try {
    jwt.sign({}, 'validate', { expiresIn: value }); // throws on an invalid duration such as "15 minutes"
  } catch {
    fail(`${name} must be a duration like 15m, 1h or 7d (got "${value}")`);
  }
  return value;
};

// Required everywhere; CLIENT_URL is also required in production (no silent localhost fallback)
const required = ['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET', ...(isProd ? ['CLIENT_URL'] : [])];
const missing = required.filter((name) => !str(name));
if (missing.length) fail(`missing required environment variables: ${missing.join(', ')}`);

if (str('JWT_SECRET') === str('JWT_REFRESH_SECRET')) fail('JWT_SECRET and JWT_REFRESH_SECRET must be different');

const sameSite = str('COOKIE_SAME_SITE', 'lax').toLowerCase();
if (!['lax', 'strict', 'none'].includes(sameSite)) fail('COOKIE_SAME_SITE must be one of: lax, strict, none');

const DEV_CLIENT_URL = 'http://localhost:5173'; // Vite's default dev origin, used only outside production

const config = Object.freeze({
  nodeEnv: NODE_ENV,
  isProd,
  isDev: NODE_ENV === 'development',
  isTest: NODE_ENV === 'test',
  port: int('PORT', 5000, { min: 1, max: 65535 }),
  mongoUri: str('MONGO_URI'),
  clientUrls: str('CLIENT_URL', DEV_CLIENT_URL)
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
  jwt: Object.freeze({
    accessSecret: str('JWT_SECRET'),
    refreshSecret: str('JWT_REFRESH_SECRET'),
    accessExpiresIn: duration('ACCESS_TOKEN_EXPIRES_IN', '15m'),
    refreshExpiresIn: duration('REFRESH_TOKEN_EXPIRES_IN', '7d'),
  }),
  refreshReuseGraceMs: int('REFRESH_REUSE_GRACE_SECONDS', 30, { max: 300 }) * 1000,
  maxSessionsPerUser: int('MAX_SESSIONS_PER_USER', 10, { min: 1, max: 100 }),
  cookie: Object.freeze({
    sameSite,
    // Browsers reject SameSite=None cookies that are not Secure
    secure: isProd || sameSite === 'none',
  }),
  bcryptSaltRounds: int('BCRYPT_SALT_ROUNDS', 10, { min: 8, max: 15 }),
  adminSignupKey: str('ADMIN_SIGNUP_KEY', ''),
  jsonBodyLimit: str('JSON_BODY_LIMIT', '100kb'),
});

if (isProd && !config.adminSignupKey) {
  console.warn('Warning: ADMIN_SIGNUP_KEY is empty, so anyone can register as Admin');
}

module.exports = config;
