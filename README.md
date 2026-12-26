# lifelog

A personal site for tracking habits: sleep, fitness, mood and reading. It is a static site
on GitHub Pages, with login and storage in Supabase.

## Set up

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run `supabase/schema.sql`.
3. In **Authentication > Users**, add a user with your email and a strong password,
   and auto-confirm it.
4. In **SQL Editor**, run `supabase/public-read.sql`. It makes the log viewable by
   anyone, except for sleep notes. Skip it to keep everything private.
5. In the **Authentication** settings, turn off **Allow new users to sign up**.
6. From the **Connect** dialog, copy the project URL and publishable key into
   `public/config.js`. Never use the secret key there.
7. On GitHub, in **Settings > Pages**, set the source to **GitHub Actions**.
   Every push to `main` then runs the tests and publishes the site.

## Work on it locally

Needs Node 22 or newer. There is nothing to install.

    npm start        # http://localhost:3000, using the same online log
    npm test

## Your data

Anyone can view the ratings, but only the owner can add, change or delete them,
and sleep notes are only shown to the owner. The rules in `supabase/` enforce this
in the database. Your login is remembered in the browser, so log out on shared
devices.

## Layout

- `public/*-page.js`: one script per page
- `public/store.js`: login and storage
- `public/period.js`: the week and month switch
- `public/tracker-list.js`: what each tracker asks, used by the menu and Today page
- `public/trackers.js`: loading and saving a tracker's days
- `public/menu.js`: the menu
- `public/page.js`: what every page shares
- `public/day-card.js`: everything logged on one picked day
- `public/day-form.js`: the tap-to-save form
- `public/mood.js`: the mood pattern summary
- `public/ui.js`, `public/dates.js`: calendar and date helpers
- `public/vendor/`: the Supabase client, copied in unmodified
- `server.js`: local preview only

Each night is filed under the date you woke up. Each habit gets its own table,
access rules, an entry in `tracker-list.js` and a page.
