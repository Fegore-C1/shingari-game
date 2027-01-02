// Keeps the whole game on the device. The list and the version are written by
// tools/build.mjs. A changed file gives a new version, and browsers notice a
// new version because this file has changed.
/* list:start */
const VERSION = '7c714d9e3f34';
const FILES = [
  'art/armor.webp',
  'art/aviation.webp',
  'art/beacon.webp',
  'art/boat-escort.webp',
  'art/boat-heavy.webp',
  'art/boat-light.webp',
  'art/boss-kaiken.webp',
  'art/boss-kuro.webp',
  'art/boss-oni.webp',
  'art/course-arrival.webp',
  'art/course-corridor.webp',
  'art/debrief.webp',
  'art/face-goro.webp',
  'art/face-ren.webp',
  'art/face-sayo.webp',
  'art/face-tamotsu.webp',
  'art/ferry.webp',
  'art/flak/boss.webp',
  'art/flak/cabin.webp',
  'art/flak/jet.webp',
  'art/flak/scout.webp',
  'art/flak/sky.webp',
  'art/flak/striker.webp',
  'art/hall.webp',
  'art/kaiken-gun.webp',
  'art/kaiken-hull.webp',
  'art/kaiken-ramp.webp',
  'art/kaiken-shield.webp',
  'art/kuro-body.webp',
  'art/kuro-cannon.webp',
  'art/kuro-leg-left.webp',
  'art/kuro-leg-right.webp',
  'art/kuro-shield.webp',
  'art/learn-gun.webp',
  'art/learn-heli.webp',
  'art/learn-medics.webp',
  'art/learn-mortar.webp',
  'art/learn-squad.webp',
  'art/learn-supply.webp',
  'art/maps/basin.webp',
  'art/maps/bridge.webp',
  'art/maps/checkpoint.webp',
  'art/maps/core.webp',
  'art/maps/lock.webp',
  'art/maps/map0.webp',
  'art/maps/map1.webp',
  'art/maps/map10.webp',
  'art/maps/map11.webp',
  'art/maps/map2.webp',
  'art/maps/map3.webp',
  'art/maps/map5.webp',
  'art/maps/map6.webp',
  'art/maps/map7.webp',
  'art/maps/map8.webp',
  'art/maps/mole.webp',
  'art/maps/quay.webp',
  'art/maps/siege.webp',
  'art/maps/terminal.webp',
  'art/oni-cannon.webp',
  'art/oni-hull.webp',
  'art/oni-launcher.webp',
  'art/own-tank.webp',
  'art/places/airbase.webp',
  'art/places/city.webp',
  'art/places/flak.webp',
  'art/places/harbour.webp',
  'art/places/homes.webp',
  'art/places/industry.webp',
  'art/places/mountains.webp',
  'art/portrait-goro.webp',
  'art/portrait-ren.webp',
  'art/portrait-sayo.webp',
  'art/portrait-tamotsu.webp',
  'art/pose-hit.webp',
  'art/pose-kneel.webp',
  'art/pose-pass.webp',
  'art/pose-run.webp',
  'art/pump.webp',
  'art/quick/rush.webp',
  'art/quick/stand.webp',
  'art/squad.webp',
  'art/start.webp',
  'art/story-base.webp',
  'art/systems.webp',
  'art/table.webp',
  'art/workshop.webp',
  'art/world/airbase.webp',
  'art/world/city.webp',
  'art/world/harbour.webp',
  'art/world/homes.webp',
  'art/world/industry.webp',
  'art/world/mountains.webp',
  'art/world/overview.webp',
  'css/base.css',
  'css/battle.css',
  'css/flak.css',
  'css/menu.css',
  'fonts/LICENSE.txt',
  'fonts/chakra-petch-latin-500-normal.woff2',
  'fonts/chakra-petch-latin-700-normal.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  './',
  'js/core/clock.js',
  'js/core/dom.js',
  'js/core/math.js',
  'js/data/boats.js',
  'js/data/course.js',
  'js/data/flak.js',
  'js/data/forces.js',
  'js/data/goals.js',
  'js/data/missions.js',
  'js/data/pictures.js',
  'js/data/quick.js',
  'js/data/radio.js',
  'js/data/rules.js',
  'js/data/scenery.js',
  'js/data/site.js',
  'js/data/skills.js',
  'js/data/story.js',
  'js/data/supports.js',
  'js/data/units.js',
  'js/data/world.js',
  'js/main.js',
  'js/save/backup.js',
  'js/save/gunnery.js',
  'js/save/offline.js',
  'js/save/onboarding.js',
  'js/save/options.js',
  'js/save/probe.js',
  'js/save/progress.js',
  'js/save/record.js',
  'js/save/records.js',
  'js/save/session.js',
  'js/save/storage.js',
  'js/sim/assault.js',
  'js/sim/assets.js',
  'js/sim/battle.js',
  'js/sim/boats.js',
  'js/sim/combat.js',
  'js/sim/control.js',
  'js/sim/course.js',
  'js/sim/cover.js',
  'js/sim/cruiser.js',
  'js/sim/drill.js',
  'js/sim/enemies.js',
  'js/sim/finale.js',
  'js/sim/flak.js',
  'js/sim/force.js',
  'js/sim/formation.js',
  'js/sim/gate.js',
  'js/sim/harm.js',
  'js/sim/medics.js',
  'js/sim/objectives.js',
  'js/sim/roller.js',
  'js/sim/rush.js',
  'js/sim/siege.js',
  'js/sim/skills.js',
  'js/sim/stand.js',
  'js/sim/strider.js',
  'js/sim/strikes.js',
  'js/sim/support.js',
  'js/sim/vehicles.js',
  'js/ui/aim.js',
  'js/ui/atmosphere.js',
  'js/ui/backup.js',
  'js/ui/battery.js',
  'js/ui/battle.js',
  'js/ui/center.js',
  'js/ui/coach.js',
  'js/ui/course.js',
  'js/ui/cutin.js',
  'js/ui/directive.js',
  'js/ui/feedback.js',
  'js/ui/flak.js',
  'js/ui/flakpad.js',
  'js/ui/hologram.js',
  'js/ui/hub.js',
  'js/ui/hud.js',
  'js/ui/icons.js',
  'js/ui/input.js',
  'js/ui/map.js',
  'js/ui/previews.js',
  'js/ui/quick.js',
  'js/ui/radio.js',
  'js/ui/region.js',
  'js/ui/report.js',
  'js/ui/router.js',
  'js/ui/share.js',
  'js/ui/sound.js',
  'js/ui/squad.js',
  'js/ui/story.js',
  'js/ui/tally.js',
  'js/ui/title.js',
  'js/ui/troops.js',
  'js/ui/vista.js',
  'js/ui/workshop.js',
  'js/view/advance.js',
  'js/view/art.js',
  'js/view/assets.js',
  'js/view/boats.js',
  'js/view/bosses.js',
  'js/view/control.js',
  'js/view/course.js',
  'js/view/cruiser.js',
  'js/view/effects.js',
  'js/view/fallen.js',
  'js/view/figures.js',
  'js/view/flak.js',
  'js/view/goals.js',
  'js/view/ground.js',
  'js/view/hostile.js',
  'js/view/medics.js',
  'js/view/mesh.js',
  'js/view/motion.js',
  'js/view/paint.js',
  'js/view/passage.js',
  'js/view/raster.js',
  'js/view/renderer.js',
  'js/view/shells.js',
  'js/view/shots.js',
  'js/view/siege.js',
  'js/view/skills.js',
  'js/view/soldiers.js',
  'js/view/strider.js',
  'js/view/structures.js',
  'js/view/telegraph.js',
  'js/view/towers.js',
  'js/view/troops.js',
  'js/view/vehicles.js',
  'js/view/webgl.js',
  'manifest.json',
  'sound/harbour.mp3'
];
/* list:end */
// First name of the game. It stays, so an update removes the older storage.
const PREFIX = 'first-contact ' + self.registration.scope + ' ';
const CACHE = PREFIX + VERSION;

