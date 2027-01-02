import { $, text } from './core/dom.js';
import { browserStorage } from './save/storage.js';
import { createOffline } from './save/offline.js';
import { createOptions } from './save/options.js';
import { createProbe } from './save/probe.js';
import { createSession } from './save/session.js';
import { createBattery } from './ui/battery.js';
import { createBattleScreen } from './ui/battle.js';
import { createCenter, showOffline } from './ui/center.js';
import { createFeedback } from './ui/feedback.js';
import { createFlakScreen } from './ui/flak.js';
import { createCourseScreen } from './ui/course.js';
import { createHub } from './ui/hub.js';
import { createMap } from './ui/map.js';
import { createQuick } from './ui/quick.js';
import { createRadio } from './ui/radio.js';
import { createRegion } from './ui/region.js';
import { createRouter } from './ui/router.js';
import { createSquad } from './ui/squad.js';
import { createStory } from './ui/story.js';
import { closeTitle } from './ui/title.js';
import { createVista } from './ui/vista.js';
import { createWorkshop } from './ui/workshop.js';
import { art, loadArt } from './view/art.js';

// Puts the parts together. Rules live in sim/, pictures in view/, screens in
// ui/, saved data in save/ and all content in data/.
const storage = browserStorage();
const options = createOptions(storage, { calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
const probe = 'probe' in document.documentElement.dataset ? createProbe(storage) : null;
const session = createSession(storage, probe);
let offline;

function refresh() {
  text($('credits'), session.data.cr.toLocaleString('de-DE'));
  text($('tech'), String(session.data.tp));
  offline?.settle();
}
// The air defence has a formation and a battle of its own.
const own = { squad: 'battery', battle: 'flak' };
const screens = {}, go = createRouter(screens, refresh, name => session.mission.flak && own[name] || name);

// Straight into battle. While pictures are missing the formation shows why.
function deploy() {
  if (session.closed) return;
  if (art.ready || session.mission.flak) go(screens.vista.due() ? 'vista' : 'battle');
  else go('squad', { from: session.quick ? 'quick' : document.body.dataset.screen === 'region' ? 'region' : 'hub' });
}

const shared = { session, options, storage, radio: createRadio(), go, deploy, refresh };
Object.assign(screens, createWorkshop(shared), {
  hub: createHub(shared),
  map: createMap(shared),
  region: createRegion(shared),
  quick: createQuick(shared),
  squad: createSquad(shared),
  course: createCourseScreen(shared),
  story: createStory(shared),
  vista: createVista(shared),
  center: createCenter({ ...shared, offline: () => offline }),
  feedback: createFeedback({ ...shared, offline: () => offline }),
  battle: createBattleScreen(shared),
  battery: createBattery(shared),
  flak: createFlakScreen(shared)
});
offline = createOffline(storage, { busy: () => ['battle', 'flak'].includes(document.body.dataset.screen), changed: showOffline });
showOffline(offline.state);
loadArt();
go('hub', { covered: true });
const { fresh } = session.onboarding;
if (fresh) screens.story.prepare();
closeTitle(options.calm, () => { if (document.body.dataset.screen === 'hub') go(fresh ? 'story' : 'hub'); }, fresh);
