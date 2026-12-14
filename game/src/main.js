// main.js — Duskwharf Angler: one five-minute day on the lantern wharf.
// Cast with a charged throw, read nibble from bite, then play the tension gauge
// against a surging fish. Coins buy gear; the log and quests give the day its shape.

import { createRng, clamp, lerp } from './random.js';
import { SPOTS, SPECIES, rollCatch } from './species.js';
import { SoundBank } from './audio.js';
import { VIEW, drawSky, drawHillsAndShore, drawWater, drawReedsAndPads, drawWharf, roundRect } from './scenery.js';
import { drawAngler } from './angler.js';
import { drawFish } from './fish-art.js';
import { GEAR, gearStats, freshQuests } from './tackle-shop.js';
import { drawHud, drawTitle, drawHelp, drawShop, drawLog, drawCatchCard, drawResults, text, coinIcon, GOLD, INK } from './ui.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const DAY_SECONDS = 300;

const sound = new SoundBank();
let rng = createRng(Number(params.get('seed')) || (Date.now() % 2147483647));

const S = {
  screen: 'title', returnTo: 'play', phase: 'ready',
  time: 0, day: 0.04, dayLeft: DAY_SECONDS, weather: 'clear', weatherTimer: 50, wind: 0.2,
  spotId: 'wharf', coins: 40, catches: 0, totalKg: 0, bestKg: 0, bestName: '', bestCatch: null,
  coinsEarned: 0, perfectStrikes: 0, rareCatches: 0, duskCatches: 0, questsDone: 0,
  owned: { rod: 0, line: 0, lure: 0, lantern: 0 },
  log: {}, quests: [], doneQuestIds: [], lastCatch: null, catchCardAge: 99,
  aimAngle: 0.72, power: 0, powerDir: 1, charging: false,
  bobber: null, flight: null, biteTimer: 0, nibbleTimer: 0, biteWindow: 0, biteAge: 0,
  hooked: null, fight: null, message: '', messageAge: 99, banner: '', bannerAge: 99,
  particles: [], ripples: [], floaters: [], ambient: [], birds: [], targets: [],
  mouse: { x: 640, y: 360, down: false }, keys: {}, reelHeld: false, birdTimer: 6, chirpTimer: 4,
};

function spot() { return SPOTS.find((s) => s.id === S.spotId); }
function stats() { return gearStats(S.owned); }
function speciesSeen() { return Object.keys(S.log).length; }
function score() {
  return S.coinsEarned + Math.round(S.totalKg * 25) + speciesSeen() * 40 + S.perfectStrikes * 15 + S.questsDone * 30;
}
function clockLabel() {
  const mins = 360 + S.day * 780; // 06:00 dawn to 19:00 dusk
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(Math.floor(mins % 60)).padStart(2, '0')}`;
}
function windLabel() {
  const a = Math.abs(S.wind);
  if (a < 0.18) return 'wind calm';
  return `wind ${S.wind > 0 ? '→' : '←'} ${a < 0.45 ? 'light' : a < 0.75 ? 'fresh' : 'strong'}`;
}

function say(message, banner = '') {
  S.message = message; S.messageAge = 0;
  if (banner) { S.banner = banner; S.bannerAge = 0; }
}

function resetDay(seed) {
  rng = createRng(seed || (Date.now() % 2147483647));
  Object.assign(S, {
    screen: 'play', phase: 'ready', day: 0.03, dayLeft: DAY_SECONDS, weather: 'clear',
    weatherTimer: 55, wind: rng.range(-0.4, 0.4), spotId: 'wharf', coins: 40, catches: 0,
    totalKg: 0, bestKg: 0, bestName: '', bestCatch: null, coinsEarned: 0, perfectStrikes: 0,
    rareCatches: 0, duskCatches: 0, questsDone: 0, owned: { rod: 0, line: 0, lure: 0, lantern: 0 },
    log: {}, doneQuestIds: [], lastCatch: null, bobber: null, flight: null, hooked: null, fight: null,
    duskAnnounced: false, messageAge: 0, bannerAge: 0, catchCardAge: 99, reelHeld: false,
    particles: [], ripples: [], floaters: [], charging: false, power: 0,
  });
  S.quests = freshQuests(rng, S.doneQuestIds);
  seedAmbient();
  say('Dawn on the Duskwater. Hold SPACE to charge your first cast.', 'DAWN — THE WHARF IS YOURS');
}

function seedAmbient() {
  S.ambient = [];
  for (let i = 0; i < 8; i++) {
    S.ambient.push({
      species: rng.pick(SPECIES), x: rng.range(430, 1220), y: rng.range(500, 665),
      dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(14, 34), len: rng.range(52, 104), phase: rng.range(0, 6),
    });
  }
}
seedAmbient();
S.quests = freshQuests(rng, []);

// ------------------------------------------------------------------ particles
function splash(x, y, count = 22, colour = '#dff2fa') {
  for (let i = 0; i < count; i++) {
    S.particles.push({
      x, y, vx: rng.range(-95, 95), vy: rng.range(-215, -45), g: 620,
      life: rng.range(0.35, 0.8), age: 0, r: rng.range(1.6, 4.2), colour,
    });
  }
  S.ripples.push({ x, y: y + 4, r: 8, age: 0, max: 64 });
}
function sparkle(x, y, count = 16, colour = '#ffd76b') {
  for (let i = 0; i < count; i++) {
    S.particles.push({
      x: x + rng.range(-40, 40), y: y + rng.range(-24, 24), vx: rng.range(-26, 26),
      vy: rng.range(-58, -12), g: -18, life: rng.range(0.6, 1.3), age: 0, r: rng.range(1.4, 3.4), colour,
    });
  }
}
function floater(x, y, label, colour = '#ffe1a0') {
  S.floaters.push({ x, y, label, colour, age: 0 });
}

// ------------------------------------------------------------------ casting
function beginCharge() {
  if (S.screen !== 'play' || S.phase !== 'ready') return;
  S.charging = true; S.phase = 'charging'; S.power = 0; S.powerDir = 1;
}
function releaseCast() {
  if (S.phase !== 'charging') return;
  S.charging = false;
  const reach = stats().castReach;
  const power01 = 0.18 + S.power * 0.82;
  const targetX = clamp(430 + power01 * 690 * reach + S.wind * 46 * S.power, 420, 1224);
  const depth01 = clamp((targetX - 430) / 780, 0, 1);
  const targetY = 556 - depth01 * 62 + spot().depth * 26;
  S.flight = {
    t: 0, dur: 0.72 + S.power * 0.55, fromX: 520, fromY: 252,
    toX: targetX, toY: targetY, arc: 86 + Math.sin(S.aimAngle) * 118 + S.power * 54, depth01,
  };
  S.phase = 'flying';
  sound.castWhoosh(S.power);
}
function landBobber() {
  const f = S.flight;
  S.bobber = { x: f.toX, y: f.toY, depth01: f.depth01, dip: 0, nibbleDip: 0 };
  S.flight = null;
  S.phase = 'waiting';
  const st = stats();
  const duskBoost = S.day > 0.72 ? 1 + S.owned.lantern * 0.22 : 1;
  const weatherBoost = S.weather === 'rain' ? 1.3 : S.weather === 'breeze' ? 1.12 : 1;
  const spotPace = S.spotId === 'reeds' ? 1.35 : S.spotId === 'channel' ? 0.72 : 1;
  S.biteTimer = rng.range(2.6, 6.4) / (st.biteSpeed * duskBoost * weatherBoost * spotPace);
  S.nibbleTimer = rng.range(0.9, 1.8);
  splash(S.bobber.x, S.bobber.y, 20);
  sound.splash(false);
  const zone = f.depth01 < 0.34 ? 'the warm shallows' : f.depth01 < 0.7 ? 'the mid-water' : 'the deep channel water';
  say(`Bobber down in ${zone}. Watch it — nibbles lie, plunges don't.`);
}

