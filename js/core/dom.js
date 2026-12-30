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

// A canvas gets new memory with every change of its size, even to the same one.
export function sized(canvas, width, height) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}
export const percent = n => n.toLocaleString('de-DE') + ' %';
export const seconds = n => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '\u00a0s';
export const twoDigits = n => String(n).padStart(2, '0');
