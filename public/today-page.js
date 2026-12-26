import { addDays } from './dates.js';
import { createDayForm } from './day-form.js';
import { createPeriod } from './period.js';
import { canEdit } from './store.js';
import { TRACKERS } from './tracker-list.js';
import { createTracker } from './trackers.js';
import { $, make, nice, today } from './ui.js';

const trackers = TRACKERS.map(createTracker);
const view = createPeriod({ selectedDate: () => form.date(), onChange: render });
const form = createDayForm({ trackers, onChange: (date) => { view.show(date); render(); } });

function render() {
  const date = form.date();
  const done = trackers.filter((t) => t.row(date)).length;
  $('progress').textContent = done === trackers.length ? 'All logged.' : `${done} of ${trackers.length} logged.`;

  const dates = Array.from({ length: 7 }, (_, i) => addDays(view.current.start, i));
  $('week').replaceChildren(
    make('thead', {}, make('tr', {}, make('td'), ...dates.map((day) => {
      const cell = make('th', { scope: 'col' }, nice(day).split(/[ ,]/)[0], make('span', { textContent: Number(day.slice(8)) }));
      if (canEdit && day === date) cell.className = 'selected';
      if (day === today()) cell.setAttribute('aria-current', 'date');
      return cell;
    }))),
    make('tbody', {}, ...trackers.map((tracker) => make('tr', {},
      make('th', { scope: 'row' }, make('a', { href: tracker.type.page }, make('span', { className: 'icon', textContent: tracker.type.icon, ariaHidden: 'true' }), tracker.type.name)),
      ...dates.map((day) => {
        const option = tracker.option(day);
        const about = `${tracker.type.name}, ${nice(day)}: ${option?.name ?? 'not logged'}`;
        const box = make(canEdit ? 'button' : 'div', { className: `box ${option?.className ?? 'blank'}`, title: about, textContent: option ? option.short ?? option.name : '' });
        if (canEdit) {
          Object.assign(box, { type: 'button', disabled: day > today(), onclick: () => form.select(day) });
          box.setAttribute('aria-label', about);
        } else box.classList.toggle('future', day > today());
        return make('td', {}, box);
      })))));
}

form.load();
