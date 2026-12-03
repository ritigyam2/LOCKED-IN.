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
      <section className="editorial-section editorial-section--blush" aria-label="Motivation and discipline notes">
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div className="scrapbook-frame" style={{ width: '74px', padding: '6px' }}>
              <img src="/assets/icons/butterfly.jfif" alt="Pink watercolor butterfly sticker" />
            </div>
            <div className="scrapbook-frame" style={{ width: '74px', padding: '6px' }}>
              <img src="/assets/icons/fabric-star.jfif" alt="Pink stitched star sticker" />
            </div>
            <div className="scrapbook-frame" style={{ width: '74px', padding: '6px' }}>
              <img src="/assets/icons/polka-bg.jfif" alt="Blush pink polka dot pattern swatch" />
            </div>
          </div>
        </div>

        <div className="quote-collage-strip">
          <div className="scrapbook-frame scrapbook-frame--tilt-left">
            <img src="/assets/quotes/born-to-win.jfif" alt="Born to win calligraphic quote" />
          </div>
          <div className="scrapbook-frame">
            <img src="/assets/quotes/dont-give-up.jfif" alt="Don't give up pink typography quote" />
          </div>
          <div className="scrapbook-frame scrapbook-frame--tilt-right">
            <img src="/assets/quotes/i-can-i-will.jfif" alt="I can and I will torn paper sticker" />
          </div>
          <div className="scrapbook-frame scrapbook-frame--tilt-left">
            <img src="/assets/quotes/dream-it.jfif" alt="If you can dream it you can do it pink flower quote" />
          </div>
          <div className="scrapbook-frame">
            <img src="/assets/quotes/lucky-girl.jfif" alt="Lucky Girl park motivation graphic" />
          </div>
          <div className="scrapbook-frame scrapbook-frame--tilt-right">
            <img src="/assets/icons/beyourself.jfif" alt="Be Yourself Frank Ocean card" />
          </div>
        </div>
      </section>
    </div>
  );
}
