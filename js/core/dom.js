export const $ = id => document.getElementById(id);

export function text(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

// make('button', { textContent: 'Los', onclick }, child, 'text')
export function make(tag, props = {}, ...children) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}

// A row of buttons of which one is chosen. Returns a function that marks one.
export function choice(buttons, pick) {
  const mark = chosen => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === chosen)));
  buttons.forEach((b, i) => { b.onclick = () => { mark(i); pick(i); }; });
  return mark;
}

export const twoDigits = n => String(n).padStart(2, '0');
