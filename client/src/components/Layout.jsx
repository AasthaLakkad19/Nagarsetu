import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, Landmark } from 'lucide-react';
import { useAuth, roleHome } from '../context/AuthContext.jsx';

const links = [['/', 'Home'], ['/about', 'About'], ['/how-it-works', 'How It Works'], ['/complaints', 'Public Complaints'], ['/track', 'Track Complaint'], ['/#departments', 'Departments'], ['/contact', 'Contact']];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const cls = ({ isActive }) => `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-royal/10 text-royal' : 'text-slate-600 hover:text-navy'}`;
  const out = async () => { await logout(); nav('/'); };
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3" aria-label="Main">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold text-navy"><Landmark className="text-teal" /> NagarSetu</Link>
          <div className="hidden items-center gap-1 lg:flex">{links.map(([to, t]) => <NavLink key={t} to={to} end className={cls}>{t}</NavLink>)}</div>
          <div className="hidden items-center gap-2 lg:flex">
            {user ? (<><Link to={roleHome[user.role]} className="btn-primary !py-2">Dashboard</Link><button className="btn-outline !py-2" onClick={out}>Logout</button></>)
              : (<><Link to="/login" className="btn-outline !py-2">Login</Link><Link to="/register" className="btn-primary !py-2">Register</Link></>)}
          </div>
          <button className="lg:hidden" aria-label="Toggle menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </nav>
        {open && (
          <div className="flex flex-col gap-1 border-t bg-white px-4 py-3 lg:hidden" onClick={() => setOpen(false)}>
            {links.map(([to, t]) => <NavLink key={t} to={to} end className={cls}>{t}</NavLink>)}
            {user ? <><Link to={roleHome[user.role]} className="px-3 py-2 font-semibold text-royal">Dashboard</Link><button className="px-3 py-2 text-left" onClick={out}>Logout</button></>
              : <><Link to="/login" className="px-3 py-2 font-semibold">Login</Link><Link to="/register" className="px-3 py-2 font-semibold text-royal">Register</Link></>}
          </div>)}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-navy py-10 text-sm text-blue-100">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-3">
          <div><p className="font-display text-lg font-bold text-white">NagarSetu</p><p>Connecting Citizens. Improving Communities.</p></div>
          <div className="flex flex-col gap-1"><Link to="/track">Track a complaint</Link><Link to="/complaints">Public complaints</Link><Link to="/contact">Contact us</Link></div>
          <div><p>Rajkot Municipal Corporation (demo)</p><p>support@nagsetu.demo</p><p>Demo project, fictional data.</p></div>
        </div>
      </footer>
    </div>
  );
}
