const router = require('express').Router();
const { query } = require('express-validator');
const { getUsers } = require('../controllers/userController');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

router.get(
  '/',
  protect,
  authorize(ROLES.ADMIN),
  [query('role').optional().isIn(Object.values(ROLES)).withMessage('Invalid role filter')],
  validate,
  getUsers
);

module.exports = router;
