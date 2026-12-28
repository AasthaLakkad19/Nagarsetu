import { useEffect, useState } from 'react';
const COLORS = { Submitted: 'bg-blue-100 text-blue-700', 'Under Review': 'bg-purple-100 text-purple-700', Assigned: 'bg-indigo-100 text-indigo-700', 'In Progress': 'bg-orange-100 text-orange-700',
  Resolved: 'bg-green-100 text-green-700', Rejected: 'bg-red-100 text-red-700', 'On Hold': 'bg-gray-200 text-gray-700', Reopened: 'bg-amber-100 text-amber-700' };
export const Badge = ({ status }) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${COLORS[status] || 'bg-gray-100'}`}>{status}</span>;
export const Spinner = () => <div className="flex justify-center py-12" role="status" aria-label="Loading"><div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-royal" /></div>;
export const inputCls = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-royal';
export const Field = ({ label, error, children }) => (
  <label className="block"><span className="text-sm font-medium text-slate-700">{label}</span>{children}{error && <span className="mt-1 block text-xs text-red-600">{error}</span>}</label>);
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');
export const Empty = ({ text }) => <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">{text}</div>;
export const PageHead = ({ title, sub }) => (
  <div className="bg-gradient-to-r from-navy to-royal py-12 text-white"><div className="mx-auto max-w-6xl px-4"><h1 className="!text-white text-3xl font-extrabold">{title}</h1>{sub && <p className="mt-2 max-w-2xl text-blue-100">{sub}</p>}</div></div>);
export function Counter({ value, decimals = 0 }) {
  const [n, setN] = useState(0);
  useEffect(() => { let raf, t0; const step = (t) => { t0 = t0 || t; const p = Math.min((t - t0) / 900, 1); setN(value * p); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf); }, [value]);
  return <>{n.toFixed(decimals)}</>;
}
