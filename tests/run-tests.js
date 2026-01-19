import { canLink } from "../src/pathfinding.js";
import { applyGravity, findAnyMove } from "../src/board.js";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function testCanLinkStraight() {
  const grid = [
    [1, null, null, 1],
  ];
  const res = canLink(grid, { r: 0, c: 0 }, { r: 0, c: 3 });
  assert(res.ok, "straight line should link");
}

function testCanLinkBlockedStraightUsesOutside() {
  const grid = [
    [1, 2, 2, 1],
  ];
  const res = canLink(grid, { r: 0, c: 0 }, { r: 0, c: 3 });
  assert(res.ok, "should link by routing outside border");
}

function testCanLinkTwoTurns() {
  const grid = [
    [1, null, null],
    [2, 2, null],
    [null, null, 1],
  ];
  const res = canLink(grid, { r: 0, c: 0 }, { r: 2, c: 2 });
  assert(res.ok, "should link within 2 turns");
}

function testCanLinkRejectThreeTurnsInside() {
  // Force a situation where inside needs 3 turns and outside is blocked by padding only? Hard to block padding,
  // so we use a case where even with outside, 2 turns isn't enough.
  const grid = [
    [1, 2, 2, 2, 2, 2, 2, 1],
  ];
  const res = canLink(grid, { r: 0, c: 0 }, { r: 0, c: 7 });
  // Outside can still do 2 turns here (up, across, down) because border is empty.
  // So instead, test a more constrained multi-row where 2 turns cannot reach.
  const grid2 = [
    [1, 2, 2],
    [2, 2, 2],
    [2, 2, 1],
  ];
  const res2 = canLink(grid2, { r: 0, c: 0 }, { r: 2, c: 2 });
  assert(!res2.ok, "fully blocked should not link");
}

function testGravityDownStable() {
  const grid = [
    [1, null],
    [2, 3],
    [null, 4],
  ];
  const out = applyGravity(grid, "down");
  assert(out[2][0] === 2 && out[1][0] === 1, "down gravity should pack to bottom, stable order");
  assert(out[2][1] === 4 && out[1][1] === 3, "down gravity should pack to bottom");
}

function testFindAnyMove() {
  const grid = [
    [1, null, 1],
  ];
  const mv = findAnyMove(grid);
  assert(mv && mv.a && mv.b, "should find at least one move");
}

const tests = [
  testCanLinkStraight,
  testCanLinkBlockedStraightUsesOutside,
  testCanLinkTwoTurns,
  testCanLinkRejectThreeTurnsInside,
  testGravityDownStable,
  testFindAnyMove,
];

let passed = 0;
for (const t of tests) {
  try {
    t();
    passed++;
  } catch (e) {
    console.error(`FAIL: ${t.name}: ${e.message}`);
    process.exitCode = 1;
    break;
  }
}

if (process.exitCode !== 1) {
  console.log(`OK: ${passed}/${tests.length} tests passed`);
}
