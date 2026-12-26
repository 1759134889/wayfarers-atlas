// Wayfarer's Atlas — main loop and game state.
// Solmere is one continuous 5200x3800 world: walk it, ride Bramble, sail
// the Mirror lake, glide from the peaks, and relight the nine road-shrines.

import { WORLD, LANDMARKS, PEOPLE, QUESTS, TUNING, BOSS } from './config.js';
import { createBoss, createAtlasPages, bladeTier, updateBoss, hitBoss, collectAtlasPages } from './boss.js';
import { scatterScenery, scatterShards, roadLamps, biomeAt, isWater, roadDistance, elevationAt, collide } from './world.js';
import { buildTerrain, drawTerrain, drawRoute, drawShrineLight, routePath } from './render-terrain.js';
import {
  drawSceneryItem, drawPeak, drawLandmark, drawPerson, drawHorse, drawBoat,
  drawGlider, drawWolf, drawBoss, drawAtlasPage, drawShard, drawLamp, drawLabel, drawObjectiveBeacon,
} from './render-entities.js';
import { drawHud, drawFullMap, drawTitle, drawHelp, drawAtmosphere } from './hud.js';
import { currentObjective, nearestInteraction, repairShrine, talkToPerson, sideQuestTalk, pickupSideItem } from './quests.js';
import { createInput } from './input.js';
import { initAudio, toggleMute, ambientTick, sfx } from './audio.js';
import { stageShot } from './shots.js';
import { PEAKS } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const view = { w: 1280, h: 800 };
function resize() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const scenery = scatterScenery();
const lamps = roadLamps();
const terrain = buildTerrain();

const state = {
  screen: 'title',
  player: {
    x: 900, y: 2760, dir: 1, heading: -Math.PI / 2, mode: 'walk',
    speed: 0, altitude: 0, swing: 0, hurtCd: 0, stepAcc: 0,
  },
  horse: { x: 1010, y: 2680, dir: 1, coming: false },
  boat: { x: 2280, y: 1980, dir: 1 },
  wolves: [],
  boss: createBoss(),
  pages: createAtlasPages(),
  pagesFound: 0,
  maxHearts: 5,
  bladeName: 'Road Blade',
  bossDefeated: false,
  shardsList: scatterShards(),
  shards: 0,
  hearts: 5,
  stamina: 1,
  questIndex: 0,
  repaired: {},
  unlocks: { horse: false, boat: false, glider: false },
  sideActive: null,
  sideDone: {},
  sideItems: [],
  timeOfDay: TUNING.startTime,
  darkness: 0,
  golden: 0,
  dayLabel: 'Morning',
  weatherLabel: 'Clear skies',
  weather: 'none',
  zoom: 0.92,
  prompt: null,
  dialog: null,
  banner: null,
  objective: null,
  objectiveText: '',
  route: null,
  routeDirty: true,
  routeTimer: 0,
  modeLabel: 'On foot',
  fireworks: false,
  muted: false,
};

const cam = { x: 0, y: 0 };
const weatherParticles = [];
const sparks = [];
let elapsed = 0;
let wolfSpawnTimer = 0;
let saveTimer = 0;

function banner(text, seconds = 3.6) {
  state.banner = { text, from: elapsed, until: elapsed + seconds };
}

// First minute, taught in three banners instead of a help wall: goal,
// then the thread + shards, then the keys. Returning saves skip it.
const hints = [];
function beginGame() {
  state.screen = 'play';
  banner(QUESTS[state.questIndex]?.objective || 'The nine roads sing', 4);
  if (state.questIndex === 0 && state.shards === 0 && !shotName) {
    hints.push(
      { at: elapsed + 4.4, text: 'Follow the red thread — gold stars are star-shards' },
      { at: elapsed + 8.6, text: 'E talks & repairs · Space swings · M opens the map' },
    );
  }
}
function tickHints() {
  if (!hints.length || state.screen !== 'play' || state.dialog) return;
  if (elapsed >= hints[0].at) banner(hints.shift().text, 3.8);
}

function saveGame() {
  if (shotName) return;
  try {
    localStorage.setItem('wayfarers-atlas-save', JSON.stringify({
      questIndex: state.questIndex, repaired: state.repaired, shards: state.shards,
      hearts: state.hearts, maxHearts: state.maxHearts, unlocks: state.unlocks, sideDone: state.sideDone,
      pagesFound: state.pagesFound, bossDefeated: state.bossDefeated,
      pagesTaken: state.pages.map((pg) => pg.taken ? 1 : 0).join(''),
      x: state.player.x, y: state.player.y,
      taken: state.shardsList.map((s) => s.taken ? 1 : 0).join(''),
    }));
  } catch { /* private mode: play on without saving */ }
}

