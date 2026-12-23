// Pure date helpers used by due-date labels, return management and reminders.
export function startOfDay(date) {
  const d = date instanceof Date ? new Date(date.getTime()) : new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function toDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
    // Support YYYY-MM-DD explicitly to avoid timezone shifts in some runtimes.
    const parts = value.split('T')[0].split('-').map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
  }
  return new Date();
}

export function toISODate(value) {
  const d = toDate(value);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(date, days) {
  const d = startOfDay(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function daysBetween(start, end) {
  const a = startOfDay(start).getTime();
  const b = startOfDay(end).getTime();
  return Math.round((b - a) / 86400000);
}

export function daysLeft(dueDate, now = new Date()) {
  return daysBetween(startOfDay(now), startOfDay(dueDate));
}

export function isDueToday(dueDate, now = new Date()) {
  return daysLeft(dueDate, now) === 0;
}

export function isOverdue(dueDate, now = new Date(), status = null) {
  // Completed, cancelled and rejected bookings must never be treated as overdue.
  if (status && ['completed', 'cancelled', 'rejected'].includes(status)) return false;
  return daysLeft(dueDate, now) < 0;
}

export function formatDueLabel(dueDate, now = new Date(), status = null) {
  if (status && ['completed', 'cancelled', 'rejected'].includes(status)) {
    if (status === 'completed') return 'Returned';
    return status === 'cancelled' ? 'Cancelled' : 'Rejected';
  }
  const left = daysLeft(dueDate, now);
  if (left < 0) return `Overdue by ${Math.abs(left)} ${Math.abs(left) === 1 ? 'day' : 'days'}`;
  if (left === 0) return 'Due today';
  if (left === 1) return 'Due tomorrow';
  return `Due in ${left} days`;
}

export function formatDisplayDate(value) {
  const d = toDate(value);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatLongDate(value) {
  const d = toDate(value);
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export function formatShortDate(value) {
  const d = toDate(value);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function isWeekendRange(startDate, endDate) {
  const start = startOfDay(startDate);
  const end = startOfDay(endDate);
  const days = daysBetween(start, end) + 1;
  return days >= 2 && days <= 3 && (start.getDay() === 5 || start.getDay() === 6);
}
