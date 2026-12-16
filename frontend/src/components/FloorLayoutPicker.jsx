import { SPACE_CATEGORIES } from '../utils/constants';

const COWORKING_ZONES = [
  {
    id: 'Window Hot Desks',
    label: 'Window Hot Desks',
    seats: 24,
    availableSeats: 16,
    rate: 499,
    rateUnit: '/seat/day',
    status: 'Available',
    x: 20,
    y: 20,
    w: 250,
    h: 110,
    description: 'Natural daylight desks with dual-monitor power & ergonomic chairs.',
  },
  {
    id: 'Quiet Focus Pods',
    label: 'Quiet Focus Pods',
    seats: 12,
    availableSeats: 7,
    rate: 699,
    rateUnit: '/pod/day',
    status: 'Available',
    x: 290,
    y: 20,
    w: 170,
    h: 110,
    description: 'Acoustic-treated solo pods for deep work and calls.',
  },
  {
    id: 'Team Collaboration Bay',
    label: 'Team Collaboration Bay',
    seats: 18,
    availableSeats: 12,
    rate: 599,
    rateUnit: '/seat/day',
    status: 'Available',
    x: 480,
    y: 20,
    w: 200,
    h: 110,
    description: 'Open cluster tables with whiteboards and fast-share screens.',
  },
  {
    id: 'Private Glass Cabin',
    label: 'Private Glass Cabin',
    seats: 8,
    availableSeats: 0,
    rate: 4500,
    rateUnit: '/cabin/day',
    status: 'Occupied',
    x: 20,
    y: 150,
    w: 310,
    h: 120,
    description: 'Soundproofed 8-seater glass cabin with smart lock access.',
  },
  {
    id: 'Conference Room',
    label: 'Conference Room',
    seats: 14,
    availableSeats: 14,
    rate: 1800,
    rateUnit: '/hour',
    status: 'Available',
    x: 350,
    y: 150,
    w: 330,
    h: 120,
    description: '4K video-conferencing boardroom with wireless casting.',
  },
];

const FUNCTION_HALL_ZONES = [
  {
    id: 'Main Mandapam / Stage',
    label: 'Main Mandapam / Stage',
    capacity: 'Ceremonial Stage (40×24 ft)',
    detail: 'Elevated floral-ready stage with truss lighting & bridal green room',
    x: 180,
    y: 18,
    w: 340,
    h: 72,
  },
  {
    id: 'VIP Front Seating',
    label: 'VIP Front Seating',
    capacity: '120 Guests',
    detail: 'Plush sofa & cushioned front-row family seating',
    x: 140,
    y: 105,
    w: 420,
    h: 65,
  },
  {
    id: 'General Banquet Dining Hall',
    label: 'General Banquet Dining Hall',
    capacity: '450 Guests',
    detail: 'Air-conditioned round-table & buffet service hall',
    x: 20,
    y: 185,
    w: 330,
    h: 105,
  },
  {
    id: 'Lawn / Outdoor Courtyard',
    label: 'Lawn / Outdoor Courtyard',
    capacity: '300 Guests',
    detail: 'Open-air landscaped lawn for sangeet, pheras, or cocktail reception',
    x: 370,
    y: 185,
    w: 310,
    h: 105,
  },
  {
    id: 'Valet Parking Capacity',
    label: 'Valet Parking Capacity',
    capacity: '180 Cars + 250 Two-Wheelers',
    detail: 'Dedicated EV-ready valet bay with uniformed attendants',
    x: 20,
    y: 305,
    w: 660,
    h: 48,
  },
];

