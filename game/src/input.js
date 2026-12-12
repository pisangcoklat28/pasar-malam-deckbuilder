// Mouse + keyboard -> world calls. Hit areas come from render.js layout
// helpers, so clicks land exactly where things are drawn.
import {
  buttons, handCardRects, mapNodePos, enemyRect,
  rewardCardRects, shopCardRects, shopRelicRect, removeCardRects,
} from './render.js';
import * as world from './world.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';

const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export function attachInput(canvas, getRun, restart) {
  const state = { hover: -1, hoverBtn: '' };

  function pos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function pressButton(run, id) {
    switch (id) {
      case 'start': world.startRun(run); break;
      case 'endTurn': world.endTurn(run); break;
      case 'skip': world.takeReward(run, -1); break;
      case 'restHeal': world.restChoice(run, 'heal'); break;
      case 'restUpgrade': world.restChoice(run, 'upgrade'); break;
      case 'restRemove': world.restChoice(run, 'remove'); break;
      case 'shopHeal': world.shopHeal(run); break;
      case 'shopRemove': world.shopRemoveStart(run); break;
      case 'leaveShop': world.leaveShop(run); break;
      case 'event0': world.eventChoice(run, 0); break;
      case 'event1': world.eventChoice(run, 1); break;
      case 'cancelRemove': world.cancelRemove(run); break;
      case 'restart': restart(); break;
      default: break;
    }
  }

  function tryPlay(run, handIndex) {
    if (world.needsTarget(run, handIndex)) {
      run.battle.selected = run.battle.selected === handIndex ? -1 : handIndex;
      sfx('click');
      return;
    }
    world.playCard(run, handIndex);
  }

  canvas.addEventListener('mousemove', (event) => {
    const run = getRun();
    const { x, y } = pos(event);
    state.hover = -1;
    state.hoverBtn = '';
    for (const b of buttons(run)) {
      if (inRect(x, y, b)) state.hoverBtn = b.id;
    }
    if (run.phase === 'battle' && run.battle) {
      const rects = handCardRects(run, state.hover);
      for (let i = rects.length - 1; i >= 0; i--) {
        if (inRect(x, y, rects[i])) { state.hover = i; break; }
      }
    }
    canvas.style.cursor = state.hoverBtn || state.hover >= 0 ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    ensureAudio();
    const run = getRun();
    const { x, y } = pos(event);

    for (const b of buttons(run)) {
      if (!b.disabled && inRect(x, y, b)) {
        sfx('click');
        pressButton(run, b.id);
        return;
      }
    }

    if (run.removeMode) {
      const rects = removeCardRects(run);
      for (let i = 0; i < rects.length; i++) {
        if (inRect(x, y, rects[i])) {
          if (world.removeCard(run, i)) sfx('click');
          return;
        }
      }
      return;
    }

    if (run.phase === 'map') {
      for (const node of run.map) {
        const p = mapNodePos(node);
        if (Math.hypot(x - p.x, y - p.y) <= 52) {
          if (world.chooseNode(run, node.id)) sfx('click');
          return;
        }
      }
    } else if (run.phase === 'battle' && run.battle) {
      const b = run.battle;
      if (b.selected >= 0) {
        for (let i = 0; i < b.enemies.length; i++) {
          if (b.enemies[i].hp > 0 && inRect(x, y, enemyRect(run, i))) {
            world.playCard(run, b.selected, i);
            return;
          }
        }
      }
      const rects = handCardRects(run, state.hover);
      for (let i = rects.length - 1; i >= 0; i--) {
        if (inRect(x, y, rects[i])) {
          tryPlay(run, i);
          return;
        }
      }
      b.selected = -1;
    } else if (run.phase === 'reward') {
      const rects = rewardCardRects();
      for (let i = 0; i < rects.length; i++) {
        if (inRect(x, y, rects[i])) {
          world.takeReward(run, i);
          sfx('coin');
          return;
        }
      }
    } else if (run.phase === 'shop') {
      const rects = shopCardRects();
      for (let i = 0; i < rects.length; i++) {
        if (inRect(x, y, rects[i])) { world.shopBuyCard(run, i); return; }
      }
      if (inRect(x, y, shopRelicRect())) world.shopBuyRelic(run);
    }
  });

  window.addEventListener('keydown', (event) => {
    ensureAudio();
    const run = getRun();
    const key = event.key;
    if (key === 'm' || key === 'M') { toggleMute(); return; }
    if (key === 'Enter') {
      if (run.phase === 'title') world.startRun(run);
      else if (run.phase === 'end') restart();
      return;
    }
    if (run.phase === 'end' && (key === 'r' || key === 'R')) { restart(); return; }
    if (run.phase !== 'battle' || !run.battle) return;
    if (key === ' ' || key === 'e' || key === 'E') {
      event.preventDefault();
      world.endTurn(run);
      return;
    }
    const n = Number(key);
    if (Number.isInteger(n) && n >= 1 && n <= 9 && run.battle.hand[n - 1]) {
      tryPlay(run, n - 1);
    }
  });

  return state;
}
