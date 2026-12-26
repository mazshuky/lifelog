import { addDays } from './dates.js';
import { MOODS, countMoods, describePattern } from './mood.js';
import { createPeriod } from './period.js';
import { canEdit } from './store.js';
import { createTapLog } from './tap-log.js';
import { $, drawCalendar, drawCounts, make, markSelected, nice, onResize, shortDay, svgEl, title } from './ui.js';

const view = createPeriod({ selectedDate: () => $('day').value, onChange: render });

const tracker = createTapLog({
  table: 'mood',
  field: 'mood',
  options: MOODS.map((mood) => ({ value: mood, name: title(mood), className: mood })),
  onChange: (date) => { view.show(date); render(); },
});

function render() {
  const { log } = tracker;
  const { kind, current: period } = view;
  const { start, days } = period;

  $('pattern').replaceChildren(...describePattern(log, kind, period).map((line) => make('p', { textContent: line })));
  const counts = countMoods(log, period);
  drawCounts(MOODS.toReversed().map((mood) => ({ className: mood, name: title(mood), count: counts[mood] })));
  drawCalendar({
    start, days, onPick: canEdit && tracker.select,
    describe: (date) => log.has(date) && {
      className: log.get(date),
      word: { average: 'Avg', excellent: 'Exc' }[log.get(date)] ?? title(log.get(date)),
      about: title(log.get(date)),
    },
  });
  markSelected($('day').value);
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

await tracker.load();
onResize($('line'), render);
