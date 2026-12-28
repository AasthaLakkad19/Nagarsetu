import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api.js';
import { useLoad } from '../hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Badge, Spinner, Field, inputCls, fmtDate } from '../components/ui.jsx';
import { Modal, PriorityTag, Stars } from '../components/shared.jsx';
import LocationPicker from '../components/LocationPicker.jsx';

const Photos = ({ list, label }) => list?.length ? <div><h3 className="mb-2 font-bold">{label}</h3><div className="grid grid-cols-2 gap-3 md:grid-cols-3">{list.map(s => <a key={s} href={s} target="_blank" rel="noreferrer"><img src={s} alt={label} className="h-32 w-full rounded-lg object-cover" /></a>)}</div></div> : null;
const Fup = ({ onFiles }) => <input type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Upload photographs" onChange={e => onFiles([...e.target.files].slice(0, 5))} />;

function CitizenActions({ c, reload }) {
  const [reopen, setReopen] = useState(false), [reason, setReason] = useState(''), [fb, setFb] = useState({ rating: 0, comment: '' });
  const canReopen = c.status === 'Resolved' && c.resolvedAt && Date.now() - new Date(c.resolvedAt) < 14 * 86400000;
  const run = (p, msg) => p.then(() => { toast.success(msg); setReopen(false); reload(); }).catch(x => toast.error(errMsg(x)));
  return (<>
    {canReopen && <button className="btn-outline" onClick={() => setReopen(true)}>Reopen complaint</button>}
    <Modal open={reopen} title="Reopen complaint" onClose={() => setReopen(false)}>
      <textarea aria-label="Reason" rows={3} className={inputCls} placeholder="Why was the issue not fixed? (min 5 characters)" value={reason} onChange={e => setReason(e.target.value)} />
      <button className="btn-primary mt-3" onClick={() => run(api.post(`/complaints/${c._id}/reopen`, { reason }), 'Complaint reopened')}>Reopen</button></Modal>
    {c.status === 'Resolved' && (c.feedback ? <div className="card w-full"><h3 className="font-bold">Your feedback</h3><Stars value={c.feedback.rating} /><p className="text-sm text-slate-600">{c.feedback.comment}</p></div> : (
      <div className="card w-full space-y-2"><h3 className="font-bold">Rate this resolution</h3><Stars value={fb.rating} onChange={r => setFb({ ...fb, rating: r })} />
        <textarea aria-label="Comment" rows={2} className={inputCls} value={fb.comment} onChange={e => setFb({ ...fb, comment: e.target.value })} />
        <button className="btn-primary" onClick={() => fb.rating ? run(api.post('/feedback', { complaintId: c._id, rating: fb.rating, comment: fb.comment || undefined }), 'Thank you for your feedback') : toast.error('Choose a rating')}>Submit feedback</button></div>))}
  </>);
}

