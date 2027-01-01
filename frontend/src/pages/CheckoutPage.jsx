import { useEffect, useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import { spaceService } from '../services/spaceService';
import { useAuth } from '../context/AuthContext';
import { getThemeForCategory } from '../utils/theme';
import { PROMO_COUPONS, evaluatePromoCoupon } from '../utils/promoCoupons';
import { formatCurrency } from '../utils/currency';
import { getSpaceCategoryLabel } from '../utils/constants';

const PAYMENT_METHODS = ['UPI', 'Card', 'Net Banking', 'Bank Transfer / Advance'];

export default function CheckoutPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [space, setSpace] = useState(null);
  const [payment, setPayment] = useState(null);
  const [method, setMethod] = useState('UPI');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [notification, setNotification] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.isDemoFallback) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    bookingService
      .getBookingById(bookingId)
      .then(async (bkg) => {
        if (cancelled) return;
        setBooking(bkg);
        try {
          const spc = await spaceService.getSpaceById(bkg.spaceId);
          if (!cancelled) setSpace(spc);
        } catch {
          if (!cancelled) setSpace(null);
        }
        try {
          const existingPayments = await paymentService.getPayments({ bookingId: bkg.id });
          if (!cancelled && existingPayments.length > 0) {
            setPayment(existingPayments[0]);
          }
        } catch {
          // Leave payment empty if none could be loaded
        }
        if (!cancelled) setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [bookingId, authLoading, user]);

  if (loading) {
    return <div style={{ padding: '2rem', maxWidth: '960px', margin: '0 auto' }}>Loading checkout...</div>;
  }

  if (!booking) {
    return (
      <div style={{ padding: '2rem', maxWidth: '960px', margin: '0 auto' }}>
        <p>Booking not found.</p>
        <Link to="/my-bookings">← Go to My Bookings</Link>
      </div>
    );
  }

  const theme = getThemeForCategory(booking.category);
  const isFunctionHall = booking.category === 'Function Hall';
  const advancePercent = isFunctionHall ? 50 : 100;
  const rawTotal = booking.totalAmount || 0;
  const promoDiscount = appliedPromo?.discount || 0;
  const totalAmount = rawTotal;

  const handleApplyPromo = (codeToApply) => {
    const baseAmount = Math.round(rawTotal / 1.18);
    const result = evaluatePromoCoupon(codeToApply, {
      baseAmount,
      category: booking.spaceCategory || space?.category || '',
      seats: booking.quantity || booking.occupancy || 1,
    });
    if (!result.valid) {
      setPromoError(result.error);
      setAppliedPromo(null);
      return;
    }
    setPromoError('');
    setAppliedPromo({ code: result.code, discount: result.discount, message: result.message });
    setPromoInput(result.code);
  };
  const advanceDue = Math.round((totalAmount * advancePercent) / 100);
  const remainingDue = totalAmount - advanceDue;
  const paymentStatus = payment?.status || 'Unpaid';

  const handleSimulateSuccess = async () => {
    setProcessing(true);
    setPaymentError('');
    try {
      await paymentService.createDemoPayment(booking.id);
      const paid = await paymentService.processDemoResult(booking.id, 'success', method);
      setPayment(paid);
      const updated = await bookingService.getBookingById(booking.id);
      setBooking(updated);
      setNotification(`Demo payment of ${formatCurrency(advanceDue)} succeeded. No real money was transferred. Booking ${booking.id} is now "${updated.status}".`);
    } catch (err) {
      setPaymentError(err.message || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateFailure = async () => {
    setProcessing(true);
    setPaymentError('');
    try {
      await paymentService.createDemoPayment(booking.id);
      const failed = await paymentService.processDemoResult(booking.id, 'failed', method);
      setPayment(failed);
      setPaymentError('Demo payment failed. The booking is not confirmed. You can retry.');
      setNotification('');
    } catch (err) {
      setPaymentError(err.message || 'Demo payment failure could not be recorded.');
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateCancel = async () => {
    setProcessing(true);
    setPaymentError('');
    try {
      await paymentService.createDemoPayment(booking.id);
      const cancelled = await paymentService.processDemoResult(booking.id, 'cancelled', method);
      setPayment(cancelled);
      setNotification('Demo payment cancelled. No real money was transferred. You can retry.');
    } catch (err) {
      setPaymentError(err.message || 'Demo payment cancellation could not be recorded.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div style={{ backgroundColor: theme.pageBg, minHeight: 'calc(100vh - 60px)', padding: '1.5rem 1rem 3rem' }}>
      <div className="no-print" style={{ maxWidth: '960px', margin: '0 auto' }}>
        <Link to="/my-bookings" style={{ color: theme.accentText, textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem' }}>
          ← Back to My Bookings
        </Link>

        <h1 style={{ margin: '0.75rem 0 0.25rem', color: theme.headingColor, fontSize: '1.7rem' }}>
          Checkout &amp; Payment
        </h1>
        <p style={{ margin: '0 0 1.25rem', color: theme.mutedColor, fontSize: '0.92rem' }}>
          Booking Reference: <strong>{booking.id}</strong> · {booking.spaceName}
        </p>

        {/* In-app Notification */}
        {notification && (
          <div
            style={{
              padding: '0.9rem 1.1rem',
              borderRadius: '10px',
              backgroundColor: '#dcfce7',
              border: '1px solid #86efac',
              color: '#166534',
              fontWeight: 600,
              marginBottom: '1.25rem',
            }}
          >
            {notification}
          </div>
        )}

        {/* Payment Failure Alert with Retry */}
        {paymentError && (
          <div
            style={{
              padding: '0.9rem 1.1rem',
              borderRadius: '10px',
              backgroundColor: '#fee2e2',
              border: '1px solid #fca5a5',
              color: '#991b1b',
              marginBottom: '1.25rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <span>{paymentError}</span>
            <button
              type="button"
              onClick={handleSimulateSuccess}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#991b1b',
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Retry Payment
            </button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
          {/* Left: Statuses & Payment Gateway Simulation */}
          <div
            style={{
              backgroundColor: theme.cardBg,
              border: `1px solid ${theme.cardBorder}`,
              borderRadius: '12px',
              padding: '1.25rem',
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: '1.15rem', color: theme.headingColor }}>
              Status Overview
            </h2>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <div style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', backgroundColor: theme.badgeBg }}>
                <div style={{ fontSize: '0.74rem', color: theme.mutedColor }}>Booking Confirmation Status</div>
                <strong style={{ color: theme.headingColor }}>{booking.status}</strong>
              </div>
              <div style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', backgroundColor: paymentStatus === 'Paid' || paymentStatus === 'Payment Successful' ? '#dcfce7' : '#fef3c7' }}>
                <div style={{ fontSize: '0.74rem', color: '#475569' }}>Payment Status</div>
                <strong style={{ color: paymentStatus === 'Paid' || paymentStatus === 'Payment Successful' ? '#166534' : '#92400e' }}>{paymentStatus}</strong>
              </div>
            </div>

            {paymentStatus !== 'Paid' && paymentStatus !== 'Payment Successful' ? (
              <>
                <h3 style={{ fontSize: '1rem', color: theme.headingColor, marginBottom: '0.5rem' }}>
                  Select Payment Method
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
                  {PAYMENT_METHODS.map((m) => (
                    <label
                      key={m}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '8px',
                        border: `1px solid ${method === m ? theme.accent : theme.cardBorder}`,
                        backgroundColor: method === m ? theme.accentSoft : '#fff',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                      }}
                    >
                      <input type="radio" name="payMethod" checked={method === m} onChange={() => setMethod(m)} />
                      {m}
                    </label>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleSimulateSuccess}
                    style={{
                      flex: '1 1 160px',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: theme.buttonBg,
                      color: theme.buttonText,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {processing ? 'Processing...' : `Simulate Payment Success (${formatCurrency(advanceDue)})`}
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleSimulateCancel}
                    style={{
                      flex: '1 1 140px',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #94a3b8',
                      backgroundColor: '#fff',
                      color: '#475569',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel Demo Payment
                  </button>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleSimulateFailure}
                    style={{
                      flex: '1 1 140px',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #ef4444',
                      backgroundColor: '#fff',
                      color: '#dc2626',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Simulate Payment Failure
                  </button>
                </div>
              </>
            ) : (
              /* Receipt / Invoice View */
              <div style={{ borderTop: `1px solid ${theme.cardBorder}`, paddingTop: '1rem' }}>
                <h3 style={{ margin: '0 0 0.5rem', color: theme.headingColor }}>Payment Receipt / Invoice</h3>
                <div style={{ fontSize: '0.88rem', color: theme.mutedColor, lineHeight: 1.7 }}>
                  <div><strong>Receipt ID:</strong> {payment.id}</div>
                  <div><strong>Booking Ref:</strong> {booking.id}</div>
                  <div><strong>Method:</strong> {payment.method}</div>
                  <div><strong>Amount Paid:</strong> {formatCurrency(payment.amount)}</div>
                  <div><strong>Paid At:</strong> {new Date(payment.paidAt).toLocaleString()}</div>
                </div>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.85rem' }}>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{
                      padding: '0.55rem 1rem',
                      borderRadius: '8px',
                      border: `1px solid ${theme.accent}`,
                      backgroundColor: theme.accentSoft,
                      color: theme.accentText,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Print Receipt
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `SpaceFlow Booking Confirmed! Ref: ${booking.id} | ${booking.spaceName} | ${booking.startDate} (${booking.timeSlot}) | Paid: ${formatCurrency(payment.amount || advanceDue)}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '0.55rem 1rem',
                      borderRadius: '8px',
                      backgroundColor: '#16a34a',
                      color: '#ffffff',
                      fontWeight: 600,
                      textDecoration: 'none',
                      fontSize: '0.88rem',
                    }}
                  >
                    Share on WhatsApp
                  </a>
                </div>

                {/* Digital Entry QR Pass */}
                <div
                  style={{
                    marginTop: '1rem',
                    padding: '0.9rem',
                    borderRadius: '12px',
                    border: '1px dashed #94a3b8',
                    backgroundColor: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="64" height="64" rx="8" fill="#ffffff" stroke="#cbd5e1" />
                    <rect x="8" y="8" width="18" height="18" rx="2" stroke="#0f172a" strokeWidth="3" />
                    <rect x="13" y="13" width="8" height="8" fill="#0f172a" />
                    <rect x="38" y="8" width="18" height="18" rx="2" stroke="#0f172a" strokeWidth="3" />
                    <rect x="43" y="13" width="8" height="8" fill="#0f172a" />
                    <rect x="8" y="38" width="18" height="18" rx="2" stroke="#0f172a" strokeWidth="3" />
                    <rect x="13" y="43" width="8" height="8" fill="#0f172a" />
                    <rect x="36" y="36" width="6" height="6" fill="#0f172a" />
                    <rect x="46" y="36" width="10" height="6" fill="#0f172a" />
                    <rect x="36" y="46" width="10" height="10" fill="#0f172a" />
                    <rect x="50" y="48" width="6" height="8" fill="#0f172a" />
                  </svg>
                  <div style={{ fontSize: '0.82rem', lineHeight: 1.5 }}>
                    <div style={{ fontWeight: 800, color: '#166534' }}>DIGITAL ENTRY QR PASS · {booking.status.toUpperCase()}</div>
                    <div><strong>{booking.spaceName}</strong></div>
                    <div style={{ color: '#475569' }}>{booking.startDate} · {booking.timeSlot} · Ref: {booking.id}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Final Price Summary */}
          <div
            style={{
              backgroundColor: theme.cardBg,
              border: `1px solid ${theme.cardBorder}`,
              borderRadius: '12px',
              padding: '1.25rem',
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: '1.15rem', color: theme.headingColor }}>Final Price Summary</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.92rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Date &amp; Slot</span>
                <strong>{booking.startDate} ({booking.timeSlot})</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total Booking Amount (incl. GST)</span>
                <strong>{formatCurrency(totalAmount)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: theme.accentText, fontWeight: 700 }}>
                <span>Advance Due Now ({advancePercent}%)</span>
                <span>{formatCurrency(advanceDue)}</span>
              </div>
              {remainingDue > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: theme.mutedColor }}>
                  <span>Remaining Balance (Due at Venue)</span>
                  <span>{formatCurrency(remainingDue)}</span>
                </div>
              )}
            </div>

            {space?.rules && (
              <div style={{ borderTop: `1px solid ${theme.cardBorder}`, marginTop: '1rem', paddingTop: '0.85rem', fontSize: '0.82rem', color: theme.mutedColor }}>
                <strong style={{ color: theme.headingColor }}>Policies:</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem', lineHeight: 1.5 }}>
                  {space.rules.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Promo Coupon Engine */}
      <div
        className="no-print"
        style={{
          marginBottom: '1.25rem',
          padding: '1rem 1.15rem',
          borderRadius: '12px',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F172A', marginBottom: '0.5rem' }}>
          Have a Promo Code?
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Enter promo code (e.g. WELCOME10)"
            value={promoInput}
            onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
            style={{
              flex: 1,
              minWidth: '180px',
              padding: '0.5rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.88rem',
            }}
          />
          <button
            type="button"
            onClick={() => handleApplyPromo(promoInput)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            Apply
          </button>
          {appliedPromo && (
            <button
              type="button"
              onClick={() => {
                setAppliedPromo(null);
                setPromoInput('');
                setPromoError('');
              }}
              style={{
                padding: '0.5rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #FCA5A5',
                backgroundColor: '#FEF2F2',
                color: '#991B1B',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              Remove
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
          {PROMO_COUPONS.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => handleApplyPromo(c.code)}
              style={{
                padding: '0.25rem 0.65rem',
                borderRadius: '999px',
                border: '1px solid #CBD5E1',
                backgroundColor: appliedPromo?.code === c.code ? '#DBEAFE' : '#F8FAFC',
                color: '#1E293B',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
        {promoError && (
          <div style={{ marginTop: '0.5rem', color: '#DC2626', fontSize: '0.82rem', fontWeight: 600 }}>
            {promoError}
          </div>
        )}
        {appliedPromo && (
          <div style={{ marginTop: '0.5rem', color: '#15803D', fontSize: '0.82rem', fontWeight: 600 }}>
            {appliedPromo.message} (Discount: -{formatCurrency(appliedPromo.discount)})
          </div>
        )}
      </div>

      {/* Dedicated Single-Page Printable GST Tax Invoice & Booking Receipt */}
      {(() => {
        const taxableValue = Math.round(totalAmount / 1.18);
        const totalGst = totalAmount - taxableValue;
        const cgst = Math.round(totalGst / 2);
        const sgst = totalGst - cgst;
        return (
          <div
            className="printable-receipt-sheet print-only"
            style={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
              padding: '1.5rem',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '0.9rem',
              lineHeight: 1.5,
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f172a', paddingBottom: '1rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.02em' }}>SpaceFlow</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>TAX INVOICE &amp; BOOKING RECEIPT</div>
                <div style={{ fontSize: '0.8rem', color: '#475569' }}>GSTIN: 29AABCS1429B1Z5</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ display: 'inline-block', padding: '0.2rem 0.65rem', borderRadius: '999px', backgroundColor: '#dcfce7', color: '#166534', fontWeight: 800, fontSize: '0.8rem', marginBottom: '0.35rem' }}>
                  {paymentStatus === 'Paid' || paymentStatus === 'Payment Successful' ? 'PAID' : paymentStatus.toUpperCase()}
                </span>
                <div style={{ fontSize: '0.82rem' }}><strong>Receipt ID:</strong> {payment?.id || 'PENDING'}</div>
                <div style={{ fontSize: '0.82rem' }}><strong>Date:</strong> {payment?.paidAt ? new Date(payment.paidAt).toLocaleString() : new Date().toLocaleString()}</div>
              </div>
            </div>

            {/* Billed To & Venue Details */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem', fontSize: '0.86rem' }}>
              <div>
                <div style={{ fontWeight: 700, color: '#475569', marginBottom: '0.2rem' }}>BILLED TO</div>
                <div><strong>{booking.customerName}</strong></div>
                {booking.organizationOrEventName && <div>{booking.organizationOrEventName}</div>}
                {booking.customerPhone && <div>Phone: {booking.customerPhone}</div>}
                {booking.customerEmail && <div>Email: {booking.customerEmail}</div>}
                <div>Booking Ref: {booking.id}</div>
              </div>
              <div>
                <div style={{ fontWeight: 700, color: '#475569', marginBottom: '0.2rem' }}>VENUE &amp; SCHEDULE</div>
                <div><strong>{booking.spaceName}</strong> ({getSpaceCategoryLabel(booking.category)})</div>
                <div>{booking.startDate} · {booking.timeSlot}</div>
              </div>
            </div>

            {/* Itemized Pricing Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1.25rem', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #cbd5e1' }}>
                  <th style={{ textAlign: 'left', padding: '0.55rem' }}>Description</th>
                  <th style={{ textAlign: 'right', padding: '0.55rem' }}>Amount (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '0.55rem' }}>
                    Base Space / Package Charge ({booking.subType})
                    {booking.functionHallFields?.cateringDetails && (
                      <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                        Includes Custom Catering ({booking.functionHallFields.cateringDetails.menuType}):{' '}
                        {booking.functionHallFields.cateringDetails.vegPlates > 0 &&
                          `${booking.functionHallFields.cateringDetails.vegPlates} Veg @ ${formatCurrency(booking.functionHallFields.cateringDetails.vegPerPlateCost)} `}
                        {booking.functionHallFields.cateringDetails.nonVegPlates > 0 &&
                          `${booking.functionHallFields.cateringDetails.nonVegPlates} Non-Veg @ ${formatCurrency(booking.functionHallFields.cateringDetails.nonVegPerPlateCost)}`}
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: 'right', padding: '0.55rem' }}>{formatCurrency(taxableValue)}</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '0.55rem' }}>CGST (9%)</td>
                  <td style={{ textAlign: 'right', padding: '0.55rem' }}>{formatCurrency(cgst)}</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '0.55rem' }}>SGST (9%)</td>
                  <td style={{ textAlign: 'right', padding: '0.55rem' }}>{formatCurrency(sgst)}</td>
                </tr>
                <tr style={{ fontWeight: 700, backgroundColor: '#f8fafc' }}>
                  <td style={{ padding: '0.6rem' }}>Total Invoice Amount</td>
                  <td style={{ textAlign: 'right', padding: '0.6rem' }}>{formatCurrency(totalAmount)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.5rem', color: '#166534', fontWeight: 700 }}>Advance Paid Now ({payment?.method || method})</td>
                  <td style={{ textAlign: 'right', padding: '0.5rem', color: '#166534', fontWeight: 700 }}>{formatCurrency(payment?.amount || advanceDue)}</td>
                </tr>
                {remainingDue > 0 && (
                  <tr>
                    <td style={{ padding: '0.5rem', color: '#475569' }}>Balance Due at Venue</td>
                    <td style={{ textAlign: 'right', padding: '0.5rem', color: '#475569' }}>{formatCurrency(remainingDue)}</td>
                  </tr>
                )}
                {booking.securityDeposit > 0 && (
                  <tr>
                    <td style={{ padding: '0.5rem', color: '#b45309' }}>Refundable Security Deposit ({booking.depositStatus || 'Held'})</td>
                    <td style={{ textAlign: 'right', padding: '0.5rem', color: '#b45309' }}>{formatCurrency(booking.securityDeposit)}</td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Footer */}
            <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: '0.75rem', fontSize: '0.78rem', color: '#475569' }}>
              <div><strong>Terms:</strong> Please present Booking Ref ({booking.id}) at check-in. Cancellations follow property policy.</div>
              <div style={{ marginTop: '0.25rem' }}>This is a computer-generated GST Tax Invoice &amp; Booking Receipt.</div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
