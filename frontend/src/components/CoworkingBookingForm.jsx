import { COWORKING_SUBTYPES } from '../utils/constants';
import { formatCurrency } from '../utils/currency';
import { getTodayDateInputValue, PAST_DATE_ERROR } from '../utils/bookingDates';

export default function CoworkingBookingForm({ form, onChange, space, theme }) {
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

  return (
    <div
      style={{
        backgroundColor: theme.cardBg,
        border: `1px solid ${theme.cardBorder}`,
        borderRadius: '12px',
        padding: '1.25rem',
      }}
    >
      <h3 style={{ marginTop: 0, color: theme.headingColor, fontSize: '1.1rem' }}>
        Co-Working Booking Details
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
        <div>
          <label style={labelStyle}>Location / City</label>
          <input
            type="text"
            value={form.location}
            onChange={(e) => onChange({ ...form, location: e.target.value })}
            placeholder="e.g. Bengaluru"
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Booking Date</label>
          <input
            type="date"
            min={getTodayDateInputValue()}
            value={form.startDate}
            onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)}
            onChange={(e) => { e.currentTarget.setCustomValidity(''); onChange({ ...form, startDate: e.target.value }); }}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Start Time</label>
          <input
            type="time"
            value={form.startTime}
            onChange={(e) => onChange({ ...form, startTime: e.target.value })}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Duration Plan</label>
          <select
            value={form.planType}
            onChange={(e) => onChange({ ...form, planType: e.target.value })}
            style={inputStyle}
          >
            {space?.pricing?.hourly && <option value="Hourly">Hourly ({formatCurrency(space.pricing.hourly)}/hr)</option>}
            {space?.pricing?.daily && <option value="Daily">Daily ({formatCurrency(space.pricing.daily)}/day)</option>}
            {space?.pricing?.weekly && <option value="Weekly">Weekly ({formatCurrency(space.pricing.weekly)}/wk)</option>}
            {space?.pricing?.monthly && <option value="Monthly">Monthly ({formatCurrency(space.pricing.monthly)}/mo)</option>}
          </select>
        </div>

        <div>
          <label style={labelStyle}>Workspace Type</label>
          <select
            value={form.subType}
            onChange={(e) => onChange({ ...form, subType: e.target.value })}
            style={inputStyle}
          >
            {COWORKING_SUBTYPES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={labelStyle}>Quantity (Desks / Rooms)</label>
          <input
            type="number"
            min="1"
            max={space?.capacity || 40}
            value={form.quantity}
            onChange={(e) => onChange({ ...form, quantity: Math.max(1, Number(e.target.value)) })}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Occupancy Count</label>
          <input
            type="number"
            min="1"
            max={space?.capacity || 40}
            value={form.occupancy}
            onChange={(e) => onChange({ ...form, occupancy: Math.max(1, Number(e.target.value)) })}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Customer / Company Name</label>
          <input
            type="text"
            value={form.companyName}
            onChange={(e) => onChange({ ...form, companyName: e.target.value })}
            placeholder="e.g. PixelCraft Studios"
            style={inputStyle}
          />
        </div>
      </div>

      <div style={{ marginTop: '0.85rem' }}>
        <label style={labelStyle}>Required Facilities / Notes</label>
        <input
          type="text"
          value={form.requiredFacilities}
          onChange={(e) => onChange({ ...form, requiredFacilities: e.target.value })}
          placeholder="e.g. Dual monitor, quiet zone, whiteboard"
          style={inputStyle}
        />
      </div>

      {/* Contact & Guest Details */}
      <div style={{ marginTop: '1.15rem', paddingTop: '1rem', borderTop: `1px solid ${theme.cardBorder}` }}>
        <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', color: theme.headingColor }}>
          Contact &amp; Guest Details
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
          <div>
            <label style={labelStyle}>Contact Name</label>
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
              placeholder="name@company.com"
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
        </div>
      </div>
    </div>
  );
}
