'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
];

const LINE_SCORES = [0, 100, 300, 500, 800];

// ---- Skins ----------------------------------------------------------------

// Shared grid helper — used by skins whose drawGrid differs only in strokeStyle
function drawGridLines(context, cols, rows, block, color) {
  context.strokeStyle = color;
  context.lineWidth = 0.5;
  for (let c = 1; c < cols; c++) {
    context.beginPath();
    context.moveTo(c * block, 0);
    context.lineTo(c * block, rows * block);
    context.stroke();
  }
  for (let r = 1; r < rows; r++) {
    context.beginPath();
    context.moveTo(0, r * block);
    context.lineTo(cols * block, r * block);
    context.stroke();
  }
}

const SKINS = {
  retro: {
    name: 'Retro',
    colors: [
      null,
      '#4dd0e1',
      '#ffd54f',
      '#ba68c8',
      '#81c784',
      '#e57373',
      '#7986cb',
      '#ffb74d',
    ],
    boardBg: '#1a1a25',
    gridColor: '#22222e',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      context.shadowBlur = 0;
      context.fillStyle = color;
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      // highlight
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      context.globalAlpha = 1;
    },
    drawGrid(context, cols, rows, block) {
      drawGridLines(context, cols, rows, block, this.gridColor);
    },
  },

  neon: {
    name: 'Neon',
    colors: [
      null,
      '#00f5ff', // I - electric cyan
      '#ffe600', // O - electric yellow
      '#ff00ff', // T - magenta
      '#00ff88', // S - electric green
      '#ff2266', // Z - hot red
      '#4488ff', // J - electric blue
      '#ff8800', // L - electric orange
    ],
    boardBg: '#000008',
    gridColor: '#0a0a1a',
    // Offscreen canvas used to batch glow: draw all blocks on it first,
    // then apply a single shadow + composite onto the main context.
    // This avoids setting shadowBlur per-block (which is very expensive).
    _offscreen: null,
    _offCtx: null,
    _getOffscreen(width, height) {
      if (!this._offscreen || this._offscreen.width !== width || this._offscreen.height !== height) {
        this._offscreen = document.createElement('canvas');
        this._offscreen.width = width;
        this._offscreen.height = height;
        this._offCtx = this._offscreen.getContext('2d');
      }
      return this._offCtx;
    },
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      const effectiveAlpha = alpha ?? 1;

      if (effectiveAlpha < 0.5) {
        // Ghost piece: draw as a dim outline, no glow (so it doesn't compete
        // visually with solid pieces and the landing position stays readable).
        context.globalAlpha = 0.35;
        context.shadowBlur = 0;
        context.strokeStyle = color;
        context.lineWidth = 1.5;
        context.strokeRect(x * size + 2, y * size + 2, size - 4, size - 4);
        context.globalAlpha = 1;
        return;
      }

      // Solid block: draw directly with shadow.  Shadow cost is proportional
      // to unique (shadowColor, shadowBlur) pairs per frame — we pay it once
      // per block.  The glow is kept tight (blur=12) for a reasonable balance
      // between visual quality and performance.
      context.globalAlpha = effectiveAlpha;
      context.shadowBlur = 12;
      context.shadowColor = color;
      context.fillStyle = color;
      context.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);
      // inner bright core (no shadow on this pass)
      context.shadowBlur = 0;
      context.fillStyle = 'rgba(255,255,255,0.3)';
      context.fillRect(x * size + 5, y * size + 5, size - 10, size - 10);
      context.globalAlpha = 1;
      context.shadowBlur = 0;
    },
    drawGrid(context, cols, rows, block) {
      drawGridLines(context, cols, rows, block, this.gridColor);
    },
  },

  pastel: {
    name: 'Pastel',
    colors: [
      null,
      '#a8d8ea', // I - soft sky
      '#ffeaa7', // O - soft yellow
      '#d7aefb', // T - soft lavender
      '#b5ead7', // S - soft mint
      '#ffb7b2', // Z - soft salmon
      '#a2c4f5', // J - soft blue
      '#ffc8a2', // L - soft peach
    ],
    boardBg: '#f5f0ff',
    gridColor: '#e0d8f0',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      context.shadowBlur = 0;
      const px = x * size + 2;
      const py = y * size + 2;
      const w = size - 4;
      const h = size - 4;
      const r = 6;
      // rounded rect via arc corners
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(px + r, py);
      context.lineTo(px + w - r, py);
      context.arcTo(px + w, py, px + w, py + r, r);
      context.lineTo(px + w, py + h - r);
      context.arcTo(px + w, py + h, px + w - r, py + h, r);
      context.lineTo(px + r, py + h);
      context.arcTo(px, py + h, px, py + h - r, r);
      context.lineTo(px, py + r);
      context.arcTo(px, py, px + r, py, r);
      context.closePath();
      context.fill();
      // soft top highlight — use r (not a hardcoded 6) so it tracks the
      // corner radius if it's ever changed
      context.fillStyle = 'rgba(255,255,255,0.45)';
      context.beginPath();
      context.moveTo(px + r, py);
      context.lineTo(px + w - r, py);
      context.arcTo(px + w, py, px + w, py + r, r);
      context.lineTo(px + w, py + r);
      context.lineTo(px, py + r);
      context.lineTo(px, py + r);
      context.arcTo(px, py, px + r, py, r);
      context.closePath();
      context.fill();
      context.globalAlpha = 1;
    },
    drawGrid(context, cols, rows, block) {
      drawGridLines(context, cols, rows, block, this.gridColor);
    },
  },

  pixel: {
    name: 'Pixel Art',
    colors: [
      null,
      '#4dd0e1',
      '#ffd54f',
      '#ba68c8',
      '#81c784',
      '#e57373',
      '#7986cb',
      '#ffb74d',
    ],
    boardBg: '#1a1a25',
    gridColor: '#22222e',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      context.shadowBlur = 0;
      const px = x * size;
      const py = y * size;
      // base fill
      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, size - 2, size - 2);
      // pixel grid pattern: 3x3 sub-pixels
      const sub = Math.floor((size - 2) / 3);
      context.fillStyle = 'rgba(0,0,0,0.25)';
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          // draw thin lines between sub-pixels
          if (dc < 2) {
            context.fillRect(px + 1 + (dc + 1) * sub, py + 1 + dr * sub, 1, sub);
          }
          if (dr < 2) {
            context.fillRect(px + 1 + dc * sub, py + 1 + (dr + 1) * sub, sub, 1);
          }
        }
      }
      // bright top-left corner pixel
      context.fillStyle = 'rgba(255,255,255,0.5)';
      context.fillRect(px + 2, py + 2, sub - 1, sub - 1);
      // dark bottom-right corner pixel
      context.fillStyle = 'rgba(0,0,0,0.3)';
      context.fillRect(px + 1 + 2 * sub, py + 1 + 2 * sub, sub - 1, sub - 1);
      context.globalAlpha = 1;
    },
    drawGrid(context, cols, rows, block) {
      drawGridLines(context, cols, rows, block, this.gridColor);
    },
  },
};

