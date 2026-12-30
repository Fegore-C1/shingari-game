// Fingers, mouse and keys for the air defence. The pad gives a direction and how far
// it is pushed, the gun fires while it is held. Every finger is followed on its own,
// so aiming and firing work together. Whatever ends a touch releases it.
const keys = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1] };
const DEAD = .14;

export function createPad({ pad, gun, running, send }) {
  const held = new Set(), knob = pad.querySelector('b');
  let finger = null, trigger = null, x = 0, y = 0, space = false;

  function show() {
    const [dx, dy] = way();
    knob.style.transform = `translate(${dx * 26}%,${-dy * 26}%)`;
    for (const [name, on] of [['left', dx < -.3], ['right', dx > .3], ['up', dy > .3], ['down', dy < -.3]]) pad.classList.toggle(name, on);
    gun.classList.toggle('held', trigger !== null || space);
  }
  function move(event) {
    if (event.pointerId !== finger) return;
    const box = pad.getBoundingClientRect();
    x = (event.clientX - box.left) / box.width * 2 - 1;
    y = 1 - (event.clientY - box.top) / box.height * 2;
    show();
  }
  // Eight directions as on a real pad. Close to the middle the gun turns slowly.
  function way() {
    if (finger === null) {
      const [kx, ky] = [...held].reduce((sum, key) => [sum[0] + keys[key][0], sum[1] + keys[key][1]], [0, 0]);
      return [Math.sign(kx), Math.sign(ky)];
    }
    const far = Math.hypot(x, y);
    if (far < DEAD) return [0, 0];
    const angle = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4, power = Math.min(1, .28 + .72 * (far - DEAD) / (.86 - DEAD));
    return [Math.cos(angle) * power, Math.sin(angle) * power];
  }
  function release() {
    finger = trigger = null;
    x = y = 0;
    space = false;
    held.clear();
    show();
  }
  pad.onpointerdown = event => {
    if (!running() || finger !== null) return;
    finger = event.pointerId;
    pad.setPointerCapture(finger);
    event.preventDefault();
    move(event);
  };
  pad.onpointermove = move;
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = event => {
    if (event.pointerId !== finger) return;
    finger = null;
    x = y = 0;
    show();
  };
  gun.onpointerdown = event => {
    if (!running() || trigger !== null) return;
    trigger = event.pointerId;
    gun.setPointerCapture(trigger);
    event.preventDefault();
    show();
  };
  gun.onpointerup = gun.onpointercancel = gun.onlostpointercapture = event => {
    if (event.pointerId !== trigger) return;
    trigger = null;
    show();
  };
  for (const node of [pad, gun]) node.oncontextmenu = event => event.preventDefault();
  const name = event => event.key.length === 1 ? event.key.toLowerCase() : event.key;
  window.addEventListener('keydown', event => {
    if (!running()) return;
    const key = name(event);
    if (key === 'Escape' || key === 'p') return send('pause');
    if (keys[key]) held.add(key);
    else if (key === ' ') space = true;
    else if (!event.repeat && (key === '2' || key === 'j')) return send('rocket');
    else if (!event.repeat && (key === '3' || key === 'k')) return send('guided');
    else return;
    event.preventDefault();
    show();
  });
  window.addEventListener('keyup', event => {
    if (name(event) === ' ') space = false;
    held.delete(name(event));
    if (running()) show();
  });
  return {
    release,
    get input() {
      const [dx, dy] = way();
      return { x: dx, y: dy, fire: trigger !== null || space };
    }
  };
}
