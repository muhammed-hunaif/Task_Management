const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const accessTtl = () => process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const refreshTtl = () => process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';

// Short-lived token sent in the JSON body and kept in memory by the client
const signAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: accessTtl() });

const verifyAccessToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

// Long-lived token sent only as an HttpOnly cookie. `sid` identifies the server-side session;
// a random `jti` makes every rotated token unique.
const signRefreshToken = (userId, sid) => {
  const token = jwt.sign({ id: String(userId), sid: String(sid) }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: refreshTtl(),
    jwtid: crypto.randomUUID(),
  });
  const { exp } = jwt.decode(token);
  return { token, expiresAt: new Date(exp * 1000) };
};

const verifyRefreshToken = (token, options) => jwt.verify(token, process.env.JWT_REFRESH_SECRET, options);

// Only a SHA-256 hash of the refresh token is stored, so a database leak cannot be replayed
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = { signAccessToken, verifyAccessToken, signRefreshToken, verifyRefreshToken, hashToken };
