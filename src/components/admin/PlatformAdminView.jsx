import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { bookingService } from '../../services/bookingService';
import { authService } from '../../services/authService';
import SupportInbox from './SupportInbox';

export default function PlatformAdminView() {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [defaultApproval, setDefaultApproval] = useState('instant');

  useEffect(() => {
    Promise.all([
      adminService.getPlatformStats(),
      bookingService.getBookings(),
      authService.getAllUsers(),
    ]).then(([st, bkg, usr]) => {
      setStats(st);
      setBookings(bkg);
      setUsers(usr);
    });
  }, []);

  const cwRevenue = bookings
    .filter((b) => b.category === 'Co-Working' && ['Confirmed', 'Completed'].includes(b.status))
    .reduce((s, b) => s + (b.totalAmount || 0), 0);

  const fhRevenue = bookings
    .filter((b) => b.category === 'Function Hall' && ['Confirmed', 'Completed'].includes(b.status))
    .reduce((s, b) => s + (b.totalAmount || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* KPIs */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
          <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Total Spaces &amp; Halls</div>
            <strong style={{ fontSize: '1.5rem' }}>{stats.totalSpaces}</strong>
            <div style={{ fontSize: '0.78rem', color: '#475569' }}>
              {stats.coworkingSpaces} Co-Working · {stats.functionHalls} Function Halls
              {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
            {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Total Reservations</div>
            <strong style={{ fontSize: '1.5rem' }}>{stats.totalBookings}</strong>
            <div style={{ fontSize: '0.78rem', color: '#b45309' }}>{stats.pendingApprovals} Pending Approval</div>
            {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Co-Working Revenue</div>
            <strong style={{ fontSize: '1.5rem', color: '#2563eb' }}>₹{cwRevenue.toLocaleString()}</strong>
            {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Function Hall Revenue</div>
            <strong style={{ fontSize: '1.5rem', color: '#db2777' }}>₹{fhRevenue.toLocaleString()}</strong>
            {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
      )}

      {/* System Rules */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Platform Booking &amp; Approval Rules</h3>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.9rem', color: '#475569' }}>Default Confirmation Mode:</span>
          <select
            value={defaultApproval}
            onChange={(e) => setDefaultApproval(e.target.value)}
            style={{ padding: '0.45rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
          >
            <option value="instant">Instant Confirmation (Co-Working)</option>
            <option value="manual">Manual Property Approval (Function Halls)</option>
          </select>
          {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
      </section>

      {/* Users & Roles */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>User Roles &amp; Access ({users.length})</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {users.map((u) => (
            <div
              key={u.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                backgroundColor: '#f8fafc',
                fontSize: '0.88rem',
              }}
            >
              <span>
                <strong>{u.name}</strong> ({u.email})
              </span>
              <span style={{ fontWeight: 600, color: '#2563eb' }}>{u.role}</span>
              {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          ))}
          {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
      </section>
      {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
  );
}
