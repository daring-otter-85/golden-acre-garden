// Golden Acre — game state and rules: plots, days, seasons, economy.
// Pure logic, no drawing: render.js reads this, input.js calls into it.
import {
  CROPS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, WEATHERS,
  START_COINS, START_SEEDS, WITHER_AFTER_DRY_DAYS,
  IN_SEASON_BONUS, IN_SEASON_GROWTH, GOAL_COINS,
  SCORE_PER_HARVEST, SCORE_PER_COIN_EARNED,
} from './config.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isInSeason(crop, day) {
  return crop.seasons.includes(seasonOf(day).id);
}

export function sellPriceOf(crop, day) {
  return Math.round(crop.sellPrice * (isInSeason(crop, day) ? IN_SEASON_BONUS : 1));
}

function emptyPlot() {
  return { crop: null, stage: 0, watered: false, dryDays: 0, weed: false, withered: false };
}

export function createState() {
  const plots = [];
  for (let bed = 0; bed < 3; bed++) {
    for (let col = 0; col < 6; col++) plots.push({ ...emptyPlot(), bed, col });
  }
  return {
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    seeds: { ...START_SEEDS },
    produce: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    weather: rollWeather(1),
    tool: 'plant',
    selectedSeed: 'tomato',
    message: 'Welcome to Golden Acre! Plant a seed, water it, harvest when ripe.',
    messageAt: 0,
    over: false,
    won: false,
    score: 0,
    gardener: { x: 640, y: 700, tx: 640, ty: 700, watering: 0, facing: 1 },
    daySummary: null,
  };
}

export function rollWeather(day) {
  // Deterministic-ish per day so a reload on the same day shows the same sky.
  let s = (day * 2654435761) >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const r = rnd();
  let acc = 0;
  for (const w of WEATHERS) { acc += w.chance; if (r < acc) return w; }
  return WEATHERS[0];
}

export function setMessage(state, text) {
  state.message = text;
  state.messageAt = Date.now();
}

export function canPlant(state, plot) {
  return !state.over && plot.crop === null && !plot.weed && !plot.withered;
}

export function plantSeed(state, plot) {
  const crop = cropById(state.selectedSeed);
  if (!canPlant(state, plot)) return 'That plot is busy — clear it first.';
  if ((state.seeds[crop.id] || 0) <= 0) return `No ${crop.name} seeds left — buy more in the shop.`;
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.stage = 0;
  plot.watered = false;
  plot.dryDays = 0;
  return `Planted ${crop.name} — water it to help it grow.`;
}

export function waterPlot(state, plot) {
  if (state.over) return null;
  if (plot.crop === null && !plot.weed) return 'Nothing to water here.';
  if (plot.watered) return 'Already watered today.';
  plot.watered = true;
  plot.dryDays = 0;
  return plot.crop ? `Watered the ${cropById(plot.crop).name}.` : 'Watered the soil.';
}

export function harvestPlot(state, plot) {
  if (!plot.crop) return 'Nothing to harvest here.';
  if (plot.stage < 4) return 'Not ripe yet — wait for the golden ring.';
  const crop = cropById(plot.crop);
  state.produce[crop.id] += 1;
  state.harvested += 1;
  plot.crop = null;
  plot.stage = 0;
  plot.watered = false;
  plot.dryDays = 0;
  return `Harvested a ${crop.name}! Sell it from your basket.`;
}

export function clearPlot(state, plot) {
  if (plot.weed) { plot.weed = false; return 'Weed pulled.'; }
  if (plot.withered) {
    plot.withered = false; plot.crop = null; plot.stage = 0; plot.dryDays = 0;
    return 'Withered crop cleared.';
  }
  if (plot.crop) return 'That crop is still growing — let it be.';
  return 'Nothing to clear here.';
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.seedCost) return `Need ${crop.seedCost} coins for ${crop.name} seeds.`;
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  return `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`;
}

export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.produce[crop.id];
    if (n > 0) { total += n * sellPriceOf(crop, state.day); count += n; state.produce[crop.id] = 0; }
  }
  if (count === 0) return 'Basket is empty — harvest something first.';
  state.coins += total;
  state.earned += total;
  return `Sold ${count} produce for ${total} coins!`;
}

export function endDay(state) {
  if (state.over) return;
  const season = seasonOf(state.day);
  let grown = 0, withered = 0, weeds = 0, rained = false;
  if (state.weather.id === 'rainy') {
    rained = true;
    for (const p of state.plots) if (p.crop) p.watered = true;
  }
  for (const p of state.plots) {
    if (p.weed) continue;
    if (!p.crop) continue;
    if (p.withered) continue;
    if (p.watered) {
      const crop = cropById(p.crop);
      const gain = isInSeason(crop, state.day) ? IN_SEASON_GROWTH : 1;
      const before = p.stage;
      p.stage = Math.min(4, p.stage + gain);
      if (p.stage > before) grown += 1;
      p.watered = false;
      p.dryDays = 0;
    } else {
      p.dryDays += 1;
      if (p.dryDays >= WITHER_AFTER_DRY_DAYS && p.stage < 4) {
        p.withered = true;
        withered += 1;
      }
    }
  }
  // Weeds sprout on empty plots overnight.
  for (const p of state.plots) {
    if (!p.crop && !p.weed && Math.random() < 0.06) { p.weed = true; weeds += 1; }
  }
  const parts = [];
  if (rained) parts.push('Rain watered every crop');
  if (grown) parts.push(`${grown} crop${grown > 1 ? 's' : ''} grew`);
  if (withered) parts.push(`${withered} withered from thirst`);
  if (weeds) parts.push(`${weeds} weed${weeds > 1 ? 's' : ''} sprouted`);
  state.daySummary = parts.length ? parts.join(' · ') : 'A quiet night in the garden.';
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    // The goal is coins earned from sales, not the pocket balance.
    state.won = state.earned >= GOAL_COINS;
    state.score = state.earned * SCORE_PER_COIN_EARNED + state.harvested * SCORE_PER_HARVEST + state.coins;
    state.day = TOTAL_DAYS;
  } else {
    state.weather = rollWeather(state.day);
    const s = seasonOf(state.day);
    setMessage(state, `Day ${state.day} — ${s.name} ${dayInSeason(state.day)}. ${state.daySummary}`);
  }
}

export function totalProduceValue(state) {
  return CROPS.reduce((sum, c) => sum + state.produce[c.id] * sellPriceOf(c, state.day), 0);
}

export function goalProgress(state) {
  return Math.min(1, state.earned / GOAL_COINS);
}
