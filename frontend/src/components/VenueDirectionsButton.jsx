import { useState } from 'react';

function getDestination(space) {
  const rawLatitude = space?.latitude ?? space?.lat;
  const rawLongitude = space?.longitude ?? space?.lng ?? space?.lon;
  const latitude = Number(rawLatitude);
  const longitude = Number(rawLongitude);
  const hasCoordinates = rawLatitude !== undefined && rawLatitude !== null && String(rawLatitude).trim() !== ''
    && rawLongitude !== undefined && rawLongitude !== null && String(rawLongitude).trim() !== ''
    && Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;

  if (hasCoordinates) return `${latitude},${longitude}`;
  return [space?.address, space?.city].filter((value) => typeof value === 'string' && value.trim()).join(', ');
}

function buildDirectionsUrl(space, origin, travelMode) {
  const destination = getDestination(space);
  if (!destination) return null;

  const params = new URLSearchParams({
    api: '1',
    origin,
    destination,
    travelmode: travelMode,
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function openGoogleMaps(url) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

export default function VenueDirectionsButton({ space, theme, compact = false }) {
  const [travelMode, setTravelMode] = useState('driving');
  const [manualOrigin, setManualOrigin] = useState('');
  const [needsManualOrigin, setNeedsManualOrigin] = useState(false);
  const [message, setMessage] = useState('');

  const getDirectionsFromCurrentLocation = () => {
    setMessage('');
    const destination = getDestination(space);
    if (!destination) {
      setNeedsManualOrigin(true);
      setMessage('This venue has no address or coordinates available.');
      return;
    }

    if (!navigator.geolocation) {
      setNeedsManualOrigin(true);
      setMessage('Location access is unavailable. Enter a starting location.');
      return;
    }

    setMessage('Requesting your current location…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const latitude = Number(coords.latitude);
        const longitude = Number(coords.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
            || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          setNeedsManualOrigin(true);
          setMessage('Your current location is unavailable. Enter a starting location.');
          return;
        }

        const url = buildDirectionsUrl(space, `${latitude},${longitude}`, travelMode);
        if (!url) {
          setNeedsManualOrigin(true);
          setMessage('This venue has no address or coordinates available.');
          return;
        }

        openGoogleMaps(url);
        setMessage('');
      },
      (error) => {
        setNeedsManualOrigin(true);
        if (error.code === error.PERMISSION_DENIED) {
          setMessage('Location permission was denied. Enter a starting location to continue.');
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setMessage('Your location is unavailable. Enter a starting location to continue.');
        } else if (error.code === error.TIMEOUT) {
          setMessage('Location detection timed out. Enter a starting location to continue.');
        } else {
          setMessage('Unable to detect your location. Enter a starting location to continue.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  const submitManualOrigin = (event) => {
    event.preventDefault();
    const origin = manualOrigin.trim();
    if (!origin) {
      setMessage('Enter a starting location to get directions.');
      return;
    }

    const url = buildDirectionsUrl(space, origin, travelMode);
    if (!url) {
      setMessage('This venue has no address or coordinates available.');
      return;
    }

    openGoogleMaps(url);
    setMessage('');
  };

  return (
    <div
      className={`venue-directions${compact ? ' venue-directions-compact' : ''}`}
      onClick={(event) => event.stopPropagation()}
    >
      <label className="venue-directions-mode">
        <span>Travel mode</span>
        <select value={travelMode} onChange={(event) => setTravelMode(event.target.value)}>
          <option value="driving">Driving</option>
          <option value="walking">Walking</option>
        </select>
      </label>
      <button
        type="button"
        className="venue-directions-button"
        onClick={getDirectionsFromCurrentLocation}
        style={theme ? { backgroundColor: theme.buttonBg, color: theme.buttonText } : undefined}
      >
        Get Directions
      </button>
      {needsManualOrigin && (
        <form className="venue-directions-manual" onSubmit={submitManualOrigin}>
          <label htmlFor={`directions-origin-${space?.id || 'venue'}`}>Starting location</label>
          <input
            id={`directions-origin-${space?.id || 'venue'}`}
            type="text"
            value={manualOrigin}
            onChange={(event) => setManualOrigin(event.target.value)}
            placeholder="Enter an address or place"
            required
          />
          <button
            type="submit"
            className="venue-directions-button"
            style={theme ? { backgroundColor: theme.buttonBg, color: theme.buttonText } : undefined}
          >
            Route from this location
          </button>
        </form>
      )}
      {message && <p className="venue-directions-message" role="status">{message}</p>}
    </div>
  );
}