const SKIN_STORAGE_KEY = 'tetris.skin';
let activeSkin = SKINS.retro;

function applySkin(skinKey) {
  const skin = SKINS[skinKey];
  if (!skin) return;
  activeSkin = skin;
  canvas.style.background = skin.boardBg;
  nextCanvas.style.background = skin.boardBg;
  // Update selector to reflect active skin
  const sel = document.getElementById('skin-select');
  if (sel && sel.value !== skinKey) sel.value = skinKey;
  localStorage.setItem(SKIN_STORAGE_KEY, skinKey);
}

// ---- DOM ------------------------------------------------------------------

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * 7) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  merge();
  clearLines();
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  activeSkin.drawBlock(context, x, y, colorIndex, size, alpha);
}

function drawGrid() {
  activeSkin.drawGrid(ctx, COLS, ROWS, BLOCK);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropInterval = 1000;
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

// ---- Skin selector wiring -------------------------------------------------

document.getElementById('skin-select').addEventListener('change', e => {
  applySkin(e.target.value);
});

// Load saved skin before first draw
const savedSkin = localStorage.getItem(SKIN_STORAGE_KEY);
if (savedSkin && SKINS[savedSkin]) {
  applySkin(savedSkin);
} else {
  applySkin('retro');
}

// ---- Keyboard -------------------------------------------------------------

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

init();
