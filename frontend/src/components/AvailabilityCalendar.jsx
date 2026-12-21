import { useEffect, useState } from 'react';
import { spaceService } from '../services/spaceService';
import { getTodayDateInputValue } from '../utils/bookingDates';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_STYLES = {
  Available: {
    bg: '#ECFDF5',
    border: '#6EE7B7',
    text: '#065F46',
    dot: '#10B981',
    label: 'Available',
  },
  'Partially Booked': {
    bg: '#FFFBEB',
    border: '#FCD34D',
    text: '#92400E',
    dot: '#F59E0B',
    label: 'Partially Booked',
  },
  Booked: {
    bg: '#FEF2F2',
    border: '#FCA5A5',
    text: '#991B1B',
    dot: '#EF4444',
    label: 'Fully Booked',
  },
  'Muhurtham Peak': {
    bg: '#FEFCE8',
    border: '#FACC15',
    text: '#854D0E',
    dot: '#EAB308',
    label: 'Muhurtham / Peak',
  },
};

function getInitialMonth(selectedDate) {
  if (selectedDate && /^\d{4}-\d{2}/.test(selectedDate)) {
    return selectedDate.slice(0, 7);
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthTitle(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export default function AvailabilityCalendar({
  spaceId,
  selectedDate,
  onSelectDate,
  isOpen,
  onToggle,
  accentColor = '#2563EB',
}) {
  const [month, setMonth] = useState(() => getInitialMonth(selectedDate));
  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!spaceId) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    spaceService
      .getAvailabilityCalendar(spaceId, month)
      .then((res) => {
        if (!cancelled) {
          setCalendarData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load availability calendar.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [spaceId, month]);

  const [year, monthNum] = month.split('-').map(Number);
  const firstDayOfWeek = new Date(year, monthNum - 1, 1).getDay();
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const datesMap = calendarData?.dates || {};
  const today = getTodayDateInputValue();

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${month}-${String(day).padStart(2, '0')}`;
    cells.push({ day, dateKey, info: datesMap[dateKey] || { status: 'Available', isMuhurtham: false, occupiedSlots: [] } });
  }

  const selectedInfo = selectedDate ? datesMap[selectedDate] : null;

  return (
    <section
      className="space-accordion-card"
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        padding: '0.9rem',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
      }}
    >
      <button
        type="button"
        className="space-accordion-trigger"
        aria-expanded={isOpen}
        aria-controls="availability-calendar-content"
        onClick={onToggle}
      >
        <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0F172A' }}>
          Live Venue Availability Calendar
        </h3>
        <span className={`space-accordion-chevron${isOpen ? ' is-expanded' : ''}`} aria-hidden="true">⌄</span>
      </button>

      <div id="availability-calendar-content" className={`space-accordion-content${isOpen ? ' is-expanded' : ''}`}>
        <div className="space-accordion-content-inner">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#64748B' }}>
            Click an available or partially booked date to sync with your booking form.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setMonth((prev) => shiftMonth(prev, -1))}
            style={{
              padding: '0.4rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#F8FAFC',
              color: '#0F172A',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            &lt; Prev
          </button>
          <span
            style={{
              minWidth: '135px',
              textAlign: 'center',
              fontWeight: 700,
              fontSize: '0.92rem',
              color: '#0F172A',
            }}
          >
            {formatMonthTitle(month)}
          </span>
          <button
            type="button"
            onClick={() => setMonth((prev) => shiftMonth(prev, 1))}
            style={{
              padding: '0.4rem 0.75rem',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#F8FAFC',
              color: '#0F172A',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Next &gt;
          </button>
        </div>
      </div>

      {/* Legend */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.85rem',
          marginBottom: '0.9rem',
          padding: '0.55rem 0.75rem',
          backgroundColor: '#F8FAFC',
          borderRadius: '10px',
          fontSize: '0.78rem',
          color: '#334155',
        }}
      >
        {Object.entries(STATUS_STYLES).map(([key, cfg]) => (
          <span key={key} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: cfg.dot,
                display: 'inline-block',
              }}
            />
            {key === 'Muhurtham Peak' ? '★ Muhurtham / Peak Date' : cfg.label}
          </span>
        ))}
      </div>

      {error && (
        <div
          style={{
            padding: '0.75rem',
            borderRadius: '10px',
            backgroundColor: '#FEF2F2',
            color: '#991B1B',
            fontSize: '0.85rem',
            marginBottom: '0.75rem',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', fontSize: '0.9rem' }}>
          Loading availability for {formatMonthTitle(month)}...
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              gap: '0.4rem',
              marginBottom: '0.4rem',
            }}
          >
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                style={{
                  textAlign: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#64748B',
                  padding: '0.25rem 0',
                }}
              >
                {wd}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              gap: '0.4rem',
            }}
          >
            {cells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} style={{ minHeight: '54px' }} />;
              }

              const { day, dateKey, info } = cell;
              const styleCfg = STATUS_STYLES[info.status] || STATUS_STYLES.Available;
              const isBooked = info.status === 'Booked';
              const isPast = dateKey < today;
              const isDisabled = isBooked || isPast;
              const isSelected = selectedDate === dateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onSelectDate && onSelectDate(dateKey, info)}
                  title={`${dateKey}: ${info.status}${
                    info.occupiedSlots?.length
                      ? ` (${info.occupiedSlots.map((s) => s.timeSlot).join(', ')})`
                      : ''
                  }`}
                  style={{
                    position: 'relative',
                    minHeight: '54px',
                    padding: '0.35rem',
                    borderRadius: '10px',
                    border: isSelected ? `2px solid ${accentColor}` : `1px solid ${styleCfg.border}`,
                    backgroundColor: styleCfg.bg,
                    color: styleCfg.text,
                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                    opacity: isDisabled ? 0.55 : 1,
                    ...(isPast ? { backgroundColor: '#F1F5F9', borderColor: '#CBD5E1', color: '#94A3B8' } : {}),
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.15rem',
                    boxShadow: isSelected ? `0 0 0 2px ${accentColor}33` : 'none',
                    transition: 'transform 0.12s ease',
                  }}
                >
                  {info.isMuhurtham && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '3px',
                        right: '5px',
                        fontSize: '0.72rem',
                        color: '#CA8A04',
                        lineHeight: 1,
                      }}
                    >
                      ★
                    </span>
                  )}
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{day}</span>
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '999px',
                      backgroundColor: styleCfg.dot,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </>
      )}

      {selectedDate && selectedInfo && (
        <div
          style={{
            marginTop: '0.9rem',
            padding: '0.7rem 0.9rem',
            borderRadius: '10px',
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            fontSize: '0.84rem',
            color: '#334155',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <span>
            <strong>Selected Date:</strong> {selectedDate} —{' '}
            <span style={{ fontWeight: 700, color: (STATUS_STYLES[selectedInfo.status] || STATUS_STYLES.Available).text }}>
              {selectedInfo.status}
            </span>
          </span>
          {selectedInfo.occupiedSlots?.length > 0 && (
            <span style={{ color: '#64748B', fontSize: '0.8rem' }}>
              Occupied: {selectedInfo.occupiedSlots.map((s) => `${s.timeSlot} (${s.status})`).join(' · ')}
            </span>
          )}
        </div>
      )}
        </div>
      </div>
    </section>
  );
}
