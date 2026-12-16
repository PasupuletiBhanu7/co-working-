import { useState } from 'react';
import { partnerService } from '../services/partnerService';
import { useToast } from '../context/ToastContext';
import { SPACE_CATEGORIES } from '../utils/constants';

export default function PartnerOnboardingModal({ open, onClose }) {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '+91 ',
    businessName: '',
    gstin: '',
    city: 'Bengaluru',
    spaceCategory: SPACE_CATEGORIES.FUNCTION_HALL,
    spaceTitle: '',
    capacity: 200,
    basePrice: 75000,
    pricingUnit: 'daily',
    amenities: 'Parking, Central AC, Wi-Fi, Power Backup',
    imageUrl: '',
    description: '',
  });

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await partnerService.applyPartner(form);
      showToast('Partner application submitted! Platform Admin will review and publish it shortly.', 'success');
      onClose();
    } catch (err) {
      showToast(err.message || 'Failed to submit application', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 245,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <form
        className="modal-animate"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          padding: '1.5rem',
          maxWidth: '640px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.2rem' }}>List Your Space / Venue on SpaceFlow</h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
              Partner with us to reach thousands of co-working members &amp; event hosts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: '#f1f5f9', borderRadius: '8px', padding: '0.35rem 0.65rem', cursor: 'pointer', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <input required placeholder="Owner Full Name" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} style={{ padding: '0.5rem' }} />
          <input required type="email" placeholder="Owner Email" value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} style={{ padding: '0.5rem' }} />
          <input required type="tel" placeholder="Phone (+91...)" value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} style={{ padding: '0.5rem' }} />
          <input required placeholder="Business / Property Name" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} style={{ padding: '0.5rem' }} />
          <input placeholder="GSTIN (Optional)" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} style={{ padding: '0.5rem' }} />
          <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} style={{ padding: '0.5rem' }} />
          <select value={form.spaceCategory} onChange={(e) => setForm({ ...form, spaceCategory: e.target.value })} style={{ padding: '0.5rem' }}>
            <option value={SPACE_CATEGORIES.FUNCTION_HALL}>Function Hall</option>
            <option value={SPACE_CATEGORIES.COWORKING}>Co-Working</option>
          </select>
          <input required placeholder="Space / Hall Title" value={form.spaceTitle} onChange={(e) => setForm({ ...form, spaceTitle: e.target.value })} style={{ padding: '0.5rem' }} />
          <input required type="number" min="1" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} style={{ padding: '0.5rem' }} />
          <input required type="number" min="1" placeholder="Base Price (INR)" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} style={{ padding: '0.5rem' }} />
          <select value={form.pricingUnit} onChange={(e) => setForm({ ...form, pricingUnit: e.target.value })} style={{ padding: '0.5rem' }}>
            <option value="daily">Per Day</option>
            <option value="hourly">Per Hour</option>
            <option value="monthly">Per Month</option>
          </select>
        </div>

        <input
          placeholder="Amenities (comma-separated: Wi-Fi, Parking, AC, Catering)"
          value={form.amenities}
          onChange={(e) => setForm({ ...form, amenities: e.target.value })}
          style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }}
        />

        <div style={{ marginBottom: '0.75rem', padding: '0.65rem', borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.4rem' }}>
            Venue Cover Image (URL or Local Upload)
          </label>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="url"
              placeholder="https://example.com/venue-cover.jpg or /images/venue.jpg"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              style={{ flex: 1, minWidth: '200px', padding: '0.48rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
            <label
              style={{
                padding: '0.48rem 0.75rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#fff',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Upload Image
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      setForm((prev) => ({ ...prev, imageUrl: reader.result }));
                    }
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
          </div>
          {form.imageUrl && (
            <div style={{ marginTop: '0.5rem' }}>
              <img
                src={form.imageUrl}
                alt="Venue cover preview"
                style={{ width: '100%', maxHeight: '120px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
            </div>
          )}
        </div>

        <textarea
          rows={2}
          placeholder="Brief description of your space or venue..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          style={{ width: '100%', padding: '0.5rem', marginBottom: '1rem' }}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
          <button type="button" onClick={onClose} style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', cursor: 'pointer', fontWeight: 600 }}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', border: 'none', background: 'linear-gradient(90deg, #2563eb 0%, #db2777 100%)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
          >
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </form>
    </div>
  );
}
