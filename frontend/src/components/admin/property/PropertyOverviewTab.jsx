import { formatCurrency } from '../../../utils/currency';

export default function PropertyOverviewTab({ spaces, bookings, payments, siteVisits, onSelectTab }) {
  const totalRevenue = payments
    .filter((p) => p.status === 'Paid' || p.status === 'Settled')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const pendingApprovals = bookings.filter(
    (b) => b.status === 'Pending' || b.status === 'Awaiting payment'
  ).length;

  const confirmedBookings = bookings.filter((b) => b.status === 'Confirmed').length;
  const activeSpaces = spaces.filter((s) => s.status !== 'Inactive').length;
  const occupancyRate = spaces.length > 0 ? Math.min(100, Math.round((confirmedBookings / (spaces.length * 4)) * 100)) : 0;

  const kpis = [
    { label: 'Active Spaces', value: activeSpaces, sub: `${spaces.length} total listed`, color: '#2563EB', tab: 'spaces' },
    { label: 'Confirmed Bookings', value: confirmedBookings, sub: `${pendingApprovals} pending`, color: '#10B981', tab: 'bookings' },
    { label: 'Collected Revenue', value: formatCurrency(totalRevenue), sub: `${payments.length} transactions`, color: '#D97706', tab: 'finance' },
    { label: 'Est. Occupancy', value: `${occupancyRate}%`, sub: `${siteVisits.length} site visits`, color: '#7C3AED', tab: 'bookings' },
  ];

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem',
        }}
      >
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onSelectTab && onSelectTab(kpi.tab)}
            style={{
              textAlign: 'left',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '1.1rem',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: kpi.color, margin: '0.35rem 0 0.2rem' }}>
              {kpi.value}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569' }}>{kpi.sub}</div>
          </button>
        ))}
      </div>

      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '1.15rem',
        }}
      >
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem', color: '#0F172A' }}>
          Recent Venue Activity
        </h3>
        {bookings.length === 0 ? (
          <p style={{ margin: 0, color: '#64748B', fontSize: '0.9rem' }}>No bookings recorded yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {bookings.slice(0, 5).map((b) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.86rem',
                }}
              >
                <div>
                  <strong>{b.spaceName || b.spaceId}</strong> · {b.customerName || 'Guest'} ({b.startDate})
                </div>
                <span
                  style={{
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    backgroundColor: b.status === 'Confirmed' ? '#DCFCE7' : '#FEF3C7',
                    color: b.status === 'Confirmed' ? '#166534' : '#92400E',
                  }}
                >
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