function loadGame() {
  if (shotName || params.has('fresh')) return;
  try {
    const raw = localStorage.getItem('wayfarers-atlas-save');
    if (!raw) return;
    const save = JSON.parse(raw);
    state.questIndex = save.questIndex || 0;
    state.repaired = save.repaired || {};
    state.shards = save.shards || 0;
    state.hearts = save.hearts || 5;
    state.maxHearts = save.maxHearts || 5;
    state.pagesFound = save.pagesFound || 0;
    state.bossDefeated = !!save.bossDefeated;
    if (state.bossDefeated) { state.boss.defeated = true; state.boss.hp = 0; }
    if (save.pagesTaken) state.pages.forEach((pg, i) => { pg.taken = save.pagesTaken[i] === '1'; });
    state.unlocks = save.unlocks || state.unlocks;
    state.sideDone = save.sideDone || {};
    if (save.x) { state.player.x = save.x; state.player.y = save.y; }
    if (save.taken) state.shardsList.forEach((s, i) => { s.taken = save.taken[i] === '1'; });
  } catch { /* corrupted save: start fresh */ }
}
loadGame();
if (shotName) stageShot(state, shotName);

function sunState() {
  const t = state.timeOfDay;
  const elevation = Math.sin(((t - 0.25) / 0.5) * Math.PI);
  state.darkness = Math.max(0, Math.min(1, 0.5 - elevation * 0.9));
  state.golden = elevation > -0.08 && elevation < 0.38 ? 1 - Math.abs(elevation - 0.15) / 0.3 : 0;
  state.golden = Math.max(0, Math.min(1, state.golden));
  state.dayLabel = t < 0.22 ? 'Deep night' : t < 0.30 ? 'Dawn' : t < 0.44 ? 'Morning'
    : t < 0.58 ? 'Midday' : t < 0.68 ? 'Afternoon' : t < 0.76 ? 'Golden hour'
    : t < 0.83 ? 'Dusk' : 'Night';
  const angle = ((t - 0.25) / 0.5) * Math.PI;
  return { dx: Math.cos(angle) * (elevation > 0 ? 1 : 0.2), dy: 0.4 };
}

function weatherFor(biome) {
  const cycle = Math.floor(elapsed / 75) % 3;
  if (biome === 'snow') return ['snow', 'Snowfall'];
  if (biome === 'volcano' || biome === 'ash') return ['ash', 'Ash drifting'];
  if (biome === 'desert' || biome === 'canyon') return cycle === 0 ? ['sand', 'Sand gusts'] : ['none', 'Dry heat'];
  if (biome === 'swamp') return cycle !== 2 ? ['rain', 'Bog rain'] : ['none', 'Frog chorus'];
  if (biome === 'coast' || biome === 'water') return cycle === 1 ? ['rain', 'Sea squall'] : ['none', 'Salt breeze'];
  if (biome === 'forest') return ['petal', 'Petal fall'];
  return state.darkness > 0.55 ? ['spark', 'Fireflies'] : ['none', 'Clear skies'];
}

function updateWeather(dt) {
  const biome = biomeAt(state.player.x, state.player.y);
  const [kind, label] = weatherFor(biome);
  state.weather = kind;
  state.weatherLabel = label;
  const target = kind === 'none' ? 0 : kind === 'rain' ? 190 : 120;
  while (weatherParticles.length < target) {
    weatherParticles.push({
      kind, x: Math.random() * view.w, y: Math.random() * view.h,
      r: 1.4 + Math.random() * 2.4, rot: Math.random() * 6.28,
      vx: 0, vy: 0, phase: Math.random() * 6.28,
    });
  }
  weatherParticles.length = Math.min(weatherParticles.length, Math.max(target, 0));
  for (const p of weatherParticles) {
    p.kind = kind;
    if (kind === 'rain') { p.y += 620 * dt; p.x -= 130 * dt; }
    else if (kind === 'snow') { p.y += 62 * dt; p.x += Math.sin(elapsed * 1.6 + p.phase) * 34 * dt; }
    else if (kind === 'petal') { p.y += 44 * dt; p.x += (26 + Math.sin(elapsed * 2 + p.phase) * 30) * dt; p.rot += dt * 2.4; }
    else if (kind === 'ash') { p.y += 38 * dt; p.x += (18 + Math.sin(elapsed + p.phase) * 22) * dt; }
    else if (kind === 'sand') { p.x += 430 * dt; p.y += 42 * dt; }
    else if (kind === 'spark') {
      p.x += Math.sin(elapsed * 0.9 + p.phase) * 26 * dt;
      p.y += Math.cos(elapsed * 1.2 + p.phase) * 20 * dt;
      p.color = Math.sin(elapsed * 3 + p.phase) > 0 ? '#ffe66d' : 'rgba(255,230,140,0.25)';
    }
    if (p.y > view.h + 24) { p.y = -20; p.x = Math.random() * view.w; }
    if (p.x > view.w + 30) { p.x = -24; p.y = Math.random() * view.h; }
    if (p.x < -30) { p.x = view.w + 24; p.y = Math.random() * view.h; }
    if (p.y < -30) p.y = view.h + 20;
  }
}

