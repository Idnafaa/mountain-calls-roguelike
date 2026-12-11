// render.js — draws the pass as coloured ASCII and the side panel
// that keeps the seed, the region, the quest, the clue and the gear
// readable at a glance, even shrunk to a contact sheet.
import { MAP_W, MAP_H, REGIONS, GEAR, TILES } from './config.js';
import { questTitle, questStatus, questClue } from './quest.js';

const TILE_CLASS = {
  '#': 'wall', '.': 'floor', ',': 'grass', T: 'tree', '~': 'chasm',
  '=': 'ice', '%': 'miasma', '^': 'spikes', '<': 'stair', '>': 'stair',
  C: 'chest', W: 'stone', S: 'shrine', '*': 'relic', '♦': 'shard',
  X: 'rockfall', '»': 'chute', A: 'cairn', '+': 'herb',
};

const TILE_LABEL = {
  '#': 'rock wall', '.': 'trail', ',': 'grass', T: 'pine', '~': 'chasm (rope to cross)',
  '=': 'ice (crampons to cross safely)', '%': 'miasma (ward charm to walk)',
  '^': 'spike trap', '<': 'stairs up / trailhead', '>': 'stairs down', C: 'chest',
  W: 'waystone', S: 'shrine', '*': 'the Sunken Bell', '♦': 'ward shard',
  X: 'rockfall (pick to clear)', '»': 'scree chute', A: 'summit cairn', '+': 'healing herbs',
};

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Line-of-sight: a tile is seen when it is near and no wall, tree or
// rockfall stands on the straight line to it.
function losClear(region, x0, y0, x1, y1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 1; i < steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    const t = region.grid[y][x];
    if (t === '#' || t === 'T' || t === 'X') return false;
  }
  return true;
}

export function visibleTiles(game) {
  const region = game.pass.regions[game.regionIndex];
  const p = game.player;
  const radius = region.light + (game.pack.includes('lantern') ? 5 : 0);
  const seen = new Set();
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const d = Math.max(Math.abs(x - p.x), Math.abs(y - p.y));
      if (d <= radius && losClear(region, p.x, p.y, x, y)) seen.add(x + ',' + y);
    }
  }
  return seen;
}

export function render(game) {
  const region = game.pass.regions[game.regionIndex];
  const p = game.player;
  const seen = visibleTiles(game);
  const foes = region.foes.filter((f) => f.hp > 0);
  const foeByPos = new Map(foes.map((f) => [f.x + ',' + f.y, f]));

  let html = '';
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const key = x + ',' + y;
      const explored = game.explored.has(key);
      if (x === p.x && y === p.y) {
        html += '<span class="me">@</span>';
        continue;
      }
      const foe = foeByPos.get(key);
      if (foe && seen.has(key)) {
        const winding = foe.intent === 'windup' || foe.intent === 'charge';
        html += `<span class="foe${foe.stirred ? ' stirred' : ''}${winding ? ' warn' : ''}" title="${escapeHtml(foe.name)}">${foe.glyph}</span>`;
        continue;
      }
      if (!seen.has(key)) {
        html += explored ? '<span class="dim">·</span>' : ' ';
        continue;
      }
      const t = region.grid[y][x];
      const cls = TILE_CLASS[t] || 'floor';
      html += `<span class="${cls}">${escapeHtml(t)}</span>`;
    }
    html += '\n';
  }
  document.getElementById('map').innerHTML = html;

  // The tile under the player's feet, in plain words.
  const under = region.grid[p.y][p.x];
  document.getElementById('under').textContent = 'Underfoot: ' + (TILE_LABEL[under] || under);

  // Side panel: everything the brief asks to show on screen.
  const gearLine = game.pack.map((g, i) => `${i + 1}:${GEAR[g].name}`).join('  ') || '(empty — find gear in chests)';
  const hpBar = '♥'.repeat(Math.max(0, p.hp)) + '·'.repeat(Math.max(0, 20 - p.hp));
  const near = foes.filter((f) => Math.abs(f.x - p.x) + Math.abs(f.y - p.y) <= 5 && f.intentText);
  document.getElementById('side').innerHTML = `
    <div class="row"><b>Seed</b> ${escapeHtml(game.seed)}</div>
    <div class="row"><b>Region ${game.regionIndex + 1}/9</b> — ${REGIONS[game.regionIndex].name} <span class="muted">${REGIONS[game.regionIndex].desc}</span></div>
    <div class="row"><b>Quest</b> ${escapeHtml(questTitle(game.quest))}</div>
    <div class="row">${escapeHtml(questStatus(game))}</div>
    <div class="row"><b>True clue</b> ${escapeHtml(questClue(game.quest))}</div>
    <div class="row"><b>HP</b> <span class="hp">${hpBar}</span> ${p.hp}/20</div>
    <div class="row"><b>Pack (${game.pack.length}/4)</b> ${escapeHtml(gearLine)}</div>
    <div class="row"><b>Herbs</b> ${game.herbs} (h: use herb) &nbsp; <b>Turns</b> ${game.turns} &nbsp; <b>Slain</b> ${game.slain}</div>
    ${game.stirred ? '<div class="row stir">THE MOUNTAIN STIRS — the pass behind you has changed: rockfalls, fog, stirred foes. A scree chute opened at the Shrine.</div>' : ''}
    ${near.length ? `<div class="row warn">${near.map((f) => escapeHtml(f.intentText)).join('<br>')}</div>` : ''}
    <div class="row"><b>Regions</b> ${game.pass.regions.map((r, i) => `<span class="${i === game.regionIndex ? 'cur' : game.visited.has(i) ? 'vis' : 'unv'}" title="${r.name}">${i + 1}</span>`).join(' ')}</div>
    <div class="row muted">Move: arrows / WASD / QEZC diagonals · . wait · g get · 1-4 select gear · u use · x drop · n new run · ? help</div>
    <div class="row muted">All art is ASCII drawn in code; no external assets. Sounds are procedural WebAudio beeps. Original work, not a port.</div>`;

  const logEl = document.getElementById('log');
  logEl.innerHTML = game.log.slice(-6).map((l) => `<div>${escapeHtml(l)}</div>`).join('');
  logEl.scrollTop = logEl.scrollHeight;

  document.getElementById('region-label').textContent =
    `Region ${game.regionIndex + 1}/9 — ${REGIONS[game.regionIndex].name}`;
}
