import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { Bell, Menu, X, Landmark, LogOut, Search, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import api from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashLayout({ menu, base }) {
  const { user, logout } = useAuth(), nav = useNavigate();
  const [open, setOpen] = useState(false), [collapsed, setCollapsed] = useState(false), [unread, setUnread] = useState(0), [q, setQ] = useState('');
  useEffect(() => {
    const poll = () => api.get('/notifications', { params: { limit: 1 } }).then(r => setUnread(r.data.unreadCount)).catch(() => {});
    poll(); const t = setInterval(poll, 30000); return () => clearInterval(t);
  }, []);
  const link = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-royal text-white' : 'text-blue-100 hover:bg-white/10'}`;
  const out = async () => { await logout(); nav('/'); };
  const side = (
    <div className="flex h-full flex-col bg-navy p-3">
      <Link to="/" className="mb-4 flex items-center gap-2 px-2 py-3 font-display text-lg font-extrabold text-white"><Landmark className="text-teal" />{!collapsed && 'NagarSetu'}</Link>
      <nav className="flex-1 space-y-1" aria-label="Dashboard">{menu.map(m => <NavLink key={m.to} to={m.to} end={m.end} className={link} onClick={() => setOpen(false)} title={m.label}><m.icon size={18} />{!collapsed && m.label}</NavLink>)}</nav>
      <button onClick={out} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-blue-100 hover:bg-white/10"><LogOut size={18} />{!collapsed && 'Logout'}</button>
    </div>);
  return (
    <div className="flex min-h-screen">
      <aside className={`hidden shrink-0 transition-all lg:block ${collapsed ? 'w-16' : 'w-64'}`}><div className="sticky top-0 h-screen">{side}</div></aside>
      {open && <div className="fixed inset-0 z-50 flex lg:hidden"><div className="w-64">{side}</div><div className="flex-1 bg-black/40" onClick={() => setOpen(false)} /></div>}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-white px-4 py-3">
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          <button className="hidden lg:block" aria-label="Collapse sidebar" onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</button>
          <form className="relative max-w-sm flex-1" onSubmit={e => { e.preventDefault(); nav(`${base}/complaints?q=${encodeURIComponent(q)}`); }}>
            <Search size={16} className="absolute left-3 top-3 text-slate-400" /><input aria-label="Search complaints" value={q} onChange={e => setQ(e.target.value)} placeholder="Search complaints" className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm" /></form>
          <div className="ml-auto flex items-center gap-3">
            <Link to={`${base}/notifications`} className="relative" aria-label={`Notifications, ${unread} unread`}><Bell />{unread > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1.5 text-xs text-white">{unread}</span>}</Link>
            <Link to={`${base}/profile`} className="flex items-center gap-2">{user.profileImage ? <img src={user.profileImage} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-royal text-sm font-bold text-white">{user.fullName[0]}</span>}<span className="hidden text-sm font-medium sm:block">{user.fullName}</span></Link>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6"><Outlet /></main>
      </div>
    </div>);
}