// ------------------------------------------------------------------ the bite
function startBite() {
  S.phase = 'bite'; S.biteAge = 0; S.biteWindow = 0.95;
  S.hooked = rollCatch(rng, S.spotId, S.day, stats().lureTier, S.bobber.depth01);
  splash(S.bobber.x, S.bobber.y, 16);
  sound.biteAlarm();
}
function strike() {
  if (S.phase === 'waiting') {
    say('Too eager — that was only a nibble. The fish spooked.');
    endCast(); sound.splash(false); return;
  }
  if (S.phase !== 'bite') return;
  const perfect = S.biteAge <= 0.36;
  if (perfect) { S.perfectStrikes++; floater(S.bobber.x, S.bobber.y - 74, 'PERFECT STRIKE!', GOLD); }
  const fish = S.hooked;
  S.fight = {
    distance: 62 + S.bobber.depth01 * 38, tension: 34, slack: 0,
    stamina: 55 + fish.species.fight * 62 + fish.kg * 4, maxStamina: 55 + fish.species.fight * 62 + fish.kg * 4,
    surgeState: 'calm', surgeTimer: rng.range(1.6, 2.8), jumpT: -1, jumpTimer: rng.range(1.2, 2.4),
    fishX: S.bobber.x, fishY: S.bobber.y, perfect, reelClickT: 0, strainT: 0,
  };
  S.phase = 'fighting';
  splash(S.bobber.x, S.bobber.y, 34);
  sound.splash(true);
  say(perfect ? 'Hooked deep! Hold SPACE to reel — ease off on a surge.'
    : 'Hooked! Hold SPACE to reel — watch the tension gauge.');
}
function endCast() {
  S.phase = 'ready'; S.bobber = null; S.flight = null; S.hooked = null; S.fight = null; S.power = 0;
}
function loseFish(reason) {
  if (reason === 'snap') { sound.snap(); say('The line snapped! Ease off when the fish surges.', 'LINE SNAPPED'); }
  else { sound.splash(true); say('It shook the hook free. Keep some tension on, always.', 'IT GOT AWAY'); }
  if (S.fight) splash(S.fight.fishX, S.fight.fishY, 30);
  endCast();
}
function landFish() {
  const c = S.hooked;
  const isNew = !S.log[c.species.id];
  S.catches++; S.totalKg += c.kg; S.coins += c.coins; S.coinsEarned += c.coins;
  if (c.species.rarity >= 3) S.rareCatches++;
  if (S.day > 0.72) S.duskCatches++;
  if (c.kg > S.bestKg) { S.bestKg = c.kg; S.bestName = c.species.name; S.bestCatch = c.species; }
  const entry = S.log[c.species.id] || { count: 0, best: 0 };
  entry.count++; entry.best = Math.max(entry.best, c.kg); S.log[c.species.id] = entry;
  S.lastCatch = { ...c, isNew }; S.catchCardAge = 0;
  sparkle(640, 470, c.species.rarity * 9, c.species.rarity >= 4 ? '#ffd76b' : '#bfe8d8');
  floater(640, 408, `+${c.coins} coins`);
  sound.catchJingle(c.species.rarity); sound.coin();
  say(isNew ? `A ${c.species.name} — new to the log! B for the shop, L for the log.`
    : `A ${c.species.name}, ${c.kg.toFixed(2)} kg. Cast again when ready.`);
  endCast();
  S.phase = 'landed'; S.landedTimer = 2.8;
  checkQuests();
}

