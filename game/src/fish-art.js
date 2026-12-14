// fish-art.js — procedural fish portraits. Each species is drawn from its catalogue
// colours and pattern, so a pike looks long, a bream deep-bodied, and Old Lanternjaw glows.

export function drawFish(ctx, species, x, y, length, angle = 0, opts = {}) {
  const flip = opts.flip ? -1 : 1;
  const depth = length * 0.34 * species.shape;
  const wag = Math.sin((opts.time || 0) * (opts.wagSpeed || 7) + (opts.phase || 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  if (opts.shadow) { ctx.globalAlpha = opts.alpha ?? 0.35; }
  const body = opts.shadow ? '#0d2c40' : species.body;
  const belly = opts.shadow ? '#0d2c40' : species.belly;
  const fin = opts.shadow ? '#0d2c40' : species.fin;

  // Tail fin, wagging with the swim cycle.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.42, 0);
  ctx.quadraticCurveTo(-length * 0.62, -depth * 0.85 + wag * depth * 0.22, -length * 0.66, -depth * 0.72 + wag * depth * 0.3);
  ctx.quadraticCurveTo(-length * 0.56, wag * depth * 0.18, -length * 0.66, depth * 0.72 + wag * depth * 0.3);
  ctx.quadraticCurveTo(-length * 0.62, depth * 0.85 + wag * depth * 0.22, -length * 0.42, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-length * 0.22, -depth * 0.42);
  ctx.quadraticCurveTo(length * 0.02, -depth * 0.95, length * 0.24, -depth * 0.4);
  ctx.quadraticCurveTo(0, -depth * 0.28, -length * 0.22, -depth * 0.42);
  ctx.fill();

  // Body: a tapered lens, nose to the right.
  const grad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.55, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-length * 0.46, 0);
  ctx.bezierCurveTo(-length * 0.28, -depth * 0.58, length * 0.18, -depth * 0.6, length * 0.46, -depth * 0.1);
  ctx.quadraticCurveTo(length * 0.52, 0, length * 0.46, depth * 0.12);
  ctx.bezierCurveTo(length * 0.18, depth * 0.6, -length * 0.28, depth * 0.58, -length * 0.46, 0);
  ctx.fill();

  if (!opts.shadow) drawPattern(ctx, species, length, depth);

  // Pectoral fin, gill curve, eye and mouth.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(length * 0.12, depth * 0.14);
  ctx.quadraticCurveTo(-length * 0.02, depth * 0.52, -length * 0.14, depth * 0.46);
  ctx.quadraticCurveTo(-length * 0.02, depth * 0.16, length * 0.12, depth * 0.14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,35,45,0.35)'; ctx.lineWidth = Math.max(1, length * 0.012);
  ctx.beginPath(); ctx.arc(length * 0.24, 0, depth * 0.42, -1.1, 1.1); ctx.stroke();
  if (!opts.shadow) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(length * 0.36, -depth * 0.14, length * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14232e'; ctx.beginPath(); ctx.arc(length * 0.375, -depth * 0.14, length * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(length * 0.385, -depth * 0.19, length * 0.01, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,35,45,0.55)'; ctx.lineWidth = Math.max(1, length * 0.014);
    ctx.beginPath(); ctx.arc(length * 0.47, depth * 0.06, length * 0.05, 0.4, 2.2); ctx.stroke();
  }
  ctx.restore();
}

function drawPattern(ctx, species, length, depth) {
  ctx.save();
  // Clip markings to the body silhouette.
  ctx.beginPath();
  ctx.moveTo(-length * 0.46, 0);
  ctx.bezierCurveTo(-length * 0.28, -depth * 0.58, length * 0.18, -depth * 0.6, length * 0.46, -depth * 0.1);
  ctx.quadraticCurveTo(length * 0.52, 0, length * 0.46, depth * 0.12);
  ctx.bezierCurveTo(length * 0.18, depth * 0.6, -length * 0.28, depth * 0.58, -length * 0.46, 0);
  ctx.clip();
  const p = species.pattern;
  if (p === 'bars' || p === 'stripe') {
    ctx.fillStyle = 'rgba(70,45,15,0.4)';
    const n = p === 'bars' ? 5 : 1;
    for (let i = 0; i < n; i++) {
      const bx = -length * 0.3 + i * length * 0.16;
      ctx.beginPath(); ctx.ellipse(bx, 0, length * 0.035, depth * 0.55, 0.25, 0, Math.PI * 2); ctx.fill();
    }
    if (p === 'stripe') { ctx.fillStyle = 'rgba(255,240,200,0.55)'; ctx.fillRect(-length * 0.46, -depth * 0.06, length * 0.92, depth * 0.1); }
  } else if (p === 'spots' || p === 'mottle' || p === 'moons') {
    ctx.fillStyle = p === 'moons' ? 'rgba(245,220,150,0.85)' : 'rgba(35,50,35,0.5)';
    for (let i = 0; i < 16; i++) {
      const sx = -length * 0.4 + ((i * 37) % 80) / 100 * length;
      const sy = -depth * 0.38 + ((i * 53) % 70) / 100 * depth;
      ctx.beginPath(); ctx.arc(sx, sy, length * (p === 'moons' ? 0.035 : 0.022), 0, Math.PI * 2); ctx.fill();
    }
  } else if (p === 'scales' || p === 'plates' || p === 'shine') {
    ctx.strokeStyle = p === 'shine' ? 'rgba(255,255,255,0.7)' : 'rgba(90,60,10,0.35)';
    ctx.lineWidth = Math.max(1, length * 0.008);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 9; col++) {
      ctx.beginPath();
      ctx.arc(-length * 0.38 + col * length * 0.1 + (row % 2) * length * 0.05, -depth * 0.3 + row * depth * 0.2, length * 0.055, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  } else if (p === 'patches') {
    ctx.fillStyle = '#e07840';
    [[-0.25, -0.18, 0.16], [0.08, 0.14, 0.2], [0.3, -0.22, 0.12]].forEach(([fx, fy, fr]) => {
      ctx.beginPath(); ctx.ellipse(fx * length, fy * depth, fr * length, fr * depth * 1.4, 0.5, 0, Math.PI * 2); ctx.fill();
    });
  } else if (p === 'whiskers') {
    ctx.strokeStyle = 'rgba(230,235,240,0.85)'; ctx.lineWidth = Math.max(1.2, length * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(length * 0.44, depth * 0.08 * s);
      ctx.quadraticCurveTo(length * 0.62, depth * 0.3 * s, length * 0.7, depth * 0.18 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(length * 0.42, depth * 0.16 * s);
      ctx.quadraticCurveTo(length * 0.56, depth * 0.44 * s, length * 0.64, depth * 0.4 * s); ctx.stroke();
    }
  } else if (p === 'lantern') {
    // Old Lanternjaw carries his own lamp: a glowing lure on a stalk.
    ctx.strokeStyle = '#22303c'; ctx.lineWidth = Math.max(1.5, length * 0.016);
    ctx.beginPath(); ctx.moveTo(length * 0.3, -depth * 0.45);
    ctx.quadraticCurveTo(length * 0.55, -depth * 1.05, length * 0.72, -depth * 0.72); ctx.stroke();
    const glow = ctx.createRadialGradient(length * 0.72, -depth * 0.66, 1, length * 0.72, -depth * 0.66, length * 0.2);
    glow.addColorStop(0, 'rgba(255,214,120,0.95)'); glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(length * 0.72, -depth * 0.66, length * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.beginPath(); ctx.arc(length * 0.72, -depth * 0.66, length * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(240,245,245,0.9)';
    for (let i = 0; i < 6; i++) { // needle teeth
      const tx = length * (0.34 + i * 0.025);
      ctx.beginPath(); ctx.moveTo(tx, depth * 0.1); ctx.lineTo(tx + length * 0.012, depth * 0.1); ctx.lineTo(tx + length * 0.006, depth * 0.24); ctx.fill();
    }
  }
  ctx.restore();
}
