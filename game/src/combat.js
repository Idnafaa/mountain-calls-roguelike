// combat.js — turn-based fights where every foe telegraphs its next
// move, so an ordinary encounter is a choice, not a dice roll:
// step out of a wind-up, sidestep a charge, keep a wraith in the light,
// or wave a torch at wolves. Attacking a foe mid-wind-up staggers it.
import { FOES } from './config.js';

export function foeAt(game, x, y) {
  return game.pass.regions[game.regionIndex].foes.find((f) => f.x === x && f.y === y && f.hp > 0);
}

export function playerHas(game, gear) {
  return game.pack.includes(gear);
}

function dist(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function lineClear(region, x0, y0, x1, y1) {
  const dx = Math.sign(x1 - x0);
  const dy = Math.sign(y1 - y0);
  let x = x0;
  let y = y0;
  while (x !== x1 || y !== y1) {
    if (x !== x1) x += dx;
    else if (y !== y1) y += dy;
    if (x === x1 && y === y1) break;
    const t = region.grid[y][x];
    if (t === '#' || t === 'T' || t === 'X') return false;
  }
  return true;
}

// What this foe will do on its next turn, written where the player
// can read it: the HUD lists it, and the map marks a wind-up with '!'.
export function planIntent(game, foe) {
  const p = game.player;
  const region = game.pass.regions[game.regionIndex];
  const d = dist(foe.x, foe.y, p.x, p.y);
  if (foe.scared > 0) {
    foe.intent = 'flee';
    foe.intentText = `${foe.name} flees from the torch!`;
    return;
  }
  if (foe.style === 'charge') {
    const aligned = (foe.x === p.x || foe.y === p.y) && d >= 2 && d <= 4 && lineClear(region, foe.x, foe.y, p.x, p.y);
    if (aligned) {
      foe.intent = 'charge';
      foe.intentText = `${foe.name} lowers its horns — it will charge straight at you! Sidestep.`;
      return;
    }
  }
  if (foe.style === 'drain') {
    const lit = playerHas(game, 'lantern');
    if (!lit && d === 2 && lineClear(region, foe.x, foe.y, p.x, p.y)) {
      foe.intent = 'drain';
      foe.intentText = `${foe.name} gathers in the dark — it will drain you from two paces. Light or distance.`;
      return;
    }
  }
  if (foe.style === 'windup' && d === 1) {
    foe.intent = 'windup';
    foe.intentText = `${foe.name} winds up a heavy swing — step away, or strike first to stagger it.`;
    return;
  }
  if (foe.style === 'stalk' && d <= 3) {
    foe.intent = 'stalk';
    foe.intentText = `${foe.name} stalks closer, circling for an opening.`;
    return;
  }
  foe.intent = 'approach';
  foe.intentText = '';
}

function hurtPlayer(game, amount, why) {
  const blocked = playerHas(game, 'shield') ? 1 : 0;
  const taken = Math.max(0, amount - blocked);
  game.player.hp -= taken;
  game.log.push(`${why} — you take ${taken} damage${blocked ? ' (buckler blocked 1)' : ''}.`);
  game.audio('hurt');
  if (game.player.hp <= 0) {
    game.player.hp = 0;
    game.over = true;
    game.outcome = 'slain';
    game.deathCause = why;
    game.log.push('You fall. The mountain keeps you.');
  }
}

function hurtFoe(game, foe, amount, why) {
  foe.hp -= amount;
  game.log.push(`${why} ${foe.name} takes ${amount}.`);
  if (foe.hp <= 0) {
    foe.hp = 0;
    game.slain++;
    game.log.push(`${foe.name} is slain.`);
    game.audio('kill');
    if (foe.kind === 'warden') {
      game.flags.beastSlain = true;
      game.log.push('The Summit Warden is driven out! The mountain stirs...');
      game.stir();
    }
  }
}

// The player's bump attack. Striking a foe mid-wind-up staggers it:
// its heavy swing never lands.
export function playerAttack(game, foe) {
  const staggered = foe.intent === 'windup';
  hurtFoe(game, foe, 3, staggered ? 'You strike as it winds up — staggered!' : 'You strike the');
  if (staggered && foe.hp > 0) {
    foe.intent = 'approach';
    foe.intentText = `${foe.name} is staggered and loses its swing.`;
  }
  game.audio('hit');
}

// One foe's turn. A pending intent fires first; then it plans the next.
export function foeAct(game, foe) {
  const region = game.pass.regions[game.regionIndex];
  const p = game.player;
  if (foe.hp <= 0) return;
  if (foe.scared > 0) {
    foe.scared--;
    stepAway(game, foe);
    planIntent(game, foe);
    return;
  }
  const d = dist(foe.x, foe.y, p.x, p.y);
  if (foe.intent === 'windup' && d === 1) {
    hurtPlayer(game, foe.heavy, `${foe.name}'s heavy swing lands`);
    foe.intent = null;
  } else if (foe.intent === 'charge') {
    chargeAt(game, foe);
  } else if (foe.intent === 'drain' && d === 2) {
    hurtPlayer(game, 2, `${foe.name} drains you from the dark`);
  } else if (foe.intent === 'windup' && d !== 1) {
    stepToward(game, foe);
  } else if (d === 1) {
    // A plain bump: ordinary, survivable, and the player's cue to move.
    let dmg = foe.atk;
    if (foe.kind === 'wolf') {
      const pack = region.foes.some((o) => o !== foe && o.kind === 'wolf' && o.hp > 0 && dist(o.x, o.y, p.x, p.y) === 1);
      if (pack) dmg += 1;
    }
    hurtPlayer(game, dmg, `${foe.name} bites`);
  } else if (foe.style === 'flutter') {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
    tryStep(game, foe, foe.x + dx, foe.y + dy);
  } else {
    stepToward(game, foe);
  }
  if (!game.over) planIntent(game, foe);
}

function chargeAt(game, foe) {
  const p = game.player;
  const dx = Math.sign(p.x - foe.x);
  const dy = Math.sign(p.y - foe.y);
  for (let step = 0; step < 2; step++) {
    const nx = foe.x + dx;
    const ny = foe.y + dy;
    if (nx === p.x && ny === p.y) {
      hurtPlayer(game, 4, `${foe.name} charges into you`);
      foe.x = nx - dx;
      foe.y = ny - dy;
      return;
    }
    if (!tryStep(game, foe, nx, ny)) {
      game.log.push(`${foe.name}'s charge crashes into rock.`);
      hurtFoe(game, foe, 1, 'The impact rattles the');
      return;
    }
  }
  foe.intent = null;
}

export function stepToward(game, foe) {
  const p = game.player;
  const dx = Math.sign(p.x - foe.x);
  const dy = Math.sign(p.y - foe.y);
  if (Math.abs(p.x - foe.x) >= Math.abs(p.y - foe.y)) {
    if (!tryStep(game, foe, foe.x + dx, foe.y)) tryStep(game, foe, foe.x, foe.y + dy);
  } else if (!tryStep(game, foe, foe.x, foe.y + dy)) {
    tryStep(game, foe, foe.x + dx, foe.y);
  }
}

function stepAway(game, foe) {
  const p = game.player;
  const dx = Math.sign(foe.x - p.x);
  const dy = Math.sign(foe.y - p.y);
  if (!tryStep(game, foe, foe.x + dx, foe.y)) tryStep(game, foe, foe.x, foe.y + dy);
}

// A foe steps only onto open floor with no one standing there.
export function tryStep(game, foe, nx, ny) {
  const region = game.pass.regions[game.regionIndex];
  const t = region.grid[ny] && region.grid[ny][nx];
  const blocked = ['#', 'T', 'X', '~', '=', '%', '^'];
  if (!t || blocked.includes(t)) return false;
  if (game.player.x === nx && game.player.y === ny) return false;
  if (region.foes.some((o) => o !== foe && o.hp > 0 && o.x === nx && o.y === ny)) return false;
  foe.x = nx;
  foe.y = ny;
  return true;
}
