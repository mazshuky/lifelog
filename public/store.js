// Login and storage, both through Supabase.
import { SUPABASE_KEY, SUPABASE_URL } from './config.js';
import { $, make } from './ui.js';

const db = SUPABASE_URL && SUPABASE_KEY ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
export let canEdit = false; // true once the owner is logged in
// Guess from the saved login before the first paint, so the layout doesn't jump. connect() settles it.
if (SUPABASE_URL) document.body.classList.toggle('viewing', !localStorage.getItem(`sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`));
const PAGE = 1000; // Supabase returns at most this many rows per request

function explain(error) {
  if (/fetch|network/i.test(error.message)) return "Can't reach your log. Check your connection, then try again.";
  if (error.code === 'invalid_credentials') return "That email and password don't match.";
  return error.message || 'Something went wrong.';
}

async function run(query) {
  const { data, error } = await query;
  if (error) throw new Error(explain(error));
  return data;
}

// `key` is the table's date column.
export async function list(table, key, columns) {
  const rows = [];
  for (;;) {
    const page = await run(db.from(table).select(columns).order(key).range(rows.length, rows.length + PAGE - 1));
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}
export const put = (table, key, row) => run(db.from(table).upsert(row, { onConflict: `user_id,${key}` }));
export const remove = (table, key, date) => run(db.from(table).delete().eq(key, date));

function showLogin() {
  const email = make('input', { type: 'email', name: 'email', autocomplete: 'username', required: true });
  const password = make('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true });
  const error = make('p', { className: 'error', hidden: true });
  error.setAttribute('role', 'alert');
  const button = make('button', { className: 'primary', textContent: 'Log in' });
  const form = make('form', { className: 'login' }, make('label', {}, 'Email', email), make('label', {}, 'Password', password), error, button);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    button.disabled = true;
    error.hidden = true;
    try {
      await run(db.auth.signInWithPassword({ email: email.value.trim(), password: password.value }));
      location.reload();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
      button.disabled = false;
    }
  });
  $('page').hidden = true;
  $('load-error').hidden = true;
  document.querySelector('.top').after(form);
  email.focus();
}

// Works out whether this is the owner or a visitor, who can look but not edit.
export async function connect() {
  if (!db) throw new Error('lifelog is not connected to a database yet. Add your Supabase details to public/config.js.');
  const { session } = await run(db.auth.getSession());
  canEdit = Boolean(session);
  document.body.classList.toggle('viewing', !canEdit);
  const button = make('button', { type: 'button', className: 'quiet account', textContent: canEdit ? 'Log out' : 'Log in' });
  button.addEventListener('click', () => {
    if (canEdit) db.auth.signOut({ scope: 'local' });
    else if (!document.querySelector('.login')) showLogin();
  });
  document.querySelector('header').append(button);
  // Also covers an expired login, and logging out in another tab.
  db.auth.onAuthStateChange((event) => { if (canEdit && event === 'SIGNED_OUT') location.reload(); });
}

export function showLoadError(err) {
  $('page').hidden = true;
  $('load-error').textContent = err.message;
  $('load-error').hidden = false;
}
