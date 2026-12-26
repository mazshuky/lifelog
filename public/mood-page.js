import { addDays } from './dates.js';
import { createDayForm } from './day-form.js';
import { MOODS, describePattern } from './mood.js';
import { createPeriod } from './period.js';
import { canEdit } from './store.js';
import { MOOD } from './tracker-list.js';
import { createTracker } from './trackers.js';
import { $, drawCounts, drawTracker, make, nice, onResize, shortDay, svgEl, title } from './ui.js';

const tracker = createTracker(MOOD);
const view = createPeriod({ selectedDate: () => form.date(), onChange: render });
const form = createDayForm({ trackers: [tracker], onChange: (date) => { view.show(date); render(); } });

function render() {
  const log = tracker.values();
  $('pattern').replaceChildren(...describePattern(log, view.kind, view.current).map((line) => make('p', { textContent: line })));
  drawCounts(tracker.count(view.includes).toReversed());
  drawTracker(tracker, view.current, canEdit && form);
  drawLine(log);
}

function drawLine(log) {
  const { kind, current: { start, days } } = view;
  const width = $('line').clientWidth;
  const left = 72, top = 12, gap = 40;
  const step = (width - left) / days;
  const x = (i) => left + (i + 0.5) * step;
  const y = (mood) => top + (MOODS.length - 1 - MOODS.indexOf(mood)) * gap;
  const bottom = y(MOODS[0]);
  const svg = svgEl('svg', { height: bottom + 40, role: 'img', 'aria-label': 'Mood by day. The calendar above lists the same values.' });
  for (const mood of MOODS) svg.append(
    svgEl('line', { class: 'grid', x1: left, x2: width, y1: y(mood), y2: y(mood) }),
    svgEl('text', { x: 0, y: y(mood) + 4 }, title(mood)));

  let path = '', joined = false;
  const dots = [];
  const every = Math.ceil(52 / step);
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    if (i % every === 0 && x(i) + 22 <= width) svg.append(svgEl('text', { x: x(i), y: bottom + 32, 'text-anchor': 'middle' }, kind === 'week' ? nice(date).split(/[ ,]/)[0] : shortDay(date)));
    const mood = log.get(date);
    // Days that weren't logged leave a gap in the line.
    if (!mood) { joined = false; continue; }
    path += `${joined ? 'L' : 'M'}${x(i)},${y(mood)}`;
    joined = true;
    const dot = svgEl('g', { class: 'dot' });
    dot.append(
      svgEl('title', {}, `${nice(date)}: ${title(mood)}`),
      svgEl('rect', { x: x(i) - step / 2, y: 0, width: step, height: bottom + 14, fill: 'transparent' }),
      svgEl('circle', { class: `dot-${mood}`, cx: x(i), cy: y(mood), r: Math.min(6, Math.max(4, step / 3)) }));
    dots.push(dot);
  }
  svg.append(svgEl('path', { class: 'trend', d: path }), ...dots);
  $('line').replaceChildren(svg);
}

await form.load();
onResize($('line'), render);
