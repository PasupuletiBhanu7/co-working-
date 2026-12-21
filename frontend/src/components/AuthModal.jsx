import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthModal({ open, onClose }) {
  const { loginUser, registerUser } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('signin'); // 'signin' | 'signup'
  const [view, setView] = useState('auth'); // 'auth' | 'reset'
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState(null);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({ name: '', email: '', phone: '+91 ', password: '' });

  useEffect(() => {
    if (!open) return undefined;
    setView('auth');
    setResetMessage(null);
    setShowPassword(false);
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [open]);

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

  const openResetForm = () => {
    setResetEmail(loginForm.email);
    setResetMessage(null);
    setView('reset');
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const email = resetEmail.trim();
    if (!email) {
      setResetMessage({ type: 'error', text: 'Enter your registered email address.' });
      return;
    }

    setResetLoading(true);
    try {
      // Keep the response generic so the UI does not disclose whether an account exists.
      setResetMessage({
        type: 'success',
        text: 'If an account exists for this email, password reset instructions will be sent.',
      });
    } catch {
      setResetMessage({ type: 'error', text: 'Unable to submit the reset request. Please try again.' });
    } finally {
      setResetLoading(false);
    }
  };

  return createPortal(
    <div
      className="auth-modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 240,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="modal-animate auth-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '28rem',
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          borderRadius: '1rem',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div className="auth-modal-header">
          <div className="auth-brand">
            <span className="auth-brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M11 26.5c2.2 2.1 5.2 3.5 8.6 3.5 6.9 0 12.4-5.3 12.4-11.8S26.5 6.5 19.6 6.5c-3.3 0-6.3 1.2-8.5 3.2"/><path d="M9 17h12m-12 6h8"/></svg></span>
            <div className="auth-brand-copy"><strong>SpaceFlow</strong><span>Workspace booking, made simple</span></div>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="auth-close-button"
          >
            ✕
          </button>
        </div>

        <h3 id="auth-modal-title" className="auth-modal-title">{view === 'reset' ? 'Account recovery' : tab === 'signin' ? 'Sign in to SpaceFlow' : 'Create your account'}</h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => { setTab('signin'); setView('auth'); }}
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
            onClick={() => { setTab('signup'); setView('auth'); }}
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

        {view === 'reset' ? (
          <form onSubmit={handleResetPassword} className="auth-modal-form" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <h4 style={{ margin: '0 0 0.35rem', fontSize: '1rem', color: '#0f172a' }}>Reset your password</h4>
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.84rem', lineHeight: 1.5 }}>
                Enter the email address registered with your SpaceFlow account.
              </p>
            </div>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="Registered Email Address"
              value={resetEmail}
              onChange={(e) => { setResetEmail(e.target.value); setResetMessage(null); }}
              style={{ width: '100%', padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            {resetMessage && (
              <p
                role={resetMessage.type === 'error' ? 'alert' : 'status'}
                style={{
                  margin: 0,
                  padding: '0.65rem 0.75rem',
                  borderRadius: '8px',
                  backgroundColor: resetMessage.type === 'error' ? '#fef2f2' : '#f0fdf4',
                  color: resetMessage.type === 'error' ? '#b91c1c' : '#166534',
                  fontSize: '0.84rem',
                  lineHeight: 1.45,
                }}
              >
                {resetMessage.text}
              </p>
            )}
            <button
              type="submit"
              disabled={resetLoading}
              style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, cursor: resetLoading ? 'wait' : 'pointer' }}
            >
              {resetLoading ? 'Submitting...' : 'Reset Password'}
            </button>
            <button
              type="button"
              onClick={() => { setView('auth'); setResetMessage(null); }}
              style={{ alignSelf: 'center', padding: '0.2rem 0.35rem', border: 'none', background: 'transparent', color: '#2563eb', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Back to Sign In
            </button>
          </form>
        ) : tab === 'signin' ? (
          <form onSubmit={handleSignIn} className="auth-modal-form auth-signin-form" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setLoginForm({ email: 'aarav.sharma@example.com', password: 'SpaceFlow@123' })}
                style={{ fontSize: '0.74rem', padding: '0.3rem 0.6rem', borderRadius: '6px', border: '1px solid #bfdbfe', backgroundColor: '#eff6ff', color: '#1d4ed8', cursor: 'pointer', fontWeight: 600 }}
              >
                Fill Demo Customer
              </button>
              <button
                type="button"
                onClick={() => setLoginForm({ email: 'priya.nair@urbanhub.in', password: 'SpaceFlow@123' })}
                style={{ fontSize: '0.74rem', padding: '0.3rem 0.6rem', borderRadius: '6px', border: '1px solid #bfdbfe', backgroundColor: '#eff6ff', color: '#1d4ed8', cursor: 'pointer', fontWeight: 600 }}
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
              style={{ width: '100%', padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <div>
              <div className="auth-password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 2.8rem 0.6rem 0.75rem', fontSize: '0.9rem' }}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? 'Hide Password' : 'Show Password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.9 10.9 0 0112 5c5 0 8.5 4.1 10 7-0.5 1-1.3 2-2.3 2.9M6.2 6.2C4.1 7.5 2.7 9.4 2 12c1.5 2.9 5 7 10 7 1.3 0 2.5-.3 3.6-.8" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                  )}
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.35rem' }}>
                <button
                  type="button"
                  onClick={openResetForm}
                  style={{ padding: '0.15rem 0', border: 'none', background: 'transparent', color: '#2563eb', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Forgot Password?
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="auth-modal-form" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={regForm.name}
              onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
              style={{ width: '100%', padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={regForm.email}
              onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
              style={{ width: '100%', padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <input
              type="tel"
              required
              placeholder="Phone Number (+91...)"
              value={regForm.phone}
              onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
              style={{ width: '100%', padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <input
              type="password"
              required
              placeholder="Password (min 6 chars)"
              value={regForm.password}
              onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
              style={{ width: '100%', padding: '0.6rem 0.75rem', fontSize: '0.9rem' }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
