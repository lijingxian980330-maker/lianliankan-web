function inBounds(r, c, rows, cols) {
  return r >= 0 && r < rows && c >= 0 && c < cols;
}

const DIRS = [
  { dr: -1, dc: 0 }, // up
  { dr: 1, dc: 0 }, // down
  { dr: 0, dc: -1 }, // left
  { dr: 0, dc: 1 }, // right
];

const DIR_NONE = 4;

export function canLink(grid, a, b) {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return { ok: false, path: null };

  if (!inBounds(a.r, a.c, rows, cols) || !inBounds(b.r, b.c, rows, cols)) return { ok: false, path: null };
  if (a.r === b.r && a.c === b.c) return { ok: false, path: null };

  const idA = grid[a.r][a.c];
  const idB = grid[b.r][b.c];
  if (idA == null || idB == null) return { ok: false, path: null };
  if (idA !== idB) return { ok: false, path: null };

  // Padded grid (outside-border routing)
  const H = rows + 2;
  const W = cols + 2;
  const occ = Array.from({ length: H }, () => Array(W).fill(false));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] != null) occ[r + 1][c + 1] = true;
    }
  }

  const start = { r: a.r + 1, c: a.c + 1 };
  const goal = { r: b.r + 1, c: b.c + 1 };

  // allow leaving start
  occ[start.r][start.c] = false;

  const INF = 99;
  const best = Array.from({ length: H }, () => Array.from({ length: W }, () => Array(5).fill(INF)));

  // For path reconstruction: store prev state per (r,c,dir) when improved
  const prev = Array.from({ length: H }, () => Array.from({ length: W }, () => Array(5).fill(null)));

  const q = [];
  q.push({ r: start.r, c: start.c, dir: DIR_NONE, turns: 0 });
  best[start.r][start.c][DIR_NONE] = 0;

  while (q.length) {
    const cur = q.shift();

    for (let ndir = 0; ndir < 4; ndir++) {
      const turns2 = cur.turns + (cur.dir !== DIR_NONE && cur.dir !== ndir ? 1 : 0);
      if (turns2 > 2) continue;

      // Ray expansion
      let nr = cur.r + DIRS[ndir].dr;
      let nc = cur.c + DIRS[ndir].dc;

      while (nr >= 0 && nr < H && nc >= 0 && nc < W) {
        if (occ[nr][nc] && !(nr === goal.r && nc === goal.c)) break;

        if (best[nr][nc][ndir] > turns2) {
          best[nr][nc][ndir] = turns2;
          prev[nr][nc][ndir] = { r: cur.r, c: cur.c, dir: cur.dir, ndir };

          if (nr === goal.r && nc === goal.c) {
            const path = reconstructPath(prev, start, goal, ndir);
            return { ok: true, path };
          }

          q.push({ r: nr, c: nc, dir: ndir, turns: turns2 });
        }

        nr += DIRS[ndir].dr;
        nc += DIRS[ndir].dc;
      }
    }
  }

  return { ok: false, path: null };
}

function reconstructPath(prev, start, goal, goalDir) {
  const points = [];
  let cur = { r: goal.r, c: goal.c, dir: goalDir };

  while (true) {
    points.push({ r: cur.r, c: cur.c });
    const p = prev[cur.r][cur.c][cur.dir];
    if (!p) break;
    cur = { r: p.r, c: p.c, dir: p.dir === 4 ? p.ndir : p.dir };
    if (cur.r === start.r && cur.c === start.c) {
      points.push({ r: start.r, c: start.c });
      break;
    }
  }

  points.reverse();
  return compressCollinear(points);
}

function compressCollinear(points) {
  if (points.length <= 2) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = out[out.length - 1];
    const b = points[i];
    const c = points[i + 1];
    const abR = b.r - a.r;
    const abC = b.c - a.c;
    const bcR = c.r - b.r;
    const bcC = c.c - b.c;

    // collinear if direction doesn't change (both vertical or both horizontal)
    const collinear = (abR === 0 && bcR === 0) || (abC === 0 && bcC === 0);
    if (!collinear) out.push(b);
  }
  out.push(points[points.length - 1]);
  return out;
}

export function pathToBoardPoints(pathPadded) {
  // Convert padded-grid points back to board coordinate space including outside border.
  // We keep padded coordinates for drawing; UI maps to pixel space.
  return pathPadded;
}
