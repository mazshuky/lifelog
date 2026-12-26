import { startPage } from './page.js';
import { READING } from './tracker-list.js';
import { $, drawCounts, drawTracker } from './ui.js';

const duration = (minutes) => [
  minutes >= 60 && `${Math.floor(minutes / 60)}h`,
  minutes % 60 && `${minutes % 60}m`,
].filter(Boolean).join(' ');

startPage([READING], (page) => {
  const { trackers: [tracker], view } = page;
  const counts = tracker.count(view.includes);
  const minutes = counts.reduce((sum, o) => sum + o.value * o.count, 0);
  const days = counts.reduce((sum, o) => sum + (o.value ? o.count : 0), 0);
  const logged = counts.some((o) => o.count);
  $('total').textContent = days
    ? `Roughly ${duration(minutes)} of reading, over ${days} ${days === 1 ? 'day' : 'days'}.`
    : `${logged ? 'No reading' : 'Nothing logged'} this ${view.kind}.`;
  drawCounts(counts.toReversed());
  drawTracker(tracker, page);
});
