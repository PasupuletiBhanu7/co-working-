import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.Default.css';
import '../styles/spaces-map.css';
import { formatCurrency } from '../utils/currency';
import VenueDirectionsButton from './VenueDirectionsButton';

const validCoordinates = (space) => {
  const rawLat = space.latitude ?? space.lat;
  const rawLng = space.longitude ?? space.lng ?? space.lon;
  if (rawLat === '' || rawLat === null || rawLat === undefined || rawLng === '' || rawLng === null || rawLng === undefined) return null;
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ? [lat, lng]
    : null;
};

const markerIcon = L.divIcon({
  className: 'space-map-marker-wrap',
  html: '<span class="space-map-marker"><span></span></span>',
  iconSize: [32, 40],
  iconAnchor: [16, 38],
  popupAnchor: [0, -34],
});

function FitMarkers({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [36, 36], maxZoom: 14 });
    else if (points.length === 1) map.setView(points[0], 13);
  }, [map, points]);
  return null;
}

function priceLabel(space) {
  const price = space.pricing || {};
  const amount = price.hourly || price.daily || price.weekly || price.monthly || price.packages?.[0]?.price;
  const unit = price.hourly ? '/hr' : price.daily ? '/day' : price.weekly ? '/wk' : price.monthly ? '/mo' : '';
  return amount ? `${formatCurrency(amount)}${unit}` : 'Contact for pricing';
}

export default function SpacesMap({ spaces, theme }) {
  const mappedSpaces = useMemo(() => spaces.map((space) => ({ space, point: validCoordinates(space) })).filter(({ point }) => point), [spaces]);
  const unlocatedSpaces = useMemo(() => spaces.filter((space) => !validCoordinates(space)), [spaces]);
  const points = useMemo(() => mappedSpaces.map(({ point }) => point), [mappedSpaces]);
  const center = points[0] || [20.5937, 78.9629];

  return (
    <section className="spaces-map-shell" style={{ borderColor: theme.cardBorder, backgroundColor: theme.cardBg }} aria-label="Map of available spaces">
      {mappedSpaces.length === 0 ? (
        <div className="spaces-map-empty" style={{ color: theme.headingColor }}>
          <span className="spaces-map-empty-icon" aria-hidden="true">⌖</span>
          <h2>{spaces.length ? 'Location coordinates unavailable' : 'No spaces match your filters'}</h2>
          <p>{spaces.length ? 'These matching spaces are listed below while their locations are being verified.' : 'Try adjusting your filters to see available spaces.'}</p>
        </div>
      ) : (
        <>
          <div className="spaces-map-heading" style={{ color: theme.headingColor }}>
            <div><strong>{mappedSpaces.length} of {spaces.length} spaces on map</strong><span>Matching your active filters</span></div>
            <span className="spaces-map-attribution-label">OpenStreetMap</span>
          </div>
          <MapContainer center={center} zoom={points.length === 1 ? 13 : 5} scrollWheelZoom className="spaces-leaflet-map">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <FitMarkers points={points} />
            <MarkerClusterGroup chunkedLoading showCoverageOnHover={false} spiderfyOnMaxZoom>
              {mappedSpaces.map(({ space, point }) => (
                <Marker key={space.id} position={point} icon={markerIcon}>
                  <Popup className="space-map-popup">
                    <article className="space-map-popup-card">
                      <img src={space.image_url || space.imageUrl || space.images?.[0] || '/images/default-space.svg'} alt={space.name} onError={(event) => { event.currentTarget.src = '/images/default-space.svg'; }} />
                      <div className="space-map-popup-content">
                        <h3>{space.name}</h3>
                        <p className="space-map-location">{space.address || space.city}</p>
                        <div className="space-map-meta"><strong>{priceLabel(space)}</strong><span>★ {space.rating || '—'}</span></div>
                        <Link to={`/spaces/${space.id}`} className="space-map-details" style={{ background: theme.buttonBg, color: theme.buttonText }}>View Details</Link>
                        <VenueDirectionsButton space={space} theme={theme} compact />
                      </div>
                    </article>
                  </Popup>
                </Marker>
              ))}
            </MarkerClusterGroup>
          </MapContainer>
        </>
      )}
      {unlocatedSpaces.length > 0 && (
        <div className="spaces-map-unlocated" style={{ color: theme.headingColor }}>
          <h3>Spaces without verified coordinates <span>{unlocatedSpaces.length}</span></h3>
          <div className="spaces-map-unlocated-list">
            {unlocatedSpaces.map((space) => <Link key={space.id} to={`/spaces/${space.id}`} style={{ borderColor: theme.cardBorder, color: theme.headingColor }}><span><strong>{space.name}</strong><small>{space.address || space.city || 'Location not provided'}</small></span><b>View details →</b></Link>)}
          </div>
        </div>
      )}
    </section>
  );
}
