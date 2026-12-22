import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import { formatCurrency } from '../utils/currency';
import { getSpaceCategoryLabel, ROLES } from '../utils/constants';

const TABS = ['All', 'Upcoming', 'Pending', 'Completed', 'Cancelled'];

export default function CustomerPortalPage() {
  const { user, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activeTab, setActiveTab] = useState('All');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [alertMsg, setAlertMsg] = useState('');

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profile, setProfile] = useState({
    name: user?.name || 'Aarav Sharma',
    email: user?.email || 'aarav.sharma@example.com',
    phone: user?.phone || '+91 98765 43210',
    company: user?.company || 'PixelCraft Studios',
  });

  // Feedback state per completed booking
  const [ratings, setRatings] = useState({});
  const [feedbackSent, setFeedbackSent] = useState({});

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        company: user.company || '',
      });
    }
  }, [user]);

  useEffect(() => {
<<<<<<< HEAD
    if (authLoading) return;
    if (!user || user.isDemoFallback) {
      setBookings([]);
      setPayments([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setAlertMsg('');
    Promise.all([bookingService.getBookings(), paymentService.getPayments()])
      .then(([bData, pData]) => {
        if (cancelled) return;
        setBookings(Array.isArray(bData) ? bData : []);
        setPayments(Array.isArray(pData) ? pData : []);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setAlertMsg(err.message || 'Failed to load bookings and payments from the backend API.');
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [authLoading, user]);
=======
    let active = true;
    const email = String(user?.email || '').trim().toLowerCase();
    const cacheId = user?.id || email;
    const cacheKey = cacheId ? `spaceflow_my_bookings_${encodeURIComponent(cacheId)}` : null;
    const isCustomer = user?.role === ROLES.CUSTOMER;

    const readCache = () => {
      if (!cacheKey) return { bookings: [], payments: [] };
      try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || '{}');
        return {
          bookings: Array.isArray(cached.bookings) ? cached.bookings : [],
          payments: Array.isArray(cached.payments) ? cached.payments : [],
        };
      } catch {
        return { bookings: [], payments: [] };
      }
    };

    const loadBookings = async () => {
      setLoading(true);
      setFetchError('');
      const cached = readCache();
      if (active && cached.bookings.length) {
        setBookings(cached.bookings);
        setPayments(cached.payments);
      }

      if (!user) {
        if (active) {
          setBookings([]);
          setPayments([]);
          setLoading(false);
        }
        return;
      }

      try {
        const bookingResponse = await bookingService.getBookings(
          isCustomer && user.id ? { customerId: user.id } : {}
        );
        if (!Array.isArray(bookingResponse)) {
          throw new Error('Bookings could not be loaded. The server returned an unexpected response.');
        }

        const ownedBookings = isCustomer
          ? bookingResponse.filter((booking) => {
              const idMatches = Boolean(user.id && booking.customerId === user.id);
              const emailMatches = Boolean(email && String(booking.customerEmail || '').trim().toLowerCase() === email);
              return idMatches || emailMatches;
            })
          : bookingResponse;

        const paymentResult = await Promise.allSettled([paymentService.getPayments()]);
        const paymentResponse = paymentResult[0].status === 'fulfilled' ? paymentResult[0].value : null;
        if (paymentResponse !== null && !Array.isArray(paymentResponse)) {
          throw new Error('Payment details could not be loaded. Please retry.');
        }

        if (!active) return;
        const validPayments = Array.isArray(paymentResponse) ? paymentResponse : cached.payments;
        setBookings(ownedBookings);
        setPayments(validPayments);
        if (cacheKey) {
          try {
            localStorage.setItem(cacheKey, JSON.stringify({ bookings: ownedBookings, payments: validPayments }));
          } catch { /* The live API response remains available if browser storage is full. */ }
        }
        if (paymentResult[0].status === 'rejected') {
          setFetchError('Bookings loaded, but payment details are temporarily unavailable.');
        }
      } catch (error) {
        if (!active) return;
        if (!cached.bookings.length) {
          setBookings([]);
          setPayments(cached.payments);
        }
        setFetchError(error?.message || 'Unable to load bookings. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBookings();
    return () => { active = false; };
  }, [user, retryCount]);
>>>>>>> 350f968860aefdb721adfb60e74ae956ada44ba9

  const getPaymentForBooking = (bookingId) => payments.find((p) => p.bookingId === bookingId);

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Upcoming') return ['Confirmed', 'Awaiting payment'].includes(b.status);
    if (activeTab === 'Pending') return b.status === 'Pending';
    if (activeTab === 'Completed') return b.status === 'Completed';
    if (activeTab === 'Cancelled') return ['Cancelled', 'Rejected', 'Refund pending', 'Refunded'].includes(b.status);
    return true;
  });

  const handleCancelBooking = async (booking) => {
    const pay = getPaymentForBooking(booking.id);
    const isPaid = pay?.status === 'Paid';
    const nextStatus = isPaid ? 'Refund pending' : 'Cancelled';

    try {
      const updated = await bookingService.updateBookingStatus(booking.id, nextStatus);
      if (isPaid) {
        const updatedPay = await paymentService.requestRefund(booking.id);
        setPayments((prev) => prev.map((p) => (p.bookingId === booking.id ? updatedPay : p)));
      }
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? updated : b)));
      setAlertMsg(
        isPaid
          ? `Cancellation requested for ${booking.id}. Status updated to "Refund pending".`
          : `Booking ${booking.id} has been cancelled.`
      );
    } catch (err) {
      setAlertMsg(err.message || 'Failed to cancel booking.');
    }
  };

  const handleFeedbackSubmit = (bookingId) => {
    setFeedbackSent((prev) => ({ ...prev, [bookingId]: true }));
    setAlertMsg(`Thank you! Your rating (${ratings[bookingId] || 5}★) for ${bookingId} has been recorded.`);
  };

  return (
    <div style={{ padding: '1.5rem 1rem 3rem', maxWidth: '1100px', margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 0.35rem', fontSize: '1.7rem', color: '#0f172a' }}>
        Customer Account &amp; My Bookings
      </h1>
      <p style={{ margin: '0 0 1.25rem', color: '#64748b', fontSize: '0.92rem' }}>
        Manage your profile, track booking &amp; payment statuses, download receipts, and submit feedback.
      </p>

      {alertMsg && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e40af',
            fontWeight: 600,
            marginBottom: '1.25rem',
          }}
        >
          {alertMsg}
        </div>
      )}

      {/* Profile Card */}
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Profile Details</h2>
          <button
            type="button"
            onClick={() => setEditingProfile(!editingProfile)}
            style={{
              padding: '0.4rem 0.85rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.84rem',
            }}
          >
            {editingProfile ? 'Save Profile' : 'Edit Profile'}
          </button>
        </div>

        {editingProfile ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
            <input
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              placeholder="Full Name"
              style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
            <input
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              placeholder="Email"
              style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              placeholder="Phone"
              style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
            <input
              value={profile.company}
              onChange={(e) => setProfile({ ...profile, company: e.target.value })}
              placeholder="Company"
              style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', fontSize: '0.9rem', color: '#334155' }}>
            <div><strong>Name:</strong> {profile.name}</div>
            <div><strong>Email:</strong> {profile.email}</div>
            <div><strong>Phone:</strong> {profile.phone}</div>
            <div><strong>Company:</strong> {profile.company}</div>
          </div>
        )}
      </section>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '999px',
              border: '1px solid #cbd5e1',
              backgroundColor: activeTab === tab ? '#0f172a' : '#ffffff',
              color: activeTab === tab ? '#ffffff' : '#334155',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {!loading && fetchError && bookings.length > 0 && (
        <div role="status" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.75rem 1rem', marginBottom: '1rem', border: '1px solid #fde68a', borderRadius: '9px', backgroundColor: '#fffbeb', color: '#92400e', fontSize: '0.86rem' }}>
          <span>{fetchError} Showing the last saved bookings.</span>
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} style={{ padding: '0.4rem 0.7rem', border: '1px solid #fcd34d', borderRadius: '7px', background: '#fff', color: '#92400e', fontWeight: 650, cursor: 'pointer' }}>Retry</button>
        </div>
      )}
      {loading ? (
        <div style={{ padding: '1.5rem', border: '1px solid #e2e8f0', borderRadius: '12px', backgroundColor: '#fff', color: '#64748b', textAlign: 'center' }} role="status">
          Loading your bookings...
        </div>
      ) : fetchError && bookings.length === 0 ? (
        <div style={{ padding: '1.5rem', border: '1px solid #fecaca', borderRadius: '12px', backgroundColor: '#fff', textAlign: 'center' }} role="alert">
          <h3 style={{ margin: '0 0 0.4rem', color: '#991b1b', fontSize: '1rem' }}>We couldn’t load your bookings</h3>
          <p style={{ margin: '0 0 1rem', color: '#64748b', fontSize: '0.9rem' }}>{fetchError}</p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            style={{ padding: '0.55rem 1rem', border: 0, borderRadius: '8px', backgroundColor: '#2563eb', color: '#fff', fontWeight: 650, cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div style={{ padding: '2rem 1.5rem', border: '1px dashed #cbd5e1', borderRadius: '12px', backgroundColor: '#fff', textAlign: 'center' }}>
          <div aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: '2.75rem', height: '2.75rem', margin: '0 auto 0.75rem', borderRadius: '50%', backgroundColor: '#eff6ff', color: '#2563eb', fontSize: '1.35rem' }}>▤</div>
          <h3 style={{ margin: '0 0 0.35rem', color: '#0f172a', fontSize: '1rem' }}>No bookings found</h3>
          <p style={{ margin: 0, color: '#64748b', fontSize: '0.88rem' }}>There are no {activeTab === 'All' ? '' : `${activeTab.toLowerCase()} `}bookings to show right now.</p>
          {fetchError && (
            <div style={{ marginTop: '0.65rem', color: '#a16207', fontSize: '0.82rem' }}>
              <p style={{ margin: '0 0 0.55rem' }}>{fetchError}</p>
              <button type="button" onClick={() => setRetryCount((count) => count + 1)} style={{ padding: '0.4rem 0.7rem', border: '1px solid #fcd34d', borderRadius: '7px', background: '#fff', color: '#92400e', fontWeight: 650, cursor: 'pointer' }}>Retry</button>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredBookings.map((b) => {
            const pay = getPaymentForBooking(b.id);
            const payStatus = pay?.status || 'Unpaid';
            const canCancel = ['Pending', 'Awaiting payment', 'Confirmed'].includes(b.status);

            return (
              <div
                key={b.id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1.15rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                      Ref: {b.id} · {getSpaceCategoryLabel(b.category)} ({b.subType})
                    </div>
                    <h3 style={{ margin: '0.2rem 0', fontSize: '1.1rem', color: '#0f172a' }}>{b.spaceName}</h3>
                    <div style={{ fontSize: '0.88rem', color: '#475569' }}>
                      {b.startDate} ({b.timeSlot}) · Total: <strong>{formatCurrency(b.totalAmount)}</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '0.28rem 0.7rem',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        backgroundColor: '#f1f5f9',
                        color: '#0f172a',
                      }}
                    >
                      Booking: {b.status}
                    </span>
                    <span
                      style={{
                        padding: '0.28rem 0.7rem',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        backgroundColor: payStatus === 'Paid' ? '#dcfce7' : '#fef3c7',
                        color: payStatus === 'Paid' ? '#166534' : '#92400e',
                      }}
                    >
                      Payment: {payStatus}
                    </span>
                  </div>
                </div>

                {/* Visual Horizontal Step Progress Bar */}
                {!['Cancelled', 'Rejected', 'Refund pending', 'Refunded'].includes(b.status) && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: '0.4rem',
                      marginTop: '0.85rem',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '10px',
                      backgroundColor: '#f8fafc',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {[
                      { label: '1. Requested', done: true },
                      { label: '2. Approved', done: b.status !== 'Pending' },
                      { label: '3. Paid', done: payStatus === 'Paid' },
                      { label: '4. Ready for Check-in', done: ['Confirmed', 'Completed'].includes(b.status) && payStatus === 'Paid' },
                    ].map((step) => (
                      <div
                        key={step.label}
                        style={{
                          color: step.done ? '#15803d' : '#94a3b8',
                          borderTop: `3px solid ${step.done ? '#16a34a' : '#cbd5e1'}`,
                          paddingTop: '0.3rem',
                        }}
                      >
                        {step.done ? '✓ ' : ''}
                        {step.label}
                      </div>
                    ))}
                  </div>
                )}

                {/* Actions & Support */}
                <div
                  style={{
                    marginTop: '0.9rem',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    {payStatus !== 'Paid' && ['Awaiting payment', 'Pending'].includes(b.status) && (
                      <Link
                        to={`/checkout/${b.id}`}
                        style={{
                          padding: '0.45rem 0.9rem',
                          borderRadius: '6px',
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          textDecoration: 'none',
                          fontWeight: 600,
                          fontSize: '0.84rem',
                        }}
                      >
                        Proceed to Checkout
                      </Link>
                    )}

                    {payStatus === 'Paid' && (
                      <Link
                        to={`/checkout/${b.id}`}
                        style={{
                          padding: '0.45rem 0.9rem',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          color: '#0f172a',
                          textDecoration: 'none',
                          fontWeight: 600,
                          fontSize: '0.84rem',
                        }}
                      >
                        View Receipt
                      </Link>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(b)}
                        style={{
                          padding: '0.45rem 0.9rem',
                          borderRadius: '6px',
                          border: '1px solid #fca5a5',
                          backgroundColor: '#fff',
                          color: '#dc2626',
                          fontWeight: 600,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                        }}
                      >
                        Request Cancellation
                      </button>
                    )}
                  </div>

                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    Property Support: +91 80 4000 1234
                  </span>
                </div>

                {/* Post-completion feedback */}
                {b.status === 'Completed' && (
                  <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px dashed #e2e8f0', display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {feedbackSent[b.id] ? (
                      <span style={{ fontSize: '0.84rem', color: '#15803d', fontWeight: 600 }}>
                        ✓ Feedback submitted ({ratings[b.id] || 5}★)
                      </span>
                    ) : (
                      <>
                        <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Rate your experience:</span>
                        <select
                          value={ratings[b.id] || 5}
                          onChange={(e) => setRatings({ ...ratings, [b.id]: Number(e.target.value) })}
                          style={{ padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} ★
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleFeedbackSubmit(b.id)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#0f172a',
                            color: '#fff',
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                          }}
                        >
                          Submit Rating
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
