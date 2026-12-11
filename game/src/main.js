// main.js — When the Mountain Calls: state, turns and rules.
// One adventurer (@) crosses nine seeded regions on keyboard turns.
// Each seed sets one quest; the gear you carry opens the dangers;
// settling the quest stirs the mountain, and the walk back is changed.
import { MAP_W, MAP_H, PLAYER_MAX_HP, HERB_HEAL, MAX_HERBS, PACK_SLOTS, GEAR, TILES } from './config.js';
import { makeRng } from './random.js';
import { buildPass, stirPass, tileAt, setTile } from './world.js';
import { questSettled, questStatus, canBreakCurse, rumorsFor } from './quest.js';
import { foeAt, playerHas, playerAttack, foeAct, planIntent } from './combat.js';
import { render, visibleTiles } from './render.js';
import { KEY_DIRS, findPath } from './input.js';
import { beep } from './audio.js';

export function newGame(seed) {
  const rng = makeRng('mountain:' + seed);
  const pass = buildPass(seed);
  const region = pass.regions[0];
  const start = region.features.find((f) => f.kind === 'up');
  const game = {
    seed, pass, quest: pass.quest, rng,
    regionIndex: 0,
    player: { x: start.x + 2, y: start.y, hp: PLAYER_MAX_HP },
    pack: [], herbs: 1, selected: 0,
    turns: 0, slain: 0, visited: new Set([0]), explored: new Set(),
    flags: { relicTaken: false, shards: 0, curseBroken: false, beastSlain: false },
    stirred: false, over: false, outcome: null, deathCause: '', score: 0,
    log: [], path: null,
  };
  game.audio = (kind) => beep(kind);
  game.log.push(`Seed ${seed} — the mountain calls. One quest: ${questStatus(game)}`);
  game.log.push('Rumors (unproven): ' + rumorsFor(game.quest, rng).join(' — '));
  game.log.push('The waystone on this trail holds the TRUE clue. Read it (stand on W).');
  for (const foe of pass.regions[0].foes) planIntent(game, foe);
  game.stir = () => stir(game);
  return game;
}

function stir(game) {
  if (game.stirred) return;
  game.stirred = true;
  stirPass(game.pass, game.rng);
  game.log.push('THE MOUNTAIN STIRS! Rockfalls wall the old line, fog thickens, stirred foes wake — and a scree chute opened at the Shrine.');
  game.audio('quest');
}

function markExplored(game) {
  for (const key of visibleTiles(game)) game.explored.add(key);
}

function endTurn(game) {
  game.turns++;
  markExplored(game);
  const region = game.pass.regions[game.regionIndex];
  for (const foe of [...region.foes]) {
    if (game.over) break;
    foeAct(game, foe);
  }
  region.foes = region.foes.filter((f) => f.hp > 0);
  // Miasma bites only the unwarded.
  if (!game.over) {
    const t = tileAt(region, game.player.x, game.player.y);
    if (t === TILES.miasma && !playerHas(game, 'charm')) {
      game.player.hp -= 1;
      game.log.push('Miasma burns your lungs — 1 damage. (A ward charm would stop it.)');
      if (game.player.hp <= 0) {
        game.player.hp = 0;
        game.over = true;
        game.outcome = 'slain';
        game.deathCause = 'the mountain miasma';
      }
    }
  }
  if (game.over) finishRun(game);
  render(game);
}

function finishRun(game) {
  game.score = game.slain * 10 + game.visited.size * 25 + game.herbs * 5 + Math.max(0, 500 - game.turns);
  game.audio('death');
  showEnd(game);
}

function showEnd(game) {
  const el = document.getElementById('end');
  const won = game.outcome === 'victory';
  el.innerHTML = `
    <div class="panel">
    <h1>${won ? 'YOU CAME BACK DOWN' : 'THE MOUNTAIN KEEPS YOU'}</h1>
    <p>${won
      ? `Quest complete: ${questStatus(game)} You stood at the Trailhead again, alive.`
      : `Slain by ${game.deathCause || 'the mountain'} on turn ${game.turns}. Death ends the run.`}</p>
    <p>Seed ${game.seed} · Quest: ${game.quest} · Regions visited ${game.visited.size}/9 · Foes slain ${game.slain} · Turns ${game.turns} · Score ${game.score}</p>
    <p>${game.stirred ? 'The pass changed behind you: rockfalls, fog, stirred foes — you walked it anyway.' : 'The pass never stirred: the quest was never settled.'}</p>
    <p>Press N for a new run.</p>
    </div>`;
  el.classList.remove('hidden');
}

