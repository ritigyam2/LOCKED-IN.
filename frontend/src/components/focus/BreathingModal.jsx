import React, { useEffect, useState } from 'react';
import { SoundManager } from '../../utils/SoundManager';

const BREATH_PHASES = [
  { label: 'Inhale Slowly', seconds: 4, scale: 1.24 },
  { label: 'Hold Gently', seconds: 4, scale: 1.24 },
  { label: 'Exhale Calmly', seconds: 6, scale: 0.92 },
];

/**
 * Mindful Pause SOS — Coherent 4-4-6 Breathing Modal inspired by Notion Coherent Circles.
 * Helps recover from overwhelm or urge to doomscroll without ending your session.
 */
export default function BreathingModal({ isOpen, onClose }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(BREATH_PHASES[0].seconds);
  const [cyclesDone, setCyclesDone] = useState(0);

  useEffect(() => {
    if (!isOpen) return undefined;
    setStepIdx(0);
    setSecLeft(BREATH_PHASES[0].seconds);
    setCyclesDone(0);

    let currentIdx = 0;
    let remaining = BREATH_PHASES[0].seconds;

    const id = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        const nextIdx = (currentIdx + 1) % BREATH_PHASES.length;
        if (nextIdx === 0) {
          setCyclesDone((c) => c + 1);
        }
        currentIdx = nextIdx;
        remaining = BREATH_PHASES[nextIdx].seconds;
        setStepIdx(nextIdx);
        setSecLeft(remaining);
      } else {
        setSecLeft(remaining);
      }
    }, 1000);

    return () => clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const phase = BREATH_PHASES[stepIdx];

  return (
    <div
      className="cal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Coherent 4-4-6 Breathing Reset"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          SoundManager.playClick();
          onClose();
        }
      }}
    >
      <div className="focus-breathing-card">
        <span className="section-eyebrow">Mindful Pause SOS · 4-4-6 Coherent Breath</span>
        <h3 className="focus-card__title">Reset Urges Before Picking Up Your Phone</h3>

        <div className="focus-breath-stage">
          <div
            className="focus-breath-halo"
            style={{ transform: `scale(${phase.scale})` }}
          />
          <div
            className="focus-breath-orb"
            style={{ transform: `scale(${phase.scale})` }}
          >
            <span className="focus-breath-orb__label">{phase.label}</span>
            <strong className="focus-breath-orb__sec focus-tabular">{secLeft}s</strong>
          </div>
        </div>

        <p className="focus-breath-cycles focus-tabular">
          Completed breathing rounds: <strong>{cyclesDone}</strong>
        </p>

        <div className="focus-dial-actions">
          <button
            type="button"
            className="focus-primary-btn"
            onClick={() => {
              SoundManager.playClick();
              onClose();
            }}
          >
            I&apos;m Calm · Back to Focus
          </button>
        </div>
      </div>
    </div>
  );
}
