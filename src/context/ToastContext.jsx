import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

const TYPE_STYLES = {
  success: { bg: '#ecfdf5', border: '#6ee7b7', text: '#065f46', icon: '✓' },
  warning: { bg: '#fffbeb', border: '#fcd34d', text: '#92400e', icon: '⚠' },
  info: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af', icon: 'ℹ' },
  error: { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b', icon: '✕' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        style={{
          position: 'fixed',
          bottom: '1.25rem',
          right: '1.25rem',
          zIndex: 200,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
          maxWidth: '360px',
        }}
      >
        {toasts.map((t) => {
          const st = TYPE_STYLES[t.type] || TYPE_STYLES.info;
          return (
            <div
              key={t.id}
              className="toast-animate"
              style={{
                backgroundColor: st.bg,
                border: `1px solid ${st.border}`,
                color: st.text,
                padding: '0.75rem 1rem',
                borderRadius: '12px',
                boxShadow: '0 12px 28px rgba(15, 23, 42, 0.12)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                fontSize: '0.88rem',
                fontWeight: 600,
              }}
            >
              <span>{st.icon}</span>
              <span style={{ flex: 1 }}>{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
