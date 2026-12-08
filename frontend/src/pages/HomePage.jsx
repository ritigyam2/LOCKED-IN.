import React from 'react';
import Hero from '../components/Hero';
import OverallProgress from '../components/OverallProgress';
import Calendar from '../components/Calendar';
import DailyPlan from '../components/DailyPlan';

export default function HomePage({ onNavigate }) {
  return (
    <div className="page-fade">
      <Hero />
      <OverallProgress />
      <Calendar />
      <DailyPlan onNavigate={onNavigate} />

      {/* Editorial Scrapbook Collage Strip (Reference 2 & 4 inspired) */}
      <section
        className="editorial-section editorial-section--blush mindset-section"
        aria-label="Motivation and discipline notes"
        style={{
          backgroundImage:
            "linear-gradient(rgba(253, 240, 245, 0.88), rgba(253, 240, 245, 0.92)), url('/assets/icons/polka-bg.jfif')",
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '22px',
          }}
        >
          <div>
            <span className="section-kicker">Mindset Corner</span>
            <h2 className="section-heading">
              Stay Disciplined <span className="section-script-accent">always</span>
            </h2>
          </div>
          <div className="sticker-showcase sticker-showcase--row" aria-label="Decorative desk stickers">
            <div className="scrapbook-frame" style={{ width: '74px', padding: '6px' }}>
              <img src="/assets/icons/butterfly.jfif" alt="Pink watercolor butterfly sticker" />
            </div>
            <div className="scrapbook-frame" style={{ width: '74px', padding: '6px' }}>
              <img src="/assets/icons/fabric-star.jfif" alt="Pink stitched star sticker" />
            </div>
          </div>
        </div>

        <div className="quote-collage-strip">
          <div className="scrapbook-frame scrapbook-frame--tilt-left">
            <img src="/assets/quotes/born-to-win.jfif" alt="Born to win calligraphic quote" />
          </div>
          <div className="scrapbook-frame">
            <img src="/assets/quotes/emma-i-can.jfif" alt="Emma Watson writing I Can and I Will study inspiration" />
          </div>
          <div className="scrapbook-frame scrapbook-frame--tilt-right">
            <img src="/assets/quotes/dream-it.jfif" alt="If you can dream it you can do it pink flower quote" />
          </div>
          <div className="scrapbook-frame scrapbook-frame--tilt-left">
            <img src="/assets/quotes/if-not-now-when.jfif" alt="If not me, who? If not now, when? — Emma Watson study motivation" />
          </div>
          <div className="scrapbook-frame">
            <img src="/assets/quotes/actually-i-can.jfif" alt="Actually I can pink sunlit skyline affirmation" />
          </div>
          <div className="scrapbook-frame scrapbook-frame--tilt-right">
            <img src="/assets/quotes/study-common-sense.jfif" alt="Study until its common sense whiteboard exam preparation" />
          </div>
        </div>
      </section>
    </div>
  );
}