function AdminActions({ c, reload }) {
  const [depts, setDepts] = useState([]), [officers, setOfficers] = useState([]), [dept, setDept] = useState(c.departmentId?._id || ''), [officer, setOfficer] = useState('');
  const [prio, setPrio] = useState(c.priority), [st, setSt] = useState('Under Review'), [rem, setRem] = useState('');
  useEffect(() => { api.get('/admin/departments').then(r => setDepts(r.data.data)).catch(() => {}); }, []);
  useEffect(() => { setOfficer(''); api.get('/admin/users', { params: { role: 'officer', isActive: true, departmentId: dept, limit: 50 } }).then(r => setOfficers(r.data.data)).catch(() => {}); }, [dept]);
  const run = (p, msg) => p.then(() => { toast.success(msg); reload(); }).catch(x => toast.error(errMsg(x)));
  const closed = ['Resolved', 'Rejected'].includes(c.status), b = `/admin/complaints/${c._id}`;
  return (<div className="card w-full space-y-4"><h3 className="font-bold">Admin actions</h3>
    <div className="grid gap-3 md:grid-cols-3">
      <Field label="Department"><select className={inputCls} disabled={closed} value={dept} onChange={e => setDept(e.target.value)}>{depts.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}</select></Field>
      <Field label="Officer"><select className={inputCls} disabled={closed} value={officer} onChange={e => setOfficer(e.target.value)}><option value="">Select officer</option>{officers.map(o => <option key={o._id} value={o._id}>{o.fullName}</option>)}</select></Field>
      <div className="flex items-end"><button className="btn-primary w-full" disabled={closed || !officer} onClick={() => run(api.put(`${b}/assign`, { officerId: officer, departmentId: dept }), 'Complaint assigned')}>Assign</button></div></div>
    <div className="flex flex-wrap items-end gap-3"><Field label="Priority"><select className={inputCls} value={prio} onChange={e => setPrio(e.target.value)}>{['Low', 'Medium', 'High', 'Critical'].map(x => <option key={x}>{x}</option>)}</select></Field>
      <button className="btn-outline" onClick={() => run(api.put(`${b}/priority`, { priority: prio }), 'Priority updated')}>Update priority</button></div>
    <div className="flex flex-wrap items-end gap-3"><Field label="Status"><select className={inputCls} value={st} onChange={e => setSt(e.target.value)}>{['Under Review', 'Assigned', 'In Progress', 'On Hold', 'Rejected'].map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Remarks (required)"><input className={inputCls} value={rem} onChange={e => setRem(e.target.value)} /></Field>
      <button className="btn-outline" onClick={() => run(api.put(`${b}/status`, { status: st, remarks: rem }), 'Status updated')}>Update status</button></div></div>);
}

function OfficerActions({ c, reload, mine }) {
  const [remarks, setRemarks] = useState(''), [files, setFiles] = useState([]), [desc, setDesc] = useState(''), [reject, setReject] = useState(false), [reason, setReason] = useState(''), [busy, setBusy] = useState(false);
  const run = async (p, msg) => { setBusy(true); try { await p; toast.success(msg); setReject(false); setRemarks(''); setDesc(''); setFiles([]); reload(); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  const form = (fields) => { const fd = new FormData(); Object.entries(fields).forEach(([k, v]) => fd.append(k, v)); files.forEach(x => fd.append('images', x)); return fd; };
  const b = `/officer/complaints/${c._id}`;
  if (!mine) return <p className="w-full rounded-lg bg-amber-50 p-3 text-sm text-amber-800">This complaint belongs to your department but is not assigned to you, so you can view it only.</p>;
  return (<div className="card w-full space-y-3"><h3 className="font-bold">Officer actions</h3>
    {c.status === 'Assigned' && <div className="flex gap-2"><button className="btn-primary" disabled={busy} onClick={() => run(api.put(`${b}/accept`), 'Assignment accepted')}>Accept &amp; start work</button><button className="btn-outline" onClick={() => setReject(true)}>Decline</button></div>}
    <Modal open={reject} title="Decline assignment" onClose={() => setReject(false)}><textarea aria-label="Reason" rows={3} className={inputCls} placeholder="Reason (min 5 characters)" value={reason} onChange={e => setReason(e.target.value)} /><button className="btn-primary mt-3" disabled={busy} onClick={() => run(api.put(`${b}/reject`, { reason }), 'Assignment declined')}>Decline assignment</button></Modal>
    {['In Progress', 'On Hold'].includes(c.status) && <div className="space-y-2"><Field label="Remarks for status update"><input className={inputCls} value={remarks} onChange={e => setRemarks(e.target.value)} /></Field><Fup onFiles={setFiles} />
      <button className="btn-outline" disabled={busy} onClick={() => run(api.put(`${b}/status`, form({ status: c.status === 'On Hold' ? 'In Progress' : 'On Hold', remarks })), 'Status updated')}>{c.status === 'On Hold' ? 'Resume work' : 'Put on hold'}</button></div>}
    {c.status === 'In Progress' && <div className="space-y-2 border-t pt-3"><h4 className="font-semibold">Mark as resolved</h4>
      <textarea aria-label="Resolution description" rows={3} className={inputCls} placeholder="What was done? (min 10 characters)" value={desc} onChange={e => setDesc(e.target.value)} />
      <p className="text-xs text-slate-500">An after-work photograph is required.</p><Fup onFiles={setFiles} />
      <button className="btn-primary" disabled={busy} onClick={() => run(api.post(`${b}/resolve`, form({ resolutionDescription: desc })), 'Complaint resolved')}>Mark resolved</button></div>}
  </div>);
}

export default function ComplaintDetail() {
  const { id } = useParams(), { user } = useAuth(), { data: c, err, reload } = useLoad(`/complaints/${id}`);
  const [msg, setMsg] = useState(''), [vis, setVis] = useState('public');
  if (err) return <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{err}</p>;
  if (!c) return <Spinner />;
  const post = (e) => { e.preventDefault(); api.post(`/complaints/${c._id}/comments`, { message: msg, visibility: vis }).then(() => { setMsg(''); reload(); }).catch(x => toast.error(errMsg(x))); };
  const mine = c.assignedOfficerId && String(c.assignedOfficerId._id) === String(user.id);
  const base = `/${user.role}/complaints`;
  return (<div className="mx-auto max-w-4xl space-y-5">
    <Link to={base} className="text-sm text-royal">&larr; Back to complaints</Link>
    <div className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-mono text-xs text-slate-500">{c.complaintId}</p><h1 className="text-2xl font-extrabold">{c.title}</h1></div><Badge status={c.status} /></div>
      <p className="whitespace-pre-line text-slate-700">{c.description}</p>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">{[['Category', c.categoryId?.name], ['Department', c.departmentId?.name], ['Assigned officer', c.assignedOfficerId?.fullName || 'Not yet assigned'], ['Submitted', fmtDate(c.submittedAt)], ['Deadline', fmtDate(c.deadline)],
        ['Citizen', user.role !== 'citizen' ? c.citizenId?.fullName : undefined]].filter(x => x[1] !== undefined).map(([k, v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v || '-'}</dd></div>)}
        <div><dt className="text-slate-500">Priority</dt><dd><PriorityTag p={c.priority} /></dd></div></dl>
      <p className="text-sm text-slate-600">{[c.location?.street, c.location?.landmark, c.location?.area, c.location?.city, c.location?.state, c.location?.postalCode].filter(Boolean).join(', ')}</p>
      {c.location?.latitude != null && <LocationPicker lat={c.location.latitude} lng={c.location.longitude} height={220} />}
      <Photos list={c.images} label="Photographs" />
      {c.resolutionDescription && <div className="rounded-lg bg-green-50 p-3"><h3 className="font-bold text-green-800">Resolution</h3><p className="text-sm">{c.resolutionDescription}</p></div>}
      <Photos list={c.resolutionImages} label="After-work photographs" />
    </div>
    <div className="flex flex-wrap gap-3">{user.role === 'citizen' ? <CitizenActions c={c} reload={reload} /> : user.role === 'admin' ? <AdminActions c={c} reload={reload} /> : <OfficerActions c={c} reload={reload} mine={mine} />}</div>
    <div className="card"><h2 className="mb-3 font-bold">Progress timeline</h2><ol className="space-y-3 border-l-2 border-royal/30 pl-4">{c.history.map(h => (
      <li key={h._id} className="relative"><span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full bg-royal" /><Badge status={h.newStatus} /><span className="ml-2 text-xs text-slate-500">{fmtDate(h.createdAt)} · {h.changedBy?.fullName}</span>
        {h.remarks && <p className="mt-1 text-sm text-slate-600">{h.remarks}</p>}{h.images?.length > 0 && <div className="mt-1 flex gap-2">{h.images.map(s => <img key={s} src={s} alt="Update" className="h-14 w-14 rounded object-cover" />)}</div>}</li>))}</ol></div>
    <div className="card"><h2 className="mb-3 font-bold">Comments</h2>
      {!c.comments.length && <p className="text-sm text-slate-500">No comments yet.</p>}
      {c.comments.map(m => <div key={m._id} className="border-t py-2 first:border-0"><p className="text-sm"><b>{m.userId?.fullName}</b> <span className="text-xs text-slate-500">({m.userId?.role}) · {fmtDate(m.createdAt)}</span>{m.visibility === 'internal' && <span className="ml-2 rounded bg-slate-200 px-1.5 text-xs">internal</span>}</p><p className="text-sm text-slate-700">{m.message}</p></div>)}
      <form onSubmit={post} className="mt-3 flex flex-col gap-2 sm:flex-row"><input aria-label="Add a comment" required className={inputCls + ' !mt-0 flex-1'} placeholder={user.role === 'officer' ? 'Add a remark or update' : 'Add a comment'} value={msg} onChange={e => setMsg(e.target.value)} maxLength={1000} />
        {user.role !== 'citizen' && <select aria-label="Visibility" className={inputCls + ' !mt-0 sm:w-40'} value={vis} onChange={e => setVis(e.target.value)}><option value="public">Visible to citizen</option><option value="internal">Internal remark</option></select>}
        <button className="btn-primary">Post</button></form></div>
  </div>);
}
