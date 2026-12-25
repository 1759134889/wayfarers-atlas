# Wayfarer's Atlas — The Nine Roads of Solmere

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/1759134889/wayfarers-atlas/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/1759134889/wayfarers-atlas/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world browser game built for make.fun's best-open-world-game
bounty. One continuous 5200×3800 world, drawn entirely from code on a
canvas — no images, no libraries, no network requests.

You are the wayfarer. The nine road-shrines of Solmere have gone dark, and
the roads with them. Gather star-shards, repair the shrines, and their light
will push back the night wolves and set the road lamps burning again.

## Play

Open `game/index.html` in desktop Chrome, or serve it:

```sh
node serve.ts          # http://localhost:8080
```

## Controls

- **WASD / arrows** move · **Shift** sprint · **mouse** aims your sword
- **E** talk, ride Bramble the horse, board the skiff, repair shrines
- **F** glide (once the Echo Span shrine is repaired)
- **R** whistle for Bramble · **Space / click** sword swing
- **M** parchment map + quest log · **H** help · **N** sound · **wheel** zoom

## What's in the world

- Nine biomes — meadow, pine forest, snowpeak, desert, canyon, volcano,
  ashfield, bog and coast — joined by a web of roads with lamp posts
- Nine named landmarks, each with its own road-shrine to repair
- Travel on foot, by horse, by sail skiff and by wind-wings glider,
  unlocked as the main quest chain progresses
- A 7-step main quest, 3 side quests, 6 named travellers to talk to
- Star-shard economy: shrines cost shards, wolves steal them at night
- Day/night cycle with golden hour, stars and shrine-light; weather by
  biome — snowfall, bog rain, petal fall, ash drift, sand gusts, fireflies
- Minimap with live route thread, full parchment map, quest tracker,
  synthesized WebAudio soundscape, localStorage save

## Layout

- `game/` — the playable game (static files, ES modules split by job:
  config, world generation, terrain/entity rendering, HUD, quests,
  input, audio, screenshot staging)
- `main.ts` — hand-in program; writes the judge dossier
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged
- `screenshots/` — real renders of the game (`?shot=cover|map|night|summit`)

MIT licensed. Every name, place and drawing is original to this game.
