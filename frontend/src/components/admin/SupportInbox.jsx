import { useEffect, useState } from 'react';
import { supportService } from '../../services/supportService';

export default function SupportInbox() {
  const [threads, setThreads] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');

  const loadThreads = async () => {
    try {
      const list = await supportService.getThreads();
      setThreads(Array.isArray(list) ? list : []);
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadThreads();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    supportService.getThreadMessages(selectedId)
      .then((res) => setMessages(Array.isArray(res?.messages) ? res.messages : []))
      .catch(() => setMessages([]));
  }, [selectedId]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selectedId) return;
    const res = await supportService.replyToThread(selectedId, reply.trim());
    setMessages(res.messages || []);
    setThreads((prev) => prev.map((t) => (t.id === selectedId ? res.thread : t)));
    setReply('');
  };

  const handleResolve = async () => {
    if (!selectedId) return;
    const updated = await supportService.updateThreadStatus(selectedId, 'Resolved');
    setThreads((prev) => prev.map((t) => (t.id === selectedId ? updated : t)));
  };

  const selectedThread = threads.find((t) => t.id === selectedId);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 300px) 1fr', gap: '1rem', minHeight: '380px' }}>
      {/* Left: Threads List */}
      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.75rem', overflowY: 'auto' }}>
        <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem' }}>Customer Queries ({threads.length})</h4>
        {threads.length === 0 ? (
          <p style={{ fontSize: '0.84rem', color: '#64748b' }}>No customer messages yet.</p>
        ) : (
          threads.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '0.65rem',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                backgroundColor: selectedId === t.id ? '#eff6ff' : '#fff',
                marginBottom: '0.45rem',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{t.customer_name}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {t.status} · {t.customer_phone || t.customer_email || 'Guest'}
              </div>
            </button>
          ))
        )}
      </div>

      {/* Right: Conversation */}
      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column' }}>
        {!selectedThread ? (
          <p style={{ color: '#64748b', margin: 'auto' }}>Select a customer thread to view &amp; reply.</p>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem', marginBottom: '0.75rem' }}>
              <div>
                <strong>{selectedThread.customer_name}</strong>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  {selectedThread.customer_phone} {selectedThread.customer_email ? `· ${selectedThread.customer_email}` : ''}
                </div>
              </div>
              {selectedThread.status !== 'Resolved' && (
                <button
                  type="button"
                  onClick={handleResolve}
                  style={{ padding: '0.35rem 0.75rem', borderRadius: '6px', border: '1px solid #16a34a', backgroundColor: '#ecfdf5', color: '#166534', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  Mark Resolved
                </button>
              )}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.75rem', maxHeight: '240px' }}>
              {messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.sender_role === 'Admin' ? 'flex-end' : 'flex-start',
                    maxWidth: '80%',
                    padding: '0.55rem 0.8rem',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    backgroundColor: m.sender_role === 'Admin' ? '#0f172a' : '#f1f5f9',
                    color: m.sender_role === 'Admin' ? '#fff' : '#0f172a',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', opacity: 0.75 }}>{m.sender_name}</div>
                  {m.message}
                </div>
              ))}
            </div>

            <form onSubmit={handleSendReply} style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Type your reply to the customer..."
                style={{ flex: 1, padding: '0.55rem 0.75rem', fontSize: '0.86rem' }}
              />
              <button
                type="submit"
                style={{ padding: '0.55rem 1.1rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                Send Reply
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
