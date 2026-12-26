// Everything logged on one day, opened by picking a day in a calendar.
import { canEdit } from './store.js';
import { TRACKERS } from './tracker-list.js';
import { createTracker } from './trackers.js';
import { $, make, nice } from './ui.js';

// `trackers` are the ones the page already loads. The rest are fetched when first needed.
export function createDayCard({ trackers, view, form, onClose }) {
  const all = TRACKERS.map((type) => trackers.find((t) => t.type === type) ?? createTracker(type));
  let others = null; // the request for the trackers this page doesn't load itself
  let ready = false; // until it's answered, a missing entry might just not be here yet
  let date = null;

  function close() {
    date = null;
    $('day-card').hidden = true;
  }

  function draw(...content) {
    const heading = make('h2', { textContent: nice(date) });
    const x = make('button', { type: 'button', className: 'quiet close', textContent: '×', onclick: () => { close(); onClose(); } });
    x.setAttribute('aria-label', 'Close');
    $('day-card').replaceChildren(make('div', { className: 'card-top' }, heading, x), ...content);
    $('day-card').hidden = false;
  }

  function drawDay() {
    const items = all.map((tracker) => {
      const { icon, name } = tracker.type;
      const option = tracker.option(date);
      const emoji = make('span', { className: 'icon', textContent: icon });
      emoji.setAttribute('aria-hidden', 'true');
      return make('li', {}, emoji, make('span', { textContent: name }),
        make('span', { className: option ? `chip ${option.className}` : 'muted', textContent: option?.name ?? 'Not logged' }));
    });
    const notes = all.map((t) => t.row(date)?.note).filter(Boolean).map((note) => make('p', { className: 'card-note', textContent: note }));
    const edit = make('button', { type: 'button', className: 'link', textContent: 'Edit this day', onclick: () => form.focus() });
    draw(make('ul', {}, ...items), ...notes, ...(canEdit ? [edit] : []));
  }

  return {
    // The day to outline: the one in the owner's form, or the one a visitor opened.
    selected: () => (canEdit ? form.date() : date),
    async open(day) {
      date = day;
      if (!ready) draw(make('p', { className: 'muted', textContent: 'Loading…' }));
      try {
        others ??= Promise.all(all.filter((t) => !trackers.includes(t)).map((t) => t.load()));
        await others;
        ready = true;
        if (date === day) drawDay();
      } catch (err) {
        others = null;
        if (date === day) draw(make('p', { textContent: err.message }));
      }
      if (date === day) $('day-card').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    // Keeps an open card in step with the page.
    refresh() {
      if (!date) return;
      if (canEdit) date = form.date();
      if (!view.includes(date)) close();
      else if (ready) drawDay();
    },
  };
}
