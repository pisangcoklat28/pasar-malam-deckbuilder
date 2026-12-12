# pasar-malam-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/pisangcoklat28/pasar-malam-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/pisangcoklat28/pasar-malam-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**PASAR MALAM** — an angkringan-cart roguelike deckbuilder. Mbak Rara pushes her
street-food cart through an Indonesian night market: the menu is the deck,
attack cards serve food ("Rasa") until a customer is full (KENYANG) and pays,
block is Sabar (patience), energy is lantern Tenaga, strength is Bumbu.
Customers telegraph their intents — attack, block, buff, steal coins, weaken —
across eight branching stalls of battles, VIP elites, rest stops, a grocery
shop and events, ending at the Lurah Pasar on the dangdut stage.

- 20 cards (starter/common/uncommon/rare + a curse), upgrades, exhaust, powers
- 8 customers with intent cycles, elites and a boss; pedas (burn), weak, block
- 4 relics, 3 events, shop with removal, rest with heal/upgrade/remove
- Seeded runs (`?seed=7`): same seed, same map, enemies and hand
- Pure canvas, no assets, no network; WebAudio synth SFX (M to mute)
- Controls: click cards/customers/stalls, keys 1–9, Space ends the turn

## Run it

```sh
node serve.ts 8080
# then open http://localhost:8080/  (add ?seed=7 for a fixed night)
```

The rules live in `game/src/world.js` with zero DOM, so a bot can play a full
run headless; `main.ts` hands the game + screenshots to the grader and writes
the dossier under the bounty's caps.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pnkygqwg&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
