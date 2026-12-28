import { X, Star } from 'lucide-react';
import { ResponsiveContainer } from 'recharts';
export const STATUS_HEX = { Submitted: '#3b82f6', 'Under Review': '#a855f7', Assigned: '#6366f1', 'In Progress': '#f97316', Resolved: '#22c55e', Rejected: '#ef4444', 'On Hold': '#9ca3af', Reopened: '#f59e0b' };
export const StatCard = ({ icon: I, label, value, color = 'text-royal' }) => (
  <div className="card flex items-center gap-4"><div className={`rounded-xl bg-slate-50 p-3 ${color}`}><I /></div><div><p className="font-display text-2xl font-extrabold">{value ?? '-'}</p><p className="text-sm text-slate-500">{label}</p></div></div>);
export const ChartBox = ({ title, children }) => (<div className="card"><h2 className="mb-3 font-bold">{title}</h2><div className="h-64"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></div>);
export const Pager = ({ pg, onPage }) => !pg || pg.pages <= 1 ? null : (
  <div className="mt-6 flex items-center justify-center gap-3"><button className="btn-outline !py-1.5" disabled={pg.page <= 1} onClick={() => onPage(pg.page - 1)}>Previous</button><span className="text-sm">Page {pg.page} of {pg.pages}</span><button className="btn-outline !py-1.5" disabled={pg.page >= pg.pages} onClick={() => onPage(pg.page + 1)}>Next</button></div>);
export const Modal = ({ open, title, onClose, children }) => !open ? null : (
  <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
    <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2><button aria-label="Close" onClick={onClose}><X /></button></div>{children}</div></div>);
export const Stars = ({ value, onChange }) => (
  <div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map(i => <button type="button" key={i} aria-label={`${i} star`} disabled={!onChange} onClick={() => onChange && onChange(i)}><Star className={i <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} /></button>)}</div>);
export const PriorityTag = ({ p }) => <span className={`text-xs font-semibold ${{ Critical: 'text-red-600', High: 'text-orange-600', Medium: 'text-blue-600', Low: 'text-slate-500' }[p]}`}>{p}</span>;
export const PageTitle = ({ children, action }) => <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold">{children}</h1>{action}</div>;
