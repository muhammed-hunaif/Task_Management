// Domain constants. Mirrors backend/config/constants.js and must stay in sync.

export const ROLES = Object.freeze({ ADMIN: 'Admin', EMPLOYEE: 'Employee' });

export const TASK_STATUS = Object.freeze({
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
});
export const STATUSES = Object.freeze(Object.values(TASK_STATUS));

export const TASK_PRIORITY = Object.freeze({ LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' });
export const PRIORITIES = Object.freeze(Object.values(TASK_PRIORITY));

export const TASK_DEFAULTS = Object.freeze({ status: TASK_STATUS.PENDING, priority: TASK_PRIORITY.MEDIUM });

export const LIMITS = Object.freeze({
  NAME_MAX: 50,
  PASSWORD_MIN: 6,
  TITLE_MAX: 100,
  DESCRIPTION_MAX: 1000,
  SEARCH_MAX: 100,
});

export const TASK_DEFAULT_LIST = Object.freeze({ sortBy: 'createdAt', order: 'desc' });

export const UI = Object.freeze({
  TASKS_PAGE_SIZE: 10,
  RECENT_TASKS_COUNT: 5,
  SEARCH_DEBOUNCE_MS: 400,
  NOTICE_TIMEOUT_MS: 3000,
});

export const ROUTES = Object.freeze({
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  TASKS: '/tasks',
});
