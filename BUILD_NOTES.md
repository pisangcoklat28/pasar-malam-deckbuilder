# Build notes — PASAR MALAM

One job per file, no build step, no dependencies, no network:

- `game/src/config.js` — canvas, player, map stages, economy, palette.
- `game/src/random.js` — mulberry32; the single seeded stream for a run.
- `game/src/cards.js` — card/customer/relic/event data rows; card text is
  regenerated from the numbers, so upgrades cannot drift from effects.
- `game/src/world.js` — the whole state machine (title/map/battle/reward/
  rest/shop/event/end) with zero DOM; a bot can play a full run headless.
- `game/src/render.js` — canvas drawing plus the shared layout rects.
- `game/src/input.js` — mouse/keys mapped through those same rects.
- `game/src/audio.js` — WebAudio synth SFX, lazy context, M to mute.
- `game/src/shots.js` — `?shot=` dossier scenes staged via real world state.
- `game/src/main.js` — boot, `?seed=`, render loop, `window.__game`.
- `main.ts` — copies `game/` + `screenshots/` to `MAKEFUN_OUTPUT_DIR`
  (default `/output`) and writes `dossier.json` via the vendored builder
  under the bounty's caps; `serve.ts` is a tiny static server for `game/`.

Rules worth knowing: pedas ticks before a customer acts and can finish
them; weak cuts shown intent damage (floor ×0.75) and next-turn energy
(min 1); shop removal charges only on an actual removal; an event removal
finishes its node only after the card is gone. Same seed ⇒ same map,
enemies and hand.

Verification done before submission: `node --check` on every source, logic
checks (map shape, play/end-turn, seed determinism), a greedy bot over 300
seeded runs for balance, and a headless-Chromium playtest with real mouse
and keys (title → map → battle → card → end turn → reward → map → restart)
with zero page errors. Screenshots are real captures of the `?shot=` scenes.
