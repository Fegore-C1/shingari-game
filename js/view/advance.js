import { OPEN, HERE, age, drawGoals, tag } from './goals.js';
import { helicopter } from './vehicles.js';
import { checkpoint, near } from '../sim/assault.js';
import { moveGround } from './ground.js';

export function drawAdvance(g,s,stage) {
  const f=s.front;
  moveGround(stage,f.scroll/s.mission.assault.terrain);
  g.save();
  drawGoals(g,s);
  g.restore();
}

// Names, progress and the target of a battery stay readable above the squad.
export function drawTargets(g,s) {
  const f=s.front, n=checkpoint(s);
  g.save();
  if(s.mission.goal==='extract' && f.distance>1140) {
    g.save();
    const v=(f.distance-1140)/180, pad=f.checkpoints.at(-1), land=pad.time/pad.hold;
    g.translate(225+182*(1-v),206-84*(1-v)+land*44);
    g.scale(1.48-.24*land,1.48-.24*land);
    helicopter(g,'cargo',0,0,s.t);
    g.restore();
  }
  for(const c of f.checkpoints) {
    const since=age(c,s.t);
    if(since<0||since>1.5) continue;
    const y=c.type==='battery'?(s.walls[c.post]?.y??300)-52:614+f.scroll-c.at-84;
    const x=c.type==='battery'?s.mission.posts[c.post][0]:c.x;
    if(y<86||y>700) continue;
    tag(g,x,y-10*Math.min(1,since*3),c.type==='gap'?'DURCHBRUCH':c.type==='battery'?'ZERSTÖRT':'GESICHERT',HERE,1,Math.min(1,(1.5-since)*3),true);
  }
  if(n?.type==='battery') {
    // Say which gun blocks the way.
    const u=f.batteries[n.post];
    if(u?.hp>0) {
      const r=42+3*Math.sin(s.t*5), y=u.y-8;
      for(const [c,w] of [['#07111cc0',5],[OPEN,2.4]]) {
        g.strokeStyle=c; g.lineWidth=w; g.beginPath();
        for(const i of [-1,1]) for(const j of [-1,1]) {
          g.moveTo(u.base+i*r,y+j*(r-13)); g.lineTo(u.base+i*r,y+j*r); g.lineTo(u.base+i*(r-13),y+j*r);
        }
        g.stroke();
      }
    }
  } else if(n) {
    const y=614+f.scroll-n.at, here=near(s,n)&&f.distance===n.at;
    const h=y+(n.type==='landing'||n.type==='flag'?74:y>492?-122:-60);
    if(y>60&&y<760) tag(g,n.x,h,n.label.toUpperCase(),here?HERE:OPEN,n.hold?n.time/n.hold:-1,1,false);
  }
  g.restore();
}
