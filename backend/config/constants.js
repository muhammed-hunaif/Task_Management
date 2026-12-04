// Domain constants shared by models, validators and controllers.
// The frontend mirrors these in frontend/src/constants.js and must stay in sync.

const ROLES = Object.freeze({ ADMIN: 'Admin', EMPLOYEE: 'Employee' });

const TASK_STATUS = Object.freeze({
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
});
const TASK_STATUSES = Object.freeze(Object.values(TASK_STATUS));

const TASK_PRIORITY = Object.freeze({ LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' });
const TASK_PRIORITIES = Object.freeze(Object.values(TASK_PRIORITY));

const TASK_DEFAULTS = Object.freeze({ status: TASK_STATUS.PENDING, priority: TASK_PRIORITY.MEDIUM });

const LIMITS = Object.freeze({
  NAME_MAX: 50,
  PASSWORD_MIN: 6,
  TITLE_MAX: 100,
  DESCRIPTION_MAX: 1000,
  SEARCH_MAX: 100,
  USER_AGENT_MAX: 200,
});

const PAGINATION = Object.freeze({ DEFAULT_PAGE: 1, DEFAULT_LIMIT: 10, MAX_LIMIT: 100 });

// Fields whose natural order is meaningful (status/priority would sort alphabetically, so they are excluded)
const TASK_SORT_FIELDS = Object.freeze(['createdAt', 'updatedAt', 'dueDate', 'title']);
const SORT_ORDERS = Object.freeze({ ASC: 'asc', DESC: 'desc' });
const TASK_DEFAULT_SORT = Object.freeze({ sortBy: 'createdAt', order: SORT_ORDERS.DESC });

const REFRESH_COOKIE = Object.freeze({ NAME: 'tms_refresh', PATH: '/api/auth' });

module.exports = {
  ROLES,
  TASK_STATUS,
  TASK_STATUSES,
  TASK_PRIORITY,
  TASK_PRIORITIES,
  TASK_DEFAULTS,
  LIMITS,
  PAGINATION,
  TASK_SORT_FIELDS,
  SORT_ORDERS,
  TASK_DEFAULT_SORT,
  REFRESH_COOKIE,
};
