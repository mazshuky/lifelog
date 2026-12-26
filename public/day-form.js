// The owner's form: a date, and a question for each tracker that saves on tap.
import './menu.js';
import { isDate } from './dates.js';
import { connect, showLoadError } from './store.js';
import { $, make, nice, today } from './ui.js';

function createQuestion(tracker, getDate, onSaved) {
  const { question, options, table, icon } = tracker.type;
  const hint = make('p', { className: 'hint' });
  hint.setAttribute('role', 'status');
  const error = make('p', { className: 'error', hidden: true });
  error.setAttribute('role', 'alert');
  const emoji = (textContent, className) => {
    const span = make('span', { className, textContent });
    span.setAttribute('aria-hidden', 'true');
    return span;
  };
  const buttons = options.map((o) => make('button', { type: 'button', className: `answer-${o.className}`, onclick: () => answer(o) },
    ...(o.face ? [emoji(o.face, 'face')] : []), o.name));
  const badge = emoji(icon, 'icon');
  const heading = make('p', { id: `${table}-question`, className: 'question' }, badge, question);
  const celebrate = (button) => {
    for (const el of [button, badge]) {
      el.classList.remove('bounce');
      void el.offsetWidth; // restarts the animation
      el.classList.add('bounce');
    }
  };
  const element = make('div', {}, heading, make('div', { className: 'segments' }, ...buttons), hint, error);
  element.setAttribute('role', 'group');
  element.setAttribute('aria-labelledby', heading.id);

  function showError(message = '') {
    error.textContent = message;
    error.hidden = !message;
  }

  function show() {
    const current = tracker.option(getDate());
    options.forEach((o, i) => buttons[i].setAttribute('aria-pressed', o === current));
    hint.textContent = current ? 'Saved. Tap it again to clear.' : 'Not logged yet.';
    showError();
  }

  // Runs one save at a time, and reports failure next to the question.
  async function attempt(date, work) {
    if (!isDate(date)) return showError('Pick a valid date.');
    if (date > today()) return showError("That date hasn't happened yet.");
    showError();
    for (const b of buttons) b.disabled = true;
    try {
      await work();
      show();
      tracker.justSaved = tracker.option(date) ? date : null;
      onSaved(date);
      tracker.justSaved = null;
      return true;
    } catch (err) {
      showError(`${nice(date)} wasn't saved. ${err.message}`);
    } finally {
      for (const b of buttons) b.disabled = false;
    }
  }

  async function answer(option) {
    const date = getDate();
    const clearing = tracker.option(date) === option;
    const before = tracker.row(date);
    const done = await attempt(date, () => (clearing ? tracker.clear(date) : tracker.save(date, { [tracker.type.field]: option.value })));
    if (done && !clearing) celebrate(buttons[options.indexOf(option)]);
    if (done && clearing && getDate() === date) {
      const undo = make('button', { type: 'button', className: 'link', textContent: 'Undo', onclick: () => attempt(date, () => tracker.save(date, before)) });
      hint.replaceChildren('Cleared. ', undo);
    }
    buttons[options.indexOf(option)].focus({ preventScroll: true });
  }

  return { element, show };
}

// An optional note on a night's sleep, offered once the night is rated.
function createNote(tracker, getDate, onSaved) {
  const element = make('div', { className: 'note' });
  let editing = null; // the date being edited

  function show() {
    const date = getDate();
    const row = tracker.row(date);
    element.hidden = !row;
    if (!row || editing === date) return;
    editing = null;
    const open = make('button', { type: 'button', className: 'link', textContent: row.note ? 'Edit note' : 'Add a note', onclick: () => edit(date, row.note ?? '') });
    element.replaceChildren(...(row.note ? [make('p', { textContent: row.note })] : []), open);
  }

  function edit(date, note) {
    editing = date;
    const text = make('textarea', { rows: 3, maxLength: 500, value: note });
    const error = make('p', { className: 'error', hidden: true });
    error.setAttribute('role', 'alert');
    const close = () => { editing = null; show(); element.querySelector('button')?.focus(); };
    const save = make('button', { type: 'button', className: 'primary', textContent: 'Save note' });
    save.addEventListener('click', async () => {
      save.disabled = true;
      try {
        await tracker.save(date, { note: text.value.trim() });
        if (getDate() === date) close();
        onSaved(date);
      } catch (err) {
        error.textContent = `Your note wasn't saved. ${err.message}`;
        error.hidden = false;
        save.disabled = false;
      }
    });
    element.replaceChildren(make('label', {}, 'Note, only visible to you', text), error,
      make('div', { className: 'actions' }, save, make('button', { type: 'button', className: 'quiet', textContent: 'Cancel', onclick: close })));
    text.focus();
  }

  return { element, show };
}

// onChange(date) runs after loading, after every save, and when the date changes.
export function createDayForm({ trackers, onChange }) {
  const input = $('day');
  const date = () => input.value;
  let openedOn = today();
  const parts = trackers.flatMap((tracker) => {
    const saved = (day) => { for (const p of parts) if (p.note) p.show(); onChange(day); };
    const question = createQuestion(tracker, date, saved);
    if (!tracker.type.ownerOnly) return [question];
    const note = createNote(tracker, date, saved);
    question.element.append(note.element);
    return [question, { ...note, note: true }];
  });
  $('questions').replaceChildren(...parts.filter((p) => !p.note).map((p) => p.element));

  function changed() {
    for (const p of parts) p.show();
    if (isDate(date())) onChange(date());
  }
  function select(day) {
    input.value = day;
    changed();
  }
  input.addEventListener('change', changed);

  // A tab left open overnight moves on to the new day, so a tap doesn't land on yesterday.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || openedOn === today()) return;
    const wasToday = date() === openedOn;
    openedOn = today();
    input.max = openedOn;
    if (wasToday) select(openedOn);
    else onChange(date());
  });

  return {
    date,
    select,
    focus() {
      input.scrollIntoView({ block: 'center', behavior: 'smooth' });
      $('questions').querySelector('button').focus({ preventScroll: true });
    },
    async load() {
      try {
        await connect();
        await Promise.all(trackers.map((t) => t.load()));
        input.max = openedOn;
        $('page').hidden = false;
        select(openedOn);
      } catch (err) {
        showLoadError(err);
      }
    },
  };
}
