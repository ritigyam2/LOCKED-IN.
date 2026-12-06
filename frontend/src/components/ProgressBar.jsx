import React from 'react';

export default function ProgressBar({
  percentage,
  variant = 'rose',
  size = 'md',
  showMilestones = false,
  label,
}) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const fillVariantClass =
    variant === 'sage'
      ? 'pastel-progress-fill--sage'
      : variant === 'rose-champagne'
        ? 'pastel-progress-fill--champagne'
        : '';

  return (
    <div
      className={`pastel-progress-track ${size === 'sm' ? 'pastel-progress-track--sm' : ''} ${
        showMilestones ? 'pastel-progress-track--notched' : ''
      }`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || `${clamped}% complete`}
    >
      {showMilestones && (
        <div className="pastel-progress-ticks" aria-hidden="true">
          <span className="pastel-progress-tick" style={{ left: '25%' }} />
          <span className="pastel-progress-tick" style={{ left: '50%' }} />
          <span className="pastel-progress-tick" style={{ left: '75%' }} />
        </div>
      )}
      <div
        className={`pastel-progress-fill ${fillVariantClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
