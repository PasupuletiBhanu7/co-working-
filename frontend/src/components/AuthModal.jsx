import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthModal({ open, onClose }) {
  const { loginUser, registerUser } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('signin'); // 'signin' | 'signup'
  const [loading, setLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({ name: '', email: '', phone: '+91 ', password: '' });

  if (!open) return null;

  const handleSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await loginUser(loginForm.email, loginForm.password);
      showToast(u?.isDemoFallback ? 'Signed in (Demo Mode)' : `Welcome back, ${u.name}!`, 'success');
      onClose();
    } catch (err) {
      showToast(err.message || 'Sign in failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await registerUser(regForm);
      showToast(u?.isDemoFallback ? 'Signed in (Demo Mode)' : `Account created! Welcome, ${u.name}.`, 'success');
      onClose();
    } catch (err) {
      showToast(err.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 240,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        className="modal-animate"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          padding: '1.5rem',
          maxWidth: '420px',
          width: '100%',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem' }}>SpaceFlow Account</h3>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: '#f1f5f9', borderRadius: '8px', padding: '0.35rem 0.65rem', cursor: 'pointer', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.15rem' }}>
          <button
            type="button"
            onClick={() => setTab('signin')}
            style={{
              padding: '0.55rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: tab === 'signin' ? '#0f172a' : '#fff',
              color: tab === 'signin' ? '#fff' : '#334155',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setTab('signup')}
            style={{
              padding: '0.55rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: tab === 'signup' ? '#0f172a' : '#fff',
              color: tab === 'signup' ? '#fff' : '#334155',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Create Account
          </button>
        </div>

        {tab === 'signin' ? (
          <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setLoginForm({ email: 'aarav.sharma@example.com', password: 'SpaceFlow@123' })}
                style={{ fontSize: '0.74rem', padding: '0.25rem 0.55rem', borderRadius: '6px', border: '1px solid #bfdbfe', backgroundColor: '#eff6ff', color: '#1d4ed8', cursor: 'pointer', fontWeight: 600 }}
              >
                Fill Demo Customer
              </button>
              <button
                type="button"
                onClick={() => setLoginForm({ email: 'priya.nair@urbanhub.in', password: 'SpaceFlow@123' })}
                style={{ fontSize: '0.74rem', padding: '0.25rem 0.55rem', borderRadius: '6px', border: '1px solid #bfdbfe', backgroundColor: '#eff6ff', color: '#1d4ed8', cursor: 'pointer', fontWeight: 600 }}
              >
                Fill Demo Admin
              </button>
            </div>
            <input
              type="email"
              required
              placeholder="Email Address"
              value={loginForm.email}
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              style={{ padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              style={{ padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{ padding: '0.7rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignUp} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={regForm.name}
              onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
              style={{ padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={regForm.email}
              onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
              style={{ padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <input
              type="tel"
              required
              placeholder="Phone Number (+91...)"
              value={regForm.phone}
              onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
              style={{ padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <input
              type="password"
              required
              placeholder="Password (min 6 chars)"
              value={regForm.password}
              onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
              style={{ padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{ padding: '0.7rem', borderRadius: '8px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
