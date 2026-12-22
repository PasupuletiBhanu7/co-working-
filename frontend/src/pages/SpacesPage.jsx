import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { spaceService } from '../services/spaceService';
import { getThemeForCategory } from '../utils/theme';
import SpaceFilters from '../components/SpaceFilters';
import SpaceCard from '../components/SpaceCard';
import SpacesMap from '../components/SpacesMap';
import { formatCurrency } from '../utils/currency';
import { getSpaceCategoryLabel } from '../utils/constants';
import { isDateTodayOrLater } from '../utils/bookingDates';

export default function SpacesPage() {
  const [searchParams] = useSearchParams();
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cityOptions, setCityOptions] = useState([]);
  const [filterMetadata, setFilterMetadata] = useState(null);
  const [compareList, setCompareList] = useState([]);
  const [comparisonSpaces, setComparisonSpaces] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [viewMode, setViewMode] = useState('list');

  const [filters, setFilters] = useState({
    city: searchParams.get('city') || '',
    category: searchParams.get('category') || '',
    subType: '',
    date: isDateTodayOrLater(searchParams.get('date')) ? searchParams.get('date') : '',
    timeSlot: '',
    minCapacity: '',
    facilities: [],
  });

  useEffect(() => {
    setLoading(true);
    spaceService.getSpaces().then((data) => {
      setSpaces(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([spaceService.getCities(), spaceService.getFilterMetadata()])
      .then(([cities, metadata]) => {
        if (!active) return;
        setCityOptions(Array.isArray(cities) ? cities : []);
        setFilterMetadata(metadata || null);
      })
      .catch(() => { /* Existing filter controls remain available from local space data. */ });
    return () => { active = false; };
  }, []);

  const theme = getThemeForCategory(filters.category);

  const handleOpenComparison = async () => {
    setComparisonSpaces(compareList);
    setCompareOpen(true);
    try {
      const result = await spaceService.compareSpaces(compareList.map((space) => space.id));
      if (Array.isArray(result) && result.length > 0) setComparisonSpaces(result);
    } catch { /* The already selected cards remain the offline comparison source. */ }
  };

  const filteredSpaces = useMemo(() => {
    return spaces.filter((s) => {
      if (filters.category && s.category !== filters.category) return false;
      if (filters.subType && s.subType !== filters.subType) return false;
      if (filters.city && !s.city.toLowerCase().includes(filters.city.toLowerCase())) return false;
      if (filters.minCapacity && s.capacity < Number(filters.minCapacity)) return false;
      if (filters.facilities.length > 0) {
        const hasAll = filters.facilities.every((f) =>
          (s.amenities || []).some((a) => a.toLowerCase().includes(f.toLowerCase()))
        );
        if (!hasAll) return false;
      }
      return true;
    });
  }, [spaces, filters]);

  const handleReset = () => {
    setFilters({
      city: '',
      category: '',
      subType: '',
      date: '',
      timeSlot: '',
      minCapacity: '',
      facilities: [],
    });
  };

  const toggleCompare = (space) => {
    setCompareList((prev) => {
      if (prev.some((s) => s.id === space.id)) {
        return prev.filter((s) => s.id !== space.id);
      }
      if (prev.length >= 3) return prev;
      return [...prev, space];
    });
  };

  const canvasClass =
    filters.category === 'Function Hall'
      ? 'bg-festive-canvas'
      : filters.category === 'Co-Working'
      ? 'bg-coworking-canvas'
      : 'bg-all-canvas';

  return (
    <div
      className={canvasClass}
      style={{
        minHeight: 'calc(100vh - 60px)',
        padding: `1.5rem 1rem ${compareList.length > 0 ? '6.5rem' : '3rem'}`,
      }}
    >
      <div style={{ maxWidth: '1140px', margin: '0 auto' }}>
        {/* Editorial Venue Showcase Header Banner */}
        <div
          style={{
            borderRadius: '20px',
            padding: '2rem 1.75rem',
            marginBottom: '1.5rem',
            color: '#ffffff',
            background:
              filters.category === 'Function Hall'
                ? 'linear-gradient(135deg, #581c87 0%, #9d174d 55%, #d97706 100%)'
                : filters.category === 'Co-Working'
                ? 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #0f766e 100%)'
                : 'linear-gradient(135deg, #0f172a 0%, #334155 55%, #b45309 100%)',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.14)',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '0.28rem 0.75rem',
              borderRadius: '999px',
              backgroundColor: 'rgba(255, 255, 255, 0.16)',
              fontSize: '0.75rem',
              fontWeight: 700,
              marginBottom: '0.65rem',
            }}
          >
            {filters.category === 'Function Hall'
              ? '✨ CELEBRATIONS & GRAND EVENTS'
              : filters.category === 'Co-Working'
              ? '💼 ARCHITECTURAL WORKSPACES'
              : '🌟 WORKSPACES & CELEBRATION VENUES'}
          </span>
          <h1
            className={filters.category === 'Function Hall' ? 'font-festive' : ''}
            style={{ margin: '0 0 0.45rem', fontSize: 'clamp(1.5rem, 3.5vw, 2.2rem)', fontWeight: 700 }}
          >
            {filters.category === 'Function Hall'
              ? 'Curated Banquet Halls, Lawns & Celebration Venues'
              : filters.category === 'Co-Working'
              ? 'Focused Workspaces, Private Cabins & Team Suites'
              : 'Discover Inspiring Workspaces & Grand Celebration Venues'}
          </h1>
          <p style={{ margin: '0 0 1rem', color: 'rgba(255, 255, 255, 0.88)', fontSize: '0.95rem', maxWidth: '680px' }}>
            Showing {filteredSpaces.length} verified {filters.category ? getSpaceCategoryLabel(filters.category, true) : 'spaces & venues'} with transparent pricing.
          </p>
          {filters.category === 'Function Hall' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {[
                { label: 'Wedding Hall', value: 'Wedding Hall' },
                { label: 'Banquet Hall', value: 'Reception Hall' },
                { label: 'Birthday/Party Venue', value: 'Birthday/Party Venue' },
              ].map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilters({ ...filters, subType: value })}
                  style={{
                    padding: '0.35rem 0.8rem',
                    borderRadius: '999px',
                    border: '1px solid rgba(255,255,255,0.35)',
                    backgroundColor: filters.subType === value ? '#ffffff' : 'rgba(255,255,255,0.12)',
                    color: filters.subType === value ? '#831843' : '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <SpaceFilters filters={filters} onChange={setFilters} onReset={handleReset} theme={theme} spaces={spaces} cities={cityOptions} filterMetadata={filterMetadata} />

        {/* Active Removable Filter Chips */}
        {(filters.city || filters.category || filters.subType || filters.minCapacity) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem', alignItems: 'center' }}>
            {filters.city && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, city: '' })}
                style={{ padding: '0.3rem 0.7rem', borderRadius: '999px', border: `1px solid ${theme.cardBorder}`, backgroundColor: '#fff', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                City: {filters.city} ×
              </button>
            )}
            {filters.category && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, category: '', subType: '' })}
                style={{ padding: '0.3rem 0.7rem', borderRadius: '999px', border: `1px solid ${theme.cardBorder}`, backgroundColor: '#fff', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Category: {getSpaceCategoryLabel(filters.category)} ×
              </button>
            )}
            {filters.subType && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, subType: '' })}
                style={{ padding: '0.3rem 0.7rem', borderRadius: '999px', border: `1px solid ${theme.cardBorder}`, backgroundColor: '#fff', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Type: {filters.subType} ×
              </button>
            )}
            {filters.minCapacity && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, minCapacity: '' })}
                style={{ padding: '0.3rem 0.7rem', borderRadius: '999px', border: `1px solid ${theme.cardBorder}`, backgroundColor: '#fff', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Min Capacity: {filters.minCapacity} ×
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              style={{ background: 'none', border: 'none', color: theme.accentText, fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
            >
              Clear All
            </button>
          </div>
        )}

        <div className="spaces-view-toolbar" style={{ borderColor: theme.cardBorder, backgroundColor: theme.cardBg }}>
          <div className="spaces-view-copy" style={{ color: theme.headingColor }}>
            <strong>Explore spaces</strong>
            <span>{viewMode === 'list' ? 'Browse verified spaces and venues' : 'Explore available locations on the map'}</span>
          </div>
          <div className="spaces-view-toggle" role="group" aria-label="Space results view">
            <button type="button" aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')} className={viewMode === 'list' ? 'is-active' : ''}>☷ <span>List View</span></button>
            <button type="button" aria-pressed={viewMode === 'map'} onClick={() => setViewMode('map')} className={viewMode === 'map' ? 'is-active' : ''}>⌖ <span>Map View</span></button>
          </div>
        </div>

        {loading ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  border: '1px solid #E2E8F0',
                  overflow: 'hidden',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
                }}
              >
                <div style={{ height: '185px', backgroundColor: '#E2E8F0' }} />
                <div style={{ padding: '1rem', display: 'grid', gap: '0.6rem' }}>
                  <div style={{ height: '18px', width: '70%', borderRadius: '6px', backgroundColor: '#E2E8F0' }} />
                  <div style={{ height: '14px', width: '45%', borderRadius: '6px', backgroundColor: '#F1F5F9' }} />
                  <div style={{ height: '14px', width: '90%', borderRadius: '6px', backgroundColor: '#F1F5F9' }} />
                  <div style={{ height: '32px', width: '100%', borderRadius: '8px', backgroundColor: '#E2E8F0', marginTop: '0.35rem' }} />
                </div>
              </div>
            ))}
          </div>
        ) : filteredSpaces.length === 0 ? (
          <div
            style={{
              padding: '2.5rem',
              textAlign: 'center',
              backgroundColor: theme.cardBg,
              border: `1px solid ${theme.cardBorder}`,
              borderRadius: '12px',
            }}
          >
            <p style={{ margin: '0 0 0.75rem', color: theme.headingColor, fontWeight: 600 }}>
              No spaces match your current filters.
            </p>
            <button
              type="button"
              onClick={handleReset}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: theme.buttonBg,
                color: theme.buttonText,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Clear Filters
            </button>
          </div>
        ) : viewMode === 'map' ? (
          <SpacesMap spaces={filteredSpaces} theme={theme} />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {filteredSpaces.map((space) => (
              <SpaceCard
                key={space.id}
                space={space}
                isCompared={compareList.some((c) => c.id === space.id)}
                onToggleCompare={toggleCompare}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Compare Bar */}
      {compareList.length > 0 && (
        <div
          className="toast-animate"
          style={{
            position: 'fixed',
            bottom: '1.25rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 120,
            backgroundColor: '#0f172a',
            color: '#fff',
            padding: '0.75rem 1.25rem',
            borderRadius: '16px',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
            Compare ({compareList.length}/3):
          </span>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            {compareList.map((c) => (
              <img
                key={c.id}
                src={c.images?.[0]}
                alt={c.name}
                style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #475569' }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={handleOpenComparison}
            style={{ padding: '0.45rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
          >
            Compare Now
          </button>
          <button
            type="button"
            onClick={() => setCompareList([])}
            style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', border: '1px solid #475569', backgroundColor: 'transparent', color: '#cbd5e1', cursor: 'pointer' }}
          >
            Clear
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareOpen && (
        <div
          onClick={() => setCompareOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            className="modal-animate"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#fff',
              borderRadius: '18px',
              padding: '1.5rem',
              maxWidth: '920px',
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>Side-by-Side Comparison</h2>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '8px', padding: '0.4rem 0.75rem', cursor: 'pointer', fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${comparisonSpaces.length || compareList.length}, minmax(220px, 1fr))`, gap: '1rem', overflowX: 'auto' }}>
              {(comparisonSpaces.length ? comparisonSpaces : compareList).map((s) => (
                <div key={s.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem' }}>
                  <img
                    src={s.images?.[0] || '/images/default-space.svg'}
                    alt={s.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/images/default-space.svg';
                    }}
                    style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px', marginBottom: '0.6rem' }}
                  />
                  <h4 style={{ margin: '0 0 0.25rem' }}>{s.name}</h4>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '0.5rem' }}>{getSpaceCategoryLabel(s.category)} · {s.city}</div>
                  <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
                    <div><strong>Capacity:</strong> {s.capacity}</div>
                    <div><strong>Daily Rate:</strong> {formatCurrency(s.pricing?.daily || s.pricing?.monthly || 0)}</div>
                    <div><strong>Facilities:</strong> {(s.amenities || []).slice(0, 4).join(', ')}</div>
                    <div><strong>Add-ons:</strong> {s.optionalAddOns?.length || 0} available</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
