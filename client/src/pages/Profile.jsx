import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Field, inputCls } from '../components/ui.jsx';
import { PageTitle } from '../components/shared.jsx';
export default function Profile() {
  const { user, refresh } = useAuth(), base = { officer: '/officer', admin: '/admin' }[user.role] || '/citizens';
  const [f, setF] = useState({ fullName: user.fullName, phone: user.phone || '', city: user.city || '', area: user.area || '' }), [img, setImg] = useState(null), [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const fd = new FormData(); Object.entries(f).forEach(([k, v]) => fd.append(k, v)); if (img) fd.append('profileImage', img); await api.put(`${base}/profile`, fd); await refresh(); toast.success('Profile updated'); }
    catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  const change = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match');
    try { await api.put(`${base}/password`, { currentPassword: pw.currentPassword, newPassword: pw.newPassword }); toast.success('Password changed'); setPw({ currentPassword: '', newPassword: '', confirm: '' }); } catch (x) { toast.error(errMsg(x)); }
  };
  return (<div className="mx-auto max-w-2xl space-y-6"><PageTitle>My Profile</PageTitle>
    <form onSubmit={save} className="card space-y-4">
      <p className="text-sm text-slate-500">Email: <b>{user.email}</b> (cannot be changed)</p>
      <Field label="Full name"><input className={inputCls} value={f.fullName} onChange={e => setF({ ...f, fullName: e.target.value })} /></Field>
      <Field label="Mobile number"><input className={inputCls} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} maxLength={10} /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="City"><input className={inputCls} value={f.city} onChange={e => setF({ ...f, city: e.target.value })} /></Field><Field label="Area"><input className={inputCls} value={f.area} onChange={e => setF({ ...f, area: e.target.value })} /></Field></div>
      <Field label="Profile image (JPG, PNG, WEBP)"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setImg(e.target.files[0])} className="mt-1 block" /></Field>
      <button className="btn-primary" disabled={busy}>Save changes</button></form>
    <form onSubmit={change} className="card space-y-4"><h2 className="font-bold">Change password</h2>
      <Field label="Current password"><input type="password" className={inputCls} value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
      <Field label="New password (8+ chars, upper, lower, digit)"><input type="password" className={inputCls} value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></Field>
      <Field label="Confirm new password"><input type="password" className={inputCls} value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} /></Field>
      <button className="btn-outline">Change password</button></form></div>);
}
