import React, { useMemo, useState } from 'react';
import {
  FOCUS_CATEGORY_META,
  FOCUS_GARDEN_PLANTS,
  FOCUS_MOOD_CATALOG,
} from '../../../../shared/focusTimer';
import { formatDateHeading } from '../../../../shared/dateUtils';
import { MODE_METHODOLOGY } from '../../../../shared/focusStudioV2Catalog';
import { SoundManager } from '../../utils/SoundManager';

const PLANT_LOOKUP = Object.fromEntries(FOCUS_GARDEN_PLANTS.map((p) => [p.key, p]));

/**
 * Interactive Botanical Sanctuary & Focus Herbarium (Forest / Plantie loop).
 * Lets user choose their seed pre-session, watch live growth, tend/water blooms,
 * and attach personal study reflection notes.
 */
export default function FocusGarden({
  studyMode = 'elle',
  gardenItems = [],
  sessions = [],
  todayISO,
  activeRun,
  activeProgress,
  selectedSeedKey = 'stargazer-lily',
  onSelectSeed,
  onWaterBloom,
  onSaveBloomNote,
  onOpenReports,
  onDeleteSession,
}) {
  const [viewMode, setViewMode] = useState('garden'); // 'garden' | 'collection'
  const [selectedBloomId, setSelectedBloomId] = useState(null);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'today' | 'pressed'
  const [noteDraft, setNoteDraft] = useState('');
  const [waterPulseId, setWaterPulseId] = useState(null);

  const methodSpec = MODE_METHODOLOGY[studyMode] || MODE_METHODOLOGY.elle;
  const totalModeMinutes = useMemo(
    () =>
      sessions
        .filter((s) => s.mood === studyMode || (studyMode === 'closer' && s.mood === 'suits'))
        .reduce((acc, s) => acc + (Number(s.actualMinutes) || 0), 0),
    [sessions, studyMode]
  );

  const sessionMap = useMemo(
    () => new Map(sessions.map((s) => [s.id, s])),
    [sessions]
  );

  const enrichedItems = useMemo(
    () =>
      gardenItems
        .map((item) => {
          const plant = PLANT_LOOKUP[item.plantKey] || FOCUS_GARDEN_PLANTS[0];
          const session = sessionMap.get(item.sessionId) || null;
          return { ...item, plant, session };
        })
        .filter((item) => {
          if (filterMode === 'today') return item.plantedDate === todayISO;
          if (filterMode === 'pressed') return item.growthStage === 'pressed';
          return true;
        })
        .slice(0, 24),
    [gardenItems, sessionMap, filterMode, todayISO]
  );

  const selectedItem = useMemo(
    () => enrichedItems.find((i) => i.id === selectedBloomId) || null,
    [enrichedItems, selectedBloomId]
  );

  const activeSeed = PLANT_LOOKUP[selectedSeedKey] || FOCUS_GARDEN_PLANTS[0];
  const isFocusingNow =
    activeRun && (activeRun.phase === 'focus' || activeRun.phase === 'paused');
  const pct = activeProgress?.percentage || 0;
  const liveStage = !isFocusingNow
    ? 'Ready to Plant'
    : pct >= 75
      ? 'Nearly Full Bloom'
      : pct >= 35
        ? 'Budding Strong'
        : 'Sprouting Gently';

  const handleSelectTile = (item) => {
    SoundManager.playClick();
    if (selectedBloomId === item.id) {
      setSelectedBloomId(null);
      return;
    }
    setSelectedBloomId(item.id);
    setNoteDraft(item.note || '');
  };

  const handleWater = (item) => {
    SoundManager.playSelfCareComplete();
    setWaterPulseId(item.id);
    setTimeout(() => setWaterPulseId(null), 650);
    onWaterBloom && onWaterBloom(item.id);
  };

  return (
    <section className="focus-card focus-garden-section" aria-label="Interactive Focus Garden">
      <div className="focus-card__head">
        <div>
          <span className="section-eyebrow">Interactive Botanical Ritual</span>
          <h2 className="focus-card__title">
            Your Focus Garden{' '}
            <span className="focus-garden-count focus-tabular">({gardenItems.length})</span>
          </h2>
        </div>

        <div className="focus-garden-head-right">
          <div className="focus-garden-filters" role="group" aria-label="Switch Garden or Mode Collection">
            <button
              type="button"
              className={`focus-reason-pill ${viewMode === 'garden' ? 'focus-reason-pill--active' : ''}`}
              onClick={() => {
                SoundManager.playClick();
                setViewMode('garden');
              }}
            >
              Garden
            </button>
            <button
              type="button"
              className={`focus-reason-pill ${viewMode === 'collection' ? 'focus-reason-pill--active' : ''}`}
              onClick={() => {
                SoundManager.playClick();
                setViewMode('collection');
              }}
            >
              {methodSpec.collectionName}
            </button>
          </div>

          {viewMode === 'garden' && (
            <div className="focus-garden-filters" role="group" aria-label="Filter garden specimens">
              {[
                { id: 'all', label: 'All' },
                { id: 'today', label: 'Today' },
                { id: 'pressed', label: 'Pressed Notes' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`focus-reason-pill ${
                    filterMode === tab.id ? 'focus-reason-pill--active' : ''
                  }`}
                  onClick={() => {
                    SoundManager.playClick();
                    setFilterMode(tab.id);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            className="pastel-btn"
            onClick={() => {
              SoundManager.playClick();
              onOpenReports && onOpenReports();
            }}
          >
            Reports &amp; Stats
          </button>
        </div>
      </div>

      {viewMode === 'collection' ? (
        <div className="focus-collection-grid" aria-label={methodSpec.collectionName}>
          {methodSpec.collectionItems.map((item) => {
            const unlocked = totalModeMinutes >= item.thresholdMin;
            return (
              <div
                key={item.key}
                className={`focus-collection-card ${
                  unlocked ? 'focus-collection-card--unlocked' : 'focus-collection-card--locked'
                }`}
              >
                <div className="focus-collection-card__top">
                  <strong>{item.name}</strong>
                  <span className="focus-tabular">
                    {unlocked ? 'Earned' : `${Math.round(totalModeMinutes)} / ${item.thresholdMin}m`}
                  </span>
                </div>
                <p>{item.desc}</p>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {/* Interactive Pre-Session Seed Chooser & Live Growth Monitor */}
          <div className="focus-seed-bar">
        <div className="focus-seed-live">
          <div className="focus-seed-live__img-wrap">
            <img
              src={activeSeed.image}
              alt={activeSeed.name}
              className={`focus-seed-live__img ${isFocusingNow ? 'focus-seed-live__img--growing' : ''}`}
            />
          </div>
          <div className="focus-seed-live__copy">
            <span className="focus-field__label">
              {isFocusingNow ? `Growing Now · ${pct}%` : 'Next Block Seed'}
            </span>
            <strong>{activeSeed.name}</strong>
            <span className="focus-seed-live__stage">{liveStage}</span>
            {isFocusingNow && (
              <div className="focus-seed-growth-track">
                <div className="focus-seed-growth-fill" style={{ width: `${pct}%` }} />
              </div>
            )}
          </div>
        </div>

        <div className="focus-seed-picker" role="group" aria-label="Choose specimen to plant">
          <span className="focus-field__label">Choose Specimen Seed</span>
          <div className="focus-seed-pills">
            {FOCUS_GARDEN_PLANTS.map((plant) => {
              const selected = selectedSeedKey === plant.key;
              return (
                <button
                  key={plant.key}
                  type="button"
                  className={`focus-seed-pill ${selected ? 'focus-seed-pill--active' : ''}`}
                  aria-pressed={selected}
                  onClick={() => {
                    SoundManager.playClick();
                    onSelectSeed && onSelectSeed(plant.key);
                  }}
                >
                  <img src={plant.image} alt="" className="focus-seed-pill__thumb" />
                  <span>{plant.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {enrichedItems.length === 0 ? (
        <div className="focus-garden-empty">
          <p className="focus-empty-copy">
            {filterMode === 'all'
              ? `Your ${activeSeed.name} seed is poised in soil. Start your Focus Dial above to watch it sprout and earn your first botanical specimen!`
              : 'No specimens match this filter yet. Switch back to All or start a focus session.'}
          </p>
        </div>
      ) : (
        <>
          <div className="focus-garden-grid">
            {enrichedItems.map((item) => {
              const active = selectedBloomId === item.id;
              const isPressed = item.growthStage === 'pressed';
              const pulsing = waterPulseId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`focus-bloom-tile ${active ? 'focus-bloom-tile--active' : ''} ${
                    isPressed ? 'focus-bloom-tile--pressed' : ''
                  } ${pulsing ? 'focus-bloom-tile--watered' : ''}`}
                  onClick={() => handleSelectTile(item)}
                >
                  <div className="focus-bloom-tile__img-wrap">
                    <img
                      src={item.plant.image}
                      alt={item.plant.name}
                      className="focus-bloom-tile__img"
                    />
                    <span className="focus-bloom-tile__stage">
                      {isPressed ? 'Pressed' : item.growthStage === 'bud' ? 'Bud' : 'Bloom'}
                    </span>
                  </div>
                  <span className="focus-bloom-tile__label">{item.label}</span>
                  <span className="focus-bloom-tile__meta focus-tabular">
                    {item.session ? `${item.session.actualMinutes}m` : item.plant.name}
                    {(item.wateredCount || 0) > 0 ? ` · ${item.wateredCount}x tended` : ''}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedItem && (
            <div className="focus-bloom-inspector" role="region" aria-label="Selected Bloom Specimen">
              <img
                src={selectedItem.plant.image}
                alt={selectedItem.plant.name}
                className="focus-bloom-inspector__img"
              />
              <div className="focus-bloom-inspector__body">
                <span className="section-eyebrow">
                  {selectedItem.growthStage === 'pressed'
                    ? 'Pressed Memory Note'
                    : `${selectedItem.plant.name} Specimen`}
                </span>
                <h3 className="focus-bloom-inspector__title">{selectedItem.label}</h3>
                <p className="focus-bloom-inspector__meta focus-tabular">
                  {formatDateHeading(selectedItem.plantedDate)}
                  {selectedItem.session && (
                    <>
                      {' '}
                      · <strong>{selectedItem.session.actualMinutes}m</strong> focused (
                      {selectedItem.session.category})
                    </>
                  )}
                  {' · '}
                  {FOCUS_MOOD_CATALOG[selectedItem.mood]?.name || 'Elle Woods'}
                  {(selectedItem.wateredCount || 0) > 0
                    ? ` · Tended ${selectedItem.wateredCount}x`
                    : ''}
                </p>

                <div className="focus-bloom-note-form">
                  <input
                    type="text"
                    maxLength={240}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add a reflection or takeaway from this block..."
                    className="focus-text-input"
                    aria-label="Bloom reflection note"
                  />
                  <button
                    type="button"
                    className="focus-secondary-btn"
                    onClick={() => {
                      SoundManager.playClick();
                      onSaveBloomNote && onSaveBloomNote(selectedItem.id, noteDraft);
                    }}
                  >
                    Save Note
                  </button>
                </div>
              </div>

              <div className="focus-bloom-inspector__actions">
                <button
                  type="button"
                  className="focus-secondary-btn"
                  onClick={() => handleWater(selectedItem)}
                >
                  Water &amp; Tend
                </button>
                {selectedItem.session && onDeleteSession && (
                  <button
                    type="button"
                    className="focus-ghost-btn"
                    onClick={() => {
                      SoundManager.playTaskUncheck();
                      onDeleteSession(selectedItem.sessionId);
                      setSelectedBloomId(null);
                    }}
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  className="pastel-btn"
                  onClick={() => setSelectedBloomId(null)}
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </>
      )}
        </>
      )}
    </section>
  );
}
