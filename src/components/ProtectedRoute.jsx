import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './Loader';

// role = 'student' | 'admin'. The role is read from the database profile, never from the browser.
export default function ProtectedRoute({ role, children }) {
  const { session, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader text="Checking your session…" />;
  if (!session) return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} state={{ from: location }} replace />;
  if (!profile) return <Navigate to="/login" replace />;
  if (role && profile.role !== role) return <Navigate to={profile.role === 'admin' ? '/admin' : '/student'} replace />;
  return children;
}
