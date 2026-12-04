const { body, param, query } = require('express-validator');
const {
  TASK_STATUSES,
  TASK_PRIORITIES,
  LIMITS,
  PAGINATION,
  TASK_SORT_FIELDS,
  SORT_ORDERS,
} = require('../config/constants');

const titleMsg = `Title must be at most ${LIMITS.TITLE_MAX} characters`;
const descriptionMsg = `Description must be at most ${LIMITS.DESCRIPTION_MAX} characters`;

const idParam = [param('id').isMongoId().withMessage('Invalid task id')];

const createTaskRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: LIMITS.TITLE_MAX }).withMessage(titleMsg),
  body('description').optional().trim().isLength({ max: LIMITS.DESCRIPTION_MAX }).withMessage(descriptionMsg),
  body('priority').optional().isIn(TASK_PRIORITIES).withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),
  body('status').optional().isIn(TASK_STATUSES).withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
  body('dueDate').notEmpty().withMessage('Due date is required').isISO8601().withMessage('Due date must be a valid date'),
  body('assignedTo').notEmpty().withMessage('Assigned employee is required').isMongoId().withMessage('Invalid assigned user id'),
];

const updateTaskRules = [
  ...idParam,
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty').isLength({ max: LIMITS.TITLE_MAX }).withMessage(titleMsg),
  body('description').optional().trim().isLength({ max: LIMITS.DESCRIPTION_MAX }).withMessage(descriptionMsg),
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
  query('limit')
    .optional()
    .isInt({ min: 1, max: PAGINATION.MAX_LIMIT })
    .withMessage(`limit must be between 1 and ${PAGINATION.MAX_LIMIT}`)
    .toInt(),
  query('search').optional().isString().trim().isLength({ max: LIMITS.SEARCH_MAX }).withMessage(`search must be at most ${LIMITS.SEARCH_MAX} characters`),
  query('status').optional({ values: 'falsy' }).isIn(TASK_STATUSES).withMessage('Invalid status filter'),
  query('priority').optional({ values: 'falsy' }).isIn(TASK_PRIORITIES).withMessage('Invalid priority filter'),
  query('assignedTo').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid assignedTo filter'),
  query('sortBy').optional().isIn(TASK_SORT_FIELDS).withMessage(`sortBy must be one of: ${TASK_SORT_FIELDS.join(', ')}`),
  query('order').optional().isIn(Object.values(SORT_ORDERS)).withMessage('order must be asc or desc'),
];

module.exports = { idParam, createTaskRules, updateTaskRules, updateStatusRules, listTaskRules };
