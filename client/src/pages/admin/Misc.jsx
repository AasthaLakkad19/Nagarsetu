import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api.js';
import { useLoad } from '../../hooks.js';
import { Spinner, Empty, Field, inputCls, fmtDate } from '../../components/ui.jsx';
import { Pager, PageTitle, Stars } from '../../components/shared.jsx';

export function FeedbackAdmin() {
  const [rating, setRating] = useState(''), [page, setPage] = useState(1);
  const { body, data, pagination } = useLoad('/feedback', { rating: rating || undefined, page, limit: 10 });
  return (<><PageTitle action={<select aria-label="Rating" className={inputCls + ' !mt-0'} value={rating} onChange={e => { setRating(e.target.value); setPage(1); }}><option value="">All ratings</option>{[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{r} stars</option>)}</select>}>Feedback Management</PageTitle>
    {body && <p className="mb-4 text-sm text-slate-600">Average satisfaction: <b>{body.averageRating ?? 'N/A'}</b> / 5 ({pagination?.total} reviews)</p>}
    {!data ? <Spinner /> : !data.length ? <Empty text="No feedback yet." /> : <div className="space-y-2">{data.map(x => <div key={x._id} className="card !p-4"><div className="flex items-center justify-between"><p className="font-medium">{x.complaintId?.complaintId} · {x.complaintId?.title}</p><Stars value={x.rating} /></div><p className="text-sm text-slate-600">{x.comment || 'No comment'}</p><p className="text-xs text-slate-400">{x.citizenId?.fullName} · {fmtDate(x.createdAt)}</p></div>)}</div>}
    <Pager pg={pagination} onPage={setPage} /></>);
}

export function Announcements() {
  const [f, setF] = useState({ title: '', message: '', audience: 'all' }), [busy, setBusy] = useState(false), [page, setPage] = useState(1);
  const msgs = useLoad('/admin/contact-messages', { page, limit: 10 });
  const send = async (e) => { e.preventDefault(); setBusy(true); try { const r = await api.post('/admin/announcements', f); toast.success(r.data.message); setF({ title: '', message: '', audience: 'all' }); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  const mark = (id, status) => api.put(`/admin/contact-messages/${id}`, { status }).then(msgs.reload).catch(x => toast.error(errMsg(x)));
  return (<><PageTitle>Announcements &amp; Messages</PageTitle>
    <form onSubmit={send} className="card mb-8 max-w-2xl space-y-3"><h2 className="font-bold">Send a system-wide announcement</h2>
      <Field label="Audience"><select className={inputCls} value={f.audience} onChange={e => setF({ ...f, audience: e.target.value })}><option value="all">All citizens and officers</option><option value="citizen">Citizens only</option><option value="officer">Officers only</option></select></Field>
      <Field label="Title"><input required minLength={3} className={inputCls} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Message"><textarea required minLength={5} rows={3} className={inputCls} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} /></Field>
      <button className="btn-primary" disabled={busy}>Send announcement</button></form>
    <h2 className="mb-3 font-bold">Contact form messages</h2>
    {!msgs.data ? <Spinner /> : !msgs.data.length ? <Empty text="No messages." /> : <div className="space-y-2">{msgs.data.map(m => <div key={m._id} className="card !p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{m.subject}</p>
      <select aria-label="Message status" className="rounded border px-2 py-1 text-sm" value={m.status} onChange={e => mark(m._id, e.target.value)}>{['new', 'read', 'replied'].map(s => <option key={s}>{s}</option>)}</select></div>
      <p className="text-sm text-slate-600">{m.message}</p><p className="text-xs text-slate-400">{m.name} · {m.email} · {fmtDate(m.createdAt)}</p></div>)}</div>}
    <Pager pg={msgs.pagination} onPage={setPage} /></>);
}

const ACTIONS = ['LOGIN', 'REGISTER', 'ASSIGN', 'STATUS_CHANGE', 'PRIORITY_CHANGE', 'USER_CREATE', 'USER_UPDATE', 'ACCOUNT_SUSPEND', 'ACCOUNT_ACTIVATE', 'DEPARTMENT_CREATE', 'DEPARTMENT_UPDATE', 'DEPARTMENT_DELETE', 'CATEGORY_CREATE', 'CATEGORY_UPDATE', 'ANNOUNCEMENT', 'REPORT', 'SETTINGS_UPDATE', 'PASSWORD_RESET'];
export function Logs() {
  const [action, setAction] = useState(''), [page, setPage] = useState(1);
  const { data, pagination } = useLoad('/admin/activity-logs', { action: action || undefined, page, limit: 20 });
  return (<><PageTitle action={<select aria-label="Action" className={inputCls + ' !mt-0'} value={action} onChange={e => { setAction(e.target.value); setPage(1); }}><option value="">All actions</option>{ACTIONS.map(a => <option key={a}>{a}</option>)}</select>}>Activity Logs</PageTitle>
    {!data ? <Spinner /> : !data.length ? <Empty text="No activity." /> : <div className="card overflow-x-auto !p-0"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['When', 'User', 'Action', 'Details'].map(h => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
      <tbody>{data.map(l => <tr key={l._id} className="border-t"><td className="whitespace-nowrap px-4 py-2">{new Date(l.createdAt).toLocaleString('en-IN')}</td><td className="px-4 py-2">{l.userId?.fullName} <span className="text-xs text-slate-400">({l.userId?.role})</span></td><td className="px-4 py-2 font-mono text-xs">{l.action}</td><td className="px-4 py-2">{l.description}</td></tr>)}</tbody></table></div>}
    <Pager pg={pagination} onPage={setPage} /></>);
}

export function SystemSettings() {
  const { data, reload } = useLoad('/admin/settings'), [f, setF] = useState(null);
  const v = f || data;
  if (!v) return <Spinner />;
  const save = async (e) => { e.preventDefault(); try { await api.put('/admin/settings', v); toast.success('Settings saved'); setF(null); reload(); } catch (x) { toast.error(errMsg(x)); } };
  return (<div className="mx-auto max-w-2xl"><PageTitle>System Settings</PageTitle>
    <form onSubmit={save} className="card space-y-4">
      <Field label="Platform name"><input required className={inputCls} value={v.platformName} onChange={e => setF({ ...v, platformName: e.target.value })} /></Field>
      <div className="grid gap-3 md:grid-cols-2"><Field label="Contact email"><input type="email" className={inputCls} value={v.contactEmail} onChange={e => setF({ ...v, contactEmail: e.target.value })} /></Field><Field label="Contact phone"><input className={inputCls} value={v.contactPhone} onChange={e => setF({ ...v, contactPhone: e.target.value })} /></Field></div>
      <div><h2 className="font-bold">Resolution targets (hours)</h2><p className="mb-2 text-sm text-slate-500">Applied to new complaints, and when an admin changes a complaint's priority.</p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{['Low', 'Medium', 'High', 'Critical'].map(p => <Field key={p} label={p}><input type="number" min={1} max={2000} className={inputCls} value={v.resolutionHours[p]} onChange={e => setF({ ...v, resolutionHours: { ...v.resolutionHours, [p]: e.target.value } })} /></Field>)}</div></div>
      <button className="btn-primary">Save settings</button></form></div>);
}
