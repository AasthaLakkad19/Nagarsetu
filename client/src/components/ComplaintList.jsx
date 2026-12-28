import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api.js';
import { Badge, Spinner, Empty, inputCls, fmtDate } from './ui.jsx';
import { Pager, PageTitle, PriorityTag } from './shared.jsx';
const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'On Hold', 'Resolved', 'Rejected', 'Reopened'];

export default function ComplaintList({ title, endpoint, base, tabs, extra, fixed, adminFilters, defaultSort = 'newest', action }) {
  const [sp, setSp] = useSearchParams(), [data, setData] = useState(null), [pg, setPg] = useState(null), [cats, setCats] = useState([]);
  const [depts, setDepts] = useState([]);
  const f = Object.fromEntries(sp.entries());
  const tab = tabs ? Number(f.tab || 0) : 0;
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setSp(n); };
  useEffect(() => { api.get('/public/categories').then(r => setCats(r.data.data)).catch(() => {}); }, []);
  useEffect(() => { if (adminFilters) api.get('/admin/departments').then(r => setDepts(r.data.data)).catch(() => {}); }, []);
  useEffect(() => {
    setData(null);
    const params = { ...f, ...(fixed || {}), ...(tabs ? tabs[tab].params : {}), limit: 10, sort: f.sort || (tabs ? tabs[tab].sort : '') || defaultSort };
    const t = setTimeout(() => api.get(endpoint, { params }).then(r => { setData(r.data.data); setPg(r.data.pagination); }).catch(() => setData([])), 250);
    return () => clearTimeout(t);
  }, [sp]);
  const late = (c) => c.deadline && new Date(c.deadline) < new Date() && !['Resolved', 'Rejected'].includes(c.status);
  return (<>
    <PageTitle action={action}>{title}</PageTitle>
    {tabs && <div className="mb-4 flex flex-wrap gap-2" role="tablist">{tabs.map((t, i) => <button key={t.label} role="tab" aria-selected={tab === i} onClick={() => { const n = new URLSearchParams(sp); n.set('tab', i); n.delete('page'); setSp(n); }} className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === i ? 'bg-royal text-white' : 'bg-white ring-1 ring-slate-200'}`}>{t.label}</button>)}</div>}
    <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
      <input aria-label="Search" className={inputCls + ' !mt-0'} placeholder="Search ID, title, area" value={f.q || ''} onChange={e => set('q', e.target.value)} />
      {!tabs && <select aria-label="Status" className={inputCls + ' !mt-0'} value={f.status || ''} onChange={e => set('status', e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>}
      <select aria-label="Category" className={inputCls + ' !mt-0'} value={f.categoryId || ''} onChange={e => set('categoryId', e.target.value)}><option value="">All categories</option>{cats.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
      {adminFilters && <select aria-label="Department" className={inputCls + ' !mt-0'} value={f.departmentId || ''} onChange={e => set('departmentId', e.target.value)}><option value="">All departments</option>{depts.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}</select>}
      <select aria-label="Priority" className={inputCls + ' !mt-0'} value={f.priority || ''} onChange={e => set('priority', e.target.value)}><option value="">All priorities</option>{['Low', 'Medium', 'High', 'Critical'].map(p => <option key={p}>{p}</option>)}</select>
      <select aria-label="Sort" className={inputCls + ' !mt-0'} value={f.sort || ''} onChange={e => set('sort', e.target.value)}><option value="">Default order</option><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="deadline">Deadline</option></select>
      {extra && <><input aria-label="From date" type="date" className={inputCls + ' !mt-0'} value={f.from || ''} onChange={e => set('from', e.target.value)} /></>}
    </div>
    {!data ? <Spinner /> : !data.length ? <div className="mt-6"><Empty text="No complaints found." /></div> : (
      <div className="card mt-5 overflow-x-auto !p-0"><table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['ID', 'Title', 'Category', 'Date', 'Department', 'Priority', 'Status', 'Deadline', ''].map(h => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
        <tbody>{data.map(c => (<tr key={c._id} className="border-t border-slate-100">
          <td className="px-4 py-3 font-mono text-xs">{c.complaintId}</td><td className="px-4 py-3 font-medium">{c.title}</td><td className="px-4 py-3">{c.categoryId?.name}</td><td className="px-4 py-3">{fmtDate(c.submittedAt)}</td>
          <td className="px-4 py-3">{c.departmentId?.name}</td><td className="px-4 py-3"><PriorityTag p={c.priority} /></td><td className="px-4 py-3"><Badge status={c.status} /></td>
          <td className={`px-4 py-3 ${late(c) ? 'font-semibold text-red-600' : ''}`}>{fmtDate(c.deadline)}{late(c) && ' (overdue)'}</td>
          <td className="px-4 py-3"><Link className="font-semibold text-royal" to={`${base}/${c._id}`}>View</Link></td></tr>))}</tbody></table></div>)}
    <Pager pg={pg} onPage={p => set('page', String(p))} />
  </>);
}
