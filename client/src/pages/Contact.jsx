import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api.js';
import { Field, PageHead, inputCls } from '../components/ui.jsx';
export default function Contact() {
  const empty = { name: '', email: '', subject: '', message: '' };
  const [f, setF] = useState(empty), [busy, setBusy] = useState(false), [e, setE] = useState({});
  const on = (k) => (ev) => setF({ ...f, [k]: ev.target.value });
  const submit = async (ev) => {
    ev.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email';
    if (f.subject.trim().length < 3) er.subject = 'Enter a subject';
    if (f.message.trim().length < 10) er.message = 'Message must be at least 10 characters';
    setE(er); if (Object.keys(er).length) return;
    setBusy(true);
    try { const r = await api.post('/contact', f); toast.success(r.data.message); setF(empty); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  return (<><PageHead title="Contact Us" sub="Questions, suggestions or feedback about the platform." />
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-3">
      <form onSubmit={submit} className="card space-y-4 md:col-span-2" noValidate>
        <Field label="Name" error={e.name}><input className={inputCls} value={f.name} onChange={on('name')} /></Field>
        <Field label="Email" error={e.email}><input type="email" className={inputCls} value={f.email} onChange={on('email')} /></Field>
        <Field label="Subject" error={e.subject}><input className={inputCls} value={f.subject} onChange={on('subject')} /></Field>
        <Field label="Message" error={e.message}><textarea rows={5} className={inputCls} value={f.message} onChange={on('message')} /></Field>
        <button className="btn-primary" disabled={busy}>{busy ? 'Sending...' : 'Send message'}</button>
      </form>
      <aside className="card h-fit space-y-2 text-sm"><h2 className="font-bold">Contact information</h2><p>Rajkot Municipal Corporation (demo)</p><p>support@nagsetu.demo</p><p>0281-2000000</p><p>Mon to Sat, 10 AM to 6 PM</p></aside>
    </div></>);
}
