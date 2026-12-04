const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

// Short-lived token sent in the JSON body and kept in memory by the client
const signAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, config.jwt.accessSecret, { expiresIn: config.jwt.accessExpiresIn });

const verifyAccessToken = (token) => jwt.verify(token, config.jwt.accessSecret);

// Long-lived token sent only as an HttpOnly cookie. `sid` identifies the server-side session;
// a random `jti` makes every rotated token unique.
const signRefreshToken = (userId, sid) => {
  const token = jwt.sign({ id: String(userId), sid: String(sid) }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
    jwtid: crypto.randomUUID(),
  });
  const { exp } = jwt.decode(token);
  return { token, expiresAt: new Date(exp * 1000) };
};

const verifyRefreshToken = (token, options) => jwt.verify(token, config.jwt.refreshSecret, options);

// Only a SHA-256 hash of the refresh token is stored, so a database leak cannot be replayed
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = { signAccessToken, verifyAccessToken, signRefreshToken, verifyRefreshToken, hashToken };
