import React from 'react';

export default function ProgressBar({ percentage, variant = 'rose', size = 'md', label }) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  return (
    <div
      className={`pastel-progress-track ${size === 'sm' ? 'pastel-progress-track--sm' : ''}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || `${clamped}% complete`}
    >
      <div
        className={`pastel-progress-fill ${variant === 'sage' ? 'pastel-progress-fill--sage' : ''}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
