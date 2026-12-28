import { checkpoint, near } from '../sim/assault.js';
import { plate } from './paint.js';

export const OPEN='#ffb445', HERE='#62ffd3';
// When each checkpoint was secured. Presentation only, one entry per round.
const secured=new WeakMap();
export function age(n,t) {
  if(!n.done) return -1;
  if(!secured.has(n)) secured.set(n,t);
  return t-secured.get(n);
}
// Marked area seen at the angle of the street, with corners instead of a box.
function pad(g,x,y,r,color,fill) {
  const top=y-38, bottom=y+27, k=.94;
  g.beginPath();
  g.moveTo(x-r*k,top); g.lineTo(x+r*k,top); g.lineTo(x+r,bottom); g.lineTo(x-r,bottom);
  g.closePath();
  g.fillStyle=color+fill; g.fill();
  for(const [c,w] of [['#07111cb8',5.5],[color,2.6]]) {
    g.strokeStyle=c; g.lineWidth=w; g.beginPath();
    for(const e of [-1,1]) {
      g.moveTo(x+e*(r*k-18),top); g.lineTo(x+e*r*k,top); g.lineTo(x+e*(r*k+.9),top+15);
      g.moveTo(x+e*(r-.9),bottom-15); g.lineTo(x+e*r,bottom); g.lineTo(x+e*(r-18),bottom);
    }
    g.stroke();
  }
}
function mast(g,x,y,share,flag,t,color) {
  g.fillStyle='#050d17a8';
  g.beginPath(); g.ellipse(x+4,y+13,15,4.5,0,0,7); g.fill();
  g.fillStyle='#0a1522'; g.fillRect(x-2.5,y-74,5,86);
  g.fillStyle='#8fa4b4'; g.fillRect(x-1.5,y-74,1.4,86);
  g.fillStyle='#1c2c3c'; g.fillRect(x-7,y+8,14,5);
  if(flag) {
    // The hostile flag comes down during the first half, ours goes up after it.
    const ours=share>.5, h=y-72+44*(ours ? 2-2*share : 2*share), wave=Math.sin(7*t)*3;
    g.fillStyle=ours?HERE:'#ff5a3c';
    g.beginPath(); g.moveTo(x+2,h);
    g.quadraticCurveTo(x+16,h-5+wave,x+36,h+3+wave);
    g.lineTo(x+36,h+19+wave); g.quadraticCurveTo(x+16,h+11+wave,x+2,h+18); g.fill();
    g.fillStyle='#ffffff30'; g.fillRect(x+2,h+2,11,3);
  } else {
    g.fillStyle='#22364a'; g.fillRect(x-9,y-52,18,13);
    g.fillStyle=color; g.fillRect(x-6,y-48,12*Math.max(.12,share),5);
    g.strokeStyle=color; g.lineWidth=2;
    for(let i=0;i<3;i++) {
      g.globalAlpha=.25+.75*Math.max(0,Math.sin(t*4-i*1.1));
      g.beginPath(); g.arc(x,y-74,7+6*i,-2.5,-.64); g.stroke();
    }
    g.globalAlpha=1;
  }
}

// Everything that lies on the ground, below the squad.
export function drawGoals(g,s) {
  const f=s.front;
  g.save();
  for(const n of f.checkpoints) {
    const y=614+f.scroll-n.at, r=n.radius, x=n.x, since=age(n,s.t);
    if(n.type==='battery' || y<40 || y>790) continue;
    const current=n===checkpoint(s), here=near(s,n) && f.distance===n.at, color=here||n.done?HERE:OPEN;
    const share=n.done?1:n.hold?n.time/n.hold:0;
    if(n.done) {
      if(since<.9) {
        const u=since/.9, e=1-(1-u)**3;
        g.strokeStyle=HERE;
        for(const [delay,w] of [[0,4],[.18,2]]) {
          const v=Math.max(0,e-delay);
          g.globalAlpha=(1-u)*.95; g.lineWidth=w*(1-u)+.5;
          g.beginPath(); g.ellipse(x,y-6,r*.5+120*v,(r*.5+120*v)*.44,0,0,7); g.stroke();
        }
        g.globalAlpha=(1-u)*.5; pad(g,x,y,r,HERE,'70');
      }
      g.globalAlpha=1;
      if(n.type==='gap') continue;
    } else {
      // Upcoming targets stay in the background until they are next.
      g.globalAlpha=current?1:.42;
      pad(g,x,y,r,color,here?'2e':'1f');
      if(n.hold && share) {
        g.fillStyle=color+'5a';
        g.fillRect(x-r*.97,y+27-65*share,r*1.94,65*share);
        g.fillStyle='#eafff8'; g.fillRect(x-r*.97,y+26-65*share,r*1.94,1.6);
      }
      if(n.type==='gap') {
        g.strokeStyle=color; g.lineWidth=4;
        for(let j=0;j<3;j++) {
          const h=y+17-17*j-(s.t*24%17);
          g.globalAlpha=(current?1:.4)*Math.min(1,(h-y+38)/14,(y+24-h)/10);
          if(g.globalAlpha<=0) continue;
          g.beginPath(); g.moveTo(x-17,h); g.lineTo(x,h-9); g.lineTo(x+17,h); g.stroke();
        }
      }
    }
    g.globalAlpha=1;
    if(n.type==='flag'||n.type==='radio') mast(g,x-r-9,y,share,n.type==='flag',s.t,color);
  }
  g.restore();
}

export function tag(g,x,y,text,color,share,alpha,solid) {
  g.font='bold 13px Arial'; g.textAlign='center';
  const w=Math.max(92,g.measureText(text).width+24);
  x=Math.max(w/2+4,Math.min(446-w/2,x));
  g.globalAlpha=alpha;
  plate(g,x-w/2,y,w,25,5);
  g.fillStyle=solid?color:'#06121df0'; g.fill();
  g.strokeStyle=color+'b0'; g.lineWidth=1.2; g.stroke();
  g.fillStyle=solid?'#04211b':color;
  g.fillText(text,x,y+16);
  if(!solid&&share>=0) {
    g.fillStyle='#ffffff26'; g.fillRect(x-w/2+5,y+20.5,w-10,2.4);
    g.fillStyle=color; g.fillRect(x-w/2+5,y+20.5,(w-10)*share,2.4);
  }
  g.globalAlpha=1;
}
