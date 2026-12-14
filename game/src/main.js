// Lantern Tide — a complete fishing day in the browser: cast with a power bar,
// hook on the bite flash, then fight the fish on a tension meter that punishes
// reeling through its runs and rewards reeling through its rests. Three spots,
// six times of day, twelve species, a priced catch ledger, a gear shop and a
// daily harbour quest. Keyboard and mouse, offline, no assets but code.
//
// ?seed=N fixes the water. ?shot=cover|shop|dusk|night stages a real scene of
// the game (mid-fight with the ledger open, the shop, a dusk catch, a lantern-
// night reef fight) for screenshots, and sets window.__shotReady.
import { CASTS_PER_DAY, GEAR, QUESTS, SPECIES, SPOTS, TIMES } from './data.js';
import { BUTTONS, H, LEDGER_X, W, WATER_Y, render } from './render.js';
import { ensureAudio, isMuted, sfx, toggleMute } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let rngState = (Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296)) >>> 0;
function rnd() { // mulberry32: small, seeded, good enough for fish
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const G = {
  t: 0, phase: 'idle', overlay: null, shopSel: 0,
  day: 1, timeIdx: 0, spot: 0, unlocked: [true, false, false],
  coins: 60, caught: 0, castsLeft: CASTS_PER_DAY,
  power: 0, powerDir: 1, deep: false,
  bobber: { x: 640, y: WATER_Y + 10 },
  castFrom: null, castTo: null, castT: 0,
  waitT: 0, nibbleT: 0, biteT: 0, pending: null,
  fish: null, tension: 0, snapT: 0,
  log: [], dayWorth: 0, unsold: 0, soldToday: false, bestKg: 0,
  gear: [0, 0, 0], found: new Set(),
  questIdx: 0, questProg: 0, questDone: false,
  prompt: '', toast: '', toastAge: 99, flash: 0,
  particles: [], ripples: [], lastCatch: null, caughtT: 0,
  held: false, follow: 0, clickRipple: 0,
};

function say(msg) { statusEl.textContent = msg; }
function toast(msg) { G.toast = msg; G.toastAge = 0; }
function setPrompt(p) { G.prompt = p; }

const gearPower = (i) => GEAR[i].tiers[G.gear[i]].power;

function splash(x, y, n = 16, col = '#dff2ff') {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: (rnd() - 0.5) * 190, vy: -60 - rnd() * 190,
      r: 2 + rnd() * 3.4, age: 0, life: 0.55 + rnd() * 0.5, col,
    });
  }
  G.ripples.push({ x, y: WATER_Y + 8, age: 0, life: 1.15 });
}

