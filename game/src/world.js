// PASAR MALAM rules — the whole state machine, zero DOM, so a bot can
// play a full run headless and the renderer only ever reads state.
//
// Phases: title -> map -> battle -> reward -> map ... rest/shop/event
// -> map; end (win/lose). Every random choice draws from the one seeded
// run RNG: same seed, same map, same enemies, same hand.

import { PLAYER, STAGES, ECONOMY } from './config.js';
import { makeRng } from './random.js';
import { CARDS, STARTER_DECK, REWARD_POOL, ENEMIES, RELICS, EVENTS, cardDef, priceOf } from './cards.js';

let uidCounter = 1;
const inst = (id, up = false) => ({ uid: uidCounter++, id, up });

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    phase: 'title',
    hp: PLAYER.maxHp,
    maxHp: PLAYER.maxHp,
    coins: PLAYER.startCoins,
    deck: STARTER_DECK.map((id) => inst(id)),
    relics: [],
    stage: 0,
    nodeId: null,
    map: buildMap(rng),
    battle: null,
    reward: null,
    shop: null,
    event: null,
    removeMode: null, // { source: 'rest'|'shop'|'event' }
    stats: { battles: 0, served: 0, cardsPlayed: 0, coinsEarned: 0 },
    log: [],
    banner: '',
    bannerT: 0,
    floaters: [],
    shake: 0,
    won: false,
    events: [], // sound cues for the input layer: 'play','hit','coin',...
  };
  return run;
}

function buildMap(rng) {
  const nodes = [];
  STAGES.forEach((kinds, stage) => {
    const order = stage >= 1 && stage <= 6 ? rng.shuffle(kinds) : kinds.slice();
    const lanes = order.length === 1 ? [1] : order.length === 2 ? [0, 2] : [0, 1, 2];
    order.forEach((kind, i) => {
      nodes.push({ id: `${stage}-${lanes[i]}`, stage, lane: lanes[i], kind, done: false, next: [] });
    });
  });
  for (const node of nodes) {
    if (node.stage >= 7) continue;
    const nextStage = nodes.filter((n) => n.stage === node.stage + 1);
    node.next = nextStage.filter((n) => Math.abs(n.lane - node.lane) <= 1).map((n) => n.id);
    if (node.next.length === 0) node.next = [nextStage[0].id];
  }
  return nodes;
}

export const nodeById = (run, id) => run.map.find((n) => n.id === id);

export function reachable(run) {
  if (!run.nodeId) return run.map.filter((n) => n.stage === 0).map((n) => n.id);
  const cur = nodeById(run, run.nodeId);
  return cur ? cur.next.slice() : [];
}

function log(run, line) {
  run.log.push(line);
  if (run.log.length > 5) run.log.shift();
}

function banner(run, text) {
  run.banner = text;
  run.bannerT = 1.6;
}

function floater(run, slot, text, color = '#f7e8c9') {
  run.floaters.push({ slot, text, color, life: 1.25, dy: 0 });
}

export function tick(run, dt) {
  if (run.bannerT > 0) run.bannerT -= dt;
  if (run.shake > 0) run.shake = Math.max(0, run.shake - dt * 2.4);
  for (const f of run.floaters) {
    f.life -= dt;
    f.dy += 42 * dt;
  }
  run.floaters = run.floaters.filter((f) => f.life > 0);
}

export function startRun(run) {
  if (run.phase !== 'title') return;
  run.phase = 'map';
  banner(run, 'Delapan lapak menanti!');
  log(run, 'Gerobak didorong masuk pasar malam.');
}

// ---------------------------------------------------------------- map

export function chooseNode(run, id) {
  if (run.phase !== 'map' || run.removeMode) return false;
  if (!reachable(run).includes(id)) return false;
  const node = nodeById(run, id);
  run.nodeId = id;
  run.stage = node.stage;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    startBattle(run, node);
  } else if (node.kind === 'rest') {
    run.phase = 'rest';
  } else if (node.kind === 'shop') {
    openShop(run);
  } else if (node.kind === 'event') {
    run.event = run.rng.pick(EVENTS);
    run.phase = 'event';
  }
  return true;
}

