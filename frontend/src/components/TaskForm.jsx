import { useState } from 'react';
import { LIMITS, PRIORITIES, STATUSES, TASK_DEFAULTS } from '../constants';
import { toDateInput } from '../utils/date';
import Alert from './Alert.jsx';
import Spinner from './Spinner.jsx';

const emptyTask = { title: '', description: '', ...TASK_DEFAULTS, dueDate: '', assignedTo: '' };

// Admin-only create/edit form
export default function TaskForm({ task, employees, onSubmit, onCancel }) {
  const [form, setForm] = useState(() =>
    task
      ? {
          title: task.title,
          description: task.description || '',
          priority: task.priority,
          status: task.status,
          dueDate: toDateInput(task.dueDate),
          assignedTo: task.assignedTo?._id || '',
        }
      : emptyTask
  );
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (!form.title.trim()) er.title = 'Title is required';
    else if (form.title.length > LIMITS.TITLE_MAX) er.title = `Title must be at most ${LIMITS.TITLE_MAX} characters`;
    if (form.description.length > LIMITS.DESCRIPTION_MAX) {
      er.description = `Description must be at most ${LIMITS.DESCRIPTION_MAX} characters`;
    }
    if (!form.dueDate) er.dueDate = 'Due date is required';
    if (!form.assignedTo) er.assignedTo = 'Select an employee';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSaving(true);
    try {
      await onSubmit({ ...form, title: form.title.trim(), description: form.description.trim() });
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  };

  const fieldError = (name) => errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>;

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Alert onClose={() => setServerError('')}>{serverError}</Alert>

      <div>
        <label className="label" htmlFor="title">Title *</label>
        <input id="title" name="title" className="input" value={form.title} onChange={change} maxLength={LIMITS.TITLE_MAX} placeholder="e.g. Prepare quarterly report" />
        {fieldError('title')}
      </div>

      <div>
        <label className="label" htmlFor="description">Description</label>
        <textarea id="description" name="description" rows={3} className="input resize-y" value={form.description} onChange={change} maxLength={LIMITS.DESCRIPTION_MAX} placeholder="Optional details" />
        {fieldError('description')}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="priority">Priority</label>
          <select id="priority" name="priority" className="input" value={form.priority} onChange={change}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select id="status" name="status" className="input" value={form.status} onChange={change}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="dueDate">Due date *</label>
          <input id="dueDate" type="date" name="dueDate" className="input" value={form.dueDate} onChange={change} />
          {fieldError('dueDate')}
        </div>
        <div>
          <label className="label" htmlFor="assignedTo">Assign to *</label>
          <select id="assignedTo" name="assignedTo" className="input" value={form.assignedTo} onChange={change}>
            <option value="">Select employee</option>
            {employees.map((emp) => (
              <option key={emp._id} value={emp._id}>
                {emp.name} ({emp.email})
              </option>
            ))}
          </select>
          {employees.length === 0 && (
            <p className="mt-1 text-xs text-amber-600">No employees yet. Ask employees to register first.</p>
          )}
          {fieldError('assignedTo')}
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <Spinner className="h-4 w-4 text-white" />}
          {task ? 'Save changes' : 'Create task'}
        </button>
      </div>
    </form>
  );
}
