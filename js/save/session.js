import { games } from '../data/quick.js';
import { missions, openIndex, unlockIndex, practiceMap } from '../data/missions.js';
import { fitKit, supports } from '../data/supports.js';
import { chiefSlot, officers, presets } from '../data/units.js';
import { createGunnery } from './gunnery.js';
import { createOnboarding } from './onboarding.js';
import { loadProfile, writeProgress, purchase, starsOf } from './progress.js';
import { createRecords } from './records.js';
import { KEYS, readJson, writeText } from './storage.js';

// What the player owns and has chosen. Screens read and change it here, so no
// screen needs to know another one. Works without a browser.
// "probe" is the test mode.
export function createSession(storage, probe = null) {
  const profile = loadProfile(storage), { data } = profile;
  const shut = ({ unlockAfter }) => !probe && unlockAfter !== null && !data.goals[unlockAfter];
  const locked = index => shut(officers[index]), withheld = index => shut(supports[index]);
  const squad = { leader: 0, mode: 0, bonus: 0, kit: [] };
  const saved = readJson(storage, KEYS.squad);
  if (saved) {
    if (presets[saved.mode]) squad.mode = saved.mode;
    if ([0, 1].includes(saved.bonus)) squad.bonus = saved.bonus;
    if (officers[saved.leader] && !locked(saved.leader)) squad.leader = saved.leader;
    squad.kit = fitKit(saved.kit, withheld);
  }
  const session = {
    data, squad, locked, withheld, probe,
    onboarding: createOnboarding(storage, data),
    flak: createGunnery(storage),
    records: createRecords(storage),
    level: 0,
    // The quick game that is on, null in the campaign.
    quick: null,
    // Result of the latest round for the feedback, not saved.
    last: null,
    get temporary() { return profile.temporary; },
    get limit() { return probe ? missions.length - 1 : openIndex(data.goals); },
    get mission() { return games[session.quick] ?? missions[session.level]; },
    get stars() { return starsOf(data); },
    get finished() { return data.goals.every(Boolean); },
    // The mission that is up in the campaign, in the test mode the chosen one.
    get next() { return probe ? session.level : unlockIndex(data.goals); },
    // A round without a score. "closed" missions cannot be started at all.
    get trial() { return !session.quick && practiceMap(session.level, session.limit); },
    get closed() { return !session.quick && session.level > session.limit && !session.trial; },
    toCurrent() {
      session.quick = null;
      session.level = session.next;
    },
    // Places that became free with a victory are filled up.
    get kit() { return squad.kit = fitKit(squad.kit, withheld); },
    get ranks() { return probe ? probe.ranks(session.quick ? missions.length - 1 : session.level, data.levels) : data.levels; },
    keepSquad() { writeText(storage, KEYS.squad, JSON.stringify(squad)); },
    save() {
      if (profile.temporary) return;
      try { writeProgress(storage, data); } catch { profile.temporary = true; }
    },
    buy(index) {
      // Commanders who are not there yet can be looked at, not improved.
      if (index >= chiefSlot(0) && locked(index - chiefSlot(0)) || !purchase(data, index)) return false;
      session.save();
      return true;
    }
  };
  session.level = unlockIndex(data.goals);
  return session;
}
