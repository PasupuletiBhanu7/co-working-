import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { spaceService } from '../services/spaceService';
import { useAuth } from '../context/AuthContext';
import { getThemeForCategory } from '../utils/theme';
import { SPACE_CATEGORIES, getSpaceCategoryLabel } from '../utils/constants';
import CoworkingBookingForm from '../components/CoworkingBookingForm';
import FunctionHallBookingForm from '../components/FunctionHallBookingForm';
import PriceBreakdown from '../components/PriceBreakdown';
import { saveVerifiedReview } from '../utils/reviewsStorage';
import { formatCurrency } from '../utils/currency';
import { getTodayDateInputValue, isDateTodayOrLater, PAST_DATE_ERROR } from '../utils/bookingDates';

export default function BookingsPage() {
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const today = getTodayDateInputValue();

  const [spaces, setSpaces] = useState([]);
  const [selectedSpaceId, setSelectedSpaceId] = useState(searchParams.get('spaceId') || '');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  // Availability & Hold Timer state
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [holdId, setHoldId] = useState(null);
  const [availabilityStatus, setAvailabilityStatus] = useState(null); // null | 'available' | 'conflict'
  const [approvalMode, setApprovalMode] = useState('instant'); // 'instant' | 'manual'
  const [bookingFeedback, setBookingFeedback] = useState('');
  const [bookingFeedbackIsError, setBookingFeedbackIsError] = useState(false);
  const [visitorModalBooking, setVisitorModalBooking] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [visitorPasses, setVisitorPasses] = useState([]);
  const [memberInput, setMemberInput] = useState('');
  const [visitorForm, setVisitorForm] = useState({ name: '', phone: '', time: '11:00 AM' });
  const [issuedPass, setIssuedPass] = useState(null);
  const [reviewModalBooking, setReviewModalBooking] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  useEffect(() => {
    if (!visitorModalBooking?.id) return;
    let active = true;
    Promise.all([
      bookingService.getTeamMembers(visitorModalBooking.id),
      bookingService.getVisitorPasses(visitorModalBooking.id),
    ]).then(([members, passes]) => {
      if (!active) return;
      setTeamMembers((Array.isArray(members) ? members : []).map((member) => (
        typeof member === 'string' ? member : member.member || member.label || member.name || member.email || ''
      )).filter(Boolean));
      setVisitorPasses(Array.isArray(passes) ? passes : []);
    }).catch(() => {
      // Existing modal actions remain available in Demo Mode when these endpoints are offline.
    });
    return () => { active = false; };
  }, [visitorModalBooking?.id]);

  const initialStartDate = searchParams.get('startDate');
  const initialZone = searchParams.get('zone');

  // Form states
  const [cwForm, setCwForm] = useState({
    location: 'Bengaluru',
    startDate: isDateTodayOrLater(initialStartDate) ? initialStartDate : today,
    startTime: '09:00',
    planType: 'Daily',
    subType: 'Hot Desk',
    quantity: 1,
    occupancy: 1,
    companyName: user?.company || 'PixelCraft Studios',
    requiredFacilities: initialZone ? `Preferred Zone: ${initialZone}` : '',
    customerName: user?.name || 'Aarav Sharma',
    customerEmail: user?.email || 'aarav.sharma@example.com',
    customerPhone: user?.phone || '+91 98765 43210',
  });

  const [fhForm, setFhForm] = useState({
    location: 'Hyderabad',
    startDate: isDateTodayOrLater(initialStartDate) ? initialStartDate : today,
    timeSlot: '18:00 - 23:30',
    guestCount: 250,
    eventType: 'Wedding',
    layout: 'Banquet Round Tables',
    selectedPackage: null,
    selectedAddOns: [],
    specialRequirements: initialZone ? `Preferred Zones: ${initialZone}` : '',
    customerName: user?.name || 'Aarav Sharma',
    customerEmail: user?.email || 'aarav.sharma@example.com',
    customerPhone: user?.phone || '+91 98765 43210',
    eventTitle: '',
    cateringDetails: {
      enabled: false,
      menuType: 'Pure Veg',
      vegPlates: 150,
      nonVegPlates: 100,
      vegPerPlateCost: 650,
      nonVegPerPlateCost: 0,
      selectedDishes: ['Paneer Tikka', 'Dal Makhani', 'Veg Dum Biryani', 'Gulab Jamun with Ice Cream'],
      totalCateringCost: 0,
    },
  });

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    const loadBookingFlow = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const [spaceResult, bookingResult] = await Promise.allSettled([
          spaceService.getSpaces(),
          user ? bookingService.getBookings() : Promise.resolve([]),
        ]);
        if (!active) return;
        if (spaceResult.status === 'fulfilled' && Array.isArray(spaceResult.value)) {
          setSpaces(spaceResult.value);
          setSelectedSpaceId((current) => current || spaceResult.value[0]?.id || '');
        } else {
          const error = spaceResult.reason || new Error('The Spaces API returned an invalid response.');
          setLoadError(error.message || 'Unable to load spaces. Check the API connection and retry.');
          setBookingFeedbackIsError(true);
          setBookingFeedback(error.message || 'Failed to load spaces from the backend API.');
        }
        if (bookingResult.status === 'fulfilled' && Array.isArray(bookingResult.value)) {
          setBookings(bookingResult.value);
        } else if (bookingResult.status === 'rejected') {
          setLoadError((current) => current || bookingResult.reason?.message || 'Unable to load bookings. Please retry.');
          setBookingFeedbackIsError(true);
          setBookingFeedback(bookingResult.reason?.message || 'Failed to load bookings from the backend API.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadBookingFlow();
    return () => { active = false; };
  }, [authLoading, reloadCount, user]);

  // Countdown timer for temporary slot hold
  useEffect(() => {
    if (holdSeconds <= 0) return;
    const timer = setInterval(() => {
      setHoldSeconds((prev) => {
        if (prev <= 1) {
          setAvailabilityStatus(null);
          if (holdId) bookingService.releaseHold(holdId).catch(() => {});
          setHoldId(null);
          setBookingFeedback('Slot hold expired. Please recheck availability.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [holdSeconds, holdId]);

  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId) || spaces[0];
  const isFunctionHall = selectedSpace?.category === SPACE_CATEGORIES.FUNCTION_HALL;
  const theme = getThemeForCategory(selectedSpace?.category);

  // Calculate base amount
  const getBaseAmount = () => {
    if (!selectedSpace) return 0;
    if (isFunctionHall) {
      const singleDay = fhForm.selectedPackage?.price || selectedSpace.pricing?.daily || 0;
      const days = fhForm.comboType === '3-Day' ? 3 : fhForm.comboType === '2-Day' ? 2 : 1;
      return singleDay * days;
    }
    const planKey = cwForm.planType.toLowerCase();
    const unitPrice = selectedSpace.pricing?.[planKey] || selectedSpace.pricing?.daily || selectedSpace.pricing?.monthly || 0;
    return unitPrice * (cwForm.quantity || 1);
  };

  const baseAmount = getBaseAmount();
  const comboDiscount = isFunctionHall
    ? fhForm.comboType === '3-Day'
      ? Math.round(baseAmount * 0.15)
      : fhForm.comboType === '2-Day'
      ? Math.round(baseAmount * 0.1)
      : 0
    : 0;
  const cateringCost = isFunctionHall && fhForm.cateringDetails?.enabled ? (fhForm.cateringDetails.totalCateringCost || 0) : 0;
  const selectedAddOns = isFunctionHall
    ? [
        ...fhForm.selectedAddOns,
        ...(cateringCost > 0
          ? [{ name: `Custom Catering (${fhForm.cateringDetails.menuType})`, price: cateringCost }]
          : []),
      ]
    : [];
  const advancePercent = isFunctionHall ? 50 : 100;

  const handleRecheckAvailability = async () => {
    setBookingFeedback('');
    setBookingFeedbackIsError(false);
    const targetDate = isFunctionHall ? fhForm.startDate : cwForm.startDate;
    if (!isDateTodayOrLater(targetDate)) {
      setAvailabilityStatus(null);
      setHoldSeconds(0);
      setBookingFeedbackIsError(true);
      setBookingFeedback(PAST_DATE_ERROR);
      return;
    }
    try {
      const currentBookings = await bookingService.getBookings();
      const targetSlot = isFunctionHall ? fhForm.timeSlot : `${cwForm.startTime} (${cwForm.planType})`;

      const hasConflict = currentBookings.some(
        (b) =>
          b.spaceId === selectedSpace?.id &&
          b.startDate === targetDate &&
          ['Pending', 'Awaiting payment', 'Confirmed'].includes(b.status) &&
          (isFunctionHall ? b.timeSlot === targetSlot : true)
      );

      if (hasConflict) {
        setAvailabilityStatus('conflict');
        setHoldSeconds(0);
        setBookingFeedbackIsError(true);
        setHoldId(null);
        setBookingFeedback('Duplicate/overlapping booking detected for this date & slot. Please choose another date or slot.');
      } else {
        const hold = await bookingService.holdSlot({
          spaceId: selectedSpace.id,
          startDate: targetDate,
          endDate: targetDate,
          timeSlot: targetSlot,
        });
        setHoldId(hold?.id || null);
        setAvailabilityStatus('available');
        setHoldSeconds(Number(hold?.expiresInSeconds) || 300);
      }
    } catch (err) {
      setAvailabilityStatus(null);
      setHoldSeconds(0);
      setBookingFeedbackIsError(true);
      setBookingFeedback(err.message || 'Unable to verify availability. Please sign in and try again.');
      setHoldId(null);
    }
  };

  const handleConfirmBooking = async () => {
    const targetDate = isFunctionHall ? fhForm.startDate : cwForm.startDate;
    if (!isDateTodayOrLater(targetDate)) {
      setAvailabilityStatus(null);
      setHoldSeconds(0);
      setBookingFeedback(PAST_DATE_ERROR);
      return;
    }
    if (availabilityStatus !== 'available' || holdSeconds <= 0) {
      setBookingFeedback('Please recheck availability and hold the slot first.');
      return;
    }

    const addOnsTotal = selectedAddOns.reduce((s, a) => s + a.price, 0);
    let totalAmount = Math.round((baseAmount + addOnsTotal) * 1.18);

    // Use the shared API's quote when available; retain the existing local
    // estimator in Demo Mode or when the backend team is offline.
    try {
      const quote = await bookingService.calculateQuote({
        spaceId: selectedSpace.id,
        ...(isFunctionHall
          ? { functionHallFields: {
              package: fhForm.selectedPackage?.name || 'Standard',
              comboType: fhForm.comboType || '1-Day',
              guestCount: fhForm.guestCount,
              addOns: fhForm.selectedAddOns.map((addon) => addon.name),
              cateringDetails: fhForm.cateringDetails?.enabled ? fhForm.cateringDetails : null,
            } }
          : { coworkingFields: {
              planType: cwForm.planType,
              deskCount: cwForm.quantity,
              addOns: [],
            } }),
      });
      if (Number.isFinite(Number(quote?.totalAmount))) totalAmount = Number(quote.totalAmount);
    } catch (error) {
      if (!error?.isOffline) {
        setBookingFeedback(error?.message || 'Unable to calculate the booking quote. Please retry.');
        return;
      }
    }

    const nextStatus = approvalMode === 'instant' ? 'Awaiting payment' : 'Pending';

    const activeForm = isFunctionHall ? fhForm : cwForm;
    const payload = {
      customerId: user?.id || 'usr_cust_01',
      customerName: activeForm.customerName || user?.name || 'Aarav Sharma',
      customerEmail: activeForm.customerEmail || user?.email || '',
      customerPhone: activeForm.customerPhone || user?.phone || '',
      organizationOrEventName: isFunctionHall
        ? fhForm.eventTitle || fhForm.eventType
        : cwForm.companyName,
      specialRequests: isFunctionHall ? fhForm.specialRequirements : cwForm.requiredFacilities,
      spaceId: selectedSpace.id,
      spaceName: selectedSpace.name,
      propertyId: selectedSpace.propertyId,
      category: selectedSpace.category,
      subType: selectedSpace.subType,
      status: nextStatus,
      startDate: isFunctionHall ? fhForm.startDate : cwForm.startDate,
      endDate: isFunctionHall ? fhForm.startDate : cwForm.startDate,
      timeSlot: isFunctionHall ? fhForm.timeSlot : `${cwForm.startTime} (${cwForm.planType})`,
      totalAmount,
      currency: 'INR',
      ...(isFunctionHall
        ? {
            functionHallFields: {
              eventType: fhForm.eventType,
              guestCount: fhForm.guestCount,
              layout: fhForm.layout,
              package: fhForm.selectedPackage?.name || 'Standard',
              addOns: selectedAddOns.map((a) => a.name),
              cateringDetails: fhForm.cateringDetails?.enabled ? fhForm.cateringDetails : null,
            },
          }
        : {
            coworkingFields: {
              deskCount: cwForm.quantity,
              occupancy: cwForm.occupancy,
              planType: cwForm.planType,
              companyName: cwForm.companyName,
            },
          }),
    };

    try {
      const created = await bookingService.createBooking(payload);
      setBookings((prev) => [created, ...prev]);
      if (holdId) bookingService.releaseHold(holdId).catch(() => {});
      setHoldId(null);
      setHoldSeconds(0);
      setAvailabilityStatus(null);
      setBookingFeedbackIsError(false);
      setBookingFeedback(
        nextStatus === 'Awaiting payment'
          ? `Booking ${created.id} created! Status: Awaiting payment (Instant Confirmation).`
          : `Booking ${created.id} submitted! Status: Pending Property Approval.`
      );
    } catch (err) {
      setBookingFeedbackIsError(true);
      setBookingFeedback(err.message || 'Failed to create booking. Please check your details and try again.');
    }
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return <div style={{ padding: '2rem', maxWidth: '1140px', margin: '0 auto' }}>Loading booking flow...</div>;
  }

  return (
    <div style={{ backgroundColor: theme.pageBg, minHeight: 'calc(100vh - 60px)', padding: '1.5rem 1rem 3rem' }}>
      <div style={{ maxWidth: '1140px', margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 0.35rem', color: theme.headingColor, fontSize: '1.65rem' }}>
          Book a Space or Venue
        </h1>
        <p style={{ margin: '0 0 1.25rem', color: theme.mutedColor, fontSize: '0.92rem' }}>
          Select your space, verify live availability, and lock your slot with a 5-minute checkout hold.
        </p>

        {loadError && (
          <div role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.8rem 1rem', marginBottom: '1rem', border: '1px solid #fecaca', borderRadius: '9px', backgroundColor: '#fef2f2', color: '#991b1b', fontSize: '0.88rem' }}>
            <span>Booking data could not be loaded: {loadError}</span>
            <button type="button" onClick={() => setReloadCount((count) => count + 1)} style={{ flex: '0 0 auto', padding: '0.4rem 0.7rem', border: '1px solid #fca5a5', borderRadius: '7px', background: '#fff', color: '#991b1b', fontWeight: 650, cursor: 'pointer' }}>Retry</button>
          </div>
        )}

        {/* Space Selector */}
        <div
          style={{
            backgroundColor: theme.cardBg,
            border: `1px solid ${theme.cardBorder}`,
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            marginBottom: '1.25rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ flex: '1 1 300px' }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: theme.mutedColor }}>
              Selected Space / Venue
            </label>
            <select
              value={selectedSpaceId}
              onChange={(e) => {
                setSelectedSpaceId(e.target.value);
                setAvailabilityStatus(null);
                setHoldSeconds(0);
              }}
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                border: `1px solid ${theme.cardBorder}`,
                fontSize: '0.92rem',
                backgroundColor: '#fff',
              }}
            >
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  [{getSpaceCategoryLabel(s.category)}] {s.name} — {s.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: theme.mutedColor }}>
              Approval Routing
            </label>
            <select
              value={approvalMode}
              onChange={(e) => setApprovalMode(e.target.value)}
              style={{
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                border: `1px solid ${theme.cardBorder}`,
                fontSize: '0.9rem',
                backgroundColor: '#fff',
              }}
            >
              <option value="instant">Instant Confirmation (Awaiting payment)</option>
              <option value="manual">Manual Property Approval (Pending)</option>
            </select>
          </div>
        </div>

        {/* 2-Column Booking Form + Price Breakdown */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '1.25rem',
            alignItems: 'start',
            marginBottom: '2rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {isFunctionHall ? (
              <FunctionHallBookingForm form={fhForm} onChange={setFhForm} space={selectedSpace} theme={theme} />
            ) : (
              <CoworkingBookingForm form={cwForm} onChange={setCwForm} space={selectedSpace} theme={theme} />
            )}

            {/* Availability & Slot Hold Bar */}
            <div
              style={{
                backgroundColor: theme.cardBg,
                border: `1px solid ${theme.cardBorder}`,
                borderRadius: '12px',
                padding: '1.1rem 1.25rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
                <button
                  type="button"
                  onClick={handleRecheckAvailability}
                  style={{
                    padding: '0.65rem 1.1rem',
                    borderRadius: '8px',
                    border: `1px solid ${theme.accent}`,
                    backgroundColor: theme.accentSoft,
                    color: theme.accentText,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Recheck Availability &amp; Hold Slot
                </button>

                {holdSeconds > 0 && (
                  <span style={{ fontWeight: 700, color: '#15803d', fontSize: '0.92rem' }}>
                    ✓ Slot Held: {formatTimer(holdSeconds)} remaining
                  </span>
                )}

                <button
                  type="button"
                  disabled={availabilityStatus !== 'available' || holdSeconds <= 0}
                  onClick={handleConfirmBooking}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: availabilityStatus === 'available' && holdSeconds > 0 ? theme.buttonBg : '#cbd5e1',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: availabilityStatus === 'available' && holdSeconds > 0 ? 'pointer' : 'not-allowed',
                  }}
                >
                  Confirm Booking
                </button>
              </div>

              {bookingFeedback && (
                <p
                  style={{
                    margin: '0.75rem 0 0',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    color: bookingFeedbackIsError || availabilityStatus === 'conflict' ? '#dc2626' : '#15803d',
                  }}
                >
                  {bookingFeedback}
                </p>
              )}
            </div>
          </div>

          <PriceBreakdown
            space={selectedSpace}
            baseAmount={baseAmount}
            selectedAddOns={selectedAddOns}
            discount={comboDiscount}
            advancePercent={advancePercent}
            theme={theme}
          />
        </div>

        {/* Existing Bookings List */}
        <section>
          <h2 style={{ color: theme.headingColor, fontSize: '1.25rem', marginBottom: '0.85rem' }}>
            Recent Bookings ({bookings.length})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {bookings.map((b) => (
              <div
                key={b.id}
                style={{
                  padding: '0.9rem 1.1rem',
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: '10px',
                  backgroundColor: theme.cardBg,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <strong style={{ color: theme.headingColor }}>{b.spaceName}</strong>
                  <div style={{ fontSize: '0.84rem', color: theme.mutedColor }}>
                    {getSpaceCategoryLabel(b.category)} ({b.subType}) · {b.startDate} ({b.timeSlot}) · {formatCurrency(b.totalAmount)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {b.category === 'Co-Working' && b.status === 'Confirmed' && (
                    <button
                      type="button"
                      onClick={() => {
                        setVisitorModalBooking(b);
                        setIssuedPass(null);
                      }}
                      style={{
                        padding: '0.28rem 0.65rem',
                        borderRadius: '6px',
                        border: '1px solid #2563eb',
                        backgroundColor: '#eff6ff',
                        color: '#1d4ed8',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Manage Team &amp; Visitor Passes
                    </button>
                  )}
                  <span
                    style={{
                      padding: '0.28rem 0.7rem',
                      borderRadius: '999px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      backgroundColor: theme.badgeBg,
                      color: theme.badgeText,
                    }}
                  >
                    {b.status}
                  </span>
                  {b.status === 'Completed' && (
                    <button
                      type="button"
                      onClick={() => {
                        setReviewModalBooking(b);
                        setReviewForm({ rating: 5, title: '', comment: '' });
                      }}
                      style={{
                        padding: '0.28rem 0.7rem',
                        borderRadius: '8px',
                        border: '1px solid #F59E0B',
                        backgroundColor: '#FFFBEB',
                        color: '#92400E',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ★ Write a Review
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Team Roster & 1-Day Client Visitor QR Pass Modal */}
      {visitorModalBooking && (
        <div
          onClick={() => setVisitorModalBooking(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <div
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '520px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Team Roster &amp; Visitor Passes</h3>
              <button type="button" onClick={() => setVisitorModalBooking(null)} style={{ border: 'none', background: '#f1f5f9', borderRadius: '8px', padding: '0.35rem 0.65rem', cursor: 'pointer', fontWeight: 700 }}>
                ✕
              </button>
            </div>

            {/* Team Roster */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>Team Members</div>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  value={memberInput}
                  onChange={(e) => setMemberInput(e.target.value)}
                  placeholder="Name or email (e.g. Rohan · rohan@co.in)"
                  style={{ flex: 1, padding: '0.45rem 0.65rem', fontSize: '0.84rem' }}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!memberInput.trim()) return;
                    const member = memberInput.trim();
                    try {
                      const saved = await bookingService.addTeamMember(visitorModalBooking.id, member);
                      const label = typeof saved === 'string' ? saved : saved?.member || saved?.label || saved?.name || member;
                      setTeamMembers((prev) => [...prev, label]);
                    } catch {
                      setTeamMembers((prev) => [...prev, member]);
                    }
                    setMemberInput('');
                  }}
                  style={{ padding: '0.45rem 0.85rem', borderRadius: '6px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                >
                  Add
                </button>
              </div>
              {teamMembers.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {teamMembers.map((m, idx) => (
                    <span key={idx} style={{ fontSize: '0.78rem', padding: '0.2rem 0.55rem', borderRadius: '999px', backgroundColor: '#f1f5f9' }}>
                      {m}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 1-Day Client Visitor Pass */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.5rem' }}>Issue 1-Day Client Visitor Pass</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.65rem' }}>
                <input placeholder="Visitor Name" value={visitorForm.name} onChange={(e) => setVisitorForm({ ...visitorForm, name: e.target.value })} style={{ padding: '0.45rem', fontSize: '0.82rem' }} />
                <input placeholder="Phone" value={visitorForm.phone} onChange={(e) => setVisitorForm({ ...visitorForm, phone: e.target.value })} style={{ padding: '0.45rem', fontSize: '0.82rem' }} />
                <input placeholder="Visit Time" value={visitorForm.time} onChange={(e) => setVisitorForm({ ...visitorForm, time: e.target.value })} style={{ padding: '0.45rem', fontSize: '0.82rem' }} />
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!visitorForm.name.trim()) return;
                  const pass = {
                    ...visitorForm,
                    bookingId: visitorModalBooking.id,
                    spaceName: visitorModalBooking.spaceName,
                    date: visitorModalBooking.startDate,
                    host: visitorModalBooking.customerName,
                  };
                  try {
                    const saved = await bookingService.issueVisitorPass(visitorModalBooking.id, {
                      name: visitorForm.name,
                      phone: visitorForm.phone,
                      time: visitorForm.time,
                      date: visitorModalBooking.startDate,
                      host: visitorModalBooking.customerName,
                    });
                    setIssuedPass({ ...pass, ...saved });
                    setVisitorPasses((prev) => [saved, ...prev]);
                  } catch {
                    setIssuedPass(pass);
                  }
                }}
                style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                Generate Visitor QR Pass
              </button>

              {visitorPasses.length > 0 && (
                <div style={{ marginTop: '0.65rem', color: '#475569', fontSize: '0.78rem' }}>
                  {visitorPasses.length} existing visitor pass{visitorPasses.length === 1 ? '' : 'es'} for this booking.
                </div>
              )}

              {issuedPass && (
                <div style={{ marginTop: '0.85rem', padding: '0.85rem', borderRadius: '10px', border: '1px dashed #94a3b8', backgroundColor: '#f8fafc', fontSize: '0.82rem' }}>
                  <div style={{ fontWeight: 800, color: '#166534' }}>VISITOR ACCESS · 1-DAY PASS</div>
                  <div><strong>Visitor:</strong> {issuedPass.name} ({issuedPass.phone})</div>
                  <div><strong>Space:</strong> {issuedPass.spaceName} · {issuedPass.date} @ {issuedPass.time}</div>
                  <div><strong>Host:</strong> {issuedPass.host} · Ref: {issuedPass.bookingId}</div>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `SpaceFlow Visitor Pass for ${issuedPass.name}: ${issuedPass.spaceName} on ${issuedPass.date} at ${issuedPass.time} (Host: ${issuedPass.host}, Ref: ${issuedPass.bookingId})`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'inline-block', marginTop: '0.5rem', padding: '0.35rem 0.75rem', borderRadius: '6px', backgroundColor: '#16a34a', color: '#fff', fontWeight: 600, textDecoration: 'none' }}
                  >
                    Share Visitor Pass on WhatsApp
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Verified Post-Booking Review Modal */}
      {reviewModalBooking && (
        <div
          onClick={() => setReviewModalBooking(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 235, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const review = {
                spaceId: reviewModalBooking.spaceId,
                bookingId: reviewModalBooking.id,
                customerName: reviewModalBooking.customerName || user?.name || 'Verified Guest',
                rating: Number(reviewForm.rating),
                title: reviewForm.title.trim() || 'Great experience',
                comment: reviewForm.comment.trim(),
              };
              saveVerifiedReview(review);
              try { await spaceService.addSpaceReview(review.spaceId, review); } catch { /* Local verified reviews remain available in Demo Mode. */ }
              setBookingFeedback(`Thank you! Your verified review for ${reviewModalBooking.spaceName || reviewModalBooking.spaceId} has been published.`);
              setReviewModalBooking(null);
            }}
            style={{ backgroundColor: '#fff', borderRadius: '14px', padding: '1.25rem', maxWidth: '460px', width: '100%', display: 'grid', gap: '0.75rem' }}
          >
            <h3 style={{ margin: 0 }}>Write a Verified Review</h3>
            <div style={{ fontSize: '0.84rem', color: '#475569' }}>
              Booking: <strong>{reviewModalBooking.spaceName || reviewModalBooking.spaceId}</strong> ({reviewModalBooking.id})
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                Rating (1–5 Stars)
              </label>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                    style={{
                      padding: '0.35rem 0.65rem',
                      borderRadius: '8px',
                      border: '1px solid #F59E0B',
                      backgroundColor: reviewForm.rating >= star ? '#FEF3C7' : '#FFFFFF',
                      color: '#B45309',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ★ {star}
                  </button>
                ))}
              </div>
            </div>
            <input
              placeholder="Review title (e.g. Spotless hall & great acoustics)"
              value={reviewForm.title}
              onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
              required
              style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            />
            <textarea
              rows={3}
              placeholder="Share your experience..."
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              required
              style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setReviewModalBooking(null)}
                style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#fff' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{ padding: '0.45rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F172A', color: '#fff', fontWeight: 700 }}
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