function finishNode(run) {
  const node = nodeById(run, run.nodeId);
  if (node) node.done = true;
  run.battle = null;
  run.reward = null;
  run.shop = null;
  run.event = null;
  run.removeMode = null;
  if (run.hp > 0 && !run.won) run.phase = 'map';
}

function loseRun(run) {
  run.hp = Math.max(0, run.hp);
  run.phase = 'end';
  run.won = false;
  run.events.push('lose');
}

function gainCoins(run, n) {
  run.coins += n;
  if (n > 0) run.stats.coinsEarned += n;
}

function heal(run, n) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  return run.hp - before;
}

// ------------------------------------------------------------- battle

function encounter(run, node) {
  const rng = run.rng;
  if (node.kind === 'boss') return ['lurah'];
  if (node.kind === 'elite') {
    const main = rng.chance(0.5) ? 'juragan' : 'preman';
    return node.stage >= 5 ? [main, 'tongkrongan'] : [main];
  }
  const pool = node.stage <= 1
    ? ['galau', 'tongkrongan', 'nawar']
    : node.stage <= 3
      ? ['nawar', 'tongkrongan', 'hujan', 'galau', 'influencer']
      : ['preman', 'influencer', 'hujan', 'nawar', 'tongkrongan'];
  const first = rng.pick(pool);
  if (node.stage >= 2 && rng.chance(0.45)) {
    const rest = pool.filter((id) => id !== first);
    return [first, rng.pick(rest)];
  }
  return [first];
}

function makeEnemy(run, id, slot, stage) {
  const base = ENEMIES[id];
  const hp = Math.round(base.hp * (1 + stage * 0.09));
  return {
    id, name: base.name, color: base.color, hat: base.hat,
    elite: !!base.elite, boss: !!base.boss,
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, pedas: 0,
    intents: base.intents,
    intentIdx: run.rng.int(0, base.intents.length - 1),
    slot, flash: 0,
  };
}

function startBattle(run, node) {
  const ids = encounter(run, node);
  const battle = {
    nodeKind: node.kind,
    enemies: ids.map((id, i) => makeEnemy(run, id, i, node.stage)),
    turn: 1,
    energy: PLAYER.energy + (run.relics.includes('termos') ? 1 : 0),
    block: run.relics.includes('payung') ? 8 : 0,
    bumbu: 0,
    drawPower: 0,
    weak: 0,
    draw: run.rng.shuffle(run.deck.slice()),
    hand: [],
    discard: [],
    exhaust: [],
    selected: -1,
    over: false,
  };
  run.battle = battle;
  run.phase = 'battle';
  run.stats.battles++;
  drawCards(run, PLAYER.handSize);
  const names = battle.enemies.map((e) => e.name).join(' & ');
  log(run, `${names} mampir ke gerobak.`);
  if (node.kind === 'boss') banner(run, 'LURAH PASAR datang!');
  else if (node.kind === 'elite') banner(run, 'Pelanggan VIP!');
}

function drawCards(run, n) {
  const b = run.battle;
  for (let i = 0; i < n; i++) {
    if (b.hand.length >= PLAYER.handCap) return;
    if (b.draw.length === 0) {
      if (b.discard.length === 0) return;
      b.draw = run.rng.shuffle(b.discard);
      b.discard = [];
    }
    b.hand.push(b.draw.pop());
  }
}

export const aliveEnemies = (run) => run.battle.enemies.filter((e) => e.hp > 0);

// Shown intent damage already counts strength and the weak discount.
export function intentDamage(enemy) {
  const intent = enemy.intents[enemy.intentIdx % enemy.intents.length];
  if (intent.kind !== 'atk' && intent.kind !== 'multi') return 0;
  let v = intent.v + enemy.strength;
  if (enemy.weak > 0) v = Math.floor(v * 0.75);
  return v;
}