function questStats() {
  return {
    catches: S.catches, totalKg: S.totalKg, rareCatches: S.rareCatches,
    speciesSeen: speciesSeen(), bestKg: S.bestKg, coinsEarned: S.coinsEarned,
    perfectStrikes: S.perfectStrikes, duskCatches: S.duskCatches,
  };
}
function checkQuests(depth = 0) {
  const st = questStats();
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < S.quests.length; i++) {
      const q = S.quests[i];
      if (q.measure(st) >= q.target) {
        S.coins += q.reward; S.questsDone++; S.doneQuestIds.push(q.id);
        floater(640, 150, `Quest done: +${q.reward} coins`, '#9fe8a8');
        sound.questDone();
        S.quests.splice(i, 1); changed = true; break;
      }
    }
  }
  if (S.quests.length < 3) {
    const more = freshQuests(rng, [...S.doneQuestIds, ...S.quests.map((q) => q.id)]);
    while (S.quests.length < 3 && more.length) S.quests.push(more.shift());
    if (!more.length && S.quests.length < 3) { S.doneQuestIds = []; S.quests.push(...freshQuests(rng, S.quests.map((q) => q.id)).slice(0, 3 - S.quests.length)); }
  }
  // A replacement quest can already be satisfied by the day's totals; pay it too.
  if (depth < 4 && S.quests.some((q) => q.measure(questStats()) >= q.target)) checkQuests(depth + 1);
}

// ------------------------------------------------------------------ update
function update(dt) {
  S.time += dt;
  S.messageAge += dt; S.bannerAge += dt; S.catchCardAge += dt;
  for (const p of S.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  S.particles = S.particles.filter((p) => p.age < p.life);
  for (const r of S.ripples) { r.age += dt; r.r += dt * 52; }
  S.ripples = S.ripples.filter((r) => r.r < r.max);
  for (const f of S.floaters) { f.age += dt; f.y -= dt * 34; }
  S.floaters = S.floaters.filter((f) => f.age < 2.2);
  for (const a of S.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x > 1260) a.dir = -1;
    if (a.x < 400) a.dir = 1;
  }
  S.birdTimer -= dt;
  if (S.birdTimer <= 0) {
    S.birdTimer = rng.range(7, 15);
    S.birds.push({ x: -40, y: rng.range(70, 170), speed: rng.range(46, 74), phase: rng.range(0, 6) });
  }
  for (const b of S.birds) b.x += b.speed * dt;
  S.birds = S.birds.filter((b) => b.x < 1340);
  S.chirpTimer -= dt;
  if (S.chirpTimer <= 0) { S.chirpTimer = rng.range(3.5, 8); if (S.day < 0.8 && S.screen === 'play') sound.birdChirp(); }

  if (S.screen !== 'play') return;

  // The day runs dawn to dusk; weather fronts drift through.
  S.dayLeft -= dt;
  S.day = clamp(1 - S.dayLeft / DAY_SECONDS, 0, 1);
  S.weatherTimer -= dt;
  if (S.weatherTimer <= 0) {
    S.weatherTimer = rng.range(42, 68);
    S.weather = rng.weighted([{ v: 'clear', weight: 5 }, { v: 'breeze', weight: 3 }, { v: 'rain', weight: 2 }]).v;
    S.wind = S.weather === 'clear' ? rng.range(-0.25, 0.25) : rng.range(-1, 1);
    say(S.weather === 'rain' ? 'Soft rain dimples the water — fish feed boldly in it.'
      : S.weather === 'breeze' ? 'A breeze picks up. Mind the drift on a long cast.'
      : 'The sky clears over the Duskwater.');
  }
  if (S.dayLeft <= 0 && S.phase !== 'fighting') { S.screen = 'results'; sound.questDone(); return; }
  if (S.day > 0.72 && !S.duskAnnounced) { S.duskAnnounced = true; say('Golden hour. Moonfish and worse things stir in the channel.', 'GOLDEN HOUR'); }

  if (S.keys.ArrowLeft) S.aimAngle = clamp(S.aimAngle + dt * 0.9, 0.25, 1.25);
  if (S.keys.ArrowRight) S.aimAngle = clamp(S.aimAngle - dt * 0.9, 0.25, 1.25);

  if (S.phase === 'charging') {
    S.power += S.powerDir * dt / 1.05;
    if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.phase === 'flying') {
    S.flight.t += dt / S.flight.dur;
    if (S.flight.t >= 1) landBobber();
  } else if (S.phase === 'waiting') {
    S.biteTimer -= dt; S.nibbleTimer -= dt;
    S.bobber.nibbleDip = Math.max(0, S.bobber.nibbleDip - dt * 3);
    if (S.nibbleTimer <= 0 && S.biteTimer > 0.7) {
      S.nibbleTimer = rng.range(0.8, 1.9);
      S.bobber.nibbleDip = 1;
      S.ripples.push({ x: S.bobber.x, y: S.bobber.y + 5, r: 5, age: 0, max: 34 });
      sound.nibble();
    }
    if (S.biteTimer <= 0) startBite();
  } else if (S.phase === 'bite') {
    S.biteAge += dt;
    if (S.biteAge > S.biteWindow) {
      say('Gone. Strike the moment the bobber plunges.');
      splash(S.bobber.x, S.bobber.y, 12);
      endCast();
    }
  } else if (S.phase === 'fighting') {
    updateFight(dt);
  } else if (S.phase === 'landed') {
    S.landedTimer -= dt;
    if (S.landedTimer <= 0) { S.phase = 'ready'; if (S.dayLeft <= 0) S.screen = 'results'; }
  }
}