function burst(x, y, color, count = 26, power = 190) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28, v = (0.3 + Math.random() * 0.7) * power;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, life: 0.9 + Math.random() * 0.7, color, r: 2 + Math.random() * 3 });
  }
}

function nearestLand(x, y) {
  for (let r = 24; r < 520; r += 24) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.28;
      const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      if (!isWater(nx, ny)) return { x: nx, y: ny };
    }
  }
  return { x: 900, y: 2760 };
}

function tryMove(nx, ny) {
  const p = state.player;
  const onBridge = roadDistance(nx, ny) < 42;
  if (p.mode === 'boat') {
    if (isWater(nx, ny) || onBridge) { p.x = nx; p.y = ny; }
    return;
  }
  if (p.mode === 'glide') { p.x = nx; p.y = ny; return; }
  if (isWater(nx, ny) && !onBridge) {
    if (!isWater(nx, p.y) || roadDistance(nx, p.y) < 42) p.x = nx;
    else if (!isWater(p.x, ny) || roadDistance(p.x, ny) < 42) p.y = ny;
    return;
  }
  p.x = nx; p.y = ny;
}

function updatePlayer(dt) {
  const p = state.player;
  const move = input.moveVector();
  const moving = move.x !== 0 || move.y !== 0;
  let speed = 0;
  if (p.mode === 'walk') {
    const sprint = input.sprinting() && state.stamina > 0.02 && moving;
    speed = sprint ? TUNING.sprintSpeed : TUNING.walkSpeed;
    if (roadDistance(p.x, p.y) < 46) speed *= 1.18;
    if (biomeAt(p.x, p.y) === 'snow') speed *= 0.82;
    if (biomeAt(p.x, p.y) === 'swamp') speed *= 0.85;
    state.stamina = Math.max(0, Math.min(1, state.stamina + (sprint ? -dt * 0.34 : dt * 0.22)));
    state.modeLabel = sprint ? 'Sprinting' : 'On foot';
  } else if (p.mode === 'horse') {
    speed = TUNING.horseSpeed * (roadDistance(p.x, p.y) < 46 ? 1.12 : 0.88);
    state.modeLabel = 'Riding Bramble';
    state.stamina = Math.min(1, state.stamina + dt * 0.3);
  } else if (p.mode === 'boat') {
    speed = TUNING.boatSpeed;
    state.modeLabel = 'Sailing the skiff';
  } else if (p.mode === 'glide') {
    speed = TUNING.glideSpeed;
    state.modeLabel = `Gliding · altitude ${Math.max(0, Math.round(p.altitude))}m`;
    p.altitude -= dt * 26;
    if (moving) p.heading = Math.atan2(move.y, move.x);
    const vx = Math.cos(p.heading) * speed, vy = Math.sin(p.heading) * speed;
    tryMove(p.x + vx * dt, p.y + vy * dt);
    p.speed = speed;
    p.dir = Math.cos(p.heading) >= 0 ? 1 : -1;
    if (p.altitude <= 0) landGlider();
    return;
  }
  if (moving) {
    p.heading = Math.atan2(move.y, move.x);
    p.dir = move.x < -0.1 ? -1 : move.x > 0.1 ? 1 : p.dir;
    tryMove(p.x + move.x * speed * dt, p.y + move.y * speed * dt);
    p.speed = speed;
    p.stepAcc += speed * dt;
    const stride = p.mode === 'horse' ? 150 : 92;
    if (p.stepAcc > stride) {
      p.stepAcc = 0;
      if (p.mode === 'horse') { sfx.hoof(); burst(p.x - p.dir * 34, p.y + 4, 'rgba(210,180,140,0.8)', 5, 60); }
      else if (p.mode === 'walk') sfx.step();
    }
  } else {
    p.speed = Math.max(0, p.speed - dt * 900);
  }
  const fixed = collide(p.x, p.y, p.mode === 'horse' ? 26 : 15, scenery);
  p.x = fixed.x; p.y = fixed.y;
  if (p.mode === 'horse') { state.horse.x = p.x; state.horse.y = p.y; state.horse.dir = p.dir; }
  if (p.mode === 'boat') { state.boat.x = p.x; state.boat.y = p.y; state.boat.dir = p.dir; }
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  p.swing = Math.max(0, p.swing - dt * 3.4);
}