export function intentText(enemy) {
  const intent = enemy.intents[enemy.intentIdx % enemy.intents.length];
  switch (intent.kind) {
    case 'atk': return `⚔ ${intentDamage(enemy)}`;
    case 'multi': return `⚔ ${intentDamage(enemy)}×2`;
    case 'block': return `🛡 ${intent.v}`;
    case 'buff': return `⬆ +${intent.v}`;
    case 'steal': return `🪙 −${intent.v}`;
    case 'weak': return '💢 lemah';
    default: return '?';
  }
}

// A single-target attack needs a chosen customer when two are standing.
export function needsTarget(run, handIndex) {
  const b = run.battle;
  if (!b || !b.hand[handIndex]) return false;
  const d = cardDef(b.hand[handIndex]);
  const targeted = (d.dmg && !d.all) || (d.pedas && !d.all) || (d.weak && !d.all);
  return !!targeted && aliveEnemies(run).length > 1;
}

function damageEnemy(run, enemy, amount) {
  if (enemy.hp <= 0 || amount <= 0) return;
  const through = Math.max(0, amount - enemy.block);
  enemy.block = Math.max(0, enemy.block - amount);
  enemy.hp = Math.max(0, enemy.hp - through);
  enemy.flash = 0.25;
  floater(run, enemy.slot, through > 0 ? `-${through}` : 'tertahan', through > 0 ? '#ffd166' : '#cfd8dc');
  if (enemy.hp === 0) {
    run.stats.served++;
    floater(run, enemy.slot, 'KENYANG!', '#7be495');
    log(run, `${enemy.name} kenyang dan bayar.`);
    run.events.push('coin');
  }
}

function damagePlayer(run, amount) {
  const through = Math.max(0, amount - run.battle.block);
  run.battle.block = Math.max(0, run.battle.block - amount);
  if (through > 0) {
    run.hp -= through;
    run.shake = 1;
    floater(run, -1, `-${through}`, '#ff8a80');
    run.events.push('hurt');
  } else {
    floater(run, -1, 'tertahan', '#cfd8dc');
  }
}

export function playCard(run, handIndex, targetIdx = -1) {
  const b = run.battle;
  if (!b || b.over || run.phase !== 'battle') return false;
  const card = b.hand[handIndex];
  if (!card) return false;
  const d = cardDef(card);
  if (d.unplayable || d.cost > b.energy) return false;

  const alive = aliveEnemies(run);
  let targets = [];
  if (d.all) targets = alive;
  else if (d.dmg || d.pedas || d.weak) {
    const chosen = targetIdx >= 0 ? b.enemies[targetIdx] : alive[0];
    if (!chosen || chosen.hp <= 0) return false;
    targets = [chosen];
  }

  b.energy -= d.cost;
  b.hand.splice(handIndex, 1);
  b.selected = -1;
  run.stats.cardsPlayed++;
  run.events.push('play');

  if (d.dmg) {
    const perHit = d.dmg + b.bumbu + (run.relics.includes('sendok') ? 1 : 0);
    for (const enemy of targets) {
      for (let h = 0; h < (d.hits || 1); h++) damageEnemy(run, enemy, perHit);
    }
    run.events.push('hit');
  }
  for (const enemy of targets) {
    if (d.pedas && enemy.hp > 0) enemy.pedas += d.pedas;
    if (d.weak && enemy.hp > 0) enemy.weak += d.weak;
  }
  if (d.block) {
    b.block += d.block;
    floater(run, -1, `+${d.block} Sabar`, '#8be9e2');
    run.events.push('block');
  }
  if (d.heal) {
    const got = heal(run, d.heal);
    if (got > 0) floater(run, -1, `+${got} ♥`, '#7be495');
  }
  if (d.bumbu) b.bumbu += d.bumbu;
  if (d.drawPower) b.drawPower += d.drawPower;
  if (d.draw) drawCards(run, d.draw);

  if (d.exhaust || d.type === 'power') b.exhaust.push(card);
  else b.discard.push(card);

  checkBattleEnd(run);
  return true;
}

