// ui.js — every panel the angler reads: the day HUD, title, help, tackle shop,
// catch log, catch card and the dusk results. Panels register click targets as they draw.

import { VIEW, roundRect } from './scenery.js';
import { SPOTS, SPECIES, RARITY_NAMES, RARITY_COLOURS } from './species.js';
import { GEAR } from './tackle-shop.js';
import { drawFish } from './fish-art.js';
import { clamp } from './random.js';

export const INK = '#f7ecd2';
export const PANEL = 'rgba(18,30,48,0.88)';
export const GOLD = '#f2b63c';

export function text(ctx, str, x, y, size = 18, colour = INK, align = 'left', weight = '600') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, title = null) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = PANEL; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(242,182,60,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(247,236,210,0.16)'; ctx.lineWidth = 1;
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 12); ctx.stroke();
  if (title) {
    text(ctx, title, x + w / 2, y + 34, 30, GOLD, 'center', '700');
    ctx.strokeStyle = 'rgba(242,182,60,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 40, y + 58); ctx.lineTo(x + w - 40, y + 58); ctx.stroke();
  }
  ctx.restore();
}

export function button(ctx, targets, id, x, y, w, h, label, opts = {}) {
  const hot = opts.hot;
  ctx.save();
  ctx.fillStyle = opts.disabled ? 'rgba(90,100,115,0.55)' : hot ? '#c9852a' : 'rgba(46,93,107,0.92)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = hot ? '#ffe1a0' : 'rgba(247,236,210,0.4)'; ctx.lineWidth = hot ? 2.5 : 1.5;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 18, opts.disabled ? '#aab4bc' : '#fff6e0', 'center', '700');
  ctx.restore();
  if (!opts.disabled) targets.push({ id, x, y, w, h });
}

export function coinIcon(ctx, x, y, r = 10) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, '#d18a1e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a6210'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, 'c', x, y + 1, r * 1.15, '#8a5a10', 'center', '700');
}