// Can the player step onto this tile, and what does it cost?
function stepCheck(game, x, y) {
  const region = game.pass.regions[game.regionIndex];
  const t = tileAt(region, x, y);
  if (t === TILES.wall || t === TILES.tree || t === TILES.rock || t === TILES.rockfall) {
    if (t === TILES.rockfall) game.log.push('Rockfall blocks the way. A rock pick (x: drop, u: use) clears it — or take the long way round.');
    return false;
  }
  if (t === TILES.chasm && !playerHas(game, 'rope')) {
    game.log.push('A chasm yawns ahead. You need a climbing rope to cross (~).');
    return false;
  }
  if (t === TILES.ice && !playerHas(game, 'crampons')) {
    game.log.push('Black ice — you slip and slide. (Crampons would steady you.)');
    return 'slip';
  }
  return true;
}

function movePlayer(game, dx, dy) {
  if (game.over) return;
  const p = game.player;
  const nx = p.x + dx;
  const ny = p.y + dy;
  const foe = foeAt(game, nx, ny);
  if (foe) {
    playerAttack(game, foe);
    endTurn(game);
    return;
  }
  const check = stepCheck(game, nx, ny);
  if (check === false) return;
  p.x = nx;
  p.y = ny;
  if (check === 'slip') {
    // A slip carries you one tile further in the same direction.
    const sx = nx + dx;
    const sy = ny + dy;
    const t = tileAt(game.pass.regions[game.regionIndex], sx, sy);
    if (t === TILES.floor || t === TILES.ice) {
      p.x = sx;
      p.y = sy;
      if (game.rng.chance(0.25)) {
        p.hp -= 1;
        game.log.push('You slip and fall hard — 1 damage.');
        if (p.hp <= 0) { p.hp = 0; game.over = true; game.outcome = 'slain'; game.deathCause = 'a fall on the ice'; finishRun(game); render(game); return; }
      }
    }
  }
  onArrive(game);
  endTurn(game);
}

function onArrive(game) {
  const region = game.pass.regions[game.regionIndex];
  const p = game.player;
  const t = tileAt(region, p.x, p.y);
  if (t === TILES.down) {
    game.regionIndex++;
    game.visited.add(game.regionIndex);
    const next = game.pass.regions[game.regionIndex];
    const up = next.features.find((f) => f.kind === 'up');
    p.x = up.x + 2;
    p.y = up.y;
    game.log.push(`You climb into region ${game.regionIndex + 1}/9 — ${next.name}, ${next.desc}.`);
    game.audio('stair');
    for (const foe of next.foes) planIntent(game, foe);
  } else if (t === TILES.up) {
    if (game.regionIndex === 0) {
      if (questSettled(game)) {
        game.over = true;
        game.outcome = 'victory';
        game.log.push('You step back onto the Trailhead, quest done. The mountain lets you go.');
        finishRun(game);
        return;
      }
      game.log.push('The Trailhead. Your quest still waits up the pass — press on.');
      return;
    }
    game.regionIndex--;
    const prev = game.pass.regions[game.regionIndex];
    const down = prev.features.find((f) => f.kind === 'down');
    p.x = down.x - 2;
    p.y = down.y;
    game.log.push(`You drop back into region ${game.regionIndex + 1}/9 — ${prev.name}.`);
    for (const foe of prev.foes) planIntent(game, foe);
  } else if (t === TILES.chute) {
    // The scree chute the stirring opened: Shrine straight to the Quarry.
    game.regionIndex = 2;
    game.visited.add(2);
    const q = game.pass.regions[2];
    const up = q.features.find((f) => f.kind === 'up');
    p.x = up.x + 2;
    p.y = up.y;
    game.log.push('You ride the scree chute down to the Old Quarry — the mountain changed, and the shortcut is yours.');
    for (const foe of q.foes) planIntent(game, foe);
  } else if (t === TILES.stone) {
    game.log.push(`WAYSTONE (true clue): ${questStatus(game)} — trust this, not the rumors.`);
  } else if (t === TILES.shrine) {
    game.log.push('The Shrine of Echoes. Something here answers when you speak.');
  } else if (t === TILES.cairn) {
    game.log.push('The summit cairn. The whole pass lies below you, nine regions of it.');
  }
}