// ------------------------------------------------------------ species & catch
function rollSpecies() {
  const lure = gearPower(2);
  const weights = SPECIES.map((sp) => {
    let w = sp.spots[G.spot] * (0.25 + sp.times[G.timeIdx]);
    if (w <= 0) return 0;
    // rarity gate: lure, deep casts and the reef each lean the table rarer
    const lean = (lure - 1) * 0.55 + (G.deep ? 0.55 : 0) + SPOTS[G.spot].rareBoost * 0.4;
    w *= Math.pow(0.42 + lean * 0.34, sp.rarity);
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rnd() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function rollFish() {
  const sp = rollSpecies();
  const [lo, hi] = sp.kg;
  const kg = lo + (hi - lo) * Math.pow(rnd(), 1.6); // big ones are earned
  const value = Math.max(2, Math.round(kg * sp.price * (1 + sp.rarity * 0.12)));
  return { species: sp, kg, value };
}

function landFish() {
  const f = G.fish;
  const entry = { species: f.species, kg: f.kg, value: f.value };
  G.log.push(entry);
  G.lastCatch = entry;
  G.caught += 1;
  G.dayWorth += f.value;
  G.unsold += f.value;
  G.soldToday = false;
  G.bestKg = Math.max(G.bestKg, f.kg);
  G.found.add(f.species.id);
  G.phase = 'caught';
  G.overlay = 'caught';
  G.caughtT = 0;
  G.flash = 0.3;
  splash(330, WATER_Y + 6, 30, '#ffe9bd');
  sfx.caught(f.species.rarity);
  say(`Landed a ${f.species.name}, ${f.kg.toFixed(2)} kilograms, worth ${f.value} coins. ${G.caught} fish counted today.`);
  updateQuest(entry);
  setPrompt('');
}

function updateQuest(entry) {
  if (G.questDone) return;
  const q = QUESTS[G.questIdx % QUESTS.length];
  if (q.metric === 'caught') G.questProg = G.caught;
  else if (q.metric === 'rare' && entry && entry.species.rarity >= 2) G.questProg = 1;
  else if (q.metric === 'heavy' && entry && entry.kg > 3) G.questProg = 1;
  else if (q.metric === 'worth') G.questProg = G.dayWorth;
  if (G.questProg >= q.goal) {
    G.questDone = true;
    G.coins += q.reward;
    toast(`⭐ Quest done: ${q.text}  +${q.reward} coins`);
    sfx.quest();
  }
}

function loseFish(why) {
  if (G.fish) splash(G.fish.x, WATER_Y + 6, 22);
  G.fish = null;
  G.tension = 0;
  G.phase = 'idle';
  toast(why);
  say(why);
  afterCast();
}

function afterCast() {
  if (G.castsLeft <= 0 && G.phase === 'idle') {
    G.overlay = 'dayend';
    setPrompt('');
    return;
  }
  if (G.phase === 'idle') {
    setPrompt(`🎣 Hold SPACE or mouse to cast — ${G.castsLeft} casts left today`);
  }
}

// ------------------------------------------------------------------- the loop
function startCharge() {
  if (G.overlay || G.phase !== 'idle') return;
  if (G.castsLeft <= 0) { G.overlay = 'dayend'; return; }
  G.phase = 'charging';
  G.power = 0;
  G.powerDir = 1;
  setPrompt('Release in the white “deep!” zone!');
}

function releaseCast() {
  if (G.phase !== 'charging') return;
  G.castsLeft -= 1;
  G.deep = G.power >= 0.68 && G.power <= 0.88;
  const dist = 42 + G.power * 58;                 // metres out
  const targetX = clamp(392 + dist * 5.1, 470, 918);
  G.castFrom = { x: 356, y: 270 };
  G.castTo = { x: targetX, y: WATER_Y + 12 + SPOTS[G.spot].depth * 8 };
  G.bobber = { ...G.castFrom };
  G.castT = 0;
  G.castDist = dist;
  G.phase = 'casting';
  setPrompt(G.deep ? '🎯 Deep water… rarer fish live there' : '…');
  sfx.cast();
  // the clock moves with the casts: 24 casts, six lights
  G.timeIdx = clamp(Math.floor((CASTS_PER_DAY - G.castsLeft) / 4), 0, TIMES.length - 1);
}

function hook() {
  const rolled = G.pending || rollFish();
  const sp = rolled.species;
  const size = clamp(92 + rolled.kg * 26, 104, 252);
  G.fish = {
    ...rolled, size,
    x: G.bobber.x, y: WATER_Y + 52, dir: -1, tilt: -0.12,
    dist: G.castDist || 70,
    stamina: 1, mood: 'cruise', moodT: 1.4 + rnd() * 1.6,
    dashDir: rnd() < 0.5 ? -1 : 1,
    strength: sp.fight * (0.65 + rolled.kg * 0.16),
  };
  G.tension = 0.42;
  G.snapT = 0;
  G.phase = 'fight';
  setPrompt('🐟 Fish on! Hold to reel — ease off when it runs');
  splash(G.fish.x, WATER_Y + 6, 26);
  sfx.hook();
  say(`Hooked a ${sp.name}. Fight it with the tension meter.`);
}

function press() {
  ensureAudio();
  if (G.overlay === 'caught') { dismissCaught(); return; }
  if (G.overlay) return;
  if (G.phase === 'idle') startCharge();
  else if (G.phase === 'bite') hook();
  else if (G.phase === 'waiting') {
    // striking at shadows scares the fish off
    G.phase = 'idle';
    toast('Too soon — you scared it off 🫧');
    sfx.escape();
    afterCast();
  }
  G.held = true;
}

function release() {
  G.held = false;
  if (G.phase === 'charging') releaseCast();
}

function dismissCaught() {
  G.overlay = null;
  G.fish = null;
  G.phase = 'idle';
  afterCast();
}

function sellCatch() {
  if (G.unsold <= 0) { toast(G.caught ? 'Already sold — the ledger is settled ✓' : 'Nothing to sell yet — catch something first'); sfx.denied(); return; }
  G.coins += G.unsold;
  toast(`💰 Sold the catch for ${G.unsold} coins — pocket ◉ ${G.coins}`);
  G.unsold = 0;
  G.soldToday = true;
  sfx.coin();
}

function chooseSpot(i) {
  if (G.phase !== 'idle' || G.overlay) { if (!G.overlay) toast('Finish this cast first'); return; }
  if (!G.unlocked[i]) {
    const cost = SPOTS[i].unlock;
    if (G.coins >= cost) {
      G.coins -= cost;
      G.unlocked[i] = true;
      toast(`📍 ${SPOTS[i].name} unlocked for ${cost} coins!`);
      sfx.buy();
    } else {
      toast(`🔒 ${SPOTS[i].name} needs ${cost} coins — sell fish (S) to earn`);
      sfx.denied();
      return;
    }
  }
  G.spot = i;
  toast(`📍 ${SPOTS[i].name} — ${SPOTS[i].blurb}`);
  say(`Now fishing at ${SPOTS[i].name}.`);
}

function buyGear(gi) {
  const tier = G.gear[gi];
  const next = GEAR[gi].tiers[tier + 1];
  if (!next) { toast('Already the finest in the harbour ★'); return; }
  if (G.coins < next.cost) { toast(`Need ${next.cost} coins for the ${next.name} — sell fish with S`); sfx.denied(); return; }
  G.coins -= next.cost;
  G.gear[gi] += 1;
  toast(`${GEAR[gi].icon} ${next.name} is yours — ${next.blurb}`);
  sfx.buy();
}

function nextDay() {
  G.day += 1;
  G.timeIdx = 0;
  G.castsLeft = CASTS_PER_DAY;
  G.caught = 0;
  G.log = [];
  G.dayWorth = 0;
  G.unsold = 0;
  G.soldToday = false;
  G.bestKg = 0;
  G.questIdx += 1;
  G.questProg = 0;
  G.questDone = false;
  G.overlay = null;
  G.phase = 'idle';
  toast(`🌅 Day ${G.day} — dawn again, lanterns out, water kind`);
  afterCast();
}

// -------------------------------------------------------------------- update
let clickAcc = 0;
function update(dt) {
  G.t += dt;
  G.toastAge += dt;
  G.flash = Math.max(0, G.flash - dt * 0.9);
  for (const p of G.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  G.particles = G.particles.filter((p) => p.age < p.life);
  for (const r of G.ripples) r.age += dt;
  G.ripples = G.ripples.filter((r) => r.age < r.life);

  if (G.phase === 'charging') {
    G.power += G.powerDir * dt * 0.95;
    if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.phase === 'casting') {
    G.castT += dt * 1.7;
    const k = Math.min(1, G.castT);
    G.bobber.x = G.castFrom.x + (G.castTo.x - G.castFrom.x) * k;
    G.bobber.y = G.castFrom.y + (G.castTo.y - G.castFrom.y) * k - Math.sin(k * Math.PI) * 150;
    if (k >= 1) {
      G.phase = 'waiting';
      const [lo, hi] = SPOTS[G.spot].bite;
      G.waitT = (lo + rnd() * (hi - lo)) / (0.7 + gearPower(2) * 0.3);
      G.nibbleT = 0.7 + rnd();
      G.pending = rollFish();
      splash(G.bobber.x, WATER_Y + 8, 12);
      sfx.splash(false);
      setPrompt('👀 Watch the bobber… press the instant “!” flashes');
    }
  } else if (G.phase === 'waiting') {
    G.waitT -= dt;
    G.nibbleT -= dt;
    if (G.nibbleT <= 0 && G.waitT > 0.35) {
      G.nibbleT = 0.8 + rnd() * 1.4;
      G.ripples.push({ x: G.bobber.x + (rnd() - 0.5) * 60, y: WATER_Y + 10, age: 0, life: 1 });
      sfx.plip();
    }
    if (G.waitT <= 0) {
      G.phase = 'bite';
      G.biteT = 0.9;
      setPrompt('❗ BITE! Press SPACE / click NOW!');
      splash(G.bobber.x, WATER_Y + 6, 18);
      sfx.bite();
    }
  } else if (G.phase === 'bite') {
    G.biteT -= dt;
    if (G.biteT <= 0) {
      G.phase = 'idle';
      toast('It spat the hook and left 🫧 — watch for the flash');
      sfx.escape();
      afterCast();
    }
  } else if (G.phase === 'fight' && G.fish) {
    const f = G.fish;
    f.moodT -= dt;
    if (f.moodT <= 0) {
      const r = rnd();
      f.mood = f.stamina < 0.35 ? (r < 0.62 ? 'rest' : 'cruise')
        : r < 0.42 ? 'run' : r < 0.72 ? 'cruise' : 'rest';
      f.moodT = f.mood === 'run' ? 1.1 + rnd() * 1.1 : f.mood === 'rest' ? 1.5 + rnd() * 1.3 : 1.6 + rnd() * 1.6;
      f.dashDir = rnd() < 0.55 ? 1 : -1;
      if (f.mood === 'run') { splash(f.x, WATER_Y + 6, 14); sfx.splash(true); }
    }
    const lineLimit = gearPower(1);
    const reeling = G.held;
    // tension: reeling loads the line (far more during a run), easing sheds it;
    // following the fish's dash with A/D sheds a little more
    let load = 0;
    if (reeling) load += (f.mood === 'run' ? 0.62 : f.mood === 'rest' ? 0.16 : 0.34) * f.strength / lineLimit;
    else load -= 0.5;
    if (f.mood === 'run') load += 0.13 * f.strength / lineLimit;
    if (G.follow !== 0) load += (G.follow === f.dashDir ? -0.16 : 0.1);
    G.tension = clamp(G.tension + load * dt, 0.04, 1.12);
    if (G.tension > 0.97) {
      G.snapT += dt;
      if (Math.random() < dt * 7) sfx.strain();
      if (G.snapT > 0.55) { sfx.snap(); loseFish('💥 The line snapped! Ease off during its runs — or buy a stronger line (B)'); return; }
    } else G.snapT = Math.max(0, G.snapT - dt * 2);
    // distance & stamina: the tug of war
    const reelRate = 13 * gearPower(0) * (f.mood === 'rest' ? 1.5 : f.mood === 'run' ? 0.25 : 1);
    if (reeling && G.tension > 0.18) {
      f.dist -= reelRate * dt;
      f.stamina -= dt * (f.mood === 'rest' ? 0.16 : 0.075) * (0.7 + G.tension * 0.6);
      clickAcc += dt * (5 + G.tension * 13);
      if (clickAcc > 1) { clickAcc = 0; sfx.click(); }
    }
    if (f.mood === 'run') f.dist += 7.5 * f.strength * dt;
    else if (!reeling) f.dist += 1.6 * dt;
    f.stamina = clamp(f.stamina, 0, 1);
    if (f.stamina <= 0.02) f.dist -= 16 * dt;   // spent fish comes to hand
    const targetX = clamp(372 + f.dist * 5.4, 420, 920);
    f.x += (targetX - f.x) * Math.min(1, dt * 3.2) + (f.mood === 'run' ? f.dashDir * 26 * dt : 0);
    f.x = clamp(f.x, 400, 928);
    f.dir = f.mood === 'run' && f.dashDir > 0 ? 1 : -1;
    const leap = f.mood === 'run' ? Math.abs(Math.sin(G.t * 3.4)) * 44 : 0;
    f.y = WATER_Y + 56 - leap + Math.sin(G.t * 2.2) * 9;
    f.tilt = (f.dir > 0 ? 0.16 : -0.16) * (f.mood === 'run' ? 1.5 : 0.7);
    if (f.dist >= 118) { sfx.escape(); loseFish('🌊 It ran past the lanterns and was gone — reel during its rests'); return; }
    if (f.dist <= 7) { landFish(); return; }
  } else if (G.phase === 'caught') {
    G.caughtT += dt;
    if (G.caughtT > 3.2) dismissCaught();
  }
}

// --------------------------------------------------------------------- input
function viewTransform() {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  return { scale, ox: (canvas.width - W * scale) / 2, oy: (canvas.height - H * scale) / 2 };
}
function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  const { scale, ox, oy } = viewTransform();
  return { x: (px - ox) / scale, y: (py - oy) / scale };
}

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = toGame(e);
  if (G.overlay === 'shop') {
    let y = 84 + 118;
    for (let gi = 0; gi < GEAR.length; gi++) {
      if (p.x > 120 + (LEDGER_X - 240) - 196 && p.x < 120 + (LEDGER_X - 240) - 60 && p.y > y + 26 && p.y < y + 78) { buyGear(gi); return; }
      if (p.y > y && p.y < y + 104) G.shopSel = gi;
      y += 118;
    }
    return;
  }
  if (G.overlay === 'dayend') { nextDay(); return; }
  if (G.overlay === 'caught') { dismissCaught(); return; }
  if (G.overlay) { G.overlay = null; return; }
  for (const b of BUTTONS) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.id.startsWith('spot')) chooseSpot(Number(b.id.slice(4)));
      else G.overlay = G.overlay === b.id ? null : b.id;
      return;
    }
  }
  press();
});
window.addEventListener('pointerup', () => release());

