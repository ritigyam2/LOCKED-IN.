import React from 'react';

/**
 * Handcrafted pastel SVG symbols placed cleanly at phase-start dates inside Calendar cells & legends.
 * - menstrual  -> Heart
 * - follicular -> Blossom (4-petal flower)
 * - ovulation  -> 4-Point Star
 * - luteal     -> Crescent Moon
 */
export default function CyclePhaseIcon({
  phase,
  size = 13,
  predicted = false,
  className = '',
}) {
  if (phase === 'menstrual') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={predicted ? 'none' : 'currentColor'}
        stroke="currentColor"
        strokeWidth={predicted ? '2.1' : '1.4'}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`cycle-svg cycle-svg--menstrual ${className}`}
        aria-hidden="true"
      >
        <path d="M12 20.4s-7.4-4.7-9.2-9C1.4 7.9 3.6 4.5 7 4.5c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.4 0 5.6 3.4 4.2 6.9-1.8 4.3-9.2 9-9.2 9z" />
      </svg>
    );
  }

  if (phase === 'follicular') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={predicted ? 'none' : 'currentColor'}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`cycle-svg cycle-svg--follicular ${className}`}
        aria-hidden="true"
      >
        <circle cx="12" cy="7.2" r="2.8" />
        <circle cx="16.8" cy="12" r="2.8" />
        <circle cx="12" cy="16.8" r="2.8" />
        <circle cx="7.2" cy="12" r="2.8" />
        <circle cx="12" cy="12" r="1.4" fill="#fffdf9" stroke="none" />
      </svg>
    );
  }

  if (phase === 'ovulation') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={predicted ? 'none' : 'currentColor'}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        className={`cycle-svg cycle-svg--ovulation ${className}`}
        aria-hidden="true"
      >
        <path d="M12 2.2L14.5 9.5L21.8 12L14.5 14.5L12 21.8L9.5 14.5L2.2 12L9.5 9.5Z" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={predicted ? 'none' : 'currentColor'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`cycle-svg cycle-svg--luteal ${className}`}
      aria-hidden="true"
    >
      <path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.9 7.9 0 1 0 10.1 10.1z" />
    </svg>
  );
}