function getItem(game) {
  if (game.over) return;
  const region = game.pass.regions[game.regionIndex];
  const p = game.player;
  const t = tileAt(region, p.x, p.y);
  const feature = region.features.find((f) => f.x === p.x && f.y === p.y);
  if (t === '+' || t === TILES.relic || t === TILES.shard) {
    if (t === '+') {
      if (game.herbs >= MAX_HERBS) { game.log.push('Your herb pouch is full (3).'); return; }
      game.herbs++;
      setTile(region, p.x, p.y, TILES.floor);
      game.log.push('You gather healing herbs. (+1 herb)');
    } else if (t === TILES.relic) {
      game.flags.relicTaken = true;
      setTile(region, p.x, p.y, TILES.floor);
      game.log.push('You lift the Sunken Bell — it is cold, and heavier than it looks. The mountain stirs...');
      game.audio('quest');
      stir(game);
    } else {
      game.flags.shards++;
      setTile(region, p.x, p.y, TILES.floor);
      game.log.push(`Ward shard ${game.flags.shards}/3 — cold as a river stone.`);
      game.audio('pickup');
    }
    endTurn(game);
    return;
  }
  if (feature && feature.kind === 'chest') {
    if (game.pack.length >= PACK_SLOTS) {
      game.log.push(`Your pack is full (4). Drop something first (1-4 to select, x to drop) — what you carry is the choice.`);
      return;
    }
    game.pack.push(feature.data);
    game.selected = game.pack.length - 1;
    setTile(region, p.x, p.y, TILES.floor);
    region.features = region.features.filter((f) => f !== feature);
    game.log.push(`You take the ${GEAR[feature.data].name} — ${GEAR[feature.data].use}.`);
    game.audio('pickup');
    endTurn(game);
    return;
  }
  game.log.push('Nothing here to take.');
}

function useSelected(game) {
  if (game.over) return;
  if (canBreakCurse(game)) {
    game.flags.curseBroken = true;
    game.log.push('You set the three shards in the shrine — the curse breaks like ice in spring. The mountain stirs...');
    game.audio('quest');
    stir(game);
    endTurn(game);
    return;
  }
  const gear = game.pack[game.selected];
  if (!gear) { game.log.push('Your pack is empty.'); return; }
  if (gear === 'torch') {
    const region = game.pass.regions[game.regionIndex];
    let scared = 0;
    for (const foe of region.foes) {
      if (foe.kind === 'wolf' && Math.abs(foe.x - game.player.x) + Math.abs(foe.y - game.player.y) <= 4) {
        foe.scared = 3;
        scared++;
      }
    }
    game.log.push(scared ? 'You wave the pine torch — the wolves yelp and scatter!' : 'You wave the torch. No wolves near enough to care.');
    endTurn(game);
    return;
  }
  if (gear === 'pick') {
    const region = game.pass.regions[game.regionIndex];
    let cleared = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const t = tileAt(region, game.player.x + dx, game.player.y + dy);
      if (t === TILES.rockfall) { setTile(region, game.player.x + dx, game.player.y + dy, TILES.floor); cleared++; }
    }
    game.log.push(cleared ? `You pick through the rockfall — ${cleared} cleared.` : 'No rockfall within reach of your pick.');
    endTurn(game);
    return;
  }
  // Herbs are used with the same key when no gear is selected... no:
  // 'u' on other gear just explains it.
  game.log.push(`${GEAR[gear].name}: ${GEAR[gear].use}. (It works by carrying it.)`);
}

function useHerb(game) {
  if (game.over) return;
  if (game.herbs <= 0) { game.log.push('No herbs left.'); return; }
  if (game.player.hp >= PLAYER_MAX_HP) { game.log.push('You are already hale.'); return; }
  game.herbs--;
  game.player.hp = Math.min(PLAYER_MAX_HP, game.player.hp + HERB_HEAL);
  game.log.push(`You chew the herbs — +${HERB_HEAL} HP.`);
  game.audio('pickup');
  endTurn(game);
}

