// Golden Acre — tuning data: crops, seasons, weather, economy.
// Every number here is the game's balance; state.js consumes it, render.js draws it.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 10, color: '#7ec850', sky: '#bfe8a8', soil: '#7a5230' },
  { id: 'summer', name: 'Summer', days: 10, color: '#f2b705', sky: '#ffe9a8', soil: '#8a5a33' },
  { id: 'autumn', name: 'Autumn', days: 10, color: '#e07b39', sky: '#f7c98b', soil: '#6e4a2c' },
  { id: 'winter', name: 'Winter', days: 10, color: '#7fb3d5', sky: '#d6e9f5', soil: '#5d4030' },
];

export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 10;
export const TOTAL_DAYS = 40;
export const GOAL_COINS = 300;

// A crop's life: stage 0 seed, 1 sprout, 2 growing, 3 almost ripe, 4 ready to harvest.
// growDays is how many watered days it takes to reach stage 4.
export const CROPS = [
  {
    id: 'tomato', name: 'Tomato', seedCost: 3, sellPrice: 12, growDays: 3,
    seasons: ['spring', 'summer'], seedColor: '#c0392b', leaf: '#2e8b57',
    blurb: 'Reliable and quick, loves warm sun.',
  },
  {
    id: 'carrot', name: 'Carrot', seedCost: 2, sellPrice: 8, growDays: 2,
    seasons: ['spring', 'autumn'], seedColor: '#e67e22', leaf: '#27ae60',
    blurb: 'Fast and cheap, perfect for a quick turn.',
  },
  {
    id: 'lettuce', name: 'Lettuce', seedCost: 2, sellPrice: 6, growDays: 2,
    seasons: ['spring'], seedColor: '#58b368', leaf: '#7bc96f',
    blurb: 'Spring only, but grows in a blink.',
  },
  {
    id: 'strawberry', name: 'Strawberry', seedCost: 5, sellPrice: 18, growDays: 4,
    seasons: ['summer'], seedColor: '#e74c3c', leaf: '#2ecc71',
    blurb: 'Summer treasure, sweet and pricey.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', seedCost: 6, sellPrice: 25, growDays: 5,
    seasons: ['autumn'], seedColor: '#e67e22', leaf: '#1e8449',
    blurb: 'Slow giant of autumn, worth the wait.',
  },
  {
    id: 'sunflower', name: 'Sunflower', seedCost: 3, sellPrice: 10, growDays: 3,
    seasons: ['summer', 'autumn'], seedColor: '#f1c40f', leaf: '#229954',
    blurb: 'Tall, cheerful, pays steady rent.',
  },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀', chance: 0.55, waters: false },
  { id: 'cloudy', name: 'Cloudy', icon: '☁', chance: 0.25, waters: false },
  { id: 'rainy', name: 'Rainy', icon: '🌧', chance: 0.20, waters: true },
];

export const TOOLS = [
  { id: 'plant', name: 'Plant', key: '1', icon: '🌱', hint: 'Click a plot to sow the selected seed' },
  { id: 'water', name: 'Water', key: '2', icon: '💧', hint: 'Click a plot to water it — watered crops grow' },
  { id: 'harvest', name: 'Harvest', key: '3', icon: '🧺', hint: 'Click a ripe crop (golden ring) to pick it' },
  { id: 'clear', name: 'Clear', key: '4', icon: '🧹', hint: 'Click a weed or a withered crop to clear it' },
];

export const START_COINS = 40;
export const START_SEEDS = { tomato: 3, carrot: 3, lettuce: 2, strawberry: 0, pumpkin: 0, sunflower: 2 };
export const WITHER_AFTER_DRY_DAYS = 2;
export const IN_SEASON_BONUS = 1.5; // sell price multiplier for in-season crops
export const IN_SEASON_GROWTH = 2; // stages per watered day in the crop's season
export const SCORE_PER_HARVEST = 5; // score points per harvested crop
export const SCORE_PER_COIN_EARNED = 1; // score points per coin earned from sales
