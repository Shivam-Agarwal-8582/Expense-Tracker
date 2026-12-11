/**
 * Date helpers that treat calendar dates (YYYY-MM-DD) in a timezone-safe manner.
 * Dates are stored at UTC noon (12:00:00.000Z) so that no timezone offset
 * shifts a selected calendar day to the previous or next day.
 */

const extractDateString = (input) => {
  if (!input) return null;
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return input.toISOString().slice(0, 10);
  }
  const str = String(input).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!match) return null;
  const dateStr = match[1];
  const parsed = new Date(`${dateStr}T12:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  // Verify calendar validity (e.g. reject 2026-02-31)
  if (parsed.toISOString().slice(0, 10) !== dateStr) return null;
  return dateStr;
};

export const parseDateOnly = (input) => {
  const dateStr = extractDateString(input);
  if (!dateStr) return null;
  return new Date(`${dateStr}T12:00:00.000Z`);
};

export const getDayStart = (dateStr) => {
  const clean = extractDateString(dateStr);
  if (!clean) return null;
  return new Date(`${clean}T00:00:00.000Z`);
};

export const getDayEnd = (dateStr) => {
  const clean = extractDateString(dateStr);
  if (!clean) return null;
  return new Date(`${clean}T23:59:59.999Z`);
};

export const getTodayString = (clientToday) => {
  const valid = extractDateString(clientToday);
  if (valid) return valid;
  return new Date().toISOString().slice(0, 10);
};

export const getMonthRange = (year, month) => {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start, end, daysInMonth };
};

export const getYearRange = (year) => {
  const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
  return { start, end };
};

/**
 * Returns the start (Monday) and end (Sunday) of the week containing todayStr,
 * as well as the 7 date strings in that week.
 */
export const getCurrentWeekRange = (todayStr) => {
  const base = parseDateOnly(todayStr);
  const dayOfWeek = base.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(base);
  monday.setUTCDate(base.getUTCDate() + diffToMonday);

  const dates = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }

  return {
    start: getDayStart(dates[0]),
    end: getDayEnd(dates[6]),
    dates,
  };
};

export const getLastNDays = (todayStr, n = 7) => {
  const base = parseDateOnly(todayStr);
  const dates = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return {
    start: getDayStart(dates[0]),
    end: getDayEnd(dates[dates.length - 1]),
    dates,
  };
};