function updateFight(dt) {
  const f = S.fight, fish = S.hooked;
  const temper = fish.species.fight;
  f.surgeTimer -= dt;
  if (f.surgeState === 'calm' && f.surgeTimer <= 0) {
    f.surgeState = 'warn'; f.surgeTimer = 0.72;
    splash(f.fishX, f.fishY, 14);
  } else if (f.surgeState === 'warn' && f.surgeTimer <= 0) {
    f.surgeState = 'surge'; f.surgeTimer = rng.range(0.85, 1.3);
    splash(f.fishX, f.fishY, 30); sound.splash(true);
  } else if (f.surgeState === 'surge' && f.surgeTimer <= 0) {
    f.surgeState = 'calm'; f.surgeTimer = rng.range(1.7, 3.1) / (0.6 + temper * 0.45);
    f.stamina -= 7 + temper * 4;
  }
  const surging = f.surgeState === 'surge';
  const tired = clamp(1 - f.stamina / f.maxStamina, 0, 1);
  if (S.reelHeld) {
    const gain = (surging ? 2.5 : 0.55) * temper * stats().tensionRate * (1.25 - tired * 0.55);
    f.tension += dt * 30 * gain;
    f.distance -= dt * (surging ? 1.6 : 10.5) * (0.75 + tired * 0.6) * (f.perfect ? 1.15 : 1);
    f.stamina -= dt * 5.2;
    f.slack = 0;
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { f.reelClickT = 0.09; sound.reelClick(); }
  } else {
    f.tension -= dt * (surging ? 15 : 27);
    f.distance += dt * (surging ? 7.5 * temper : 1.1);
    f.slack += dt;
    f.stamina += dt * 1.1;
  }
  if (surging && !S.reelHeld) f.tension += dt * 6 * temper;
  f.tension = clamp(f.tension, 0, 112);
  f.distance = clamp(f.distance, 0, 112);
  f.strainT -= dt;
  if (f.tension > 72 && f.strainT <= 0) { f.strainT = 0.16; sound.lineStrain(f.tension); }

  // The fish is drawn where the line says it is; now and then it jumps clear.
  const targetX = 392 + f.distance * 7.4;
  f.fishX = lerp(f.fishX, targetX, dt * 3.2);
  f.jumpTimer -= dt;
  if (f.jumpTimer <= 0 && f.jumpT < 0 && f.distance > 18) {
    f.jumpT = 0; f.jumpTimer = rng.range(1.6, 3.2);
    splash(f.fishX, 540, 18);
  }
  if (f.jumpT >= 0) {
    f.jumpT += dt / 0.78;
    if (f.jumpT >= 1) { f.jumpT = -1; splash(f.fishX, 540, 26); sound.splash(true); }
  }
  f.fishY = 540 + Math.sin(S.time * 2.2) * 5;

  if (f.tension >= 100) return loseFish('snap');
  if (f.slack > 2.6 || f.distance >= 110) return loseFish('escape');
  if (f.distance <= 0.5) return landFish();
}

// ------------------------------------------------------------------ rendering
function rodPose() {
  const f = S.fight;
  let bend = 0.06, angle = -0.62, lean = 0, crouch = 0, lift = 0;
  if (S.phase === 'charging') { bend = 0.18 + S.power * 0.5; angle = -0.62 - S.power * 0.55; lean = -S.power * 0.5; crouch = S.power * 0.5; }
  else if (S.phase === 'flying') { bend = 0.22; angle = -0.28; lean = 0.55; lift = 0.7; }
  else if (S.phase === 'waiting' || S.phase === 'bite') { bend = 0.1; angle = -0.52; }
  else if (S.phase === 'fighting' && f) {
    bend = 0.25 + clamp(f.tension / 100, 0, 1) * 0.75;
    angle = -0.5 + clamp(f.tension / 100, 0, 1) * 0.3;
    lean = -0.35 - clamp(f.tension / 100, 0, 1) * 0.5;
    crouch = clamp(f.tension / 100, 0, 1) * 0.55;
  } else if (S.phase === 'landed') { bend = 0.3; angle = -0.85; lift = 1; }
  return {
    lean, crouch, rodBend: bend, rodAngle: angle, armLift: lift,
    reeling: S.phase === 'fighting' && S.reelHeld,
    celebrate: S.phase === 'landed', time: S.time,
    rodColour: ['#2e5d6b', '#3f7d5c', '#7d3f5c', '#b8862a'][S.owned.rod],
  };
}

function lineEnd(tip) {
  if (S.phase === 'flying' && S.flight) {
    const f = S.flight, t = clamp(f.t, 0, 1);
    return {
      x: lerp(f.fromX, f.toX, t),
      y: lerp(f.fromY, f.toY, t) - Math.sin(t * Math.PI) * f.arc,
      lure: true,
    };
  }
  if (S.phase === 'fighting' && S.fight) {
    const f = S.fight;
    const jumpY = f.jumpT >= 0 ? Math.sin(clamp(f.jumpT, 0, 1) * Math.PI) * 118 : 0;
    return { x: f.fishX - 34, y: f.fishY - jumpY, fish: true, jumpY };
  }
  if (S.bobber) {
    const dip = S.phase === 'bite' ? 13 + Math.sin(S.time * 26) * 3 : S.bobber.nibbleDip * 6;
    return { x: S.bobber.x, y: S.bobber.y + dip + Math.sin(S.time * 2.1) * 2.4, bobber: true, dip };
  }
  return null;
}

