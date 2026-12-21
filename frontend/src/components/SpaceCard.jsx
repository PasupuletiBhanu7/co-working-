import { Link } from 'react-router-dom';
import { getThemeForCategory } from '../utils/theme';
import { useShortlist } from '../context/ShortlistContext';
import { formatCurrency } from '../utils/currency';

export default function SpaceCard({ space, isCompared = false, onToggleCompare }) {
  const theme = getThemeForCategory(space.category);
  // Show the venue type in the badge while keeping the stored category value stable.
  const displayType = space.subType === 'Reception Hall' ? 'Banquet Hall' : space.subType;
  const displayLabel = space.category === 'Function Hall' ? displayType : `${space.category} · ${displayType}`;
  const { isSaved, toggleSave } = useShortlist();
  const saved = isSaved(space.id);

  const formatPriceSummary = () => {
    const p = space.pricing || {};
    const parts = [];
    if (p.hourly) parts.push(`${formatCurrency(p.hourly)}/hr`);
    if (p.daily) parts.push(`${formatCurrency(p.daily)}/day`);
    if (p.weekly) parts.push(`${formatCurrency(p.weekly)}/wk`);
    if (p.monthly) parts.push(`${formatCurrency(p.monthly)}/mo`);
    return parts.slice(0, 2).join(' · ');
  };

  return (
    <article
      className="hover-lift"
      style={{
        backgroundColor: theme.cardBg,
        border:
          theme.name === 'function-hall'
            ? '1px solid rgba(217, 119, 6, 0.24)'
            : `1px solid ${theme.cardBorder}`,
        borderRadius: '18px',
        overflow: 'hidden',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow:
          theme.name === 'function-hall'
            ? '0 12px 28px rgba(217, 119, 6, 0.1)'
            : '0 4px 14px rgba(15, 23, 42, 0.04)',
      }}
    >
      <div>
        <div style={{ position: 'relative', height: '185px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
          {(space.image_url || space.imageUrl || space.images?.[0]) ? (
            <img
              src={space.image_url || space.imageUrl || space.images?.[0]}
              alt={space.name}
              className="card-img-zoom"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background:
                  theme.name === 'function-hall'
                    ? 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)'
                    : 'linear-gradient(135deg, #E0F2FE 0%, #DBEAFE 100%)',
                color: '#475569',
                fontWeight: 700,
                fontSize: '0.9rem',
              }}
            >
              {space.category === 'Function Hall' ? 'Grand Venue' : 'Co-Working Space'}
            </div>
          )}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              padding: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '8px',
              pointerEvents: 'none',
            }}
          >
            <span
              title={displayLabel}
              style={{
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                padding: '0.28rem 0.65rem',
                borderRadius: '999px',
                backgroundColor: theme.badgeBg,
                color: theme.badgeText,
                fontSize: '0.75rem',
                fontWeight: 700,
                pointerEvents: 'auto',
              }}
            >
              {displayLabel}
            </span>
            <div style={{ display: 'flex', gap: '6px', flexShrink: 0, pointerEvents: 'auto' }}>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  toggleSave(space);
                }}
                title={saved ? 'Remove from Saved' : 'Save to Shortlist'}
                style={{
                  padding: '0.25rem 0.55rem',
                  borderRadius: '999px',
                  border: 'none',
                  backgroundColor: saved ? '#be123c' : 'rgba(255,255,255,0.94)',
                  color: saved ? '#fff' : '#be123c',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {saved ? '♥' : '♡'}
              </button>
              {onToggleCompare && (
                <label
                  style={{
                    flexShrink: 0,
                    padding: '0.25rem 0.6rem',
                    borderRadius: '999px',
                    backgroundColor: isCompared ? '#0f172a' : 'rgba(255,255,255,0.94)',
                    color: isCompared ? '#fff' : '#0f172a',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isCompared}
                    onChange={() => onToggleCompare(space)}
                    style={{ cursor: 'pointer', margin: 0 }}
                  />
                  Compare
                </label>
              )}
            </div>
          </div>
          {/* Frosted Glass Rating Badge */}
          <span
            style={{
              position: 'absolute',
              bottom: '10px',
              left: '12px',
              padding: '0.24rem 0.6rem',
              borderRadius: '999px',
              backgroundColor: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(8px)',
              color: '#ffffff',
              fontSize: '0.75rem',
              fontWeight: 700,
            }}
          >
            ★ {space.rating || '4.8'}
          </span>
        </div>

        <div style={{ padding: '1.1rem' }}>
          <h3
            className={theme.name === 'function-hall' ? 'font-festive' : ''}
            style={{ margin: '0 0 0.25rem', color: theme.headingColor, fontSize: '1.15rem' }}
          >
            {space.name}
          </h3>
          <p style={{ margin: '0 0 0.65rem', fontSize: '0.84rem', color: theme.mutedColor }}>
            {space.propertyName} — {space.city}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', fontSize: '0.76rem', color: theme.headingColor, marginBottom: '0.7rem' }}>
            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '6px', backgroundColor: '#f1f5f9', fontWeight: 600 }}>
              👥 {space.capacity} {space.category === 'Function Hall' ? 'Guests' : 'Seats'}
            </span>
            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '6px', backgroundColor: '#f1f5f9', fontWeight: 600 }}>
              📍 {space.city}
            </span>
            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '6px', backgroundColor: '#f1f5f9', fontWeight: 600 }}>
              🕒 {space.operatingHours?.split('(')[0]?.trim() || 'Flexible'}
            </span>
          </div>

          {/* Facilities (max 3 + overflow) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.75rem' }}>
            {(space.amenities || []).slice(0, 3).map((am) => (
              <span
                key={am}
                style={{
                  fontSize: '0.74rem',
                  padding: '0.2rem 0.5rem',
                  borderRadius: '6px',
                  backgroundColor: theme.accentSoft,
                  color: theme.accentText,
                }}
              >
                {am}
              </span>
            ))}
            {(space.amenities || []).length > 3 && (
              <span style={{ fontSize: '0.74rem', padding: '0.2rem 0.45rem', color: theme.mutedColor, fontWeight: 600 }}>
                +{space.amenities.length - 3} more
              </span>
            )}
          </div>

          {/* Transparent Pricing Preview */}
          <div
            style={{
              padding: '0.65rem',
              borderRadius: '8px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              fontSize: '0.82rem',
            }}
          >
            <div style={{ fontWeight: 700, color: theme.headingColor, marginBottom: '0.2rem' }}>
              {formatPriceSummary()}
            </div>
            <div style={{ color: '#475569' }}>
              Includes {space.includedItems?.length || 0} base items · {space.optionalAddOns?.length || 0} optional add-ons
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: '0 1.1rem 1.1rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <Link
          to={`/spaces/${space.id}`}
          style={{
            flex: 1,
            display: 'block',
            textAlign: 'center',
            padding: '0.65rem 1rem',
            borderRadius: '8px',
            background: theme.buttonBg,
            color: theme.buttonText,
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: '0.9rem',
          }}
        >
          View Details &amp; Pricing
        </Link>
        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(space)}
            style={{
              padding: '0.65rem 0.75rem',
              borderRadius: '8px',
              border: `1px solid ${isCompared ? theme.primary : '#CBD5E1'}`,
              backgroundColor: isCompared ? '#EEF2FF' : '#FFFFFF',
              color: isCompared ? theme.primary : '#334155',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {isCompared ? '✓ Comparing' : '+ Compare'}
          </button>
        )}
      </div>
    </article>
  );
}
