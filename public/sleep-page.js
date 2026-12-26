import { startPage } from './page.js';
import { SLEEP } from './tracker-list.js';
import { $, drawCounts, drawTracker, make, nice } from './ui.js';

startPage([SLEEP], (page) => {
  const { trackers: [tracker], view, pick } = page;
  drawCounts(tracker.count(view.includes).toReversed());
  drawTracker(tracker, page);

  // Visitors never receive notes, so this stays hidden for them.
  const noted = tracker.dates().filter((date) => view.includes(date) && tracker.row(date).note).toReversed();
  $('notes').hidden = !noted.length;
  $('note-list').replaceChildren(...noted.map((date) => {
    const option = tracker.option(date);
    return make('li', {},
      make('button', { type: 'button', className: 'link', textContent: nice(date), onclick: () => pick(date) }),
      make('span', { className: 'rated' }, make('span', { className: `swatch ${option.className}` }), option.name),
      make('p', { textContent: tracker.row(date).note }));
  }));
});
