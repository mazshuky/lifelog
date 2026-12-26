// Browser helpers shared by every tracker page.
import { addDays, weekday } from './dates.js';

export const $ = (id) => document.getElementById(id);

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const longDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const asDate = (date) => new Date(`${date}T00:00:00Z`);
export const nice = (date) => longDate.format(asDate(date));
export const shortDay = (date) => shortDate.format(asDate(date));
export const title = (s) => s[0].toUpperCase() + s.slice(1);

export const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

export const svgEl = (tag, attrs, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

// Charts are drawn at their real pixel width, so redraw when it changes.
export function onResize(host, draw) {
  let last = host.clientWidth;
  new ResizeObserver(() => {
    if (host.clientWidth && host.clientWidth !== last) { last = host.clientWidth; draw(); }
  }).observe(host);
}

// items: [{ className, name, count }]
export function drawCounts(items) {
  $('stats').replaceChildren(...items.map(({ className, name, count }) => make('div', {},
    make('dt', {}, make('span', { className: `swatch ${className}` }), name),
    make('dd', { textContent: count }))));
}

// With a form, each day is a button that selects it. Without one, the days are plain boxes.
export function drawTracker(tracker, { start, days }, form) {
  $('calendar').replaceChildren(...Array.from({ length: days }, (_, i) => {
    const date = addDays(start, i);
    const option = tracker.option(date);
    const about = `${nice(date)}: ${option?.name ?? 'not logged'}`;
    const day = make(form ? 'button' : 'div', {
      className: option?.className ?? 'blank', title: about,
      textContent: i === 0 || date.endsWith('-01') ? shortDay(date) : Number(date.slice(8)),
    });
    // Colours can look alike to some people, so the value is also written out.
    if (option) day.append(make('small', { textContent: option.short ?? option.name }));
    if (form) {
      Object.assign(day, { type: 'button', disabled: date > today(), onclick: () => form.select(date) });
      day.setAttribute('aria-pressed', date === form.date());
    } else {
      day.setAttribute('role', 'img');
      day.classList.toggle('future', date > today());
    }
    day.setAttribute('aria-label', about);
    if (i === 0) day.style.gridColumnStart = weekday(date) + 1;
    return day;
  }));
}
