import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { ROLES } from '../utils/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(ROLES.CUSTOMER);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const token = typeof window !== 'undefined' ? localStorage.getItem('spaceflow_token') : null;
    if (!token) {
      setLoading(false);
      return () => { mounted = false; };
    }

    authService.getCurrentUser()
      .then((currentUser) => {
        if (mounted) {
          setUser(currentUser?.user || currentUser);
          if (currentUser?.role) setRole(currentUser.role);
        }
      })
      .catch(() => {
        if (mounted) {
          localStorage.removeItem('spaceflow_token');
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const switchRole = (newRole) => {
    setRole(newRole);
    authService.switchDemoRole(newRole)
      .then((u) => {
        setUser(u?.user || u);
      })
      .catch(() => {
        setUser(null);
      });
  };

  const loginUser = async (email, password) => {
    const u = await authService.login(email, password);
    setUser(u);
    if (u?.role) setRole(u.role);
    return u;
  };

  const registerUser = async (payload) => {
    const u = await authService.register(payload);
    setUser(u);
    if (u?.role) setRole(u.role);
    return u;
  };

  const logoutUser = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('spaceflow_token');
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, switchRole, loginUser, registerUser, logoutUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
