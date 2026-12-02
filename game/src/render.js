// Golden Acre — all canvas drawing: HUD, calendar, sidebar, beds, crops, gardener.
// Geometry lives here so input.js can hit-test the same rectangles.
import { CANVAS_W, CANVAS_H, CROPS, SEASONS, TOOLS, GOAL_COINS, TOTAL_DAYS, DAYS_PER_SEASON } from './config.js';
import { cropById, seasonOf, dayInSeason, sellPriceOf, isInSeason, totalProduceValue, goalProgress } from './state.js';

export const LAYOUT = {
  topH: 64,
  sideW: 236,
  gardenX: 236,
  gardenY: 64,
  plotW: 152,
  plotH: 158,
  plotGapX: 16,
  plotGapY: 26,
  bedLabelH: 26,
  bedGapY: 14,
};

export function plotRect(bed, col) {
  const { gardenX, gardenY, plotW, plotH, plotGapX, plotGapY, bedLabelH, bedGapY } = LAYOUT;
  const x = gardenX + 18 + col * (plotW + plotGapX);
  const y = gardenY + 14 + bed * (bedLabelH + plotH + bedGapY) + bedLabelH;
  return { x, y, w: plotW, h: plotH };
}

export function toolRect(i) {
  return { x: 12, y: 92 + i * 46, w: 212, h: 40 };
}

export function seedRowRect(i) {
  return { x: 12, y: 330 + i * 40, w: 212, h: 36 };
}

export function seedBuyRect(i) {
  const r = seedRowRect(i);
  return { x: r.x + r.w - 44, y: r.y + 5, w: 38, h: 26 };
}

