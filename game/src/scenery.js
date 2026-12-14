// scenery.js — the Duskwater itself: a day that runs dawn to dusk, layered hills,
// the lantern wharf, animated water, reeds and weather. All painted, no image files.

import { clamp, lerp } from './random.js';

export const VIEW = { w: 1280, h: 720, waterY: 438, deckY: 492, anglerX: 216 };

// Sky stops across the day: [fraction, top, horizon, sun tint]
const SKY = [
  [0.0, '#5d6fa8', '#f6b98a', '#ffd9a0'],
  [0.18, '#6fa8cf', '#cfe3d8', '#fff0c0'],
  [0.45, '#4f97c9', '#bfe0ea', '#fff6d8'],
  [0.72, '#5d84b8', '#f2c184', '#ffcf8a'],
  [0.9, '#4a4a7d', '#e8836b', '#ffab6b'],
  [1.0, '#2c2c52', '#9a5a74', '#ff9a6b'],
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
export function mixColour(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}
export function skyAt(day) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [f0, top0, hor0, sun0] = SKY[i], [f1, top1, hor1, sun1] = SKY[i + 1];
    if (day <= f1) {
      const t = clamp((day - f0) / (f1 - f0), 0, 1);
      return { top: mixColour(top0, top1, t), horizon: mixColour(hor0, hor1, t), sun: mixColour(sun0, sun1, t) };
    }
  }
  const last = SKY[SKY.length - 1];
  return { top: last[1], horizon: last[2], sun: last[3] };
}

export function drawSky(ctx, day, time, weather) {
  const sky = skyAt(day);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, sky.top); grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.waterY + 2);

  // Sun arcs from the left hills to the right; at dusk a crescent moon takes over.
  const sunX = lerp(150, 1130, day);
  const sunY = VIEW.waterY - 60 - Math.sin(day * Math.PI) * 285;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,225,160,0.85)'); glow.addColorStop(1, 'rgba(255,225,160,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sunX, sunY, 190, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sky.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  if (day > 0.78) {
    const a = clamp((day - 0.78) / 0.18, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.arc(1152, 92, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top; ctx.beginPath(); ctx.arc(1164, 84, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % VIEW.w, sy = (i * 97) % 250;
      ctx.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(time * 1.4 + i)));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.restore();
  }

  // Drifting clouds, darker when rain is coming.
  ctx.save();
  const cloudTint = weather === 'rain' ? 'rgba(90,100,120,0.75)' : 'rgba(255,252,246,0.82)';
  ctx.fillStyle = cloudTint;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + time * (6 + i * 2)) % (VIEW.w + 320)) - 160;
    const cy = 52 + (i % 3) * 46 + Math.sin(time * 0.2 + i) * 4;
    const s = 0.75 + (i % 3) * 0.3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 5, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 7, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return { sunX, sunY };
}

function ridge(ctx, baseY, amp, colour, seed, time) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.moveTo(0, VIEW.waterY + 2);
  for (let x = 0; x <= VIEW.w; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.013 + seed * 2) * amp * 0.28;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, VIEW.waterY + 2); ctx.closePath(); ctx.fill();
}

