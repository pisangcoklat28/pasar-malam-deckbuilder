// PASAR MALAM renderer — canvas 1280x800, everything drawn in code.
// Layout rects live here and are shared with input.js so what you see is
// exactly what you can click.

import { W, H, COLORS, NODE_LABELS, ECONOMY } from './config.js';
import { cardDef, RELICS, RARITY_COLORS } from './cards.js';
import { intentText, reachable } from './world.js';

const FONT = '"Segoe UI", "Noto Sans", sans-serif';

// ------------------------------------------------------------ layout

export const enemyCenter = (count, slot) =>
  count === 1 ? { x: 930, y: 392 } : { x: slot === 0 ? 800 : 1070, y: 392 };

export function enemyRect(run, slot) {
  const c = enemyCenter(run.battle.enemies.length, slot);
  return { x: c.x - 95, y: c.y - 190, w: 190, h: 285 };
}

export function handCardRects(run, hover = -1) {
  const n = run.battle.hand.length;
  const w = 148;
  const h = 208;
  const spread = Math.min(158, 760 / Math.max(1, n));
  const startX = 640 - ((n - 1) * spread) / 2;
  return run.battle.hand.map((_, i) => ({
    x: startX + i * spread - w / 2,
    y: H - h - 18 - (i === hover ? 26 : 0),
    w, h,
  }));
}

export const mapNodePos = (node) => ({ x: 170 + node.stage * 132, y: 250 + node.lane * 150 });

export const rewardCardRects = () => [410, 640, 870].map((cx) => ({ x: cx - 95, y: 330, w: 190, h: 268 }));
export const shopCardRects = () => [270, 500, 730].map((cx) => ({ x: cx - 95, y: 235, w: 190, h: 268 }));
export const shopRelicRect = () => ({ x: 865, y: 235, w: 190, h: 268 });

export function removeCardRects(run) {
  const cols = 7;
  const rows = Math.ceil(run.deck.length / cols);
  const w = 138;
  const h = rows > 3 ? 150 : 196;
  const totalW = cols * 156 - 18;
  const startX = (W - totalW) / 2;
  return run.deck.map((_, i) => ({
    x: startX + (i % cols) * 156,
    y: 168 + Math.floor(i / cols) * (h + 16),
    w, h,
  }));
}

export function buttons(run) {
  if (run.removeMode) {
    return [{ id: 'cancelRemove', x: 490, y: 720, w: 300, h: 54, label: 'Batal', sub: '' }];
  }
  switch (run.phase) {
    case 'title':
      return [{ id: 'start', x: 470, y: 560, w: 340, h: 68, label: 'Mulai Jualan ▶', sub: 'Enter' }];
    case 'battle':
      return [{ id: 'endTurn', x: 1046, y: 600, w: 206, h: 62, label: 'Selesai Giliran', sub: 'Space' }];
    case 'reward':
      return [{ id: 'skip', x: 490, y: 640, w: 300, h: 56, label: `Lewati (+${ECONOMY.skipCoins} koin)`, sub: '' }];
    case 'rest':
      return [
        { id: 'restHeal', x: 290, y: 470, w: 220, h: 72, label: 'Tidur di Gerobak', sub: '+32% Semangat' },
        { id: 'restUpgrade', x: 530, y: 470, w: 220, h: 72, label: 'Asah Resep', sub: '1 kartu naik kelas' },
        { id: 'restRemove', x: 770, y: 470, w: 220, h: 72, label: 'Coret Menu', sub: 'Buang 1 kartu' },
      ];
    case 'shop':
      return [
        { id: 'shopHeal', x: 215, y: 560, w: 250, h: 64, label: `Jamu +${ECONOMY.jamuHeal} ♥`, sub: `${ECONOMY.jamuPrice} koin`,
          disabled: run.shop.jamuSold || run.coins < ECONOMY.jamuPrice },
        { id: 'shopRemove', x: 515, y: 560, w: 250, h: 64, label: 'Coret Menu', sub: `${ECONOMY.removePrice} koin`,
          disabled: run.coins < ECONOMY.removePrice },
        { id: 'leaveShop', x: 815, y: 560, w: 250, h: 64, label: 'Lanjut Jalan ▶', sub: '' },
      ];
    case 'event':
      return run.event.choices.map((c, i) => ({
        id: `event${i}`, x: 330 + i * 340, y: 500, w: 300, h: 76,
        label: c.label, sub: c.sub,
        disabled: !!(c.fx.pay && run.coins < c.fx.pay),
      }));
    case 'end':
      return [{ id: 'restart', x: 470, y: 640, w: 340, h: 64, label: 'Jualan Lagi ▶', sub: 'R' }];
    default:
      return [];
  }
}

