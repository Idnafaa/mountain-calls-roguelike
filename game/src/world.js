// world.js — grows one seeded mountain pass: nine connected regions,
// each a small ASCII map with stairs, hazards, stashes and foes.
// The base of every region is open floor, so the stairs are always
// reachable; obstacles and hazard bands only shape the walk, never block it.
import { MAP_W, MAP_H, REGIONS, GEAR_STASH, FOES, TILES } from './config.js';
import { makeRng } from './random.js';

export function blankGrid() {
  const g = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      row.push(x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1 ? TILES.wall : TILES.floor);
    }
    g.push(row);
  }
  return g;
}

function scatter(rng, grid, glyph, count, avoid) {
  let placed = 0;
  let guard = 0;
  while (placed < count && guard++ < count * 40) {
    const x = rng.int(2, MAP_W - 3);
    const y = rng.int(2, MAP_H - 3);
    if (grid[y][x] !== TILES.floor) continue;
    if (avoid && avoid.some(([ax, ay]) => Math.abs(ax - x) + Math.abs(ay - y) < 3)) continue;
    grid[y][x] = glyph;
    placed++;
  }
}

function carveLine(grid, x0, y0, x1, y1) {
  let x = x0;
  let y = y0;
  while (x !== x1) {
    if (grid[y][x] === TILES.wall || grid[y][x] === TILES.tree) grid[y][x] = TILES.floor;
    x += Math.sign(x1 - x);
  }
  while (y !== y1) {
    if (grid[y][x] === TILES.wall || grid[y][x] === TILES.tree) grid[y][x] = TILES.floor;
    y += Math.sign(y1 - y);
  }
}

// One region's map. `quest` tells it which quest pieces it must hold.
export function buildRegion(index, rng, quest) {
  const region = REGIONS[index];
  const grid = blankGrid();
  const up = { x: 2, y: Math.floor(MAP_H / 2) };
  const down = { x: MAP_W - 3, y: Math.floor(MAP_H / 2) };
  const features = []; // {x, y, kind, data}
  const foes = [];

  // Pine and rock obstacles, kept off the stair line.
  const trees = region.name === 'Pinewood' ? 26 : region.name === 'Trailhead' ? 14 : 6;
  scatter(rng, grid, TILES.tree, trees, [ [up.x, up.y], [down.x, down.y] ]);
  scatter(rng, grid, TILES.rock, rng.int(4, 9), [ [up.x, up.y], [down.x, down.y] ]);
  if (region.name === 'Old Quarry') scatter(rng, grid, TILES.spikes, 6, [ [up.x, up.y], [down.x, down.y] ]);

  // Stairs: '<' west (back), '>' east (onward). Region 1's '<' is the
  // trailhead itself; region 9 has no onward stair.
  grid[up.y][up.x] = TILES.up;
  features.push({ x: up.x, y: up.y, kind: 'up' });
  if (index < 8) {
    grid[down.y][down.x] = TILES.down;
    features.push({ x: down.x, y: down.y, kind: 'down' });
  }

  // Hazard bands, each with its gate on the near side.
  if (index === 5) {
    // Wind Gap: a chasm band across the map; rope lets you step on '~'.
    for (let y = 1; y < MAP_H - 1; y++) grid[y][38] = TILES.chasm;
    carveLine(grid, up.x, up.y, 36, up.y);
    carveLine(grid, 40, down.y, down.x, down.y);
  }
  if (index === 4) {
    // Frozen Stair: an ice field around the far stair; crampons steady you.
    for (let y = 6; y < 14; y++) for (let x = 40; x < 50; x++) {
      if (grid[y][x] === TILES.floor) grid[y][x] = TILES.ice;
    }
  }
  if (index === 3 || index === 7) {
    // Mist Hollow and the Switchbacks breathe miasma; a ward charm blocks it.
    scatter(rng, grid, TILES.miasma, index === 3 ? 10 : 14, [ [up.x, up.y], [down.x, down.y] ]);
  }

  // Gear stashes: one chest per piece, in its home region.
  for (const [gear, home] of Object.entries(GEAR_STASH)) {
    if (home !== index + 1) continue;
    const cx = rng.int(4, MAP_W - 6);
    const cy = rng.int(3, MAP_H - 4);
    grid[cy][cx] = TILES.chest;
    features.push({ x: cx, y: cy, kind: 'chest', data: gear });
  }
  // A few herb tufts, always good to find.
  scatter(rng, grid, '+', rng.int(2, 4), [ [up.x, up.y], [down.x, down.y] ]);

  // Quest pieces.
  if (index === 0) {
    const wx = rng.int(6, 12);
    const wy = rng.int(3, MAP_H - 4);
    grid[wy][wx] = TILES.stone;
    features.push({ x: wx, y: wy, kind: 'waystone' });
  }
  if (index === 6) {
    const sx = Math.floor(MAP_W / 2);
    const sy = Math.floor(MAP_H / 2) - 2;
    grid[sy][sx] = TILES.shrine;
    features.push({ x: sx, y: sy, kind: 'shrine' });
    if (quest === 'relic') {
      grid[sy][sx + 2] = TILES.relic;
      features.push({ x: sx + 2, y: sy, kind: 'relic' });
    }
  }
  if (quest === 'curse' && (index === 3 || index === 5 || index === 7)) {
    const qx = rng.int(6, MAP_W - 7);
    const qy = rng.int(3, MAP_H - 4);
    grid[qy][qx] = TILES.shard;
    features.push({ x: qx, y: qy, kind: 'shard' });
  }
  if (index === 8) {
    if (quest === 'beast') {
      const bx = MAP_W - 8;
      const by = Math.floor(MAP_H / 2);
      foes.push(makeFoe('warden', bx, by));
    } else {
      const cx = MAP_W - 8;
      const cy = Math.floor(MAP_H / 2);
      grid[cy][cx] = TILES.cairn;
      features.push({ x: cx, y: cy, kind: 'cairn' });
    }
  }

  // Ordinary foes for the region, away from the stairs.
  const kinds = region.foes;
  const count = rng.int(3, 5);
  let guard = 0;
  while (foes.length < count + (quest === 'beast' && index === 8 ? 1 : 0) && guard++ < 200) {
    const fx = rng.int(4, MAP_W - 5);
    const fy = rng.int(2, MAP_H - 3);
    if (grid[fy][fx] !== TILES.floor) continue;
    if (Math.abs(fx - up.x) + Math.abs(fy - up.y) < 4) continue;
    if (Math.abs(fx - down.x) + Math.abs(fy - down.y) < 3) continue;
    foes.push(makeFoe(rng.pick(kinds), fx, fy));
  }

  return { index, name: region.name, desc: region.desc, light: region.light, grid, features, foes, stirred: false };
}

