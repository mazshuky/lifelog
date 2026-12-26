import { createDayForm } from './day-form.js';
import { createPeriod } from './period.js';
import { canEdit } from './store.js';
import { FITNESS } from './tracker-list.js';
import { createTracker } from './trackers.js';
import { $, drawCounts, drawTracker, make, svgEl } from './ui.js';

const tracker = createTracker(FITNESS);
const view = createPeriod({ selectedDate: () => form.date(), onChange: render });
const form = createDayForm({ trackers: [tracker], onChange: (date) => { view.show(date); render(); } });

function render() {
  const counts = tracker.count(view.includes);
  const [yes, no] = counts.map((o) => o.count);
  drawCounts(counts);
  drawTracker(tracker, view.current, canEdit && form);
  drawPie(yes, yes + no);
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

form.load();
