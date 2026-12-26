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

export async function api(method, path, body) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the lifelog server. Check that it's running, then try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong.');
  return data;
}

// items: [{ className, name, count }]
export function drawCounts(items) {
  $('stats').replaceChildren(...items.map(({ className, name, count }) => make('div', {},
    make('dt', {}, make('span', { className: `swatch ${className}` }), name),
    make('dd', { textContent: count }))));
}

// describe(date) returns { className, word, about }, or nothing for a date that isn't logged.
export function drawCalendar({ start, days, describe, onPick }) {
  $('calendar').replaceChildren(...Array.from({ length: days }, (_, i) => {
    const date = addDays(start, i);
    const entry = describe(date);
    const about = `${nice(date)}: ${entry?.about ?? 'not logged'}`;
    const day = make('button', {
      type: 'button', className: entry?.className ?? 'blank', title: about, onclick: () => onPick(date),
      textContent: i === 0 || date.endsWith('-01') ? shortDay(date) : Number(date.slice(8)),
    });
    // Colours can look alike to some people, so the value is also written out.
    if (entry) day.append(make('small', { textContent: entry.word }));
    day.disabled = date > today();
    day.dataset.date = date;
    day.setAttribute('aria-label', about);
    if (i === 0) day.style.gridColumnStart = weekday(date) + 1;
    return day;
  }));
}

export function markSelected(date) {
  for (const day of $('calendar').children) day.setAttribute('aria-pressed', day.dataset.date === date);
}
