// The menu on every page, built from the tracker list so new trackers appear by themselves.
import { TRACKERS } from './tracker-list.js';
import { $, make } from './ui.js';

const here = document.body.dataset.page;
for (const { name, icon, page } of [{ name: 'Today', icon: '🏠', page: './' }, ...TRACKERS]) {
  const emoji = make('span', { className: 'icon', textContent: icon });
  emoji.setAttribute('aria-hidden', 'true');
  const link = make('a', { href: page }, emoji, name);
  $('menu').append(link);
  if (name === here) {
    link.setAttribute('aria-current', 'page');
    // With more trackers than fit on a phone, the menu scrolls sideways to the current one.
    $('menu').scrollLeft = link.offsetLeft + link.offsetWidth / 2 - $('menu').clientWidth / 2;
  }
}
