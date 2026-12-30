import { $, text } from '../core/dom.js';

// Shows one screen at a time. A screen is { section, title, enter(options), leave() }.
// Buttons with data-go="name" lead there without any further code.
// detour: a name can lead to another screen, for a mission with a screen of its own.
export function createRouter(screens, changed = () => {}, detour = name => name) {
  let current = null;
  function go(wanted, options = {}) {
    const name = detour(wanted), next = screens[name];
    if (!next) throw new Error('Unknown screen: ' + name);
    current?.leave?.();
    const section = $(next.section), fresh = current !== next;
    current = next;
    for (const s of document.querySelectorAll('.view')) s.hidden = s !== section;
    document.body.dataset.screen = name;
    text($('place'), next.title || '');
    next.enter(options);
    if (fresh) section.scrollTop = 0;
    changed();
  }
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-go]');
    if (button && !button.disabled && !event.defaultPrevented) go(button.dataset.go);
  });
  return go;
}
