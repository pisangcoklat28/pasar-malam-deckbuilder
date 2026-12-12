// Screenshot staging (?shot=title|battle|map|reward&seed=7). Every scene
// is reached through real world state — start the run, walk the map,
// enter a battle — then numbers are set to the dossier tableau so the
// four captures always show the same readable moment.
import * as world from './world.js';

function stagedRun(seed) {
  const run = world.newRun(seed);
  world.startRun(run);
  run.bannerT = 0;
  // Walk two stalls so the map shows progress and a live choice.
  const first = run.map.find((n) => n.stage === 0);
  first.done = true;
  const second = run.map.find((n) => n.id === first.next[0]);
  second.done = true;
  run.nodeId = second.id;
  run.stage = second.stage;
  run.hp = 35;
  run.coins = 86;
  run.relics = ['sendok', 'payung'];
  run.deck.push(
    { uid: 9001, id: 'sate', up: false },
    { uid: 9002, id: 'traktir', up: false },
    { uid: 9003, id: 'petromak', up: false },
    { uid: 9004, id: 'kopi', up: true },
  );
  run.log = ['Ibu Nawar kenyang dan bayar.', 'Menu baru: Sate Usus Bakar.', 'Dapat 18 koin dari pelanggan.'];
  return run;
}

function stagedBattle(seed) {
  const run = stagedRun(seed);
  // Enter a reachable battle stall (force the kind if the map says else).
  let node = world.reachable(run).map((id) => world.nodeById(run, id))
    .find((n) => n.kind === 'battle' || n.kind === 'elite');
  if (!node) {
    node = world.nodeById(run, world.reachable(run)[0]);
    node.kind = 'battle';
  }
  world.chooseNode(run, node.id);
  const b = run.battle;
  // The dossier tableau: two customers, readable intents, mixed hand.
  b.enemies = [
    { id: 'preman', name: 'Preman Parkir', color: '#3a3f4a', hat: 'shades', elite: false, boss: false,
      hp: 21, maxHp: 41, block: 0, strength: 2, weak: 0, pedas: 3, slot: 0, flash: 0,
      intents: [{ kind: 'atk', v: 9 }], intentIdx: 0 },
    { id: 'influencer', name: 'Influencer Live', color: '#8b5cc7', hat: 'phone', elite: false, boss: false,
      hp: 26, maxHp: 35, block: 6, strength: 0, weak: 1, pedas: 0, slot: 1, flash: 0,
      intents: [{ kind: 'atk', v: 7 }], intentIdx: 0 },
  ];
  b.turn = 3;
  b.energy = 2;
  b.block = 9;
  b.bumbu = 1;
  b.hand = ['sate', 'sambal', 'senyum', 'traktir', 'wedang']
    .map((id, i) => ({ uid: 9100 + i, id, up: false }));
  b.draw = run.deck.slice(0, 6);
  b.discard = run.deck.slice(6, 9);
  b.exhaust = [];
  b.selected = -1;
  run.floaters = [{ slot: 0, text: '-9', color: '#ffd166', life: 1.25, dy: 18 }];
  run.bannerT = 0;
  return run;
}

export function stageShot(name, seed) {
  if (name === 'title') return world.newRun(seed);
  if (name === 'map') return stagedRun(seed);
  if (name === 'battle') return stagedBattle(seed);
  if (name === 'reward') {
    const run = stagedBattle(seed);
    for (const enemy of run.battle.enemies) enemy.hp = 0;
    run.floaters = [];
    run.reward = { coins: 24, choices: ['dangdut', 'resep', 'ronde'], relic: null };
    run.phase = 'reward';
    return run;
  }
  return null;
}
