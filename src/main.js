import { LEVELS } from "./levels.js";
import { mulberry32 } from "./rng.js";
import { applyGravity, countRemaining, findAnyMove, generateGrid, shuffleGrid } from "./board.js";
import { canLink } from "./pathfinding.js";
import { bindModalPrimary, drawLinkPath, flashInvalid, modalClose, modalOpen, renderBoard, setHud, setTimerHud, showToast } from "./ui.js";

const boardEl = document.getElementById("board");
const boardWrapEl = document.getElementById("boardWrap");

const state = {
  levelIndex: 0,
  grid: null,
  selected: null, // {r,c,id}
  inputLocked: false,
  rand: mulberry32(Date.now() ^ (Math.random() * 1e9)),
  hintKeys: null,
  timer: {
    id: 0,
    totalMs: 0,
    endsAt: 0,
    running: false,
  },
};

function currentLevel() {
  return LEVELS[state.levelIndex];
}

function levelDurationMs(levelIndex) {
  // Linear schedule: level 1 => 120s, level 10 => 60s
  const t = LEVELS.length <= 1 ? 0 : levelIndex / (LEVELS.length - 1);
  const seconds = 120 - t * 60;
  return Math.round(seconds * 1000);
}

function stopTimer() {
  if (state.timer.id) {
    window.clearInterval(state.timer.id);
  }
  state.timer.id = 0;
  state.timer.running = false;
}

function tickTimer() {
  if (!state.timer.running) return;
  const now = Date.now();
  const remainingMs = Math.max(0, state.timer.endsAt - now);

  setTimerHud({ remainingMs, totalMs: state.timer.totalMs });

  if (remainingMs <= 0) {
    handleTimeout();
  }
}

function startTimerForLevel(levelIndex) {
  stopTimer();

  const totalMs = levelDurationMs(levelIndex);
  state.timer.totalMs = totalMs;
  state.timer.endsAt = Date.now() + totalMs;
  state.timer.running = true;

  // immediate paint
  setTimerHud({ remainingMs: totalMs, totalMs });

  // 10fps is plenty for a progress bar and reduces overhead.
  state.timer.id = window.setInterval(tickTimer, 100);
}

function handleTimeout() {
  stopTimer();
  state.inputLocked = true;

  modalOpen({
    title: "闯关失败",
    body: "时间到！请重试本关。",
    primaryText: "重试",
  });

  bindModalPrimary(() => {
    modalClose();
    state.inputLocked = false;
    startLevel(state.levelIndex, { showIntro: false });
  });
}

function startLevel(levelIndex, { showIntro = true } = {}) {
  stopTimer();

  state.levelIndex = levelIndex;
  state.selected = null;
  state.hintKeys = null;
  state.inputLocked = false;

  const lvl = currentLevel();
  state.grid = generateGrid(lvl, state.rand);

  if (showIntro) {
    modalOpen({
      title: `第 ${lvl.level} 关`,
      body: `规则：最多 2 次拐弯可连线消除。\n本关对齐方向：${gravityText(lvl.gravity)}（每次消除后会整体向该方向对齐）。`,
      primaryText: "开始",
    });
    bindModalPrimary(() => {
      modalClose();
      render();
      startTimerForLevel(state.levelIndex);
    });
  } else {
    render();
    startTimerForLevel(state.levelIndex);
  }
}

function gravityText(gravity) {
  if (gravity === "up") return "向上";
  if (gravity === "down") return "向下";
  if (gravity === "left") return "向左";
  if (gravity === "right") return "向右";
  return gravity;
}

function render() {
  const lvl = currentLevel();
  const remaining = countRemaining(state.grid);

  setHud({
    level: lvl.level,
    remaining,
    gravity: lvl.gravity,
  });

  // keep timer HUD in sync in case layout changes
  if (state.timer.running) {
    const remainingMs = Math.max(0, state.timer.endsAt - Date.now());
    setTimerHud({ remainingMs, totalMs: state.timer.totalMs });
  }

  const selectedKey = state.selected ? `${state.selected.r},${state.selected.c}` : null;
  renderBoard({
    boardEl,
    grid: state.grid,
    selectedKey,
    hintKeys: state.hintKeys,
  });
}

function coordFromTileEl(tileEl) {
  return {
    r: Number(tileEl.dataset.r),
    c: Number(tileEl.dataset.c),
    id: Number(tileEl.dataset.id),
  };
}

