import { Link } from 'react-router-dom';
import { Inbox, PlayCircle, CheckCircle2, AlertTriangle, ListChecks } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useLoad } from '../../hooks.js';
import { Badge, Spinner, fmtDate } from '../../components/ui.jsx';
import { StatCard, ChartBox, PageTitle, STATUS_HEX } from '../../components/shared.jsx';
export default function Overview() {
  const { data: d, err } = useLoad('/officer/dashboard');
  if (err) return <p role="alert" className="text-red-600">{err}</p>;
  if (!d) return <Spinner />;
  const t = d.totals;
  return (<><PageTitle>Officer Dashboard</PageTitle>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5"><StatCard icon={ListChecks} label="Total assigned" value={t.assigned} /><StatCard icon={Inbox} label="New assignments" value={t.newAssignments} color="text-indigo-600" /><StatCard icon={PlayCircle} label="In progress" value={t.inProgress} color="text-orange-500" /><StatCard icon={CheckCircle2} label="Resolved" value={t.resolved} color="text-green-600" /><StatCard icon={AlertTriangle} label="Overdue" value={t.overdue} color="text-red-500" /></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <ChartBox title="Status distribution"><PieChart><Pie data={d.statusDistribution} dataKey="count" nameKey="status" innerRadius={50} outerRadius={85}>{d.statusDistribution.map(s => <Cell key={s.status} fill={STATUS_HEX[s.status]} />)}</Pie><Tooltip /><Legend /></PieChart></ChartBox>
      <ChartBox title="My activity, last 7 days"><BarChart data={d.weeklyActivity}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#0D9488" radius={[6, 6, 0, 0]} /></BarChart></ChartBox></div>
    <div className="card mt-5"><h2 className="mb-3 font-bold">Recent assignments</h2>{!d.recentAssignments.length ? <p className="text-sm text-slate-500">No new assignments.</p> : d.recentAssignments.map(c => <Link key={c._id} to={`/officer/complaints/${c._id}`} className="flex items-center justify-between border-t py-2 first:border-0"><span><span className="block text-sm font-medium">{c.title}</span><span className="text-xs text-slate-500">{c.complaintId} · due {fmtDate(c.deadline)}</span></span><Badge status={c.status} /></Link>)}</div></>);
}