export default function FloorLayoutPicker({
  space,
  selectedZone,
  onSelectZone,
  selectedHallZones = [],
  onToggleHallZone,
  occupiedZones = [],
  accentColor = '#2563EB',
}) {
  const isCoworking = space?.category === SPACE_CATEGORIES.COWORKING;

  if (isCoworking) {
    const activeZone = COWORKING_ZONES.find((z) => z.id === selectedZone) || COWORKING_ZONES[0];

    return (
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '16px',
          padding: '1.25rem',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0F172A' }}>
              Interactive Co-Working Floor &amp; Desk Layout
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#64748B' }}>
              Click any available zone to inspect seat count, per-seat rate, and select it for booking.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.78rem', fontWeight: 600 }}>
            <span style={{ color: '#065F46' }}>● Available</span>
            <span style={{ color: '#991B1B' }}>● Occupied</span>
            <span style={{ color: accentColor }}>● Selected</span>
          </div>
        </div>

        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg
            viewBox="0 0 700 290"
            style={{
              width: '100%',
              minWidth: '520px',
              height: 'auto',
              backgroundColor: '#F8FAFC',
              borderRadius: '12px',
              border: '1px solid #CBD5E1',
            }}
          >
            {COWORKING_ZONES.map((zone) => {
              const isOccupied = zone.status === 'Occupied' || occupiedZones.includes(zone.id);
              const isSelected = selectedZone === zone.id;
              const fill = isOccupied ? '#FEE2E2' : isSelected ? '#DBEAFE' : '#ECFDF5';
              const stroke = isOccupied ? '#EF4444' : isSelected ? accentColor : '#10B981';

              return (
                <g
                  key={zone.id}
                  onClick={() => {
                    if (!isOccupied && onSelectZone) {
                      onSelectZone(zone.id, zone);
                    }
                  }}
                  style={{ cursor: isOccupied ? 'not-allowed' : 'pointer' }}
                >
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.w}
                    height={zone.h}
                    rx={10}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? 3 : 1.5}
                  />
                  <text
                    x={zone.x + 14}
                    y={zone.y + 28}
                    fontSize="13"
                    fontWeight="700"
                    fill="#0F172A"
                  >
                    {zone.label}
                  </text>
                  <text
                    x={zone.x + 14}
                    y={zone.y + 50}
                    fontSize="11.5"
                    fill="#334155"
                  >
                    {isOccupied
                      ? `Occupied (${zone.seats} seats)`
                      : `${zone.availableSeats}/${zone.seats} seats available`}
                  </text>
                  <text
                    x={zone.x + 14}
                    y={zone.y + 72}
                    fontSize="12"
                    fontWeight="700"
                    fill={isOccupied ? '#991B1B' : accentColor}
                  >
                    ₹{zone.rate.toLocaleString('en-IN')} {zone.rateUnit}
                  </text>
                  <rect
                    x={zone.x + 14}
                    y={zone.y + 84}
                    width={76}
                    height={18}
                    rx={9}
                    fill={isOccupied ? '#FCA5A5' : isSelected ? accentColor : '#10B981'}
                  />
                  <text
                    x={zone.x + 52}
                    y={zone.y + 97}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {isOccupied ? 'OCCUPIED' : isSelected ? 'SELECTED' : 'AVAILABLE'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {activeZone && (
          <div
            style={{
              marginTop: '0.9rem',
              padding: '0.75rem 0.95rem',
              borderRadius: '10px',
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
              fontSize: '0.85rem',
            }}
          >
            <div>
              <strong style={{ color: '#0F172A' }}>{activeZone.label}:</strong>{' '}
              <span style={{ color: '#475569' }}>{activeZone.description}</span>
            </div>
            <span style={{ fontWeight: 700, color: accentColor }}>
              ₹{activeZone.rate.toLocaleString('en-IN')} {activeZone.rateUnit}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Function Hall Layout
  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        padding: '1.25rem',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0F172A' }}>
            Interactive Function Hall Floor &amp; Zone Layout
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#64748B' }}>
            Toggle preferred venue zones to include them in your event setup summary.
          </p>
        </div>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: accentColor }}>
          {selectedHallZones.length} zone{selectedHallZones.length === 1 ? '' : 's'} selected
        </span>
      </div>

      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox="0 0 700 370"
          style={{
            width: '100%',
            minWidth: '520px',
            height: 'auto',
            backgroundColor: '#FFFBEB',
            borderRadius: '12px',
            border: '1px solid #FDE68A',
          }}
        >
          {FUNCTION_HALL_ZONES.map((zone) => {
            const isSelected = selectedHallZones.includes(zone.id);
            const fill = isSelected ? '#FEF3C7' : '#FFFFFF';
            const stroke = isSelected ? accentColor : '#D97706';

            return (
              <g
                key={zone.id}
                onClick={() => onToggleHallZone && onToggleHallZone(zone.id)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.w}
                  height={zone.h}
                  rx={10}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 3 : 1.5}
                />
                <text
                  x={zone.x + 14}
                  y={zone.y + 24}
                  fontSize="13"
                  fontWeight="700"
                  fill="#0F172A"
                >
                  {isSelected ? '✓ ' : ''}{zone.label}
                </text>
                <text
                  x={zone.x + 14}
                  y={zone.y + 42}
                  fontSize="11.5"
                  fontWeight="600"
                  fill="#B45309"
                >
                  {zone.capacity}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedHallZones.length > 0 && (
        <div
          style={{
            marginTop: '0.9rem',
            padding: '0.75rem 0.95rem',
            borderRadius: '10px',
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            fontSize: '0.84rem',
            color: '#334155',
          }}
        >
          <strong>Selected Venue Zones:</strong> {selectedHallZones.join(' · ')}
        </div>
      )}
    </div>
  );
}
