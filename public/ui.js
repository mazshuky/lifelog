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

// Redrawing replaces the buttons, so put the keyboard focus back on the same one.
export function keepFocus(host, draw) {
  const key = host.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  draw();
  if (key) host.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
}

let filter = null; // className of the answer to show on its own

// Fades every day that doesn't have the chosen answer.
export function applyFilter() {
  for (const el of document.querySelectorAll('#calendar > *, .dot')) el.classList.toggle('faded', filter !== null && el.dataset.option !== filter);
  for (const el of $('stats').children) el.setAttribute('aria-pressed', el.dataset.key === filter);
}

// One button per answer, which shows just those days.
export function drawCounts(options) {
  if (!options.some((o) => o.className === filter && o.count)) filter = null;
  keepFocus($('stats'), () => $('stats').replaceChildren(...options.map(({ className, name, count }) => {
    const button = make('button', {
      type: 'button', className: 'stat', disabled: !count, title: `Show only ${name}`,
      onclick: () => { filter = filter === className ? null : className; applyFilter(); },
    }, make('span', { className: 'stat-name' }, make('span', { className: `swatch ${className}` }), name), make('strong', { textContent: count }));
    button.dataset.key = className;
    return button;
  })));
}

export function drawTracker(tracker, { view, selected, pick }) {
  const { start, days } = view.current;
  keepFocus($('calendar'), () => $('calendar').replaceChildren(...Array.from({ length: days }, (_, i) => {
    const date = addDays(start, i);
    const option = tracker.option(date);
    const about = `${nice(date)}: ${option?.name ?? 'not logged'}`;
    const day = make('button', {
      type: 'button', className: option?.className ?? 'blank', title: about, disabled: date > today(), onclick: () => pick(date),
      textContent: i === 0 || date.endsWith('-01') ? shortDay(date) : Number(date.slice(8)),
    });
    // Colours can look alike to some people, so the value is also written out.
    if (option) day.append(make('small', { textContent: option.short ?? option.name }));
    day.classList.toggle('just-saved', tracker.justSaved === date);
    day.dataset.key = date;
    day.dataset.option = option?.className ?? '';
    day.setAttribute('aria-label', about);
    day.setAttribute('aria-pressed', date === selected());
    if (i === 0) day.style.gridColumnStart = weekday(date) + 1;
    return day;
  })));
  applyFilter();
}
