import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api.js';
import { useLoad } from '../../hooks.js';
import { Spinner, Empty, Field, inputCls, fmtDate } from '../../components/ui.jsx';
import { Modal, Pager, PageTitle } from '../../components/shared.jsx';
const Status = ({ on }) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${on ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{on ? 'Active' : 'Suspended'}</span>;

function Table({ role, onEdit }) {
  const [q, setQ] = useState(''), [active, setActive] = useState(''), [page, setPage] = useState(1), [confirm, setConfirm] = useState(null), [view, setView] = useState(null);
  const { data, pagination, reload } = useLoad('/admin/users', { role, q: q || undefined, isActive: active || undefined, page, limit: 10 });
  const toggle = () => api.put(`/admin/users/${confirm._id}/status`, { isActive: !confirm.isActive }).then(() => { toast.success('Account updated'); setConfirm(null); reload(); }).catch(x => toast.error(errMsg(x)));
  return (<>
    <div className="mb-4 grid gap-3 md:grid-cols-3"><input aria-label="Search" className={inputCls + ' !mt-0'} placeholder="Search name, email, phone" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
      <select aria-label="Account status" className={inputCls + ' !mt-0'} value={active} onChange={e => { setActive(e.target.value); setPage(1); }}><option value="">All accounts</option><option value="true">Active</option><option value="false">Suspended</option></select></div>
    {!data ? <Spinner /> : !data.length ? <Empty text="No users found." /> : <div className="card overflow-x-auto !p-0"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['ID', 'Name', 'Email', 'Phone', role === 'officer' ? 'Department' : 'Registered', 'Status', ''].map(h => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
      <tbody>{data.map(u => <tr key={u._id} className="border-t"><td className="px-4 py-3 font-mono text-xs">{u._id.slice(-6).toUpperCase()}</td><td className="px-4 py-3 font-medium">{u.fullName}</td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3">{u.phone}</td>
        <td className="px-4 py-3">{role === 'officer' ? u.departmentId?.name : fmtDate(u.createdAt)}</td><td className="px-4 py-3"><Status on={u.isActive} /></td>
        <td className="space-x-3 px-4 py-3 text-sm font-semibold">{role === 'officer' ? <button className="text-royal" onClick={() => onEdit(u)}>Edit</button> : <button className="text-royal" onClick={() => setView(u)}>View</button>}<button className={u.isActive ? 'text-red-600' : 'text-green-700'} onClick={() => setConfirm(u)}>{u.isActive ? 'Suspend' : 'Activate'}</button></td></tr>)}</tbody></table></div>}
    <Pager pg={pagination} onPage={setPage} />
    <Modal open={!!confirm} title={confirm?.isActive ? 'Suspend account?' : 'Activate account?'} onClose={() => setConfirm(null)}><p className="text-sm text-slate-600">{confirm?.fullName} ({confirm?.email})</p><div className="mt-4 flex gap-2"><button className="btn-primary" onClick={toggle}>Confirm</button><button className="btn-outline" onClick={() => setConfirm(null)}>Cancel</button></div></Modal>
    <Modal open={!!view} title="Citizen profile" onClose={() => setView(null)}>{view && <dl className="space-y-1 text-sm">{[['Name', view.fullName], ['Email', view.email], ['Phone', view.phone], ['City', view.city], ['Area', view.area], ['Registered', fmtDate(view.createdAt)], ['Status', view.isActive ? 'Active' : 'Suspended']].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v || '-'}</dd></div>)}</dl>}</Modal></>);
}
export function Citizens() { return <><PageTitle>Citizen Management</PageTitle><Table role="citizen" /></>; }
export function Officers() {
  const [edit, setEdit] = useState(null), [depts, setDepts] = useState([]), [busy, setBusy] = useState(false), [key, setKey] = useState(0);
  const open = async (o) => { if (!depts.length) setDepts((await api.get('/admin/departments')).data.data); setEdit(o || { fullName: '', email: '', phone: '', password: '', departmentId: '', isNew: true }); };
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      if (edit.isNew) await api.post('/admin/officers', { fullName: edit.fullName, email: edit.email, phone: edit.phone, password: edit.password, departmentId: edit.departmentId });
      else await api.put(`/admin/officers/${edit._id}`, { fullName: edit.fullName, phone: edit.phone, departmentId: edit.departmentId?._id || edit.departmentId });
      toast.success('Officer saved'); setEdit(null); setKey(k => k + 1);
    } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  return (<><PageTitle action={<button className="btn-primary" onClick={() => open()}>Add officer</button>}>Officer Management</PageTitle><Table key={key} role="officer" onEdit={open} />
    <Modal open={!!edit} title={edit?.isNew ? 'Add officer' : 'Edit officer'} onClose={() => setEdit(null)}>{edit && <form onSubmit={save} className="space-y-3">
      <Field label="Full name"><input required className={inputCls} value={edit.fullName} onChange={set('fullName')} /></Field>
      {edit.isNew && <Field label="Email"><input required type="email" className={inputCls} value={edit.email} onChange={set('email')} /></Field>}
      <Field label="Mobile number"><input required className={inputCls} maxLength={10} value={edit.phone} onChange={set('phone')} /></Field>
      {edit.isNew && <Field label="Temporary password (8+, upper, lower, digit)"><input required type="password" className={inputCls} value={edit.password} onChange={set('password')} /></Field>}
      <Field label="Department"><select required className={inputCls} value={edit.departmentId?._id || edit.departmentId || ''} onChange={set('departmentId')}><option value="">Select</option>{depts.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}</select></Field>
      <button className="btn-primary w-full" disabled={busy}>Save</button></form>}</Modal></>);
}
