const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('../config/env');
const { ROLES, LIMITS } = require('../config/constants');

// One entry per logged-in device. Only hashes of refresh tokens are stored.
const sessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    prevTokenHash: { type: String }, // previous token, accepted briefly to absorb concurrent refreshes
    rotatedAt: { type: Date },
    expiresAt: { type: Date, required: true },
    lastUsedAt: { type: Date },
    userAgent: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: LIMITS.NAME_MAX,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: LIMITS.PASSWORD_MIN,
      select: false, // never returned unless explicitly requested
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.EMPLOYEE,
    },
    sessions: {
      type: [sessionSchema],
      select: false, // never returned unless explicitly requested
      default: [],
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(config.bcryptSaltRounds);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = function matchPassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.sessions;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
