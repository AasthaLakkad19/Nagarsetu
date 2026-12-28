import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Printer } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import api, { errMsg } from '../../api.js';
import { Spinner, Field, inputCls, fmtDate } from '../../components/ui.jsx';
import { ChartBox, PageTitle } from '../../components/shared.jsx';
const TYPES = [['daily', 'Daily complaints'], ['weekly', 'Weekly complaints'], ['monthly', 'Monthly complaints'], ['yearly', 'Yearly complaints'], ['category', 'Category-wise'], ['department', 'Department-wise'], ['area', 'Area-wise'], ['resolution', 'Resolution report'], ['overdue', 'Overdue complaints'], ['all', 'All complaints']];
const show = (k, v) => /At$|^deadline$/.test(k) ? fmtDate(v) : v;
export default function Reports() {
  const [f, setF] = useState({ type: 'monthly', from: '', to: '' }), [res, setRes] = useState(null), [busy, setBusy] = useState(false);
  const qs = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([, v]) => v))).toString();
  const run = async () => { setBusy(true); try { setRes((await api.get(`/admin/reports?${qs}`)).data.data); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  const summary = res && res.columns.some(c => c.key === 'total');
  return (<><PageTitle>Reports &amp; Analytics</PageTitle>
    <div className="no-print card mb-5 grid items-end gap-3 md:grid-cols-5">
      <Field label="Report"><select className={inputCls} value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      <Field label="From"><input type="date" className={inputCls} value={f.from} onChange={e => setF({ ...f, from: e.target.value })} /></Field>
      <Field label="To"><input type="date" className={inputCls} value={f.to} onChange={e => setF({ ...f, to: e.target.value })} /></Field>
      <button className="btn-primary" onClick={run} disabled={busy}>Generate</button>
      <div className="flex gap-2"><a className="btn-outline flex-1" href={`/api/admin/reports?${qs}&format=csv`} download><Download size={16} /> CSV</a><button className="btn-outline" aria-label="Print report" onClick={() => window.print()}><Printer size={16} /></button></div></div>
    {busy && <Spinner />}
    {res && <><h2 className="mb-2 hidden font-bold print:block">NagarSetu report: {res.type}</h2>
      {summary && res.rows.length > 0 && <div className="mb-5"><ChartBox title="Total vs resolved"><BarChart data={res.rows}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Legend /><Bar dataKey="total" name="Total" fill="#2563EB" /><Bar dataKey="resolved" name="Resolved" fill="#22c55e" /></BarChart></ChartBox></div>}
      <div className="card overflow-x-auto !p-0"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{res.columns.map(c => <th key={c.key} className="px-4 py-3">{c.label}</th>)}</tr></thead>
        <tbody>{res.rows.map((r, i) => <tr key={i} className="border-t">{res.columns.map(c => <td key={c.key} className="px-4 py-2">{show(c.key, r[c.key]) ?? '-'}</td>)}</tr>)}{!res.rows.length && <tr><td className="px-4 py-6 text-center text-slate-500" colSpan={res.columns.length}>No data for this selection.</td></tr>}</tbody></table></div></>}</>);
}