function landGlider() {
  const p = state.player;
  p.mode = 'walk';
  p.altitude = 0;
  if (isWater(p.x, p.y) && roadDistance(p.x, p.y) >= 42) {
    const land = nearestLand(p.x, p.y);
    p.x = land.x; p.y = land.y;
    sfx.splash();
    banner('A wet landing — the shore it is', 2.4);
  } else {
    burst(p.x, p.y, 'rgba(210,180,140,0.9)', 16, 110);
  }
}

function updateHorseWhistle(dt) {
  const h = state.horse, p = state.player;
  if (!h.coming || p.mode === 'horse') return;
  const dx = p.x - h.x, dy = p.y - h.y, d = Math.hypot(dx, dy);
  if (d < 70) { h.coming = false; return; }
  const sp = 560;
  h.x += (dx / d) * sp * dt; h.y += (dy / d) * sp * dt;
  h.dir = dx >= 0 ? 1 : -1;
  if (Math.random() < dt * 9) burst(h.x - h.dir * 34, h.y + 4, 'rgba(210,180,140,0.8)', 4, 60);
}

function updateWolves(dt) {
  const p = state.player;
  wolfSpawnTimer -= dt;
  const night = state.darkness > 0.55;
  if (night && state.wolves.length < TUNING.wolfNightCount && wolfSpawnTimer <= 0 && state.screen === 'play') {
    wolfSpawnTimer = 7;
    const a = Math.random() * 6.28, r = 620 + Math.random() * 260;
    const x = Math.max(60, Math.min(WORLD.width - 60, p.x + Math.cos(a) * r));
    const y = Math.max(60, Math.min(WORLD.height - 60, p.y + Math.sin(a) * r));
    if (!isWater(x, y)) state.wolves.push({ x, y, dir: 1, speed: 0, flee: 0, hitCd: 0 });
  }
  if (!night && state.darkness < 0.25) state.wolves = state.wolves.filter((w) => w.flee > 0);
  for (const w of state.wolves) {
    const dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy) || 1;
    let nearLitShrine = false;
    for (const lm of LANDMARKS)
      if (state.repaired[lm.id] && Math.hypot(w.x - lm.x, w.y - lm.y) < 430) nearLitShrine = true;
    w.hitCd = Math.max(0, w.hitCd - dt);
    if (w.flee > 0) {
      w.flee -= dt;
      w.speed = 430;
      w.x -= (dx / d) * w.speed * dt; w.y -= (dy / d) * w.speed * dt;
      w.dir = dx > 0 ? -1 : 1;
    } else if (p.mode === 'glide' || p.mode === 'boat' || nearLitShrine || d > 980) {
      w.speed = Math.max(0, w.speed - dt * 300);
      if (nearLitShrine) { w.x -= (dx / d) * 190 * dt; w.y -= (dy / d) * 190 * dt; }
    } else {
      w.speed = p.mode === 'horse' ? 470 : 262;
      w.x += (dx / d) * w.speed * dt; w.y += (dy / d) * w.speed * dt;
      w.dir = dx >= 0 ? 1 : -1;
      if (d < 46 && w.hitCd <= 0 && p.hurtCd <= 0) {
        w.hitCd = 1.6; p.hurtCd = 1.1;
        const stolen = Math.min(3, state.shards);
        state.shards -= stolen;
        state.hearts = Math.max(0, state.hearts - 1);
        sfx.hurt();
        burst(p.x, p.y - 30, '#e63946', 18, 150);
        banner(stolen ? `A wolf snatched ${stolen} star-shards!` : 'A wolf lunged at you!', 2.6);
        const kb = 130;
        tryMove(p.x + (dx / d) * kb, p.y + (dy / d) * kb);
        if (state.hearts <= 0) faint();
      }
    }
    const fixed = collide(w.x, w.y, 16, scenery);
    w.x = fixed.x; w.y = fixed.y;
  }
  state.wolves = state.wolves.filter((w) => w.flee > -2 && Math.hypot(w.x - p.x, w.y - p.y) < 2400);
}

function faint() {
  const p = state.player;
  p.x = 900; p.y = 2760; p.mode = 'walk'; p.altitude = 0;
  state.hearts = state.maxHearts;
  state.shards = Math.max(0, state.shards - 5);
  state.wolves = [];
  banner('You wake in Meadowfast, purse lighter', 3.6);
  state.routeDirty = true;
}

