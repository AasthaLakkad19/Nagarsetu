import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api.js';
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export const roleHome = { citizen: '/citizen', officer: '/officer', admin: '/admin' };
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get('/auth/me').then(r => setUser(r.data.data)).catch(() => setUser(null)).finally(() => setLoading(false)); }, []);
  const login = async (email, password, remember) => { const r = await api.post('/auth/login', { email, password, remember }); setUser(r.data.data); return r.data.data; };
  const refresh = () => api.get('/auth/me').then(r => setUser(r.data.data)).catch(() => {});
  const logout = async () => { await api.post('/auth/logout').catch(() => {}); setUser(null); };
  return <Ctx.Provider value={{ user, loading, login, logout, refresh }}>{children}</Ctx.Provider>;
}
