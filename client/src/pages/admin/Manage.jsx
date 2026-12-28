import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api.js';
import { useLoad } from '../../hooks.js';
import { Spinner, Empty, Field, inputCls } from '../../components/ui.jsx';
import { Modal, PageTitle } from '../../components/shared.jsx';
const On = ({ v }) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${v ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>{v ? 'Active' : 'Inactive'}</span>;

export function Departments() {
  const { data, reload } = useLoad('/admin/departments'), [m, setM] = useState(null), [del, setDel] = useState(null);
  const save = (e) => { e.preventDefault(); const { _id, stats, categories, createdAt, updatedAt, __v, ...body } = m; (_id ? api.put(`/admin/departments/${_id}`, body) : api.post('/admin/departments', body)).then(() => { toast.success('Department saved'); setM(null); reload(); }).catch(x => toast.error(errMsg(x))); };
  const remove = () => api.delete(`/admin/departments/${del._id}`).then(() => { toast.success('Department deleted'); setDel(null); reload(); }).catch(x => { toast.error(errMsg(x)); setDel(null); });
  const set = (k) => (e) => setM({ ...m, [k]: e.target.value });
  return (<><PageTitle action={<button className="btn-primary" onClick={() => setM({ name: '', departmentCode: '', description: '', contactEmail: '', contactPhone: '', isActive: true })}>Create department</button>}>Department Management</PageTitle>
    {!data ? <Spinner /> : <div className="card overflow-x-auto !p-0"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Name', 'Code', 'Officers', 'Complaints', 'Open', 'Status', ''].map(h => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
      <tbody>{data.map(d => <tr key={d._id} className="border-t"><td className="px-4 py-3 font-medium">{d.name}</td><td className="px-4 py-3">{d.departmentCode}</td><td className="px-4 py-3">{d.stats.officers}</td><td className="px-4 py-3">{d.stats.complaints}</td><td className="px-4 py-3">{d.stats.openComplaints}</td><td className="px-4 py-3"><On v={d.isActive} /></td>
        <td className="space-x-3 px-4 py-3 font-semibold"><Link className="text-royal" to={`/admin/complaints?departmentId=${d._id}`}>Complaints</Link><button className="text-royal" onClick={() => setM(d)}>Edit</button><button className="text-red-600" onClick={() => setDel(d)}>Delete</button></td></tr>)}</tbody></table></div>}
    <Modal open={!!m} title={m?._id ? 'Edit department' : 'Create department'} onClose={() => setM(null)}>{m && <form onSubmit={save} className="space-y-3">
      <Field label="Name"><input required className={inputCls} value={m.name} onChange={set('name')} /></Field><Field label="Code"><input required className={inputCls} value={m.departmentCode} onChange={set('departmentCode')} maxLength={12} /></Field>
      <Field label="Description"><input className={inputCls} value={m.description || ''} onChange={set('description')} /></Field><Field label="Contact email"><input type="email" className={inputCls} value={m.contactEmail || ''} onChange={set('contactEmail')} /></Field>
      <Field label="Contact phone"><input className={inputCls} value={m.contactPhone || ''} onChange={set('contactPhone')} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={m.isActive} onChange={e => setM({ ...m, isActive: e.target.checked })} /> Active</label><button className="btn-primary w-full">Save</button></form>}</Modal>
    <Modal open={!!del} title="Delete department?" onClose={() => setDel(null)}><p className="text-sm text-slate-600">{del?.name} can only be deleted if it has no complaints, officers or categories. Otherwise deactivate it.</p><div className="mt-4 flex gap-2"><button className="btn-primary !bg-red-600" onClick={remove}>Delete</button><button className="btn-outline" onClick={() => setDel(null)}>Cancel</button></div></Modal></>);
}

export function Categories() {
  const { data, reload } = useLoad('/admin/categories'), [depts, setDepts] = useState([]), [m, setM] = useState(null);
  useEffect(() => { api.get('/admin/departments').then(r => setDepts(r.data.data)).catch(() => {}); }, []);
  const save = (e) => { e.preventDefault(); const body = { name: m.name, description: m.description || undefined, departmentId: m.departmentId?._id || m.departmentId, defaultPriority: m.defaultPriority, isActive: m.isActive, subcategories: m.subs.split(',').map(s => s.trim()).filter(Boolean) };
    (m._id ? api.put(`/admin/categories/${m._id}`, body) : api.post('/admin/categories', body)).then(() => { toast.success('Category saved'); setM(null); reload(); }).catch(x => toast.error(errMsg(x))); };
  const set = (k) => (e) => setM({ ...m, [k]: e.target.value });
  return (<><PageTitle action={<button className="btn-primary" onClick={() => setM({ name: '', description: '', subs: '', departmentId: '', defaultPriority: 'Medium', isActive: true })}>Add category</button>}>Category Management</PageTitle>
    {!data ? <Spinner /> : !data.length ? <Empty text="No categories." /> : <div className="card overflow-x-auto !p-0"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Category', 'Subcategories', 'Department', 'Default priority', 'Status', ''].map(h => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
      <tbody>{data.map(c => <tr key={c._id} className="border-t"><td className="px-4 py-3 font-medium">{c.name}</td><td className="px-4 py-3 text-slate-600">{c.subcategories?.join(', ')}</td><td className="px-4 py-3">{c.departmentId?.name}</td><td className="px-4 py-3">{c.defaultPriority}</td><td className="px-4 py-3"><On v={c.isActive} /></td><td className="px-4 py-3"><button className="font-semibold text-royal" onClick={() => setM({ ...c, subs: (c.subcategories || []).join(', ') })}>Edit</button></td></tr>)}</tbody></table></div>}
    <Modal open={!!m} title={m?._id ? 'Edit category' : 'Add category'} onClose={() => setM(null)}>{m && <form onSubmit={save} className="space-y-3">
      <Field label="Name"><input required className={inputCls} value={m.name} onChange={set('name')} /></Field><Field label="Subcategories (comma separated)"><input className={inputCls} value={m.subs} onChange={set('subs')} /></Field>
      <Field label="Responsible department"><select required className={inputCls} value={m.departmentId?._id || m.departmentId || ''} onChange={set('departmentId')}><option value="">Select</option>{depts.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}</select></Field>
      <Field label="Default priority"><select className={inputCls} value={m.defaultPriority} onChange={set('defaultPriority')}>{['Low', 'Medium', 'High', 'Critical'].map(p => <option key={p}>{p}</option>)}</select></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={m.isActive} onChange={e => setM({ ...m, isActive: e.target.checked })} /> Active</label><button className="btn-primary w-full">Save</button></form>}</Modal></>);
}
