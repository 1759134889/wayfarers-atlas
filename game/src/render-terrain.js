// Terrain rendering: the ground is pre-rendered once into 512px chunks so a
// frame only blits the handful of chunks on screen. Water sparkle, the gold
// route thread and shrine-light are drawn live on top.

import { WORLD, BIOME_COLORS, ROADS, LANDMARKS, LAKE, SEA } from './config.js';
import { biomeAt, isWater, noise2, makeRng } from './world.js';
import { drawGlow } from './render-entities.js';

const CHUNK = 512;
const CELL = 10;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, ((n >> 16) & 255) * f));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 255) * f));
  const b = Math.min(255, Math.max(0, (n & 255) * f));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function paintChunk(cx, cy) {
  const c = document.createElement('canvas');
  c.width = CHUNK; c.height = CHUNK;
  const g = c.getContext('2d');
  const ox = cx * CHUNK, oy = cy * CHUNK;
  for (let y = 0; y < CHUNK; y += CELL) {
    for (let x = 0; x < CHUNK; x += CELL) {
      const wx = ox + x + CELL / 2, wy = oy + y + CELL / 2;
      const biome = biomeAt(wx, wy);
      if (biome === 'water') {
        const depth = Math.min(1, Math.max(
          1 - Math.hypot((wx - LAKE.x) / LAKE.rx, (wy - LAKE.y) / LAKE.ry),
          1 - Math.hypot((wx - SEA.x) / SEA.rx, (wy - SEA.y) / SEA.ry)));
        g.fillStyle = shade('#2e7fb8', 1.12 - depth * 0.42 + noise2(wx / 140, wy / 140) * 0.1);
      } else {
        const col = BIOME_COLORS[biome] || BIOME_COLORS.grass;
        const n = noise2(wx / 190, wy / 190) * 0.6 + noise2(wx / 47, wy / 47) * 0.4;
        g.fillStyle = shade(n > 0.66 ? col.light : n < 0.34 ? col.dark : col.base, 0.96 + n * 0.09);
      }
      g.fillRect(x, y, CELL + 1, CELL + 1);
    }
  }
  // Ground speckle: pebbles, petals, ripples, sparkle — texture at a glance.
  const rng = makeRng(cx * 1000 + cy * 17 + 5);
  for (let i = 0; i < 520; i++) {
    const x = rng() * CHUNK, y = rng() * CHUNK;
    const biome = biomeAt(ox + x, oy + y);
    if (biome === 'water') {
      g.fillStyle = 'rgba(255,255,255,0.20)';
      g.fillRect(x, y, 7 + rng() * 9, 1.6);
    } else if (biome === 'grass' || biome === 'forest') {
      g.fillStyle = rng() < 0.16 ? ['#ffd166', '#ff8fab', '#ffffff'][i % 3] : 'rgba(30,80,30,0.35)';
      g.beginPath(); g.arc(x, y, rng() < 0.16 ? 2.2 : 1.6, 0, 6.29); g.fill();
    } else if (biome === 'desert' || biome === 'coast') {
      g.strokeStyle = 'rgba(160,115,55,0.35)'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(x, y, 6 + rng() * 8, 0.2, 2.4); g.stroke();
    } else if (biome === 'snow') {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.fillRect(x, y, 2, 2);
    } else if (biome === 'volcano') {
      g.fillStyle = rng() < 0.3 ? 'rgba(255,110,40,0.55)' : 'rgba(0,0,0,0.35)';
      g.beginPath(); g.arc(x, y, 1.8 + rng() * 2, 0, 6.29); g.fill();
    } else {
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.beginPath(); g.arc(x, y, 2, 0, 6.29); g.fill();
    }
  }
  paintRoads(g, ox, oy);
  return c;
}

function paintRoads(g, ox, oy) {
  g.save();
  g.translate(-ox, -oy);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const pass of [[54, '#8a6b48'], [45, '#c2a06b'], [34, '#d3b57e']]) {
    g.strokeStyle = pass[1]; g.lineWidth = pass[0];
    for (const road of ROADS) {
      g.beginPath();
      road.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }
  }
  // Paving stones down the middle, and plank bridges where roads cross water.
  const rng = makeRng(42);
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay), steps = Math.floor(len / 34);
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
        if (x < ox - 60 || x > ox + CHUNK + 60 || y < oy - 60 || y > oy + CHUNK + 60) continue;
        if (isWater(x, y)) {
          g.save(); g.translate(x, y); g.rotate(Math.atan2(by - ay, bx - ax));
          g.fillStyle = '#7a5636'; g.fillRect(-18, -27, 36, 54);
          g.fillStyle = '#966e45';
          for (let p = -24; p <= 24; p += 12) g.fillRect(-18, p, 36, 7);
          g.fillStyle = '#5d4026'; g.fillRect(-18, -29, 36, 4); g.fillRect(-18, 25, 36, 4);
          g.restore();
        } else if (rng() < 0.8) {
          g.fillStyle = 'rgba(120,92,58,0.5)';
          g.beginPath();
          g.ellipse(x + (rng() - 0.5) * 22, y + (rng() - 0.5) * 22, 5 + rng() * 5, 3.5 + rng() * 3, rng() * 3, 0, 6.29);
          g.fill();
        }
      }
    }
  }
  g.restore();
}

