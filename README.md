# Golden Acre — a four-season gardening game

Plant, water, and harvest your way through four seasons. Earn 300 coins in
40 days to become the village's Harvest Hero.

## How to play

- **Plant** — pick a seed in the shop (keys 1–4 switch tools, click a seed to
  select it), then click an empty plot. Seeds cost coins.
- **Water** — watered crops grow one stage a day. In-season crops (★) grow
  twice as fast and sell for 50% more.
- **Harvest** — click a crop with the golden ★ RIPE ★ ring. Ripe crops go to
  your basket; sell the basket for coins.
- **Clear** — pull weeds and withered crops. A crop left dry for two days
  withers. Rainy days water everything for free.
- **End Day** (Space or the green button) advances to the next day. The
  season calendar at the top tracks all 40 days across Spring, Summer,
  Autumn, and Winter.

## Run it

Serve `game/` with any static server and open `index.html` in a desktop
browser — no build step, no network requests, all art and sound made in code.

```sh
cd game && python3 -m http.server 8080
```

Screenshot presets (used for the entry's screenshots, still the game's own
code rendering a staged state):

- `?shot=start` — title morning, first crops in the ground
- `?shot=play` — a busy summer day, crops at every stage
- `?shot=end` — the autumn harvest festival

## Balance

- 6 crops, 18 plots (3 beds × 6), 40 days across 4 seasons of 10 days.
- Watered crops grow 1 stage a day; in-season crops grow 2 and sell for 50%
  more. Unwatered crops stall, and two dry days wither them.
- Rainy days water every crop for free; weeds sprout overnight on empty
  plots and block nothing but space — pull them with the Clear tool.
- Goal: earn 300 coins from sales before winter ends.

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the kit's
`vendor/makefun-game.ts`.

MIT licensed. Built for the make.fun best-gardening-game bounty.