function swingSword() {
  const p = state.player;
  if (p.mode === 'boat' || p.mode === 'glide') return;
  p.swing = 1;
  sfx.swing();
  const aim = Math.atan2(input.mouse.y - view.h / 2, input.mouse.x - view.w / 2);
  const reach = bladeTier(state).reach;
  const bossDist = Math.hypot(state.boss.x - p.x, state.boss.y - p.y);
  const bossAng = Math.atan2(state.boss.y - p.y, state.boss.x - p.x);
  let bossDiff = Math.abs(bossAng - aim);
  if (bossDiff > Math.PI) bossDiff = Math.PI * 2 - bossDiff;
  if (bossDist < reach + 46 && bossDiff < 1.35) {
    const result = hitBoss(state);
    if (result) {
      sfx.wolfHit();
      burst(state.boss.x, state.boss.y - 60, result.defeated ? '#ffd166' : '#ff8fab',
        result.defeated ? 90 : 22, result.defeated ? 340 : 170);
      if (result.defeated) {
        state.bossDefeated = true;
        state.fireworks = true;
        banner(BOSS.victory, 5);
        sfx.finale(); saveGame();
      } else {
        banner(`Nyxmaw ${result.damage === 2 ? 'reels' : 'snarls'} — ${result.hp} HP left`, 1.8);
      }
    }
  }
  for (const w of state.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    const ang = Math.atan2(w.y - p.y, w.x - p.x);
    let diff = Math.abs(ang - aim);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (d < reach && diff < 1.25 && w.flee <= 0) {
      w.flee = 4;
      sfx.wolfHit();
      burst(w.x, w.y - 24, '#ffd166', 16, 140);
      state.shardsList.push({ x: w.x, y: w.y + 10, taken: false, phase: Math.random() * 6 });
      banner('The wolf flees, dropping a star-shard', 2.4);
    }
  }
}

function doInteraction() {
  const it = nearestInteraction(state);
  if (!it) return;
  const p = state.player;
  if (it.kind === 'dismount') {
    p.mode = 'walk';
    const land = nearestLand(p.x, p.y);
    if (isWater(p.x, p.y)) { p.x = land.x; p.y = land.y; }
    sfx.mount();
  } else if (it.kind === 'leaveBoat') {
    const land = nearestLand(p.x, p.y);
    p.x = land.x; p.y = land.y; p.mode = 'walk';
    sfx.splash();
  } else if (it.kind === 'mount') {
    p.mode = 'horse'; p.x = state.horse.x; p.y = state.horse.y;
    sfx.mount();
    banner('Bramble tosses his mane — ride!', 2.2);
  } else if (it.kind === 'board') {
    p.mode = 'boat'; p.x = state.boat.x; p.y = state.boat.y;
    sfx.splash();
    banner('The skiff pushes off', 2.2);
  } else if (it.kind === 'talk') {
    sfx.talk();
    const main = talkToPerson(state, it.person);
    const side = sideQuestTalk(state, it.person);
    state.dialog = { name: it.person.name, text: side ? side.text : it.person.line };
    if (main.banner) banner(main.banner, 4);
    else if (side && side.banner) banner(side.banner, 3.4);
    if (main.advanced || side) { state.routeDirty = true; saveGame(); }
  } else if (it.kind === 'repair') {
    const result = repairShrine(state, it.landmark);
    if (!result.ok) { sfx.denied(); return; }
    sfx.shrine();
    burst(it.landmark.x, it.landmark.y - 60, '#ffd166', 60, 280);
    burst(it.landmark.x, it.landmark.y - 60, '#fff3c4', 34, 190);
    banner(result.banner, 4.4);
    if (result.finale) { sfx.finale(); state.fireworks = true; }
    else if (result.advanced) setTimeout(() => sfx.quest(), 500);
    state.hearts = Math.min(state.maxHearts, state.hearts + 2);
    state.routeDirty = true;
    saveGame();
  } else if (it.kind === 'pickup') {
    const result = pickupSideItem(state, it.item);
    sfx.shard();
    burst(it.item.x, it.item.y - 16, '#ffd166', 22, 150);
    banner(result.banner, 3);
    state.routeDirty = true;
  }
}

