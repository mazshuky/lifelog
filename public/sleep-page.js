import { RATINGS, countRatings, validateNight } from './sleep.js';
import { isDate } from './dates.js';
import { createPeriod } from './period.js';
import { $, drawCalendar, drawCounts, make, markSelected, nice, title, today } from './ui.js';
import { canEdit, connect, list, put, remove as removeRow, showLoadError } from './store.js';

const form = $('entry');
const fields = form.elements;
const state = { nights: [] };
const view = createPeriod({ selectedDate: () => fields.night.value, onChange: render });

/* ---- Entry form ---- */

$('rating').append(...RATINGS.map((rating) => make('label', {},
  make('input', { type: 'radio', name: 'rating', value: rating }), make('span', { textContent: title(rating) }))));

let editing = false; // whether the form holds an already saved night

const readForm = () => ({
  night: fields.night.value,
  rating: fields.rating.value,
  note: fields.note.value.trim(),
});

function showError(message = '') {
  $('error').textContent = message;
  $('error').hidden = !message;
}

function loadForm(date) {
  const saved = state.nights.find((n) => n.night === date);
  fields.night.value = date;
  fields.night.max = today();
  for (const radio of fields.rating) radio.checked = radio.value === saved?.rating;
  fields.note.value = saved?.note ?? '';
  editing = Boolean(saved);
  $('entry-title').textContent = saved ? 'Edit night' : 'Log a night';
  form.querySelector('.primary').textContent = saved ? 'Update night' : 'Save night';
  showError();
  view.show(date);
  render();
}

function open(date) {
  loadForm(date);
  form.scrollIntoView({ block: 'nearest' });
  ([...fields.rating].find((r) => r.checked) ?? fields.rating[0]).focus();
}

fields.night.addEventListener('change', () => {
  // Load the picked date, but keep an unsaved entry when only its date is being corrected.
  if (!isDate(fields.night.value)) return;
  if (editing || state.nights.some((n) => n.night === fields.night.value)) loadForm(fields.night.value);
  else { view.show(fields.night.value); render(); }
});
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const entry = readForm();
  const problem = validateNight(entry) ?? (entry.night > today() ? "That date hasn't happened yet." : null);
  if (problem) return showError(problem);
  const button = form.querySelector('.primary');
  button.disabled = true;
  try {
    await save(entry);
    loadForm(entry.night);
    toast(`Saved ${nice(entry.night)}`);
  } catch (err) {
    showError(err.message);
  } finally {
    button.disabled = false;
  }
});

async function save(entry) {
  await put('sleep', 'night', entry);
  state.nights = [...state.nights.filter((n) => n.night !== entry.night), entry]
    .sort((a, b) => a.night.localeCompare(b.night));
  render();
}

async function remove(night) {
  try {
    await removeRow('sleep', 'night', night.night);
    state.nights = state.nights.filter((n) => n.night !== night.night);
    render();
    if (fields.night.value === night.night) loadForm(night.night);
    toast(`Deleted ${nice(night.night)}`, async () => {
      await save(night);
      if (fields.night.value === night.night) loadForm(night.night);
    });
  } catch (err) {
    toast(err.message);
  }
}

/* ---- Toast ---- */

let toastTimer;
function toast(message, undo) {
  const [text, button] = $('toast').children;
  text.textContent = message;
  button.hidden = !undo;
  button.onclick = async () => {
    $('toast').hidden = true;
    try { await undo(); } catch (err) { toast(err.message); }
  };
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, undo ? 10000 : 4000);
}

/* ---- Review ---- */

function render() {
  const { start, days } = view.current;
  const nights = state.nights.filter((n) => view.includes(n.night));
  $('nights').hidden = !nights.length;
  $('empty').hidden = nights.length > 0;
  $('empty').textContent = `Nothing logged this ${view.kind}.`;

  const counts = countRatings(nights);
  drawCounts(RATINGS.toReversed().map((rating) => ({ className: rating, name: title(rating), count: counts[rating] })));

  const byDate = new Map(nights.map((n) => [n.night, n]));
  drawCalendar({
    start, days, onPick: canEdit && open,
    describe: (date) => {
      const n = byDate.get(date);
      return n && {
        className: n.rating,
        word: n.rating === 'average' ? 'Avg' : title(n.rating),
        about: title(n.rating) + (n.note ? `. ${n.note}` : ''),
      };
    },
  });
  markSelected(fields.night.value);

  $('rows').replaceChildren(...nights.toReversed().map((n) => {
    const action = (name, fn) => {
      const b = make('button', { type: 'button', className: 'quiet', textContent: name, onclick: fn });
      b.setAttribute('aria-label', `${name} ${nice(n.night)}`);
      return b;
    };
    return make('tr', {},
      make('td', { textContent: nice(n.night) }),
      make('td', { textContent: title(n.rating) }),
      ...(canEdit ? [
        make('td', { className: 'note', textContent: n.note }),
        make('td', {}, action('Edit', () => open(n.night)), action('Delete', () => remove(n))),
      ] : []));
  }));
}

try {
  await connect();
  state.nights = await list('sleep', 'night', canEdit ? 'night,rating,note' : 'night,rating');
  $('page').hidden = false;
  loadForm(today());
} catch (err) {
  showLoadError(err);
}
