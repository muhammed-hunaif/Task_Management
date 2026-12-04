const { body, param, query } = require('express-validator');
const { TASK_STATUSES, TASK_PRIORITIES } = require('../config/constants');

const idParam = [param('id').isMongoId().withMessage('Invalid task id')];

const createTaskRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 100 }).withMessage('Title must be at most 100 characters'),
  body('description').optional().trim().isLength({ max: 1000 }).withMessage('Description must be at most 1000 characters'),
  body('priority').optional().isIn(TASK_PRIORITIES).withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),
  body('status').optional().isIn(TASK_STATUSES).withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
  body('dueDate').notEmpty().withMessage('Due date is required').isISO8601().withMessage('Due date must be a valid date'),
  body('assignedTo').notEmpty().withMessage('Assigned employee is required').isMongoId().withMessage('Invalid assigned user id'),
];

const updateTaskRules = [
  ...idParam,
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty').isLength({ max: 100 }).withMessage('Title must be at most 100 characters'),
  body('description').optional().trim().isLength({ max: 1000 }).withMessage('Description must be at most 1000 characters'),
  body('priority').optional().isIn(TASK_PRIORITIES).withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),
  body('status').optional().isIn(TASK_STATUSES).withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
  body('dueDate').optional().isISO8601().withMessage('Due date must be a valid date'),
  body('assignedTo').optional().isMongoId().withMessage('Invalid assigned user id'),
];

const updateStatusRules = [
  ...idParam,
  body('status').notEmpty().withMessage('Status is required').isIn(TASK_STATUSES).withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
];

const listTaskRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100').toInt(),
  query('search').optional().isString().trim().isLength({ max: 100 }),
  query('status').optional({ values: 'falsy' }).isIn(TASK_STATUSES).withMessage('Invalid status filter'),
  query('priority').optional({ values: 'falsy' }).isIn(TASK_PRIORITIES).withMessage('Invalid priority filter'),
  query('assignedTo').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid assignedTo filter'),
  query('sortBy').optional().isIn(['createdAt', 'dueDate', 'title', 'priority', 'status']).withMessage('Invalid sortBy'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('order must be asc or desc'),
];

module.exports = { idParam, createTaskRules, updateTaskRules, updateStatusRules, listTaskRules };
