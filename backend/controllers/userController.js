const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/users?role=Employee  (Admin only) — used for assignment and filter dropdowns
const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;

  const users = await User.find(filter).select('name email role').sort({ name: 1 });
  res.json({ success: true, count: users.length, users });
});

module.exports = { getUsers };
