const REFRESH_COOKIE = 'tms_refresh';

const cookieOptions = () => {
  const sameSite = (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase();
  return {
    httpOnly: true, // not readable from JavaScript
    // Browsers reject SameSite=None cookies that are not Secure
    secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
    sameSite,
    path: '/api/auth', // only sent to /api/auth/refresh and /api/auth/logout
  };
};

const setRefreshCookie = (res, token, expiresAt) =>
  res.cookie(REFRESH_COOKIE, token, { ...cookieOptions(), expires: expiresAt });

// Must use the same path/sameSite/secure attributes or the browser will not remove it
const clearRefreshCookie = (res) => res.clearCookie(REFRESH_COOKIE, cookieOptions());

const readRefreshCookie = (req) => req.cookies?.[REFRESH_COOKIE];

module.exports = { REFRESH_COOKIE, setRefreshCookie, clearRefreshCookie, readRefreshCookie };
