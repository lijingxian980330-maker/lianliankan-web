import { GRAVITY_LABEL, GRAVITY_ROTATION_DEG } from "./levels.js";

export const GLYPHS = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
  "Y",
  "Z",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
];

const TILE_IMAGES = [
  "1.%E7%92%A71.PNG",
  "1.%E7%92%A72.PNG",
  "1.%E7%92%A73.PNG",
  "2.%E7%90%AE.PNG",
  "3.%E5%9C%AD.PNG",
  "4.%E7%90%A5.PNG",
  "5.%E7%92%8B.PNG",
  "6.%E7%92%9C.PNG",
  "%E8%9E%AD%E8%99%8E%E9%A3%9F%E4%BA%BA%E4%BD%A9.PNG",
  "%E2%80%9C%E6%99%AF%E5%AE%97%E9%99%8D%E8%99%8E%E2%80%9D.png",
  "%E5%87%A4%E5%BD%A2%E4%BD%A9.png",
  "%E5%88%BA%E9%B9%85%E9%94%A5%E6%9F%84.png",
  "%E5%B5%8C%E5%AE%9D%E7%9F%B3%E9%95%9C%E6%9E%B6.png",
  "%E6%8A%A0%E5%9B%BE%E7%89%88%E6%9C%AC.png",
  "%E7%81%B5%E8%8A%9D%E7%89%A1%E4%B8%B9%E9%B1%BC%E8%9D%A0%E7%BA%B9%E5%A6%82%E6%84%8F.png",
];

export function glyphForId(id) {
  return GLYPHS[(id - 1) % GLYPHS.length];
}

export function imageUrlForId(id) {
  const idx = (id - 1) % TILE_IMAGES.length;
  const encoded = TILE_IMAGES[idx];
  return `./sucai/thumbs/${encoded}`;
}

export function setHud({ level, remaining, gravity }) {
  document.getElementById("hudLevel").textContent = String(level);
  document.getElementById("hudRemaining").textContent = String(remaining);
  document.getElementById("hudGravityText").textContent = GRAVITY_LABEL[gravity] ?? gravity;
  const deg = GRAVITY_ROTATION_DEG[gravity] ?? 0;
  document.getElementById("hudGravityArrow").style.transform = `translateY(-6px) rotate(${deg}deg)`;
}

export function setTimerHud({ remainingMs, totalMs }) {
  const bar = document.getElementById("hudTimerBar");
  const text = document.getElementById("hudTimerText");
  if (!bar || !text) return;

  const clampedTotal = Math.max(1, Number(totalMs) || 1);
  const clampedRemaining = Math.max(0, Math.min(clampedTotal, Number(remainingMs) || 0));
  const ratio = clampedRemaining / clampedTotal;

  bar.style.setProperty("--p", String(ratio));

  const totalSeconds = Math.ceil(clampedRemaining / 1000);
  const mm = Math.floor(totalSeconds / 60);
  const ss = totalSeconds % 60;
  text.textContent = `${mm}:${String(ss).padStart(2, "0")}`;
}

export function showToast(text, ms = 900) {
  const el = document.getElementById("toast");
  el.textContent = text;
  if (ms > 0) {
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => {
      if (el.textContent === text) el.textContent = "";
    }, ms);
  }
}
showToast._t = 0;

export function modalOpen({ title, body, primaryText }) {
  const modal = document.getElementById("modal");
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").textContent = body;
  document.getElementById("modalPrimary").textContent = primaryText;
  modal.setAttribute("data-open", "true");
  modal.setAttribute("aria-hidden", "false");
}

export function modalClose() {
  const modal = document.getElementById("modal");
  modal.removeAttribute("data-open");
  modal.setAttribute("aria-hidden", "true");
}

export function bindModalPrimary(handler) {
  document.getElementById("modalPrimary").onclick = handler;
}

