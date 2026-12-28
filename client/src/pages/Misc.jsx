import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, roleHome } from '../context/AuthContext.jsx';
import { Spinner } from '../components/ui.jsx';

export function NotFound() {
  return <div className="mx-auto max-w-md px-4 py-20 text-center"><p className="font-display text-7xl font-extrabold text-royal">404</p><h1 className="mt-2 text-2xl font-bold">Page not found</h1><p className="mt-2 text-slate-500">The page you are looking for does not exist.</p><Link to="/" className="btn-primary mt-6">Go home</Link></div>;
}
export function Unauthorized() {
  const { user } = useAuth();
  return <div className="mx-auto max-w-md px-4 py-20 text-center"><p className="font-display text-7xl font-extrabold text-red-500">403</p><h1 className="mt-2 text-2xl font-bold">Access denied</h1><p className="mt-2 text-slate-500">You do not have permission to view this page.</p><Link to={user ? roleHome[user.role] : '/login'} className="btn-primary mt-6">Go to my dashboard</Link></div>;
}
export function RequireRole({ role, children }) {
  const { user, loading } = useAuth(), loc = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (user.role !== role) return <Navigate to="/unauthorized" replace />;
  return children;
}
export function DashboardStub() {
  const { user, logout } = useAuth(), nav = useNavigate();
  return <div className="mx-auto max-w-2xl px-4 py-16"><div className="card text-center">
    <h1 className="text-2xl font-extrabold">Hello, {user.fullName}</h1><p className="mt-1 text-slate-500">Signed in as <b>{user.role}</b>. Your full dashboard is built in the next stage.</p>
    <button className="btn-outline mt-6" onClick={async () => { await logout(); nav('/'); }}>Logout</button></div></div>;
}
