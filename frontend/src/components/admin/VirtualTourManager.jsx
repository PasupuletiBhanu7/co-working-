import { useRef, useState } from 'react';
import { spaceService } from '../../services/spaceService';
import { getPublicAssetUrl } from '../../services/apiClient';

const AREA_NAMES = {
  'Co-Working': ['Reception', 'Open Workspace', 'Private Cabins', 'Meeting Rooms', 'Lounge'],
  'Function Hall': ['Main Hall', 'Wedding Stage', 'Dining Area', 'Entrance', 'Outdoor Lawn'],
};

function getSavedAreas(space) {
  const details = space.category === 'Function Hall' ? space.functionHallDetails : space.coworkingDetails;
  const areas = details?.virtualTourAreas ?? space.virtualTourAreas ?? [];
  return Array.isArray(areas) ? areas : [];
}

export default function VirtualTourManager({ space, onClose, onUpdated }) {
  const [busyArea, setBusyArea] = useState('');
  const [error, setError] = useState('');
  const [confirmedEquirectangular, setConfirmedEquirectangular] = useState(false);
  const fileInputs = useRef({});
  const savedAreas = getSavedAreas(space);
  const areaNames = AREA_NAMES[space.category] || [];

  const updateArea = async (areaName, file) => {
    setError('');
    if (!file) return;
    if (!confirmedEquirectangular) {
      setError('Confirm that the selected file is a genuine full 360° equirectangular panorama.');
      return;
    }

    setBusyArea(areaName);
    try {
      if (typeof createImageBitmap === 'function') {
        const bitmap = await createImageBitmap(file);
        const isTwoToOne = bitmap.width === bitmap.height * 2;
        bitmap.close();
        if (!isTwoToOne) {
          setError(`${areaName}: choose a genuine 2:1 equirectangular panorama.`);
          return;
        }
      }

      const updated = await spaceService.uploadVirtualTourArea(space.id, areaName, file);
      onUpdated(updated, `Saved the ${areaName} panorama for ${space.name}.`);
    } catch (uploadError) {
      setError(uploadError.message || `Unable to save the ${areaName} panorama.`);
    } finally {
      setBusyArea('');
    }
  };

  const removeArea = async (areaName) => {
    if (!window.confirm(`Remove the ${areaName} panorama from ${space.name}?`)) return;
    setError('');
    setBusyArea(areaName);
    try {
      const updated = await spaceService.deleteVirtualTourArea(space.id, areaName);
      onUpdated(updated, `Removed the ${areaName} panorama from ${space.name}.`);
    } catch (removeError) {
      setError(removeError.message || `Unable to remove the ${areaName} panorama.`);
    } finally {
      setBusyArea('');
    }
  };

  return (
    <div className="virtual-tour-admin-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busyArea) onClose();
    }}>
      <section className="virtual-tour-admin-dialog" role="dialog" aria-modal="true" aria-labelledby="virtual-tour-admin-title">
        <header className="virtual-tour-admin-header">
          <div>
            <span className="virtual-tour-eyebrow">VENUE MEDIA</span>
            <h2 id="virtual-tour-admin-title">Manage 360° Tour</h2>
            <p>{space.name} · {space.category === 'Function Hall' ? 'Banquet Hall' : 'Co-Working Space'}</p>
          </div>
          <button type="button" className="virtual-tour-close" onClick={onClose} disabled={Boolean(busyArea)} aria-label="Close tour manager">
            &times;
          </button>
        </header>

        <div className="virtual-tour-admin-content">
          <p className="virtual-tour-admin-guidance">
            Upload a genuine equirectangular panorama in JPEG or PNG format. Images must have an exact 2:1 aspect ratio; gallery photos are never used as tour images.
          </p>
          <label className="virtual-tour-admin-confirm">
            <input
              type="checkbox"
              checked={confirmedEquirectangular}
              onChange={(event) => setConfirmedEquirectangular(event.currentTarget.checked)}
            />
            I confirm each upload is a full 360° equirectangular panorama, not a regular venue photo.
          </label>
          {error && <p className="virtual-tour-admin-error" role="alert">{error}</p>}
          <div className="virtual-tour-admin-areas">
            {areaNames.map((areaName) => {
              const savedArea = savedAreas.find((area) => area.name === areaName && area.projection === 'equirectangular');
              const isBusy = busyArea === areaName;
              return (
                <article key={areaName} className="virtual-tour-admin-area">
                  <div className="virtual-tour-admin-area-preview">
                    {savedArea ? (
                      <img src={getPublicAssetUrl(savedArea.panorama)} alt={`${areaName} panorama thumbnail`} />
                    ) : (
                      <span aria-hidden="true">360°</span>
                    )}
                  </div>
                  <div className="virtual-tour-admin-area-details">
                    <strong>{areaName}</strong>
                    <span>{savedArea ? 'Panorama uploaded' : 'No panorama uploaded'}</span>
                  </div>
                  <input
                    ref={(node) => { fileInputs.current[areaName] = node; }}
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    aria-label={`Upload 2:1 panorama for ${areaName}`}
                    disabled={Boolean(busyArea) || !confirmedEquirectangular}
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = '';
                      updateArea(areaName, file);
                    }}
                  />
                  <div className="virtual-tour-admin-actions">
                    <button
                      type="button"
                      onClick={() => fileInputs.current[areaName]?.click()}
                      disabled={Boolean(busyArea) || !confirmedEquirectangular}
                    >
                      {isBusy ? 'Saving…' : savedArea ? 'Replace' : 'Upload'}
                    </button>
                    {savedArea && (
                      <button
                        type="button"
                        className="virtual-tour-admin-remove"
                        onClick={() => removeArea(areaName)}
                        disabled={Boolean(busyArea)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