// ------------------------------------------------------------ helpers

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function wrap(ctx, s, maxW) {
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

// Deterministic scatter so the sky never flickers between frames.
function scatter(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// ---------------------------------------------------------- background

function drawBackground(ctx, t, dim) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyMid);
  sky.addColorStop(0.8, COLORS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,244,214,0.85)';
  for (let i = 0; i < 70; i++) {
    const x = scatter(i, 1) * W;
    const y = scatter(i, 2) * 360;
    const r = 0.8 + scatter(i, 3) * 1.6;
    ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crescent moon.
  ctx.fillStyle = '#f7e8c9';
  ctx.beginPath();
  ctx.arc(1145, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.skyTop;
  ctx.beginPath();
  ctx.arc(1162, 82, 30, 0, Math.PI * 2);
  ctx.fill();

  drawFerris(ctx, t);
  drawStringLights(ctx, t, 58);
  drawStringLights(ctx, t, 122);
  drawStalls(ctx);

  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 598, W, H - 598);
  ctx.strokeStyle = 'rgba(247,232,201,0.10)';
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 60, 598);
    ctx.lineTo(640 + i * 190, H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 650);
  ctx.lineTo(W, 650);
  ctx.moveTo(0, 725);
  ctx.lineTo(W, 725);
  ctx.stroke();

  if (dim) {
    ctx.fillStyle = 'rgba(10,6,24,0.35)';
    ctx.fillRect(0, 0, W, H);
  }
}

function drawFerris(ctx, t) {
  const cx = 150;
  const cy = 205;
  ctx.strokeStyle = 'rgba(247,232,201,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 70, 430);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + 70, 430);
  ctx.stroke();
  for (const r of [118, 84]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const bulbColors = ['#f2b234', '#ef6aa5', '#1fa8a0', '#f7e8c9'];
  for (let i = 0; i < 8; i++) {
    const a = t * 0.05 + (i * Math.PI) / 4;
    const x = cx + Math.cos(a) * 118;
    const y = cy + Math.sin(a) * 118;
    ctx.strokeStyle = 'rgba(247,232,201,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = bulbColors[i % 4];
    rr(ctx, x - 13, y - 4, 26, 22, 6);
    ctx.fill();
  }
}

function drawStringLights(ctx, t, baseY) {
  const colors = ['#f2b234', '#ef6aa5', '#1fa8a0', '#ff8a5c'];
  ctx.strokeStyle = 'rgba(20,14,30,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = baseY + Math.sin((x / W) * Math.PI * 3) * 16;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0, x = 26; x < W; x += 52, i++) {
    const y = baseY + Math.sin((x / W) * Math.PI * 3) * 16 + 9;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 17);
    glow.addColorStop(0, colors[i % 4]);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 2 + i * 1.3);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors[i % 4];
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStalls(ctx) {
  const roofs = ['#b83a2e', '#1f7a72', '#6d4a9e', '#c96a1e', '#2e6db8', '#a83a6e'];
  for (let i = 0; i < 6; i++) {
    const x = 30 + i * 212;
    ctx.fillStyle = 'rgba(24,16,38,0.85)';
    ctx.fillRect(x, 500, 180, 98);
    ctx.fillStyle = roofs[i];
    ctx.beginPath();
    ctx.moveTo(x - 12, 505);
    ctx.lineTo(x + 90, 428);
    ctx.lineTo(x + 192, 505);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(242,178,52,0.75)';
    ctx.fillRect(x + 18, 528, 144, 8);
  }
}

// ------------------------------------------------------------- actors