function handleKeys() {
  for (const key of input.drainPressed()) {
    initAudio();
    if (state.screen === 'title') {
      if (key === 'enter' || key === ' ') beginGame();
      continue;
    }
    if (key === 'm') state.screen = state.screen === 'map' ? 'play' : 'map';
    else if (key === 'h') state.screen = state.screen === 'help' ? 'play' : 'help';
    else if (key === 'escape') state.screen = 'play';
    else if (key === 'n') { state.muted = toggleMute(); banner(state.muted ? 'Sound off' : 'Sound on', 1.6); }
    else if (state.screen !== 'play') continue;
    else if (key === 'e') {
      if (state.dialog) state.dialog = null;
      else doInteraction();
    } else if (key === 'f') {
      const p = state.player;
      if (p.mode === 'glide') landGlider();
      else if (state.unlocks.glider && p.mode === 'walk') {
        p.mode = 'glide';
        p.altitude = 70 + elevationAt(p.x, p.y) * 300;
        sfx.glide();
        banner('Wind-wings catch the air', 2.2);
      } else if (!state.unlocks.glider) {
        sfx.denied();
        banner('Wind-wings come with the Echo Span shrine', 2.6);
      }
    } else if (key === 'r') {
      if (state.unlocks.horse && state.player.mode === 'walk') {
        state.horse.coming = true;
        banner('You whistle — Bramble is coming', 2.2);
      }
    } else if (key === ' ') swingSword();
  }
  if (input.takeClick()) {
    initAudio();
    if (state.screen === 'title') beginGame(); else if (state.dialog) state.dialog = null;
    else if (state.screen === 'play') swingSword();
  }
  const wheel = input.takeWheel();
  if (wheel) state.zoom = Math.max(0.52, Math.min(1.35, state.zoom * (wheel > 0 ? 0.9 : 1.11)));
}

function updateObjectiveAndRoute(dt) {
  const objective = currentObjective(state);
  state.objective = objective;
  state.objectiveText = objective ? objective.text : '';
  state.routeTimer -= dt;
  if (objective && (state.routeDirty || state.routeTimer <= 0)) {
    state.route = routePath(state.player, objective);
    state.routeDirty = false;
    state.routeTimer = 1.2;
  }
  if (!objective) state.route = null;
}

function updateShards() {
  const p = state.player;
  if (p.mode === 'glide' && p.altitude > 60) return;
  for (const shard of state.shardsList) {
    if (shard.taken) continue;
    if (Math.abs(shard.x - p.x) > 54 || Math.abs(shard.y - p.y) > 54) continue;
    if (Math.hypot(shard.x - p.x, shard.y - p.y) < 46) {
      shard.taken = true;
      state.shards++;
      sfx.shard();
      burst(shard.x, shard.y - 16, '#ffd166', 14, 120);
    }
  }
}

function updateSparks(dt) {
  for (const s of sparks) {
    s.life -= dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.vy += 260 * dt;
  }
  for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);
  if (state.fireworks && Math.random() < dt * 2.2) {
    const lm = LANDMARKS[Math.floor(Math.random() * LANDMARKS.length)];
    const near = Math.hypot(lm.x - state.player.x, lm.y - state.player.y) < 1500 ? lm : state.player;
    burst(near.x + (Math.random() - 0.5) * 500, near.y - 260 - Math.random() * 160,
      ['#ffd166', '#ff8fab', '#7bc96f', '#6ec6ff', '#c77dff'][Math.floor(Math.random() * 5)], 44, 300);
  }
}

function update(dt) {
  elapsed += dt;
  handleKeys();
  tickHints();
  if (state.screen === 'title') {
    state.timeOfDay = 0.715;
    const t = elapsed * 0.05;
    cam.x = 900 + Math.sin(t) * 260 - view.w / state.zoom / 2;
    cam.y = 2560 + Math.cos(t * 0.8) * 150 - view.h / state.zoom / 2;
  } else if (state.screen === 'play') {
    if (!shotName) {
      state.timeOfDay = (state.timeOfDay + dt / TUNING.dayLength) % 1;
      updatePlayer(dt);
      updateHorseWhistle(dt);
      updateWolves(dt);
      updateShards();
      const pageHit = collectAtlasPages(state);
      if (pageHit) {
        sfx.shard();
        burst(pageHit.page.x, pageHit.page.y - 24, '#f3e5c3', 24, 150);
        banner(pageHit.milestone
          ? `Atlas Page ${pageHit.found}/${pageHit.total} — the road mends a heart`
          : `Lost Atlas Page ${pageHit.found}/${pageHit.total}`, 2.8);
        saveGame();
      }
      const bossEvents = updateBoss(state, dt, {
        knockback: (kx, ky) => tryMove(state.player.x + kx * 170, state.player.y + ky * 170),
        faint,
      });
      if (bossEvents.woke) { sfx.wolfHit(); banner(BOSS.intro, 4); }
      if (bossEvents.summoned) banner('Nyxmaw calls the gloam pack!', 3);
      if (bossEvents.hitPlayer) {
        sfx.hurt();
        burst(state.player.x, state.player.y - 34, '#e63946', 26, 190);
        banner(bossEvents.hitPlayer.stolen
          ? `Nyxmaw devoured ${bossEvents.hitPlayer.stolen} star-shards!`
          : 'Nyxmaw’s jaws snap shut!', 2.8);
      }
    }
    const it = nearestInteraction(state);
    state.prompt = state.dialog ? null : it ? it.prompt : null;
    saveTimer -= dt;
    if (saveTimer <= 0) { saveTimer = 9; saveGame(); }
  }
  sunState();
  state.bladeName = bladeTier(state).name;
  updateObjectiveAndRoute(dt);
  updateWeather(dt);
  updateSparks(dt);
  ambientTick(dt, state.darkness, biomeAt(state.player.x, state.player.y));
  if (state.screen !== 'title') {
    const lookX = (input.mouse.x - view.w / 2) * 0.14;
    const lookY = (input.mouse.y - view.h / 2) * 0.14;
    const tx = state.player.x + lookX - view.w / state.zoom / 2;
    const ty = state.player.y + lookY - view.h / state.zoom / 2;
    const k = shotName ? 1 : Math.min(1, dt * 5.2);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }
  cam.x = Math.max(-160, Math.min(WORLD.width - view.w / state.zoom + 160, cam.x));
  cam.y = Math.max(-160, Math.min(WORLD.height - view.h / state.zoom + 160, cam.y));
}

