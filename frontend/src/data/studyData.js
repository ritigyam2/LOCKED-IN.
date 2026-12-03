export {
  SUBJECTS,
  INITIAL_UNITS,
  EXAMS,
  DAILY_PLANS,
  HIGH_YIELD_HITLIST,
  INITIAL_HABITS,
} from '../../../shared/studyCatalog.js';

export {
  getLocalTodayISO,
  formatDateHeading,
  formatShortDate,
  formatShortDateWithYear,
  addDaysISO,
} from '../../../shared/dateUtils.js';

export function formatMinutes(mins) {
  if (!mins) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
