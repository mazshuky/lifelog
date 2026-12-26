import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../server.js';
import { addDays, isDate, nextPeriod, periodOf, previousPeriod, weekday } from '../public/dates.js';
import { countMoods, describePattern } from '../public/mood.js';
import { countRatings } from '../public/sleep.js';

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

test('upgrades a database from the first version', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lifelog-'));
  const dbPath = join(dir, 'old.db');
  const old = new DatabaseSync(dbPath);
  old.exec(`CREATE TABLE sleep (night TEXT PRIMARY KEY, asleep TEXT NOT NULL, awake TEXT NOT NULL, quality INTEGER, note TEXT NOT NULL DEFAULT '');
    INSERT INTO sleep VALUES ('2026-01-01','23:00','07:00',2,'a'), ('2026-01-02','23:00','07:00',3,''), ('2026-01-03','23:00','07:00',5,''), ('2026-01-04','23:00','07:00',NULL,'');
    CREATE TABLE exercise (day TEXT PRIMARY KEY, done INTEGER NOT NULL CHECK (done IN (0, 1)));
    INSERT INTO exercise VALUES ('2026-01-01', 1), ('2026-01-02', 0)`);
  old.close();
  for (let start = 0; start < 2; start++) {
    const server = createApp({ dbPath }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { nights } = await (await fetch(`http://127.0.0.1:${server.address().port}/api/sleep`)).json();
    const fitness = await (await fetch(`http://127.0.0.1:${server.address().port}/api/fitness`)).json();
    assert.deepEqual(fitness.days, [{ day: '2026-01-01', done: true }, { day: '2026-01-02', done: false }]);
    server.closeAllConnections();
    server.close();
    await once(server, 'close');
    assert.deepEqual(nights.map((n) => n.rating), ['poor', 'average', 'good']);
    assert.equal(nights[0].note, 'a');
  }
  const check = new DatabaseSync(dbPath);
  assert.equal(check.prepare('SELECT count(*) AS n FROM sleep_times').get().n, 4);
  check.close();
  rmSync(dir, { recursive: true });
});

test('API', async (t) => {
  const server = createApp({ dbPath: ':memory:' }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const port = server.address().port;
  const call = (method, path, body) => fetch(`http://127.0.0.1:${port}${path}`, { method, body: body && JSON.stringify(body) });
  const all = async () => (await call('GET', '/api/sleep')).json();
  const url = '/api/sleep/2026-01-05';

  assert.deepEqual(await all(), { nights: [] });
  assert.equal((await call('PUT', url, { rating: 'poor' })).status, 200);
  await call('PUT', url, { rating: 'good', note: 'ok' });
  assert.deepEqual((await all()).nights, [{ night: '2026-01-05', rating: 'good', note: 'ok' }]);

  for (const bad of [{}, { rating: 'great' }, { rating: 'good', note: 5 }])
    assert.equal((await call('PUT', url, bad)).status, 400);
  assert.equal((await call('PUT', '/api/sleep/2026-02-30', { rating: 'good' })).status, 400);

  await call('DELETE', url);
  assert.equal((await all()).nights.length, 0);

  const days = async () => (await (await call('GET', '/api/fitness')).json()).days;
  const day = '/api/fitness/2026-01-05';
  await call('PUT', day, { done: true });
  assert.deepEqual(await days(), [{ day: '2026-01-05', done: true }]);
  await call('PUT', day, { done: false });
  assert.deepEqual(await days(), [{ day: '2026-01-05', done: false }]);
  assert.equal((await call('PUT', day, { done: 'yes' })).status, 400);
  assert.equal((await call('PUT', '/api/fitness/2026-02-30', { done: true })).status, 400);
  await call('DELETE', day);
  assert.deepEqual(await days(), []);
  await call('PUT', '/api/mood/2026-01-05', { mood: 'excellent' });
  assert.deepEqual(await (await call('GET', '/api/mood')).json(), { days: [{ day: '2026-01-05', mood: 'excellent' }] });
  assert.equal((await call('PUT', '/api/mood/2026-01-05', { mood: 'great' })).status, 400);
  assert.equal((await call('DELETE', '/api/mood/2026-01-05')).status, 200);
  assert.deepEqual(await (await call('GET', '/api/mood')).json(), { days: [] });
  assert.equal((await call('GET', '/mood.html')).status, 200);
  assert.equal((await call('GET', '/fitness.html')).status, 200);

  assert.equal((await call('GET', '/')).status, 200);
  assert.equal((await call('GET', '/..%2fserver.js')).status, 404);

  const req = request({ port, host: '127.0.0.1', path: '/api/sleep', headers: { Host: 'evil.example' } }).end();
  const [res] = await once(req, 'response');
  res.resume();
  assert.equal(res.statusCode, 403);
});