export function makeFoe(kind, x, y) {
  const def = FOES[kind];
  return { kind, glyph: def.glyph, name: def.name, hp: def.hp, maxHp: def.hp, atk: def.atk, style: def.style, heavy: def.heavy || 0, x, y, intent: null, intentText: '', scared: 0, stirred: false };
}

// The whole pass for one seed: quest kind, nine regions, clue target.
export function buildPass(seed) {
  const rng = makeRng('mountain:' + seed);
  const quest = rng.pick(['relic', 'curse', 'beast']);
  const regions = [];
  for (let i = 0; i < 9; i++) regions.push(buildRegion(i, rng, quest));
  return { seed, quest, regions };
}

// The mountain stirs once the quest's heart is settled: rockfalls wall
// off the old line in two regions, a scree chute opens from the Shrine,
// fog thickens, and stirred foes wake in every region behind you.
export function stirPass(pass, rng) {
  for (const region of pass.regions) {
    region.stirred = true;
    region.light = Math.max(3, region.light - 2);
    if (region.index === 2 || region.index === 5) {
      const bandX = region.index === 2 ? 28 : 20;
      for (let y = 1; y < MAP_H - 1; y++) {
        if (region.grid[y][bandX] === TILES.floor) region.grid[y][bandX] = TILES.rockfall;
      }
      // One gap in the band, away from the old stair line.
      const gapY = rng.int(3, MAP_H - 4);
      region.grid[gapY][bandX] = TILES.floor;
      region.features.push({ x: bandX, y: gapY, kind: 'gap' });
    }
    if (region.index === 6) {
      const cx = 6;
      const cy = MAP_H - 4;
      region.grid[cy][cx] = TILES.chute;
      region.features.push({ x: cx, y: cy, kind: 'chute' });
    }
    // A stirred foe wakes near the middle of each region.
    if (region.index > 0 && region.index < 8) {
      const kinds = REGIONS[region.index].foes;
      const fx = rng.int(8, MAP_W - 9);
      const fy = rng.int(3, MAP_H - 4);
      if (region.grid[fy][fx] === TILES.floor) {
        const foe = makeFoe(rng.pick(kinds), fx, fy);
        foe.hp += 2; foe.maxHp += 2; foe.stirred = true;
        region.foes.push(foe);
      }
    }
  }
}

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return TILES.wall;
  return region.grid[y][x];
}

export function setTile(region, x, y, glyph) {
  region.grid[y][x] = glyph;
}

// Breadth-first walkability from a point, over tiles the player can
// ever stand on (walls, trees and rock block; hazards count as open:
// the gear check happens when stepping, not when pathing).
export function reachable(region, sx, sy) {
  const seen = new Set([sx + ',' + sy]);
  const queue = [[sx, sy]];
  const blocked = new Set([TILES.wall, TILES.tree, TILES.rock, TILES.rockfall]);
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const key = nx + ',' + ny;
      if (seen.has(key)) continue;
      const t = tileAt(region, nx, ny);
      if (blocked.has(t)) continue;
      seen.add(key);
      queue.push([nx, ny]);
    }
  }
  return seen;
}
