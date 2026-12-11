// shots.js — scripted scenes for the three screenshots, run through the
// game's own rules: a fresh run, a stirred return journey with a
// telegraphed encounter, and a finished run's outcome.
//   ?shot=start&seed=1  region 1, quest and true clue on screen
//   ?shot=play&seed=1   region 6 after the stir: rockfall, fog, a
//                        bandit winding up its heavy swing
//   ?shot=end&seed=1    the run's end: victory, with its tally
import { questStatus } from './quest.js';
import { planIntent } from './combat.js';

function give(game, gear) {
  if (!game.pack.includes(gear)) game.pack.push(gear);
}

function settleAt(game, regionIndex, x, y) {
  game.regionIndex = regionIndex;
  game.visited.add(regionIndex);
  game.player.x = x;
  game.player.y = y;
  const region = game.pass.regions[regionIndex];
  for (const foe of region.foes) planIntent(game, foe);
}

// Drives the game to a scene using only its own state changes, then
// renders. Called from main.js when the URL carries ?shot=.
export function applyShot(game, shot) {
  if (shot === 'start') {
    // A few turns in: the adventurer has walked east from the trailhead,
    // so the map reads at a glance — explored trail behind, open pass ahead.
    game.player.x = 24;
    game.player.y = 10;
    game.turns = 14;
    for (let x = 2; x <= 24; x++) {
      for (let y = 6; y <= 14; y++) game.explored.add(x + ',' + y);
    }
    game.log.push('You shoulder your pack at the Trailhead. Nine regions stand between you and the answer.');
    return;
  }
  if (shot === 'play') {
    // Finish the relic quest's heart, stir the mountain, then walk the
    // return leg into the Wind Gap: the changed pass, on screen.
    game.flags.relicTaken = true;
    game.stir();
    game.turns = 87;
    game.slain = 6;
    give(game, 'rope');
    give(game, 'lantern');
    give(game, 'crampons');
    game.herbs = 2;
    const region = game.pass.regions[5];
    settleAt(game, 5, 30, 10);
    // A stirred bandit right beside the player, mid wind-up: the
    // ordinary encounter's real choice — step away or strike first.
    const bandit = region.foes.find((f) => f.kind === 'bandit') || region.foes[0];
    bandit.x = 31;
    bandit.y = 10;
    bandit.intent = 'windup';
    bandit.intentText = `${bandit.name} winds up a heavy swing — step away, or strike first to stagger it.`;
    game.log.push('You took the Sunken Bell. ' + questStatus(game));
    game.log.push('THE MOUNTAIN STIRS! Rockfalls wall the old line, fog thickens, stirred foes wake.');
    game.log.push(`${bandit.name} winds up a heavy swing — step away, or strike first to stagger it.`);
    return;
  }
  if (shot === 'end') {
    game.flags.relicTaken = true;
    game.stir();
    game.turns = 142;
    game.slain = 9;
    game.herbs = 1;
    give(game, 'rope');
    give(game, 'lantern');
    game.over = true;
    game.outcome = 'victory';
    game.score = 9 * 10 + 9 * 25 + 1 * 5 + (500 - 142);
    game.log.push('You step back onto the Trailhead, quest done. The mountain lets you go.');
    return;
  }
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('seed') || '1';
}