async function tell(message) {
  for (const page of await self.clients.matchAll({ includeUncontrolled: true })) page.postMessage(message);
}

// Some hosts redirect to a shorter address. Browsers refuse a redirected answer
// for a page, so store the content under a clean one.
async function clean(response) {
  if (!response.redirected) return response;
  return new Response(await response.blob(), { status: 200, headers: { 'content-type': response.headers.get('content-type') || '' } });
}

// iOS may stop a worker at any time. Files that arrived stay, the next attempt
// only loads the rest. The version becomes active when every file is there.
async function store() {
  const cache = await caches.open(CACHE);
  const have = new Set((await cache.keys()).map(request => request.url));
  const missing = FILES.filter(file => !have.has(new URL(file, self.registration.scope).href));
  let done = FILES.length - missing.length;
  async function next() {
    for (let file; (file = missing.shift()) !== undefined;) {
      const response = await fetch(new Request(file, { cache: 'reload' }));
      if (!response.ok) throw new Error(response.status + ' ' + file);
      await cache.put(file, await clean(response));
      done++;
      tell({ type: 'progress', done, total: FILES.length });
    }
  }
  await Promise.all(Array.from({ length: 6 }, next));
}

self.addEventListener('install', event => event.waitUntil(store()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

// A page always gets the files of one version, with and without a connection.
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const known = request.mode === 'navigate' ? await cache.match('./') : await cache.match(request, { ignoreSearch: true });
    return known || fetch(request);
  })());
});

// The page asks for the switch while it still loads through the former version.
// Taking over in that moment can leave the browser waiting, so let it finish.
self.addEventListener('message', event => {
  if (event.data !== 'update') return;
  event.waitUntil(new Promise(resolve => setTimeout(resolve, 1200)).then(() => self.skipWaiting()));
});
