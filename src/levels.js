export const LEVELS = [
  { level: 1, rows: 6, cols: 6, tileTypes: 8, gravity: "down" },
  { level: 2, rows: 6, cols: 8, tileTypes: 10, gravity: "left" },
  { level: 3, rows: 8, cols: 8, tileTypes: 12, gravity: "up" },
  { level: 4, rows: 8, cols: 10, tileTypes: 14, gravity: "right" },
  { level: 5, rows: 10, cols: 8, tileTypes: 16, gravity: "down" },
  { level: 6, rows: 10, cols: 10, tileTypes: 18, gravity: "left" },
  { level: 7, rows: 12, cols: 10, tileTypes: 20, gravity: "up" },
  { level: 8, rows: 12, cols: 12, tileTypes: 22, gravity: "right" },
  { level: 9, rows: 14, cols: 12, tileTypes: 24, gravity: "down" },
  { level: 10, rows: 14, cols: 14, tileTypes: 26, gravity: "left" },
];

export const GRAVITY_LABEL = {
  up: "向上",
  down: "向下",
  left: "向左",
  right: "向右",
};

export const GRAVITY_ROTATION_DEG = {
  up: 180,
  right: -90,
  down: 0,
  left: 90,
};
