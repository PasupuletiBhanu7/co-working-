import { useState, useRef, useEffect, useMemo } from 'react';

export default function CityAutocomplete({
  value,
  onChange,
  spaces = [],
  cities = [],
  placeholder = 'Search city (e.g. Hyderabad, Bengaluru)',
  inputStyle = {},
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  // Derive unique cities & counts dynamically from spaces
  const cityOptions = useMemo(() => {
    const counts = {};
    spaces.forEach((s) => {
      if (s.city) {
        counts[s.city] = (counts[s.city] || 0) + 1;
      }
    });
    const derived = Object.entries(counts).map(([city, count]) => ({ city, count }));
    const merged = new Map(derived.map((item) => [item.city.toLowerCase(), item]));
    cities.forEach((item) => {
      const city = typeof item === 'string' ? item : item?.city || item?.name;
      if (!city) return;
      const key = city.toLowerCase();
      const previous = merged.get(key);
      merged.set(key, { city, count: Number(item?.count ?? item?.spaceCount ?? previous?.count ?? 0) });
    });
    return [...merged.values()];
  }, [spaces, cities]);

  const filtered = useMemo(() => {
    const q = (value || '').trim().toLowerCase();
    if (!q) return cityOptions;
    return cityOptions.filter((item) => item.city.toLowerCase().includes(q));
  }, [cityOptions, value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        style={inputStyle}
      />

      {open && filtered.length > 0 && (
        <div
          className="modal-animate"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 90,
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.12)',
            overflow: 'hidden',
            textAlign: 'left',
          }}
        >
          {filtered.map((item) => (
            <button
              key={item.city}
              type="button"
              onClick={() => {
                onChange(item.city);
                setOpen(false);
              }}
              style={{
                width: '100%',
                padding: '0.65rem 0.9rem',
                border: 'none',
                borderBottom: '1px solid #f1f5f9',
                backgroundColor: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                fontSize: '0.88rem',
                color: '#0f172a',
              }}
            >
              <span style={{ fontWeight: 600 }}>📍 {item.city}</span>
              <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                {item.count} {item.count === 1 ? 'space' : 'spaces'}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
