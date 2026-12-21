import { formatCurrency } from '../../../utils/currency';

export default function PropertyBookingsTab({
  bookings,
  siteVisits,
  onBookingDecision,
  viewingBooking,
  setViewingBooking,
}) {
  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '1.15rem',
        }}
      >
        <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.05rem', color: '#0F172A' }}>
          Incoming Bookings &amp; Slot Holds ({bookings.length})
        </h3>
        {bookings.length === 0 ? (
          <p style={{ margin: 0, color: '#64748B', fontSize: '0.9rem' }}>No bookings found.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {bookings.map((b) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  padding: '0.85rem',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>
                    {b.spaceName || b.spaceId} · <span style={{ color: '#2563EB' }}>{b.id}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                    {b.customerName || 'Guest'} · {b.startDate} ({b.timeSlot || 'Full Day'}) · {formatCurrency(b.totalAmount || 0)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '0.25rem 0.65rem',
                      borderRadius: '999px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                    }}
                  >
                    {b.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewingBooking(b)}
                    style={{
                      padding: '0.35rem 0.7rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Details
                  </button>
                  {(b.status === 'Pending' || b.status === 'Awaiting payment') && (
                    <>
                      <button
                        type="button"
                        onClick={() => onBookingDecision(b.id, 'Confirmed')}
                        style={{
                          padding: '0.35rem 0.75rem',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#10B981',
                          color: '#FFFFFF',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onBookingDecision(b.id, 'Rejected')}
                        style={{
                          padding: '0.35rem 0.75rem',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#EF4444',
                          color: '#FFFFFF',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Site Visits */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '1.15rem',
        }}
      >
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem', color: '#0F172A' }}>
          Scheduled Site Visits &amp; Food Tastings ({siteVisits.length})
        </h3>
        {siteVisits.length === 0 ? (
          <p style={{ margin: 0, color: '#64748B', fontSize: '0.88rem' }}>No site visits scheduled.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {siteVisits.map((v) => (
              <div
                key={v.id}
                style={{
                  padding: '0.7rem 0.85rem',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.85rem',
                }}
              >
                <strong>{v.customerName}</strong> ({v.visitType}) · {v.preferredDate} · {v.timeSlot}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking Detail Modal */}
      {viewingBooking && (
        <div
          onClick={() => setViewingBooking(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 220,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              padding: '1.25rem',
              maxWidth: '460px',
              width: '100%',
              display: 'grid',
              gap: '0.5rem',
              fontSize: '0.9rem',
            }}
          >
            <h3 style={{ margin: '0 0 0.35rem' }}>Booking {viewingBooking.id}</h3>
            <div><strong>Space:</strong> {viewingBooking.spaceName || viewingBooking.spaceId}</div>
            <div><strong>Customer:</strong> {viewingBooking.customerName} ({viewingBooking.customerPhone})</div>
            <div><strong>Date &amp; Slot:</strong> {viewingBooking.startDate} · {viewingBooking.timeSlot || 'Full Day'}</div>
            <div><strong>Status:</strong> {viewingBooking.status}</div>
            <div><strong>Total:</strong> {formatCurrency(viewingBooking.totalAmount || 0)}</div>
            <button
              type="button"
              onClick={() => setViewingBooking(null)}
              style={{
                marginTop: '0.5rem',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
