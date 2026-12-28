// Only consider a forward dash from the exposed edge of the current obstacle.
// Check the intercept on the chosen bank itself. A more distant wall can
// disappear from the line of fire as the formation moves.
export function nextCover(s, f, exitX, exitY) {
  if (f.switched || s.intel.opening || f.station || f.role || f.k !== 0) return null;
  let best = null, cost = Infinity;
  for (const bank of s.mission.cover) {
    const [left, right, y] = bank;
    const advance = y - 20 - exitY;
    if (advance < 10 || advance > 135 || y >= 480) continue;
    if (s.foes.some(u => u !== f && u.hp > 0 && (u.routeBank === bank || u.switchTo === bank))) continue;
    const x = (left + right) / 2;
    if (x < 22 || x > 428) continue;
    if (s.mission.route === 'dam' && x < 231) continue;
    const lateral = Math.abs(exitX - x);
    const distance = Math.hypot(lateral, advance);
    if (distance > 155) continue;
    const safe = (origin, originY) => {
      const intercept = x + (origin - x) * 36 / (originY + 36 - y);
      return intercept > left + 2 && intercept < right - 2;
    };
    if (!safe(s.intel.x, 610)) continue;
    const turretRisk = s.intel.turret != null && !safe(s.intel.turret, (s.gunY ?? 563) - 16);
    const score = distance + lateral * .3 + (turretRisk ? 68 : 0);
    if (score < cost) {
      cost = score;
      best = bank;
    }
  }
  return best;
}
