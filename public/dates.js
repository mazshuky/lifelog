// Dates are plain YYYY-MM-DD strings; UTC arithmetic keeps DST out of it.
export const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// 0 is Monday, 6 is Sunday.
export const weekday = (date) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

export const isDate = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

// The Monday-to-Sunday week, or the calendar month, that contains the date.
export const periodOf = (kind, date) => {
  if (kind === 'week') return { start: addDays(date, -weekday(date)), days: 7 };
  const start = `${date.slice(0, 7)}-01`;
  const last = addDays(`${addDays(start, 31).slice(0, 7)}-01`, -1);
  return { start, days: Number(last.slice(8)) };
};

export const previousPeriod = (kind, { start }) => periodOf(kind, addDays(start, -1));
export const nextPeriod = (kind, { start, days }) => periodOf(kind, addDays(start, days));
