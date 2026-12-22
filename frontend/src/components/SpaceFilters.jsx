import {
  SPACE_CATEGORIES,
  COWORKING_SUBTYPES,
  FUNCTION_HALL_SUBTYPES,
} from '../utils/constants';
import { getTodayDateInputValue, PAST_DATE_ERROR } from '../utils/bookingDates';
import CityAutocomplete from './CityAutocomplete';

const FACILITY_OPTIONS = ['Wi-Fi', 'Projector', 'Parking', 'Catering', 'AV', 'Whiteboard', 'Coffee & Tea'];

export default function SpaceFilters({ filters, onChange, onReset, theme, spaces = [], cities = [], filterMetadata = null }) {
  const subTypeOptions =
    filters.category === SPACE_CATEGORIES.COWORKING
      ? filterMetadata?.subTypes?.coworking || COWORKING_SUBTYPES
      : filters.category === SPACE_CATEGORIES.FUNCTION_HALL
      ? filterMetadata?.subTypes?.functionHall || FUNCTION_HALL_SUBTYPES.filter((subType) => ['Wedding Hall', 'Reception Hall', 'Birthday/Party Venue'].includes(subType))
      : [...(filterMetadata?.subTypes?.coworking || COWORKING_SUBTYPES), ...(filterMetadata?.subTypes?.functionHall || FUNCTION_HALL_SUBTYPES)];
  const facilityOptions = filterMetadata?.facilities?.length ? filterMetadata.facilities : FACILITY_OPTIONS;
  const timeSlotOptions = filterMetadata?.timeSlots?.length ? filterMetadata.timeSlots : ['Morning (08:00 - 12:00)', 'Afternoon (12:00 - 17:00)', 'Evening (17:00 - 23:00)', 'Full Day'];
  const categoryOptions = filterMetadata?.categories?.length ? filterMetadata.categories : [SPACE_CATEGORIES.COWORKING, SPACE_CATEGORIES.FUNCTION_HALL];

  const toggleFacility = (facility) => {
    const current = filters.facilities || [];
    const next = current.includes(facility)
      ? current.filter((f) => f !== facility)
      : [...current, facility];
    onChange({ ...filters, facilities: next });
  };

  const inputStyle = {
    padding: '0.55rem 0.75rem',
    borderRadius: '8px',
    border: `1px solid ${theme.cardBorder}`,
    fontSize: '0.88rem',
    backgroundColor: '#ffffff',
    width: '100%',
    boxSizing: 'border-box',
  };

  return (
    <aside
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: `1px solid ${theme.cardBorder}`,
        borderRadius: '16px',
        padding: '1.25rem',
        marginBottom: '1.5rem',
        boxShadow:
          theme.name === 'function-hall'
            ? '0 12px 32px rgba(180, 83, 9, 0.08)'
            : '0 8px 24px rgba(15, 23, 42, 0.04)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0, color: theme.headingColor, fontSize: '1.05rem' }}>Filter Spaces &amp; Venues</h3>
        <button
          type="button"
          onClick={onReset}
          style={{
            background: 'none',
            border: 'none',
            color: theme.accentText,
            fontWeight: 600,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Reset All
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '0.85rem',
          marginBottom: '1rem',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: theme.mutedColor }}>
            Location / City
          </label>
          <CityAutocomplete
            value={filters.city}
            onChange={(val) => onChange({ ...filters, city: val })}
            spaces={spaces}
            cities={cities}
            placeholder="Search city (e.g. Hyderabad, Bengaluru)"
            inputStyle={inputStyle}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: theme.mutedColor }}>
            Category
          </label>
          <select
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value, subType: '' })}
            style={inputStyle}
          >
            <option value="">All Categories</option>
            {categoryOptions.map((category) => (
              <option key={category} value={category}>{category === SPACE_CATEGORIES.FUNCTION_HALL ? 'Banquet Hall' : category}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: theme.mutedColor }}>
            Space / Hall Type
          </label>
          <select
            value={filters.subType}
            onChange={(e) => onChange({ ...filters, subType: e.target.value })}
            style={inputStyle}
          >
            <option value="">All Types</option>
            {subTypeOptions.map((st) => (
              <option key={st} value={st}>
              {st === 'Reception Hall' ? 'Banquet Hall' : st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: theme.mutedColor }}>
            Date
          </label>
          <input
            type="date"
            min={getTodayDateInputValue()}
            value={filters.date}
            onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)}
            onChange={(e) => { e.currentTarget.setCustomValidity(''); onChange({ ...filters, date: e.target.value }); }}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: theme.mutedColor }}>
            Time Slot / Duration
          </label>
          <select
            value={filters.timeSlot}
            onChange={(e) => onChange({ ...filters, timeSlot: e.target.value })}
            style={inputStyle}
          >
            <option value="">Any Time / Duration</option>
            {timeSlotOptions.map((timeSlot) => <option key={timeSlot} value={timeSlot}>{timeSlot}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: theme.mutedColor }}>
            Min Guests / Seats
          </label>
          <input
            type="number"
            min="1"
            placeholder="e.g. 10, 200"
            value={filters.minCapacity}
            onChange={(e) => onChange({ ...filters, minCapacity: e.target.value })}
            style={inputStyle}
          />
        </div>
      </div>

      {/* Facilities */}
      <div>
        <span style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.45rem', color: theme.mutedColor }}>
          Facilities &amp; Amenities
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {facilityOptions.map((fac) => {
            const active = (filters.facilities || []).includes(fac);
            return (
              <button
                key={fac}
                type="button"
                onClick={() => toggleFacility(fac)}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  border: `1px solid ${active ? theme.accent : theme.cardBorder}`,
                  backgroundColor: active ? theme.accentSoft : '#ffffff',
                  color: active ? theme.accentText : theme.mutedColor,
                }}
              >
                {active ? '✓ ' : ''}
                {fac}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