async function handleTileClick(tileEl) {
  if (state.inputLocked) return;

  const { r, c, id } = coordFromTileEl(tileEl);
  if (state.grid[r][c] == null) return;

  state.hintKeys = null;

  if (!state.selected) {
    state.selected = { r, c, id };
    render();
    return;
  }

  // click same tile toggles
  if (state.selected.r === r && state.selected.c === c) {
    state.selected = null;
    render();
    return;
  }

  const a = { r: state.selected.r, c: state.selected.c };
  const b = { r, c };

  // different types -> select new
  if (state.selected.id !== id) {
    state.selected = { r, c, id };
    render();
    return;
  }

  // same type: check connect
  const res = canLink(state.grid, a, b);
  if (!res.ok) {
    flashInvalid(tileEl);
    showToast("这两个不能连起来");
    state.selected = { r, c, id };
    render();
    return;
  }

  // success
  state.inputLocked = true;

  // draw path
  drawLinkPath({
    boardWrapEl,
    boardEl,
    pathPadded: res.path,
    rows: state.grid.length,
    cols: state.grid[0].length,
    ms: 320,
  });

  // mark removed on DOM before rerender
  const prevSelectedKey = `${state.selected.r},${state.selected.c}`;
  const prevTileEl = boardEl.querySelector(`.tile[data-r="${state.selected.r}"][data-c="${state.selected.c}"]`);
  if (prevTileEl) prevTileEl.dataset.state = "removed";
  tileEl.dataset.state = "removed";

  await sleep(180);

  // Update model
  state.grid[a.r][a.c] = null;
  state.grid[b.r][b.c] = null;
  state.selected = null;

  // Apply gravity
  const lvl = currentLevel();
  state.grid = applyGravity(state.grid, lvl.gravity);

  render();

  // Stuck detection: if tiles remain but no move, auto-shuffle
  if (countRemaining(state.grid) > 0) {
    const move = findAnyMove(state.grid);
    if (!move) {
      showToast("无可消组合，已自动洗牌");
      state.grid = shuffleUntilSolvable(state.grid, 40);
      render();
    }
  }

  // Win check
  if (countRemaining(state.grid) === 0) {
    stopTimer();
    await sleep(180);
    advanceLevel();
    return;
  }

  state.inputLocked = false;
}

function shuffleUntilSolvable(grid, maxAttempts) {
  let cur = grid;
  for (let i = 0; i < maxAttempts; i++) {
    const shuffled = shuffleGrid(cur, state.rand);
    if (findAnyMove(shuffled)) return shuffled;
    cur = shuffled;
  }
  return cur;
}

function advanceLevel() {
  stopTimer();
  state.inputLocked = true;

  if (state.levelIndex >= LEVELS.length - 1) {
    modalOpen({
      title: "通关！",
      body: "10 关全部完成。\n想再来一局吗？",
      primaryText: "重新开始",
    });
    bindModalPrimary(() => {
      modalClose();
      state.inputLocked = false;
      startLevel(0, { showIntro: true });
    });
    return;
  }

  modalOpen({
    title: "过关！",
    body: "进入下一关…",
    primaryText: "继续",
  });
  bindModalPrimary(() => {
    modalClose();
    state.inputLocked = false;
    startLevel(state.levelIndex + 1, { showIntro: true });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Controls

document.getElementById("btnRestart").addEventListener("click", () => {
  if (state.inputLocked) return;
  startLevel(state.levelIndex, { showIntro: false });
});

document.getElementById("btnShuffle").addEventListener("click", () => {
  if (state.inputLocked) return;
  state.grid = shuffleUntilSolvable(state.grid, 40);
  state.selected = null;
  state.hintKeys = null;
  render();
  showToast("已洗牌");
});

document.getElementById("btnHint").addEventListener("click", () => {
  if (state.inputLocked) return;
  const move = findAnyMove(state.grid);
  if (!move) {
    showToast("没有可消组合");
    return;
  }
  const keys = new Set([`${move.a.r},${move.a.c}`, `${move.b.r},${move.b.c}`]);
  state.hintKeys = keys;
  render();
  window.setTimeout(() => {
    if (state.hintKeys === keys) {
      state.hintKeys = null;
      render();
    }
  }, 650);
});

// Board click delegation
boardEl.addEventListener("click", (e) => {
  const t = e.target;
  const tileEl = t && t.closest ? t.closest(".tile") : null;
  if (!tileEl) return;
  handleTileClick(tileEl);
});

// Boot
// Auto-start level 1 so the board is generated immediately on page load.
startLevel(0, { showIntro: false });
