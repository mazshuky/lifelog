import { createDayForm } from './day-form.js';
import { createPeriod } from './period.js';
import { canEdit } from './store.js';
import { SLEEP } from './tracker-list.js';
import { createTracker } from './trackers.js';
import { $, drawCounts, drawTracker, make, nice } from './ui.js';

const tracker = createTracker(SLEEP);
const view = createPeriod({ selectedDate: () => form.date(), onChange: render });
const form = createDayForm({ trackers: [tracker], onChange: (date) => { view.show(date); render(); } });

function render() {
  drawCounts(tracker.count(view.includes).toReversed());
  drawTracker(tracker, view.current, canEdit && form);

  // Visitors never receive notes, so this stays hidden for them.
  const noted = tracker.dates().filter((date) => view.includes(date) && tracker.row(date).note).toReversed();
  $('notes').hidden = !noted.length;
  $('note-list').replaceChildren(...noted.map((date) => {
    const option = tracker.option(date);
    return make('li', {},
      make('button', { type: 'button', className: 'link', textContent: nice(date), onclick: () => form.select(date) }),
      make('span', { className: 'rated' }, make('span', { className: `swatch ${option.className}` }), option.name),
      make('p', { textContent: tracker.row(date).note }));
  }));
}

form.load();
