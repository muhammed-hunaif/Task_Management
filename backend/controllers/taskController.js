const Task = require('../models/Task');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES, PAGINATION, SORT_ORDERS, TASK_DEFAULT_SORT } = require('../config/constants');

const POPULATE = [
  { path: 'assignedTo', select: 'name email role' },
  { path: 'createdBy', select: 'name email role' },
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isAdmin = (user) => user.role === ROLES.ADMIN;

// Ensures the assignee exists and is an Employee
const assertAssignableEmployee = async (userId) => {
  const assignee = await User.findById(userId);
  if (!assignee) throw new ApiError(400, 'Assigned user not found');
  if (assignee.role !== ROLES.EMPLOYEE) throw new ApiError(400, 'Tasks can only be assigned to employees');
};

// Loads a task and checks the current user may access it
const findAccessibleTask = async (id, user) => {
  const task = await Task.findById(id);
  if (!task) throw new ApiError(404, 'Task not found');
  if (!isAdmin(user) && String(task.assignedTo) !== String(user._id)) {
    throw new ApiError(403, 'You can only access tasks assigned to you');
  }
  return task;
};

// GET /api/tasks?page=&limit=&search=&status=&priority=&assignedTo=&sortBy=&order=
const getTasks = asyncHandler(async (req, res) => {
  const page = req.query.page || PAGINATION.DEFAULT_PAGE;
  const limit = req.query.limit || PAGINATION.DEFAULT_LIMIT;
  const {
    search,
    status,
    priority,
    assignedTo,
    sortBy = TASK_DEFAULT_SORT.sortBy,
    order = TASK_DEFAULT_SORT.order,
  } = req.query;

  const filter = {};
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  // Employees are always scoped to their own tasks; admins may filter by employee
  if (!isAdmin(req.user)) filter.assignedTo = req.user._id;
  else if (assignedTo) filter.assignedTo = assignedTo;

  const [total, tasks] = await Promise.all([
    Task.countDocuments(filter),
    Task.find(filter)
      .populate(POPULATE)
      .sort({ [sortBy]: order === SORT_ORDERS.ASC ? 1 : -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  res.json({
    success: true,
    tasks,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

// GET /api/tasks/:id
const getTaskById = asyncHandler(async (req, res) => {
  const task = await findAccessibleTask(req.params.id, req.user);
  await task.populate(POPULATE);
  res.json({ success: true, task });
});

// POST /api/tasks (Admin)
const createTask = asyncHandler(async (req, res) => {
  const { title, description, priority, status, dueDate, assignedTo } = req.body;
  await assertAssignableEmployee(assignedTo);

  const task = await Task.create({
    title,
    description,
    priority,
    status,
    dueDate,
    assignedTo,
    createdBy: req.user._id,
  });
  await task.populate(POPULATE);
  res.status(201).json({ success: true, task });
});

// PUT /api/tasks/:id (Admin)
const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const allowed = ['title', 'description', 'priority', 'status', 'dueDate', 'assignedTo'];
  if (req.body.assignedTo) await assertAssignableEmployee(req.body.assignedTo);

  allowed.forEach((field) => {
    if (req.body[field] !== undefined) task[field] = req.body[field];
  });

  await task.save();
  await task.populate(POPULATE);
  res.json({ success: true, task });
});

// PATCH /api/tasks/:id/status (Admin, or the assigned Employee)
const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await findAccessibleTask(req.params.id, req.user);
  task.status = req.body.status;
  await task.save();
  await task.populate(POPULATE);
  res.json({ success: true, task });
});

// DELETE /api/tasks/:id (Admin)
const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ success: true, message: 'Task deleted', id: task._id });
});

module.exports = { getTasks, getTaskById, createTask, updateTask, updateTaskStatus, deleteTask };
