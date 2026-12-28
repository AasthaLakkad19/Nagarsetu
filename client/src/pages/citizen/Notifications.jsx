import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Trash2, CheckCheck } from 'lucide-react';
import api, { errMsg } from '../../api.js';
import { useLoad } from '../../hooks.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner, Empty, fmtDate } from '../../components/ui.jsx';
import { Pager, PageTitle } from '../../components/shared.jsx';
export default function Notifications() {
  const { user } = useAuth(), [unread, setUnread] = useState(false), [page, setPage] = useState(1);
  const { body, data, pagination, reload } = useLoad('/notifications', { unread: unread || undefined, page, limit: 10 });
  const act = (p) => p.then(reload).catch(x => toast.error(errMsg(x)));
  return (<><PageTitle action={<div className="flex gap-2"><button className="btn-outline !py-1.5" onClick={() => { setUnread(!unread); setPage(1); }}>{unread ? 'Show all' : 'Unread only'}</button><button className="btn-outline !py-1.5" onClick={() => act(api.put('/notifications/read-all'))}><CheckCheck size={16} /> Mark all read</button></div>}>Notifications {body && `(${body.unreadCount} unread)`}</PageTitle>
    {!data ? <Spinner /> : !data.length ? <Empty text="No notifications." /> : <div className="space-y-2">{data.map(n => (
      <div key={n._id} className={`card flex items-start justify-between gap-3 !p-4 ${n.isRead ? '' : 'border-l-4 border-royal'}`}>
        <div><p className={n.isRead ? '' : 'font-semibold'}>{n.title}</p><p className="text-sm text-slate-600">{n.message}</p><p className="mt-1 text-xs text-slate-400">{fmtDate(n.createdAt)}{n.relatedComplaintId && <> · <Link className="text-royal" to={`/${user.role}/complaints/${n.relatedComplaintId}`}>Open complaint</Link></>}</p></div>
        <div className="flex gap-2">{!n.isRead && <button className="text-sm text-royal" onClick={() => act(api.put(`/notifications/${n._id}/read`))}>Mark read</button>}<button aria-label="Delete notification" onClick={() => act(api.delete(`/notifications/${n._id}`))}><Trash2 size={16} className="text-red-500" /></button></div></div>))}</div>}
    <Pager pg={pagination} onPage={setPage} /></>);
}
