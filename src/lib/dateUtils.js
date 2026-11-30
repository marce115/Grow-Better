/**
 * Local-timezone safe date utilities.
 * Never uses toISOString() for YYYY-MM-DD to avoid UTC day-shift bugs.
 */

export function formatLocalDate(date = new Date()) {
  const d = date instanceof Date ? date : parseLocalDate(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr) {
  if (dateStr instanceof Date) return new Date(dateStr.getFullYear(), dateStr.getMonth(), dateStr.getDate());
  const [y, m, d] = String(dateStr).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateInput, delta) {
  const d = parseLocalDate(dateInput);
  d.setDate(d.getDate() + delta);
  return d;
}

export function getTodayString() {
  return formatLocalDate(new Date());
}

export function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
}

export function formatDisplayDate(dateInput, options) {
  const d = parseLocalDate(dateInput);
  return d.toLocaleDateString('en-US', options ?? {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateInput) {
  const d = parseLocalDate(dateInput);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getLastNDaysStrings(n, endDateStr = getTodayString()) {
  const end = parseLocalDate(endDateStr);
  const dates = [];
  for (let i = n - 1; i >= 0; i--) {
    dates.push(formatLocalDate(addDays(end, -i)));
  }
  return dates;
}

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

