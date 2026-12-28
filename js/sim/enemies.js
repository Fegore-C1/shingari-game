import { clamp } from '../core/math.js';
import { infantryFire as rifle, POST_TIMES } from '../data/rules.js';
import { nextCover } from './cover.js';
import { CONVOY, damageConvoy } from './convoy.js';
import { hurt, fall, own } from './harm.js';
import { GATE, damageGate, skirt } from './siege.js';
import { driveTank, fly } from './vehicles.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createEnemies(s, {
  tell,
  flash,
  blocked,
  fire,
  random
}) {
  const mission = s.mission,
    banks = mission.cover;
  function findBank(side,y) {
    if(!s.front) return banks[side < 0 ? 2 : 3];
    return banks.filter(([l,r,h])=>(side<0?l<200:r>250)&&h>y+40&&h<411).sort((a,b)=>a[2]-b[2])[0] || null;
  }
  // "given" names the role in a planned group, otherwise chance does.
  function spawn(k, elite = false, given) {
    let x = 175 + random() * 100;
    let q = random(),
      side = random() < .5 ? -1 : 1;
    let role = given ?? (elite ? '' : q < .13 ? 'scout' : q < .19 && s.t > 16 ? 'shield' : q < .24 && s.t > 24 ? 'medic' : '');
    if (role) k = 0;
    if (role === "scout") side = flank(side);
    if (!role && !elite) {
      x = 184 + random() * 82;
    }
    if (mission.route === 'dam') x = 275 + (x - 225) * .77;
    const origin = mission.origin;
    const lanes = [0, -29, 29, -54, 54].map(d => origin + d);
    const free = lanes.filter(v => !s.foes.some(u => !u.station && u.y < 248 && Math.abs(u.x - v) < 21));
    if (free.length) x = free.sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
    const routeBank = !role && !elite && k === 0 && q < .51 ? findBank(side,mission.spawnY) : null;
    if (mission.route === 'ring' && (routeBank || role === 'scout')) x = 225 + side * Math.max(12, Math.abs(x-225));
    s.foes.push({
      routeBank,
      hold: .85,
      role,
      side,
      shield: 36,
      heal: 1,
      low: role === "scout",
      x,
      y: mission.spawnY,
      base: x,
      k,
      elite,
      full: elite ? 260 : [20, 13, 96][k],
      hp: elite ? 260 : [20, 13, 96][k],
      v: [43, 83, 31][k] * (.94 + random() * .12),
      cd: 0,
      ranged: k===0 ? random()<rifle.chance : k===2,
      phase: random() * 7
    });
  }
  function emplacement(index, armed = index === 1) {
    const [x, baseY, z] = mission.posts[index],
      y = baseY+(s.front?.scroll||0),
      battery = mission.goal==='extract',
      mg = armed || battery,
      full = battery ? 315 : mg ? 255 : 105;
    const deck = {
      x,
      y,
      z,
      side: x < 225 ? 1 : -1
    };
    s.walls.push(deck);
    s.foes.push({
      x,
      y,
      z,
      base: x,
      k: 1,
      station: true,
      mg,
      deck,
      full,
      hp: full,
      cd: .65,
      side: deck.side,
      peek: 0
    });
    if(battery) s.front.batteries[index]=s.foes.at(-1);
    return s.foes.at(-1);
  }
  // Enemies observe the formation at intervals, never its movement target.
  function observe(dt) {
    s.quiet = s.remaining ? (s.quiet || 0) + dt : 0;
    if (s.t < (s.readAt || 0)) return;
    const period=.26;
    const lead=s.intel ? clamp((s.x-s.intel.x)/period*.44,-78,78) : 0;
    s.readAt=s.t+period;
    s.intel = {lead,
      x: s.x,
      opening: s.quiet > .85,
      turret: s.active[0] > 0 && s.lift <= .6 ? s.gun : null
    };
  }
  function flank(side) {
    let {
      x,
      turret
    } = s.intel;
    function cost(i) {
      let lane = 225 + i * 150;
      return Math.max(0, 170 - Math.abs(x - lane)) + (turret == null ? 0 : Math.max(0, 260 - Math.abs(turret - lane)) * 1.6) + 72 * s.foes.filter(u => u.low && u.side === i).length;
    }
    const left = cost(-1),
      right = cost(1);
    return Math.abs(left - right) < 40 ? side : left < right ? -1 : 1;
  }
  function cue(f, msg) {
    // The introduction gives one order at a time, nothing else calls for attention.
    if (s.course || s.t < (s.cueAt || 0)) return;
    s.cueAt = s.t + 2.6;
    f.signal = msg;
    f.until = s.t + 1.15;
  }
  function plan(f) {
    if (s.t < (f.think || 0)) return;
    f.think = s.t + .31 + .1 * Math.sin(f.phase);
    let friends = f.role === 'medic' || f.role === 'shield' && f.shield > 0 ? s.foes.filter(u => u !== f && !u.boss && u.hp > 0 && !u.station && !u.low && dist(f, u) < 145) : null;
    f.patient = null;
    f.guard = null;
    if (f.role === 'medic') {
      f.patient = friends.filter(u => u.role !== 'medic' && u.hp < u.full && Math.abs(u.y - f.y) < 106 && !blocked(f.x, f.y, u.x, u.y)).sort((a, b) => a.hp / a.full - b.hp / b.full)[0];
    }
    if (f.role === 'shield' && f.shield > 0) {
      f.guard = friends.filter(u => u.role !== 'shield' && !u.routeBank && Math.abs(f.y - u.y) < 70).sort((a, b) => Number(b.role === 'medic') - Number(a.role === 'medic') || b.y - a.y)[0];
    }
    if (!f.role && !f.routeBank && f.k === 0 && f.hp < f.full && f.y < 224 && !f.aim && !s.intel.opening) {
      f.routeBank = findBank(f.x<225?-1:1,f.y);
      cue(f, 'Deckung');
    }
  }
  function advance(f, dt) {
    let x = f.base,
      v = f.v;
    if (f.guard?.hp > 0 && f.shield > 0) {
      let u = f.guard;
      v = clamp((u.y + 29 - f.y) * 4, 0, 81);
      x = u.x + (s.intel.x - u.x) * .09;
    } else if (f.patient?.hp > 0) {
      let u = f.patient;
      v = clamp((u.y - 36 - f.y) * 3, -32, 65);
      x = u.x + 14;
    } else if (f.k === 1) {
      x = clamp(450 - s.intel.x, 121, 329);
    } else if (f.raid && f.y > 330 && s.convoy.hp > 0) {
      x = s.wagon;
    } else if (f.y > 370) {
      x = clamp(s.intel.x + 65 * f.side, 60, 390);
    }
    if (s.intel.opening && !f.patient && !f.guard) v *= 1.32;
    f.y += v * dt;
    let lane = mission.lane;
    if (f.y > 156 && f.y < 325) x = lane + (f.k === 1 ? f.side * 54 : (f.base - mission.origin) * .87);
    f.x = clamp(f.x + clamp(x - f.x, -dt * 108, dt * 108), 65, 385);
  }
  function enemy(f, dt) {
    if(s.front && !f.station && !f.garrison && f.y>=480-s.front.rise) {
      f.low=false; f.aim=null; f.cd-=dt;
      return;
    }
    if (!f.station && !f.garrison && f.y < 480) plan(f);
    else f.patient = null;
    if (f.role === 'medic' && (f.heal -= dt) <= 0) {
      f.heal = 1.5;
      let u = f.patient;
      if (u?.hp > 0 && dist(f, u) < 95 && u.hp < u.full && !blocked(f.x, f.y, u.x, u.y)) {
        u.hp = Math.min(u.full, u.hp + 12);
        flash(u.x, u.y, 24, '#65ffab');
        f.beam = s.t + .35;
      }
    }
    if (f.routeBank && f.y < 480) {
      const [l, r, h] = f.routeBank,
        edge = mission.route === 'ring' ? (l < 220 ? l - 15 : r + 15) : (l < 220 ? r + 15 : l - 15);
      if (f.dashing) {
        const dx = (l + r) / 2 - f.x, dy = h - 20 - f.y;
        const step = 104 * dt, distance = Math.hypot(dx, dy);
        if (distance <= step) {
          f.x = (l + r) / 2;
          f.y = h - 20;
          f.dashing = false;
          s.coverSwitches++;
        } else {
          f.x += step * dx / distance;
          f.y += step * dy / distance;
        }
      } else if (f.y < h - 20) {
        f.y = Math.min(h - 20, f.y + f.v * dt);
        f.x += clamp((l + r) / 2 - f.x, -dt * 95, dt * 95);
      } else if (f.hold > 0) {
        let exposed = !blocked(s.intel.x, 610, f.x, f.y - 16);
        let suppress = s.foes.some(u => u.station && u.aim);
        f.hold -= dt * (exposed || s.intel.opening || suppress ? 5 : .54);
        if (f.hold <= 0) f.switchTo = nextCover(s, f, edge, h + 14);
        if (f.hold <= 0 && s.intel.opening) cue(f, 'Vorstoß');
      } else if (Math.abs(f.x - edge) > 1) {
        const speed = f.switchTo ? 136 : 105;
        f.x += clamp(edge - f.x, -dt * speed, dt * speed);
      }
      else if (f.y > h + 14) {
        f.routeBank = f.switchTo && !s.intel.opening ? f.switchTo : null;
        f.switchTo = null;
        if (f.routeBank) {
          f.dashing = f.switched = true;
          f.hold = .56;
          cue(f, 'Wechsel');
        } else f.base = f.x;
      } else f.y += dt * (f.switchTo ? 104 : f.v * 1.35);
      return;
    }
    if (f.role === 'scout' && f.y < 480) {
      if (f.y >= 383 && f.y < 425) {
        f.wait = (f.wait || 0) + dt;
        let risk = s.intel.turret != null && Math.abs(s.intel.turret - f.x) < 120;
        if (!s.intel.opening && f.wait < (risk ? 2.3 : .6)) return;
        if (!f.warned) {
          cue(f, 'Flanke');
          f.warned = true;
        }
      }
      f.y += dt * (f.y > 410 ? 94 : 51);
      let z = clamp((f.y - 170) / 300, 0, 1);
      f.x = (mission.route === 'dam' ? 276 - 51 * z : 225) + f.side * (45 + mission.flankWidth * z);
      f.low = f.y < 425;
      return;
    }
    if (!s.army.length) return;
    if (f.station && !f.mg) {
      const out = f.aim && f.timer < 1.02 || f.retreat > 0;
      f.peek = clamp(f.peek + (out ? 1 : -1) * dt * 4, 0, 1);
      f.x = f.base + f.side * 28 * f.peek;
    }
    if (f.aim) {
      f.timer -= dt;
      if (f.timer <= 0) {
        let b = f.aim;
        if (f.mg) b = {
          x: b.x + Math.sin(f.burst * 3.8) * 42,
          y: b.y
        };
        if(!f.station) {
          s.infantryShots++;
          b={x:clamp(b.x+(f.burst-2.5)*16*f.side,30,420),y:b.y};
        }
        fire(f, b, f.mg ? 9 : f.station ? 52 : 4, f.station ? 435 : rifle.speed, 'enemy');
        if (--f.burst > 0) f.timer = f.mg ? .115 : f.station ? .23 : rifle.interval;
        else {
          f.aim = null;
          f.cd = f.station ? 2.85 : rifle.cooldown;
          f.retreat = .45;
        }
      }
      return;
    }
    f.cd -= dt;
    if (f.station) {
      if (f.retreat > 0) f.retreat -= dt;
      else if (f.mg) f.x = f.base;
    } else if (!f.garrison && f.y < 480) {
      advance(f, dt);
    }
    // One announcement at a time: posts hold their fire while mortar marks are out.
    if (f.station && s.strikes?.list.length) return;
    if (f.cd <= 0 && (f.station || f.ranged && !f.patient && f.y > 128 && f.y < 460 && !blocked(f.x, f.y - 16, s.intel.x, 614-(s.front?.rise||0)))) {
      f.aim = {
        x: f.station ? s.x : clamp(s.intel.x+(Math.sin(f.phase)>-.42?s.intel.lead:0),35,415),
        y: 630-(s.front?.rise||0)
      };
      f.timer = f.mg ? 1.35 : f.station ? 1.5 : rifle.aim;
      f.burst = f.mg ? 13 : f.station ? 1 : rifle.burst;
      if (f.station) f.retreat = 0;
    }
  }
  function assaultWaves(force) {
    const f=s.front,n=f.checkpoints[f.index], d=f.distance;
    if(s.posts<mission.posts.length && mission.posts[s.posts][1]+f.scroll>=157) {
      emplacement(s.posts++);
      tell(mission.goal==='extract'?'Flugabwehr auf der Anhöhe':'Scharfschützen am Kai',1.6);
    }
    if(n.type==='radio' && d===n.at && !n.response) {
      n.response=true;
      spawn(1); spawn(0); spawn(0);
    }
    if(d>955) {
      if(mission.goal==='capture' && d>1080 && !f.ambush) {
        f.ambush=true;
        spawn(2); spawn(0); spawn(0); spawn(1);
        tell('Gegenangriff am Kai');
      }
      if(n.type==='flag' && n.time>=[.35,2.8][f.counter]) {
        const left=f.counter++===0;
        tell(left?'Verstärkung von links':'Verstärkung von rechts',1.3);
        for(const heavy of [true,false]) {
          spawn(0);
          const x=left?(heavy?70:115):(heavy?380:335), hp=heavy?103:29;
          Object.assign(s.foes.at(-1),{x,y:175,base:x,hp,full:hp,role:'',routeBank:null,
            low:false,k:heavy?2:0,cd:.22,ranged:true,garrison:heavy});
        }
      }
      return;
    }
    if(s.t>=s.spawn && s.foes.length<17) {
      s.spawn=s.t+mission.waveInterval-random()*.26;
      force.wave(d<310?2:3);
    }
  }
  function waves(force) {
    if(s.front) return assaultWaves(force);
    const t = s.t;
    // The elite only comes where it earns something.
    if (t >= 45 && !s.elite && mission.earn.some(([kind]) => kind === 'elite')) {
      spawn(2, true);
      s.elite = true;
      tell('Elite rückt an · Zwischenziel', 4);
    }
    if (t >= s.spawn) {
      s.spawn = t + mission.waveInterval - random() * .3;
      const n = t < 20 ? 2 : t < 45 ? 3 : t < 70 ? 4 : 6;
      // The last phase brings its own groups, a boss brings an escort.
      force.wave(s.gate ? mission.siege.escort[s.boss.phase] : s.finale.from === null ? n : Math.ceil(n / 3));
    }
    if (s.posts < mission.posts.length && t > POST_TIMES[s.posts]) {
      emplacement(s.posts);
      tell(s.posts === 1 ? 'Hochgeschütz · Salve ausweichen' : 'Sniper oben · Ziellinie meiden', 1.8);
      s.posts++;
    }
  }
  function moveAndAttack(f, dt) {
    const A = s.army;
    if (f.hp <= 0) {
      s.kills++;
      if (f.station && !f.air) s.cleared++;
      if (f.tank) {
        s.tanks++;
        tell((f.title || 'Kampfpanzer') + ' zerstört', 2);
      } else if (f.air) tell('Kampfhelikopter abgeschossen', 2);
      else if (f.captain) tell(f.title + ' ausgeschaltet', 2);
      else if (f.elite) s.elites++;
      return false;
    }
    if (f.boss || !A.length) return true;
    if (f.tank) {
      driveTank(s, f, dt);
      return true;
    }
    if (f.air && !fly(s, f, dt)) return false;
    // Stopped for a moment by the order of a commander.
    if (f.held > s.t) return true;
    if(s.front && f.station && f.y>539 && mission.goal!=='extract') return false;
    enemy(f, dt);
    if (s.gate && !f.station) skirt(s, f, dt);
    if (mission.route === 'dam' && !f.station && f.y < 490) f.x = clamp(f.x, Math.min(231, Math.max(92, 231 - (f.y - 320) * .85)), Math.min(368, 394 - (f.y - 350) * .4));
    if (!f.station && mission.route === 'ring' && f.y >= mission.spawnY && f.y < 361) {
      // The well is open water. Commit to one bank until reaching the far lip.
      f.bankSide ??= f.routeBank ? (f.routeBank[0] < 225 ? -1 : 1) : (f.x < 225 ? -1 : 1);
      // Start splitting on the approach so the leading edge never snaps sideways.
      const radius = f.y <= 275 ? 106 * Math.sin(clamp((f.y-mission.spawnY)/110,0,1)*Math.PI/2)
        : 106 * Math.sqrt(1 - ((f.y - 275) / 86) ** 2);
      f.x = 225 + f.bankSide * clamp((f.x - 225) * f.bankSide, radius, 172);
    }
    if (!f.station && mission.route === 'pass' && f.y < 490) {
      f.x = clamp(f.x, Math.max(26, 144 - (f.y - 155) * .44), Math.min(417, 263 + (f.y - 155) * .46));
    }
    if (f.station || f.garrison || f.y < 480-(s.front?.rise||0)) return true;

    if (f.raid && s.convoy.hp > 0) return raid(f, dt);
    if (s.gate && f.k !== 1) return breach(f, dt);

    // Only units within melee range of the formation need a nearest-neighbour search.
    let a,
      nearest = Infinity;
    for (const u of own(s)) {
      const dx = u.x - f.x,
        dy = u.y - f.y,
        d = dx * dx + dy * dy;
      if (d < nearest) {
        nearest = d;
        a = u;
      }
    }
    if (nearest > 22 * 22) {
      let v = f.v * dt * 1.6 / dist(a, f);
      f.x += (a.x - f.x) * v;
      f.y += (a.y - f.y) * v;
    } else if (f.cd <= 0) {
      let damage = f.elite ? 48 : [16, 32, 40][f.k];
      const before = a.hp;
      hurt(s, a, damage, 'melee');
      f.cd = .75;
      flash(a.x, a.y - 18, 30, '#ff633f');
      s.fx.push({
        x: a.x,
        y: a.y - 48,
        damage: Math.round(before - a.hp),
        life: .55
      });
      if (a.hp <= 0) fall(s, a);
      if (f.k == 1) return false;
    }
    return true;
  }
  function raid(f, dt) {
    const goal = { x: s.wagon, y: CONVOY.y - 24 }, d = dist(f, goal);
    if (d > 30) {
      const v = Math.min(1, f.v * dt * 1.6 / d);
      f.x += (goal.x - f.x) * v;
      f.y += (goal.y - f.y) * v;
    } else if (f.cd <= 0) {
      damageConvoy(s, f.elite ? 40 : [16, 24, 32][f.k]);
      f.cd = .75;
      flash(goal.x, goal.y, 30, '#ff633f');
      if (f.k === 1) return false;
    }
    return true;
  }
  // The barrier holds everyone up but the runners, who jump over it.
  function breach(f, dt) {
    const line = GATE.y - 24;
    if (f.y < line) f.y = Math.min(line, f.y + f.v * 1.4 * dt);
    else if (f.cd <= 0) {
      damageGate(s, GATE.melee[f.k]);
      f.cd = .75;
      flash(f.x, GATE.y - 10, 24, '#ffb03a');
    }
    return true;
  }
  function update(dt) {
    s.foes = s.foes.filter(f => moveAndAttack(f, dt));
  }
  return {
    spawn,
    emplacement,
    observe,
    waves,
    update
  };
}
