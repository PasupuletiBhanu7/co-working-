import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { ROLES } from '../utils/constants';

const AuthContext = createContext(null);
export const demoMode = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE !== 'false';

function isNetworkOrTimeoutError(err) {
  const msg = String(err?.message || '').toLowerCase();
  return (
    msg.includes('timed out') ||
    msg.includes('backend unreachable') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    err?.name === 'TypeError'
  );
}

function buildDemoUser(email = '', name = '') {
  const lower = String(email).toLowerCase();
  let assignedRole = ROLES.CUSTOMER;
  if (lower.includes('platform') && lower.includes('admin')) {
    assignedRole = ROLES.PLATFORM_ADMIN;
  } else if (lower.includes('admin')) {
    assignedRole = ROLES.PROPERTY_ADMIN;
  }
  const displayName =
    String(name || '').trim() ||
    (email ? email.split('@')[0].replace(/[._-]/g, ' ') : 'Demo User');
  const demoUser = {
    id: `demo_${Date.now()}`,
    name: displayName,
    email: email || 'demo@spaceflow.in',
    role: assignedRole,
    propertyId: assignedRole === ROLES.PROPERTY_ADMIN ? 'prop_01' : undefined,
    isDemoFallback: true,
  };
  localStorage.setItem('spaceflow_token', 'demo-token');
  localStorage.setItem('spaceflow_demo_user', JSON.stringify(demoUser));
  return demoUser;
}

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
        const token = localStorage.getItem('spaceflow_token');
        const storedDemo = localStorage.getItem('spaceflow_demo_user');
        if (token && token !== 'demo-token') {
          try {
            u = (await authService.getCurrentUser()).user;
            localStorage.removeItem('spaceflow_demo_user');
          } catch {
            if (storedDemo) {
              try { u = JSON.parse(storedDemo); } catch { u = null; }
            }
            if (!u) localStorage.removeItem('spaceflow_token');
          }
        }
        if (!u && demoMode) {
          let targetRole = ROLES.CUSTOMER;
          if (storedDemo) {
            try { targetRole = JSON.parse(storedDemo)?.role || ROLES.CUSTOMER; } catch { /* ignore */ }
          }
          try {
            u = await authService.switchDemoRole(targetRole);
            localStorage.removeItem('spaceflow_demo_user');
          } catch {
            if (storedDemo) {
              try { u = JSON.parse(storedDemo); } catch { u = null; }
            }
            if (!u) u = buildDemoUser('customer@spaceflow.in', 'Aarav Sharma');
          }
        }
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
    try {
      const u = await authService.switchDemoRole(newRole);
      localStorage.removeItem('spaceflow_demo_user');
      applyUser(u);
    } catch {
      applyUser(buildDemoUser(`${String(newRole).toLowerCase()}@spaceflow.in`, newRole));
    } finally {
      setLoading(false);
    }
  };
  const loginUser = async (email, password) => {
    try {
      const u = await authService.login(email, password);
      localStorage.removeItem('spaceflow_demo_user');
      return applyUser(u);
    } catch (err) {
      if (isNetworkOrTimeoutError(err)) {
        return applyUser(buildDemoUser(email));
      }
      throw err;
    }
  };
  const registerUser = async (payload) => {
    try {
      const u = await authService.register(payload);
      localStorage.removeItem('spaceflow_demo_user');
      return applyUser(u);
    } catch (err) {
      if (isNetworkOrTimeoutError(err)) {
        return applyUser(buildDemoUser(payload?.email, payload?.name));
      }
      throw err;
    }
  };
  const logoutUser = () => {
    localStorage.removeItem('spaceflow_token');
    localStorage.removeItem('spaceflow_demo_user');
    applyUser(null);
  };
  return <AuthContext.Provider value={{ user, role, switchRole, loginUser, registerUser, logoutUser, loading }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
