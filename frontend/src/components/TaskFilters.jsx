import { LIMITS, PRIORITIES, STATUSES } from '../constants';

export default function TaskFilters({ filters, onChange, onReset, employees, showAssignee }) {
  const set = (e) => onChange({ [e.target.name]: e.target.value });
  const hasActive = filters.search || filters.status || filters.priority || filters.assignedTo;

  return (
    <div className={`grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 ${showAssignee ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
      <div className="relative sm:col-span-2 lg:col-span-2">
        <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
        </svg>
        <input
          name="search"
          className="input pl-9"
          placeholder="Search by title…"
          value={filters.search}
          maxLength={LIMITS.SEARCH_MAX}
          onChange={set}
          aria-label="Search by title"
        />
      </div>
      <select name="status" className="input" value={filters.status} onChange={set} aria-label="Filter by status">
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select name="priority" className="input" value={filters.priority} onChange={set} aria-label="Filter by priority">
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
      </select>
      {showAssignee && (
        <select name="assignedTo" className="input" value={filters.assignedTo} onChange={set} aria-label="Filter by employee">
          <option value="">All employees</option>
          {employees.map((e) => (
            <option key={e._id} value={e._id}>
              {e.name}
            </option>
          ))}
        </select>
      )}
      {hasActive && (
        <button onClick={onReset} className="text-left text-sm font-medium text-indigo-600 hover:text-indigo-700 sm:col-span-2 lg:col-span-full">
          Clear filters
        </button>
      )}
    </div>
  );
}
