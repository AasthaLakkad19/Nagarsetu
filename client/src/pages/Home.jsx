import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Megaphone, UserCheck, Wrench, Star, ChevronDown } from 'lucide-react';
import api from '../api.js';
import { Counter, Badge, Spinner, fmtDate } from '../components/ui.jsx';

const FAQ = [['How do I report an issue?', 'Create a free citizen account, then submit a complaint with a description, location and photos. (The report form arrives in Stage 4.)'],
  ['How do I track my complaint?', 'Use the complaint ID (for example NS-2026-000001) on the Track Complaint page. No login is needed.'],
  ['Is my personal information public?', 'No. Public pages show only the complaint, area and status, never your name or contact details.'],
  ['What if my issue is not resolved properly?', 'You can reopen a resolved complaint within 14 days and rate the resolution.']];
const STEPS = [[Megaphone, 'Report', 'Describe the problem with photos and location.'], [UserCheck, 'Assign', 'It is routed to the right department and officer.'],
  [Wrench, 'Resolve', 'The officer updates progress and fixes the issue.'], [Star, 'Review', 'You verify the fix and rate the service.']];

export default function Home() {
  const [stats, setStats] = useState(null), [cats, setCats] = useState([]), [recent, setRecent] = useState(null), [depts, setDepts] = useState([]), [faq, setFaq] = useState(-1);
  const { hash } = useLocation();
  useEffect(() => {
    api.get('/public/stats').then(r => setStats(r.data.data)).catch(() => setStats({}));
    api.get('/public/categories').then(r => setCats(r.data.data.slice(0, 8))).catch(() => {});
    api.get('/complaints/public', { params: { limit: 6 } }).then(r => setRecent(r.data.data)).catch(() => setRecent([]));
    api.get('/public/departments').then(r => setDepts(r.data.data)).catch(() => {});
  }, []);
  useEffect(() => { if (hash && depts.length) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }); }, [hash, depts]);
  const S = stats || {};
  return (
    <>
      <section className="bg-gradient-to-br from-navy via-navy to-royal text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 md:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="mb-3 inline-block rounded-full bg-white/10 px-3 py-1 text-sm">Connecting Citizens. Improving Communities.</p>
            <h1 className="!text-white text-4xl font-extrabold leading-tight md:text-5xl">Your City, Your Voice, Our Responsibility.</h1>
            <p className="mt-4 text-blue-100">Report potholes, garbage, water leaks, broken streetlights and more. Follow every step until it is fixed.</p>
            <div className="mt-6 flex flex-wrap gap-3"><Link to="/register" className="btn bg-teal text-white hover:bg-teal/90">Report an Issue</Link><Link to="/track" className="btn border border-white/40 text-white hover:bg-white/10">Track Complaint</Link></div>
          </motion.div>
          <div className="grid grid-cols-2 gap-3" aria-hidden="true">{['Roads', 'Water', 'Streetlights', 'Sanitation'].map((t, i) => <motion.div key={t} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1 }} className="rounded-2xl bg-white/10 p-6 text-center font-display text-lg font-bold backdrop-blur">{t}</motion.div>)}</div>
        </div>
      </section>
      <section className="mx-auto -mt-8 max-w-6xl px-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[['Total complaints', S.totalComplaints], ['Resolved', S.resolvedComplaints], ['Pending', S.pendingComplaints], ['Citizens', S.registeredCitizens], ['Avg. resolution (days)', S.avgResolutionDays, 1]].map(([l, v, d]) => (
            <div key={l} className="card text-center"><p className="font-display text-3xl font-extrabold text-royal">{stats ? <Counter value={v || 0} decimals={d || 0} /> : '...'}</p><p className="text-sm text-slate-500">{l}</p></div>))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold">Popular categories</h2>
        <div className="mt-4 flex flex-wrap gap-2">{cats.map(c => <Link key={c._id} to={`/complaints?categoryId=${c._id}`} className="rounded-full bg-white px-4 py-2 text-sm font-medium shadow-sm ring-1 ring-slate-200 hover:ring-royal">{c.name}</Link>)}</div>
      </section>
      <section className="bg-white py-14"><div className="mx-auto max-w-6xl px-4">
        <h2 className="text-2xl font-bold">How NagarSetu works</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-4">{STEPS.map(([I, t, d], i) => <motion.div key={t} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="card"><I className="mb-2 text-teal" /><h3 className="font-bold">{i + 1}. {t}</h3><p className="text-sm text-slate-600">{d}</p></motion.div>)}</div>
      </div></section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex items-end justify-between"><h2 className="text-2xl font-bold">Recent public complaints</h2><Link to="/complaints" className="text-sm font-semibold text-royal">View all</Link></div>
        {!recent ? <Spinner /> : <div className="mt-4 grid gap-4 md:grid-cols-3">{recent.map(c => (
          <Link key={c.complaintId} to={`/track/${c.complaintId}`} className="card block"><div className="mb-2 flex items-center justify-between"><span className="text-xs text-slate-500">{c.complaintId}</span><Badge status={c.status} /></div>
            <h3 className="font-semibold">{c.title}</h3><p className="mt-1 text-sm text-slate-500">{c.location?.area} · {fmtDate(c.submittedAt)}</p></Link>))}</div>}
      </section>
      <section id="departments" className="bg-white py-14"><div className="mx-auto max-w-6xl px-4">
        <h2 className="text-2xl font-bold">Departments</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">{depts.map(d => <div key={d.departmentCode} className="rounded-xl border border-slate-200 p-4"><h3 className="font-semibold">{d.name}</h3><p className="text-sm text-slate-500">{d.contactEmail}</p></div>)}</div>
      </div></section>
      <section className="mx-auto max-w-3xl px-4 py-14">
        <h2 className="mb-4 text-2xl font-bold">Frequently asked questions</h2>
        {FAQ.map(([q, a], i) => (
          <div key={q} className="mb-2 rounded-xl bg-white ring-1 ring-slate-100">
            <button className="flex w-full items-center justify-between px-4 py-3 text-left font-medium" aria-expanded={faq === i} onClick={() => setFaq(faq === i ? -1 : i)}>{q}<ChevronDown className={`transition ${faq === i ? 'rotate-180' : ''}`} /></button>
            {faq === i && <p className="px-4 pb-3 text-sm text-slate-600">{a}</p>}
          </div>))}
      </section>
    </>
  );
}
