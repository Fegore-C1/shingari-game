import { pace } from './skills.js';

export function initAssault(s) {
  s.front = {distance:0, scroll:0, rise:0, index:0, auto:false, moving:false,
    checkpoints:s.mission.assault.checkpoints.map(n=>({...n,time:0,done:false})),
    batteries:[], captured:0, counter:0};
}
export const checkpoint = s => s.front?.checkpoints[s.front.index];
export const near = (s,n) => Math.abs(s.x-n.x)<=n.radius;

// Keep combat in viewport coordinates. At the end of the map the squad
// advances within the viewport and the remaining scenery stays put.
export function moveAssault(s,dt,forward) {
  const f=s.front, config=s.mission.assault, before=f.distance;
  // Behind the last checkpoint only the introduction goes on.
  if((forward || f.auto) && checkpoint(s)) f.distance=Math.min(checkpoint(s).at,before+config.speed*pace(s)*dt);
  f.moving=f.distance>before;
  const scroll=Math.min(f.distance,config.terrain-800), delta=scroll-f.scroll;
  f.scroll=scroll;
  f.rise=f.distance-scroll;
  if(!delta) return;
  for(const bank of s.mission.cover) bank[2]+=delta;
  for(const group of [s.foes,s.walls,s.fx,s.bullets,s.shells]) for(const o of group) o.y+=delta;
  if(s.active[0]>0 && (s.gunY+=delta)>740) s.active[0]=0;
}
export function resolveAssault(s,dt,tell) {
  const f=s.front, n=checkpoint(s);
  if(!n || f.distance<n.at) return;
  if(n.type==='battery') {
    if(!(f.batteries[n.post]?.hp<=0)) return;
    tell(n.label+' zerstört',1.4);
  } else {
    if(!near(s,n)) {
      // With a contested landing the helicopter circles instead of starting anew.
      if(n.type==='landing') n.time=Math.max(0,n.time-dt*.6);
      return;
    }
    if(n.hold && (n.time=Math.min(n.hold,n.time+dt))<n.hold) return;
    if(n.type==='radio') f.captured++;
  }
  n.done=true;
  f.index++;
  if(!checkpoint(s)) f.auto=false;
}
export function assaultProgress(s) {
  const f=s.front,n=checkpoint(s);
  return n ? .88*f.distance/s.mission.target + .12*(f.index+(n.hold?n.time/n.hold:0))/f.checkpoints.length : 1;
}
export function assaultGoal(s) {
  const n=checkpoint(s);
  if(!n) return s.mission.goal==='capture'?'Hafen erobert':'Evakuierung gesichert';
  const d=n.at-s.front.distance;
  if(d>0) return n.label+' · '+Math.ceil(d/2)+' m';
  if(n.type==='battery') return 'Flugabwehr ausschalten';
  if(!near(s,n)) return n.label+(s.x<n.x?' → rechts':' ← links');
  return n.label+' · '+Math.floor(100*n.time/(n.hold||1))+' %';
}
