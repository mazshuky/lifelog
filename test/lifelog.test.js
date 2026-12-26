import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createApp } from '../server.js';
import { addDays, isDate, nextPeriod, periodOf, previousPeriod, weekday } from '../public/dates.js';
import { countMoods, describePattern } from '../public/mood.js';
import { countRatings, validateNight } from '../public/sleep.js';

test('counts every rating, including unused ones', () => {
  assert.deepEqual(countRatings([{ rating: 'good' }, { rating: 'good' }, { rating: 'poor' }]), { poor: 1, average: 0, good: 2 });
});

test('dates', () => {
  assert.equal(weekday('2026-12-28'), 0);
  assert.equal(weekday('2026-12-27'), 6);
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
  assert.equal(isDate('2025-02-29'), false);
});

test('weeks and months', () => {
  assert.deepEqual(periodOf('week', '2026-12-27'), { start: '2026-12-21', days: 7 });
  assert.deepEqual(periodOf('month', '2024-02-10'), { start: '2024-02-01', days: 29 });
  assert.deepEqual(previousPeriod('month', periodOf('month', '2026-01-31')), { start: '2025-12-01', days: 31 });
  assert.deepEqual(nextPeriod('month', periodOf('month', '2026-01-31')), { start: '2026-02-01', days: 28 });
  assert.deepEqual(nextPeriod('week', periodOf('week', '2026-12-27')), { start: '2026-12-28', days: 7 });
});

test('mood patterns', () => {
  const week = periodOf('week', '2026-12-21');
  const log = new Map([['2026-12-21', 'good'], ['2026-12-22', 'good']]);
  assert.deepEqual(describePattern(new Map(), 'week', week), ['Nothing logged this week.']);
  assert.deepEqual(describePattern(log, 'week', week), ['Log at least 3 days to see a pattern.']);
  log.set('2026-12-23', 'excellent');
  assert.deepEqual(countMoods(log, week), { poor: 0, average: 0, good: 2, excellent: 1 });
  assert.deepEqual(describePattern(log, 'week', week), ['Most often good.']);
  for (const d of ['14', '15', '16']) log.set(`2026-12-${d}`, 'poor');
  assert.deepEqual(describePattern(log, 'week', week), ['Most often good.', 'Better than the week before.']);

  // Mondays poor, Saturdays excellent, everything else average.
  const month = new Map();
  for (let d = 1; d <= 28; d++) {
    const date = `2026-06-${String(d).padStart(2, '0')}`;
    month.set(date, { 0: 'poor', 5: 'excellent' }[weekday(date)] ?? 'average');
  }
  assert.deepEqual(describePattern(month, 'month', periodOf('month', '2026-06-01')), ['Most often average.', 'Best on Saturdays.', 'Lowest on Mondays.']);
});

test('sleep entries are checked', () => {
  const ok = { night: '2026-01-05', rating: 'good', note: '' };
  assert.equal(validateNight(ok), null);
  for (const bad of [{ night: '2026-02-30' }, { rating: 'great' }, { note: 5 }, { note: 'x'.repeat(501) }])
    assert.notEqual(validateNight({ ...ok, ...bad }), null);
});

test('no secret key is published', () => {
  const config = readFileSync(new URL('../public/config.js', import.meta.url), 'utf8').replace(/^\/\/.*$/gm, '');
  assert.doesNotMatch(config, /sb_secret_|service_role/);
  // Older keys are JWTs with the role inside.
  for (const [jwt] of config.matchAll(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g))
    assert.equal(JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url')).role, 'anon');
});

test('local server only serves public files', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const status = async (path) => (await fetch(`http://127.0.0.1:${server.address().port}${path}`)).status;
  for (const path of ['/', '/fitness.html', '/mood.html', '/vendor/supabase.js']) assert.equal(await status(path), 200);
  for (const path of ['/..%2fserver.js', '/nope.html', '/%']) assert.equal(await status(path), 404);
});
