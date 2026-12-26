import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { isDate } from './public/dates.js';
import { MOODS } from './public/mood.js';
import { validateNight } from './public/sleep.js';

const root = dirname(fileURLToPath(import.meta.url));
const publicDir = join(root, 'public');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const fail = (status, message) => Object.assign(new Error(message), { status });

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 10_000) throw fail(413, 'Request is too large.');
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { /* handled below */ }
  if (!body || typeof body !== 'object') throw fail(400, 'Expected a JSON object.');
  return body;
}

export function createApp({ dbPath, loopbackOnly = true }) {
  if (dbPath !== ':memory:') mkdirSync(dirname(resolve(dbPath)), { recursive: true });
  const db = new DatabaseSync(dbPath);
  // The first version stored times and a 1 to 5 quality. Keep that table under another name.
  const outdated = db.prepare("SELECT 1 FROM pragma_table_info('sleep') WHERE name = 'asleep'").get();
  db.exec('BEGIN IMMEDIATE');
  if (outdated) db.exec('ALTER TABLE sleep RENAME TO sleep_times');
  // Fitness used to be called exercise.
  if (db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'exercise'").get())
    db.exec('ALTER TABLE exercise RENAME TO fitness');
  db.exec(`
    CREATE TABLE IF NOT EXISTS sleep (
      night  TEXT PRIMARY KEY,  -- date you woke up
      rating TEXT NOT NULL CHECK (rating IN ('poor', 'average', 'good')),
      note   TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS fitness (
      day  TEXT PRIMARY KEY,
      done INTEGER NOT NULL CHECK (done IN (0, 1))
    );
    CREATE TABLE IF NOT EXISTS mood (
      day  TEXT PRIMARY KEY,
      mood TEXT NOT NULL CHECK (mood IN ('poor', 'average', 'good', 'excellent'))
    );
  `);
  if (outdated) db.exec(`
    INSERT INTO sleep (night, rating, note)
    SELECT night, CASE WHEN quality <= 2 THEN 'poor' WHEN quality = 3 THEN 'average' ELSE 'good' END, note
    FROM sleep_times WHERE quality IS NOT NULL
  `);
  db.exec('COMMIT');

  async function api(req, path) {
    const route = `${req.method} ${path}`;
    if (route === 'GET /api/sleep') {
      return { nights: db.prepare('SELECT * FROM sleep ORDER BY night').all() };
    }
    const night = path.match(/^\/api\/sleep\/(\d{4}-\d{2}-\d{2})$/)?.[1];
    if (night && req.method === 'PUT') {
      const { rating, note = '' } = await readJson(req);
      const entry = { night, rating, note };
      const problem = validateNight(entry);
      if (problem) throw fail(400, problem);
      db.prepare('INSERT OR REPLACE INTO sleep (night, rating, note) VALUES (?, ?, ?)')
        .run(night, rating, note);
      return entry;
    }
    if (night && req.method === 'DELETE') {
      db.prepare('DELETE FROM sleep WHERE night = ?').run(night);
      return {};
    }
    if (route === 'GET /api/fitness') {
      const days = db.prepare('SELECT * FROM fitness ORDER BY day').all();
      return { days: days.map(({ day, done }) => ({ day, done: done === 1 })) };
    }
    const day = path.match(/^\/api\/fitness\/(\d{4}-\d{2}-\d{2})$/)?.[1];
    if (day && req.method === 'PUT') {
      const { done } = await readJson(req);
      if (!isDate(day)) throw fail(400, 'Pick a valid date.');
      if (typeof done !== 'boolean') throw fail(400, 'Answer yes or no.');
      db.prepare('INSERT OR REPLACE INTO fitness (day, done) VALUES (?, ?)').run(day, done ? 1 : 0);
      return { day, done };
    }
    if (day && req.method === 'DELETE') {
      db.prepare('DELETE FROM fitness WHERE day = ?').run(day);
      return {};
    }
    if (route === 'GET /api/mood') {
      return { days: db.prepare('SELECT * FROM mood ORDER BY day').all() };
    }
    const moodDay = path.match(/^\/api\/mood\/(\d{4}-\d{2}-\d{2})$/)?.[1];
    if (moodDay && req.method === 'PUT') {
      const { mood } = await readJson(req);
      if (!isDate(moodDay)) throw fail(400, 'Pick a valid date.');
      if (!MOODS.includes(mood)) throw fail(400, 'Choose poor, average, good or excellent.');
      db.prepare('INSERT OR REPLACE INTO mood (day, mood) VALUES (?, ?)').run(moodDay, mood);
      return { day: moodDay, mood };
    }
    if (moodDay && req.method === 'DELETE') {
      db.prepare('DELETE FROM mood WHERE day = ?').run(moodDay);
      return {};
    }
    throw fail(404, 'Not found.');
  }

  const server = createServer(async (req, res) => {
    const send = (status, type, body) => {
      res.writeHead(status, {
        'Content-Type': type,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
      });
      res.end(body);
    };
    const isApi = req.url.startsWith('/api/');
    try {
      // Stops other websites reaching a local server through DNS rebinding.
      if (loopbackOnly && !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? ''))
        throw fail(403, 'Unknown host.');
      let path;
      try { path = decodeURIComponent(req.url.split('?')[0]); } catch { throw fail(400, 'Bad URL.'); }
      if (isApi) return send(200, 'application/json', JSON.stringify(await api(req, path)));
      if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405, 'Method not allowed.');
      const file = resolve(publicDir, `.${path === '/' ? '/index.html' : path}`);
      const type = types[extname(file)];
      if (!type || !file.startsWith(publicDir + sep)) throw fail(404, 'Not found.');
      const body = await readFile(file).catch(() => { throw fail(404, 'Not found.'); });
      send(200, type, body);
    } catch (err) {
      if (!err.status) console.error(err);
      const message = err.status ? err.message : 'Something went wrong on the server.';
      if (isApi) send(err.status ?? 500, 'application/json', JSON.stringify({ error: message }));
      else send(err.status ?? 500, 'text/plain; charset=utf-8', message);
    }
  });
  server.on('close', () => db.close());
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '127.0.0.1';
  createApp({
    dbPath: process.env.LIFELOG_DB ?? join(root, 'data', 'lifelog.db'),
    loopbackOnly: ['127.0.0.1', 'localhost', '::1'].includes(host),
  }).listen(port, host, () => console.log(`lifelog is running at http://localhost:${port}`));
}
