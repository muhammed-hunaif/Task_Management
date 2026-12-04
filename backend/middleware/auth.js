const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/tokens');

// Verifies the Bearer access token and attaches the current user to req.user
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) throw new ApiError(401, 'Not authorized, token missing', undefined, 'NO_ACCESS_TOKEN');

  const decoded = verifyAccessToken(token); // throws JsonWebTokenError / TokenExpiredError
  // Role is read from the database, so role changes apply without waiting for the token to expire
  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'Not authorized, user no longer exists');

  req.user = user;
  next();
});

// Restricts a route to the given roles, e.g. authorize('Admin')
const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    next();
  };

module.exports = { protect, authorize };