export function endTurn(run) {
  const b = run.battle;
  if (!b || b.over || run.phase !== 'battle') return false;
  b.discard.push(...b.hand);
  b.hand = [];
  b.selected = -1;

  for (const enemy of b.enemies) {
    if (enemy.hp <= 0) continue;
    // Pedas ticks before the customer acts; it can finish them.
    if (enemy.pedas > 0) {
      damageEnemy(run, enemy, enemy.pedas);
      enemy.pedas = Math.max(0, enemy.pedas - 1);
      if (enemy.hp <= 0) continue;
    }
    const intent = enemy.intents[enemy.intentIdx % enemy.intents.length];
    if (intent.kind === 'atk') {
      damagePlayer(run, intentDamage(enemy));
    } else if (intent.kind === 'multi') {
      damagePlayer(run, intentDamage(enemy));
      if (run.hp > 0) damagePlayer(run, intentDamage(enemy));
    } else if (intent.kind === 'block') {
      enemy.block += intent.v;
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.v;
      floater(run, enemy.slot, `+${intent.v} tenaga`, '#ffb3d9');
    } else if (intent.kind === 'steal') {
      const taken = Math.min(run.coins, intent.v);
      run.coins -= taken;
      floater(run, enemy.slot, `🪙 −${taken}`, '#ffd166');
      log(run, `${enemy.name} ngutil ${taken} koin!`);
    } else if (intent.kind === 'weak') {
      b.weak += 1;
      floater(run, -1, 'Lelah!', '#ffb3d9');
    }
    enemy.intentIdx++;
    if (enemy.weak > 0) enemy.weak--;
    if (run.hp <= 0) break;
  }

  if (run.hp <= 0) {
    loseRun(run);
    return true;
  }
  if (checkBattleEnd(run)) return true;

  b.turn++;
  b.block = 0;
  b.energy = Math.max(1, PLAYER.energy - (b.weak > 0 ? 1 : 0));
  if (b.weak > 0) b.weak--;
  drawCards(run, PLAYER.handSize + b.drawPower);
  return true;
}

function checkBattleEnd(run) {
  const b = run.battle;
  if (!b || b.over) return false;
  if (aliveEnemies(run).length > 0) return false;
  b.over = true;
  if (b.nodeKind === 'boss') {
    run.won = true;
    run.phase = 'end';
    run.events.push('win');
    banner(run, 'Lurah kenyang!');
    return true;
  }
  let coins = run.rng.int(ECONOMY.rewardCoinsMin, ECONOMY.rewardCoinsMax);
  if (b.nodeKind === 'elite') coins += ECONOMY.eliteBonus;
  if (run.relics.includes('celengan')) coins += ECONOMY.celenganBonus;
  gainCoins(run, coins);

  let relic = null;
  if (b.nodeKind === 'elite') {
    const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
    if (unowned.length) {
      relic = run.rng.pick(unowned);
      run.relics.push(relic);
    }
  }
  const choices = run.rng.shuffle(REWARD_POOL).slice(0, 3);
  run.reward = { coins, choices, relic };
  run.phase = 'reward';
  run.events.push('win');
  log(run, `Dapat ${coins} koin dari pelanggan.`);
  return true;
}

export function takeReward(run, index) {
  if (run.phase !== 'reward' || !run.reward) return false;
  if (index >= 0 && run.reward.choices[index]) {
    const id = run.reward.choices[index];
    run.deck.push(inst(id));
    log(run, `Menu baru: ${CARDS[id].name}.`);
  } else {
    gainCoins(run, ECONOMY.skipCoins);
    log(run, `Lewati menu, ambil ${ECONOMY.skipCoins} koin.`);
  }
  finishNode(run);
  return true;
}

// ------------------------------------------------------- rest / shop

export function restChoice(run, choice) {
  if (run.phase !== 'rest') return false;
  if (choice === 'heal') {
    const got = heal(run, Math.round(run.maxHp * ECONOMY.restHealShare));
    log(run, `Istirahat, +${got} Semangat.`);
    finishNode(run);
    return true;
  }
  if (choice === 'upgrade') {
    const candidates = run.deck.filter((c) => !c.up && CARDS[c.id].rarity !== 'curse');
    if (candidates.length) {
      const card = run.rng.pick(candidates);
      card.up = true;
      log(run, `${CARDS[card.id].name} jadi lebih mantap!`);
    }
    finishNode(run);
    return true;
  }
  if (choice === 'remove') {
    run.removeMode = { source: 'rest' };
    return true;
  }
  return false;
}

