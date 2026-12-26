// The Week / Month switch with previous and next arrows, shared by every tracker page.
import { addDays, nextPeriod, periodOf, previousPeriod } from './dates.js';
import { $, shortDay, today } from './ui.js';

const monthName = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });

// selectedDate() is the date in the form. onChange runs when the reader moves to another period.
export function createPeriod({ selectedDate, onChange }) {
  let kind = 'week';
  let period = periodOf(kind, today());

  function set(next) {
    period = next;
    const { start, days } = period;
    $('period').textContent = kind === 'week'
      ? `${shortDay(start)} to ${shortDay(addDays(start, 6))}`
      : monthName.format(new Date(`${start}T00:00:00Z`));
    $('next').disabled = addDays(start, days) > today();
    $('previous').setAttribute('aria-label', `Previous ${kind}`);
    $('next').setAttribute('aria-label', `Next ${kind}`);
  }

  // The Today page only has weeks, so it leaves the switch out.
  $('kind')?.addEventListener('change', (e) => {
    kind = e.target.value;
    // Stay near what was on screen: the selected day if visible, else the period's own dates.
    const end = addDays(period.start, period.days - 1);
    const day = selectedDate();
    set(periodOf(kind, day >= period.start && day <= end ? day : end > today() ? today() : end));
    onChange();
  });
  $('previous').addEventListener('click', () => { set(previousPeriod(kind, period)); onChange(); });
  $('next').addEventListener('click', () => { set(nextPeriod(kind, period)); onChange(); });
  set(period);

  return {
    get kind() { return kind; },
    get current() { return period; },
    includes: (date) => date >= period.start && date < addDays(period.start, period.days),
    show(date) { set(periodOf(kind, date > today() ? today() : date)); },
  };
}
