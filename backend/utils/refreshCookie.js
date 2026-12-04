const config = require('../config/env');
const { REFRESH_COOKIE } = require('../config/constants');

const cookieOptions = () => ({
  httpOnly: true, // not readable from JavaScript
  secure: config.cookie.secure,
  sameSite: config.cookie.sameSite,
  path: REFRESH_COOKIE.PATH, // only sent to /api/auth/refresh and /api/auth/logout
});

const setRefreshCookie = (res, token, expiresAt) =>
  res.cookie(REFRESH_COOKIE.NAME, token, { ...cookieOptions(), expires: expiresAt });

// Must use the same path/sameSite/secure attributes or the browser will not remove it
const clearRefreshCookie = (res) => res.clearCookie(REFRESH_COOKIE.NAME, cookieOptions());

const readRefreshCookie = (req) => req.cookies?.[REFRESH_COOKIE.NAME];

module.exports = { setRefreshCookie, clearRefreshCookie, readRefreshCookie };
