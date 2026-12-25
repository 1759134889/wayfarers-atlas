// World generation: deterministic terrain queries and scattered scenery.
// A seeded RNG makes Solmere identical on every load, so screenshots and
// saves always describe the same country.

import { WORLD, BIOME_SEEDS, LAKE, SEA, RIVER, ROADS, LANDMARKS, PEAKS } from './config.js';

/** Small fast seeded RNG (mulberry32). */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth value noise in [0,1], used to warp biome borders and speckle ground. */
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const h = (i, j) => {
    let n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return h(xi, yi) * (1 - u) * (1 - v) + h(xi + 1, yi) * u * (1 - v)
       + h(xi, yi + 1) * (1 - u) * v + h(xi + 1, yi + 1) * u * v;
}

function inEllipse(x, y, e, grow = 0) {
  const dx = (x - e.x) / (e.rx + grow), dy = (y - e.y) / (e.ry + grow);
  return dx * dx + dy * dy < 1;
}

function distToSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}

/** Distance to the nearest road centreline (for drawing and speed bonuses). */
export function roadDistance(x, y) {
  let best = Infinity;
  for (const road of ROADS)
    for (let i = 0; i < road.length - 1; i++)
      best = Math.min(best, distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]));
  return best;
}

export function isWater(x, y) {
  if (inEllipse(x, y, LAKE) || inEllipse(x, y, SEA)) return true;
  for (let i = 0; i < RIVER.length - 1; i++)
    if (distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]) < 46) return true;
  return false;
}

/** Shore band just outside the water, painted as wet sand. */
export function isShore(x, y) {
  if (isWater(x, y)) return false;
  return inEllipse(x, y, LAKE, 34) || inEllipse(x, y, SEA, 40);
}

/** Which biome paints this point; water and shore override the seed field. */
export function biomeAt(x, y) {
  if (isWater(x, y)) return 'water';
  if (isShore(x, y)) return 'coast';
  const warp = (noise2(x / 620, y / 620) - 0.5) * 520;
  let best = 'grass', bestD = Infinity;
  for (const s of BIOME_SEEDS) {
    const d = Math.hypot(x - s.x, y - s.y) + warp * Math.sin(Math.atan2(y - s.y, x - s.x) * 2);
    if (d < bestD) { bestD = d; best = s.biome; }
  }
  return best;
}

/** Ground height 0..1: peaks raise it, which the glider and shadows read. */
export function elevationAt(x, y) {
  let e = noise2(x / 900, y / 900) * 0.18;
  for (const p of PEAKS) {
    const d = Math.hypot(x - p.x, y - p.y) / p.r;
    if (d < 1.4) e = Math.max(e, (1 - d / 1.4) * (p.h / 300));
  }
  return Math.min(1, e);
}

const SCATTER_BY_BIOME = {
  grass:   [['tree', 0.16], ['pine', 0.05], ['flowers', 0.30], ['grassTuft', 0.34], ['rock', 0.06], ['bush', 0.09]],
  forest:  [['pine', 0.42], ['tree', 0.22], ['fern', 0.18], ['mushroom', 0.06], ['rock', 0.06], ['bush', 0.06]],
  snow:    [['snowPine', 0.34], ['rock', 0.14], ['iceRock', 0.10], ['grassTuft', 0.08], ['snowman', 0.012]],
  desert:  [['cactus', 0.20], ['rock', 0.20], ['bones', 0.05], ['grassTuft', 0.22], ['dune', 0.20]],
  canyon:  [['mesaRock', 0.24], ['rock', 0.26], ['cactus', 0.12], ['grassTuft', 0.20]],
  volcano: [['lavaRock', 0.30], ['rock', 0.30], ['ashTree', 0.16]],
  ash:     [['ashTree', 0.26], ['rock', 0.24], ['grassTuft', 0.18]],
  swamp:   [['swampTree', 0.30], ['reeds', 0.30], ['mushroom', 0.12], ['fern', 0.16]],
  coast:   [['palm', 0.22], ['rock', 0.12], ['grassTuft', 0.24], ['shells', 0.14]],
};

