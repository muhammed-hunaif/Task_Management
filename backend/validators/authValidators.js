const { body } = require('express-validator');
const { ROLES, LIMITS } = require('../config/constants');

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: LIMITS.NAME_MAX }).withMessage(`Name must be at most ${LIMITS.NAME_MAX} characters`),
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Enter a valid email').customSanitizer((v) => v.toLowerCase()),
  body('password').isLength({ min: LIMITS.PASSWORD_MIN }).withMessage(`Password must be at least ${LIMITS.PASSWORD_MIN} characters`),
  body('role')
    .optional()
    .isIn(Object.values(ROLES))
    .withMessage(`Role must be one of: ${Object.values(ROLES).join(', ')}`),
  body('adminKey').optional().isString(),
];

const loginRules = [
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Enter a valid email').customSanitizer((v) => v.toLowerCase()),
  body('password').notEmpty().withMessage('Password is required'),
];

module.exports = { registerRules, loginRules };
