import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth, demoMode } from '../context/AuthContext';
import { useShortlist } from '../context/ShortlistContext';
import { ROLES, getSpaceCategoryLabel } from '../utils/constants';
import { checkHealth } from '../services/apiClient';
import AuthModal from './AuthModal';
import PartnerOnboardingModal from './PartnerOnboardingModal';

export default function Navbar() {
  const { user, role, switchRole, logoutUser } = useAuth();
  const { savedSpaces, toggleSave, drawerOpen, setDrawerOpen } = useShortlist();
  const [authOpen, setAuthOpen] = useState(false);
  const [partnerOpen, setPartnerOpen] = useState(false);
  const [apiLive, setApiLive] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    let cancelled = false;
    checkHealth()
      .then(() => {
        if (!cancelled) setApiLive(true);
      })
      .catch(() => {
        if (!cancelled) setApiLive(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const close = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const navLinkStyle = (path) => {
    const active = location.pathname === path;
    return {
      padding: '0.45rem 0.95rem',
      borderRadius: '999px',
      textDecoration: 'none',
      fontWeight: active ? 600 : 500,
      fontSize: '0.88rem',
      color: active ? '#ffffff' : '#334155',
      backgroundColor: active ? '#0f172a' : 'transparent',
      transition: 'all 0.15s ease',
    };
  };

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.75rem 1.75rem',
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        flexWrap: 'wrap',
        gap: '1rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem', flexWrap: 'wrap' }}>
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            color: '#0f172a',
            textDecoration: 'none',
            fontWeight: 800,
            fontSize: '1.2rem',
            letterSpacing: '-0.03em',
          }}
        >
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="28" height="28" rx="8" fill="url(#sf_grad)" />
            <path d="M8 14.5L12.5 10L16 13.5L20 9.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M8 19H20" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
            <defs>
              <linearGradient id="sf_grad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                <stop stopColor="#2563EB" />
                <stop offset="1" stopColor="#DB2777" />
              </linearGradient>
            </defs>
          </svg>
          SpaceFlow
        </Link>
        {apiLive !== null && (
          <span
            title={apiLive ? 'Connected to SpaceFlow Backend API' : 'Backend offline — running in Demo Mode'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.2rem 0.55rem',
              borderRadius: '999px',
              fontSize: '0.72rem',
              fontWeight: 700,
              backgroundColor: apiLive ? '#ECFDF5' : '#FFFBEB',
              color: apiLive ? '#065F46' : '#92400E',
              border: `1px solid ${apiLive ? '#6EE7B7' : '#FCD34D'}`,
              marginLeft: '0.35rem',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '999px',
                backgroundColor: apiLive ? '#10B981' : '#F59E0B',
              }}
            />
            {apiLive ? 'API Live' : 'Demo Mode'}
          </span>
        )}

        <nav style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <Link to="/" style={navLinkStyle('/')}>
            Overview
          </Link>
          <Link to="/spaces" style={navLinkStyle('/spaces')}>
            Spaces &amp; Venues
          </Link>
          <Link to="/bookings" style={navLinkStyle('/bookings')}>
            Book Now
          </Link>
          {role !== ROLES.CUSTOMER && (
            <Link to="/admin" style={navLinkStyle('/admin')}>
              {role} Console
            </Link>
          )}
        </nav>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0, whiteSpace: 'nowrap' }}>
        <button
          type="button"
          onClick={() => setPartnerOpen(true)}
          style={{
            padding: '0.38rem 0.75rem',
            borderRadius: '999px',
            border: '1px solid #bfdbfe',
            backgroundColor: '#eff6ff',
            color: '#1d4ed8',
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          + List Your Space
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          style={{
            padding: '0.38rem 0.75rem',
            borderRadius: '999px',
            border: '1px solid #fecdd3',
            backgroundColor: '#fff1f2',
            color: '#be123c',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
          }}
        >
          ♥ Saved ({savedSpaces.length})
        </button>
        <div
          ref={profileRef}
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.3rem 0.65rem',
            borderRadius: '999px',
            backgroundColor: '#f1f5f9',
            fontSize: '0.82rem',
            fontWeight: 600,
            color: '#334155',
          }}
        >
          <button
            type="button"
            onClick={() => user ? setProfileOpen((open) => !open) : setAuthOpen(true)}
            style={{
              border: 'none',
              background: 'transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: 0,
              color: '#334155',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
          <span
            style={{
              width: '22px',
              height: '22px',
              borderRadius: '999px',
              backgroundColor: '#0f172a',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.7rem',
            }}
          >
            {user?.avatar || 'U'}
          </span>
          <span>{user ? user.name : 'Guest'}</span>
          </button>
          {profileOpen && user && (
            <div style={{ position: 'absolute', top: 'calc(100% + 0.55rem)', right: 0, width: '170px', padding: '0.35rem', borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#fff', boxShadow: '0 10px 24px rgba(15,23,42,.12)', zIndex: 80 }}>
              <Link to="/my-bookings?view=profile" onClick={() => setProfileOpen(false)} style={{ display: 'block', padding: '0.55rem 0.65rem', borderRadius: '7px', color: '#334155', textDecoration: 'none', fontSize: '0.84rem', fontWeight: 600 }}>My Profile</Link>
              <Link to="/my-bookings?view=bookings" onClick={() => setProfileOpen(false)} style={{ display: 'block', padding: '0.55rem 0.65rem', borderRadius: '7px', color: '#334155', textDecoration: 'none', fontSize: '0.84rem', fontWeight: 600 }}>My Bookings</Link>
              <button type="button" onClick={() => { setProfileOpen(false); logoutUser(); }} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', padding: '0.55rem 0.65rem', borderRadius: '7px', color: '#b91c1c', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>Logout</button>
            </div>
          )}
        </div>

        {demoMode && <>
        <select
          aria-label="Switch Role"
          title="Demo Mode: Preview different user roles (replaced by JWT auth in production)"
          value={role}
          onChange={(e) => switchRole(e.target.value)}
          style={{
            padding: '0.4rem 0.75rem',
            borderRadius: '999px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            color: '#0f172a',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {Object.values(ROLES).map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
          (Demo Mode)
        </span>
        </>}
        {!user && (
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            style={{
              padding: '0.38rem 0.8rem',
              borderRadius: '999px',
              border: 'none',
              backgroundColor: '#2563eb',
              color: '#fff',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Sign In / Sign Up
          </button>
        )}
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <PartnerOnboardingModal open={partnerOpen} onClose={() => setPartnerOpen(false)} />

      {/* Saved Shortlist Slide-Over Drawer */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 220,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <div
            className="toast-animate"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '380px',
              height: '100vh',
              backgroundColor: '#ffffff',
              padding: '1.5rem',
              boxShadow: '-12px 0 32px rgba(15, 23, 42, 0.15)',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Saved Shortlist ({savedSpaces.length})</h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '8px', padding: '0.35rem 0.65rem', cursor: 'pointer', fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            {savedSpaces.length > 0 && (
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Check out my SpaceFlow shortlist:\n${savedSpaces.map((s) => `• ${s.name} (${s.city})`).join('\n')}`
                )}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'block',
                  textAlign: 'center',
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  textDecoration: 'none',
                }}
              >
                Share Shortlist on WhatsApp
              </a>
            )}

            {savedSpaces.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                No saved spaces yet. Click the ♥ button on any space or hall to shortlist it.
              </p>
            ) : (
              savedSpaces.map((s) => (
                <div key={s.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.75rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <img
                    src={s.images?.[0] || '/images/default-space.svg'}
                    alt={s.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/images/default-space.svg';
                    }}
                    style={{ width: '60px', height: '60px', borderRadius: '8px', objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{s.city} · {getSpaceCategoryLabel(s.category)}</div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem' }}>
                      <Link
                        to={`/spaces/${s.id}`}
                        onClick={() => setDrawerOpen(false)}
                        style={{ fontSize: '0.78rem', fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}
                      >
                        View Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSave(s)}
                        style={{ border: 'none', background: 'none', color: '#dc2626', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </header>
  );
}
