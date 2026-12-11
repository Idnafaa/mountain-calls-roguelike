# mountain-calls-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Idnafaa/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Idnafaa/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

When the Mountain Calls — an original desktop browser roguelike drawn in ASCII, where the map reads at a glance and the decisions come from the gear you carry. One adventurer (@) crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets a single quest: recover a relic, break a curse, or drive out a beast. A true clue on a waystone points the way (the rumors lie), the gear you find gets you past the danger, and the pass is changed when you turn back through it. Death ends the run.

Every foe telegraphs its next move, so an ordinary encounter is a real tactical choice: step out of a wind-up, sidestep a charge, keep a wraith in the lantern's light, or wave a torch at wolves. Your pack holds four pieces of gear — rope, lantern, crampons, ward charm, rock pick, torch, buckler — and what you carry is the choice. Settle the quest and the mountain stirs: rockfalls wall the old line, fog thickens, stirred foes wake, and a scree chute opens at the Shrine. Walk back to the Trailhead alive to win.

## Run it

```sh
node serve.ts
# open http://localhost:8080 — pick a seed, press Descend, play with keyboard or mouse
```

No build step, no network, no dependencies: `game/` is plain static files. `main.ts` (Node 22, standard library only) hands the game in by copying `game/` and `screenshots/` to `/output` and writing `/output/dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page: map, side panel (seed, region, quest, clue, gear), log
- `game/src/config.js` — regions, gear, foes, quests
- `game/src/random.js` — seeded RNG (one seed, one mountain)
- `game/src/world.js` — nine-region generation and the stirred pass
- `game/src/quest.js` — the seed's one quest, true clue vs rumors
- `game/src/combat.js` — telegraphed intents, stagger, charge, drain, torch
- `game/src/render.js` — ASCII drawing, fog of war, HUD
- `game/src/input.js` — keyboard map and click-to-walk pathfinding
- `game/src/audio.js` — procedural WebAudio beeps, no sound files
- `game/src/shots.js` — scripted scenes for the three screenshots
- `game/src/main.js` — state, turns, stairs, gear, victory and death
- `screenshots/` — three real renders of the game's own code
- `vendor/makefun-game.ts` — make.fun's game library, unchanged from the kit

All art is ASCII drawn in code; no external assets. Original work, not a fork or port of any roguelike.

---

<sub>Entered on [make.fun](https://make.fun/?ref=01tnmm85&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
