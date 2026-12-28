import { clamp } from '../core/math.js';
import { sheets } from './art.js';
import { hostile } from './hostile.js';
import { recoil } from './motion.js';

// Independent bearings and mount points, in atlas pixels. Keep physical barrel
// travel, particle emitters and the painted muzzle in the same local space.
const mounts = {
  colossus: { hull:[110,28,325,404], head:[130,452,295,509], width:57, size:41, pivot:344, cut:217, barrels:[0], dy:-31, dir:-1, travel:8 },
  boss: { hull:[522,10,492,426], head:[575,459,386,561], width:106, size:75, pivot:149, cut:297, barrels:[-61,61], dy:-19, dir:1, travel:11 },
  // Parts of its own instead of a place in the sheet, see hostile.js.
  tank: { hull:[0,0,325,404], head:[0,0,295,509], paint:['hull','head'], width:66, size:47, pivot:165, cut:292, barrels:[0], dy:-24, dir:1, travel:9 },
  gun: { hull:[1067,78,406,342], head:[1143,470,250,420], width:56, size:32, pivot:308, cut:175, barrels:[-26,26], dy:-23, dir:-1, travel:5 },
  mg: { head:[616,594,306,394], size:42, pivot:113, cut:227, barrels:[-67,67], dy:-15, dir:1, travel:6 }
};

export function gunPose(type, a, t) {
  const part = mounts[type];
  const { dir, pivot, head, size, travel } = part;
  const age = t - (a.shotAt ?? -10);
  const x = a.x, y = a.y + part.dy;
  const pitch = .79;
  const target = age < .23 && a.shotTargetX != null ? {x:a.shotTargetX, y:a.shotTargetY}
    : a.aim;
  const dx = (target?.x ?? a.shotTargetX) - x;
  const dy = (target?.y ?? a.shotTargetY ?? (dir === 1 ? 615 : 260)) - a.y;
  const lock = target ? 1 : clamp(1 - (age - .34) / (type === 'colossus' ? .92 : .47), 0, 1);
  const scan = Math.sin(t * 1.65 + y * .065) * (type === 'boss' ? .22 : .39);
  let angle = Number.isFinite(dx) ? -dir * Math.atan2(dx * pitch, Math.max(12, dy * dir)) * lock + scan * (1-lock) : scan;
  if (a.tracking) {
    const follow = Math.atan2((a.tracking.x-x)*pitch, Math.max(12,a.y-a.tracking.y));
    const u = clamp(1-a.cd/.48,0,1);
    angle += (follow-angle) * u*u*(3-2*u);
  }
  const spring = recoil(t, a.shotAt);
  const scale = size / head[2];
  const length = (dir === 1 ? head[3] - pivot : pivot) * scale - spring * travel;
  const offset = -dir * spring * 2.2;
  const muzzles = part.barrels.map(barrel => {
    const u = barrel * scale, v = dir * length + offset;
    return { x: x + u * Math.cos(angle) - v * Math.sin(angle),
      y: y + pitch * (u * Math.sin(angle) + v * Math.cos(angle)) };
  });
  return {x, y, angle, scale, pitch, spring, age, offset, muzzles};
}

function shadow(g, x, y, w, h, opacity = .46) {
  g.fillStyle = 'rgba(7,14,30,' + opacity + ')';
  g.beginPath();
  g.ellipse(x,y,w,h,0,0,Math.PI*2);
  g.fill();
}

// Paint each glow once. Blurring a shadow for every lamp and frame is one of
// the slowest canvas operations on phones. A handful of colours is in use.
const halos = new Map();
function halo(color) {
  let tile = halos.get(color);
  if (tile) return tile;
  tile = document.createElement('canvas');
  tile.width = tile.height = 48;
  const c = tile.getContext('2d');
  const fill = c.createRadialGradient(24,24,2,24,24,24);
  fill.addColorStop(0,color + 'b8');
  fill.addColorStop(.42,color + '62');
  fill.addColorStop(1,color + '00');
  c.fillStyle = fill;
  c.fillRect(0,0,48,48);
  halos.set(color,tile);
  return tile;
}
export function light(g,x,y,r,color) {
  const reach = r + 4;
  g.drawImage(halo(color),x-reach,y-reach,2*reach,2*reach);
  g.fillStyle = color;
  g.beginPath();
  g.arc(x,y,r,0,Math.PI*2);
  g.fill();
}

