import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api.js';
import { useLoad } from '../../hooks.js';
import { Spinner, Empty, inputCls, fmtDate } from '../../components/ui.jsx';
import { PageTitle, Stars } from '../../components/shared.jsx';
export default function Feedback() {
  const fb = useLoad('/feedback', { limit: 50 }), rs = useLoad('/citizens/complaints', { status: 'Resolved', limit: 50 });
  const [form, setForm] = useState({}), [busy, setBusy] = useState('');
  if (!fb.data || !rs.data) return <Spinner />;
  const done = new Set(fb.data.map(x => x.complaintId?._id));
  const pending = rs.data.filter(c => !done.has(c._id));
  const send = async (c) => {
    const v = form[c._id] || {};
    if (!v.rating) return toast.error('Please choose a star rating');
    setBusy(c._id);
    try { await api.post('/feedback', { complaintId: c._id, rating: v.rating, comment: v.comment || undefined }); toast.success('Thank you for your feedback'); fb.reload(); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(''); }
  };
  return (<><PageTitle>Feedback &amp; Reviews</PageTitle>
    <h2 className="mb-2 font-bold">Rate resolved complaints</h2>
    {!pending.length ? <Empty text="No resolved complaints waiting for your review." /> : <div className="grid gap-4 md:grid-cols-2">{pending.map(c => (
      <div key={c._id} className="card space-y-3"><div><p className="text-xs text-slate-500">{c.complaintId}</p><p className="font-semibold">{c.title}</p></div>
        <Stars value={form[c._id]?.rating || 0} onChange={r => setForm({ ...form, [c._id]: { ...form[c._id], rating: r } })} />
        <textarea aria-label="Feedback comment" rows={2} className={inputCls} placeholder="How satisfied are you with the resolution?" value={form[c._id]?.comment || ''} onChange={e => setForm({ ...form, [c._id]: { ...form[c._id], comment: e.target.value } })} />
        <button className="btn-primary" disabled={busy === c._id} onClick={() => send(c)}>Submit feedback</button></div>))}</div>}
    <h2 className="mb-2 mt-8 font-bold">Your feedback history {fb.body?.averageRating && `(average ${fb.body.averageRating}/5)`}</h2>
    {!fb.data.length ? <Empty text="No feedback submitted yet." /> : <div className="space-y-2">{fb.data.map(x => <div key={x._id} className="card !p-4"><div className="flex items-center justify-between"><p className="font-medium">{x.complaintId?.complaintId} · {x.complaintId?.title}</p><Stars value={x.rating} /></div><p className="text-sm text-slate-600">{x.comment || 'No comment'}</p><p className="text-xs text-slate-400">{fmtDate(x.createdAt)}</p></div>)}</div>}</>);
}
