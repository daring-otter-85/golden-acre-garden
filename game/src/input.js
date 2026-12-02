// Golden Acre — mouse and keyboard: every click routes through render.js hit zones.
import { CROPS, TOOLS } from './config.js';
import { zoneAt } from './render.js';
import { plantSeed, waterPlot, harvestPlot, clearPlot, buySeed, sellAll, endDay, setMessage } from './state.js';
import { sfx, toggleMute } from './audio.js';

function plotIndex(bed, col) { return bed * 6 + col; }

export function handleClick(state, px, py, onEvent) {
  if (state.showTitle) { state.showTitle = false; setMessage(state, 'Dig in! Pick a seed and plant it.'); return; }
  if (state.showHelp) { state.showHelp = false; return; }
  const zone = zoneAt(state, px, py);
  if (!zone) return;
  switch (zone.kind) {
    case 'tool': {
      state.tool = TOOLS[zone.index].id;
      setMessage(state, `${TOOLS[zone.index].name} selected. ${TOOLS[zone.index].hint}`);
      sfx.click();
      break;
    }
    case 'seed': {
      state.selectedSeed = CROPS[zone.index].id;
      state.tool = 'plant';
      setMessage(state, `${CROPS[zone.index].name} selected — click an empty plot to sow it.`);
      sfx.click();
      break;
    }
    case 'seedBuy': {
      const msg = buySeed(state, CROPS[zone.index].id);
      setMessage(state, msg);
      if (msg.startsWith('Bought')) sfx.coin(); else sfx.error();
      break;
    }
    case 'sell': {
      const msg = sellAll(state);
      setMessage(state, msg);
      if (msg.startsWith('Sold')) sfx.coin(); else sfx.error();
      break;
    }
    case 'endDay': {
      if (!state.over) { endDay(state); sfx.day(); if (state.over) sfx.win(); }
      break;
    }
    case 'mute': {
      const m = toggleMute();
      setMessage(state, m ? 'Sound off.' : 'Sound on.');
      break;
    }
    case 'help': state.showHelp = true; break;
    case 'playAgain': {
      if (state.over && onEvent) onEvent('restart');
      break;
    }
    case 'plot': {
      const plot = state.plots[plotIndex(zone.bed, zone.col)];
      // Walk the gardener to the plot, then act.
      const rect = zone.rect;
      state.gardener.tx = rect.x + rect.w / 2;
      state.gardener.ty = rect.y + rect.h + 44;
      state.gardener.facing = state.gardener.tx >= state.gardener.x ? 1 : -1;
      let msg = null;
      let sound = null;
      if (state.tool === 'plant') { msg = plantSeed(state, plot); sound = msg.startsWith('Planted') ? 'plant' : 'error'; }
      else if (state.tool === 'water') {
        msg = waterPlot(state, plot);
        if (msg && msg.startsWith('Watered')) { sound = 'water'; state.gardener.watering = 1; }
        else sound = 'error';
      }
      else if (state.tool === 'harvest') { msg = harvestPlot(state, plot); sound = msg.startsWith('Harvested') ? 'harvest' : 'error'; }
      else if (state.tool === 'clear') { msg = clearPlot(state, plot); sound = msg.includes('pulled') || msg.includes('cleared') ? 'weed' : 'error'; }
      if (msg) setMessage(state, msg);
      if (sound) sfx[sound]();
      break;
    }
    default: break;
  }
}

export function handleKey(state, key, onEvent) {
  if (key === ' ') {
    if (!state.over) { endDay(state); sfx.day(); if (state.over) sfx.win(); }
    return;
  }
  if (key === 'm' || key === 'M') { toggleMute(); return; }
  if (key === 'h' || key === 'H') { state.showHelp = !state.showHelp; return; }
  if (key === 'Escape') { state.showHelp = false; state.showTitle = false; return; }
  const tool = TOOLS.find((t) => t.key === key);
  if (tool) { state.tool = tool.id; setMessage(state, `${tool.name} selected. ${tool.hint}`); }
  const seedIndex = ['5', '6', '7', '8', '9', '0'].indexOf(key);
  if (seedIndex >= 0 && seedIndex < CROPS.length) {
    state.selectedSeed = CROPS[seedIndex].id;
    state.tool = 'plant';
  }
}