function drawLineAndTackle(tip) {
  const end = lineEnd(tip);
  if (S.phase === 'charging') {
    // Dotted preview of the cast arc, drifting with the wind.
    const power01 = 0.18 + S.power * 0.82;
    const tx = clamp(430 + power01 * 690 * stats().castReach + S.wind * 46 * S.power, 420, 1224);
    const ty = 556 - clamp((tx - 430) / 780, 0, 1) * 62 + spot().depth * 26;
    for (let i = 1; i < 22; i++) {
      const t = i / 22;
      const x = lerp(tip.tipX, tx, t);
      const y = lerp(tip.tipY, ty, t) - Math.sin(t * Math.PI) * (86 + Math.sin(S.aimAngle) * 118 + S.power * 54);
      ctx.fillStyle = 'rgba(24,44,66,0.55)';
      ctx.beginPath(); ctx.arc(x, y + 1.5, 4.1 - t * 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,246,224,0.95)';
      ctx.beginPath(); ctx.arc(x, y, 3.4 - t * 1.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,214,120,0.9)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(tx, ty + 5, 26 + Math.sin(S.time * 5) * 4, 8, 0, 0, Math.PI * 2); ctx.stroke();
    return;
  }
  if (!end) {
    // Idle line hanging from the tip with the lure swinging.
    const sway = Math.sin(S.time * 1.8) * 13;
    ctx.strokeStyle = 'rgba(245,248,250,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo(tip.tipX + sway * 0.4, tip.tipY + 58, tip.tipX + sway, tip.tipY + 104); ctx.stroke();
    drawLure(tip.tipX + sway, tip.tipY + 110, S.time * 2);
    return;
  }
  const tension = S.phase === 'fighting' ? clamp(S.fight.tension / 100, 0, 1) : 0.12;
  const sag = (1 - tension) * 46;
  ctx.strokeStyle = tension > 0.78 ? 'rgba(255,190,150,0.95)' : 'rgba(245,248,250,0.88)';
  ctx.lineWidth = tension > 0.6 ? 2.3 : 1.7;
  ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + end.x) / 2, (tip.tipY + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();
  if (end.lure) drawLure(end.x, end.y, S.time * 9);
  if (end.bobber) drawBobber(end.x, end.y);
  if (S.phase === 'bite' && S.bobber) {
    // The strike ring: gold while a perfect strike is on.
    const perfect = S.biteAge <= 0.36;
    const r = 30 + Math.sin(S.time * 14) * 5;
    ctx.strokeStyle = perfect ? GOLD : '#ff7a5c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(S.bobber.x, S.bobber.y - 6, r, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'STRIKE!', S.bobber.x, S.bobber.y - 62, 30, perfect ? GOLD : '#ff9a7a', 'center', '700');
  }
}

function drawLure(x, y, spin) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(spin) * 0.5);
  const colours = ['#d8c9a8', '#c9852a', '#ffd76b', '#f2b63c'];
  ctx.fillStyle = colours[S.owned.lure];
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 5.5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a6a74'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(8, 7, 5, 0.2, Math.PI * 1.5); ctx.stroke();
  if (S.owned.lure >= 2) {
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 26);
    glow.addColorStop(0, 'rgba(255,220,130,0.75)'); glow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBobber(x, y) {
  ctx.fillStyle = '#e8e2d4'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d84a35'; ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 3.5, y - 4, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 9, 20 + Math.sin(S.time * 3) * 3, 5, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawAmbientFish() {
  for (const a of S.ambient) {
    const nearBobber = S.bobber && S.phase === 'waiting' && Math.abs(a.x - S.bobber.x) < 190;
    drawFish(ctx, a.species, a.x, a.y + Math.sin(S.time * 1.3 + a.phase) * 5, a.len, 0, {
      shadow: true, alpha: nearBobber ? 0.5 : 0.3, flip: a.dir < 0, time: S.time, phase: a.phase,
    });
  }
  if (S.phase === 'waiting' && S.bobber) {
    // One shadow circles the bobber as the bite approaches: read its size.
    const closeness = clamp(1 - S.biteTimer / 5, 0.15, 1);
    const ang = S.time * 1.15;
    const fx = S.bobber.x + Math.cos(ang) * (128 - closeness * 74);
    const fy = S.bobber.y + 34 + Math.sin(ang) * 22;
    drawFish(ctx, SPECIES[4], fx, fy, 74 + closeness * 30, Math.sin(ang) * 0.16, {
      shadow: true, alpha: 0.32 + closeness * 0.3, flip: Math.cos(ang) > 0, time: S.time, wagSpeed: 9,
    });
  }
}

