import { createPeriod } from './period.js';
import { canEdit } from './store.js';
import { createTapLog } from './tap-log.js';
import { $, drawCalendar, drawCounts, make, markSelected, svgEl } from './ui.js';

const view = createPeriod({ selectedDate: () => $('day').value, onChange: render });

const tracker = createTapLog({
  table: 'fitness',
  field: 'done',
  options: [{ value: true, name: 'Yes', className: 'yes' }, { value: false, name: 'No', className: 'no' }],
  onChange: (date) => { view.show(date); render(); },
});

function render() {
  const { log } = tracker;
  const { start, days } = view.current;
  const values = [...log].filter(([date]) => view.includes(date)).map(([, done]) => done);
  drawCounts([
    { className: 'yes', name: 'Yes', count: values.filter((v) => v).length },
    { className: 'no', name: 'No', count: values.filter((v) => !v).length },
  ]);
  drawCalendar({
    start, days, onPick: canEdit && tracker.select,
    describe: (date) => log.has(date) && (log.get(date)
      ? { className: 'yes', word: 'Yes', about: 'exercised' }
      : { className: 'no', word: 'No', about: 'no exercise' }),
  });
  markSelected($('day').value);
  drawPie(values.filter((v) => v).length, values.length);
}

function drawPie(yes, total) {
  if (!total) {
    $('pie').replaceChildren(make('p', { className: 'muted', textContent: `Nothing logged this ${view.kind}.` }));
    return;
  }
  const share = yes / total;
  const percent = Math.round(share * 100);
  const svg = svgEl('svg', { viewBox: '-100 -100 200 200', role: 'img', 'aria-label': `Yes ${percent}%, no ${100 - percent}%` });
  if (share === 0 || share === 1) {
    // An arc can't draw a full circle.
    svg.append(svgEl('circle', { class: share ? 'slice-yes' : 'slice-no', r: 98 }));
  } else {
    // Yes runs clockwise from the top; no fills the rest.
    const angle = share * 2 * Math.PI;
    const end = `${98 * Math.sin(angle)},${-98 * Math.cos(angle)}`;
    svg.append(
      svgEl('path', { class: 'slice-yes', d: `M0,0L0,-98A98,98 0 ${share > 0.5 ? 1 : 0} 1 ${end}z` }),
      svgEl('path', { class: 'slice-no', d: `M0,0L${end}A98,98 0 ${share < 0.5 ? 1 : 0} 1 0,-98z` }));
  }
  const label = (className, name, value) => make('li', {},
    make('span', { className: `swatch ${className}` }), `${name} `, make('strong', { textContent: `${value}%` }));
  $('pie').replaceChildren(svg, make('ul', {}, label('yes', 'Yes', percent), label('no', 'No', 100 - percent)));
}

tracker.load();
