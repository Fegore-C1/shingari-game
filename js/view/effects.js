import { approach } from './motion.js';

import { bossShape } from './bosses.js';
import { gunPose } from './vehicles.js';

// Paint soft particles from cached gradients. No timers or free-running
// randomness: the same simulation time gives the same dust and rotor wash.
function texture(rgb) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const c = tile.getContext('2d');
  const fill = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  fill.addColorStop(0, rgb);
  fill.addColorStop(.55, rgb + '79');
  fill.addColorStop(1, rgb + '00');
  c.fillStyle = fill;
  c.fillRect(0, 0, 64, 64);
  return tile;
}

export function createEffects(g) {
  const smoke = texture('#d4d8dd'), dust = texture('#edc998');
  const mist = texture('#b7eafb'), glow = texture('#ff9c32');
  const plumes = [];
  let round, seen;
  const puff = (img, x, y, w, h, opacity) => {
    g.globalAlpha = opacity;
    g.drawImage(img, x - w, y - h, 2 * w, 2 * h);
  };
  function wash(x, y, time, material) {
    if (x < -88 || x > 538) return;
    for (let i = 0; i < 29; i++) {
      const t = (time * (1.14 + i % 5 * .094) + i * .618) % 1;
      const a = i * 2.4 + t * .88, r = 18 + t * (54 + i % 7 * 4);
      const px = x + Math.cos(a) * r;
      const py = y + 49 + Math.sin(a) * r * .34 - t * t * 9;
      const alpha = Math.sin(t * Math.PI);
      puff(material, px, py, 7 + t * 17, 3 + t * 7, .28 * alpha);
      g.globalAlpha = alpha * .65;
      g.fillStyle = material === mist ? '#cceeff' : '#ffe0a0';
      g.fillRect(px, py, Math.cos(a) * (2 + 5 * t), 1.2);
    }
  }
  // Reinforced block at a cover location that is not painted into the landscape.
  // The renderer places it between the figures by depth.
  function barrier(s, index) {
      const [x, end, y] = s.mission.cover[index];
      const width = end - x;
      g.fillStyle = '#09112359'; g.fillRect(x-4,y-8,width+6,15);
      g.fillStyle = '#182535'; g.fillRect(x,y-17,width,19);
      g.fillStyle = '#' + s.mission.steel.toString(16).padStart(6,'0');
      g.fillRect(x+1,y-16,width-2,14);
      g.fillStyle = '#bac8ce'; g.fillRect(x+2,y-18,width-4,4);
      g.fillStyle = '#687681'; g.fillRect(x+3,y-17,width-6,2);
      g.fillStyle = '#0a1422'; g.fillRect(x+4,y-2,width-8,3);
      for (const rail of [x,end-5]) {
        g.fillStyle = '#39465b'; g.fillRect(rail,y-17,5,19);
        g.fillStyle = '#96a4ad'; g.fillRect(rail,y-17,1,18);
        g.fillStyle = '#a1e9fa'; g.fillRect(rail+2,y-14,1.3,5);
      }
      g.fillStyle = '#20293a'; g.fillRect(x+6,y-11,width-12,7);
      g.fillStyle = '#f4b655';
      for (let j = x+7; j < end-12; j += 12) {
        g.beginPath(); g.moveTo(j,y-5); g.lineTo(j+3,y-10);
        g.lineTo(j+9,y-10); g.lineTo(j+6,y-5); g.fill();
      }
  }
  function environment(s) {
    const kind = s.mission.atmosphere;
    const time = s.t;
    if (!kind) return;
    if (kind === 'cloud') {
      for (let i=0;i<8;i++) {
        const x = (time*20 + i*154)%790-170;
        puff(mist,x,70+i*60,160,29,.13);
      }
    } else if (kind === 'sea' || kind === 'storm') {
      // Glints that run over the water, above the edge of the quay only.
      const edge = s.mission.boats.edge;
      g.strokeStyle = '#d8f6ff';
      g.lineWidth = 1.2;
      for (let i=0;i<46;i++) {
        const v = (time*(.16+i%5*.03)+i*.618)%1, y = 14+(i*97+time*5)%(edge-26), k = .5+y/edge;
        const x = (i*173+Math.sin(time*.5+i)*10)%440+5;
        g.globalAlpha = .34*Math.sin(Math.PI*v);
        g.beginPath(); g.moveTo(x-9*k,y); g.quadraticCurveTo(x,y-3*k,x+9*k,y+k); g.stroke();
      }
      g.globalAlpha = 1;
      if (kind === 'storm') {
        g.strokeStyle = '#a9cbe64d'; g.lineWidth = .8;
        g.beginPath();
        for (let i=0;i<120;i++) {
          const z = .6+i%11/10, x = (i*139-time*z*92)%500, y = (i*197+time*z*520)%800;
          const at = (x+500)%500-20;
          g.moveTo(at,y); g.lineTo(at-6*z,y+17*z);
        }
        g.stroke();
      }
    } else if (kind === 'spray') {
      for (let i=0;i<32;i++) {
        const a = i*5.2 + time*.12, v = (i*.73 + time*.63)%1;
        puff(mist,225+Math.cos(a)*(88-v*18),278+Math.sin(a)*44-v*15,12,4,.65*Math.sin(Math.PI*v));
      }
    } else {
      const leaves = kind === 'leaves', hot = kind === 'embers', rain = kind === 'rain';
      const n = leaves ? 25 : hot ? 47 : 98;
      for (let i=0;i<n;i++) {
        const z = .5 + i%13/10;
        const x = (i*139 + time*z*19 + Math.sin(time*1.6+i*7)*13 + 36)%480 - 15;
        const y = (i*197+time*z*(rain ? 362 : 41))%735;
        if (hot) {
          if (x<110 || x>340 || y>500) puff(glow,x,690-y,2.4*z,3.8*z,.83);
        } else if (leaves) {
          g.fillStyle = i%2 ? '#f0561ce0' : '#bd1723d1';
          g.beginPath();
          g.ellipse(x,y,3.4*z,1.7*z,Math.sin(time*z+i)*1.5,0,Math.PI*2);
          g.fill();
        } else if (rain) {
          g.strokeStyle = '#9bcdf349'; g.lineWidth = .7;
          g.beginPath(); g.moveTo(x,y); g.lineTo(x-3,y+10*z); g.stroke();
        } else {
          g.fillStyle = '#ffffffbc'; g.fillRect(x,y,1.65*z,1.65*z);
        }
      }
    }
    g.globalAlpha = 1;
  }
  function ground(s) {
    if (round !== s) {
      round = s;
      plumes.length = 0;
      seen = new WeakMap();
    }
    environment(s);
    const material = s.mission.wash === 'mist' ? mist : dust;
    if (s.age < 5) {
      const p = approach(s);
      wash(p.x, p.y, s.t, material);
    }
    if (s.active[2] > 0) wash(s.airX, s.airY, s.t + .54, material);
    if (s.lift > 0) wash(s.gun + Math.max(0, .6 - s.lift) * 800, 391-(s.front?.rise||0), s.t, material);
    g.globalAlpha = 1;
  }
  // Smoke belongs to the ground and stays behind while the camera advances.
  let scroll = 0;
  function emit(x, y, start, size, dir) {
    if (plumes.length === 30) plumes.shift();
    plumes.push({ x, y: y - scroll, start, size, dir });
  }
  function artillery(s) {
    scroll = s.front?.scroll || 0;
    const fresh = (source, at) => {
      if (!(at > s.t - .22) || seen.get(source) === at) return false;
      seen.set(source, at);
      return true;
    };
    function blast(type,unit,size,dir) {
      const pose = gunPose(type,unit,s.t);
      for (const muzzle of pose.muzzles) emit(muzzle.x,muzzle.y,unit.shotAt,size,dir);
    }
    for (const a of s.army) if (a.k === 2 && fresh(a, a.shotAt)) blast('colossus',a,1,-1);
    for (const a of s.control?.tanks || []) if (fresh(a, a.shotAt)) emit(a.x - a.side * 37, a.y - 62, a.shotAt, .7, -1);
    if (s.active[0] > 0 && fresh(s, s.gunShotAt)) {
      blast('gun',{x:s.gun,y:s.gunY,shotAt:s.gunShotAt,
        shotTargetX:s.gunTarget.x,shotTargetY:s.gunTarget.y},.48,-1);
    }
    for (const a of s.foes) {
      if (a.mg && !a.air && fresh(a, a.shotAt)) blast('mg',a,.48,1);
      if (a.tank && fresh(a, a.shotAt)) blast('tank',a,.9,1);
      if (a.boss && fresh(a, a.shotAt)) {
        const shape = bossShape(s);
        if (!shape) blast('boss',a,1.1,1);
        else if (shape.pose) emit(shape.muzzle.cannon.x, shape.muzzle.cannon.y, a.shotAt, 1.2 * a.scale, 1);
      }
      for (const key in a.modules) if (fresh(a.modules[key], a.modules[key].shotAt)) {
        const { x, y } = bossShape(s)?.muzzle[key] || a.modules[key];
        emit(x, y, a.modules[key].shotAt, a.scale, 1);
      }
    }
    for (const f of s.fx) if (f.r > 35 && !seen.has(f)) {
      seen.set(f, s.t);
      emit(f.x, f.y, s.t - (.22 - f.life), f.r / 85, 0);
    }
    for (let i = plumes.length - 1; i >= 0; --i) {
      const {x, start, size, dir} = plumes[i], y = plumes[i].y + scroll;
      const t = (s.t - start) / (.52 + size * .48);
      if (t >= 1) {
        plumes.splice(i, 1);
        continue;
      }
      if (t < .135) {
        puff(glow, x, y, size * 24, size * 26, 1 - t / .135);
        g.fillStyle = '#fff5ce';
        g.fillRect(x - size * 4, y - size * 4, size * 8, size * 8);
      }
      for (let j = 0; j < 5; j++) {
        const drift = Math.sin(start * 9 + j * 2.4);
        const dx = (drift * 28 + 9) * t * size;
        const dy = (dir * 22 - j * 6 - 16) * t * size;
        const r = (7 + t * 18) * size;
        puff(smoke, x + dx, y + dy, r, r * .88, (1 - t) * .38);
      }
      if (size > .7 && t < .66) for (const side of [-1, 1]) {
        puff(dust, x + side * t * 62, y + t * 5, 10 + t * 18, 5 + t * 7, .5 * (1 - t / .66));
      }
    }
    g.globalAlpha = 1;
  }
  return { ground, artillery, barrier, emit };
}
