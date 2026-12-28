import { Link } from 'react-router-dom';
import { Users, ShieldCheck, Building2, FileText, Clock, CheckCircle2, AlertTriangle, Timer } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import { useLoad } from '../../hooks.js';
import { Badge, Spinner, fmtDate } from '../../components/ui.jsx';
import { StatCard, ChartBox, PageTitle, STATUS_HEX, PriorityTag } from '../../components/shared.jsx';
export default function Dashboard() {
  const { data: d, err } = useLoad('/admin/dashboard');
  if (err) return <p role="alert" className="text-red-600">{err}</p>;
  if (!d) return <Spinner />;
  const t = d.totals;
  return (<><PageTitle>Admin Dashboard</PageTitle>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><StatCard icon={Users} label="Citizens" value={t.citizens} /><StatCard icon={ShieldCheck} label="Officers" value={t.officers} color="text-teal" /><StatCard icon={Building2} label="Departments" value={t.departments} color="text-indigo-600" /><StatCard icon={FileText} label="Complaints" value={t.complaints} />
      <StatCard icon={Clock} label="Pending" value={t.pending} color="text-orange-500" /><StatCard icon={CheckCircle2} label="Resolved" value={t.resolved} color="text-green-600" /><StatCard icon={AlertTriangle} label="Overdue" value={t.overdue} color="text-red-500" /><StatCard icon={Timer} label="Avg. resolution (hrs)" value={t.avgResolutionHours ?? 'N/A'} color="text-teal" /></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <ChartBox title="Complaints by month"><BarChart data={d.byMonth}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} /></BarChart></ChartBox>
      <ChartBox title="Status distribution"><PieChart><Pie data={d.byStatus} dataKey="count" nameKey="status" innerRadius={50} outerRadius={85}>{d.byStatus.map(s => <Cell key={s.status} fill={STATUS_HEX[s.status]} />)}</Pie><Tooltip /><Legend /></PieChart></ChartBox>
      <ChartBox title="Complaints by category"><BarChart data={d.byCategory} layout="vertical" margin={{ left: 40 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="count" fill="#0D9488" radius={[0, 6, 6, 0]} /></BarChart></ChartBox>
      <ChartBox title="Complaints by department"><BarChart data={d.byDepartment} layout="vertical" margin={{ left: 40 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} /><Tooltip /><Legend /><Bar dataKey="count" name="Total" fill="#142D4E" /><Bar dataKey="resolved" name="Resolved" fill="#22c55e" /></BarChart></ChartBox>
      <ChartBox title="Resolution trend"><LineChart data={d.resolutionTrend}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis yAxisId="l" allowDecimals={false} /><YAxis yAxisId="r" orientation="right" /><Tooltip /><Legend /><Line yAxisId="l" dataKey="resolved" name="Resolved" stroke="#22c55e" /><Line yAxisId="r" dataKey="avgHours" name="Avg hours" stroke="#f97316" /></LineChart></ChartBox>
    </div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <div className="card"><h2 className="mb-3 font-bold">Recent complaints</h2>{d.recentComplaints.map(c => <Link key={c._id} to={`/admin/complaints/${c._id}`} className="flex items-center justify-between border-t py-2 first:border-0"><span><span className="block text-sm font-medium">{c.title}</span><span className="text-xs text-slate-500">{c.complaintId} · {c.departmentId?.name}</span></span><Badge status={c.status} /></Link>)}</div>
      <div className="card"><h2 className="mb-3 font-bold">Critical issues</h2>{!d.criticalIssues.length ? <p className="text-sm text-slate-500">No open critical complaints.</p> : d.criticalIssues.map(c => <Link key={c._id} to={`/admin/complaints/${c._id}`} className="flex items-center justify-between border-t py-2 first:border-0"><span><span className="block text-sm font-medium">{c.title}</span><span className="text-xs text-slate-500">due {fmtDate(c.deadline)}</span></span><PriorityTag p={c.priority} /></Link>)}</div>
      <div className="card"><h2 className="mb-3 font-bold">Recently registered citizens</h2>{d.recentUsers.map(u => <div key={u._id} className="flex justify-between border-t py-2 text-sm first:border-0"><span>{u.fullName}<span className="block text-xs text-slate-500">{u.email}</span></span><span className="text-xs text-slate-500">{fmtDate(u.createdAt)}</span></div>)}</div>
      <div className="card"><h2 className="mb-3 font-bold">Activity overview</h2>{d.recentActivity.map(a => <div key={a._id} className="border-t py-2 text-sm first:border-0"><b>{a.action}</b> <span className="text-slate-600">{a.description}</span><span className="block text-xs text-slate-400">{a.userId?.fullName} · {fmtDate(a.createdAt)}</span></div>)}</div>
    </div></>);
}
