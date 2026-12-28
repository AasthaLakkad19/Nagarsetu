import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api.js';
import { useLoad } from '../../hooks.js';
import { Badge, Spinner, Empty, fmtDate } from '../../components/ui.jsx';
import { PageTitle } from '../../components/shared.jsx';
export default function Saved() {
  const { data, reload } = useLoad('/citizens/saved');
  const unsave = (id) => api.post(`/complaints/${id}/save`).then(() => { toast.success('Removed'); reload(); }).catch(x => toast.error(errMsg(x)));
  return (<><PageTitle>Saved Issues</PageTitle>
    {!data ? <Spinner /> : !data.length ? <Empty text="Nothing saved yet. Open a public complaint and choose Save." /> : <div className="grid gap-4 md:grid-cols-2">{data.map(c => (
      <div key={c.complaintId} className="card"><div className="mb-1 flex justify-between"><span className="text-xs text-slate-500">{c.complaintId}</span><Badge status={c.status} /></div><h2 className="font-semibold">{c.title}</h2><p className="text-sm text-slate-500">{c.location?.area} · {fmtDate(c.submittedAt)}</p>
        <div className="mt-3 flex gap-3 text-sm"><Link to={`/track/${c.complaintId}`} className="font-semibold text-royal">Track</Link><button className="text-red-600" onClick={() => unsave(c.complaintId)}>Remove</button></div></div>))}</div>}</>);
}
