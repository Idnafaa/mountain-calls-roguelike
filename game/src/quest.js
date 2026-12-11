// quest.js — the seed's one quest: what it asks, what counts as done,
// and the true clue versus the rumors that point the wrong way.
import { QUEST_TEXT, TILES } from './config.js';

export function questTargetRegion(quest) {
  if (quest === 'relic') return 7;
  if (quest === 'beast') return 9;
  return 7; // curse: shards in 4, 6, 8, broken at the shrine in 7
}

export function questTitle(quest) {
  return QUEST_TEXT[quest].title;
}

export function questGoal(quest) {
  return QUEST_TEXT[quest].goal;
}

export function questClue(quest) {
  return QUEST_TEXT[quest].clue;
}

// Two rumors, always wrong, always labelled as rumors: the waystone's
// clue is the only true one, and the game says so on the stone itself.
export function rumorsFor(quest, rng) {
  const wrong = {
    relic: ['a shivering trader swears the bell is buried in the Old Quarry', 'a goatherd heard bell-notes over the Frozen Stair'],
    curse: ['a pedlar claims one shard alone, kept in the Pinewood, ends the curse', 'a monk mutters the curse breaks itself at the Summit'],
    beast: ['a hunter insists the Warden dens in the Mist Hollow', 'a shepherd saw the beast drinking at the Old Quarry spring'],
  };
  return rng.shuffle(wrong[quest]).slice(0, 2);
}

// Has the run's heart been settled (relic taken, curse broken, beast slain)?
export function questSettled(game) {
  if (game.quest === 'relic') return game.flags.relicTaken;
  if (game.quest === 'curse') return game.flags.curseBroken;
  return game.flags.beastSlain;
}

// What the quest still needs, in one line for the HUD.
export function questStatus(game) {
  if (game.quest === 'relic') {
    return game.flags.relicTaken ? 'Bell recovered — walk back to the Trailhead.' : 'Find the Sunken Bell in the Shrine of Echoes (region 7).';
  }
  if (game.quest === 'curse') {
    if (game.flags.curseBroken) return 'Curse broken — walk back to the Trailhead.';
    return `Ward shards ${game.flags.shards}/3 — then break the curse at the shrine (region 7).`;
  }
  if (game.flags.beastSlain) return 'Warden driven out — walk back to the Trailhead.';
  return 'Slay the Summit Warden (region 9).';
}

// Standing on the shrine with all three shards breaks the curse.
export function canBreakCurse(game) {
  const region = game.pass.regions[game.regionIndex];
  const shrine = region.features.find((f) => f.kind === 'shrine');
  return game.quest === 'curse' && game.flags.shards >= 3 && shrine &&
    game.player.x === shrine.x && game.player.y === shrine.y && !game.flags.curseBroken;
}