/** Build every terrain chunk plus the parchment minimap. Called once at load. */
export function buildTerrain() {
  const cols = Math.ceil(WORLD.width / CHUNK), rows = Math.ceil(WORLD.height / CHUNK);
  const chunks = [];
  for (let cy = 0; cy < rows; cy++) {
    chunks.push([]);
    for (let cx = 0; cx < cols; cx++) chunks[cy].push(paintChunk(cx, cy));
  }
  const map = document.createElement('canvas');
  map.width = 1040; map.height = 760;
  const mg = map.getContext('2d');
  for (let y = 0; y < 760; y += 4) {
    for (let x = 0; x < 1040; x += 4) {
      const biome = biomeAt(x * 5, y * 5);
      mg.fillStyle = biome === 'water' ? '#3a8fc4' : (BIOME_COLORS[biome] || BIOME_COLORS.grass).base;
      mg.fillRect(x, y, 4, 4);
    }
  }
  mg.strokeStyle = 'rgba(122,86,54,0.85)'; mg.lineWidth = 4.4; mg.lineCap = 'round';
  for (const road of ROADS) {
    mg.beginPath();
    road.forEach(([x, y], i) => (i ? mg.lineTo(x / 5, y / 5) : mg.moveTo(x / 5, y / 5)));
    mg.stroke();
  }
  return { chunks, cols, rows, map };
}

/** Blit visible chunks, then animated water glints inside the view. */
export function drawTerrain(ctx, terrain, cam, view, time) {
  const x0 = Math.max(0, Math.floor(cam.x / CHUNK)), x1 = Math.min(terrain.cols - 1, Math.floor((cam.x + view.w) / CHUNK));
  const y0 = Math.max(0, Math.floor(cam.y / CHUNK)), y1 = Math.min(terrain.rows - 1, Math.floor((cam.y + view.h) / CHUNK));
  for (let cy = y0; cy <= y1; cy++)
    for (let cx = x0; cx <= x1; cx++)
      ctx.drawImage(terrain.chunks[cy][cx], cx * CHUNK - cam.x, cy * CHUNK - cam.y);
  // Drifting glints on water: cheap sine sparkles on a coarse grid.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  const gx = Math.floor(cam.x / 90) * 90, gy = Math.floor(cam.y / 70) * 70;
  for (let y = gy; y < cam.y + view.h; y += 70) {
    for (let x = gx; x < cam.x + view.w; x += 90) {
      const px = x + ((y * 7) % 53), py = y + ((x * 3) % 31);
      if (!isWater(px, py)) continue;
      const tw = Math.sin(time * 2.2 + px * 0.05 + py * 0.03);
      if (tw > 0.45) ctx.fillRect(px - cam.x, py - cam.y, 10 + tw * 12, 2);
    }
  }
}

/**
 * Shortest road route between two points (Dijkstra over road waypoints),
 * so the gold thread follows real roads instead of cutting cross-country.
 */
export function routePath(from, to) {
  const nodes = [{ x: from.x, y: from.y }, { x: to.x, y: to.y }];
  const index = new Map();
  const nodeFor = (x, y) => {
    const key = x + ',' + y;
    if (!index.has(key)) { index.set(key, nodes.length); nodes.push({ x, y }); }
    return index.get(key);
  };
  const edges = nodes.map(() => []);
  const link = (a, b) => {
    const w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
    (edges[a] ||= []).push([b, w]); (edges[b] ||= []).push([a, w]);
  };
  for (const road of ROADS)
    for (let i = 0; i < road.length - 1; i++)
      link(nodeFor(road[i][0], road[i][1]), nodeFor(road[i + 1][0], road[i + 1][1]));
  // Connect start/goal to their four nearest waypoints.
  for (const end of [0, 1]) {
    const sorted = nodes.map((n, i) => [Math.hypot(n.x - nodes[end].x, n.y - nodes[end].y), i])
      .filter(([, i]) => i > 1).sort((a, b) => a[0] - b[0]).slice(0, 4);
    for (const [, i] of sorted) link(end, i);
  }
  link(0, 1);
  const dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = nodes.map(() => false);
  dist[0] = 0;
  for (;;) {
    let u = -1, best = Infinity;
    for (let i = 0; i < nodes.length; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0 || u === 1) break;
    done[u] = true;
    for (const [v, w] of edges[u] || []) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
  }
  const path = [];
  for (let u = 1; u !== -1; u = prev[u]) path.unshift(nodes[u]);
  return path.length > 1 ? path : [nodes[0], nodes[1]];
}

/** The animated gold thread + chevrons showing the current route leg. */
export function drawRoute(ctx, path, cam, time) {
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(96,44,12,0.55)'; ctx.lineWidth = 10;
  ctx.beginPath();
  path.forEach((p, i) => (i ? ctx.lineTo(p.x - cam.x, p.y - cam.y) : ctx.moveTo(p.x - cam.x, p.y - cam.y)));
  ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5.5;
  ctx.setLineDash([16, 14]); ctx.lineDashOffset = -time * 46;
  ctx.beginPath();
  path.forEach((p, i) => (i ? ctx.lineTo(p.x - cam.x, p.y - cam.y) : ctx.moveTo(p.x - cam.x, p.y - cam.y)));
  ctx.stroke();
  ctx.restore();
}

/** Warm pool of light a repaired shrine throws over its stretch of road. */
export function drawShrineLight(ctx, repaired, cam, view, darkness) {
  if (darkness < 0.04) return;
  for (const lm of LANDMARKS) {
    if (!repaired[lm.id]) continue;
    const x = lm.x - cam.x, y = lm.y - cam.y;
    if (x < -420 || y < -420 || x > view.w + 420 || y > view.h + 420) continue;
    drawGlow(ctx, x, y, 400, 0.4 * darkness);
  }
}
