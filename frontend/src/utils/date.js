import { TASK_STATUS } from '../constants';

// Due dates are calendar days. The <input type="date"> value "YYYY-MM-DD" is stored by the API as
// midnight UTC, so the calendar day is always read in UTC to avoid off-by-one shifts in any timezone.

/** ISO date string -> "YYYY-MM-DD" for <input type="date"> */
export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

/** Today's calendar day in the user's local timezone, as "YYYY-MM-DD" */
const todayLocal = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Human-readable due date in the user's locale, e.g. "Dec 31, 2026" */
export const formatDueDate = (value) =>
  new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** A task is overdue once its due day has passed locally and it is not completed */
export const isOverdue = (task) => task.status !== TASK_STATUS.COMPLETED && toDateInput(task.dueDate) < todayLocal();