window.addEventListener('keydown', (e) => {
  if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
  ensureAudio();
  const k = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (k === 'a' || e.key === 'ArrowLeft') { if (G.overlay === 'shop') return; G.follow = -1; }
  else if (k === 'd' || e.key === 'ArrowRight') { if (G.overlay === 'shop') return; G.follow = 1; }
  else if (e.key === 'ArrowUp' && G.overlay === 'shop') G.shopSel = (G.shopSel + GEAR.length - 1) % GEAR.length;
  else if (e.key === 'ArrowDown' && G.overlay === 'shop') G.shopSel = (G.shopSel + 1) % GEAR.length;
  else if (e.key === 'Enter') {
    if (G.overlay === 'shop') buyGear(G.shopSel);
    else if (G.overlay === 'dayend') nextDay();
    else if (G.overlay === 'caught') dismissCaught();
  }
  else if (k === '1' || k === '2' || k === '3') chooseSpot(Number(k) - 1);
  else if (k === 'b') G.overlay = G.overlay === 'shop' ? null : 'shop';
  else if (k === 'l') G.overlay = G.overlay === 'log' ? null : 'log';
  else if (k === 'h') G.overlay = G.overlay === 'help' ? null : 'help';
  else if (k === 's') sellCatch();
  else if (k === 'm') toast(isMuted() || toggleMute() ? '🔇 Sound off' : '🔊 Sound on');
  else if (e.key === 'Escape') G.overlay = null;
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') release();
  const k = e.key.toLowerCase();
  if ((k === 'a' || e.key === 'ArrowLeft') && G.follow === -1) G.follow = 0;
  if ((k === 'd' || e.key === 'ArrowRight') && G.follow === 1) G.follow = 0;
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

// ------------------------------------------------------------- staged scenes
function seedLog(speciesIdx, kgs) {
  G.log = speciesIdx.map((si, i) => {
    const sp = SPECIES[si];
    const kg = kgs[i];
    return { species: sp, kg, value: Math.max(2, Math.round(kg * sp.price * (1 + sp.rarity * 0.12))) };
  });
  G.caught = G.log.length;
  G.dayWorth = G.log.reduce((a, e) => a + e.value, 0);
  G.unsold = G.dayWorth;
  G.bestKg = Math.max(...kgs);
  G.found = new Set(G.log.map((e) => e.species.id));
}

function stageShot(name) {
  G.t = 12.4;
  if (name === 'cover') {
    // dawn, mid-fight: water, taut line, fish breaking the surface, ledger full
    G.timeIdx = 0; G.spot = 0; G.coins = 148; G.castsLeft = 17;
    seedLog([0, 1, 3, 2], [0.24, 0.86, 1.42, 1.9]);
    G.questProg = 4;
    const sp = SPECIES[10]; // Gilded Sunfish, dawn's prize
    G.fish = { species: sp, kg: 1.86, value: 372, size: 216, x: 688, y: WATER_Y + 26, dir: -1, tilt: -0.2, dist: 38, stamina: 0.52, mood: 'run', moodT: 9, dashDir: 1, strength: 1.2 };
    G.phase = 'fight';
    G.tension = 0.68;
    setPrompt('🐟 Fish on! Hold to reel — ease off when it runs');
    splash(688, WATER_Y + 6, 26);
  } else if (name === 'shop') {
    G.timeIdx = 3; G.spot = 1; G.unlocked = [true, true, false];
    G.coins = 342; G.castsLeft = 11; G.gear = [1, 1, 0];
    seedLog([1, 2, 3, 5, 7], [0.92, 2.3, 1.6, 2.85, 1.74]);
    G.questIdx = 1; G.questProg = 1; G.questDone = true;
    G.overlay = 'shop'; G.shopSel = 2;
    setPrompt('');
  } else if (name === 'dusk') {
    G.timeIdx = 4; G.spot = 1; G.unlocked = [true, true, false];
    G.coins = 226; G.castsLeft = 6; G.gear = [1, 0, 1];
    seedLog([0, 1, 2, 4, 3, 7], [0.3, 1.02, 2.64, 3.4, 1.88, 2.81]);
    G.questIdx = 2; G.questProg = 1; G.questDone = true;
    G.lastCatch = G.log[G.log.length - 1];
    G.phase = 'caught'; G.overlay = 'caught';
    setPrompt('');
  } else if (name === 'night') {
    G.timeIdx = 5; G.spot = 2; G.unlocked = [true, true, true];
    G.coins = 518; G.castsLeft = 3; G.gear = [2, 2, 1];
    seedLog([1, 2, 5, 4, 6, 8, 9], [1.04, 2.9, 3.6, 4.2, 1.9, 6.8, 1.12]);
    G.questIdx = 3; G.questProg = Math.min(500, G.dayWorth);
    const sp = SPECIES[6]; // Lantern Eel under the lantern buoys
    G.fish = { species: sp, kg: 2.34, value: 178, size: 238, x: 726, y: WATER_Y + 44, dir: -1, tilt: -0.1, dist: 52, stamina: 0.64, mood: 'cruise', moodT: 9, dashDir: -1, strength: 1.3 };
    G.phase = 'fight';
    G.tension = 0.55;
    setPrompt('🏮 Lantern night at the Reef — something glowing is on!');
    splash(726, WATER_Y + 6, 20, '#bfe0ea');
  }
  // settle particles so the still frame has its spray
  for (const p of G.particles) { p.age = p.life * 0.35; p.x += p.vx * 0.22; p.y += p.vy * 0.22 + 26; }
}

function draw() {
  const { scale, ox, oy } = viewTransform();
  ctx.fillStyle = '#0a1626';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  render(ctx, G);
  ctx.restore();
}

if (shot) {
  stageShot(shot);
  draw();
  requestAnimationFrame(() => { draw(); window.__shotReady = true; });
} else {
  setPrompt('🎣 Hold SPACE or mouse to cast — land fish, fill the ledger, sell the day');
  say('Lantern Tide. Hold Space or the mouse to cast.');
  let last = performance.now();
  const frame = (now) => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