function drawFightFish() {
  if (S.phase !== 'fighting' || !S.fight) return;
  const f = S.fight, fish = S.hooked.species;
  const jumpY = f.jumpT >= 0 ? Math.sin(clamp(f.jumpT, 0, 1) * Math.PI) * 118 : 0;
  const len = 96 + S.hooked.kg * 13;
  if (jumpY < 26) {
    drawFish(ctx, fish, f.fishX, f.fishY + 16, len, 0, { shadow: true, alpha: 0.42, flip: true, time: S.time, wagSpeed: 12 });
    // Thrashing spray at the surface.
    if (Math.random() < 0.5) splash(f.fishX + rng.range(-36, 36), f.fishY + 2, 2);
  }
  const tilt = f.jumpT >= 0 ? lerp(-0.85, 0.8, clamp(f.jumpT, 0, 1)) : Math.sin(S.time * 6) * 0.1;
  drawFish(ctx, fish, f.fishX, f.fishY - jumpY, len, tilt, { flip: true, time: S.time, wagSpeed: 14 });
  const warnX = clamp(f.fishX, 430, 720);
  ctx.save(); ctx.shadowColor = 'rgba(10,16,30,0.85)'; ctx.shadowBlur = 7;
  if (f.surgeState === 'warn') {
    text(ctx, '⚠ SURGE COMING — EASE OFF!', warnX, f.fishY - 108 - jumpY, 23, '#ffb08a', 'center', '700');
  } else if (f.surgeState === 'surge') {
    text(ctx, 'IT SURGES!', warnX, f.fishY - 108 - jumpY, 25, '#ff8a6b', 'center', '700');
  }
  ctx.restore();
}

function drawGauges() {
  if (S.phase === 'charging') {
    const x = 470, y = 634, w = 340;
    ctx.fillStyle = 'rgba(14,24,40,0.86)'; roundRect(ctx, x - 16, y - 34, w + 32, 84, 14); ctx.fill();
    text(ctx, 'CAST POWER', 640, y - 16, 16, GOLD, 'center', '700');
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.65, '#f2b63c'); grad.addColorStop(1, '#e85c3c');
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x, y, w, 20, 9); ctx.fill();
    ctx.fillStyle = grad; roundRect(ctx, x, y, Math.max(12, w * S.power), 20, 9); ctx.fill();
    text(ctx, 'release to cast · ← → arc', 640, y + 34, 14, '#c8d4dc', 'center');
  }
  if (S.phase === 'fighting' && S.fight) {
    const f = S.fight, x = 420, y = 620, w = 440;
    ctx.fillStyle = 'rgba(14,24,40,0.88)'; roundRect(ctx, x - 18, y - 40, w + 36, 104, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(242,182,60,0.4)'; ctx.lineWidth = 1.4; roundRect(ctx, x - 18, y - 40, w + 36, 104, 14); ctx.stroke();
    const sizeClass = S.hooked.kg < 0.8 ? 'something small' : S.hooked.kg < 2.5 ? 'a solid fish'
      : S.hooked.kg < 6 ? 'something heavy!' : 'A MONSTER ON THE LINE!';
    text(ctx, sizeClass, 640, y - 22, 18, INK, 'center', '700');
    // Tension gauge with a snap zone.
    text(ctx, 'TENSION', x, y + 2, 13, '#c8d4dc');
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x + 86, y - 8, w - 86, 19, 9); ctx.fill();
    const tCol = f.tension > 82 ? '#e83c2a' : f.tension > 62 ? '#f28a3c' : f.tension > 38 ? '#f2b63c' : '#7fc97f';
    ctx.fillStyle = tCol; roundRect(ctx, x + 86, y - 8, Math.max(10, (w - 86) * clamp(f.tension / 100, 0, 1)), 19, 9); ctx.fill();
    ctx.fillStyle = 'rgba(232,60,42,0.85)'; ctx.fillRect(x + w - 26, y - 10, 3, 23);
    text(ctx, 'SNAP', x + w - 8, y + 2, 11, '#ff9a7a', 'right', '700');
    // Distance-to-wharf bar and slack warning.
    text(ctx, 'DISTANCE', x, y + 32, 13, '#c8d4dc');
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x + 86, y + 22, w - 86, 15, 7); ctx.fill();
    ctx.fillStyle = '#5aa7e8'; roundRect(ctx, x + 86, y + 22, Math.max(8, (w - 86) * (1 - clamp(f.distance / 100, 0, 1))), 15, 7); ctx.fill();
    if (f.slack > 1.1) text(ctx, 'SLACK — REEL!', 640, y + 62, 16, '#ffb08a', 'center', '700');
    else text(ctx, S.reelHeld ? 'reeling…' : 'hold SPACE to reel', 640, y + 62, 14.5, '#c8d4dc', 'center');
  }
}