export function renderBoard({ boardEl, grid, selectedKey, hintKeys }) {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  boardEl.style.setProperty("--cols", String(cols));
  boardEl.style.setProperty("--rows", String(rows));

  const frag = document.createDocumentFragment();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = grid[r][c];
      if (id == null) {
        const spacer = document.createElement("div");
        spacer.style.width = "100%";
        spacer.style.aspectRatio = "1 / 1";
        spacer.style.borderRadius = "12px";
        spacer.style.background = "rgba(255,255,255,0.0)";
        frag.appendChild(spacer);
        continue;
      }

      const btn = document.createElement("button");
      btn.className = "tile";
      btn.type = "button";
      btn.dataset.r = String(r);
      btn.dataset.c = String(c);
      btn.dataset.id = String(id);

      const key = `${r},${c}`;
      if (selectedKey === key) btn.dataset.state = "selected";
      if (hintKeys && hintKeys.has(key)) btn.dataset.state = "hint";

      const glyph = document.createElement("div");
      glyph.className = "tile__glyph";

      const img = document.createElement("img");
      img.className = "tile__img";
      img.alt = glyphForId(id);
      img.decoding = "async";
      img.loading = "lazy";
      img.src = imageUrlForId(id);
      img.onerror = () => {
        // Fallback for missing/blocked assets.
        glyph.textContent = glyphForId(id);
      };
      glyph.appendChild(img);

      btn.appendChild(glyph);

      frag.appendChild(btn);
    }
  }

  boardEl.replaceChildren(frag);
}

export function getTileRect(boardWrapEl, tileEl) {
  const wrapRect = boardWrapEl.getBoundingClientRect();
  const r = tileEl.getBoundingClientRect();
  return {
    x: r.left - wrapRect.left,
    y: r.top - wrapRect.top,
    w: r.width,
    h: r.height,
  };
}

export function drawLinkPath({ boardWrapEl, boardEl, pathPadded, rows, cols, ms = 320 }) {
  // Padded grid is (rows+2) x (cols+2). Map padded point to board cell center.
  // We draw in boardWrapEl coordinate space using viewBox (0..100).
  const overlay = document.getElementById("linkOverlay");
  const pathEl = document.getElementById("linkPath");

  const wrapRect = boardWrapEl.getBoundingClientRect();
  overlay.setAttribute("viewBox", `0 0 ${wrapRect.width} ${wrapRect.height}`);

  const cellCenters = [];
  for (const p of pathPadded) {
    const pr = p.r;
    const pc = p.c;

    // inside real board cell?
    if (pr >= 1 && pr <= rows && pc >= 1 && pc <= cols) {
      const selector = `.tile[data-r="${pr - 1}"][data-c="${pc - 1}"]`;
      const tileEl = boardEl.querySelector(selector);
      if (tileEl) {
        const rect = getTileRect(boardWrapEl, tileEl);
        cellCenters.push({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
      } else {
        cellCenters.push(null);
      }
      continue;
    }

    // outside border: project to just outside board bounds
    const boardRect = boardEl.getBoundingClientRect();
    const localBoardX = boardRect.left - wrapRect.left;
    const localBoardY = boardRect.top - wrapRect.top;

    const cellW = boardRect.width / cols;
    const cellH = boardRect.height / rows;

    const x = localBoardX + (pc - 0.5) * cellW;
    const y = localBoardY + (pr - 0.5) * cellH;
    cellCenters.push({ x, y });
  }

  // Filter any nulls defensively
  const pts = cellCenters.filter(Boolean);
  if (pts.length < 2) return;

  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i].x.toFixed(2)} ${pts[i].y.toFixed(2)}`;
  }

  pathEl.setAttribute("d", d);
  pathEl.style.opacity = "1";
  window.setTimeout(() => {
    pathEl.style.opacity = "0";
  }, ms);
}

export function flashInvalid(tileEl) {
  tileEl.dataset.state = "invalid";
  window.setTimeout(() => {
    if (tileEl.dataset.state === "invalid") tileEl.dataset.state = "";
  }, 240);
}
