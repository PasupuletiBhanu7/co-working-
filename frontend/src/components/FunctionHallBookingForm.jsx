import CateringMenuBuilder from './CateringMenuBuilder';
import { formatCurrency } from '../utils/currency';
import { getTodayDateInputValue, PAST_DATE_ERROR } from '../utils/bookingDates';

const EVENT_TYPES = ['Wedding', 'Reception', 'Birthday', 'Party', 'Conference', 'Corporate'];
const LAYOUT_OPTIONS = ['Theater Seating', 'Banquet Round Tables', 'Floating Cocktail', 'Classroom / Workshop'];

export default function FunctionHallBookingForm({ form, onChange, space, theme }) {
  const inputStyle = {
    padding: '0.55rem 0.75rem',
    borderRadius: '8px',
    border: `1px solid ${theme.cardBorder}`,
    fontSize: '0.88rem',
    width: '100%',
    boxSizing: 'border-box',
    backgroundColor: '#ffffff',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.78rem',
    fontWeight: 600,
    marginBottom: '0.28rem',
    color: theme.mutedColor,
  };

  const toggleAddOn = (addon) => {
    const exists = form.selectedAddOns.some((a) => a.name === addon.name);
    const next = exists
      ? form.selectedAddOns.filter((a) => a.name !== addon.name)
      : [...form.selectedAddOns, addon];
    onChange({ ...form, selectedAddOns: next });
  };

  return (
    <div
      style={{
        backgroundColor: theme.cardBg,
        border: `2px solid ${theme.cardBorder}`,
        borderRadius: '12px',
        padding: '1.25rem',
      }}
    >
      <h3 style={{ marginTop: 0, color: theme.headingColor, fontSize: '1.1rem' }}>
        Banquet Hall &amp; Event Details
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label style={labelStyle}>Event Location / City</label>
          <input
            type="text"
            value={form.location}
            onChange={(e) => onChange({ ...form, location: e.target.value })}
            placeholder="e.g. Hyderabad"
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Event Date</label>
          <input
            type="date"
            min={getTodayDateInputValue()}
            value={form.startDate}
            onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)}
            onChange={(e) => { e.currentTarget.setCustomValidity(''); onChange({ ...form, startDate: e.target.value }); }}
            style={inputStyle}
          />
          {form.startDate && [0, 5, 6].includes(new Date(form.startDate).getDay()) && (
            <div style={{ marginTop: '0.3rem', fontSize: '0.72rem', fontWeight: 700, color: '#b45309', backgroundColor: '#fef3c7', padding: '0.2rem 0.5rem', borderRadius: '6px', display: 'inline-block' }}>
              ✦ High-Demand Muhurtham Date (5-Min Hold Recommended)
            </div>
          )}
        </div>

        <div>
          <label style={labelStyle}>Event Duration / Multi-Day Combo</label>
          <select
            value={form.comboType || '1-Day'}
            onChange={(e) => onChange({ ...form, comboType: e.target.value })}
            style={inputStyle}
          >
            <option value="1-Day">Single Day Event</option>
            <option value="2-Day">2-Day Combo (Haldi + Wedding) — 10% OFF</option>
            <option value="3-Day">3-Day Grand Feast (Haldi + Wedding + Reception) — 15% OFF</option>
          </select>
        </div>

        <div>
          <label style={labelStyle}>Event Time Slot</label>
          <select
            value={form.timeSlot}
            onChange={(e) => onChange({ ...form, timeSlot: e.target.value })}
            style={inputStyle}
          >
            <option value="07:00 - 14:00">Morning (07:00 - 14:00)</option>
            <option value="18:00 - 23:30">Evening (18:00 - 23:30)</option>
            <option value="07:00 - 23:30">Full Day (07:00 - 23:30)</option>
          </select>
        </div>

        <div>
          <label style={labelStyle}>Expected Guest Count</label>
          <input
            type="number"
            min="10"
            max={space?.capacity || 1000}
            value={form.guestCount}
            onChange={(e) => onChange({ ...form, guestCount: Math.max(1, Number(e.target.value)) })}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Event Type</label>
          <select
            value={form.eventType}
            onChange={(e) => onChange({ ...form, eventType: e.target.value })}
            style={inputStyle}
          >
            {EVENT_TYPES.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={labelStyle}>Seating / Dining Layout</label>
          <select
            value={form.layout}
            onChange={(e) => onChange({ ...form, layout: e.target.value })}
            style={inputStyle}
          >
            {LAYOUT_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Package Selection */}
      {(space?.pricing?.packages || []).length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <label style={labelStyle}>Select Event Package</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {space.pricing.packages.map((pkg) => {
              const active = form.selectedPackage?.name === pkg.name;
              return (
                <button
                  key={pkg.name}
                  type="button"
                  onClick={() => onChange({ ...form, selectedPackage: pkg })}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '8px',
                    border: `1px solid ${active ? theme.accent : theme.cardBorder}`,
                    backgroundColor: active ? theme.accentSoft : '#fff',
                    color: active ? theme.accentText : theme.headingColor,
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  {pkg.name} ({formatCurrency(pkg.price)})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Add-ons */}
      {(space?.optionalAddOns || []).length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <label style={labelStyle}>Optional Add-Ons</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {space.optionalAddOns.map((addon) => {
              const active = form.selectedAddOns.some((a) => a.name === addon.name);
              return (
                <button
                  key={addon.name}
                  type="button"
                  onClick={() => toggleAddOn(addon)}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '8px',
                    border: `1px solid ${active ? theme.accent : theme.cardBorder}`,
                    backgroundColor: active ? theme.accentSoft : '#fff',
                    color: active ? theme.accentText : theme.mutedColor,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  {active ? '✓ ' : '+ '}
                  {addon.name} ({formatCurrency(addon.price)})
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ marginTop: '0.85rem' }}>
        <label style={labelStyle}>Special Requirements</label>
        <input
          type="text"
          value={form.specialRequirements}
          onChange={(e) => onChange({ ...form, specialRequirements: e.target.value })}
          placeholder="e.g. Jain catering counter, stage backdrop, valet"
          style={inputStyle}
        />
      </div>

      {/* Custom Catering Menu Builder */}
      <CateringMenuBuilder
        value={form.cateringDetails}
        onChange={(cateringDetails) => onChange({ ...form, cateringDetails })}
        theme={theme}
      />

      {/* Contact & Event Host Details */}
      <div style={{ marginTop: '1.15rem', paddingTop: '1rem', borderTop: `1px solid ${theme.cardBorder}` }}>
        <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', color: theme.headingColor }}>
          Contact &amp; Event Host Details
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
          <div>
            <label style={labelStyle}>Host / Contact Name</label>
            <input
              type="text"
              value={form.customerName || ''}
              onChange={(e) => onChange({ ...form, customerName: e.target.value })}
              placeholder="Full Name"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Email Address</label>
            <input
              type="email"
              value={form.customerEmail || ''}
              onChange={(e) => onChange({ ...form, customerEmail: e.target.value })}
              placeholder="name@example.com"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Phone Number</label>
            <input
              type="tel"
              value={form.customerPhone || ''}
              onChange={(e) => onChange({ ...form, customerPhone: e.target.value })}
              placeholder="+91 98765 43210"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Event Title / Host Family</label>
            <input
              type="text"
              value={form.eventTitle || ''}
              onChange={(e) => onChange({ ...form, eventTitle: e.target.value })}
              placeholder="e.g. Sharma-Verma Wedding"
              style={inputStyle}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
