import { addDays } from './dates.js';
import { startPage } from './page.js';
import { MOOD, TRACKERS } from './tracker-list.js';
import { $, keepFocus, make, nice, today } from './ui.js';

startPage(TRACKERS, ({ trackers, view, form, selected, pick }) => {
  const date = form.date();
  const done = trackers.filter((t) => t.row(date)).length;
  $('progress').textContent = done === trackers.length ? 'All logged.' : `${done} of ${trackers.length} logged.`;
  // The top of the page takes on the day's mood.
  document.body.dataset.mood = trackers.find((t) => t.type === MOOD).option(date)?.value ?? '';

  const dates = Array.from({ length: 7 }, (_, i) => addDays(view.current.start, i));
  keepFocus($('week'), () => $('week').replaceChildren(
    make('thead', {}, make('tr', {}, make('td'), ...dates.map((day) => {
      const cell = make('th', { scope: 'col' }, nice(day).split(/[ ,]/)[0], make('span', { textContent: Number(day.slice(8)) }));
      if (day === selected()) cell.className = 'selected';
      if (day === today()) cell.setAttribute('aria-current', 'date');
      return cell;
    }))),
    make('tbody', {}, ...trackers.map((tracker) => {
      const { icon, name, page, table } = tracker.type;
      const emoji = make('span', { className: 'icon', textContent: icon });
      emoji.setAttribute('aria-hidden', 'true');
      return make('tr', {},
        make('th', { scope: 'row' }, make('a', { href: page }, emoji, name)),
        ...dates.map((day) => {
          const option = tracker.option(day);
          const about = `${name}, ${nice(day)}: ${option?.name ?? 'not logged'}`;
          const box = make('button', {
            type: 'button', className: `box ${option?.className ?? 'blank'}`, title: about,
            textContent: option ? option.short ?? option.name : '', disabled: day > today(), onclick: () => pick(day),
          });
          box.classList.toggle('just-saved', tracker.justSaved === day);
          box.dataset.key = `${table} ${day}`;
          box.setAttribute('aria-label', about);
          return make('td', {}, box);
        }));
    }))));
});
