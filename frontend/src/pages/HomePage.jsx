import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { SPACE_CATEGORIES } from '../utils/constants';
import { spaceService } from '../services/spaceService';
import SpaceCard from '../components/SpaceCard';
import CityAutocomplete from '../components/CityAutocomplete';
import { formatCurrency } from '../utils/currency';
import { getTodayDateInputValue, PAST_DATE_ERROR } from '../utils/bookingDates';

const QUICK_PILLS = [
  { label: 'Hot Desks', category: 'Co-Working' },
  { label: 'Private Cabins', category: 'Co-Working' },
  { label: 'Boardrooms', category: 'Co-Working' },
  { label: 'Wedding Halls', category: 'Function Hall' },
  { label: 'Reception Lawns', category: 'Function Hall' },
  { label: 'Party Lounges', category: 'Function Hall' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const [allSpaces, setAllSpaces] = useState([]);
  const [featuredSpaces, setFeaturedSpaces] = useState([]);

  useEffect(() => {
    spaceService.getSpaces().then((data) => {
      setAllSpaces(data);
      const cw = data.filter((s) => s.category === SPACE_CATEGORIES.COWORKING).slice(0, 3);
      const fh = data.filter((s) => s.category === SPACE_CATEGORIES.FUNCTION_HALL).slice(0, 3);
      setFeaturedSpaces([...cw, ...fh]);
    });
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set('city', city.trim());
    if (category) params.set('category', category);
    if (date) params.set('date', date);
    navigate(`/spaces?${params.toString()}`);
  };

  return (
    <div style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Hero Section */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 45%, #fdf2f8 100%)',
          padding: '3.75rem 1.25rem 3.25rem',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        {/* Ambient Dual-Tone Radial Mesh Glow */}
        <div
          className="animate-float"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 15% 30%, rgba(56, 189, 248, 0.16), transparent 45%), radial-gradient(circle at 85% 25%, rgba(244, 63, 94, 0.14), transparent 45%)',
          }}
        />
        <div style={{ position: 'relative', maxWidth: '1060px', margin: '0 auto', textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '0.35rem 0.95rem',
              borderRadius: '999px',
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              border: '1px solid #e2e8f0',
              fontSize: '0.8rem',
              fontWeight: 700,
              color: '#0f172a',
              marginBottom: '1rem',
              boxShadow: '0 4px 12px rgba(15,23,42,0.05)',
            }}
          >
            ✦ 500+ Verified Workspaces &amp; Grand Venues Across India
          </span>

          <h1
            style={{
              fontSize: 'clamp(2rem, 4.5vw, 3.1rem)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              margin: '0 0 1rem',
              color: '#0f172a',
            }}
          >
            Focus in <span style={{ color: '#2563eb' }}>Minimal Workspaces</span>.
            <br />
            Celebrate in <span className="font-festive" style={{ color: '#db2777', fontStyle: 'italic' }}>Vibrant Venues</span>.
          </h1>

          <p style={{ color: '#475569', maxWidth: '620px', margin: '0 auto 2rem', fontSize: '1.05rem', lineHeight: 1.6 }}>
            Book architectural co-working desks and boardrooms, or reserve grand wedding halls and rooftop party venues — with transparent pricing.
          </p>

          {/* Floating Airbnb-Style Search Pill */}
          <form
            onSubmit={handleQuickSearch}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '0.65rem',
              backgroundColor: '#ffffff',
              padding: '0.65rem',
              borderRadius: '20px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.08)',
              maxWidth: '880px',
              margin: '0 auto 1.5rem',
              alignItems: 'center',
            }}
          >
            <CityAutocomplete
              value={city}
              onChange={setCity}
              spaces={allSpaces}
              placeholder="Search city (e.g. Hyderabad, Bengaluru)"
              inputStyle={{
                width: '100%',
                padding: '0.75rem 0.9rem',
                border: '1px solid transparent',
                borderRadius: '14px',
                backgroundColor: '#f8fafc',
                fontSize: '0.92rem',
              }}
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 0.9rem',
                border: '1px solid transparent',
                borderRadius: '14px',
                backgroundColor: '#f8fafc',
                fontSize: '0.92rem',
              }}
            >
              <option value="">All Categories</option>
              <option value={SPACE_CATEGORIES.COWORKING}>Co-Working Space</option>
              <option value={SPACE_CATEGORIES.FUNCTION_HALL}>Banquet Hall</option>
            </select>

            <input
              type="date"
              min={getTodayDateInputValue()}
              value={date}
              onInvalid={(e) => e.currentTarget.setCustomValidity(PAST_DATE_ERROR)}
              onChange={(e) => { e.currentTarget.setCustomValidity(''); setDate(e.target.value); }}
              style={{
                width: '100%',
                padding: '0.75rem 0.9rem',
                border: '1px solid transparent',
                borderRadius: '14px',
                backgroundColor: '#f8fafc',
                fontSize: '0.92rem',
              }}
            />

            <button
              type="submit"
              style={{
                padding: '0.8rem 1.5rem',
                borderRadius: '14px',
                border: 'none',
                background: 'linear-gradient(90deg, #2563eb 0%, #db2777 100%)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer',
              }}
            >
              Search Spaces
            </button>
          </form>

          {/* Popular Cities Quick-Select */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.85rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>Popular Cities:</span>
            {['Hyderabad', 'Bengaluru', 'Mumbai', 'Chennai'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                style={{
                  padding: '0.28rem 0.7rem',
                  borderRadius: '999px',
                  border: `1px solid ${city === c ? '#2563eb' : '#cbd5e1'}`,
                  backgroundColor: city === c ? '#eff6ff' : 'rgba(255,255,255,0.85)',
                  color: city === c ? '#1d4ed8' : '#334155',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                📍 {c}
              </button>
            ))}
          </div>

          {/* Quick Category Pills */}
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            {QUICK_PILLS.map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => navigate(`/spaces?category=${encodeURIComponent(pill.category)}`)}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '999px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '2.5rem 1.25rem' }}>
        {/* Two Distinct Split Showcase Cards */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '1.75rem',
            marginBottom: '3.5rem',
          }}
        >
          {/* Co-Working Card (Minimal Architectural Theme) */}
          <div
            className="hover-lift"
            onClick={() => navigate(`/spaces?category=${encodeURIComponent(SPACE_CATEGORIES.COWORKING)}`)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate(`/spaces?category=${encodeURIComponent(SPACE_CATEGORIES.COWORKING)}`)}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '20px',
              overflow: 'hidden',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ position: 'relative', height: '210px' }}>
              <img
                src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80"
                alt="Minimal Co-Working Space"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: '1rem',
                  left: '1rem',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255,255,255,0.92)',
                  color: '#0f172a',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                From {formatCurrency(150)}/hr
              </span>
            </div>
            <div style={{ padding: '1.65rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ margin: '0 0 0.5rem', color: '#0f172a', fontSize: '1.45rem', fontWeight: 700 }}>
                  Co-Working Spaces
                </h2>
                <p style={{ color: '#64748b', lineHeight: 1.55, margin: '0 0 1rem', fontSize: '0.94rem' }}>
                  Calm, architectural workspaces built for deep focus. Hourly, daily, weekly, or monthly plans.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.25rem' }}>
                  {['Hot Desks', 'Private Cabins', 'Meeting Rooms'].map((tag) => (
                    <span key={tag} style={{ padding: '0.25rem 0.65rem', borderRadius: '6px', backgroundColor: '#f1f5f9', color: '#334155', fontSize: '0.78rem', fontWeight: 600 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <span style={{ display: 'inline-block', padding: '0.7rem 1.25rem', borderRadius: '10px', backgroundColor: '#0f172a', color: '#ffffff', fontWeight: 600, fontSize: '0.9rem', textAlign: 'center' }}>
                Explore Co-Working →
              </span>
            </div>
          </div>

          {/* Banquet Hall Card (Vibrant Festive Theme) */}
          <div
            className="hover-lift"
            onClick={() => navigate(`/spaces?category=${encodeURIComponent(SPACE_CATEGORIES.FUNCTION_HALL)}`)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate(`/spaces?category=${encodeURIComponent(SPACE_CATEGORIES.FUNCTION_HALL)}`)}
            style={{
              background: 'linear-gradient(180deg, #fff7ed 0%, #fdf2f8 100%)',
              border: '2px solid #fbcfe8',
              borderRadius: '20px',
              overflow: 'hidden',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 12px 28px rgba(219, 39, 119, 0.08)',
            }}
          >
            <div style={{ position: 'relative', height: '210px' }}>
              <img
                src="https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80"
                alt="Vibrant Banquet Hall"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: '1rem',
                  left: '1rem',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '999px',
                  background: 'linear-gradient(90deg, #db2777 0%, #f59e0b 100%)',
                  color: '#ffffff',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                Up to 850 Guests
              </span>
            </div>
            <div style={{ padding: '1.65rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h2 className="font-festive" style={{ margin: '0 0 0.5rem', color: '#831843', fontSize: '1.6rem', fontWeight: 700 }}>
                  Banquet Halls &amp; Venues
                </h2>
                <p style={{ color: '#78350f', lineHeight: 1.55, margin: '0 0 1rem', fontSize: '0.94rem' }}>
                  Celebrate weddings, receptions, milestone birthdays, and corporate galas in unforgettable style.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.25rem' }}>
                  {['Weddings', 'Receptions', 'Birthdays', 'Gala Events'].map((tag) => (
                    <span key={tag} style={{ padding: '0.25rem 0.65rem', borderRadius: '6px', backgroundColor: '#fce7f3', color: '#be185d', fontSize: '0.78rem', fontWeight: 600 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <span style={{ display: 'inline-block', padding: '0.7rem 1.25rem', borderRadius: '10px', background: 'linear-gradient(90deg, #db2777 0%, #ea580c 100%)', color: '#ffffff', fontWeight: 700, fontSize: '0.9rem', textAlign: 'center' }}>
                Explore Banquet Halls →
              </span>
            </div>
          </div>
        </section>

        {/* Featured Spaces & Venues Grid */}
        <section style={{ marginBottom: '3.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#0f172a' }}>Featured Spaces &amp; Venues</h2>
              <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.92rem' }}>
                Handpicked minimal workspaces and vibrant celebration halls
              </p>
            </div>
            <Link to="/spaces" style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none', fontSize: '0.92rem' }}>
              View all spaces →
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.35rem' }}>
            {featuredSpaces.map((space) => (
              <SpaceCard key={space.id} space={space} />
            ))}
          </div>
        </section>

        {/* Trust Strip: Why Book on SpaceFlow */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '1rem',
            marginBottom: '2.5rem',
          }}
        >
          {[
            { icon: '⏱️', title: '5-Min Instant Slot Hold', desc: 'Lock your slot during checkout with zero double-bookings.' },
            { icon: '🧾', title: '100% Transparent GST Pricing', desc: 'Clear base rates, add-ons, and 18% GST upfront.' },
            { icon: '✅', title: 'Verified Workspaces & Halls', desc: 'Inspected amenities, capacity, and real photos.' },
            { icon: '🔄', title: 'Flexible Rescheduling', desc: 'Policy-backed cancellations and instant refund tracking.' },
          ].map((t) => (
            <div
              key={t.title}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '1.1rem',
              }}
            >
              <div style={{ fontSize: '1.35rem', marginBottom: '0.35rem' }}>{t.icon}</div>
              <div style={{ fontWeight: 700, fontSize: '0.94rem', color: '#0f172a', marginBottom: '0.2rem' }}>{t.title}</div>
              <div style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.45 }}>{t.desc}</div>
            </div>
          ))}
        </section>

        {/* How It Works (4-Step Visual Timeline) */}
        <section
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '20px',
            padding: '2.25rem 2rem',
          }}
        >
          <h2 style={{ margin: '0 0 1.75rem', textAlign: 'center', fontSize: '1.45rem', color: '#0f172a' }}>
            How SpaceFlow Works
          </h2>
          <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
            {[
              { step: '1', title: 'Discover', desc: 'Filter by city, category, capacity, and amenities.' },
              { step: '2', title: 'Compare', desc: 'View transparent base rates, included items, and add-ons.' },
              { step: '3', title: 'Hold & Book', desc: 'Recheck live availability with a 5-minute checkout hold.' },
              { step: '4', title: 'Check-In', desc: 'Get instant confirmation or approval updates & QR pass.' },
            ].map((item, idx) => (
              <div
                key={item.step}
                className="animate-fade-up"
                style={{
                  padding: '1.15rem',
                  borderRadius: '14px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  animationDelay: `${idx * 80}ms`,
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '999px',
                    background: 'linear-gradient(135deg, #2563eb 0%, #db2777 100%)',
                    color: '#fff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    marginBottom: '0.55rem',
                  }}
                >
                  {item.step}
                </div>
                <h3 style={{ margin: '0.25rem 0 0.35rem', fontSize: '1.05rem', color: '#0f172a' }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b', lineHeight: 1.5 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