function pickKind(rng, table) {
  let r = rng();
  for (const [kind, w] of table) { if (r < w) return kind; r -= w; }
  return null;
}

const SOLID = new Set(['tree', 'pine', 'snowPine', 'swampTree', 'ashTree', 'palm', 'cactus', 'rock', 'mesaRock', 'lavaRock', 'iceRock']);

/**
 * Scatter ~5200 scenery items. Items near roads, shrines and water are
 * thinned so routes stay readable and walkable.
 */
export function scatterScenery() {
  const rng = makeRng(20261224);
  const items = [];
  for (let i = 0; i < 9000 && items.length < 5200; i++) {
    const x = 60 + rng() * (WORLD.width - 120);
    const y = 60 + rng() * (WORLD.height - 120);
    const biome = biomeAt(x, y);
    if (biome === 'water') continue;
    if (roadDistance(x, y) < 52) continue;
    let nearShrine = false;
    for (const lm of LANDMARKS) if (Math.hypot(x - lm.x, y - lm.y) < 150) { nearShrine = true; break; }
    if (nearShrine && rng() < 0.82) continue;
    const table = SCATTER_BY_BIOME[biome] || SCATTER_BY_BIOME.grass;
    const kind = pickKind(rng, table);
    if (!kind) continue;
    items.push({ kind, x, y, s: 0.75 + rng() * 0.7, v: rng(), solid: SOLID.has(kind) });
  }
  items.sort((a, b) => a.y - b.y);
  return items;
}

/** Star-shards: the currency shrine repairs cost. Trails hug the roads. */
export function scatterShards() {
  const rng = makeRng(777);
  const shards = [];
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.floor(len / 150);
      for (let s = 1; s < steps; s++) {
        if (rng() < 0.42) continue;
        const t = s / steps;
        const off = (rng() - 0.5) * 130;
        const nx = -(by - ay) / len, ny = (bx - ax) / len;
        const x = ax + (bx - ax) * t + nx * off, y = ay + (by - ay) * t + ny * off;
        if (!isWater(x, y)) shards.push({ x, y, taken: false, phase: rng() * 6.28 });
      }
    }
  }
  for (let i = 0; i < 46; i++) {
    const lm = LANDMARKS[i % LANDMARKS.length];
    const a = rng() * 6.28, r = 120 + rng() * 260;
    const x = lm.x + Math.cos(a) * r, y = lm.y + Math.sin(a) * r;
    if (!isWater(x, y)) shards.push({ x, y, taken: false, phase: rng() * 6.28 });
  }
  return shards;
}

/** Lamp posts along every road; they glow once their nearest shrine is repaired. */
export function roadLamps() {
  const lamps = [];
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.floor(len / 240);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const side = s % 2 ? 1 : -1;
        const nx = -(by - ay) / len, ny = (bx - ax) / len;
        const x = ax + (bx - ax) * t + nx * 44 * side;
        const y = ay + (by - ay) * t + ny * 44 * side;
        if (isWater(x, y)) continue;
        let nearest = null, nd = Infinity;
        for (const lm of LANDMARKS) {
          const d = Math.hypot(x - lm.x, y - lm.y);
          if (d < nd) { nd = d; nearest = lm.id; }
        }
        lamps.push({ x, y, shrine: nearest });
      }
    }
  }
  return lamps;
}

/** Push a circle out of solid scenery and peak cores; returns corrected pos. */
export function collide(x, y, radius, scenery) {
  for (const p of PEAKS) {
    const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), min = p.r * 0.34;
    if (d > 0.01 && d < min) { x = p.x + (dx / d) * min; y = p.y + (dy / d) * min; }
  }
  for (const it of scenery) {
    if (!it.solid) continue;
    const dx = x - it.x, dy = y - it.y;
    if (dx > 60 || dx < -60 || dy > 60 || dy < -60) continue;
    const d = Math.hypot(dx, dy), min = radius + 13 * it.s;
    if (d > 0.01 && d < min) { x = it.x + (dx / d) * min; y = it.y + (dy / d) * min; }
  }
  return { x: Math.max(30, Math.min(WORLD.width - 30, x)), y: Math.max(30, Math.min(WORLD.height - 30, y)) };
}
