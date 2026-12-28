import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Spinner, PageHead, inputCls, fmtDate } from '../components/ui.jsx';
export default function Track() {
  const { id } = useParams(), nav = useNavigate(), { user } = useAuth();
  const save = () => api.post(`/complaints/${id}/save`).then(r => toast.success(r.data.saved ? 'Saved to your list' : 'Removed from saved')).catch(x => toast.error(errMsg(x)));
  const [input, setInput] = useState(id || ''), [c, setC] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!id) { setC(null); setErr(''); return; }
    setBusy(true); setErr('');
    api.get(`/complaints/track/${encodeURIComponent(id)}`).then(r => setC(r.data.data)).catch(e => { setC(null); setErr(errMsg(e)); }).finally(() => setBusy(false));
  }, [id]);
  const submit = (e) => { e.preventDefault(); if (input.trim()) nav(`/track/${input.trim().toUpperCase()}`); };
  return (<><PageHead title="Track Complaint" sub="Enter your complaint ID, for example NS-2026-000001." />
    <div className="mx-auto max-w-3xl px-4 py-8">
      <form onSubmit={submit} className="flex gap-2"><input aria-label="Complaint ID" className={inputCls + ' !mt-0'} placeholder="NS-2026-000001" value={input} onChange={e => setInput(e.target.value)} /><button className="btn-primary">Track</button></form>
      {busy && <Spinner />}
      {err && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{err}</p>}
      {c && (<div className="card mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs text-slate-500">{c.complaintId}</p><h2 className="text-xl font-bold">{c.title}</h2></div><div className="flex items-center gap-2">{user?.role === 'citizen' && <button className="btn-outline !py-1 text-sm" onClick={save}>Save / unsave</button>}<Badge status={c.status} /></div></div>
        <p className="text-slate-600">{c.description}</p>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">{[['Department', c.department], ['Category', c.category], ['Priority', c.priority], ['Location', [c.location?.area, c.location?.city].filter(Boolean).join(', ')], ['Submitted', fmtDate(c.submittedAt)], ['Last updated', fmtDate(c.updatedAt)]].map(([k, v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v || '-'}</dd></div>)}</dl>
        <div><h3 className="mb-2 font-bold">Status timeline</h3><ol className="space-y-3 border-l-2 border-royal/30 pl-4">{c.timeline.map((t, i) => <li key={i} className="relative"><span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full bg-royal" /><Badge status={t.status} /><span className="ml-2 text-xs text-slate-500">{fmtDate(t.at)}</span></li>)}</ol></div>
        {c.resolutionDescription && <div className="rounded-lg bg-green-50 p-3"><h3 className="font-bold text-green-800">Resolution</h3><p className="text-sm text-green-900">{c.resolutionDescription}</p></div>}
        {(c.images?.length > 0 || c.resolutionImages?.length > 0) && <div className="grid grid-cols-2 gap-3">
          {c.images?.map(s => <figure key={s}><img src={s} alt="Before" className="h-40 w-full rounded-lg object-cover" /><figcaption className="text-xs text-slate-500">Before</figcaption></figure>)}
          {c.resolutionImages?.map(s => <figure key={s}><img src={s} alt="After" className="h-40 w-full rounded-lg object-cover" /><figcaption className="text-xs text-slate-500">After</figcaption></figure>)}</div>}
      </div>)}
    </div></>);
}
