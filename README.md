# lifelog
My personal site for tracking habits: sleep, fitness, mood and reading. It is a static site
on GitHub Pages, with login and storage in Supabase. Still a work in progress, but usable. 

## View
Feel free to visit https://mazshuky.github.io/lifelog/

## Your data
Anyone can view the ratings, but only the owner can add, change or delete them,
and sleep notes are only shown to the owner. The rules in `supabase/` enforce this
in the database.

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
