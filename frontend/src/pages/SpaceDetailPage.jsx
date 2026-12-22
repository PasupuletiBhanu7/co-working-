import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { spaceService } from '../services/spaceService';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { getThemeForCategory } from '../utils/theme';
import CateringMenuBuilder from '../components/CateringMenuBuilder';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import FloorLayoutPicker from '../components/FloorLayoutPicker';
import { getStoredReviews } from '../utils/reviewsStorage';
import { formatCurrency } from '../utils/currency';
import { getTodayDateInputValue, isDateTodayOrLater, PAST_DATE_ERROR } from '../utils/bookingDates';
import VenueDirectionsButton from '../components/VenueDirectionsButton';

export default function SpaceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [space, setSpace] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [isGalleryPaused, setIsGalleryPaused] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedLayout, setSelectedLayout] = useState('Theatre');
  const [calcPlan, setCalcPlan] = useState('daily');
  const [calcQty, setCalcQty] = useState(1);
  const [calcAddOns, setCalcAddOns] = useState([]);
  const [calcCatering, setCalcCatering] = useState({
    enabled: false,
    menuType: 'Pure Veg',
    vegPlates: 150,
    nonVegPlates: 100,
    selectedDishes: ['Paneer Tikka', 'Dal Makhani', 'Veg Dum Biryani', 'Gulab Jamun with Ice Cream'],
    totalCateringCost: 0,
  });
  const [selectedZone, setSelectedZone] = useState('Window Hot Desks');
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateInputValue());
  const [selectedDateInfo, setSelectedDateInfo] = useState(null);
  const [apiOccupiedZones, setApiOccupiedZones] = useState([]);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isFloorLayoutOpen, setIsFloorLayoutOpen] = useState(false);
  const [selectedHallZones, setSelectedHallZones] = useState([
    'Main Mandapam / Stage',
    'VIP Front Seating',
  ]);
  const [passPreset, setPassPreset] = useState('1-Day Pass');
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [visitForm, setVisitForm] = useState({
    visitType: 'Both',
    preferredDate: getTodayDateInputValue(),
    timeSlot: '11:00 AM - 12:30 PM',
    guestCount: 2,
    customerName: user?.name || 'Aarav Sharma',
    customerPhone: user?.phone || '+91 98765 43210',
    customerEmail: user?.email || 'aarav.sharma@example.com',
    notes: '',
  });
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      spaceService.getSpaceById(id),
      spaceService.getSpaceReviews(id).catch(() => []),
    ])
      .then(([data, revData]) => {
        setSpace(data);
        const apiReviews = Array.isArray(revData) ? revData : [];
        const localReviews = getStoredReviews(id);
        setReviews([...localReviews, ...apiReviews]);
        setActiveImage(0);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Space not found');
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (!space?.id || !selectedDate) {
      setApiOccupiedZones([]);
      return undefined;
    }
    let active = true;
    spaceService.getSpaceZones(space.id, selectedDate)
      .then((result) => {
        if (active) setApiOccupiedZones(Array.isArray(result?.occupiedZones) ? result.occupiedZones : []);
      })
      .catch(() => { if (active) setApiOccupiedZones([]); });
    return () => { active = false; };
  }, [space?.id, selectedDate]);

  useEffect(() => {
    if (!space || isGalleryPaused) return undefined;
    const galleryImages = Array.isArray(space.images) ? space.images : [];
    const coverImage = space.image_url || space.imageUrl;
    const imageCount = coverImage && !galleryImages.includes(coverImage)
      ? galleryImages.length + 1
      : galleryImages.length;
    if (imageCount < 2) return undefined;

    const timerId = window.setInterval(() => {
      setActiveImage((current) => (current + 1) % imageCount);
    }, 3000);

    return () => window.clearInterval(timerId);
  }, [space, isGalleryPaused, activeImage]);

  if (loading) {
    return <div style={{ padding: '2rem', maxWidth: '1100px', margin: '0 auto' }}>Loading space details...</div>;
  }

  if (error || !space) {
    return (
      <div style={{ padding: '2rem', maxWidth: '1100px', margin: '0 auto' }}>
        <p>{error || 'Space not found.'}</p>
        <Link to="/spaces">← Back to Spaces</Link>
        {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
    );
  }

  const theme = getThemeForCategory(space.category);
  const displayCategory = space.category === 'Function Hall' ? 'Banquet Hall' : space.category;
  const displayType = space.subType === 'Reception Hall' ? 'Banquet Hall' : space.subType;
  const primaryCover = space.image_url || space.imageUrl;
  const rawImages = Array.isArray(space.images) ? space.images : [];
  const images = primaryCover && !rawImages.includes(primaryCover)
    ? [primaryCover, ...rawImages]
    : rawImages;

  return (
    <div style={{ backgroundColor: theme.pageBg, minHeight: 'calc(100vh - 60px)', padding: '1.5rem 1rem 3rem' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <Link
          to={`/spaces?category=${encodeURIComponent(space.category)}`}
          style={{ color: theme.accentText, textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem' }}
        >
          Back to {displayCategory === 'Banquet Hall' ? 'Banquet Halls' : `${displayCategory}s`}
        </Link>

        {/* Header */}
        <div style={{ marginTop: '0.85rem', marginBottom: '1.25rem' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '0.28rem 0.7rem',
              borderRadius: '999px',
              backgroundColor: theme.badgeBg,
              color: theme.badgeText,
              fontSize: '0.78rem',
              fontWeight: 700,
              marginBottom: '0.5rem',
            }}
          >
            {space.category === 'Function Hall' ? displayType : `${space.category} - ${displayType}`}
          </span>
          <h1 style={{ margin: '0 0 0.35rem', color: theme.headingColor, fontSize: '1.85rem' }}>
            {space.name}
          </h1>
          <p style={{ margin: 0, color: theme.mutedColor, fontSize: '0.95rem' }}>
            {space.propertyName} · {space.address}
          </p>
          <div style={{ marginTop: '0.75rem' }}>
            <VenueDirectionsButton space={space} theme={theme} />
          </div>
          {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>

        {/* Gallery */}
        {images.length > 0 && (
          <div style={{ marginBottom: '1.75rem' }}>
            <div
              className="space-detail-gallery-main"
              onMouseEnter={() => setIsGalleryPaused(true)}
              onMouseLeave={() => setIsGalleryPaused(false)}
              style={{
                position: 'relative',
                borderRadius: '14px',
                overflow: 'hidden',
                height: '360px',
                border: `1px solid ${theme.cardBorder}`,
                marginBottom: '0.75rem',
                backgroundColor: '#e2e8f0',
              }}
            >
              <img
                key={images[activeImage]}
                src={images[activeImage]}
                alt={space.name}
                onClick={() => setLightboxOpen(true)}
                title="Click to open full-screen gallery"
                className="space-detail-gallery-image"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', cursor: 'zoom-in' }}
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="space-detail-gallery-arrow space-detail-gallery-arrow-prev"
                    aria-label="Show previous venue image"
                    onClick={() => setActiveImage((current) => (current - 1 + images.length) % images.length)}
                  >
                    &lsaquo;
                  </button>
                  <button
                    type="button"
                    className="space-detail-gallery-arrow space-detail-gallery-arrow-next"
                    aria-label="Show next venue image"
                    onClick={() => setActiveImage((current) => (current + 1) % images.length)}
                  >
                    &rsaquo;
                  </button>
                  <div className="space-detail-gallery-indicators" role="group" aria-label="Venue image slides">
                    {images.map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        aria-label={`Show image ${index + 1} of ${images.length}`}
                        aria-current={index === activeImage ? 'true' : undefined}
                        onClick={() => setActiveImage(index)}
                        className={`space-detail-gallery-indicator${index === activeImage ? ' is-active' : ''}`}
                        style={{ '--gallery-accent': theme.accent }}
                      />
                    ))}
                  </div>
                </>
              )}
              {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                {images.map((img, idx) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    style={{
                      padding: 0,
                      border: idx === activeImage ? `2px solid ${theme.accent}` : `1px solid ${theme.cardBorder}`,
                      borderRadius: '8px',
                      overflow: 'hidden',
                      width: '88px',
                      height: '60px',
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={img || '/images/default-space.svg'}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/default-space.svg';
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </button>
                ))}
                {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
            )}
            {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
        )}

        {/* Main 2-column layout */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          {/* Overview cards */}
          <div className={`space-detail-overview-grid${space.category === 'Function Hall' ? ' space-detail-overview-grid-banquet' : ''}`}>
            <section
              style={{
                backgroundColor: theme.cardBg,
                border: `1px solid ${theme.cardBorder}`,
                borderRadius: '12px',
                padding: '1.25rem',
              }}
            >
              <h2 style={{ marginTop: 0, fontSize: '1.15rem', color: theme.headingColor }}>About this {displayCategory}</h2>
              <p style={{ color: theme.mutedColor, lineHeight: 1.6 }}>{space.description}</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.9rem' }}>
                <div>
                  <strong>Capacity:</strong> {space.capacity} {space.category === 'Function Hall' ? 'guests' : 'seats'}
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                <div>
                  <strong>Hours:</strong> {space.operatingHours}
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
            </section>

            <section
              style={{
                backgroundColor: theme.cardBg,
                border: `1px solid ${theme.cardBorder}`,
                borderRadius: '12px',
                padding: '1.25rem',
              }}
            >
              <h2 style={{ marginTop: 0, fontSize: '1.15rem', color: theme.headingColor }}>Facilities &amp; Amenities</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {(space.amenities || []).map((am) => (
                  <span
                    key={am}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '8px',
                      backgroundColor: theme.accentSoft,
                      color: theme.accentText,
                      fontSize: '0.85rem',
                      fontWeight: 500,
                    }}
                  >
                    {am}
                  </span>
                ))}
                {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
            </section>

            <section
              style={{
                backgroundColor: theme.cardBg,
                border: `1px solid ${theme.cardBorder}`,
                borderRadius: '12px',
                padding: '1.25rem',
              }}
            >
              <h2 style={{ marginTop: 0, fontSize: '1.15rem', color: theme.headingColor }}>Venue &amp; Booking Rules</h2>
              <ul style={{ margin: 0, paddingLeft: '1.2rem', color: theme.mutedColor, lineHeight: 1.7 }}>
                {(space.rules || []).map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </section>

            {space.category === 'Function Hall' && (
              <section
                style={{
                  backgroundColor: theme.cardBg,
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: '12px',
                  padding: '1.25rem',
                }}
              >
                <h2 style={{ marginTop: 0, fontSize: '1.15rem', color: theme.headingColor }}>
                  Seating &amp; Event Layout Preview
                </h2>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                  {[
                    { name: 'Theatre', ratio: 1.0, desc: 'Rows facing main stage' },
                    { name: 'Banquet Round', ratio: 0.72, desc: '8-10 guests per round table' },
                    { name: 'Cluster', ratio: 0.6, desc: 'Collaborative workshop pods' },
                    { name: 'U-Shape', ratio: 0.4, desc: 'Executive conference & interactive' },
                  ].map((l) => (
                    <button
                      key={l.name}
                      type="button"
                      onClick={() => setSelectedLayout(l.name)}
                      style={{
                        padding: '0.4rem 0.8rem',
                        borderRadius: '8px',
                        border: `1px solid ${selectedLayout === l.name ? theme.accent : theme.cardBorder}`,
                        backgroundColor: selectedLayout === l.name ? theme.accentSoft : '#fff',
                        color: selectedLayout === l.name ? theme.accentText : theme.mutedColor,
                        fontWeight: 600,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                      }}
                    >
                      {l.name}
                    </button>
                  ))}
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                {(() => {
                  const ratios = { Theatre: 1.0, 'Banquet Round': 0.72, Cluster: 0.6, 'U-Shape': 0.4 };
                  const approxCap = Math.round((space.capacity || 100) * (ratios[selectedLayout] || 1));
                  return (
                    <div style={{ padding: '0.85rem', borderRadius: '10px', backgroundColor: theme.accentSoft, color: theme.headingColor, fontSize: '0.88rem' }}>
                      <strong>{selectedLayout} Setup:</strong> Approx. <strong>{approxCap} guests</strong> · Ideal for {space.subType}s.
                      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                  );
                })()}
              </section>
            )}

            {/* Verified Reviews & Rating Breakdown */}
            <section
              style={{
                backgroundColor: theme.cardBg,
                border: `1px solid ${theme.cardBorder}`,
                borderRadius: '12px',
                padding: '1.25rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem', color: theme.headingColor }}>Verified Reviews &amp; Ratings</h2>
                <span style={{ fontWeight: 800, color: theme.accentText }}>★ {space.rating || 4.8} / 5.0</span>
                {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem', marginBottom: '1rem' }}>
                {[
                  { label: 'Cleanliness', score: 4.9 },
                  { label: 'Ambience', score: 4.8 },
                  { label: 'Amenities', score: 4.7 },
                  { label: 'Staff Support', score: 4.9 },
                ].map((m) => (
                  <div key={m.label} style={{ fontSize: '0.82rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                      <span>{m.label}</span>
                      <strong>{m.score}</strong>
                      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                    <div style={{ height: '6px', borderRadius: '999px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                      <div style={{ width: `${(m.score / 5) * 100}%`, height: '100%', backgroundColor: theme.accent }} />
                      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                    {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                ))}
                {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem', color: theme.mutedColor }}>
                {reviews.length > 0 ? (
                  reviews.map((rev) => (
                    <div key={rev.id} style={{ padding: '0.65rem', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
                      <strong>{rev.customerName || 'Verified Guest'}</strong> ({rev.rating}★) — “{rev.comment}”
                      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                  ))
                ) : (
                  <>
                    <div style={{ padding: '0.65rem', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
                      <strong>Ananya R.</strong> — “Spotless setup, transparent pricing, and super helpful staff.”
                      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                    <div style={{ padding: '0.65rem', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
                      <strong>Vikram M.</strong> — “Seamless booking experience and zero hidden charges.”
                      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                  </>
                )}
                {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
            </section>
            {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>

          {/* Right: Transparent Pricing & CTA */}

          {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>

        <div className={`space-detail-tools-grid${isCalendarOpen && isFloorLayoutOpen ? ' space-detail-tools-grid-both-open' : ''}`}>
          <AvailabilityCalendar
            spaceId={space.id}
            selectedDate={selectedDate}
            isOpen={isCalendarOpen}
            onToggle={() => setIsCalendarOpen((isOpen) => !isOpen)}
            accentColor={theme.primary}
            onSelectDate={(dateStr, info) => {
              setSelectedDate(dateStr);
              setSelectedDateInfo(info);
              showToast(`Selected ${dateStr} (${info?.status || 'Available'})`, 'success');
            }}
          />
          <FloorLayoutPicker
            space={space}
            selectedZone={selectedZone}
            isOpen={isFloorLayoutOpen}
            onToggle={() => setIsFloorLayoutOpen((isOpen) => !isOpen)}
            onSelectZone={(zoneId) => {
              setSelectedZone(zoneId);
              showToast(`Selected zone: ${zoneId}`, 'success');
            }}
            selectedHallZones={selectedHallZones}
            onToggleHallZone={(zoneId) => {
              setSelectedHallZones((prev) =>
                prev.includes(zoneId) ? prev.filter((z) => z !== zoneId) : [...prev, zoneId]
              );
            }}
            occupiedZones={[...new Set([...(selectedDateInfo?.occupiedZones || []), ...apiOccupiedZones])]}
            accentColor={theme.primary}
          />
        </div>

          <aside
            style={{
              backgroundColor: theme.cardBg,
              border: `1px solid ${theme.cardBorder}`,
              borderRadius: '12px',
              padding: '1.5rem',
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: '1.2rem', color: theme.headingColor }}>Rate Plans &amp; Packages</h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {space.pricing?.hourly && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                  <span>Hourly Rate</span>
                  <strong>{formatCurrency(space.pricing.hourly)}</strong>
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              )}
              {space.pricing?.daily && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                  <span>Daily Rate</span>
                  <strong>{formatCurrency(space.pricing.daily)}</strong>
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              )}
              {space.pricing?.weekly && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                  <span>Weekly Plan</span>
                  <strong>{formatCurrency(space.pricing.weekly)}</strong>
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              )}
              {space.pricing?.monthly && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                  <span>Monthly Plan</span>
                  <strong>{formatCurrency(space.pricing.monthly)}</strong>
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              )}
              {(space.pricing?.packages || []).map((pkg) => (
                <div key={pkg.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                  <span>{pkg.name}</span>
                  <strong>{formatCurrency(pkg.price)}</strong>
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              ))}
              {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>

            <div style={{ borderTop: `1px solid ${theme.cardBorder}`, paddingTop: '1rem', marginBottom: '1rem' }}>
              <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.95rem', color: theme.headingColor }}>
                Included in Base Price
              </h3>
              <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.86rem', color: '#15803d', lineHeight: 1.6 }}>
                {(space.includedItems || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>

            <div style={{ borderTop: `1px solid ${theme.cardBorder}`, paddingTop: '1rem', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.95rem', color: theme.headingColor }}>
                Interactive Price Estimator
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.65rem' }}>
                <select
                  value={calcPlan}
                  onChange={(e) => setCalcPlan(e.target.value)}
                  style={{ padding: '0.45rem', fontSize: '0.84rem' }}
                >
                  {space.pricing?.hourly && <option value="hourly">Hourly ({formatCurrency(space.pricing.hourly)})</option>}
                  {space.pricing?.daily && <option value="daily">Daily ({formatCurrency(space.pricing.daily)})</option>}
                  {space.pricing?.weekly && <option value="weekly">Weekly ({formatCurrency(space.pricing.weekly)})</option>}
                  {space.pricing?.monthly && <option value="monthly">Monthly ({formatCurrency(space.pricing.monthly)})</option>}
                </select>
                <input
                  type="number"
                  min="1"
                  max={space.capacity || 50}
                  value={calcQty}
                  onChange={(e) => setCalcQty(Math.max(1, Number(e.target.value)))}
                  title="Quantity / Units"
                  style={{ padding: '0.45rem', fontSize: '0.84rem' }}
                />
                {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>

              {(space.optionalAddOns || []).length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '0.75rem', fontSize: '0.82rem' }}>
                  {space.optionalAddOns.map((addon) => {
                    const checked = calcAddOns.some((a) => a.name === addon.name);
                    return (
                      <label key={addon.name} style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}>
                        <span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCalcAddOns((prev) =>
                                checked ? prev.filter((a) => a.name !== addon.name) : [...prev, addon]
                              )
                            }
                            style={{ marginRight: '0.35rem' }}
                          />
                          {addon.name}
                        </span>
                        <span>+{formatCurrency(addon.price)}</span>
                      </label>
                    );
                  })}
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              )}

              {space.category === 'Co-Working' && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.35rem', color: theme.headingColor }}>
                    Workspace Zone
                    {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.65rem' }}>
                    {['Window Desk Zone', 'Quiet Focus Pod', 'Collaborative Team Cluster', 'Executive Corner'].map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setSelectedZone(z)}
                        style={{
                          padding: '0.3rem 0.6rem',
                          borderRadius: '6px',
                          border: `1px solid ${selectedZone === z ? theme.accent : theme.cardBorder}`,
                          backgroundColor: selectedZone === z ? theme.accentSoft : '#fff',
                          color: selectedZone === z ? theme.accentText : theme.mutedColor,
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {z}
                      </button>
                    ))}
                    {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.35rem', color: theme.headingColor }}>
                    Pass Duration Preset
                    {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {[
                      { id: '1-Day Pass', label: '1-Day Pass' },
                      { id: '5-Day Workweek Pass', label: '5-Day Pass (10% OFF)' },
                      { id: 'Monthly Pass', label: 'Monthly 22d (20% OFF)' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPassPreset(p.id)}
                        style={{
                          padding: '0.3rem 0.6rem',
                          borderRadius: '6px',
                          border: `1px solid ${passPreset === p.id ? theme.accent : theme.cardBorder}`,
                          backgroundColor: passPreset === p.id ? theme.accentSoft : '#fff',
                          color: passPreset === p.id ? theme.accentText : theme.mutedColor,
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                    {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                  {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
              )}

              {space.category === 'Function Hall' && (
                <CateringMenuBuilder value={calcCatering} onChange={setCalcCatering} theme={theme} />
              )}

              {(() => {
                const unitRate = space.pricing?.[calcPlan] || space.pricing?.daily || space.pricing?.monthly || 0;
                const base = unitRate * calcQty;
                const addOnSum = calcAddOns.reduce((s, a) => s + a.price, 0);
                const cateringSum = space.category === 'Function Hall' && calcCatering?.enabled ? (calcCatering.totalCateringCost || 0) : 0;
                const subtotal = base + addOnSum + cateringSum;
                const gst = Math.round(subtotal * 0.18);
                const total = subtotal + gst;
                const advPct = space.category === 'Function Hall' ? 50 : 100;
                const adv = Math.round((total * advPct) / 100);
                return (
                  <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: '#f8fafc', fontSize: '0.84rem', lineHeight: 1.6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Subtotal + 18% GST</span>
                      <strong>{formatCurrency(total)}</strong>
                      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: theme.accentText, fontWeight: 700 }}>
                      <span>Advance Due Now ({advPct}%)</span>
                      <span>{formatCurrency(adv)}</span>
                      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                    {total - adv > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: theme.mutedColor }}>
                        <span>Balance at Venue</span>
                        <span>{formatCurrency(total - adv)}</span>
                        {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                    )}
                    {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
                );
              })()}
              {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>

            <button
              type="button"
              onClick={() => {
                const params = new URLSearchParams({ spaceId: space.id });
                if (selectedDate) params.set('startDate', selectedDate);
                const zoneVal =
                  space.category === 'Function Hall'
                    ? selectedHallZones.join(', ')
                    : selectedZone;
                if (zoneVal) params.set('zone', zoneVal);
                navigate(`/bookings?${params.toString()}`);
              }}
              style={{
                width: '100%',
                padding: '0.85rem 1.25rem',
                borderRadius: '8px',
                border: 'none',
                background: theme.buttonBg,
                color: theme.buttonText,
                fontWeight: 700,
                fontSize: '1rem',
                cursor: 'pointer',
              }}
            >
              {space.category === 'Function Hall' ? 'Request Event Booking' : 'Book This Space'}
            </button>

            {space.category === 'Function Hall' && (
              <button
                type="button"
                onClick={() => setVisitModalOpen(true)}
                style={{
                  width: '100%',
                  marginTop: '0.65rem',
                  padding: '0.7rem 1rem',
                  borderRadius: '8px',
                  border: `1px solid ${theme.accent}`,
                  backgroundColor: theme.accentSoft,
                  color: theme.accentText,
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                Schedule Free Site Visit / Food Tasting
              </button>
            )}
          </aside>

        {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>

      {/* Full-Screen Photo Lightbox */}
      {lightboxOpen && images.length > 0 && (
        <div
          onClick={() => setLightboxOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 250,
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div className="modal-animate" onClick={(e) => e.stopPropagation()} style={{ position: 'relative', maxWidth: '920px', width: '100%' }}>
            <img
              src={images[activeImage]}
              alt={space.name}
              style={{ width: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: '12px' }}
            />
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              style={{ position: 'absolute', top: '-12px', right: '-12px', width: '36px', height: '36px', borderRadius: '999px', border: 'none', backgroundColor: '#fff', fontWeight: 800, cursor: 'pointer' }}
            >
              ✕
            </button>
            {images.length > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setActiveImage((prev) => (prev - 1 + images.length) % images.length)}
                  style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  ← Previous
                </button>
                <span style={{ color: '#fff', fontWeight: 600 }}>
                  {activeImage + 1} / {images.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveImage((prev) => (prev + 1) % images.length)}
                  style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Next →
                </button>
                {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
            )}
            {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
          {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
      )}
      {/* Site Visit & Food Tasting Modal */}
      {visitModalOpen && (
        <div
          onClick={() => setVisitModalOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 230, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <form
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isDateTodayOrLater(visitForm.preferredDate)) {
                showToast(PAST_DATE_ERROR, 'error');
                return;
              }
              try {
                await spaceService.scheduleSiteVisit({ ...visitForm, spaceId: space.id });
                showToast('Site Visit / Food Tasting scheduled! Venue manager will confirm shortly.', 'success');
                setVisitModalOpen(false);
              } catch (err) {
                showToast(err.message || 'Failed to schedule visit', 'error');
              }
            }}
            style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '1.5rem', maxWidth: '480px', width: '100%' }}
          >
            <h3 style={{ marginTop: 0 }}>Schedule Free Site Visit / Food Tasting</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <select value={visitForm.visitType} onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })} style={{ padding: '0.5rem' }}>
                <option value="Site Visit">Site Visit</option>
                <option value="Food Tasting">Food Tasting</option>
                <option value="Both">Both (Visit + Tasting)</option>
              </select>
              <input type="date" min={getTodayDateInputValue()} value={visitForm.preferredDate} onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)} onChange={(e) => { e.currentTarget.setCustomValidity(""); setVisitForm({ ...visitForm, preferredDate: e.target.value }); }} style={{ padding: '0.5rem' }} />
              <input value={visitForm.timeSlot} onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })} placeholder="Time Slot" style={{ padding: '0.5rem' }} />
              <input type="number" min="1" max="6" value={visitForm.guestCount} onChange={(e) => setVisitForm({ ...visitForm, guestCount: e.target.value })} placeholder="Family Guests (1-6)" style={{ padding: '0.5rem' }} />
              <input value={visitForm.customerName} onChange={(e) => setVisitForm({ ...visitForm, customerName: e.target.value })} placeholder="Your Name" style={{ padding: '0.5rem' }} required />
              <input value={visitForm.customerPhone} onChange={(e) => setVisitForm({ ...visitForm, customerPhone: e.target.value })} placeholder="Phone" style={{ padding: '0.5rem' }} required />
            </div>
            <input value={visitForm.customerEmail} onChange={(e) => setVisitForm({ ...visitForm, customerEmail: e.target.value })} placeholder="Email" style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button type="button" onClick={() => setVisitModalOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: theme.buttonBg, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Confirm Request</button>
            </div>
          </form>
        </div>
      )}
      {/* Sticky Mobile / Detail Booking Bar */}
      <div
        className="glass-surface"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 90,
          borderTop: `1px solid ${theme.cardBorder}`,
          padding: '0.75rem 1rem',
        }}
      >
        <div
          style={{
            maxWidth: '1100px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: '0.88rem', color: theme.headingColor }}>
            <strong>{space.name}</strong> · Date: <strong>{selectedDate || 'Flexible'}</strong> ·{' '}
            <span style={{ color: theme.primary, fontWeight: 700 }}>
              {formatCurrency(space.pricing?.daily || space.pricing?.hourly || 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const params = new URLSearchParams({ spaceId: space.id });
              if (selectedDate) params.set('startDate', selectedDate);
              const zoneVal =
                space.category === 'Function Hall'
                  ? selectedHallZones.join(', ')
                  : selectedZone;
              if (zoneVal) params.set('zone', zoneVal);
              navigate(`/bookings?${params.toString()}`);
            }}
            style={{
              padding: '0.6rem 1.25rem',
              borderRadius: '10px',
              border: 'none',
              background: theme.buttonBg,
              color: theme.buttonText,
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: 'pointer',
            }}
          >
            Proceed to Book
          </button>
        </div>
      </div>
    </div>
  );
}
