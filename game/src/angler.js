// angler.js — Wren, the wharf angler, and her bending rod. The rod's curve is the
// tension readout you can feel: it bows deeper as the line loads up.

import { VIEW } from './scenery.js';
import { clamp } from './random.js';

// pose: { lean, armAngle, rodBend (0..1), crouch, celebrate, time }
// Returns the rod tip position so the line can be strung from it.
export function drawAngler(ctx, pose) {
  const x = VIEW.anglerX, deck = VIEW.deckY - 16;
  const bob = Math.sin(pose.time * 1.7) * 1.6;
  const crouch = (pose.crouch || 0) * 12;
  const hipY = deck - 62 + crouch + bob * 0.4;
  const shoulderX = x + (pose.lean || 0) * 22;
  const shoulderY = hipY - 52;
  ctx.save(); ctx.lineCap = 'round';

  // Soft shadow on the deck.
  ctx.fillStyle = 'rgba(30,20,12,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 8, deck + 3, 44, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Legs in waders and boots, braced when a fish pulls.
  const brace = clamp(pose.rodBend || 0, 0, 1) * 16;
  ctx.strokeStyle = '#40586b'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 20 - brace * 0.4, deck - 24); ctx.lineTo(x - 24 - brace * 0.4, deck - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 26 + brace, deck - 26); ctx.lineTo(x + 34 + brace, deck - 2); ctx.stroke();
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(x - 38 - brace * 0.4, deck - 9, 27, 9);
  ctx.fillRect(x + 24 + brace, deck - 9, 29, 9);

  // Mustard oilskin jacket with a darker storm flap.
  const jacket = ctx.createLinearGradient(shoulderX - 22, shoulderY, shoulderX + 24, hipY + 16);
  jacket.addColorStop(0, '#e8a83c'); jacket.addColorStop(1, '#c47f24');
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 21, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 12, shoulderX + 22, shoulderY + 4);
  ctx.lineTo(x + 20, hipY + 20); ctx.quadraticCurveTo(x, hipY + 30, x - 20, hipY + 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,70,15,0.45)';
  ctx.fillRect(shoulderX - 3, shoulderY + 2, 7, hipY - shoulderY + 16);
  ctx.fillStyle = '#7a4d14';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(shoulderX + 0.5, shoulderY + 16 + i * 17, 2.6, 0, Math.PI * 2); ctx.fill(); }

  // Head, hair bun and a wide sou'wester hat.
  const headX = shoulderX + 4, headY = shoulderY - 26 + bob * 0.5;
  ctx.fillStyle = '#e8b58c'; ctx.beginPath(); ctx.arc(headX, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a26'; ctx.beginPath(); ctx.arc(headX - 14, headY - 8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d98e2b';
  ctx.beginPath(); ctx.ellipse(headX + 2, headY - 11, 27, 7.5, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 12, 16, Math.PI, 0); ctx.quadraticCurveTo(headX + 16, headY - 4, headX - 16, headY - 4); ctx.fill();
  ctx.fillStyle = '#8a5a1a'; ctx.fillRect(headX - 16, headY - 15, 32, 5);
  // Face: eye, cheek, and a grin that widens with a catch.
  ctx.fillStyle = '#2c2118'; ctx.beginPath(); ctx.arc(headX + 9, headY + 1, 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(232,130,110,0.55)'; ctx.beginPath(); ctx.arc(headX + 13, headY + 7, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4a30'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (pose.celebrate) ctx.arc(headX + 7, headY + 6, 6.5, 0.15, Math.PI * 0.75);
  else ctx.arc(headX + 8, headY + 5, 4.5, 0.3, Math.PI * 0.6);
  ctx.stroke();

  // Arms to the rod grip; the far arm cranks the reel when reeling.
  const gripX = shoulderX + 42, gripY = shoulderY + 30 - (pose.armLift || 0) * 26;
  ctx.strokeStyle = '#d99a30'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(shoulderX + 12, shoulderY + 12);
  ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 30, gripX, gripY); ctx.stroke();
  const crank = pose.reeling ? pose.time * 14 : 0.7;
  const reelX = gripX + 6 + Math.cos(crank) * (pose.reeling ? 11 : 4);
  const reelY = gripY + 15 + Math.sin(crank) * (pose.reeling ? 11 : 4);
  ctx.strokeStyle = '#c98a28'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(shoulderX + 4, shoulderY + 16);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 44, reelX, reelY); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(reelX, reelY, 6.5, 0, Math.PI * 2); ctx.fill();

  // The rod: cork handle, reel, then a blank that bends under load.
  const bend = clamp(pose.rodBend || 0, 0, 1);
  const rodAngle = pose.rodAngle ?? -0.62; // radians, up-right at rest
  const buttX = gripX - Math.cos(rodAngle) * 34, buttY = gripY - Math.sin(rodAngle) * 34;
  ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(buttX, buttY); ctx.lineTo(gripX + Math.cos(rodAngle) * 16, gripY + Math.sin(rodAngle) * 16); ctx.stroke();
  ctx.fillStyle = '#3c4654'; ctx.beginPath(); ctx.arc(gripX + 4, gripY + 13, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d4dc'; ctx.beginPath(); ctx.arc(gripX + 4, gripY + 13, 5.5, 0, Math.PI * 2); ctx.fill();

  const rodLen = 300;
  const baseX = gripX + Math.cos(rodAngle) * 14, baseY = gripY + Math.sin(rodAngle) * 14;
  // Bend pulls the tip down and toward the fish; sample the curve for guides.
  const tipAngle = rodAngle + bend * 0.74;
  const tipX = baseX + Math.cos(tipAngle) * rodLen * (1 - bend * 0.16);
  const tipY = baseY + Math.sin(tipAngle) * rodLen * (1 - bend * 0.16);
  const ctrlX = baseX + Math.cos(rodAngle + bend * 0.25) * rodLen * 0.58;
  const ctrlY = baseY + Math.sin(rodAngle + bend * 0.25) * rodLen * 0.58;
  ctx.strokeStyle = pose.rodColour || '#2e5d6b';
  ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(baseX, baseY); ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(baseX, baseY - 2); ctx.quadraticCurveTo(ctrlX, ctrlY - 2, tipX, tipY - 1); ctx.stroke();
  ctx.fillStyle = '#d8dee2';
  for (const t of [0.32, 0.55, 0.76, 0.92]) {
    const gx = (1 - t) * (1 - t) * baseX + 2 * (1 - t) * t * ctrlX + t * t * tipX;
    const gy = (1 - t) * (1 - t) * baseY + 2 * (1 - t) * t * ctrlY + t * t * tipY;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 3.4 - t * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return { tipX, tipY, gripX, gripY };
}
