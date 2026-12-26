// Pure sleep logic, used by both the browser and the server.
import { isDate } from './dates.js';

export const RATINGS = ['poor', 'average', 'good'];

export const countRatings = (nights) =>
  Object.fromEntries(RATINGS.map((r) => [r, nights.filter((n) => n.rating === r).length]));

// Returns an error message, or null when the entry is fine.
export const validateNight = (n) => {
  if (!isDate(n.night)) return 'Pick a valid date.';
  if (!RATINGS.includes(n.rating)) return 'Choose poor, average or good.';
  if (typeof n.note !== 'string' || n.note.length > 500) return 'Keep the note under 500 characters.';
  return null;
};
