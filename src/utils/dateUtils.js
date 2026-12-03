// Centralized calendar-date utilities (strict YYYY-MM-DD local date handling).
// Prevents UTC-vs-local midnight shifts when parsing, shifting, or formatting dates.

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidISODate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(year, month - 1, day);
  return (
    dt.getFullYear() === year &&
    dt.getMonth() === month - 1 &&
    dt.getDate() === day
  );
}

export function parseISODateLocal(iso) {
  if (!isValidISODate(iso)) {
    throw new Error(`Invalid ISO date: ${String(iso)}`);
  }
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toISODateLocal(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTodayISO() {
  return toISODateLocal(new Date());
}

export function addDaysISO(iso, deltaDays) {
  const dt = parseISODateLocal(iso);
  dt.setDate(dt.getDate() + Number(deltaDays || 0));
  return toISODateLocal(dt);
}

export function formatDateHeading(iso) {
  if (!isValidISODate(iso)) return '';
  const dt = parseISODateLocal(iso);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(iso) {
  if (!isValidISODate(iso)) return 'TBD';
  const dt = parseISODateLocal(iso);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDateWithYear(iso) {
  if (!isValidISODate(iso)) return 'TBD';
  const dt = parseISODateLocal(iso);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
