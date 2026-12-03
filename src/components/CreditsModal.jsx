import React, { useEffect } from 'react';
import { IMAGE_CREDITS, TAKEDOWN_CONTACT_EMAIL } from '../data/imageCredits';

export default function CreditsModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="credits-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="credits-modal">
        <div className="credits-modal__header">
          <div>
            <span className="section-kicker">Non-Commercial Personal Study Project</span>
            <h2 id="credits-modal-title" className="section-heading" style={{ fontSize: '2rem', marginBottom: 0 }}>
              Image Credits &amp; Attribution
            </h2>
          </div>
          <button
            type="button"
            className="pastel-btn"
            onClick={onClose}
            aria-label="Close image credits"
          >
            Close
          </button>
        </div>

        <div className="credits-notice-box">
          <p style={{ margin: 0 }}>
            <strong>Copyright &amp; Creator Notice:</strong> All decorative illustrations, quotes, and hero artwork displayed in this personal study tracker belong to their respective original creators and copyright holders. No ownership is claimed over third-party artwork. If you are a creator and would like your work credited with a specific link or removed immediately, please contact{' '}
            <a href={`mailto:${TAKEDOWN_CONTACT_EMAIL}`} className="credits-link">
              {TAKEDOWN_CONTACT_EMAIL}
            </a>{' '}
            and it will be updated or removed promptly.
          </p>
        </div>

        <div className="credits-grid">
          {IMAGE_CREDITS.map((item) => (
            <div key={item.src} className="credits-item">
              <div className="credits-thumb">
                <img src={item.src} alt={item.title} />
              </div>
              <div className="credits-meta">
                <div className="credits-item__title">{item.title}</div>
                <div className="credits-item__place">{item.placement}</div>
                <div className="credits-item__credit">{item.credit}</div>
                {item.sourceUrl && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="credits-link"
                    style={{ fontSize: '0.76rem' }}
                  >
                    Original Source
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
