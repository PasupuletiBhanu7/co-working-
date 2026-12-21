import { useEffect, useState } from 'react';
import { bookingService } from '../../services/bookingService';
import { getSpaceCategoryLabel } from '../../utils/constants';

export default function PropertyStaffView({ propertyId }) {
  const [bookings, setBookings] = useState([]);
  const [checklists, setChecklists] = useState({});
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    bookingService.getBookings(propertyId ? { propertyId } : {}).then((data) => {
      setBookings(data.filter((b) => ['Confirmed', 'Completed', 'Awaiting payment'].includes(b.status)));
    });
  }, [propertyId]);

  const toggleItem = (bookingId, key) => {
    setChecklists((prev) => ({
      ...prev,
      [bookingId]: {
        ...(prev[bookingId] || {}),
        [key]: !prev[bookingId]?.[key],
      },
    }));
  };

  const handleMarkCompleted = async (bookingId) => {
    const updated = await bookingService.updateBookingStatus(bookingId, 'Completed');
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
    setFeedback(`Booking ${bookingId} marked as Completed.`);
  };

  return (
    <div>
      {feedback && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#166534', marginBottom: '1rem', fontWeight: 600 }}>
          {feedback}
        </div>
      )}

      <h3 style={{ marginTop: 0 }}>Daily Arrivals, Setup Checklist &amp; Check-In / Check-Out</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {bookings.map((b) => {
          const cl = checklists[b.id] || {};
          return (
            <div
              key={b.id}
              style={{
                backgroundColor: '#fff',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '1rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.65rem' }}>
                <div>
                  <strong>{b.customerName || 'Guest'}</strong> · {b.spaceName}
                  <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
                    {b.startDate} ({b.timeSlot}) · {getSpaceCategoryLabel(b.category)}
                    {b.organizationOrEventName ? ` · ${b.organizationOrEventName}` : ''}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.15rem' }}>
                    {b.customerPhone && (
                      <a href={`tel:${b.customerPhone}`} style={{ color: '#2563eb', textDecoration: 'none', marginRight: '0.75rem' }}>
                        📞 {b.customerPhone}
                      </a>
                    )}
                    {b.customerEmail && <span>✉️ {b.customerEmail}</span>}
                    {b.specialRequests && <span style={{ marginLeft: '0.75rem', color: '#b45309' }}>Note: {b.specialRequests}</span>}
                  </div>
                </div>
                <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#f1f5f9', fontSize: '0.8rem', fontWeight: 600 }}>
                  {b.status}
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={!!cl.setup} onChange={() => toggleItem(b.id, 'setup')} />
                  Room / Venue Setup Ready
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={!!cl.addons} onChange={() => toggleItem(b.id, 'addons')} />
                  Add-ons Coordinated (AV / Catering / Seating)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={!!cl.checkedIn} onChange={() => toggleItem(b.id, 'checkedIn')} />
                  Customer Checked In
                </label>
              </div>

              {b.status !== 'Completed' && (
                <button
                  type="button"
                  onClick={() => handleMarkCompleted(b.id)}
                  style={{
                    padding: '0.45rem 0.9rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: '#0f172a',
                    color: '#fff',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  Mark Completed (Check-Out)
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
