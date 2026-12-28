import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../api.js';
import { Badge, Spinner, Empty, PageHead, inputCls, fmtDate } from '../components/ui.jsx';
const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'On Hold', 'Resolved', 'Rejected', 'Reopened'];
export default function Explorer() {
  const [sp, setSp] = useSearchParams();
  const [cats, setCats] = useState([]), [data, setData] = useState(null), [pg, setPg] = useState(null);
  const f = { q: sp.get('q') || '', status: sp.get('status') || '', area: sp.get('area') || '', categoryId: sp.get('categoryId') || '', page: sp.get('page') || '1' };
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setSp(n); };
  useEffect(() => { api.get('/public/categories').then(r => setCats(r.data.data)).catch(() => {}); }, []);
  useEffect(() => {
    setData(null);
    const t = setTimeout(() => api.get('/complaints/public', { params: { ...f, limit: 9 } }).then(r => { setData(r.data.data); setPg(r.data.pagination); }).catch(() => setData([])), 250);
    return () => clearTimeout(t);
  }, [sp]);
  return (<><PageHead title="Public Complaints" sub="Browse issues reported across the city. Personal details are never shown." />
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid gap-3 md:grid-cols-4">
        <div className="relative"><Search className="absolute left-3 top-3.5 text-slate-400" size={16} /><input aria-label="Search" className={inputCls + ' pl-9'} placeholder="Search title or ID" value={f.q} onChange={e => set('q', e.target.value)} /></div>
        <select aria-label="Category" className={inputCls} value={f.categoryId} onChange={e => set('categoryId', e.target.value)}><option value="">All categories</option>{cats.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
        <select aria-label="Status" className={inputCls} value={f.status} onChange={e => set('status', e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
        <input aria-label="Area" className={inputCls} placeholder="Area (e.g. Raiya Road)" value={f.area} onChange={e => set('area', e.target.value)} />
      </div>
      {!data ? <Spinner /> : !data.length ? <div className="mt-6"><Empty text="No complaints match your filters." /></div> : (
        <div className="mt-6 grid gap-4 md:grid-cols-3">{data.map(c => (
          <Link key={c.complaintId} to={`/track/${c.complaintId}`} className="card block">
            {c.images?.[0] && <img src={c.images[0]} alt="" className="mb-3 h-36 w-full rounded-lg object-cover" loading="lazy" />}
            <div className="mb-2 flex items-center justify-between"><span className="text-xs text-slate-500">{c.complaintId}</span><Badge status={c.status} /></div>
            <h3 className="font-semibold">{c.title}</h3><p className="text-sm text-slate-500">{c.category} · {c.location?.area}</p><p className="mt-1 text-xs text-slate-400">{fmtDate(c.submittedAt)}</p></Link>))}</div>)}
      {pg && pg.pages > 1 && <div className="mt-8 flex items-center justify-center gap-3">
        <button className="btn-outline" disabled={pg.page <= 1} onClick={() => set('page', String(pg.page - 1))}>Previous</button><span className="text-sm">Page {pg.page} of {pg.pages}</span>
        <button className="btn-outline" disabled={pg.page >= pg.pages} onClick={() => set('page', String(pg.page + 1))}>Next</button></div>}
    </div></>);
}