function drawCart(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Lanterns.
  for (const lx of [-118, 118]) {
    const glow = ctx.createRadialGradient(lx, -128, 2, lx, -128, 52);
    glow.addColorStop(0, 'rgba(242,178,52,0.85)');
    glow.addColorStop(1, 'rgba(242,178,52,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, -128, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2b234';
    rr(ctx, lx - 13, -146, 26, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#b83a2e';
    ctx.fillRect(lx - 13, -146, 26, 7);
    ctx.fillRect(lx - 13, -117, 26, 7);
  }
  // Striped canopy.
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#f7e8c9' : '#d92626';
    ctx.beginPath();
    ctx.moveTo(-140 + i * 35, -118);
    ctx.lineTo(-122 + i * 35, -168);
    ctx.lineTo(-87 + i * 35, -168);
    ctx.lineTo(-105 + i * 35, -118);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 6;
  for (const px of [-128, 128]) {
    ctx.beginPath();
    ctx.moveTo(px, -120);
    ctx.lineTo(px, 40);
    ctx.stroke();
  }
  // Mbak Rara behind the counter.
  ctx.fillStyle = '#1fa8a0';
  rr(ctx, -34, -88, 68, 78, 24);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -108, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1c12';
  ctx.beginPath();
  ctx.arc(0, -140, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -118, 28, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33241a';
  for (const ex of [-10, 10]) {
    ctx.beginPath();
    ctx.arc(ex, -106, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#33241a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -96, 10, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Counter with steaming pots.
  ctx.fillStyle = '#7a4a28';
  rr(ctx, -140, -18, 280, 86, 10);
  ctx.fill();
  ctx.fillStyle = '#96603a';
  ctx.fillRect(-140, -18, 280, 14);
  for (let i = 0; i < 3; i++) {
    const px = -82 + i * 82;
    ctx.fillStyle = '#c8ccd4';
    rr(ctx, px - 30, -46, 60, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#8f96a3';
    ctx.fillRect(px - 30, -46, 60, 8);
    ctx.strokeStyle = 'rgba(247,232,201,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const sway = Math.sin(t * 2.4 + i * 2) * 6;
    ctx.moveTo(px, -54);
    ctx.quadraticCurveTo(px + sway, -74, px - sway, -94);
    ctx.stroke();
  }
  ctx.fillStyle = '#f7e8c9';
  rr(ctx, -104, 12, 208, 40, 8);
  ctx.fill();
  text(ctx, 'ANGKRINGAN RARA', 0, 33, 21, '#b83a2e');
  // Wheels.
  for (const wx of [-92, 92]) {
    ctx.fillStyle = '#2b1c12';
    ctx.beginPath();
    ctx.arc(wx, 82, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2b234';
    ctx.beginPath();
    ctx.arc(wx, 82, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHat(ctx, hat, color) {
  ctx.fillStyle = color;
  if (hat === 'cap') {
    ctx.beginPath();
    ctx.arc(0, -128, 30, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(8, -132, 42, 9);
  } else if (hat === 'bun') {
    ctx.fillStyle = '#2b1c12';
    ctx.beginPath();
    ctx.arc(0, -156, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -128, 31, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'hood') {
    ctx.beginPath();
    ctx.arc(0, -118, 40, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(38, -88);
    ctx.lineTo(-38, -88);
    ctx.closePath();
    ctx.fill();
  } else if (hat === 'shades') {
    ctx.fillStyle = '#14141c';
    rr(ctx, -30, -124, 60, 17, 6);
    ctx.fill();
  } else if (hat === 'cloud') {
    ctx.fillStyle = '#dfe9f5';
    for (const [cx, cy, r] of [[-26, -140, 22], [2, -152, 28], [28, -140, 21]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#7fb2e5';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-30 + i * 20, -116);
      ctx.lineTo(-38 + i * 20, -92);
      ctx.stroke();
    }
  } else if (hat === 'phone') {
    ctx.fillStyle = '#14141c';
    rr(ctx, 34, -150, 30, 54, 6);
    ctx.fill();
    ctx.fillStyle = '#bfe3ff';
    ctx.fillRect(38, -144, 22, 38);
    ctx.fillStyle = '#d92626';
    ctx.beginPath();
    ctx.arc(49, -138, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'peci') {
    ctx.fillStyle = '#1c1c24';
    rr(ctx, -30, -158, 60, 34, 8);
    ctx.fill();
  } else if (hat === 'crown') {
    ctx.fillStyle = '#f2b234';
    ctx.beginPath();
    ctx.moveTo(-32, -128);
    ctx.lineTo(-32, -162);
    ctx.lineTo(-16, -140);
    ctx.lineTo(0, -170);
    ctx.lineTo(16, -140);
    ctx.lineTo(32, -162);
    ctx.lineTo(32, -128);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPerson(ctx, enemy, x, y, t) {
  const s = enemy.boss ? 1.28 : enemy.elite ? 1.14 : 1;
  const bob = Math.sin(t * 2 + enemy.slot * 1.7) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 118 - bob, 72, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Arms.
  ctx.strokeStyle = enemy.color;
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 42, -34);
    ctx.lineTo(side * 72, 26);
    ctx.stroke();
  }
  // Body and head.
  ctx.fillStyle = enemy.color;
  rr(ctx, -48, -62, 96, 168, 34);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, -48, -62, 96, 40, 34);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -102, 34, 0, Math.PI * 2);
  ctx.fill();
  drawHat(ctx, enemy.hat, enemy.color);
  const served = enemy.hp <= 0;
  ctx.fillStyle = '#33241a';
  for (const ex of [-12, 12]) {
    ctx.beginPath();
    ctx.arc(ex, -100, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#33241a';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  if (served) ctx.arc(0, -88, 13, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(0, -76, 11, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();
  if (enemy.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.75, enemy.flash * 2.6)})`;
    rr(ctx, -52, -172, 104, 282, 40);
    ctx.fill();
  }
  if (served) {
    ctx.save();
    ctx.rotate(-0.22);
    ctx.strokeStyle = '#2fae5a';
    ctx.lineWidth = 4;
    rr(ctx, -72, -34, 144, 44, 8);
    ctx.stroke();
    text(ctx, 'KENYANG ✓', 0, -11, 25, '#2fae5a');
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- HUD

function hpBar(ctx, x, y, w, h, hp, maxHp, label) {
  ctx.fillStyle = 'rgba(10,6,24,0.75)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const share = Math.max(0, hp / maxHp);
  ctx.fillStyle = share > 0.35 ? '#d92626' : '#ff7043';
  if (share > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * share, h - 4, (h - 4) / 2);
    ctx.fill();
  }
  text(ctx, label, x + w / 2, y + h / 2 + 1, h - 6, '#fff');
}

function chip(ctx, x, y, label, color) {
  ctx.font = `bold 15px ${FONT}`;
  const w = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(10,6,24,0.78)';
  rr(ctx, x, y, w, 26, 13);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + 14, 15, color);
  return w + 8;
}

function drawHud(ctx, run) {
  ctx.fillStyle = 'rgba(16,10,32,0.82)';
  rr(ctx, 18, 16, 330, 74, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,178,52,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  hpBar(ctx, 34, 28, 190, 24, run.hp, run.maxHp, `♥ ${run.hp}/${run.maxHp}`);
  text(ctx, `🪙 ${run.coins}`, 272, 41, 21, '#ffd166');
  text(ctx, `🂠 Menu ${run.deck.length}`, 92, 72, 16, '#f7e8c9', 'left');
  run.relics.forEach((id, i) => text(ctx, RELICS[id].icon, 196 + i * 34, 72, 20, '#fff'));
  text(ctx, `Lapak ${Math.min(8, run.stage + 1)}/8`, 1252, 34, 20, '#f7e8c9', 'right');
  run.log.slice(-3).forEach((line, i) => {
    ctx.font = `15px ${FONT}`;
    const w = ctx.measureText(line).width + 22;
    ctx.fillStyle = 'rgba(10,6,24,0.55)';
    rr(ctx, 18, 98 + i * 27, w, 24, 8);
    ctx.fill();
    text(ctx, line, 29, 111 + i * 27, 15, '#e8dcc0', 'left', 'normal');
  });
}

function drawButton(ctx, b, hovered) {
  ctx.fillStyle = b.disabled ? '#5a4a52' : hovered ? COLORS.buttonHover : COLORS.button;
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 - (b.sub ? 11 : 0), 21, '#fff');
  if (b.sub) text(ctx, b.sub, b.x + b.w / 2, b.y + b.h / 2 + 16, 14, '#ffe1a8', 'center', 'normal');
}

function drawButtons(ctx, run, hoverBtn) {
  for (const b of buttons(run)) drawButton(ctx, b, b.id === hoverBtn);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  rr(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
}

// --------------------------------------------------------------- card

export function drawCard(ctx, inst, rect, opts = {}) {
  const d = cardDef(inst);
  const { x, y, w, h } = rect;
  const stripe = COLORS[d.type] || COLORS.curse;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = opts.selected ? 22 : 10;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = COLORS.paper;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = opts.selected ? COLORS.gold : '#8a6a44';
  ctx.lineWidth = opts.selected ? 5 : 2;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
  // Type stripe header.
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = stripe;
  ctx.fillRect(x, y, w, 40);
  ctx.restore();
  // Cost lantern.
  const affordable = opts.affordable !== false;
  ctx.fillStyle = affordable ? COLORS.gold : '#9a9a9a';
  ctx.beginPath();
  ctx.arc(x + 21, y + 21, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5210';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(d.cost), x + 21, y + 22, 19, '#33241a');
  // Name auto-shrinks so long names never hide under the lantern.
  let size = w >= 180 ? 19 : 16;
  ctx.font = `bold ${size}px ${FONT}`;
  while (ctx.measureText(d.name).width > w - 52 && size > 11) {
    size--;
    ctx.font = `bold ${size}px ${FONT}`;
  }
  text(ctx, d.name, x + 42 + (w - 48) / 2, y + 21, size, '#fff');
  // Icon, type, rules.
  text(ctx, d.icon, x + w / 2, y + h * 0.40, Math.round(w * 0.34), '#33241a');
  text(ctx, d.typeLabel, x + w / 2, y + h * 0.60, 13, stripe);
  ctx.font = `${w >= 180 ? 16 : 14}px ${FONT}`;
  const lines = wrap(ctx, d.text, w - 22).slice(0, 4);
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + h * 0.68 + i * 19, w >= 180 ? 16 : 14, COLORS.ink, 'center', 'normal'));
  // Rarity diamond.
  ctx.save();
  ctx.translate(x + w / 2, y + h - 17);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = RARITY_COLORS[d.rarity];
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
  if (opts.keyNum) {
    ctx.fillStyle = 'rgba(16,10,32,0.85)';
    ctx.beginPath();
    ctx.arc(x + w - 17, y + h - 17, 12, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(opts.keyNum), x + w - 17, y + h - 16, 14, '#ffd166');
  }
  if (!affordable || opts.dim) {
    ctx.fillStyle = 'rgba(20,14,30,0.45)';
    rr(ctx, x, y, w, h, 14);
    ctx.fill();
  }
}

// ------------------------------------------------------------- phases

function drawTitle(ctx, run, t, hoverBtn) {
  drawCart(ctx, 300, 520, 1.25, t);
  text(ctx, 'PASAR MALAM', 790, 205, 92, COLORS.gold);
  text(ctx, 'Satu gerobak, delapan lapak.', 790, 272, 30, '#f7e8c9');
  panel(ctx, 545, 312, 560, 196);
  const lines = [
    'Menumu adalah dek kartumu.',
    'Sajikan Rasa sampai pelanggan KENYANG —',
    'tapi perhatikan gelembung niat mereka!',
    'Jaga Sabar, atur Tenaga lentera,',
    'dan taklukkan Lurah Pasar di panggung dangdut.',
  ];
  lines.forEach((line, i) => text(ctx, line, 825, 352 + i * 34, 21, '#f7e8c9', 'center', 'normal'));
  text(ctx, `Benih malam ini: ${run.seed}`, 790, 690, 16, 'rgba(247,232,201,0.7)', 'center', 'normal');
  drawButtons(ctx, run, hoverBtn);
}

function drawMap(ctx, run, t, hoverBtn) {
  drawCart(ctx, 150, 712, 0.62, t);
  text(ctx, 'Peta Pasar Malam', 640, 112, 44, COLORS.gold);
  text(ctx, 'Pilih lapak berikutnya — jalan berakhir di panggung Lurah Pasar.', 640, 150, 19, '#f7e8c9', 'center', 'normal');
  const open = reachable(run);
  // Edges first, under the nodes.
  for (const node of run.map) {
    const a = mapNodePos(node);
    for (const nextId of node.next) {
      const b = mapNodePos(run.map.find((n) => n.id === nextId));
      const hot = run.nodeId === node.id && open.includes(nextId);
      ctx.strokeStyle = hot ? COLORS.gold : 'rgba(247,232,201,0.4)';
      ctx.lineWidth = hot ? 4 : 2.4;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of run.map) {
    const p = mapNodePos(node);
    const r = node.kind === 'boss' ? 46 : 36;
    const isOpen = open.includes(node.id) && !run.removeMode;
    if (isOpen) {
      const pulse = 1 + Math.sin(t * 4) * 0.07;
      ctx.fillStyle = 'rgba(242,178,52,0.35)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 1.35 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = node.done ? '#3a3049' : node.kind === 'boss' ? '#b83a2e' : '#241a3e';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isOpen ? COLORS.gold : node.id === run.nodeId ? '#7be495' : 'rgba(247,232,201,0.6)';
    ctx.lineWidth = isOpen ? 4 : 2.4;
    ctx.stroke();
    const meta = NODE_LABELS[node.kind];
    if (node.done) text(ctx, '✓', p.x, p.y + 1, 30, '#7be495');
    else text(ctx, meta.icon, p.x, p.y + 1, node.kind === 'boss' ? 36 : 28, '#fff');
    text(ctx, meta.label, p.x, p.y + r + 17, 14, isOpen ? '#ffd166' : 'rgba(247,232,201,0.85)');
  }
  drawHud(ctx, run);
  drawButtons(ctx, run, hoverBtn);
}

function drawBattle(ctx, run, t, hover, hoverBtn) {
  const b = run.battle;
  drawCart(ctx, 285, 478, 1.05, t);
  // Player bars under the cart.
  hpBar(ctx, 165, 548, 240, 24, run.hp, run.maxHp, `♥ ${run.hp}/${run.maxHp}`);
  let chipX = 18;
  if (b.block > 0) chipX += chip(ctx, chipX, 582, `🛡 Sabar ${b.block}`, '#8be9e2');
  if (b.bumbu > 0) chipX += chip(ctx, chipX, 582, `🌶 Bumbu +${b.bumbu}`, '#ffb3d9');
  if (b.weak > 0) chipX += chip(ctx, chipX, 582, '💢 Lelah', '#ff8a80');
  if (b.drawPower > 0) chip(ctx, chipX, 582, `📜 +${b.drawPower} kartu`, '#ffd166');

  b.enemies.forEach((enemy, i) => {
    const c = enemyCenter(b.enemies.length, i);
    drawPerson(ctx, enemy, c.x, c.y, t);
    if (enemy.hp > 0) {
      // Intent bubble.
      ctx.fillStyle = COLORS.paper;
      rr(ctx, c.x - 58, 118, 116, 44, 14);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(c.x - 10, 160);
      ctx.lineTo(c.x + 10, 160);
      ctx.lineTo(c.x, 178);
      ctx.closePath();
      ctx.fill();
      text(ctx, intentText(enemy), c.x, 141, 24, '#b83a2e');
    }
    text(ctx, enemy.name, c.x, 492, 20, '#f7e8c9');
    hpBar(ctx, c.x - 92, 508, 184, 22, enemy.hp, enemy.maxHp, `♥ ${enemy.hp}/${enemy.maxHp}`);
    let ex = c.x - 92;
    if (enemy.block > 0) ex += chip(ctx, ex, 538, `🛡 ${enemy.block}`, '#8be9e2');
    if (enemy.strength > 0) ex += chip(ctx, ex, 538, `⬆ +${enemy.strength}`, '#ffb3d9');
    if (enemy.pedas > 0) ex += chip(ctx, ex, 538, `🔥 Pedas ${enemy.pedas}`, '#ffab7a');
    if (enemy.weak > 0) chip(ctx, ex, 538, `💢 Lelah ${enemy.weak}`, '#cfd8dc');
  });

  // Energy lanterns + piles, bottom-left.
  for (let i = 0; i < 4; i++) {
    const x = 52 + i * 44;
    const lit = i < b.energy;
    if (lit) {
      const glow = ctx.createRadialGradient(x, 668, 2, x, 668, 34);
      glow.addColorStop(0, 'rgba(242,178,52,0.9)');
      glow.addColorStop(1, 'rgba(242,178,52,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, 668, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lit ? COLORS.gold : '#4a4055';
    rr(ctx, x - 14, 646, 28, 44, 12);
    ctx.fill();
    ctx.fillStyle = '#b83a2e';
    ctx.fillRect(x - 14, 646, 28, 7);
    ctx.fillRect(x - 14, 683, 28, 7);
  }
  text(ctx, `Tenaga ${b.energy}`, 52, 716, 18, '#ffd166', 'left');
  text(ctx, `Tumpukan ${b.draw.length} · Buang ${b.discard.length}`, 52, 744, 15, '#e8dcc0', 'left', 'normal');
  text(ctx, `Giliran ${b.turn}`, 1252, 578, 18, '#f7e8c9', 'right');

  if (b.selected >= 0) text(ctx, 'Pilih pelanggan…', 640, 548, 24, '#ffd166');

  const rects = handCardRects(run, hover);
  b.hand.forEach((card, i) => {
    drawCard(ctx, card, rects[i], {
      affordable: cardDef(card).cost <= b.energy && !cardDef(card).unplayable,
      selected: b.selected === i,
      keyNum: i + 1,
    });
  });
  drawHud(ctx, run);
  drawButtons(ctx, run, hoverBtn);
}

function drawReward(ctx, run, t, hoverBtn) {
  drawCart(ctx, 180, 560, 0.9, t);
  panel(ctx, 240, 205, 800, 520);
  text(ctx, 'Pelanggan Kenyang! 🎉', 640, 252, 38, COLORS.gold);
  const r = run.reward;
  let sub = `+${r.coins} koin masuk celengan. Pilih 1 menu baru:`;
  if (r.relic) sub += `  ${RELICS[r.relic].icon} ${RELICS[r.relic].name} didapat!`;
  text(ctx, sub, 640, 296, 20, '#f7e8c9', 'center', 'normal');
  rewardCardRects().forEach((rect, i) => drawCard(ctx, { id: r.choices[i], up: false }, rect));
  drawHud(ctx, run);
  drawButtons(ctx, run, hoverBtn);
}

function drawRest(ctx, run, t, hoverBtn) {
  drawCart(ctx, 640, 430, 1.2, t);
  panel(ctx, 240, 120, 800, 180);
  text(ctx, '☕ Istirahat di Lapak Sepi', 640, 168, 36, COLORS.gold);
  text(ctx, 'Angin malam sejuk. Gerobak parkir, lentera diredupkan.', 640, 222, 20, '#f7e8c9', 'center', 'normal');
  text(ctx, `Semangat ${run.hp}/${run.maxHp} · Menu ${run.deck.length} kartu`, 640, 258, 18, '#ffd166');
  drawHud(ctx, run);
  drawButtons(ctx, run, hoverBtn);
}

function drawShop(ctx, run, t, hoverBtn) {
  panel(ctx, 90, 92, 1100, 640);
  text(ctx, '🛒 Toko Kelontong Bu Haji', 640, 140, 36, COLORS.gold);
  text(ctx, `Koinmu: 🪙 ${run.coins}`, 640, 182, 21, '#ffd166');
  shopCardRects().forEach((rect, i) => {
    const item = run.shop.cards[i];
    drawCard(ctx, { id: item.id, up: false }, rect, { dim: item.sold });
    text(ctx, item.sold ? 'TERJUAL' : `🪙 ${item.price}`, rect.x + rect.w / 2, rect.y + rect.h + 24, 20,
      item.sold ? '#9a9a9a' : run.coins >= item.price ? '#ffd166' : '#ff8a80');
  });
  const rrct = shopRelicRect();
  ctx.fillStyle = COLORS.paper;
  rr(ctx, rrct.x, rrct.y, rrct.w, rrct.h, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  rr(ctx, rrct.x, rrct.y, rrct.w, rrct.h, 14);
  ctx.stroke();
  if (run.shop.relic) {
    const relic = RELICS[run.shop.relic.id];
    text(ctx, relic.icon, rrct.x + 95, rrct.y + 84, 72, '#33241a');
    text(ctx, relic.name, rrct.x + 95, rrct.y + 150, 21, '#33241a');
    ctx.font = `16px ${FONT}`;
    wrap(ctx, relic.text, 160).forEach((line, i) =>
      text(ctx, line, rrct.x + 95, rrct.y + 186 + i * 22, 16, COLORS.ink, 'center', 'normal'));
    text(ctx, run.shop.relic.sold ? 'TERJUAL' : `🪙 ${run.shop.relic.price}`,
      rrct.x + 95, rrct.y + rrct.h + 24, 20, run.shop.relic.sold ? '#9a9a9a' : '#ffd166');
    if (run.shop.relic.sold) {
      ctx.fillStyle = 'rgba(20,14,30,0.45)';
      rr(ctx, rrct.x, rrct.y, rrct.w, rrct.h, 14);
      ctx.fill();
    }
  } else {
    text(ctx, 'Pusaka habis!', rrct.x + 95, rrct.y + 134, 20, '#33241a');
  }
  drawHud(ctx, run);
  drawButtons(ctx, run, hoverBtn);
}

function drawEvent(ctx, run, t, hoverBtn) {
  drawCart(ctx, 220, 540, 1.0, t);
  panel(ctx, 480, 205, 640, 250);
  text(ctx, `${run.event.icon} ${run.event.title}`, 800, 262, 36, COLORS.gold);
  ctx.font = `20px ${FONT}`;
  wrap(ctx, run.event.story, 560).forEach((line, i) =>
    text(ctx, line, 800, 322 + i * 30, 20, '#f7e8c9', 'center', 'normal'));
  drawHud(ctx, run);
  drawButtons(ctx, run, hoverBtn);
}

function drawEnd(ctx, run, t, hoverBtn) {
  drawCart(ctx, 640, 400, 1.3, t);
  if (run.won) {
    text(ctx, '👑 LURAH KENYANG!', 640, 130, 62, COLORS.gold);
    text(ctx, 'Lurah Pasar angkat jempol: "Gerobakmu resmi jadi legenda pasar malam."', 640, 190, 22, '#f7e8c9', 'center', 'normal');
  } else {
    text(ctx, 'Gerobak Tutup Dulu…', 640, 130, 58, '#ff8a80');
    text(ctx, 'Semangat habis di tengah malam. Besok coba lagi, Mbak Rara!', 640, 190, 22, '#f7e8c9', 'center', 'normal');
  }
  panel(ctx, 390, 470, 500, 140);
  const s = run.stats;
  text(ctx, `Pelanggan kenyang: ${s.served} · Gelut: ${s.battles}`, 640, 505, 20, '#f7e8c9');
  text(ctx, `Kartu dimainkan: ${s.cardsPlayed} · Koin terkumpul: ${s.coinsEarned}`, 640, 540, 20, '#f7e8c9');
  text(ctx, `Benih: ${run.seed}`, 640, 575, 16, 'rgba(247,232,201,0.75)', 'center', 'normal');
  drawButtons(ctx, run, hoverBtn);
}

function drawRemove(ctx, run, hoverBtn) {
  ctx.fillStyle = 'rgba(8,5,18,0.88)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'Coret satu kartu dari menu', 640, 92, 34, COLORS.gold);
  text(ctx, `Menu sekarang ${run.deck.length} kartu (minimal 5)`, 640, 130, 18, '#f7e8c9', 'center', 'normal');
  removeCardRects(run).forEach((rect, i) => drawCard(ctx, run.deck[i], rect));
  drawButtons(ctx, run, hoverBtn);
}

function drawFloaters(ctx, run) {
  for (const f of run.floaters) {
    let x = 285;
    let y = 400;
    if (f.slot >= 0 && run.battle && run.battle.enemies[f.slot]) {
      const c = enemyCenter(run.battle.enemies.length, f.slot);
      x = c.x;
      y = 212;
    }
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = `bold 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,6,24,0.85)';
    ctx.strokeText(f.text, x, y - f.dy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y - f.dy);
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- main

export function draw(ctx, run, t, hover = -1, hoverBtn = '') {
  ctx.save();
  if (run.shake > 0) {
    const m = run.shake * 7;
    ctx.translate(Math.sin(t * 70) * m, Math.cos(t * 83) * m * 0.6);
  }
  const dim = run.phase === 'map' || !!run.removeMode;
  drawBackground(ctx, t, dim);
  switch (run.phase) {
    case 'title': drawTitle(ctx, run, t, hoverBtn); break;
    case 'map': drawMap(ctx, run, t, hoverBtn); break;
    case 'battle': drawBattle(ctx, run, t, hover, hoverBtn); break;
    case 'reward': drawReward(ctx, run, t, hoverBtn); break;
    case 'rest': drawRest(ctx, run, t, hoverBtn); break;
    case 'shop': drawShop(ctx, run, t, hoverBtn); break;
    case 'event': drawEvent(ctx, run, t, hoverBtn); break;
    case 'end': drawEnd(ctx, run, t, hoverBtn); break;
    default: break;
  }
  if (run.removeMode) drawRemove(ctx, run, hoverBtn);
  drawFloaters(ctx, run);
  if (run.bannerT > 0 && run.phase !== 'reward' && run.phase !== 'end') {
    ctx.globalAlpha = Math.min(1, run.bannerT);
    ctx.fillStyle = 'rgba(16,10,32,0.72)';
    ctx.fillRect(0, 352, W, 76);
    text(ctx, run.banner, 640, 391, 46, COLORS.gold);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