export function drawHillsAndShore(ctx, day, time) {
  const dusk = clamp((day - 0.6) / 0.4, 0, 1);
  ridge(ctx, 392, 150, mixColour('#7d9db8', '#3d4470', dusk), 1.7, time);
  ridge(ctx, 424, 104, mixColour('#4f7d6e', '#2c3a58', dusk), 4.2, time);
  // Pine silhouettes along the far shore.
  ctx.fillStyle = mixColour('#33584c', '#1d2a44', dusk);
  for (let i = 0; i < 30; i++) {
    const x = 24 + i * 43 + ((i * 29) % 17);
    const h = 34 + ((i * 41) % 30);
    const y = VIEW.waterY - 4 - Math.abs(Math.sin(x * 0.013 + 8.4)) * 22;
    ctx.beginPath();
    ctx.moveTo(x, y - h); ctx.lineTo(x - h * 0.24, y); ctx.lineTo(x + h * 0.24, y); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, y - 4, 4, 7);
  }
  // A distant lighthouse on the right point, lamp lit as the light fails.
  const lx = 1188, ly = VIEW.waterY - 96;
  ctx.fillStyle = mixColour('#e8e2d4', '#8a8aa8', dusk);
  ctx.beginPath(); ctx.moveTo(lx - 13, VIEW.waterY); ctx.lineTo(lx - 8, ly); ctx.lineTo(lx + 8, ly); ctx.lineTo(lx + 13, VIEW.waterY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c4553f';
  ctx.fillRect(lx - 10.5, ly + 26, 21, 13); ctx.fillRect(lx - 12, ly + 58, 24, 13);
  ctx.fillStyle = '#333c4c'; ctx.fillRect(lx - 9, ly - 14, 18, 14);
  ctx.beginPath(); ctx.moveTo(lx - 12, ly - 14); ctx.lineTo(lx, ly - 27); ctx.lineTo(lx + 12, ly - 14); ctx.closePath(); ctx.fill();
  if (day > 0.55) {
    const sweep = 0.5 + 0.5 * Math.sin(time * 0.7);
    const beam = ctx.createLinearGradient(lx, ly - 7, lx - 330, ly + 40);
    beam.addColorStop(0, `rgba(255,230,160,${0.34 * dusk})`); beam.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(lx, ly - 7);
    ctx.lineTo(lx - 330, ly - 6 + sweep * 56); ctx.lineTo(lx - 330, ly + 34 + sweep * 56);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(lx, ly - 7, 5, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawWater(ctx, day, time, spot, weather) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  grad.addColorStop(0, spot.water[0]); grad.addColorStop(1, spot.water[1]);
  ctx.fillStyle = grad; ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);
  const dusk = clamp((day - 0.6) / 0.4, 0, 1);
  ctx.fillStyle = `rgba(20,30,70,${dusk * 0.34})`;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);

  // Sun glitter path.
  const sunX = lerp(150, 1130, day);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const row = i / 90;
    const y = VIEW.waterY + 6 + row * (VIEW.h - VIEW.waterY - 16);
    const spread = 26 + row * 190;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(time * 2 + i) * 7;
    const w = 8 + row * 44 * (0.5 + 0.5 * Math.sin(time * 3 + i * 1.7));
    ctx.fillStyle = `rgba(255,${205 - Math.floor(dusk * 70)},130,${0.16 * (1 - row * 0.55)})`;
    ctx.beginPath(); ctx.ellipse(x, y, w, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Layered wave strokes.
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = VIEW.waterY + 14 + row * 31;
    ctx.strokeStyle = `rgba(255,255,255,${0.13 - row * 0.008})`;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 26) {
      const yy = y + Math.sin(x * 0.018 + time * (1.1 + row * 0.12) + row * 1.7) * 2.6;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(220,235,250,0.5)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 70; i++) {
      const x = (i * 89 + time * 620) % (VIEW.w + 80) - 40;
      const y = (i * 67 + time * 880) % VIEW.h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 197) % VIEW.w, y = VIEW.waterY + 20 + ((i * 83) % 240);
      const r = 3 + ((time * 22 + i * 7) % 13);
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

export function drawReedsAndPads(ctx, time, spotId) {
  // Foreground reeds at both edges frame the scene; shallows get lily pads.
  ctx.strokeStyle = '#2e5d43'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const left = i < 13;
    const x = left ? 8 + i * 9 : VIEW.w - 8 - (i - 13) * 9;
    const h = 92 + ((i * 37) % 66);
    const sway = Math.sin(time * 1.2 + i * 0.8) * 6;
    ctx.beginPath(); ctx.moveTo(x, VIEW.h);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.h - h * 0.6, x + sway, VIEW.h - h); ctx.stroke();
    if (i % 4 === 0) { ctx.fillStyle = '#6b4a2f'; ctx.beginPath(); ctx.ellipse(x + sway, VIEW.h - h - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2); ctx.fill(); }
  }
  if (spotId === 'reeds') {
    for (let i = 0; i < 9; i++) {
      const x = 420 + i * 92 + ((i * 53) % 30), y = 560 + ((i * 71) % 110);
      ctx.fillStyle = i % 2 ? '#3d7d4e' : '#4c9159';
      ctx.beginPath(); ctx.ellipse(x, y, 30, 10, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(x, y); ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#f2a7c3';
        for (let p = 0; p < 5; p++) { ctx.beginPath(); ctx.ellipse(x + Math.cos(p * 1.26) * 6, y - 5 + Math.sin(p * 1.26) * 3, 5.5, 3.4, p, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#ffd76b'; ctx.beginPath(); ctx.arc(x, y - 5, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (spotId === 'channel') {
    // Channel markers bobbing in the deep water.
    for (const mx of [760, 1010]) {
      const bob = Math.sin(time * 1.6 + mx) * 4;
      ctx.fillStyle = '#c4553f';
      ctx.beginPath(); ctx.moveTo(mx - 15, 512 + bob); ctx.lineTo(mx + 15, 512 + bob); ctx.lineTo(mx + 8, 492 + bob); ctx.lineTo(mx - 8, 492 + bob); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2e7d0'; ctx.fillRect(mx - 11, 501 + bob, 22, 5);
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(mx, 516 + bob, 30 + Math.sin(time * 2 + mx) * 5, 6, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

export function drawWharf(ctx, day, time, lanternTier) {
  const deckY = VIEW.deckY;
  // Posts going into the water, with ripple rings.
  ctx.fillStyle = '#5a4030';
  for (const px of [46, 150, 262, 352]) {
    ctx.fillRect(px, deckY, 17, 190);
    ctx.fillStyle = 'rgba(40,26,18,0.5)'; ctx.fillRect(px + 11, deckY, 6, 190); ctx.fillStyle = '#5a4030';
    ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(px + 8, deckY + 118 + Math.sin(time * 1.8 + px) * 2, 26, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Deck planks with grain and a worn edge.
  const plank = ctx.createLinearGradient(0, deckY - 16, 0, deckY + 14);
  plank.addColorStop(0, '#9a7350'); plank.addColorStop(1, '#6e4f36');
  ctx.fillStyle = plank; ctx.fillRect(0, deckY - 16, 392, 30);
  ctx.strokeStyle = 'rgba(60,38,22,0.55)'; ctx.lineWidth = 2;
  for (let x = 34; x < 392; x += 42) { ctx.beginPath(); ctx.moveTo(x, deckY - 16); ctx.lineTo(x - 5, deckY + 14); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, deckY - 16); ctx.lineTo(392, deckY - 16); ctx.stroke();
  ctx.fillStyle = '#54382a'; ctx.fillRect(0, deckY + 14, 392, 8);

  // Tackle box, bucket and a coiled rope: the day's clutter.
  ctx.fillStyle = '#3f6d5c'; roundRect(ctx, 66, deckY - 48, 64, 34, 5); ctx.fill();
  ctx.fillStyle = '#2f5547'; roundRect(ctx, 66, deckY - 56, 64, 13, 5); ctx.fill();
  ctx.strokeStyle = '#203c32'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(98, deckY - 56, 17, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#8a97a3';
  ctx.beginPath(); ctx.moveTo(300, deckY - 40); ctx.lineTo(338, deckY - 40); ctx.lineTo(333, deckY - 14); ctx.lineTo(305, deckY - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d7d8c'; ctx.beginPath(); ctx.ellipse(319, deckY - 40, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(160, deckY - 20, 25, 8, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(160, deckY - 24, 17, 6, 0, 0, Math.PI * 2); ctx.stroke();

  // Lantern posts: they kindle as dusk comes on (earlier with a better lantern).
  const lit = clamp((day - (0.52 - lanternTier * 0.09)) / 0.2, 0, 1);
  for (const lx of [38, 366]) {
    ctx.fillStyle = '#4a3428'; ctx.fillRect(lx - 4, deckY - 128, 8, 114);
    ctx.fillRect(lx - 4, deckY - 132, 30, 7);
    const hx = lx + 24, hy = deckY - 108;
    ctx.strokeStyle = '#33241b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(hx, deckY - 125); ctx.lineTo(hx, hy - 14); ctx.stroke();
    if (lit > 0.02) {
      const glow = ctx.createRadialGradient(hx, hy, 2, hx, hy, 86);
      glow.addColorStop(0, `rgba(255,196,96,${0.55 * lit})`); glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(hx, hy, 86, 0, Math.PI * 2); ctx.fill();
      // Lantern reflection shimmering on the water.
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = `rgba(255,190,100,${0.13 * lit * (1 - i / 12)})`;
        ctx.beginPath();
        ctx.ellipse(hx + Math.sin(time * 2.4 + i * 1.9) * (4 + i), deckY + 42 + i * 13, 9 + i * 2.4, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#2c2c34'; roundRect(ctx, hx - 11, hy - 15, 22, 30, 4); ctx.fill();
    ctx.fillStyle = lit > 0.05 ? '#ffd98a' : '#9db4bd';
    roundRect(ctx, hx - 7, hy - 10, 14, 20, 3); ctx.fill();
    if (lit > 0.05) { ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.ellipse(hx, hy + 1, 3.6, 6.5 + Math.sin(time * 9 + lx) * 0.8, 0, 0, Math.PI * 2); ctx.fill(); }
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
