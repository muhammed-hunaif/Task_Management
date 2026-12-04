const ROLES = Object.freeze({ ADMIN: 'Admin', EMPLOYEE: 'Employee' });
const TASK_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed']);
const TASK_PRIORITIES = Object.freeze(['Low', 'Medium', 'High']);

module.exports = { ROLES, TASK_STATUSES, TASK_PRIORITIES };
