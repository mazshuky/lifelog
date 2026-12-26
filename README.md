# lifelog

A personal site for tracking habits. So far: sleep, fitness and mood.

## Run

Needs Node 22.13 or newer. There is nothing to install.

    npm start        # http://localhost:3000
    npm run dev      # same, restarts on changes
    npm test

## Your data

Everything is in `data/lifelog.db` (SQLite, ignored by git). To back up, stop the
server and copy that file.

| Variable     | Default           |                                    |
|--------------|-------------------|------------------------------------|
| `PORT`       | `3000`            |                                    |
| `HOST`       | `127.0.0.1`       | `0.0.0.0` exposes it on your network |
| `LIFELOG_DB` | `data/lifelog.db` |                                    |

There is no login. Anyone who can reach the server can read and change your log,
so add authentication before putting it on the internet.

## Layout

- `server.js`: static files, JSON API, database
- `public/sleep.js`: sleep logic and validation, shared by browser and server
- `public/mood.js`: mood pattern summary
- `public/*-page.js`: one script per page
- `public/period.js`: the week and month switch
- `public/tap-log.js`: the one-tap form that fitness and mood share
- `public/ui.js`, `public/dates.js`: calendar, API and date helpers they share

Each night is rated poor, average or good, with an optional note, and filed under
the date you woke up. Fitness is a yes or no per date.
Mood is poor, average, good or excellent per date. Each habit gets its own
table, page and `/api/<habit>` route.