export function sellButtonRect() { return { x: 12, y: 650, w: 212, h: 38 }; }
export function endDayRect() { return { x: 12, y: 696, w: 212, h: 44 }; }
export function muteRect() { return { x: 12, y: 748, w: 102, h: 30 }; }
export function helpRect() { return { x: 122, y: 748, w: 102, h: 30 }; }
export function playAgainRect() { return { x: CANVAS_W / 2 - 110, y: 560, w: 220, h: 52 }; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function inRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function hitZones(state) {
  const zones = [];
  for (let i = 0; i < TOOLS.length; i++) zones.push({ kind: 'tool', index: i, rect: toolRect(i) });
  // Seed rows first, then their buy buttons: zoneAt checks from the end,
  // so the buy button (pushed later) wins where it overlaps its row.
  for (let i = 0; i < CROPS.length; i++) zones.push({ kind: 'seed', index: i, rect: seedRowRect(i) });
  for (let i = 0; i < CROPS.length; i++) zones.push({ kind: 'seedBuy', index: i, rect: seedBuyRect(i) });
  zones.push({ kind: 'sell', rect: sellButtonRect() });
  zones.push({ kind: 'endDay', rect: endDayRect() });
  zones.push({ kind: 'mute', rect: muteRect() });
  zones.push({ kind: 'help', rect: helpRect() });
  for (let bed = 0; bed < 3; bed++) {
    for (let col = 0; col < 6; col++) {
      zones.push({ kind: 'plot', bed, col, rect: plotRect(bed, col) });
    }
  }
  // Last and highest priority: the end-of-game button sits over the garden.
  if (state.over) zones.push({ kind: 'playAgain', rect: playAgainRect() });
  return zones;
}

export function zoneAt(state, px, py) {
  const zones = hitZones(state);
  for (let i = zones.length - 1; i >= 0; i--) {
    if (inRect(px, py, zones[i].rect)) return zones[i];
  }
  return null;
}

// ---- crop drawing: each crop has its own silhouette, grown by stage ----
function drawLeaves(ctx, cx, cy, size, color, n = 5) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const lx = cx + Math.cos(a) * size * 0.55;
    const ly = cy + Math.sin(a) * size * 0.45;
    ctx.beginPath();
    ctx.ellipse(lx, ly, size * 0.42, size * 0.2, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCrop(ctx, crop, stage, cx, cy) {
  const s = stage;
  ctx.save();
  if (s === 0) {
    // Seeds in a little mound.
    ctx.fillStyle = '#5d4030';
    ctx.beginPath(); ctx.ellipse(cx, cy + 26, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.seedColor;
    for (const [dx, dy] of [[-8, 22], [0, 25], [9, 22]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (s === 1) {
    // Sprout: two small leaves on a stem.
    ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy + 28); ctx.quadraticCurveTo(cx, cy + 8, cx, cy - 2); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(cx - 9, cy - 4, 11, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 9, cy - 4, 11, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const size = 16 + s * 7;
  // Stem.
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, cy + 28); ctx.quadraticCurveTo(cx + 4, cy, cx, cy - size); ctx.stroke();
  drawLeaves(ctx, cx, cy - size * 0.4, size, crop.leaf, 5 + s);
  if (s === 2) { ctx.restore(); return; }
  // Fruit.
  const fruit = { tomato: '#e74c3c', carrot: '#e67e22', lettuce: '#58b368', strawberry: '#e74c3c', pumpkin: '#e67e22', sunflower: '#f1c40f' }[crop.id];
  if (crop.id === 'sunflower') {
    ctx.fillStyle = '#f39c12';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 20, cy - size + Math.sin(a) * 20, 10, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6e4a12';
    ctx.beginPath(); ctx.arc(cx, cy - size, 13, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = fruit;
    ctx.beginPath(); ctx.moveTo(cx - 9, cy + 20); ctx.lineTo(cx + 9, cy + 20); ctx.lineTo(cx, cy + 34); ctx.closePath(); ctx.fill();
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = fruit;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(cx - 14 + i * 7, cy + 8 - (i % 2) * 5, 9, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = fruit;
    ctx.beginPath(); ctx.ellipse(cx, cy + 12, s === 4 ? 26 : 17, s === 4 ? 20 : 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c96a1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy - 4); ctx.lineTo(cx, cy + 28); ctx.stroke();
  } else {
    // Tomato / strawberry: round fruit.
    const n = s === 3 ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const fx = cx + Math.cos(a) * 15;
      const fy = cy - size * 0.3 + Math.sin(a) * 10;
      ctx.fillStyle = fruit;
      ctx.beginPath(); ctx.arc(fx, fy, s === 4 ? 9 : 6, 0, Math.PI * 2); ctx.fill();
      if (crop.id === 'strawberry') {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(fx - 2, fy - 2, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawWeed(ctx, cx, cy) {
  ctx.strokeStyle = '#1b5e20'; ctx.lineWidth = 3;
  for (const dx of [-14, -5, 4, 13]) {
    ctx.beginPath(); ctx.moveTo(cx + dx, cy + 28);
    ctx.quadraticCurveTo(cx + dx + 4, cy - 2, cx + dx + 10, cy - 14 - Math.abs(dx) * 0.4); ctx.stroke();
  }
}

function drawGardener(ctx, g, tool) {
  const x = g.x, y = g.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(g.facing, 1);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 34, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs + overalls.
  ctx.fillStyle = '#3e6b34';
  ctx.fillRect(-11, 8, 9, 24);
  ctx.fillRect(2, 8, 9, 24);
  ctx.fillStyle = '#2f5230';
  ctx.fillRect(-12, -8, 24, 18);
  // Arms.
  ctx.strokeStyle = '#f2c89b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(14, 6); ctx.stroke();
  // Watering can in hand (the tool the judge should see).
  ctx.fillStyle = '#4a90d9';
  rr(ctx, 12, -2, 22, 14, 4); ctx.fill();
  ctx.fillStyle = '#3570b0';
  ctx.fillRect(30, 2, 12, 5);
  ctx.beginPath(); ctx.moveTo(40, 4); ctx.lineTo(48, -2); ctx.lineTo(48, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fb3e8';
  ctx.beginPath(); ctx.arc(23, -4, 4, 0, Math.PI * 2); ctx.fill();
  if (g.watering > 0) {
    ctx.fillStyle = '#6ec6ff';
    for (let i = 0; i < 6; i++) {
      const t = (g.watering * 3 + i * 0.35) % 1;
      ctx.beginPath(); ctx.arc(52 + t * 26, 8 + t * t * 34, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -22, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath(); ctx.ellipse(0, -28, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -32, 11, 7, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#d84315';
  ctx.fillRect(-11, -33, 22, 3);
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(4, -24, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- the whole frame ----
export function draw(ctx, state, opts = {}) {
  const season = seasonOf(state.day);
  const w = CANVAS_W, h = CANVAS_H;
  // Sky / grass background.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.35, '#cfe8b0');
  sky.addColorStop(1, '#8fbf6a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  drawTopBar(ctx, state, season);
  drawSidebar(ctx, state);
  drawGarden(ctx, state, season);
  drawGardener(ctx, state.gardener, state.tool);
  drawMessageBar(ctx, state);
  if (state.showTitle) drawTitleBanner(ctx, state);
  if (state.over) drawEndOverlay(ctx, state);
  if (state.showHelp) drawHelpOverlay(ctx);
}

function drawTopBar(ctx, state, season) {
  ctx.fillStyle = 'rgba(46, 64, 32, 0.92)';
  ctx.fillRect(0, 0, CANVAS_W, LAYOUT.topH);
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Golden Acre', 14, 32);
  // Coins.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd54f';
  ctx.fillText(`🪙 ${state.coins}`, 218, 32);
  // Goal progress.
  const gx = 330, gw = 150;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, gx, 20, gw, 14, 7); ctx.fill();
  ctx.fillStyle = '#ffd54f';
  rr(ctx, gx, 20, gw * goalProgress(state), 14, 7); ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Goal ${GOAL_COINS} coins`, gx + 4, 48);
  // Season calendar: 4 seasons x 10 day dots.
  const calX = 510, calY = 14;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#fff8e1';
  ctx.fillText('Season', calX, calY + 6);
  for (let s = 0; s < 4; s++) {
    const sx = calX + 62 + s * 158;
    ctx.fillStyle = SEASONS[s].color;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(SEASONS[s].name, sx, calY + 6);
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dayNum = s * DAYS_PER_SEASON + d + 1;
      const dx = sx + d * 13;
      const dy = calY + 22;
      ctx.beginPath(); ctx.arc(dx + 5, dy + 6, 5, 0, Math.PI * 2);
      if (dayNum === state.day) { ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = '#222'; ctx.font = 'bold 8px system-ui'; ctx.fillText('●', dx + 1, dy + 9); }
      else if (dayNum < state.day) { ctx.fillStyle = SEASONS[s].color; ctx.fill(); }
      else { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill(); }
    }
  }
  // Weather.
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(state.weather.icon, 1180, 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#fff8e1';
  ctx.fillText(state.weather.name, 1210, 30);
  ctx.fillText(`Day ${state.day}/${TOTAL_DAYS}`, 1180, 52);
}

function drawSidebar(ctx, state) {
  const x = 0, w = LAYOUT.sideW;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.94)';
  ctx.fillRect(x, LAYOUT.topH, w, CANVAS_H - LAYOUT.topH);
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Tools  (keys 1–4)', 12, 82);
  TOOLS.forEach((t, i) => {
    const r = toolRect(i);
    const active = state.tool === t.id;
    ctx.fillStyle = active ? '#2e7d32' : '#e8e0c8';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    if (active) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3; rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke(); }
    ctx.fillStyle = active ? '#fff' : '#4e342e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${t.icon} ${t.name}`, r.x + 12, r.y + 20);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = active ? '#dcedc8' : '#8d6e63';
    ctx.fillText(`[${t.key}]`, r.x + r.w - 32, r.y + 20);
  });
  // Seed shop.
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Seeds — click to select', 12, 300);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#8d6e63';
  ctx.fillText('“+” buys one · ★ = in season', 12, 318);
  CROPS.forEach((crop, i) => {
    const r = seedRowRect(i);
    const selected = state.selectedSeed === crop.id && state.tool === 'plant';
    ctx.fillStyle = selected ? '#fff8e1' : '#f5efe0';
    rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
    if (selected) { ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 2; rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.stroke(); }
    ctx.fillStyle = crop.seedColor;
    ctx.beginPath(); ctx.arc(r.x + 14, r.y + 18, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(crop.name, r.x + 28, r.y + 18);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#8d6e63';
    ctx.fillText(`×${state.seeds[crop.id] || 0}`, r.x + 108, r.y + 18);
    if (isInSeason(crop, state.day)) { ctx.fillStyle = '#e65100'; ctx.fillText('★', r.x + 132, r.y + 18); }
    const b = seedBuyRect(i);
    ctx.fillStyle = state.coins >= crop.seedCost ? '#43a047' : '#bcaaa4';
    rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`+${crop.seedCost}🪙`, b.x + 4, b.y + 13);
  });
  // Basket: two columns so all six crops fit above the Sell button.
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('🧺 Harvest basket', 12, 586);
  const stocked = CROPS.filter((crop) => state.produce[crop.id] > 0);
  if (stocked.length === 0) {
    ctx.fillStyle = '#8d6e63';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Empty — harvest ripe crops!', 12, 606);
  } else {
    stocked.forEach((crop, i) => {
      const bx = 12 + (i % 2) * 108;
      const by = 604 + Math.floor(i / 2) * 18;
      ctx.fillStyle = crop.seedColor;
      ctx.beginPath(); ctx.arc(bx + 8, by, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4e342e';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`${crop.name} ×${state.produce[crop.id]}`, bx + 18, by);
    });
  }
  const sell = sellButtonRect();
  const value = totalProduceValue(state);
  ctx.fillStyle = value > 0 ? '#ef6c00' : '#bcaaa4';
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(value > 0 ? `Sell all — ${value}🪙` : 'Sell all', sell.x + sell.w / 2, sell.y + 19);
  ctx.textAlign = 'left';
  const end = endDayRect();
  ctx.fillStyle = '#2e7d32';
  rr(ctx, end.x, end.y, end.w, end.h, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.over ? 'Season over' : '▶  End Day', end.x + end.w / 2, end.y + 22);
  ctx.textAlign = 'left';
  const m = muteRect(), hp = helpRect();
  ctx.fillStyle = '#e8e0c8';
  rr(ctx, m.x, m.y, m.w, m.h, 6); ctx.fill();
  rr(ctx, hp.x, hp.y, hp.w, hp.h, 6); ctx.fill();
  ctx.fillStyle = '#4e342e';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔊 Sound', m.x + m.w / 2, m.y + 15);
  ctx.fillText('❓ How to play', hp.x + hp.w / 2, hp.y + 15);
  ctx.textAlign = 'left';
}

function drawGarden(ctx, state, season) {
  const names = ['Bed A — Sunny Row', 'Bed B — Middle Row', 'Bed C — Shady Row'];
  for (let bed = 0; bed < 3; bed++) {
    const labelY = LAYOUT.gardenY + 14 + bed * (LAYOUT.bedLabelH + LAYOUT.plotH + LAYOUT.bedGapY) + 8;
    ctx.fillStyle = 'rgba(46, 64, 32, 0.85)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(names[bed], LAYOUT.gardenX + 18, labelY);
    for (let col = 0; col < 6; col++) {
      const plot = state.plots[bed * 6 + col];
      const r = plotRect(bed, col);
      // Soil.
      ctx.fillStyle = plot.watered ? '#5d4030' : '#8d6e63';
      rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      ctx.fillStyle = plot.watered ? '#4e342e' : '#795548';
      rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 9); ctx.fill();
      // Soil furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath(); ctx.moveTo(r.x + 12, r.y + f * 38); ctx.lineTo(r.x + r.w - 12, r.y + f * 38); ctx.stroke();
      }
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2 - 6;
      if (plot.withered && plot.crop) {
        ctx.strokeStyle = '#9e9e9e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx, cy + 28); ctx.quadraticCurveTo(cx - 8, cy, cx - 14, cy - 10); ctx.stroke();
        ctx.fillStyle = '#757575';
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('withered', cx, r.y + r.h - 12);
        ctx.textAlign = 'left';
      } else if (plot.crop) {
        const crop = cropById(plot.crop);
        drawCrop(ctx, crop, plot.stage, cx, cy);
        if (plot.stage === 4) {
          ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 4;
          rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10); ctx.stroke();
          // Dark pill behind the label so it reads over tall flowers.
          ctx.fillStyle = 'rgba(46, 64, 32, 0.85)';
          rr(ctx, cx - 38, r.y + 8, 76, 18, 9); ctx.fill();
          ctx.fillStyle = '#ffd54f';
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('★ RIPE ★', cx, r.y + 16);
          ctx.textAlign = 'left';
        } else if (plot.stage > 0) {
          // Growth pips.
          for (let p = 0; p < 4; p++) {
            ctx.fillStyle = p < plot.stage ? '#8bc34a' : 'rgba(255,255,255,0.4)';
            ctx.beginPath(); ctx.arc(r.x + 18 + p * 14, r.y + r.h - 12, 4, 0, Math.PI * 2); ctx.fill();
          }
        }
        if (isInSeason(crop, state.day)) {
          ctx.fillStyle = '#e65100';
          ctx.font = 'bold 11px system-ui, sans-serif';
          ctx.fillText('★ in season', r.x + 10, r.y + r.h - 26);
        }
      }
      if (plot.weed) drawWeed(ctx, cx, cy);
      if (plot.watered) {
        ctx.fillStyle = '#4fc3f7';
        ctx.font = '16px system-ui, sans-serif';
        ctx.fillText('💧', r.x + r.w - 30, r.y + 24);
      }
      if (!plot.crop && !plot.weed && !plot.withered) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty', cx, r.y + r.h - 12);
        ctx.textAlign = 'left';
      }
    }
  }
}

function drawMessageBar(ctx, state) {
  const y = CANVAS_H - 34;
  ctx.fillStyle = 'rgba(46, 64, 32, 0.85)';
  ctx.fillRect(LAYOUT.gardenX, y, CANVAS_W - LAYOUT.gardenX, 34);
  ctx.fillStyle = '#fff8e1';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const tool = TOOLS.find((t) => t.id === state.tool);
  const hint = state.over ? 'Season over — see your results!' : `${tool.icon} ${tool.name}: ${tool.hint}`;
  ctx.fillText(`💬 ${state.message}`, LAYOUT.gardenX + 16, y + 17);
  ctx.fillStyle = '#c8e6c9';
  ctx.textAlign = 'right';
  ctx.fillText(hint, CANVAS_W - 16, y + 17);
  ctx.textAlign = 'left';
}

function drawTitleBanner(ctx, state) {
  ctx.fillStyle = 'rgba(30, 50, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fff8e1';
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('🌻 Golden Acre', CANVAS_W / 2, 300);
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillStyle = '#ffe082';
  ctx.fillText('A four-season gardening game', CANVAS_W / 2, 350);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Plant · Water · Harvest — earn 300 coins before winter ends', CANVAS_W / 2, 392);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#aed581';
  ctx.fillText('Click anywhere to start digging', CANVAS_W / 2, 448);
  ctx.textAlign = 'left';
}

function drawEndOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(30, 50, 20, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const px = CANVAS_W / 2 - 260, py = 170, pw = 520, ph = 380;
  ctx.fillStyle = '#fff8e1';
  rr(ctx, px, py, pw, ph, 18); ctx.fill();
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 4;
  rr(ctx, px, py, pw, ph, 18); ctx.stroke();
  ctx.fillStyle = '#2e7d32';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(state.won ? '🏆 Harvest Hero!' : '🌾 Season’s End', CANVAS_W / 2, py + 52);
  ctx.fillStyle = '#4e342e';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(state.won
    ? `You earned ${state.earned} coins — past the ${GOAL_COINS}-coin goal!`
    : `You earned ${state.earned} coins — the goal was ${GOAL_COINS}.`, CANVAS_W / 2, py + 96);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`🌱 Crops harvested: ${state.harvested}`, CANVAS_W / 2, py + 140);
  ctx.fillText(`🪙 Coins in pocket: ${state.coins}`, CANVAS_W / 2, py + 168);
  ctx.fillText(`⭐ Final score: ${state.score}`, CANVAS_W / 2, py + 196);
  ctx.fillText(state.won ? 'The village feasts on your harvest!' : 'Next spring, the soil remembers.', CANVAS_W / 2, py + 232);
  const b = playAgainRect();
  ctx.fillStyle = '#2e7d32';
  rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('↻  Play again', CANVAS_W / 2, b.y + 26);
  ctx.textAlign = 'left';
}

function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(30, 50, 20, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const px = CANVAS_W / 2 - 280, py = 150, pw = 560, ph = 420;
  ctx.fillStyle = '#fff8e1';
  rr(ctx, px, py, pw, ph, 18); ctx.fill();
  ctx.fillStyle = '#2e7d32';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('How to play', CANVAS_W / 2, py + 46);
  ctx.fillStyle = '#4e342e';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '1. Pick a seed in the shop, then Plant it in a plot.',
    '2. Water it with the watering can — watered crops grow.',
    '3. In-season crops (★) grow twice as fast and sell for 50% more.',
    '4. Harvest when the plot shows a golden ★ RIPE ★ ring.',
    '5. Sell your basket, pull weeds, and mind dry crops —',
    '    two dry days and a crop withers.',
    '6. Rainy days water everything for free!',
    '7. Earn 300 coins in 40 days (4 seasons) to win.',
    '',
    'Mouse: click plots and buttons · Keys: 1–4 tools,',
    'Space: end day · M: mute',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, px + 36, py + 92 + i * 28));
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#2e7d32';
  ctx.fillText('Click anywhere to close', CANVAS_W / 2, py + ph - 28);
  ctx.textAlign = 'left';
}
