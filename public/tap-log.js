// The "pick a date, tap an answer" form used by trackers with one value per day.
import { isDate } from './dates.js';
import { $, api, make, nice, today } from './ui.js';

// options: [{ value, name, className }]. onChange runs after a save and when the date changes.
export function createTapLog({ url, field, options, onChange }) {
  const log = new Map(); // date -> value
  const buttons = new Map(options.map(({ value, name, className }) => [value,
    make('button', { type: 'button', className: `answer-${className}`, textContent: name, onclick: () => answer(value) })]));
  $('answers').replaceChildren(...buttons.values());

  function showError(message = '') {
    $('error').textContent = message;
    $('error').hidden = !message;
  }

  function show() {
    const date = $('day').value;
    for (const [value, button] of buttons) button.setAttribute('aria-pressed', log.get(date) === value);
    $('hint').textContent = log.has(date) ? 'Saved. Press it again to clear.' : '';
  }

  async function answer(value) {
    const date = $('day').value;
    if (!isDate(date)) return showError('Pick a valid date.');
    if (date > today()) return showError("That date hasn't happened yet.");
    showError();
    for (const b of buttons.values()) b.disabled = true;
    try {
      if (log.get(date) === value) {
        await api('DELETE', `${url}/${date}`);
        log.delete(date);
      } else {
        await api('PUT', `${url}/${date}`, { [field]: value });
        log.set(date, value);
      }
      show();
      onChange(date);
    } catch (err) {
      showError(`${nice(date)} wasn't saved. ${err.message}`);
    } finally {
      for (const b of buttons.values()) b.disabled = false;
      buttons.get(value).focus();
    }
  }

  function changeDate() {
    showError();
    show();
    if (isDate($('day').value)) onChange($('day').value);
  }
  $('day').addEventListener('change', changeDate);

  return {
    log,
    select(date) {
      $('day').value = date;
      changeDate();
      $('day').scrollIntoView({ block: 'nearest' });
    },
    async load() {
      try {
        const { days } = await api('GET', url);
        for (const entry of days) log.set(entry.day, entry[field]);
        $('day').value = $('day').max = today();
        $('page').hidden = false;
        changeDate();
      } catch (err) {
        $('page').hidden = true;
        $('empty').textContent = err.message;
        $('empty').hidden = false;
      }
    },
  };
}
