import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api.js';
import { useAuth, roleHome } from '../context/AuthContext.jsx';
import { Field, inputCls } from '../components/ui.jsx';

const Shell = ({ title, sub, children }) => (
  <div className="mx-auto max-w-md px-4 py-12"><div className="card"><h1 className="text-2xl font-extrabold">{title}</h1><p className="mb-5 text-sm text-slate-500">{sub}</p>{children}</div></div>);
function Resend({ email }) {
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); try { const r = await api.post('/auth/resend-verification', { email }); toast.success(r.data.message); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  return <button type="button" className="btn-outline w-full" disabled={busy || !email} onClick={go}>{busy ? 'Sending...' : 'Resend verification email'}</button>;
}
function CheckEmail({ email }) {
  return (<Shell title="Check your email" sub="One more step to activate your account">
    <p>We sent a verification link to <b>{email}</b>. Click it to activate your account. The link is valid for 24 hours.</p>
    <p className="mt-2 text-sm text-slate-500">Cannot find it? Look in your spam folder, or resend it below.</p>
    <div className="mt-4 space-y-2"><Resend email={email} /><Link className="btn-primary w-full" to="/login">Go to login</Link></div></Shell>);
}
export function VerifyEmail() {
  const [sp] = useSearchParams(), token = sp.get('token') || '', ran = useRef(false);
  const [state, setState] = useState(token ? 'loading' : 'missing'), [msg, setMsg] = useState('');
  useEffect(() => {
    if (!token || ran.current) return; ran.current = true; // the guard stops React dev mode from using the one-time token twice
    api.post('/auth/verify-email', { token }).then(r => { setState('ok'); setMsg(r.data.message); }).catch(x => { setState('error'); setMsg(errMsg(x)); });
  }, [token]);
  return (<Shell title="Email verification" sub="">
    {state === 'loading' && <p role="status">Verifying your email...</p>}
    {state === 'ok' && <><p className="rounded-lg bg-green-50 p-3 text-green-800">{msg}</p><Link to="/login" className="btn-primary mt-4 w-full">Go to login</Link></>}
    {state === 'error' && <><p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{msg}</p><Link to="/login" className="btn-outline mt-4 w-full">Back to login</Link></>}
    {state === 'missing' && <p role="alert" className="text-red-700">This link has no token. Open the link from your email again.</p>}
  </Shell>);
}
const strength = (p) => [p.length >= 8, /[A-Z]/.test(p), /[a-z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;

export function Login() {
  const { user, login } = useAuth(), nav = useNavigate(), loc = useLocation();
  const [f, setF] = useState({ email: '', password: '', remember: false }), [busy, setBusy] = useState(false), [unverified, setUnverified] = useState(false);
  if (user) return <Navigate to={roleHome[user.role]} replace />;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const u = await login(f.email.trim(), f.password, f.remember); toast.success(`Welcome, ${u.fullName}`); nav(loc.state?.from || roleHome[u.role], { replace: true }); }
    catch (x) { setUnverified(x.response?.data?.code === 'EMAIL_NOT_VERIFIED'); toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  return (<Shell title="Welcome back" sub="Log in to NagarSetu">
    <form onSubmit={submit} className="space-y-4">
      <Field label="Email"><input type="email" required className={inputCls} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
      <Field label="Password"><input type="password" required className={inputCls} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></Field>
      <div className="flex items-center justify-between text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={f.remember} onChange={e => setF({ ...f, remember: e.target.checked })} /> Remember me</label><Link to="/forgot-password" className="text-royal">Forgot password?</Link></div>
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in...' : 'Login'}</button>
      {unverified && <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><p>Your email is not verified yet. Open the link we emailed you, or request a new one.</p><Resend email={f.email.trim()} /></div>}
    </form>
    <p className="mt-4 text-center text-sm">New here? <Link to="/register" className="font-semibold text-royal">Create an account</Link></p>
  </Shell>);
}

export function Register() {
  const nav = useNavigate();
  const [f, setF] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '', city: 'Rajkot', area: '', terms: false }), [e, setE] = useState({}), [busy, setBusy] = useState(false), [sent, setSent] = useState('');
  const on = (k) => (ev) => setF({ ...f, [k]: ev.target.value });
  const s = strength(f.password);
  const submit = async (ev) => {
    ev.preventDefault();
    const er = {};
    if (f.fullName.trim().length < 2) er.fullName = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email';
    if (!/^[6-9]\d{9}$/.test(f.phone)) er.phone = 'Enter a valid 10-digit Indian mobile number';
    if (s < 4 || f.password.length < 8) er.password = 'Use 8+ characters with upper case, lower case and a digit';
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match';
    if (f.city.trim().length < 2) er.city = 'Enter your city';
    if (!f.terms) er.terms = 'Please accept the terms';
    setE(er); if (Object.keys(er).length) return;
    setBusy(true);
    try { await api.post('/auth/register', { fullName: f.fullName.trim(), email: f.email.trim(), phone: f.phone, password: f.password, city: f.city.trim(), area: f.area.trim() }); toast.success('Registration successful. Check your email.'); setSent(f.email.trim()); }
    catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  if (sent) return <CheckEmail email={sent} />;
  return (<Shell title="Create your account" sub="Citizen registration">
    <form onSubmit={submit} className="space-y-3" noValidate>
      <Field label="Full name" error={e.fullName}><input className={inputCls} value={f.fullName} onChange={on('fullName')} /></Field>
      <Field label="Email" error={e.email}><input type="email" className={inputCls} value={f.email} onChange={on('email')} /></Field>
      <Field label="Mobile number" error={e.phone}><input inputMode="numeric" maxLength={10} className={inputCls} value={f.phone} onChange={on('phone')} /></Field>
      <Field label="Password" error={e.password}><input type="password" className={inputCls} value={f.password} onChange={on('password')} autoComplete="new-password" /></Field>
      {f.password && <div aria-live="polite"><div className="flex gap-1">{[1, 2, 3, 4, 5].map(i => <div key={i} className={`h-1.5 flex-1 rounded ${i <= s ? (s < 3 ? 'bg-red-400' : s < 5 ? 'bg-amber-400' : 'bg-green-500') : 'bg-slate-200'}`} />)}</div><p className="mt-1 text-xs text-slate-500">{s < 3 ? 'Weak' : s < 5 ? 'Good' : 'Strong'}</p></div>}
      <Field label="Confirm password" error={e.confirm}><input type="password" className={inputCls} value={f.confirm} onChange={on('confirm')} autoComplete="new-password" /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="City" error={e.city}><input className={inputCls} value={f.city} onChange={on('city')} /></Field><Field label="Area"><input className={inputCls} value={f.area} onChange={on('area')} /></Field></div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={f.terms} onChange={ev => setF({ ...f, terms: ev.target.checked })} /> I agree to the terms and conditions and privacy policy.</label>
      {e.terms && <p className="text-xs text-red-600">{e.terms}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating...' : 'Register'}</button>
    </form>
    <p className="mt-4 text-center text-sm">Already registered? <Link to="/login" className="font-semibold text-royal">Login</Link></p>
  </Shell>);
}

export function Forgot() {
  const [email, setEmail] = useState(''), [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true); try { await api.post('/auth/forgot-password', { email }); setDone(true); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  return (<Shell title="Forgot password" sub="We will send a reset link if the email is registered.">
    {done ? <p className="rounded-lg bg-green-50 p-3 text-green-800">If that email is registered, a reset link has been sent. In development mode the link is printed in the API server terminal.</p> : (
      <form onSubmit={submit} className="space-y-4"><Field label="Email"><input type="email" required className={inputCls} value={email} onChange={e => setEmail(e.target.value)} /></Field><button className="btn-primary w-full" disabled={busy}>Send reset link</button></form>)}
    <p className="mt-4 text-center text-sm"><Link to="/login" className="text-royal">Back to login</Link></p>
  </Shell>);
}

export function Reset() {
  const [sp] = useSearchParams(), nav = useNavigate(), token = sp.get('token') || '';
  const [p, setP] = useState(''), [c, setC] = useState(''), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (strength(p) < 4 || p.length < 8) return toast.error('Use 8+ characters with upper case, lower case and a digit');
    if (p !== c) return toast.error('Passwords do not match');
    setBusy(true);
    try { const r = await api.post('/auth/reset-password', { token, password: p }); toast.success(r.data.message); nav('/login'); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  if (!token) return <Shell title="Reset password" sub=""><p className="text-red-700">This reset link is missing its token. Request a new one.</p><Link to="/forgot-password" className="text-royal">Forgot password</Link></Shell>;
  return (<Shell title="Set a new password" sub="Choose a strong password.">
    <form onSubmit={submit} className="space-y-4"><Field label="New password"><input type="password" className={inputCls} value={p} onChange={e => setP(e.target.value)} /></Field>
      <Field label="Confirm password"><input type="password" className={inputCls} value={c} onChange={e => setC(e.target.value)} /></Field><button className="btn-primary w-full" disabled={busy}>Update password</button></form>
  </Shell>);
}
