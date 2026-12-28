import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageTitle } from '../../components/shared.jsx';
export default function Settings() {
  const { user, logout, refresh } = useAuth(), nav = useNavigate();
  const [p, setP] = useState({ emailNotifications: user.notificationPreferences?.email ?? true, inAppNotifications: user.notificationPreferences?.inApp ?? true });
  const save = (next) => { setP(next); api.put('/citizens/profile', next).then(refresh).then(() => toast.success('Preferences saved')).catch(x => toast.error(errMsg(x))); };
  return (<div className="mx-auto max-w-xl"><PageTitle>Settings</PageTitle><div className="card space-y-4">
    <h2 className="font-bold">Notification preferences</h2>
    {[['inAppNotifications', 'In-app notifications'], ['emailNotifications', 'Email notifications (used once email is configured)']].map(([k, l]) => <label key={k} className="flex items-center justify-between"><span>{l}</span><input type="checkbox" checked={p[k]} onChange={e => save({ ...p, [k]: e.target.checked })} /></label>)}
    <hr /><button className="btn-outline" onClick={async () => { await logout(); nav('/'); }}>Logout</button></div></div>);
}
