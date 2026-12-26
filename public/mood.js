// Pure mood logic, used by both the browser and the server.
import { addDays, previousPeriod, weekday } from './dates.js';

export const MOODS = ['poor', 'average', 'good', 'excellent'];
const DAYS = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];
const score = (mood) => MOODS.indexOf(mood) + 1;
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

const valuesIn = (log, { start, days }) => Array.from({ length: days }, (_, i) => addDays(start, i))
  .filter((date) => log.has(date)).map((date) => ({ date, mood: log.get(date) }));

export const countMoods = (log, period) => {
  const entries = valuesIn(log, period);
  return Object.fromEntries(MOODS.map((m) => [m, entries.filter((e) => e.mood === m).length]));
};

// Plain sentences about the period. Says less when there is too little to go on.
export const describePattern = (log, kind, period) => {
  const entries = valuesIn(log, period);
  if (!entries.length) return [`Nothing logged this ${kind}.`];
  if (entries.length < 3) return ['Log at least 3 days to see a pattern.'];
  const lines = [];

  const counts = countMoods(log, period);
  const most = Math.max(...Object.values(counts));
  const top = MOODS.filter((m) => counts[m] === most);
  lines.push(top.length === 1 ? `Most often ${top[0]}.` : top.length === 2 ? `Most often ${top[0]} or ${top[1]}.` : 'A mix, with no single mood standing out.');

  const before = valuesIn(log, previousPeriod(kind, period));
  if (before.length >= 3) {
    const change = mean(entries.map((e) => score(e.mood))) - mean(before.map((e) => score(e.mood)));
    lines.push(Math.abs(change) < 0.25 ? `About the same as the ${kind} before.` : `${change > 0 ? 'Better' : 'Lower'} than the ${kind} before.`);
  }

  if (kind === 'month') {
    // Only weekdays logged at least twice, so one unusual day doesn't decide it.
    const byDay = DAYS.map((name, i) => {
      const scores = entries.filter((e) => weekday(e.date) === i).map((e) => score(e.mood));
      return { name, count: scores.length, mean: scores.length ? mean(scores) : 0 };
    }).filter((d) => d.count >= 2);
    const pick = (value) => byDay.filter((d) => d.mean === value).map((d) => d.name);
    const high = Math.max(...byDay.map((d) => d.mean));
    const low = Math.min(...byDay.map((d) => d.mean));
    if (byDay.length >= 2 && high - low >= 0.5) {
      const best = pick(high), worst = pick(low);
      if (best.length <= 2) lines.push(`Best on ${best.join(' and ')}.`);
      if (worst.length <= 2) lines.push(`Lowest on ${worst.join(' and ')}.`);
    }
  }
  return lines;
};
