import { shuffleInPlace } from "./rng.js";
import { canLink } from "./pathfinding.js";

export function createEmptyGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(null));
}

export function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

export function countRemaining(grid) {
  let n = 0;
  for (const row of grid) for (const v of row) if (v != null) n++;
  return n;
}

export function generateGrid({ rows, cols, tileTypes }, rand, maxAttempts = 60) {
  const total = rows * cols;
  if (total % 2 !== 0) throw new Error("Grid cell count must be even");

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const grid = createEmptyGrid(rows, cols);
    const pairCount = total / 2;

    const tiles = [];
    for (let i = 0; i < pairCount; i++) {
      const id = 1 + Math.floor(rand() * tileTypes);
      tiles.push(id, id);
    }

    shuffleInPlace(tiles, rand);

    let k = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        grid[r][c] = tiles[k++];
      }
    }

    if (findAnyMove(grid)) return grid;
  }

  // Fallback: return last generated even if stuck; UI will allow shuffle.
  const grid = createEmptyGrid(rows, cols);
  const total2 = rows * cols;
  const pairCount2 = total2 / 2;
  const tiles2 = [];
  for (let i = 0; i < pairCount2; i++) {
    const id = 1 + Math.floor(rand() * tileTypes);
    tiles2.push(id, id);
  }
  shuffleInPlace(tiles2, rand);
  let k2 = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) grid[r][c] = tiles2[k2++];
  return grid;
}

export function applyGravity(grid, gravity) {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const next = createEmptyGrid(rows, cols);

  if (gravity === "down") {
    for (let c = 0; c < cols; c++) {
      const col = [];
      for (let r = rows - 1; r >= 0; r--) if (grid[r][c] != null) col.push(grid[r][c]);
      let wr = rows - 1;
      for (const v of col) next[wr--][c] = v;
    }
    return next;
  }

  if (gravity === "up") {
    for (let c = 0; c < cols; c++) {
      const col = [];
      for (let r = 0; r < rows; r++) if (grid[r][c] != null) col.push(grid[r][c]);
      let wr = 0;
      for (const v of col) next[wr++][c] = v;
    }
    return next;
  }

  if (gravity === "left") {
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) if (grid[r][c] != null) row.push(grid[r][c]);
      let wc = 0;
      for (const v of row) next[r][wc++] = v;
    }
    return next;
  }

  if (gravity === "right") {
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = cols - 1; c >= 0; c--) if (grid[r][c] != null) row.push(grid[r][c]);
      let wc = cols - 1;
      for (const v of row) next[r][wc--] = v;
    }
    return next;
  }

  throw new Error(`Unknown gravity: ${gravity}`);
}

export function shuffleGrid(grid, rand) {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const tiles = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (grid[r][c] != null) tiles.push(grid[r][c]);
  shuffleInPlace(tiles, rand);
  const next = createEmptyGrid(rows, cols);
  let k = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] == null) continue;
      next[r][c] = tiles[k++];
    }
  }
  return next;
}

export function findAnyMove(grid) {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  const byId = new Map();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = grid[r][c];
      if (id == null) continue;
      let arr = byId.get(id);
      if (!arr) {
        arr = [];
        byId.set(id, arr);
      }
      arr.push({ r, c });
    }
  }

  for (const positions of byId.values()) {
    if (positions.length < 2) continue;
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const res = canLink(grid, positions[i], positions[j]);
        if (res.ok) return { a: positions[i], b: positions[j], path: res.path };
      }
    }
  }

  return null;
}