function openShop(run) {
  const cards = run.rng.shuffle(REWARD_POOL).slice(0, 3)
    .map((id) => ({ id, price: priceOf(id), sold: false }));
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  run.shop = {
    cards,
    relic: unowned.length ? { id: run.rng.pick(unowned), price: ECONOMY.priceRelic, sold: false } : null,
    jamuSold: false,
  };
  run.phase = 'shop';
}

export function shopBuyCard(run, index) {
  const item = run.shop && run.shop.cards[index];
  if (!item || item.sold || run.coins < item.price) return false;
  run.coins -= item.price;
  item.sold = true;
  run.deck.push(inst(item.id));
  run.events.push('coin');
  log(run, `Beli ${CARDS[item.id].name} seharga ${item.price}.`);
  return true;
}

export function shopBuyRelic(run) {
  const item = run.shop && run.shop.relic;
  if (!item || item.sold || run.coins < item.price) return false;
  run.coins -= item.price;
  item.sold = true;
  run.relics.push(item.id);
  run.events.push('coin');
  log(run, `Dapat ${RELICS[item.id].name}!`);
  return true;
}

export function shopHeal(run) {
  if (!run.shop || run.shop.jamuSold || run.coins < ECONOMY.jamuPrice) return false;
  run.coins -= ECONOMY.jamuPrice;
  run.shop.jamuSold = true;
  heal(run, ECONOMY.jamuHeal);
  run.events.push('coin');
  return true;
}

export function shopRemoveStart(run) {
  if (run.phase !== 'shop' || run.coins < ECONOMY.removePrice) return false;
  run.removeMode = { source: 'shop' };
  return true;
}

export function leaveShop(run) {
  if (run.phase !== 'shop') return false;
  finishNode(run);
  return true;
}

// ------------------------------------------------------------- event

export function eventChoice(run, index) {
  if (run.phase !== 'event' || !run.event) return false;
  const choice = run.event.choices[index];
  if (!choice) return false;
  const fx = choice.fx;
  if (fx.pay && run.coins < fx.pay) return false;
  if (fx.pay) run.coins -= fx.pay;
  if (fx.coins) gainCoins(run, fx.coins);
  if (fx.heal) heal(run, fx.heal);
  if (fx.hurt) run.hp -= fx.hurt;
  if (fx.card) {
    const id = run.rng.pick(REWARD_POOL);
    run.deck.push(inst(id));
    log(run, `Dapat kartu ${CARDS[id].name}.`);
  }
  log(run, `${run.event.title}: ${choice.label}.`);
  if (run.hp <= 0) {
    loseRun(run);
    return true;
  }
  if (fx.remove) {
    // The node finishes only once a card is actually removed.
    run.removeMode = { source: 'event' };
    run.phase = 'map';
    return true;
  }
  finishNode(run);
  return true;
}

// ------------------------------------------------------------ remove

export function removeCard(run, deckIndex) {
  if (!run.removeMode) return false;
  if (run.deck.length <= 5) return false;
  const card = run.deck[deckIndex];
  if (!card) return false;
  const source = run.removeMode.source;
  if (source === 'shop') {
    if (run.coins < ECONOMY.removePrice) return false;
    run.coins -= ECONOMY.removePrice; // charged only on actual removal
  }
  run.deck.splice(deckIndex, 1);
  log(run, `${CARDS[card.id].name} dicoret dari menu.`);
  run.removeMode = null;
  if (source === 'shop') return true; // stay in the shop
  finishNode(run);
  return true;
}

export function cancelRemove(run) {
  if (!run.removeMode) return false;
  const source = run.removeMode.source;
  run.removeMode = null;
  if (source === 'event') finishNode(run);
  return true;
}