function drawBirdsAndFireflies() {
  ctx.strokeStyle = 'rgba(30,42,58,0.8)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (const b of S.birds) {
    const flap = Math.sin(S.time * 9 + b.phase) * 7;
    ctx.beginPath();
    ctx.moveTo(b.x - 15, b.y + flap); ctx.quadraticCurveTo(b.x - 5, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 5, b.y - 4, b.x + 15, b.y + flap);
    ctx.stroke();
  }
  if (S.day > 0.7) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const fx = 120 + ((i * 167 + Math.sin(S.time * 0.6 + i * 2.1) * 46) % 1060);
      const fy = 470 + ((i * 61) % 190) + Math.cos(S.time * 0.9 + i) * 14;
      const a = 0.25 + 0.75 * Math.abs(Math.sin(S.time * 1.7 + i * 1.3));
      ctx.fillStyle = `rgba(255,224,140,${0.5 * a * clamp((S.day - 0.7) / 0.2, 0, 1)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function render() {
  S.targets = [];
  drawSky(ctx, S.day, S.time, S.weather);
  drawHillsAndShore(ctx, S.day, S.time);
  drawWater(ctx, S.day, S.time, spot(), S.weather);
  drawAmbientFish();
  for (const r of S.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.42 * (1 - r.r / r.max)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawFightFish();
  drawWharf(ctx, S.day, S.time, S.owned.lantern);
  const tip = drawAngler(ctx, rodPose());
  drawLineAndTackle(tip);
  drawReedsAndPads(ctx, S.time, S.spotId);
  drawBirdsAndFireflies();
  for (const p of S.particles) {
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Vignette to settle the frame.
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(8,12,26,0.32)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  if (S.screen === 'title') { drawTitle(ctx, S, S.targets); return; }
  drawHud(ctx, {
    coins: S.coins, catches: S.catches, totalKg: S.totalKg, bestKg: S.bestKg, day: S.day,
    dayLeft: S.dayLeft, clockLabel: clockLabel(), weather: S.weather, windLabel: windLabel(),
    spotId: S.spotId, quests: S.quests.map((q) => ({
      label: q.text.replace('{n}', q.target), target: q.target, reward: q.reward, progress: q.measure(questStats()),
    })),
  }, S.targets);
  drawGauges();

  if (S.bannerAge < 2.6) {
    ctx.save(); ctx.globalAlpha = clamp(1 - (S.bannerAge - 1.9) / 0.7, 0, 1);
    text(ctx, S.banner, 640, 196, 38, GOLD, 'center', '700');
    ctx.restore();
  }
  if (S.messageAge < 6 && S.screen === 'play') {
    ctx.save(); ctx.globalAlpha = clamp(1 - (S.messageAge - 5) / 1, 0, 1);
    ctx.font = '600 17.5px Georgia, "Times New Roman", serif';
    const w = Math.min(980, ctx.measureText(S.message).width + 70);
    ctx.fillStyle = 'rgba(14,24,40,0.78)'; roundRect(ctx, 640 - w / 2, 128, w, 40, 12); ctx.fill();
    text(ctx, S.message, 640, 149, 17.5, INK, 'center');
    ctx.restore();
  }
  for (const f of S.floaters) {
    ctx.save(); ctx.globalAlpha = clamp(1 - f.age / 2.2, 0, 1);
    text(ctx, f.label, f.x, f.y, 21, f.colour, 'center', '700');
    ctx.restore();
  }
  if (S.phase === 'landed' || S.catchCardAge < 3) drawCatchCard(ctx, S, S.time);
  if (S.screen === 'play') {
    text(ctx, 'SPACE cast / strike / reel · 1-3 spot · B shop · L log · H help · P pause · M mute',
      640, 706, 14, 'rgba(247,236,210,0.75)', 'center');
  }
  if (S.screen === 'help') drawHelp(ctx, S.targets);
  if (S.screen === 'shop') drawShop(ctx, S, S.targets);
  if (S.screen === 'log') drawLog(ctx, S, S.targets, S.time);
  if (S.screen === 'pause') {
    ctx.fillStyle = 'rgba(10,18,34,0.5)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    text(ctx, 'Paused — the water waits.', 640, 330, 38, GOLD, 'center', '700');
    text(ctx, 'Press P or click to keep fishing', 640, 378, 19, INK, 'center');
  }
  if (S.screen === 'results') {
    drawResults(ctx, {
      score: score(), catches: S.catches, totalKg: S.totalKg, bestKg: S.bestKg, bestName: S.bestName,
      bestCatch: S.bestCatch, speciesSeen: speciesSeen(), coinsEarned: S.coinsEarned,
      perfectStrikes: S.perfectStrikes, questsDone: S.questsDone,
    }, S.targets, S.time);
  }
}

// ------------------------------------------------------------------ input
function pressAction() {
  sound.wake();
  if (S.screen === 'title') { resetDay(); return; }
  if (S.screen === 'pause') { S.screen = 'play'; return; }
  if (S.screen !== 'play') return;
  if (S.phase === 'ready') beginCharge();
  else if (S.phase === 'waiting' || S.phase === 'bite') strike();
  else if (S.phase === 'fighting') S.reelHeld = true;
}
function releaseAction() {
  if (S.phase === 'charging') releaseCast();
  S.reelHeld = false;
}
function openPanel(name) {
  if (S.screen === 'play' && (S.phase === 'ready' || S.phase === 'landed')) {
    S.returnTo = 'play'; S.screen = name; sound.uiClick();
  } else if (S.screen !== 'play' && S.screen !== 'title' && S.screen !== 'results') {
    S.screen = name; sound.uiClick();
  } else if (S.phase !== 'ready') {
    say('Land or lose this one first — then the shop.');
  }
}
function handleTarget(id) {
  sound.wake();
  if (id === 'start' || id === 'restart') { resetDay(); return; }
  if (id === 'close') { S.screen = 'play'; sound.uiClick(); return; }
  if (id === 'shop') { openPanel('shop'); return; }
  if (id === 'log') { openPanel('log'); return; }
  if (id.startsWith('spot:')) { setSpot(id.slice(5)); return; }
  if (id.startsWith('buy:')) {
    const gear = GEAR.find((g) => g.id === id.slice(4));
    const next = S.owned[gear.id] + 1;
    const tier = gear.tiers[next];
    if (tier && S.coins >= tier.price) {
      S.coins -= tier.price; S.owned[gear.id] = next;
      say(`${tier.name} equipped. The wharf approves.`);
      sound.buy(); sparkle(640, 300, 22);
    } else if (tier) { sound.deny(); say(`Not enough coins for ${tier.name} yet — ${tier.price} needed.`); }
  }
}
function setSpot(id) {
  if (S.screen !== 'play') return;
  if (S.phase !== 'ready' && S.phase !== 'landed') { say('Reel in first, then move spots.'); return; }
  S.spotId = id; seedAmbient(); sound.uiClick();
  const s = spot();
  say(`${s.name}. ${s.blurb}`);
}

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  S.keys[e.code] = true;
  if (e.repeat) return;
  sound.wake();
  if (e.code === 'Space' || e.code === 'Enter') pressAction();
  else if (e.code === 'Digit1') setSpot('reeds');
  else if (e.code === 'Digit2') setSpot('wharf');
  else if (e.code === 'Digit3') setSpot('channel');
  else if (e.code === 'KeyB') S.screen === 'shop' ? (S.screen = 'play') : openPanel('shop');
  else if (e.code === 'KeyL') S.screen === 'log' ? (S.screen = 'play') : openPanel('log');
  else if (e.code === 'KeyH') S.screen === 'help' ? (S.screen = 'play') : openPanel('help');
  else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (S.screen === 'play') S.screen = 'pause';
    else if (S.screen === 'pause') S.screen = 'play';
    else if (['shop', 'log', 'help'].includes(S.screen)) S.screen = 'play';
  } else if (e.code === 'KeyM') say(sound.toggleMute() ? 'Sound off.' : 'Sound on.');
  else if (e.code === 'KeyR' && S.screen === 'results') resetDay();
});
window.addEventListener('keyup', (e) => {
  S.keys[e.code] = false;
  if (e.code === 'Space') releaseAction();
});
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) / rect.width * VIEW.w, y: (e.clientY - rect.top) / rect.height * VIEW.h };
}
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e); S.mouse = { ...p, down: true };
  const hit = [...S.targets].reverse().find((t) => p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h);
  if (hit) { handleTarget(hit.id); return; }
  pressAction();
});
canvas.addEventListener('pointerup', () => { S.mouse.down = false; releaseAction(); });
canvas.addEventListener('pointermove', (e) => { S.mouse = { ...canvasPos(e), down: S.mouse.down }; });

// ------------------------------------------------------------------ screenshot staging
// ?shot=fight|cast|shop|log stages a real mid-game state so the maker's screenshots
// show the game as it plays: same code, same renderer, a seeded day.
function stageShot(name) {
  resetDay(20261214);
  S.coins = 486; S.catches = 7; S.totalKg = 11.4; S.bestKg = 3.42; S.bestName = 'Ember Trout';
  S.coinsEarned = 512; S.perfectStrikes = 2; S.rareCatches = 2; S.questsDone = 1;
  S.owned = { rod: 1, line: 1, lure: 2, lantern: 1 };
  S.log = {
    minnow: { count: 2, best: 0.24 }, perch: { count: 2, best: 0.81 }, dace: { count: 1, best: 0.55 },
    bream: { count: 1, best: 1.62 }, trout: { count: 1, best: 3.42 },
  };
  S.bestCatch = SPECIES.find((f) => f.id === 'trout');
  S.duskAnnounced = true;
  checkQuests(); // completed quests pay out and are replaced, as in a real day
  S.floaters = [];
  S.coins = 486; // after quest payouts and a shop visit, this is what is left
  if (name === 'fight') {
    S.day = 0.86; S.dayLeft = DAY_SECONDS * 0.14; S.weather = 'clear'; S.spotId = 'channel';
    S.phase = 'fighting'; S.reelHeld = true;
    S.hooked = { species: SPECIES.find((f) => f.id === 'moonfish'), kg: 4.86, coins: 168, trophy: false };
    S.bobber = { x: 902, y: 512, depth01: 0.85, dip: 0, nibbleDip: 0 };
    S.fight = {
      distance: 63, tension: 71, slack: 0, stamina: 62, maxStamina: 120, surgeState: 'warn',
      surgeTimer: 0.6, jumpT: 0.42, jumpTimer: 2, fishX: 856, fishY: 540, perfect: true,
      reelClickT: 0, strainT: 0,
    };
    S.message = 'Golden hour in the Ember Channel — something heavy is on!';
    S.messageAge = 0.4; S.banner = ''; S.bannerAge = 99;
    splash(856, 540, 30); splash(790, 548, 16);
  } else if (name === 'cast') {
    S.day = 0.22; S.dayLeft = DAY_SECONDS * 0.78; S.weather = 'breeze'; S.wind = 0.55; S.spotId = 'reeds';
    S.phase = 'charging'; S.power = 0.68; S.aimAngle = 0.8;
    S.message = 'Reed Shallows in the morning — charge the cast, mind the breeze.';
    S.messageAge = 0.4; S.bannerAge = 99;
  } else if (name === 'shop') {
    S.day = 0.48; S.dayLeft = DAY_SECONDS * 0.52; S.screen = 'shop'; S.bannerAge = 99; S.messageAge = 99;
  } else if (name === 'log') {
    S.day = 0.64; S.dayLeft = DAY_SECONDS * 0.36; S.screen = 'log'; S.bannerAge = 99; S.messageAge = 99;
    S.log.koi = { count: 1, best: 2.14 }; S.log.catfish = { count: 1, best: 4.05 };
    S.catches = 9; S.totalKg = 17.6;
  } else if (name === 'title') {
    S.screen = 'title'; S.day = 0.8; S.dayLeft = DAY_SECONDS * 0.2;
  }
  S.time = 12.4;
}
if (SHOT) stageShot(SHOT);

// ------------------------------------------------------------------ main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (S.screen !== 'pause') update(SHOT ? dt * 0.35 : dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
