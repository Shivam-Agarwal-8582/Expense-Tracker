import { MONTH_NAMES, MONTH_SHORT_NAMES } from './constants';

/**
 * Returns today's local calendar date as YYYY-MM-DD.
 */
export const getLocalTodayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Extracts YYYY-MM-DD safely from either a Date, ISO string, or YYYY-MM-DD string.
 * Because the backend stores calendar dates at UTC noon, taking the UTC date portion
 * preserves the exact selected calendar day regardless of the browser's timezone.
 */
export const toDateInputValue = (dateVal) => {
  if (!dateVal) return getLocalTodayStr();
  if (typeof dateVal === 'string') {
    const match = dateVal.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const dt = new Date(dateVal);
  if (Number.isNaN(dt.getTime())) return getLocalTodayStr();
  return dt.toISOString().slice(0, 10);
};

/**
 * Formats YYYY-MM-DD or ISO date to "15 December 2026"
 */
export const formatLongDate = (dateVal) => {
  const dateStr = toDateInputValue(dateVal);
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
};

/**
 * Formats YYYY-MM-DD or ISO date to "15 Dec 2026"
 */
export const formatShortDate = (dateVal) => {
  const dateStr = toDateInputValue(dateVal);
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d} ${MONTH_SHORT_NAMES[m - 1]} ${y}`;
};

/**
 * Formats YYYY-MM-DD or ISO date to "15 December"
 */
export const formatDayMonth = (dateVal) => {
  const dateStr = toDateInputValue(dateVal);
  const [, m, d] = dateStr.split('-').map(Number);
  return `${d} ${MONTH_NAMES[m - 1]}`;
};

/**
 * Groups an array of expense objects by YYYY-MM-DD date string.
 */
export const groupExpensesByDate = (expenses = []) => {
  const map = new Map();
  expenses.forEach((expense) => {
    const dateKey = toDateInputValue(expense.date);
    if (!map.has(dateKey)) {
      map.set(dateKey, {
        date: dateKey,
        total: 0,
        expenses: [],
      });
    }
    const group = map.get(dateKey);
    group.total += Number(expense.amount) || 0;
    group.expenses.push(expense);
  });

  return Array.from(map.values()).map((g) => ({
    ...g,
    total: Number(g.total.toFixed(2)),
  }));
};
