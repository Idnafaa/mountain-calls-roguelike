// input.js — keyboard map and click-to-walk pathfinding.
// Movement keys: arrows and WASD, plus Q/E/Z/C for diagonals.
export const KEY_DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  Q: [-1, -1], E: [1, -1], Z: [-1, 1], C: [1, 1],
};

const WALKABLE = new Set(['.', ',', '+', '<', '>', 'C', 'W', 'S', '*', '♦', '»', 'A', '~', '=', '%', '^']);

// Breadth-first path over tiles the player may stand on, for click-to-walk.
// Hazard tiles count as walkable here; the step rules still check gear.
export function findPath(region, sx, sy, tx, ty) {
  if (tx === sx && ty === sy) return [];
  const key = (x, y) => x + ',' + y;
  const prev = new Map([[key(sx, sy), null]]);
  const queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= region.grid[0].length || ny >= region.grid.length) continue;
      if (prev.has(key(nx, ny))) continue;
      if (!WALKABLE.has(region.grid[ny][nx])) continue;
      prev.set(key(nx, ny), [x, y]);
      if (nx === tx && ny === ty) {
        const path = [];
        let cur = [tx, ty];
        while (cur && !(cur[0] === sx && cur[1] === sy)) {
          path.unshift(cur);
          cur = prev.get(key(cur[0], cur[1]));
        }
        return path;
      }
      queue.push([nx, ny]);
    }
  }
  return null;
}
