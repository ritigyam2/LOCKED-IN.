import React from 'react';

export default function Hero() {
  return (
    <section className="hero-section" aria-label="Hero title banner">
      <div className="hero-frame">
        <div className="hero-media">
          <img
            src="/assets/hero/hero-leopard.jpg"
            alt="Leopard portrait against deep dark background"
            className="hero-img"
          />
        </div>

        <div className="hero-typography">
          <span className="hero-eyebrow">End-Semester Study Command</span>
          <h1 className="hero-title">Locked In</h1>
          <div className="hero-divider" aria-hidden="true" />
          <p className="hero-meta">December 2026 · End Semester</p>
        </div>
      </div>

      {/* Wavy pastel transition into the cream/blush editorial body */}
      <div className="wave-divider" aria-hidden="true">
        <svg viewBox="0 0 1440 48" preserveAspectRatio="none">
          <path
            d="M0,24 C240,48 480,0 720,24 C960,48 1200,4 1440,26 L1440,48 L0,48 Z"
            fill="#fbeaf0"
          />
        </svg>
      </div>
    </section>
  );
}
