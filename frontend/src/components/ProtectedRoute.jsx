import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { FullPageSpinner } from './Spinner.jsx';
import { ROUTES } from '../constants';

// Renders child routes only for authenticated users (optionally restricted to roles)
export default function ProtectedRoute({ roles }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={ROUTES.DASHBOARD} replace />;

  return <Outlet />;
}
