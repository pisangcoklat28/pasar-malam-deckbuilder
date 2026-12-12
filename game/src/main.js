// Boot: read ?seed= / ?shot=, run the render loop, drain sound cues.
// window.__game exposes the run for headless playtests.
import { W, H } from './config.js';
import * as world from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && params.has('seed')
  ? Math.abs(Math.floor(seedParam)) % 1000000000
  : Date.now() % 1000000000;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let run = (shot && stageShot(shot, seed)) || world.newRun(seed);
const frozen = !!shot;
let input = null;

function restart() {
  run = world.newRun(Date.now() % 1000000000);
  world.startRun(run);
}

if (!frozen) input = attachInput(canvas, () => run, restart);

window.__game = {
  get run() { return run; },
  world,
  shot,
  restart,
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    world.tick(run, dt);
    for (const enemy of run.battle?.enemies ?? []) {
      if (enemy.flash > 0) enemy.flash -= dt;
    }
    while (run.events.length) sfx(run.events.shift());
  }
  const t = frozen ? 2.3 : now / 1000;
  draw(ctx, run, t, input ? input.hover : -1, input ? input.hoverBtn : '');
  if (status) {
    status.textContent = `PASAR MALAM — fase ${run.phase}, Semangat ${run.hp}/${run.maxHp}, koin ${run.coins}, lapak ${Math.min(8, run.stage + 1)} dari 8.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
