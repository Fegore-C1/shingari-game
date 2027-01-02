import { $, text } from '../core/dom.js';
import { games } from '../data/quick.js';
import { boast, recordLine } from './tally.js';

// The choice between the two quick games. Both are open from the start.
export function createQuick({ session, go }) {
  const cards = [...document.querySelectorAll('.bout')].map(card => {
    const { game } = card.dataset, share = $(game + 'Share');
    card.style.setProperty('--picture', 'url(' + new URL(games[game].picture, document.baseURI) + ')');
    $(game + 'Go').onclick = () => {
      session.quick = game;
      // The gun has no troop to choose, so its round begins at once.
      go(games[game].flak ? 'battle' : 'squad', { from: 'quick' });
    };
    share.onclick = () => boast(share, game, session.records.best[game]);
    return { game, share, best: card.querySelector('.best') };
  });
  return {
    section: 'quick',
    title: 'Schnelles Spiel',
    enter() {
      session.toCurrent();
      for (const { game, share, best } of cards) {
        const record = session.records.best[game];
        text(best, recordLine(game, record));
        share.hidden = !record.points;
        text(share, 'Rekord teilen');
      }
    }
  };
}
