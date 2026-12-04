import { useCallback, useEffect, useState } from 'react';
import { createTask, deleteTask, fetchTasks, updateTask, updateTaskStatus } from '../api/tasks';
import { fetchUsers } from '../api/users';
import { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES, STATUSES } from '../constants';
import useDebounce from '../hooks/useDebounce';
import TaskFilters from '../components/TaskFilters.jsx';
import TaskForm from '../components/TaskForm.jsx';
import Pagination from '../components/Pagination.jsx';
import Modal from '../components/Modal.jsx';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import { PriorityBadge, StatusBadge } from '../components/Badges.jsx';

const LIMIT = 10;
const emptyFilters = { search: '', status: '', priority: '', assignedTo: '' };

const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

const isOverdue = (t) => t.status !== 'Completed' && new Date(t.dueDate) < new Date(new Date().toDateString());

export default function Tasks() {
  const { isAdmin } = useAuth();
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ tasks: [], pagination: { total: 0, totalPages: 1, page: 1, limit: LIMIT } });
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState({ open: false, task: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const debouncedSearch = useDebounce(filters.search);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchTasks({
        page,
        limit: LIMIT,
        search: debouncedSearch.trim(),
        status: filters.status,
        priority: filters.priority,
        assignedTo: isAdmin ? filters.assignedTo : '',
      });
      // If a deletion emptied the last page, step back one page
      if (res.tasks.length === 0 && page > 1 && page > res.pagination.totalPages) {
        setPage(res.pagination.totalPages);
        return;
      }
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters.status, filters.priority, filters.assignedTo, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchUsers(ROLES.EMPLOYEE)
      .then((res) => setEmployees(res.users))
      .catch((err) => setError(getErrorMessage(err)));
  }, [isAdmin]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  const changeFilters = (patch) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const closeModal = useCallback(() => setModal({ open: false, task: null }), []);

  const handleSave = async (form) => {
    try {
      if (modal.task) {
        await updateTask(modal.task._id, form);
        setNotice('Task updated');
      } else {
        await createTask(form);
        setNotice('Task created');
      }
      closeModal();
      load();
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  const handleStatusChange = async (task, status) => {
    setUpdatingId(task._id);
    setError('');
    try {
      const res = await updateTaskStatus(task._id, status);
      setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t._id === task._id ? res.task : t)) }));
      setNotice(`Status changed to ${status}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteTask(toDelete._id);
      setNotice('Task deleted');
      setToDelete(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const { tasks, pagination } = data;

  const statusControl = (t) => (
    <div className="flex items-center gap-2">
      <select
        value={t.status}
        disabled={updatingId === t._id}
        onChange={(e) => handleStatusChange(t, e.target.value)}
        className="input w-auto py-1 pr-8 text-xs"
        aria-label={`Update status of ${t.title}`}
      >
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      {updatingId === t._id && <Spinner className="h-4 w-4" />}
    </div>
  );

  const adminActions = (t) => (
    <div className="flex gap-2">
      <button className="btn-secondary px-3 py-1 text-xs" onClick={() => setModal({ open: true, task: t })}>
        Edit
      </button>
      <button className="btn px-3 py-1 text-xs text-red-600 ring-1 ring-red-200 hover:bg-red-50" onClick={() => setToDelete(t)}>
        Delete
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{isAdmin ? 'All Tasks' : 'My Tasks'}</h1>
          <p className="text-sm text-slate-500">
            {isAdmin ? 'Create, assign and manage tasks for your team.' : 'Keep the status of your assigned tasks up to date.'}
          </p>
        </div>
        {isAdmin && (
          <button className="btn-primary self-start sm:self-auto" onClick={() => setModal({ open: true, task: null })}>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
            New task
          </button>
        )}
      </div>

      <Alert onClose={() => setError('')}>{error}</Alert>
      <Alert type="success">{notice}</Alert>

      <div className="card overflow-hidden">
        <TaskFilters
          filters={filters}
          onChange={changeFilters}
          onReset={() => changeFilters(emptyFilters)}
          employees={employees}
          showAssignee={isAdmin}
        />

        <div className="relative border-t border-slate-200">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60">
              <Spinner className="h-8 w-8" />
            </div>
          )}

          {!loading && tasks.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="font-medium text-slate-700">No tasks found</p>
              <p className="mt-1 text-sm text-slate-500">
                {Object.values(filters).some(Boolean)
                  ? 'Try adjusting your search or filters.'
                  : isAdmin
                    ? 'Click "New task" to create the first one.'
                    : 'No tasks have been assigned to you yet.'}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Title</th>
                      {isAdmin && <th className="px-4 py-3">Assigned to</th>}
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Due date</th>
                      <th className="px-4 py-3">{isAdmin ? 'Actions' : 'Update status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {tasks.map((t) => (
                      <tr key={t._id} className="align-top hover:bg-slate-50/60">
                        <td className="max-w-xs px-4 py-3">
                          <p className="font-medium text-slate-900">{t.title}</p>
                          {t.description && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{t.description}</p>}
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3">
                            <p className="text-slate-900">{t.assignedTo?.name || '—'}</p>
                            <p className="text-xs text-slate-500">{t.assignedTo?.email}</p>
                          </td>
                        )}
                        <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                        <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                        <td className={`whitespace-nowrap px-4 py-3 ${isOverdue(t) ? 'font-medium text-red-600' : 'text-slate-600'}`}>
                          {formatDate(t.dueDate)}
                          {isOverdue(t) && <span className="block text-xs">Overdue</span>}
                        </td>
                        <td className="px-4 py-3">{isAdmin ? adminActions(t) : statusControl(t)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <ul className="divide-y divide-slate-100 md:hidden">
                {tasks.map((t) => (
                  <li key={t._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">{t.title}</p>
                        {t.description && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{t.description}</p>}
                      </div>
                      <PriorityBadge priority={t.priority} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <StatusBadge status={t.status} />
                      <span className={isOverdue(t) ? 'font-medium text-red-600' : ''}>
                        Due {formatDate(t.dueDate)}
                        {isOverdue(t) && ' (overdue)'}
                      </span>
                      {isAdmin && t.assignedTo && <span>→ {t.assignedTo.name}</span>}
                    </div>
                    {isAdmin ? adminActions(t) : statusControl(t)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
        />
      </div>

      {isAdmin && (
        <Modal open={modal.open} title={modal.task ? 'Edit task' : 'Create task'} onClose={closeModal}>
          <TaskForm key={modal.task?._id || 'new'} task={modal.task} employees={employees} onSubmit={handleSave} onCancel={closeModal} />
        </Modal>
      )}

      <Modal open={Boolean(toDelete)} title="Delete task" onClose={() => !deleting && setToDelete(null)} size="max-w-md">
        <p className="text-sm text-slate-600">
          Are you sure you want to delete <span className="font-semibold text-slate-900">{toDelete?.title}</span>? This cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-secondary" onClick={() => setToDelete(null)} disabled={deleting}>
            Cancel
          </button>
          <button className="btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting && <Spinner className="h-4 w-4 text-white" />}
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
