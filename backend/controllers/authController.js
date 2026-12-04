const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signAccessToken } = require('../utils/tokens');
const { setRefreshCookie, clearRefreshCookie, readRefreshCookie } = require('../utils/refreshCookie');
const { createSession, rotateSession, revokeSession } = require('../services/sessionService');
const config = require('../config/env');
const { ROLES, LIMITS } = require('../config/constants');

const publicUser = (user) => ({ _id: user._id, name: user.name, email: user.email, role: user.role });

// Starts a session: refresh token -> HttpOnly cookie, access token -> JSON body
const sendNewSession = async (req, res, user, status = 200) => {
  // Logging in again from the same browser replaces (and revokes) its previous session
  const previous = readRefreshCookie(req);
  if (previous) await revokeSession(previous);

  const { refreshToken, expiresAt } = await createSession(user._id, (req.get('user-agent') || '').slice(0, LIMITS.USER_AGENT_MAX));
  setRefreshCookie(res, refreshToken, expiresAt);
  res.status(status).json({ success: true, accessToken: signAccessToken(user), user: publicUser(user) });
};

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = ROLES.EMPLOYEE, adminKey } = req.body;

  // Admin sign-up is gated by ADMIN_SIGNUP_KEY when it is configured
  if (role === ROLES.ADMIN && config.adminSignupKey && adminKey !== config.adminSignupKey) {
    throw new ApiError(403, 'Invalid admin key');
  }

  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, 'An account with this email already exists');

  const user = await User.create({ name, email, password, role });
  await sendNewSession(req, res, user, 201);
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  await sendNewSession(req, res, user);
});

// POST /api/auth/refresh — rotates the refresh cookie and returns a fresh access token
const refresh = asyncHandler(async (req, res) => {
  const token = readRefreshCookie(req);
  if (!token) throw new ApiError(401, 'Not logged in', undefined, 'NO_REFRESH_TOKEN');

  let rotated;
  try {
    rotated = await rotateSession(token);
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }

  const { user, refreshToken, expiresAt } = rotated;
  if (refreshToken) setRefreshCookie(res, refreshToken, expiresAt);
  res.json({ success: true, accessToken: signAccessToken(user), user: publicUser(user) });
});

// POST /api/auth/logout — revokes the server-side session and clears the cookie (idempotent)
const logout = asyncHandler(async (req, res) => {
  const token = readRefreshCookie(req);
  if (token) await revokeSession(token);
  clearRefreshCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
});

module.exports = { register, login, refresh, logout, getMe };
