const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const energyEl = document.getElementById('energy');
const levelEl = document.getElementById('level');
const comboEl = document.getElementById('combo');
const restartBtn = document.getElementById('restartBtn');
const upgradeBtn = document.getElementById('upgradeBtn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');

const W = canvas.width;
const H = canvas.height;
const keys = new Set();

const state = {
  score: 0,
  energy: 100,
  level: 1,
  combo: 1,
  miningPower: 1,
  gameOver: false,
  player: { x: W / 2, y: H / 2, size: 14, speed: 2.2 },
  ores: [],
  rocks: [],
  particles: [],
  lastMineAt: 0,
};

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function spawnOre() {
  state.ores.push({
    x: rand(20, W - 20),
    y: rand(20, H - 20),
    size: rand(7, 11),
    value: Math.random() < 0.15 ? 20 : 8,
  });
}

function spawnRock() {
  state.rocks.push({
    x: rand(20, W - 20),
    y: rand(20, H - 20),
    size: rand(10, 18),
    vx: rand(-1.2, 1.2),
    vy: rand(-1.2, 1.2),
  });
}

function reset() {
  state.score = 0;
  state.energy = 100;
  state.level = 1;
  state.combo = 1;
  state.miningPower = 1;
  state.gameOver = false;
  state.player = { x: W / 2, y: H / 2, size: 14, speed: 2.2 };
  state.ores = [];
  state.rocks = [];
  state.particles = [];
  for (let i = 0; i < 14; i += 1) spawnOre();
  for (let i = 0; i < 5; i += 1) spawnRock();
  hideOverlay();
  syncUi();
}

function syncUi() {
  scoreEl.textContent = state.score;
  energyEl.textContent = Math.max(0, Math.round(state.energy));
  levelEl.textContent = state.level;
  comboEl.textContent = `x${state.combo}`;
}

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.classList.remove('hidden');
}

function hideOverlay() {
  overlay.classList.add('hidden');
}

function movePlayer() {
  let dx = 0;
  let dy = 0;
  if (keys.has('ArrowUp') || keys.has('w')) dy -= 1;
  if (keys.has('ArrowDown') || keys.has('s')) dy += 1;
  if (keys.has('ArrowLeft') || keys.has('a')) dx -= 1;
  if (keys.has('ArrowRight') || keys.has('d')) dx += 1;

  if (dx || dy) {
    const len = Math.hypot(dx, dy) || 1;
    state.player.x += (dx / len) * state.player.speed;
    state.player.y += (dy / len) * state.player.speed;
  }

  state.player.x = Math.max(state.player.size, Math.min(W - state.player.size, state.player.x));
  state.player.y = Math.max(state.player.size, Math.min(H - state.player.size, state.player.y));
}

function updateRocks() {
  state.rocks.forEach((r) => {
    r.x += r.vx;
    r.y += r.vy;
    if (r.x < r.size || r.x > W - r.size) r.vx *= -1;
    if (r.y < r.size || r.y > H - r.size) r.vy *= -1;
  });
}

function handleCollisions(now) {
  for (let i = state.ores.length - 1; i >= 0; i -= 1) {
    const ore = state.ores[i];
    const d = Math.hypot(state.player.x - ore.x, state.player.y - ore.y);
    if (d < state.player.size + ore.size) {
      state.ores.splice(i, 1);
      const fastCombo = now - state.lastMineAt < 1400;
      state.combo = Math.min(8, fastCombo ? state.combo + 1 : 1);
      state.lastMineAt = now;
      const gained = Math.round(ore.value * state.combo * state.miningPower);
      state.score += gained;
      state.energy = Math.min(100, state.energy + (ore.value > 10 ? 9 : 2));
      spawnParticles(ore.x, ore.y, ore.value > 10 ? '#67d3ff' : '#8dff85');
      spawnOre();
    }
  }

  state.rocks.forEach((r) => {
    const d = Math.hypot(state.player.x - r.x, state.player.y - r.y);
    if (d < state.player.size + r.size) {
      state.energy -= 0.35;
      state.combo = 1;
      spawnParticles(state.player.x, state.player.y, '#ff6b6b', 1);
    }
  });
}

function spawnParticles(x, y, color, count = 4) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x,
      y,
      vx: rand(-1.7, 1.7),
      vy: rand(-1.7, 1.7),
      life: rand(20, 35),
      color,
    });
  }
}

function updateParticles() {
  state.particles = state.particles.filter((p) => p.life > 0);
  state.particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 1;
  });
}

function levelProgression() {
  const nextLevel = 1 + Math.floor(state.score / 180);
  if (nextLevel > state.level) {
    state.level = nextLevel;
    state.player.speed = Math.min(4, state.player.speed + 0.2);
    if (state.rocks.length < 12) spawnRock();
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = '#0d1327';
  for (let y = 0; y < H; y += 32) {
    for (let x = 0; x < W; x += 32) {
      if ((x + y) % 64 === 0) ctx.fillRect(x, y, 30, 30);
    }
  }

  state.ores.forEach((o) => {
    ctx.beginPath();
    ctx.fillStyle = o.value > 10 ? '#67d3ff' : '#8dff85';
    ctx.arc(o.x, o.y, o.size, 0, Math.PI * 2);
    ctx.fill();
  });

  state.rocks.forEach((r) => {
    ctx.beginPath();
    ctx.fillStyle = '#6a708d';
    ctx.arc(r.x, r.y, r.size, 0, Math.PI * 2);
    ctx.fill();
  });

  state.particles.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 3, 3);
  });

  ctx.beginPath();
  ctx.fillStyle = '#ffd46a';
  ctx.arc(state.player.x, state.player.y, state.player.size, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#161a2f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(state.player.x + 8, state.player.y + 4);
  ctx.lineTo(state.player.x + 15, state.player.y + 12);
  ctx.stroke();
}

function tick(ts = performance.now()) {
  if (!state.gameOver) {
    movePlayer();
    updateRocks();
    handleCollisions(ts);
    updateParticles();
    state.energy -= 0.03;
    levelProgression();
    if (state.energy <= 0) {
      state.gameOver = true;
      showOverlay('Игра окончена', `Итоговый счёт: ${state.score}. Нажми "Новая игра".`);
    }
    syncUi();
  }
  draw();
  requestAnimationFrame(tick);
}

window.addEventListener('keydown', (e) => keys.add(e.key));
window.addEventListener('keyup', (e) => keys.delete(e.key));

restartBtn.addEventListener('click', reset);
upgradeBtn.addEventListener('click', () => {
  if (state.score >= 50) {
    state.score -= 50;
    state.miningPower = Math.min(4, state.miningPower + 0.5);
    state.player.size = Math.min(18, state.player.size + 0.5);
    syncUi();
  }
});

reset();
tick();
