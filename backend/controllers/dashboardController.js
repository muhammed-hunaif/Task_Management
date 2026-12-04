const Task = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../config/constants');

// GET /api/dashboard/stats — Admin: all tasks, Employee: own tasks
const getStats = asyncHandler(async (req, res) => {
  const match = req.user.role === ROLES.ADMIN ? {} : { assignedTo: req.user._id };

  const grouped = await Task.aggregate([
    { $match: match },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const byStatus = Object.fromEntries(grouped.map((g) => [g._id, g.count]));
  const stats = {
    total: grouped.reduce((sum, g) => sum + g.count, 0),
    pending: byStatus.Pending || 0,
    inProgress: byStatus['In Progress'] || 0,
    completed: byStatus.Completed || 0,
  };

  res.json({ success: true, stats });
});

module.exports = { getStats };
