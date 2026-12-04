const mongoose = require('mongoose');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { signRefreshToken, verifyRefreshToken, hashToken } = require('../utils/tokens');

const MAX_SESSIONS_PER_USER = 10;
const graceMs = () => Number(process.env.REFRESH_REUSE_GRACE_SECONDS ?? 30) * 1000;

const sessionExpired = () => new ApiError(401, 'Session expired, please log in again', undefined, 'SESSION_EXPIRED');

const toObjectId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw sessionExpired();
  return new mongoose.Types.ObjectId(String(id));
};

/**
 * Starts a new session (one per login/device) and returns its refresh token.
 * Expired sessions are pruned and only the newest MAX_SESSIONS_PER_USER are kept.
 */
const createSession = async (userId, userAgent = '') => {
  const sid = new mongoose.Types.ObjectId();
  const { token, expiresAt } = signRefreshToken(userId, sid);
  const now = new Date();

  await User.updateOne({ _id: userId }, { $pull: { sessions: { expiresAt: { $lte: now } } } });
  await User.updateOne(
    { _id: userId },
    {
      $push: {
        sessions: {
          $each: [{ _id: sid, tokenHash: hashToken(token), expiresAt, userAgent: userAgent.slice(0, 200), lastUsedAt: now }],
          $slice: -MAX_SESSIONS_PER_USER,
        },
      },
    }
  );

  return { refreshToken: token, expiresAt };
};

/**
 * Validates a refresh token and rotates it.
 * - The current token is swapped atomically (compare-and-set on its hash), so two requests can never both rotate it.
 * - If a concurrent request already rotated it a moment ago (inside the grace window), the caller still gets a
 *   new access token but no new cookie: the browser already received the rotated one from the sibling response.
 * - Any other reuse of an old token is treated as theft and the whole session is revoked.
 * Returns { user, refreshToken|null, expiresAt|null }.
 */
const rotateSession = async (presentedToken) => {
  let payload;
  try {
    payload = verifyRefreshToken(presentedToken);
  } catch {
    throw sessionExpired();
  }

  const userId = toObjectId(payload.id);
  const sid = toObjectId(payload.sid);
  const presentedHash = hashToken(presentedToken);
  const now = new Date();
  const { token: nextToken, expiresAt } = signRefreshToken(userId, sid);

  const result = await User.updateOne(
    { _id: userId, sessions: { $elemMatch: { _id: sid, tokenHash: presentedHash, expiresAt: { $gt: now } } } },
    {
      $set: {
        'sessions.$.tokenHash': hashToken(nextToken),
        'sessions.$.prevTokenHash': presentedHash,
        'sessions.$.rotatedAt': now,
        'sessions.$.lastUsedAt': now,
        'sessions.$.expiresAt': expiresAt,
      },
    }
  );

  const user = await User.findById(userId).select('+sessions');
  if (!user) throw sessionExpired();

  if (result.modifiedCount === 1) return { user, refreshToken: nextToken, expiresAt };

  const session = user.sessions.id(sid);
  if (!session) throw sessionExpired(); // logged out, pruned or revoked

  const withinGrace = session.rotatedAt && now - session.rotatedAt <= graceMs();
  if (session.prevTokenHash === presentedHash && withinGrace) {
    return { user, refreshToken: null, expiresAt: null };
  }

  // A rotated-out token was replayed: revoke this session so neither party can continue it
  await User.updateOne({ _id: userId }, { $pull: { sessions: { _id: sid } } });
  console.warn(`Refresh token reuse detected for user ${userId}, session ${sid} revoked`);
  throw sessionExpired();
};

/** Removes the session the refresh token belongs to. Works even if the token has expired. */
const revokeSession = async (presentedToken) => {
  try {
    const { id, sid } = verifyRefreshToken(presentedToken, { ignoreExpiration: true });
    await User.updateOne({ _id: toObjectId(id) }, { $pull: { sessions: { _id: toObjectId(sid) } } });
  } catch {
    // Invalid/tampered token: nothing to revoke
  }
};

module.exports = { createSession, rotateSession, revokeSession };
