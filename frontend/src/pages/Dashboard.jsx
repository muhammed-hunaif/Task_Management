import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchStats } from '../api/dashboard';
import { fetchTasks } from '../api/tasks';
import { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import StatCard from '../components/StatCard.jsx';
import Alert from '../components/Alert.jsx';
import { PriorityBadge, StatusBadge } from '../components/Badges.jsx';
import { ROUTES, TASK_DEFAULT_LIST, TASK_STATUS, UI } from '../constants';
import { formatDueDate } from '../utils/date';

const icon = (d) => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const cards = [
  { key: 'total', label: 'Total Tasks', tone: 'indigo', icon: icon('M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2') },
  { key: 'pending', label: TASK_STATUS.PENDING, tone: 'amber', icon: icon('M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z') },
  { key: 'inProgress', label: TASK_STATUS.IN_PROGRESS, tone: 'sky', icon: icon('M13 10V3L4 14h7v7l9-11h-7z') },
  { key: 'completed', label: TASK_STATUS.COMPLETED, tone: 'emerald', icon: icon('M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z') },
];

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetchStats(), fetchTasks({ ...TASK_DEFAULT_LIST, page: 1, limit: UI.RECENT_TASKS_COUNT })])
      .then(([s, t]) => {
        if (!active) return;
        setStats(s.stats);
        setRecent(t.tasks);
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const completion = stats?.total ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hello, {user?.name?.split(' ')[0]}</h1>
          <p className="text-sm text-slate-500">
            {isAdmin ? 'Overview of all tasks across your team.' : 'Overview of the tasks assigned to you.'}
          </p>
        </div>
        <Link to={ROUTES.TASKS} className="btn-primary self-start sm:self-auto">
          {isAdmin ? 'Manage tasks' : 'View my tasks'}
        </Link>
      </div>

      <Alert>{error}</Alert>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <StatCard key={c.key} label={c.label} tone={c.tone} icon={c.icon} value={stats?.[c.key] ?? 0} loading={loading} />
        ))}
      </div>

      {!loading && stats && (
        <div className="card p-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">Completion rate</span>
            <span className="tabular-nums text-slate-500">{completion}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${completion}%` }} />
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Recent tasks</h2>
          <Link to={ROUTES.TASKS} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            View all
          </Link>
        </div>
        {loading ? (
          <div className="space-y-3 p-5">
            {[...Array(3)].map((_, i) => <div key={i} className="h-10 animate-pulse rounded bg-slate-100" />)}
          </div>
        ) : recent.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            {isAdmin ? 'No tasks yet. Create the first one from the Tasks page.' : 'No tasks have been assigned to you yet.'}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((t) => (
              <li key={t._id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{t.title}</p>
                  <p className="text-xs text-slate-500">
                    Due {formatDueDate(t.dueDate)}
                    {isAdmin && t.assignedTo && ` · ${t.assignedTo.name}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <PriorityBadge priority={t.priority} />
                  <StatusBadge status={t.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