function drawWorld(sun) {
  const zoom = state.zoom;
  const viewWorld = { w: view.w / zoom, h: view.h / zoom };
  ctx.save();
  ctx.scale(zoom, zoom);
  drawTerrain(ctx, terrain, cam, viewWorld, elapsed);
  drawShrineLight(ctx, state.repaired, cam, viewWorld, Math.max(state.darkness, 0.35));
  if (state.screen !== 'title') drawRoute(ctx, state.route, cam, elapsed);

  const inView = (x, y, pad = 220) =>
    x > cam.x - pad && x < cam.x + viewWorld.w + pad && y > cam.y - pad && y < cam.y + viewWorld.h + pad;

  for (const shard of state.shardsList) {
    if (!shard.taken && inView(shard.x, shard.y, 80))
      drawShard(ctx, shard.x - cam.x, shard.y - cam.y, elapsed, shard.phase);
  }
  for (const page of state.pages) {
    if (!page.taken && inView(page.x, page.y, 90))
      drawAtlasPage(ctx, page.x - cam.x, page.y - cam.y, elapsed, page.id);
  }
  for (const item of state.sideItems) {
    if (!item.taken && inView(item.x, item.y, 100)) {
      drawShard(ctx, item.x - cam.x, item.y - cam.y, elapsed, 2);
      drawLabel(ctx, item.x - cam.x, item.y - cam.y - 52, 'Quest item', '#ff8fab');
    }
  }

  const drawables = [];
  for (const it of scenery)
    if (inView(it.x, it.y, 180)) drawables.push({ y: it.y, draw: () => drawSceneryItem(ctx, it, it.x - cam.x, it.y - cam.y, elapsed, sun) });
  for (const peak of PEAKS)
    if (inView(peak.x, peak.y, peak.r + 200))
      drawables.push({ y: peak.y + 30, draw: () => drawPeak(ctx, peak, peak.x - cam.x, peak.y - cam.y, elapsed, sun) });
  for (const lamp of lamps)
    if (inView(lamp.x, lamp.y, 120))
      drawables.push({ y: lamp.y, draw: () => drawLamp(ctx, lamp.x - cam.x, lamp.y - cam.y, !!state.repaired[lamp.shrine], elapsed) });
  for (const lm of LANDMARKS)
    if (inView(lm.x, lm.y, 560))
      drawables.push({ y: lm.y + 46, draw: () => drawLandmark(ctx, lm, lm.x - cam.x, lm.y - cam.y, state, elapsed, sun) });
  for (const person of PEOPLE)
    if (inView(person.x, person.y, 160))
      drawables.push({ y: person.y, draw: () => {
        drawPerson(ctx, person.x - cam.x, person.y - cam.y,
          { coat: person.coat, hat: person.hat, dir: state.player.x >= person.x ? 1 : -1, moving: 0 }, elapsed, sun);
        if (Math.hypot(person.x - state.player.x, person.y - state.player.y) < 330)
          drawLabel(ctx, person.x - cam.x, person.y - cam.y - 104, person.name, '#7bc96f');
      } });
  if (state.player.mode !== 'horse' && state.unlocks.horse && inView(state.horse.x, state.horse.y, 200))
    drawables.push({ y: state.horse.y, draw: () =>
      drawHorse(ctx, state.horse.x - cam.x, state.horse.y - cam.y, state.horse.dir,
        state.horse.coming ? 560 : 0, elapsed, sun, false) });
  if (state.player.mode !== 'boat' && inView(state.boat.x, state.boat.y, 220))
    drawables.push({ y: state.boat.y, draw: () =>
      drawBoat(ctx, state.boat.x - cam.x, state.boat.y - cam.y, state.boat.dir, 0, elapsed, sun, false) });
  for (const w of state.wolves)
    if (inView(w.x, w.y, 160))
      drawables.push({ y: w.y, draw: () => drawWolf(ctx, w.x - cam.x, w.y - cam.y, w.dir, w.speed, elapsed, sun) });
  if (!state.boss.defeated && inView(state.boss.x, state.boss.y, 320))
    drawables.push({ y: state.boss.y, draw: () => {
      drawBoss(ctx, state.boss, state.boss.x - cam.x, state.boss.y - cam.y, elapsed, sun);
      if (state.boss.awake)
        drawLabel(ctx, state.boss.x - cam.x, state.boss.y - cam.y - 150, BOSS.name, '#ff5964');
    } });

  const p = state.player;
  drawables.push({ y: p.y + (p.mode === 'glide' ? 400 : 2), draw: () => {
    const x = p.x - cam.x, y = p.y - cam.y;
    if (p.hurtCd > 0.55 && Math.floor(elapsed * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    if (p.mode === 'horse') drawHorse(ctx, x, y, p.dir, p.speed, elapsed, sun, true);
    else if (p.mode === 'boat') drawBoat(ctx, x, y, p.dir, p.speed, elapsed, sun, true);
    else if (p.mode === 'glide') drawGlider(ctx, x, y - p.altitude * 0.55, p.dir, p.altitude, elapsed, sun);
    else {
      drawPerson(ctx, x, y, {
        coat: '#d64550', hat: '#7a4a21', dir: p.dir,
        moving: p.speed > 20 ? 1 : 0, scale: 1.06, scarf: '#ffd166',
      }, elapsed, sun);
      // Sword, resting or mid-swing toward the mouse.
      const aim = Math.atan2(input.mouse.y - view.h / 2, input.mouse.x - view.w / 2);
      const swingA = p.swing > 0 ? aim - 1.5 + (1 - p.swing) * 2.6 : (p.dir > 0 ? 0.7 : Math.PI - 0.7);
      const hx = x + p.dir * 15, hy = y - 34;
      ctx.strokeStyle = bladeTier(state).color; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(swingA) * 42, hy + Math.sin(swingA) * 42); ctx.stroke();
      ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(hx - Math.cos(swingA) * 8, hy - Math.sin(swingA) * 8);
      ctx.lineTo(hx + Math.cos(swingA) * 6, hy + Math.sin(swingA) * 6); ctx.stroke();
      if (p.swing > 0.25) {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(x, y - 34, 52, swingA - 0.7, swingA + 0.25); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } });

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life));
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x - cam.x, s.y - cam.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (state.objective && state.screen === 'play')
    drawObjectiveBeacon(ctx, state.objective.x - cam.x, state.objective.y - cam.y, elapsed);

  for (const lm of LANDMARKS) {
    if (!inView(lm.x, lm.y, 120)) continue;
    const dist = Math.hypot(lm.x - p.x, lm.y - p.y);
    if (dist < 1050 || state.zoom < 0.7)
      drawLabel(ctx, lm.x - cam.x, lm.y - cam.y - (lm.kind === 'harbor' ? 258 : lm.kind === 'cloister' ? 282 : 158),
        lm.name, state.repaired[lm.id] ? '#ffd166' : 'rgba(200,200,200,0.8)');
  }
  ctx.restore();
}

function render() {
  const sun = sunState();
  ctx.fillStyle = '#1d2a1e';
  ctx.fillRect(0, 0, view.w, view.h);
  drawWorld(sun);
  drawAtmosphere(ctx, state, view, elapsed, weatherParticles);
  if (state.screen === 'title') drawTitle(ctx, view, elapsed);
  else if (state.screen === 'map') drawFullMap(ctx, state, view, terrain, elapsed);
  else if (state.screen === 'help') { drawHud(ctx, state, view, terrain, elapsed); drawHelp(ctx, view); }
  else drawHud(ctx, state, view, terrain, elapsed);
}

let last = performance.now();
let frameErrors = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  try {
    update(dt);
    render();
  } catch (err) {
    // Never let one bad frame kill the loop; report the first few only.
    if (frameErrors++ < 3) console.error('frame error', err);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: lets a headless check confirm the world booted and plays.
window.__atlas = { state, sceneryCount: scenery.length, shardCount: state.shardsList.length };
