import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supportService } from '../services/supportService';
import { formatCurrency } from '../utils/currency';

const QUICK_FAQS = [
  {
    q: 'How does the 5-min slot hold work?',
    a: 'When you click "Recheck Availability & Hold Slot" on the booking page, SpaceFlow locks that date & time slot for 5 minutes so no one else can book it while you complete checkout.',
  },
  {
    q: 'Veg & Non-Veg catering per-plate pricing?',
    a: `Pure Veg menus start at ${formatCurrency(350)}/plate + selected dishes, and Non-Veg feasts start at ${formatCurrency(500)}/plate. You can also split Veg & Non-Veg plate counts separately in our Catering Menu Builder!`,
  },
  {
    q: 'Advance payment & GST invoice details?',
    a: 'Co-Working bookings require 100% payment upfront, while Banquet Halls require a 50% advance to lock the date (50% due at venue). A 1-page formal GST Tax Invoice (18% GST) is generated immediately after payment.',
  },
  {
    q: 'How to schedule a Free Site Visit?',
    a: 'Open any Banquet Hall detail page and click "Schedule Free Site Visit / Food Tasting" to pick a date, time slot, and family guest count (1–6).',
  },
];

export default function SupportChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('bot'); // 'bot' | 'admin'
  const [botMessages, setBotMessages] = useState([
    {
      id: 'welcome',
      sender: 'Bot',
      text: 'Hi! I’m SpaceFlow Concierge. Pick a quick question below or message our admin team directly.',
    },
  ]);
  const [thread, setThread] = useState(null);
  const [adminMessages, setAdminMessages] = useState([]);
  const [faqs, setFaqs] = useState(QUICK_FAQS);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    supportService.getFaqs()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) setFaqs(data);
      })
      .catch(() => { /* Keep the built-in FAQ list available when the API is offline. */ });
    return () => { active = false; };
  }, []);

  useEffect(() => { setThread(null); setAdminMessages([]); }, [user?.id]);

  const loadMyThread = async () => {
    try {
      const data = await supportService.getMyThread(user?.id, user?.email);
      if (data?.thread) {
        setThread(data.thread);
        setAdminMessages(data.messages || []);
      } else { setThread(null); setAdminMessages([]); }
    } catch {
      // ignore polling errors when offline
    }
  };

  useEffect(() => {
    if (!open || mode !== 'admin') return;
    loadMyThread();
    const timer = setInterval(loadMyThread, 5000);
    return () => clearInterval(timer);
  }, [open, mode, user?.id]);

  const handleFaqClick = (faq) => {
    setBotMessages((prev) => [
      ...prev,
      { id: `q_${Date.now()}`, sender: 'Customer', text: faq.q },
      { id: `a_${Date.now() + 1}`, sender: 'Bot', text: faq.a },
    ]);
  };

  const handleSendAdmin = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setSending(true);
    try {
      const res = await supportService.sendMessage({
        threadId: thread?.id,
        customerId: user?.id || '',
        customerName: user?.name || 'Guest Customer',
        customerEmail: user?.email || '',
        customerPhone: user?.phone || '',
        message: input.trim(),
      });
      setThread(res.thread);
      setAdminMessages(res.messages || []);
      setInput('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="no-print" style={{ position: 'fixed', bottom: '1.25rem', right: '1.25rem', zIndex: 180 }}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            padding: '0.75rem 1.15rem',
            borderRadius: '999px',
            border: 'none',
            background: 'linear-gradient(135deg, #0f172a 0%, #2563eb 100%)',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '0.88rem',
            cursor: 'pointer',
            boxShadow: '0 12px 28px rgba(15, 23, 42, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span style={{ width: '8px', height: '8px', borderRadius: '999px', backgroundColor: '#22c55e', display: 'inline-block' }} />
          SpaceFlow Concierge
        </button>
      ) : (
        <div
          className="modal-animate"
          style={{
            width: '350px',
            maxWidth: 'calc(100vw - 2rem)',
            height: '470px',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '18px',
            boxShadow: '0 20px 48px rgba(15, 23, 42, 0.2)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div style={{ padding: '0.85rem 1rem', background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>SpaceFlow Concierge</div>
              <div style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>Instant FAQ &amp; Live Admin Support</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ border: 'none', background: 'rgba(255,255,255,0.15)', color: '#fff', borderRadius: '8px', padding: '0.25rem 0.55rem', cursor: 'pointer', fontWeight: 700 }}
            >
              ✕
            </button>
          </div>

          {/* Mode Toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
            <button
              type="button"
              onClick={() => setMode('bot')}
              style={{
                padding: '0.55rem',
                border: 'none',
                borderBottom: mode === 'bot' ? '2px solid #2563eb' : '2px solid transparent',
                backgroundColor: 'transparent',
                fontWeight: mode === 'bot' ? 700 : 500,
                color: mode === 'bot' ? '#2563eb' : '#64748b',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              Quick FAQ Bot
            </button>
            <button
              type="button"
              onClick={() => setMode('admin')}
              style={{
                padding: '0.55rem',
                border: 'none',
                borderBottom: mode === 'admin' ? '2px solid #2563eb' : '2px solid transparent',
                backgroundColor: 'transparent',
                fontWeight: mode === 'admin' ? 700 : 500,
                color: mode === 'admin' ? '#2563eb' : '#64748b',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              Message Admin Directly
            </button>
          </div>

          {/* Body */}
          {mode === 'bot' ? (
            <div style={{ flex: 1, padding: '0.85rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {botMessages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.sender === 'Customer' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '10px',
                    fontSize: '0.82rem',
                    lineHeight: 1.45,
                    backgroundColor: m.sender === 'Customer' ? '#2563eb' : '#f1f5f9',
                    color: m.sender === 'Customer' ? '#fff' : '#0f172a',
                  }}
                >
                  {m.text}
                </div>
              ))}
              <div style={{ marginTop: '0.4rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {faqs.map((faq) => (
                  <button
                    key={faq.q}
                    type="button"
                    onClick={() => handleFaqClick(faq)}
                    style={{
                      textAlign: 'left',
                      padding: '0.45rem 0.65rem',
                      borderRadius: '8px',
                      border: '1px solid #bfdbfe',
                      backgroundColor: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {faq.q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div style={{ flex: 1, padding: '0.85rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {adminMessages.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    Send a message below—our Property Admin will reply directly here.
                  </p>
                ) : (
                  adminMessages.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        alignSelf: m.sender_role === 'Customer' ? 'flex-end' : 'flex-start',
                        maxWidth: '85%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '10px',
                        fontSize: '0.82rem',
                        lineHeight: 1.45,
                        backgroundColor: m.sender_role === 'Customer' ? '#2563eb' : '#f1f5f9',
                        color: m.sender_role === 'Customer' ? '#fff' : '#0f172a',
                      }}
                    >
                      <div style={{ fontSize: '0.68rem', opacity: 0.8, marginBottom: '0.15rem' }}>{m.sender_name}</div>
                      {m.message}
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendAdmin} style={{ padding: '0.65rem', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '0.45rem' }}>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about decor, bulk rates..."
                  style={{ flex: 1, padding: '0.5rem 0.65rem', fontSize: '0.84rem' }}
                />
                <button
                  type="submit"
                  disabled={sending}
                  style={{ padding: '0.5rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
