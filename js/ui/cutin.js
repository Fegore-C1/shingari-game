import { $ } from '../core/dom.js';

// A short strip across the upper half for a commander who steps in. It never
// covers the squad.
export function createCutin() {
  const strip = $('cutin');
  let timer;
  return function show(title, picture) {
    clearTimeout(timer);
    strip.style.setProperty('--picture', 'url(' + new URL(picture, document.baseURI) + ')');
    strip.firstElementChild.textContent = title;
    strip.hidden = true;
    void strip.offsetWidth;   // starts the animation again
    strip.hidden = false;
    timer = setTimeout(() => { strip.hidden = true; }, 900);
  };
}
