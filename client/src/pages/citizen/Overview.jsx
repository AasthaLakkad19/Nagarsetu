import { Link } from 'react-router-dom';
import { FileText, Clock, Loader, CheckCircle2, XCircle, Plus } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useLoad } from '../../hooks.js';
import { Badge, Spinner, fmtDate } from '../../components/ui.jsx';
import { StatCard, ChartBox, PageTitle, STATUS_HEX } from '../../components/shared.jsx';
export default function Overview() {
  const { data: d, err } = useLoad('/citizens/dashboard');
  if (err) return <p role="alert" className="text-red-600">{err}</p>;
  if (!d) return <Spinner />;
  const t = d.totals;
  return (<>
    <PageTitle action={<Link to="/citizen/report" className="btn-primary"><Plus size={18} /> Report New Issue</Link>}>Dashboard</PageTitle>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5"><StatCard icon={FileText} label="Total" value={t.total} /><StatCard icon={Clock} label="Pending" value={t.pending} color="text-purple-600" /><StatCard icon={Loader} label="In progress" value={t.inProgress} color="text-orange-500" /><StatCard icon={CheckCircle2} label="Resolved" value={t.resolved} color="text-green-600" /><StatCard icon={XCircle} label="Rejected" value={t.rejected} color="text-red-500" /></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <ChartBox title="Complaint status"><PieChart><Pie data={d.byStatus} dataKey="count" nameKey="status" innerRadius={50} outerRadius={85}>{d.byStatus.map(s => <Cell key={s.status} fill={STATUS_HEX[s.status]} />)}</Pie><Tooltip /><Legend /></PieChart></ChartBox>
      <ChartBox title="Monthly activity"><BarChart data={d.monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} /></BarChart></ChartBox>
    </div>
    <p className="mt-4 text-sm text-slate-600">Average resolution time for your resolved complaints: <b>{d.avgResolutionHours != null ? `${d.avgResolutionHours} hours` : 'not available yet'}</b></p>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <div className="card"><h2 className="mb-3 font-bold">Recent complaints</h2>{!d.recentComplaints.length ? <p className="text-sm text-slate-500">You have not reported anything yet.</p> : d.recentComplaints.map(c => <Link key={c._id} to={`/citizen/complaints/${c._id}`} className="flex items-center justify-between border-t py-2 first:border-0"><span><span className="block text-sm font-medium">{c.title}</span><span className="text-xs text-slate-500">{c.complaintId} · {fmtDate(c.submittedAt)}</span></span><Badge status={c.status} /></Link>)}</div>
      <div className="card"><h2 className="mb-3 font-bold">Recent notifications</h2>{!d.recentNotifications.length ? <p className="text-sm text-slate-500">No notifications.</p> : d.recentNotifications.map(n => <div key={n._id} className="border-t py-2 first:border-0"><p className={`text-sm ${n.isRead ? '' : 'font-semibold'}`}>{n.title}</p><p className="text-xs text-slate-500">{n.message}</p></div>)}<Link to="/citizen/notifications" className="mt-2 block text-sm font-semibold text-royal">View all ({d.unreadNotifications} unread)</Link></div>
    </div></>);
}
