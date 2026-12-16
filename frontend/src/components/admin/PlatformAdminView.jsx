import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { bookingService } from '../../services/bookingService';
import { authService } from '../../services/authService';
import { partnerService } from '../../services/partnerService';
import SupportInbox from './SupportInbox';

export default function PlatformAdminView() {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [defaultApproval, setDefaultApproval] = useState('instant');

  useEffect(() => {
    Promise.all([
      adminService.getPlatformStats(),
      bookingService.getBookings(),
      authService.getAllUsers(),
      partnerService.getApplications().catch(() => []),
    ]).then(([st, bkg, usr, apps]) => {
      setStats(st);
      setBookings(Array.isArray(bkg) ? bkg : []);
      setUsers(Array.isArray(usr) ? usr : []);
      setApplications(Array.isArray(apps) ? apps : []);
    }).catch(() => {
      setBookings([]);
      setUsers([]);
      setApplications([]);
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
              {stats.coworkingSpaces} Co-Working · {stats.functionHalls} Banquet Halls
              {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

      {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
            {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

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
            {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

      {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Co-Working Revenue</div>
            <strong style={{ fontSize: '1.5rem', color: '#2563eb' }}>₹{cwRevenue.toLocaleString()}</strong>
            {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

      {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Function Hall Revenue</div>
            <strong style={{ fontSize: '1.5rem', color: '#db2777' }}>₹{fhRevenue.toLocaleString()}</strong>
            {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

      {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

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
            <option value="manual">Manual Property Approval (Banquet Halls)</option>
          </select>
          {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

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
              {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

      {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
          ))}
          {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

      {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
      </section>
      {/* Partner Venue Approvals */}
      <section style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.15rem' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Partner Venue Approvals ({applications.filter((a) => a.status === 'Pending').length} Pending)
        </h3>
        {applications.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: 0 }}>No partner applications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {applications.map((app) => (
              <div
                key={app.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {app.image_url ? (
                    <img
                      src={app.image_url}
                      alt={app.space_title}
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '56px',
                        height: '42px',
                        borderRadius: '6px',
                        backgroundColor: '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      No Img
                    </div>
                  )}
                  <div>
                    <strong>{app.space_title}</strong> ({app.space_category} · {app.city})
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {app.business_name} · Owner: {app.owner_name} ({app.owner_phone}) · ₹{app.base_price?.toLocaleString()}/{app.pricing_unit}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #cbd5e1', fontSize: '0.78rem', fontWeight: 700 }}>
                    {app.status}
                  </span>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Approved');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await partnerService.decideApplication(app.id, 'Rejected');
                          setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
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
      </section>

      {/* Customer Queries / Live Chat */}
      <section>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Customer Queries / Live Chat</h3>
        <SupportInbox />
      </section>
    </div>
  );
}