function dropSelected(game) {
  if (game.over) return;
  const gear = game.pack[game.selected];
  if (!gear) { game.log.push('Nothing selected to drop.'); return; }
  const region = game.pass.regions[game.regionIndex];
  const p = game.player;
  setTile(region, p.x, p.y, TILES.chest);
  region.features.push({ x: p.x, y: p.y, kind: 'chest', data: gear });
  game.pack.splice(game.selected, 1);
  game.selected = Math.max(0, game.selected - 1);
  game.log.push(`You set down the ${GEAR[gear].name}. The mountain will keep it until you come back for it.`);
  endTurn(game);
}

function handleKey(game, key) {
  if (key === 'n' || key === 'N') {
    startNewRun(String(Math.floor(Math.random() * 90000) + 10));
    return;
  }
  if (game.over) return;
  const dir = KEY_DIRS[key];
  if (dir) { movePlayer(game, dir[0], dir[1]); return; }
  if (key === '.' || key === ' ') { game.log.push('You wait, listening to the mountain.'); endTurn(game); return; }
  if (key === 'g' || key === 'G') { getItem(game); return; }
  if (key === 'u' || key === 'U') { useSelected(game); return; }
  if (key === 'h' || key === 'H') { useHerb(game); return; }
  if (key === 'x' || key === 'X') { dropSelected(game); return; }
  if (key >= '1' && key <= '4') {
    const i = Number(key) - 1;
    if (game.pack[i]) { game.selected = i; game.log.push(`Selected: ${GEAR[game.pack[i]].name}.`); render(game); }
    return;
  }
  if (key === '?') {
    game.log.push('Move: arrows/WASD/QEZC · . wait · g get · 1-4 select · u use · h herb · x drop · click a tile to walk · n new run');
    render(game);
  }
}

// --- boot ---------------------------------------------------------------
let game = null;

export function startNewRun(seed) {
  game = newGame(seed);
  document.getElementById('end').classList.add('hidden');
  document.getElementById('title').classList.add('hidden');
  markExplored(game);
  render(game);
  return game;
}

export function currentGame() {
  return game;
}

export function boot() {
  document.getElementById('start-btn').addEventListener('click', () => {
    const seed = document.getElementById('seed-input').value.trim() || String(Math.floor(Math.random() * 90000) + 10);
    startNewRun(seed);
  });
  document.getElementById('seed-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const seed = e.target.value.trim() || String(Math.floor(Math.random() * 90000) + 10);
      startNewRun(seed);
    }
    e.stopPropagation();
  });
  document.getElementById('random-seed').addEventListener('click', () => {
    document.getElementById('seed-input').value = String(Math.floor(Math.random() * 90000) + 10);
  });
  document.getElementById('new-run').addEventListener('click', () => {
    document.getElementById('title').classList.remove('hidden');
    document.getElementById('end').classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (e.key === 'Enter' && !document.getElementById('title').classList.contains('hidden')) {
      const seed = document.getElementById('seed-input').value.trim() || String(Math.floor(Math.random() * 90000) + 10);
      startNewRun(seed);
      return;
    }
    if (!game) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    handleKey(game, e.key);
  });
  document.getElementById('map').addEventListener('click', (e) => {
    if (!game || game.over) return;
    const pre = e.currentTarget;
    const rect = pre.getBoundingClientRect();
    const style = getComputedStyle(pre);
    const cw = parseFloat(style.fontSize) * 0.6;
    const ch = parseFloat(style.lineHeight);
    const x = Math.floor((e.clientX - rect.left) / cw);
    const y = Math.floor((e.clientY - rect.top) / ch);
    const region = game.pass.regions[game.regionIndex];
    const path = findPath(region, game.player.x, game.player.y, x, y);
    if (path) game.path = path;
  });
  // Walk a queued click-path one tile per beat.
  setInterval(() => {
    if (!game || game.over || !game.path || !game.path.length) return;
    const [nx, ny] = game.path[0];
    const dx = Math.sign(nx - game.player.x);
    const dy = Math.sign(ny - game.player.y);
    const before = [game.player.x, game.player.y];
    movePlayer(game, dx, dy);
    if (game.player.x === before[0] && game.player.y === before[1]) game.path = null;
    else game.path.shift();
    if (game.over) game.path = null;
  }, 180);

  // Expose a small hook for the screenshot scenes and playtests.
  window.__mountainCalls = { get game() { return game; }, startNewRun, newGame };
}
