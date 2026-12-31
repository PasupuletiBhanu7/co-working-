import { useEffect, useMemo, useRef, useState } from 'react';
import 'pannellum';
import 'pannellum/build/pannellum.css';
import '../styles/virtual-tour.css';
import { getPublicAssetUrl } from '../services/apiClient';
import { DEFAULT_VIRTUAL_TOURS } from '../data/virtualTourDemos';

function getTourAreas(space) {
  const details = space.category === 'Function Hall' ? space.functionHallDetails : space.coworkingDetails;
  const savedAreas = details?.virtualTourAreas ?? space.virtualTourAreas ?? [];

  if (!Array.isArray(savedAreas)) return DEFAULT_VIRTUAL_TOURS[space.category] ?? [];

  const areas = savedAreas
    .filter((area) => area
      && typeof area.name === 'string'
      && area.name.trim()
      && typeof area.panorama === 'string'
      && area.panorama.trim()
      && area.projection === 'equirectangular')
    .map((area, index) => ({
      id: `tour-area-${index}`,
      name: area.name.trim(),
      panorama: area.panorama.trim(),
      isDemo: false,
    }));

  return areas.length > 0 ? areas : DEFAULT_VIRTUAL_TOURS[space.category] ?? [];
}

function getPanoramaUrl(area) {
  return area.isDemo ? area.panorama : getPublicAssetUrl(area.panorama);
}

export default function VirtualTour({ space, theme }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeArea, setActiveArea] = useState(0);
  const [viewerError, setViewerError] = useState('');
  const viewerContainer = useRef(null);
  const viewer = useRef(null);
  const closeButton = useRef(null);
  const areas = useMemo(() => getTourAreas(space), [space]);
  const supportsVirtualTour = space.category === 'Co-Working' || space.category === 'Function Hall';

  useEffect(() => {
    if (!isOpen || areas.length === 0 || !viewerContainer.current) return undefined;

    try {
      if (!window.pannellum?.viewer) {
        throw new Error('The virtual tour viewer could not be initialized.');
      }

      const scenes = Object.fromEntries(areas.map((area) => [
        area.id,
        {
          type: 'equirectangular',
          panorama: getPanoramaUrl(area),
        },
      ]));
      viewer.current = window.pannellum.viewer(viewerContainer.current, {
        default: {
          firstScene: areas[activeArea].id,
          autoLoad: true,
          showControls: true,
          showZoomCtrl: true,
          showFullscreenCtrl: true,
          mouseZoom: true,
          sceneFadeDuration: 300,
        },
        scenes,
      });
      viewer.current.on('error', (error) => {
        setViewerError(typeof error === 'string' ? error : 'The panorama could not be loaded.');
      });

      return () => {
        viewer.current?.destroy();
        viewer.current = null;
      };
    } catch (error) {
      const errorMessage = error.message || 'The virtual tour could not be loaded.';
      const timerId = window.setTimeout(() => setViewerError(errorMessage), 0);
      return () => window.clearTimeout(timerId);
    }
  }, [activeArea, areas, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    closeButton.current?.focus();

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const closeTour = () => {
    setIsOpen(false);
    setViewerError('');
  };

  if (!supportsVirtualTour) return null;

  return (
    <>
      <section className="virtual-tour-section" style={{ borderColor: theme.cardBorder, backgroundColor: theme.cardBg }}>
        <div className="virtual-tour-section-copy">
          <span
            className="virtual-tour-section-mark"
            aria-hidden="true"
            style={{ color: theme.accentText, backgroundColor: theme.accentSoft }}
          >
            360°
          </span>
          <div>
            <h2 style={{ color: theme.headingColor }}>360° Virtual Tour</h2>
            <p>{areas[0]?.isDemo
              ? 'Representative scenes for this space type; uploaded listing panoramas take priority.'
              : 'Explore this venue’s spaces with an immersive panorama.'}</p>
          </div>
        </div>
        <button
          type="button"
          className="virtual-tour-trigger"
          onClick={() => {
            setActiveArea(0);
            setViewerError('');
            setIsOpen(true);
          }}
          style={{ background: theme.buttonBg, color: theme.buttonText }}
        >
          360° View
        </button>
      </section>

      {isOpen && (
        <div className="virtual-tour-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeTour();
        }}>
          <section className="virtual-tour-dialog" role="dialog" aria-modal="true" aria-labelledby="virtual-tour-title">
            <header className="virtual-tour-header">
              <div>
                <span className="virtual-tour-eyebrow">SPACEFLOW EXPERIENCE</span>
                <h2 id="virtual-tour-title">{space.name}</h2>
                <p>{space.category === 'Function Hall' ? 'Banquet Hall' : 'Co-Working Space'} · 360° Virtual Tour</p>
              </div>
              <button ref={closeButton} type="button" className="virtual-tour-close" onClick={closeTour} aria-label="Close virtual tour">
                &times;
              </button>
            </header>

            <nav className="virtual-tour-areas" aria-label="Tour areas">
              {areas.map((area, index) => (
                <button
                  key={area.id}
                  type="button"
                  aria-pressed={activeArea === index}
                  className={activeArea === index ? 'is-active' : ''}
                  style={activeArea === index ? { background: theme.buttonBg, color: theme.buttonText } : undefined}
                  onClick={() => {
                    setViewerError('');
                    setActiveArea(index);
                  }}
                >
                  <img src={getPanoramaUrl(area)} alt="" />
                  <span>{area.name}</span>
                </button>
              ))}
            </nav>
            <div className="virtual-tour-viewer-wrap">
              {viewerError ? (
                <div className="virtual-tour-message" role="alert">{viewerError}</div>
              ) : (
                <div ref={viewerContainer} className="virtual-tour-viewer" aria-label={`${areas[activeArea].name} 360 degree panorama`} />
              )}
              <p className="virtual-tour-hint">Drag to look around · Scroll or pinch to zoom</p>
              {areas[activeArea].attribution && (
                <p className="virtual-tour-source">
                  Panorama credit: <a href={areas[activeArea].attribution.source} target="_blank" rel="noreferrer">
                    {areas[activeArea].attribution.title}
                  </a>
                  {' '}by {areas[activeArea].attribution.creator} ·{' '}
                  <a href={areas[activeArea].attribution.licenseUrl} target="_blank" rel="noreferrer">
                    {areas[activeArea].attribution.license}
                  </a>
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
