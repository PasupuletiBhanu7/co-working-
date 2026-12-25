import { useCallback, useEffect, useRef, useState } from 'react';
import { checkHealth, getApiBaseUrl } from '../services/apiClient';

const OFFLINE_RETRY_INTERVAL_MS = 5000;
const ONLINE_POLL_INTERVAL_MS = 15000;

export default function ServerGate({ children }) {
  const [status, setStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [errorMessage, setErrorMessage] = useState('');
  const [retrying, setRetrying] = useState(false);
  const checkingRef = useRef(false);
  const mountedRef = useRef(true);

  const verifyServer = useCallback(async ({ manual = false } = {}) => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    if (manual) setRetrying(true);
    try {
      await checkHealth();
      if (!mountedRef.current) return;
      setErrorMessage('');
      setStatus('online');
    } catch (err) {
      if (!mountedRef.current) return;
      setErrorMessage(
        err?.message || 'Unable to connect to the SpaceFlow backend server.'
      );
      setStatus('offline');
    } finally {
      checkingRef.current = false;
      if (mountedRef.current) setRetrying(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const runInitialCheck = async () => {
      if (checkingRef.current) return;
      checkingRef.current = true;
      try {
        await checkHealth();
        if (!mountedRef.current) return;
        setErrorMessage('');
        setStatus('online');
      } catch (err) {
        if (!mountedRef.current) return;
        setErrorMessage(
          err?.message || 'Unable to connect to the SpaceFlow backend server.'
        );
        setStatus('offline');
      } finally {
        checkingRef.current = false;
      }
    };
    runInitialCheck();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const intervalMs =
      status === 'online' ? ONLINE_POLL_INTERVAL_MS : OFFLINE_RETRY_INTERVAL_MS;
    const intervalId = setInterval(() => {
      verifyServer();
    }, intervalMs);

    const handleCheckNow = () => {
      verifyServer();
    };

    window.addEventListener('focus', handleCheckNow);
    window.addEventListener('online', handleCheckNow);
    window.addEventListener('offline', handleCheckNow);
    window.addEventListener('spaceflow:connection-error', handleCheckNow);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleCheckNow);
      window.removeEventListener('online', handleCheckNow);
      window.removeEventListener('offline', handleCheckNow);
      window.removeEventListener('spaceflow:connection-error', handleCheckNow);
    };
  }, [status, verifyServer]);

  const baseUrl = getApiBaseUrl();

  return (
    <>
      {children}
      {status === 'offline' && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            zIndex: 300,
            right: '1rem',
            bottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            width: 'min(34rem, calc(100vw - 2rem))',
            padding: '0.8rem 0.9rem',
            border: '1px solid #fecaca',
            borderRadius: '12px',
            background: '#fff',
            color: '#7f1d1d',
            boxShadow: '0 12px 32px rgba(15, 23, 42, 0.16)',
            fontSize: '0.82rem',
          }}
        >
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: 'block', marginBottom: '0.15rem' }}>Shared API is offline</strong>
            <span>{errorMessage} The frontend stays open; live booking actions may be unavailable.</span>
            {baseUrl && <span style={{ display: 'block', marginTop: '0.2rem', color: '#64748b' }}>API: {baseUrl}</span>}
          </span>
          <button
            type="button"
            onClick={() => verifyServer({ manual: true })}
            disabled={retrying}
            style={{
              flex: '0 0 auto',
              padding: '0.48rem 0.7rem',
              border: 0,
              borderRadius: '8px',
              background: '#0f172a',
              color: '#fff',
              fontWeight: 650,
              cursor: retrying ? 'wait' : 'pointer',
            }}
          >
            {retrying ? 'Checking…' : 'Retry'}
          </button>
        </div>
      )}
    </>
  );
}
