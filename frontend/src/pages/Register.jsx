import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/axios';
import { LIMITS, ROLES, ROUTES } from '../constants';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import AuthLayout from './AuthLayout.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: ROLES.EMPLOYEE, adminKey: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const change = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (!form.name.trim()) er.name = 'Name is required';
    else if (form.name.trim().length > LIMITS.NAME_MAX) er.name = `Name must be at most ${LIMITS.NAME_MAX} characters`;
    if (!EMAIL_RE.test(form.email)) er.email = 'Enter a valid email';
    if (form.password.length < LIMITS.PASSWORD_MIN) er.password = `Password must be at least ${LIMITS.PASSWORD_MIN} characters`;
    if (form.confirm !== form.password) er.confirm = 'Passwords do not match';
    if (form.role === ROLES.ADMIN && !form.adminKey) er.adminKey = 'Admin key is required';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const { confirm, adminKey, ...payload } = form;
      await register(form.role === ROLES.ADMIN ? { ...payload, adminKey } : payload);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const fieldError = (name) => errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>;

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join your team's workspace"
      footer={
        <>
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="font-medium text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Alert onClose={() => setError('')}>{error}</Alert>
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" name="name" className="input" value={form.name} onChange={change} autoComplete="name" maxLength={LIMITS.NAME_MAX} />
          {fieldError('name')}
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" value={form.email} onChange={change} autoComplete="email" />
          {fieldError('email')}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" className="input" value={form.password} onChange={change} autoComplete="new-password" />
            {fieldError('password')}
          </div>
          <div>
            <label className="label" htmlFor="confirm">Confirm password</label>
            <input id="confirm" name="confirm" type="password" className="input" value={form.confirm} onChange={change} autoComplete="new-password" />
            {fieldError('confirm')}
          </div>
        </div>
        <div>
          <span className="label">Role</span>
          <div className="grid grid-cols-2 gap-2">
            {[ROLES.EMPLOYEE, ROLES.ADMIN].map((r) => (
              <label
                key={r}
                className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  form.role === r ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <input type="radio" name="role" value={r} checked={form.role === r} onChange={change} className="sr-only" />
                {r}
              </label>
            ))}
          </div>
        </div>
        {form.role === ROLES.ADMIN && (
          <div>
            <label className="label" htmlFor="adminKey">Admin key</label>
            <input id="adminKey" name="adminKey" type="password" className="input" value={form.adminKey} onChange={change} placeholder="Provided by your administrator" />
            {fieldError('adminKey')}
          </div>
        )}
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting && <Spinner className="h-4 w-4 text-white" />}
          Create account
        </button>
      </form>
    </AuthLayout>
  );
}