// Split at the sleeve. The moving piece slides into the housing, without
// resizing the barrel or letting the whole mounting float during a shot.
export function cannon(g,type,a,t) {
  const spec = mounts[type], [body, turret] = spec.paint ? spec.paint.map(hostile) : [sheets.armor, type === 'mg' ? sheets.air : sheets.armor];
  const { width, hull, head, pivot, cut, dir, travel } = spec;
  const { x, y, angle, scale, pitch, spring, age, offset, muzzles } = gunPose(type,a,t);
  const red = dir > 0;
  g.save();
  g.translate(x,y);
  g.scale(1,pitch);
  if (hull) {
    const drive = clamp((a.drive || 0) / 550, -1, 1);
    const h = width * hull[3] / hull[2];
    g.save();
    g.rotate(drive * .17);
    shadow(g,-1,7,width*.57,h*.54);
    const top = -h * (type === 'boss' ? .42 : .46);
    g.drawImage(body, ...hull,-width/2,top+Math.sin(39*t)*Math.abs(drive)*.82, width,h);
    for (let side of [-1,1]) {
      if (type !== 'gun') {
        if (drive) {
          g.fillStyle = '#c9e6ef64';
          for (let j = 0; j < 8; j++) g.fillRect(side*width*.402-4,top+6+((j+t*drive*22+8192)%8)*h*.105,8,1.4);
        }
        light(g,side*width*.192,top+h*.88,1.45+.35*Math.sin(6*t),red?'#ff602b':'#82faff');
      }
    }
    g.restore();
  }
  g.rotate(angle);
  g.translate(0,offset);
  shadow(g,0,5,spec.size*.5,spec.size*.41);
  const [sx,sy,sw,sh] = head;
  const part = (start,end,dy) => g.drawImage(turret,sx,sy+start,sw,end-start,-spec.size/2,(start-pivot)*scale+dy,spec.size,(end-start)*scale);
  if (red) {
    part(cut,sh,-travel*spring);
    part(0,cut,0);
  } else {
    part(0,cut,travel*spring);
    part(cut,sh,0);
  }
  const lamp = red ? '#ff6137' : '#7cffff';
  light(g,0,-dir*spec.size*.237,1.65+Math.sin(t*7)*.55,lamp);
  g.restore();
  if (age >= 0 && age < .09) for (const muzzle of muzzles) {
    g.save();
    g.translate(muzzle.x,muzzle.y);
    g.rotate(angle);
    g.scale(1,dir);
    g.globalAlpha = 1 - age/.09;
    g.fillStyle = '#ff9226';
    g.beginPath();
    g.moveTo(-5,0); g.lineTo(0,20*spring); g.lineTo(5,0); g.fill();
    light(g,0,1,3.8,'#fffbc9');
    g.restore();
  }
}

// Place in the sheet, height and radius of the rotor. The enemy flies towards
// the squad, so its picture is turned.
const aircraft = {
  cargo:[143,4,261,540,95,60],
  attack:[613,11,315,529,87,53],
  raider:[0,0,315,529,92,56]
};
export function helicopter(g,role,x,y,t,shotAt) {
  const [sx,sy,sw,sh,h,r] = aircraft[role], w = h * sw / sh;
  const phase = role === 'cargo' ? 0 : 4, foe = role === 'raider', nose = foe ? -1 : 1;
  const bank = Math.sin(t*1.65 + phase);
  const pitch = .74;
  g.save();
  g.translate(x+bank*2.7,y-14+Math.sin(t*3+phase)*2.1);
  shadow(g,-8,48,w*.65,10,.26);
  g.scale(1,pitch);
  g.rotate(.08*bank);
  g.drawImage(foe ? hostile(role) : sheets.air,sx,sy,sw,sh,-w*.5,-h*(foe ? .635 : .365),w,h);
  if ((foe || role === 'attack') && recoil(t,shotAt) > .3) {
    for (const side of [-1,1]) light(g,side*w*.36,-nose*h*.048,3.2,'#ffb647');
  }
  light(g,0,nose*h*.591,1.1 + .55*Math.sin(t*11),'#ff4e3a');
  // Rotor disk and four tapered blades. Transparent trails keep soldiers readable.
  g.rotate(t*22 + phase);
  for (let j=0;j<4;j++) {
    g.rotate(Math.PI/2);
    g.beginPath();
    g.moveTo(0,0); g.arc(0,0,r,-.49,0); g.closePath();
    g.fillStyle='#badff32a'; g.fill();
    g.fillStyle='#13243791';
    g.beginPath(); g.moveTo(1,-1); g.lineTo(r,-2); g.lineTo(r,2); g.lineTo(1,1); g.fill();
    g.fillStyle='#f8feffcc'; g.fillRect(r-6,-1.7,6,3.4);
    g.fillRect(6,-2,r-12,.8);
  }
  shadow(g,0,0,5,5,.88);
  light(g,0,0,1.7,'#c7e7fa');
  g.restore();
}

// Deck only. The towers layer supplies the supports below it.
export function platform(g,x,y) {
  g.drawImage(sheets.air,1023,607,451,212,x-43,y-27,86,45);
}

export function bus(g, x, t) {
  shadow(g,x,554,35,6);
  g.drawImage(sheets.air,29,656,491,266,x-35,516+Math.sin(t*11)*.65,70,38);
  light(g,x-16,520,2,Math.sin(t*8)>0?'#62faff':'#f9ffff');
}