export function drawHud(ctx, s, targets) {
  // Top bar: coins, catches, weight, the day clock and weather.
  ctx.fillStyle = 'rgba(14,24,40,0.92)'; roundRect(ctx, 14, 12, 1252, 54, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(242,182,60,0.4)'; ctx.lineWidth = 1.5; roundRect(ctx, 14, 12, 1252, 54, 14); ctx.stroke();
  coinIcon(ctx, 46, 39, 13);
  text(ctx, `${s.coins}`, 68, 40, 24, '#ffe1a0', 'left', '700');
  text(ctx, 'coins', 68 + ctx.measureText(`${s.coins}`).width + 12, 42, 15, '#c8d4dc');
  drawMiniFish(ctx, 238, 39);
  text(ctx, `${s.catches} caught`, 262, 40, 20, INK, 'left', '700');
  text(ctx, `${s.totalKg.toFixed(1)} kg`, 420, 40, 20, INK, 'left', '700');
  text(ctx, `best ${s.bestKg.toFixed(2)} kg`, 540, 42, 16, '#c8d4dc');

  // Day clock: a sun travelling its arc from dawn to dusk.
  const cx = 880;
  ctx.strokeStyle = 'rgba(247,236,210,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, 56, 86, 34, 0, Math.PI, 0); ctx.stroke();
  const ang = Math.PI - s.day * Math.PI;
  const sx = cx + Math.cos(ang) * 86, sy = 56 - Math.sin(ang) * 34;
  ctx.fillStyle = s.day > 0.8 ? '#ff9a6b' : '#ffd76b';
  ctx.beginPath(); ctx.arc(sx, sy, 7.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, s.clockLabel, cx, 44, 17, INK, 'center', '700');
  const remain = Math.max(0, Math.ceil(s.dayLeft));
  text(ctx, `${Math.floor(remain / 60)}:${String(remain % 60).padStart(2, '0')} to dusk`, cx, 61, 13, '#c8d4dc', 'center');

  const weatherLabel = { clear: 'Clear skies', breeze: 'A fair breeze', rain: 'Soft rain' }[s.weather];
  text(ctx, weatherLabel, 1052, 34, 16, INK, 'center', '700');
  text(ctx, s.windLabel, 1052, 54, 13.5, '#c8d4dc', 'center');
  button(ctx, targets, 'shop', 1140, 20, 52, 38, 'Shop', { size: 15 });
  button(ctx, targets, 'log', 1200, 20, 52, 38, 'Log', { size: 15 });

  // Spot tabs under the bar.
  SPOTS.forEach((spot, i) => {
    const x = 14 + i * 196;
    const active = s.spotId === spot.id;
    ctx.fillStyle = active ? 'rgba(201,133,42,0.94)' : 'rgba(14,24,40,0.72)';
    roundRect(ctx, x, 74, 186, 40, 10); ctx.fill();
    ctx.strokeStyle = active ? '#ffe1a0' : 'rgba(247,236,210,0.3)'; ctx.lineWidth = active ? 2.5 : 1.2;
    roundRect(ctx, x, 74, 186, 40, 10); ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, x + 93, 95, 16.5, active ? '#fff6e0' : INK, 'center', '700');
    targets.push({ id: `spot:${spot.id}`, x, y: 74, w: 186, h: 40 });
  });

  // Quest board, top right.
  const qx = 972, qy = 74;
  ctx.fillStyle = 'rgba(14,24,40,0.74)'; roundRect(ctx, qx, qy, 294, 34 + s.quests.length * 30, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(242,182,60,0.35)'; ctx.lineWidth = 1.2; roundRect(ctx, qx, qy, 294, 34 + s.quests.length * 30, 12); ctx.stroke();
  text(ctx, 'Wharf quests', qx + 16, qy + 19, 16, GOLD, 'left', '700');
  s.quests.forEach((q, i) => {
    const y = qy + 48 + i * 30;
    const done = q.progress >= q.target;
    text(ctx, done ? '✓' : '•', qx + 16, y, 16, done ? '#7fc97f' : GOLD);
    text(ctx, q.label, qx + 36, y, 14.5, done ? '#9fb4a8' : INK);
    text(ctx, `${Math.min(q.progress, q.target)}/${q.target}  +${q.reward}c`, qx + 280, y, 13.5, '#ffe1a0', 'right', '700');
  });
}

function drawMiniFish(ctx, x, y) {
  ctx.fillStyle = '#7fc4d8';
  ctx.beginPath(); ctx.ellipse(x, y, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x - 23, y - 8); ctx.lineTo(x - 23, y + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#14232e'; ctx.beginPath(); ctx.arc(x + 8, y - 2, 2.2, 0, Math.PI * 2); ctx.fill();
}

export function drawTitle(ctx, s, targets) {
  ctx.fillStyle = 'rgba(10,18,34,0.34)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 330, 92, 620, 470);
  text(ctx, 'DUSKWHARF', 640, 168, 64, GOLD, 'center', '700');
  text(ctx, 'A N G L E R', 640, 222, 40, INK, 'center', '700');
  text(ctx, 'One day. Three spots. Twelve species.', 640, 262, 20, '#d8e4ea', 'center');
  text(ctx, 'Old Lanternjaw rises when the lamps are lit.', 640, 290, 20, '#d8e4ea', 'center');
  const lines = [
    'Hold SPACE or mouse to charge a cast, aim with ← →, release to throw.',
    'Watch the bobber: strike on the plunge, never on a nibble.',
    'Reel with SPACE held; ease off when the fish surges or the line snaps.',
    '1 / 2 / 3 change spot · B shop · L catch log · H help · P pause',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 340 + i * 30, 16.5, '#c8d4dc', 'center'));
  button(ctx, targets, 'start', 500, 478, 280, 54, 'Cast off at dawn', { hot: true, size: 21 });
  text(ctx, 'Keyboard and mouse · sound on first click · M mutes', 640, 590, 14, '#9fb4c0', 'center');
}

export function drawHelp(ctx, targets) {
  ctx.fillStyle = 'rgba(10,18,34,0.45)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 300, 84, 680, 552, 'How to fish the Duskwater');
  const rows = [
    ['Aim & cast', '← → or mouse aims. Hold SPACE / mouse to charge, release to cast.'],
    ['Wind', 'A breeze pushes a long cast sideways — watch the flag of spray.'],
    ['The bite', 'Nibbles dip the bobber. A real bite plunges it with a ring: strike then!'],
    ['Perfect strike', 'Strike inside the gold ring for a hooked-deep bonus and quest credit.'],
    ['The fight', 'Hold SPACE to reel. The gauge is line tension: red snaps the line.'],
    ['Surges', 'A splash and a red arrow warn of a surge — let go until it passes.'],
    ['Slack', 'Leave the line slack too long and the fish shakes the hook free.'],
    ['Spots & hours', 'Shallows at dawn, wharf all day, channel and moonfish at dusk.'],
    ['Shop & log', 'B opens the tackle shop, L the catch log. Coins buy real advantages.'],
    ['The day', 'Five minutes dawn to dusk. Score is coins earned plus weight landed.'],
  ];
  rows.forEach(([head, body], i) => {
    const y = 178 + i * 42;
    text(ctx, head, 348, y, 17, GOLD, 'left', '700');
    text(ctx, body, 520, y, 15.5, INK);
  });
  button(ctx, targets, 'close', 540, 566, 200, 46, 'Back to the water', { hot: true });
}

export function drawShop(ctx, s, targets) {
  ctx.fillStyle = 'rgba(10,18,34,0.45)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 190, 70, 900, 580, "Marlowe's Tackle & Lanterns");
  coinIcon(ctx, 968, 104, 12);
  text(ctx, `${s.coins}`, 990, 105, 22, '#ffe1a0', 'left', '700');
  GEAR.forEach((gear, row) => {
    const y = 150 + row * 112;
    const owned = s.owned[gear.id];
    text(ctx, gear.name, 238, y + 16, 21, GOLD, 'left', '700');
    gear.tiers.forEach((tier, i) => {
      const x = 238 + i * 206;
      const isOwned = i <= owned, isNext = i === owned + 1;
      ctx.fillStyle = isOwned ? 'rgba(63,109,92,0.85)' : isNext ? 'rgba(46,93,107,0.9)' : 'rgba(40,52,70,0.75)';
      roundRect(ctx, x, y + 34, 192, 66, 10); ctx.fill();
      ctx.strokeStyle = i === owned ? '#7fc97f' : isNext ? GOLD : 'rgba(247,236,210,0.22)';
      ctx.lineWidth = i === owned || isNext ? 2.2 : 1.1;
      roundRect(ctx, x, y + 34, 192, 66, 10); ctx.stroke();
      text(ctx, tier.name, x + 96, y + 52, 15.5, INK, 'center', '700');
      text(ctx, i === owned ? '● equipped' : isOwned ? 'owned' : `${tier.price} coins`, x + 96, y + 74, 14,
        i === owned ? '#9fe8a8' : isNext ? '#ffe1a0' : '#9fb4c0', 'center', '700');
      if (isNext) targets.push({ id: `buy:${gear.id}`, x, y: y + 34, w: 192, h: 66 });
    });
    const next = gear.tiers[owned + 1];
    text(ctx, next ? `Next: ${next.note}` : 'The finest on the wharf.', 238, y + 112 - 4, 13.5, '#a9bfca');
  });
  button(ctx, targets, 'close', 540, 586, 200, 46, 'Back to fishing', { hot: true });
}

export function drawLog(ctx, s, targets, time) {
  ctx.fillStyle = 'rgba(10,18,34,0.45)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 150, 62, 980, 596, `Catch Log — ${Object.keys(s.log).length} of ${SPECIES.length} species`);
  SPECIES.forEach((fish, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 186 + col * 238, y = 140 + row * 146;
    const entry = s.log[fish.id];
    ctx.fillStyle = entry ? 'rgba(32,58,84,0.9)' : 'rgba(30,40,56,0.8)';
    roundRect(ctx, x, y, 222, 132, 12); ctx.fill();
    ctx.strokeStyle = entry ? RARITY_COLOURS[fish.rarity] : 'rgba(247,236,210,0.18)';
    ctx.lineWidth = entry ? 2 : 1.1; roundRect(ctx, x, y, 222, 132, 12); ctx.stroke();
    drawFish(ctx, fish, x + 111, y + 44, 132, 0, entry ? { time, phase: i } : { shadow: true, alpha: 0.5 });
    text(ctx, entry ? fish.name : '???', x + 111, y + 84, 16.5, entry ? INK : '#7d8b96', 'center', '700');
    text(ctx, RARITY_NAMES[fish.rarity], x + 111, y + 104, 13.5, RARITY_COLOURS[fish.rarity], 'center', '700');
    text(ctx, entry ? `×${entry.count} · best ${entry.best.toFixed(2)} kg` : 'not yet landed', x + 111, y + 121, 13, '#a9bfca', 'center');
  });
  text(ctx, `Day total: ${s.catches} fish · ${s.totalKg.toFixed(1)} kg · ${s.coinsEarned} coins earned`, 640, 596, 17, '#ffe1a0', 'center', '700');
  button(ctx, targets, 'close', 1010, 596, 96, 42, 'Close', { size: 16 });
}

export function drawCatchCard(ctx, s, time) {
  const c = s.lastCatch;
  if (!c) return;
  const rise = clamp(s.catchCardAge / 0.45, 0, 1);
  const y = 470 - rise * 26;
  ctx.save();
  ctx.globalAlpha = clamp(s.catchCardAge / 0.3, 0, 1);
  panel(ctx, 430, y, 420, 196);
  text(ctx, c.isNew ? 'NEW SPECIES!' : c.trophy ? 'A WHOPPER!' : 'LANDED!', 640, y + 30, 24, GOLD, 'center', '700');
  drawFish(ctx, c.species, 640, y + 82, 190, -0.06, { time, wagSpeed: 11 });
  text(ctx, c.species.name, 640, y + 128, 24, INK, 'center', '700');
  const stars = '★'.repeat(c.species.rarity) + '☆'.repeat(5 - c.species.rarity);
  text(ctx, `${stars}  ${RARITY_NAMES[c.species.rarity]}`, 640, y + 152, 16, RARITY_COLOURS[c.species.rarity], 'center', '700');
  text(ctx, `${c.kg.toFixed(2)} kg   ·   +${c.coins} coins   ·   catch #${s.catches}`, 640, y + 176, 17, '#ffe1a0', 'center', '700');
  ctx.restore();
}

export function drawResults(ctx, s, targets, time) {
  ctx.fillStyle = 'rgba(8,12,28,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 340, 78, 600, 564, 'Dusk on the Duskwater');
  const medal = s.score >= 1600 ? 'Lanternkeeper of the Wharf' : s.score >= 1000 ? 'Master of the Ember Channel'
    : s.score >= 600 ? 'Wharf Regular' : s.score >= 300 ? 'Promising Angler' : 'Dawn Apprentice';
  text(ctx, medal, 640, 168, 27, GOLD, 'center', '700');
  const rows = [
    ['Fish landed', `${s.catches}`],
    ['Total weight', `${s.totalKg.toFixed(1)} kg`],
    ['Heaviest fish', s.bestName ? `${s.bestName} · ${s.bestKg.toFixed(2)} kg` : '—'],
    ['Species logged', `${s.speciesSeen} of ${SPECIES.length}`],
    ['Coins earned', `${s.coinsEarned}`],
    ['Perfect strikes', `${s.perfectStrikes}`],
    ['Quests completed', `${s.questsDone}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 216 + i * 38;
    text(ctx, k, 430, y, 18, '#c8d4dc');
    text(ctx, v, 850, y, 18, INK, 'right', '700');
  });
  ctx.strokeStyle = 'rgba(242,182,60,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(420, 492); ctx.lineTo(860, 492); ctx.stroke();
  text(ctx, 'DAY SCORE', 430, 522, 20, GOLD, 'left', '700');
  text(ctx, `${s.score}`, 850, 522, 34, '#ffe1a0', 'right', '700');
  if (s.bestCatch) drawFish(ctx, s.bestCatch, 640, 468, 150, 0, { time });
  button(ctx, targets, 'restart', 500, 562, 280, 54, 'Fish another day', { hot: true, size: 20 });
}
