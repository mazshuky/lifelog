// What every page shares: the trackers it shows, the period, the form and the day card.
import { createDayCard } from './day-card.js';
import { createDayForm } from './day-form.js';
import { createPeriod } from './period.js';
import { canEdit } from './store.js';
import { createTracker } from './trackers.js';

// draw(page) runs whenever something on the page changes.
export function startPage(types, draw) {
  const trackers = types.map(createTracker);
  const view = createPeriod({ selectedDate: () => form.date(), onChange: render });
  const form = createDayForm({ trackers, onChange: (date) => { view.show(date); render(); } });
  const card = createDayCard({ trackers, view, form, onClose: render });
  const page = {
    trackers, view, form, render,
    selected: card.selected,
    pick(date) {
      if (canEdit) form.select(date);
      const opening = card.open(date);
      if (!canEdit) render();
      return opening;
    },
  };
  function render() {
    draw(page);
    card.refresh();
  }
  page.ready = form.load();
  return page;
}
