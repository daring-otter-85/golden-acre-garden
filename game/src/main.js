// Golden Acre — boot, game loop, shot presets for screenshots, day flow.
// Open index.html in a desktop browser; no build step, no network requests.
import { CANVAS_W, CANVAS_H, CROPS } from './config.js';
import { createState, cropById, endDay, setMessage } from './state.js';
import { draw } from './render.js';
import { handleClick, handleKey } from './input.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

let state = createState();

// ---- screenshot presets: ?shot=start|play|end&seed=N ----
// These only set up a game state; every pixel is still drawn by the game's own code.
function applyShot(name) {
  const seed = Number(new URLSearchParams(location.search).get('seed') || '1');
  let s = (seed * 9301 + 49297) % 233280;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  if (name === 'start') {
    state.showTitle = true;
    // A lively first morning: a few crops already at mixed stages.
    const plan = [['tomato', 1], ['carrot', 2], ['lettuce', 1], ['tomato', 2], ['carrot', 0], ['sunflower', 1]];
    plan.forEach(([crop, stage], i) => {
      const p = state.plots[i];
      p.crop = crop; p.stage = stage; p.watered = i % 2 === 0;
    });
    state.gardener.x = 700; state.gardener.y = 640;
    state.gardener.tx = 700; state.gardener.ty = 640;
  } else if (name === 'play') {
    state.day = 14; // Summer, day 4.
    state.coins = 86;
    state.earned = 74;
    state.harvested = 9;
    state.seeds = { tomato: 4, carrot: 2, lettuce: 1, strawberry: 3, pumpkin: 0, sunflower: 2 };
    state.produce = { tomato: 2, carrot: 3, lettuce: 0, strawberry: 1, pumpkin: 0, sunflower: 2 };
    // Mixed stages across all three beds: seeds, sprouts, growing, ripe.
    const stages = [0, 1, 2, 3, 4, 2, 1, 4, 3, 2, 0, 1, 4, 2, 3, 1, 0, 2];
    const crops = ['tomato', 'carrot', 'strawberry', 'sunflower', 'tomato', 'lettuce',
      'carrot', 'tomato', 'strawberry', 'sunflower', 'carrot', 'tomato',
      'sunflower', 'strawberry', 'tomato', 'carrot', 'lettuce', 'sunflower'];
    state.plots.forEach((p, i) => {
      if (i === 10 || i === 16) { p.weed = true; return; }
      p.crop = crops[i];
      p.stage = stages[i];
      p.watered = rnd() < 0.6;
    });
    state.gardener.x = 620; state.gardener.y = 708;
    state.gardener.tx = 620; state.gardener.ty = 708;
    state.gardener.watering = 1;
    setMessage(state, 'Summer Day 4 — the strawberries are ripe! Harvest the golden plots.');
  } else if (name === 'end') {
    state.day = 39; // Autumn, day 9 — harvest festival.
    state.coins = 214;
    state.earned = 286;
    state.harvested = 31;
    state.seeds = { tomato: 2, carrot: 5, lettuce: 0, strawberry: 1, pumpkin: 4, sunflower: 3 };
    state.produce = { tomato: 4, carrot: 6, lettuce: 0, strawberry: 3, pumpkin: 2, sunflower: 5 };
    const stages = [4, 4, 3, 4, 2, 4, 3, 4, 4, 2, 4, 3, 4, 4, 2, 4, 3, 4];
    const crops = ['pumpkin', 'tomato', 'sunflower', 'pumpkin', 'carrot', 'tomato',
      'sunflower', 'pumpkin', 'tomato', 'carrot', 'pumpkin', 'sunflower',
      'tomato', 'pumpkin', 'carrot', 'sunflower', 'tomato', 'pumpkin'];
    state.plots.forEach((p, i) => {
      p.crop = crops[i];
      p.stage = stages[i];
      p.watered = i % 3 === 0;
    });
    state.gardener.x = 900; state.gardener.y = 700;
    state.gardener.tx = 900; state.gardener.ty = 700;
    setMessage(state, 'Autumn Day 9 — a bumper harvest! Sell the basket before winter.');
  }
}

function restart() {
  state = createState();
  setMessage(state, 'A fresh spring! Plant a seed, water it, harvest when ripe.');
}

function onEvent(name) {
  if (name === 'restart') restart();
}

// ---- input wiring ----
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (CANVAS_W / r.width), y: (e.clientY - r.top) * (CANVAS_H / r.height) };
}
canvas.addEventListener('click', (e) => {
  const p = canvasPos(e);
  handleClick(state, p.x, p.y, onEvent);
});
window.addEventListener('keydown', (e) => {
  if (e.key === ' ') e.preventDefault();
  handleKey(state, e.key, onEvent);
});

// A fresh game starts with three seeds already in the ground, so the first
// screen shows the loop instead of empty dirt.
(function seedOpening() {
  const opening = [['tomato', 0, 0], ['carrot', 0, 2], ['lettuce', 1, 4]];
  opening.forEach(([crop, bed, col]) => {
    const p = state.plots[bed * 6 + col];
    p.crop = crop; p.stage = 1; p.watered = true;
  });
})();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshot mode: reset to a clean state, then stage the requested scene.
  state = createState();
  applyShot(shot);
  window.__shot = shot;
}

// ---- main loop: gardener walks, watering animates, frame redraws ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const g = state.gardener;
  const dx = g.tx - g.x, dy = g.ty - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    const speed = 260 * dt;
    g.x += (dx / dist) * Math.min(speed, dist);
    g.y += (dy / dist) * Math.min(speed, dist);
  }
  if (g.watering > 0) g.watering = Math.max(0, g.watering - dt * 1.4);
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose a little debug handle for play-testing (not used by the game itself).
window.__garden = { get state() { return state; }, endDay: () => endDay(state), restart };
