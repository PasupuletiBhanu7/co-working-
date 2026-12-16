import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { ROLES } from '../utils/constants';

const AuthContext = createContext(null);
export const demoMode = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE !== 'false';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(ROLES.CUSTOMER);
  const [loading, setLoading] = useState(true);
  const applyUser = (u) => { setUser(u); setRole(u?.role || ROLES.CUSTOMER); return u; };
  useEffect(() => {
    let mounted = true;
    async function restore() {
      try {
        let u = null;
        if (localStorage.getItem('spaceflow_token')) {
          try { u = (await authService.getCurrentUser()).user; }
          catch { localStorage.removeItem('spaceflow_token'); }
        }
        if (!u && demoMode) u = await authService.switchDemoRole(ROLES.CUSTOMER);
        if (mounted) applyUser(u);
      } catch { if (mounted) applyUser(null); }
      finally { if (mounted) setLoading(false); }
    }
    restore();
    return () => { mounted = false; };
  }, []);
  const switchRole = async (newRole) => {
    if (!demoMode) return;
    setLoading(true);
    try { applyUser(await authService.switchDemoRole(newRole)); }
    catch { localStorage.removeItem('spaceflow_token'); applyUser(null); }
    finally { setLoading(false); }
  };
  const loginUser = async (email, password) => applyUser(await authService.login(email, password));
  const registerUser = async (payload) => applyUser(await authService.register(payload));
  const logoutUser = () => { localStorage.removeItem('spaceflow_token'); applyUser(null); };
  return <AuthContext.Provider value={{ user, role, switchRole, loginUser, registerUser, logoutUser, loading }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
