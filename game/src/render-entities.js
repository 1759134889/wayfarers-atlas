// Entity rendering: every creature, building and landmark is drawn from
// code — no images. Thick dark outlines and saturated colours keep the
// player, vehicles and shrines readable when screenshots shrink.

import { LANDMARKS, PEAKS } from './config.js';

const INK = 'rgba(38,28,20,0.85)';

// Pre-rendered radial glow sprite: drawing it scaled is far cheaper than
// building a fresh gradient for every lamp, shard and shrine each frame.
let glowSprite = null;
export function drawGlow(ctx, x, y, radius, alpha) {
  if (!glowSprite) {
    glowSprite = document.createElement('canvas');
    glowSprite.width = glowSprite.height = 128;
    const g = glowSprite.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,214,110,0.9)');
    grad.addColorStop(0.45, 'rgba(255,196,92,0.38)');
    grad.addColorStop(1, 'rgba(255,196,92,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.drawImage(glowSprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

function shadow(ctx, x, y, rx, ry, sun) {
  ctx.fillStyle = 'rgba(20,30,20,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + sun.dx * rx * 0.9, y + 4, rx, ry, 0, 0, 6.29);
  ctx.fill();
}

function poly(ctx, pts, fill, stroke = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
}

function circle(ctx, x, y, r, fill, stroke = true) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
}

function box(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
}

/** One scenery item (tree, rock, cactus...) at screen position. */
export function drawSceneryItem(ctx, it, x, y, time, sun) {
  const s = it.s;
  if (it.v < 0.5 && it.kind !== 'grassTuft' && it.kind !== 'flowers') {
    ctx.save();
    ctx.translate(x * 2, 0);
    ctx.scale(-1, 1);
    drawSceneryItemFlipped(ctx, it, x, y, time, sun);
    ctx.restore();
    return;
  }
  drawSceneryItemFlipped(ctx, it, x, y, time, sun);
}

function drawSceneryItemFlipped(ctx, it, x, y, time, sun) {
  const s = it.s;
  switch (it.kind) {
    case 'tree': case 'swampTree': {
      shadow(ctx, x, y, 30 * s, 9 * s, sun);
      box(ctx, x - 4 * s, y - 26 * s, 8 * s, 28 * s, '#6d4a2c');
      const leaf = it.kind === 'tree' ? ['#2f7a38', '#3f9a48', '#57b95e'] : ['#4a6d3a', '#5d8548', '#71995a'];
      circle(ctx, x - 16 * s, y - 40 * s, 22 * s, leaf[0]);
      circle(ctx, x + 16 * s, y - 42 * s, 23 * s, leaf[1]);
      circle(ctx, x, y - 62 * s, 26 * s, leaf[2]);
      if (it.kind === 'swampTree') {
        ctx.strokeStyle = 'rgba(90,120,70,0.8)'; ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(x + i * 18 * s, y - 44 * s);
          ctx.quadraticCurveTo(x + i * 22 * s, y - 22 * s, x + i * 16 * s, y - 8 * s); ctx.stroke();
        }
      }
      break;
    }
    case 'pine': case 'snowPine': {
      shadow(ctx, x, y, 24 * s, 8 * s, sun);
      box(ctx, x - 3.5 * s, y - 16 * s, 7 * s, 18 * s, '#5d4026');
      const green = it.kind === 'pine' ? '#1f5c33' : '#2c6e4a';
      for (let i = 0; i < 3; i++) {
        const w = (30 - i * 7) * s, top = y - (34 + i * 24) * s;
        poly(ctx, [[x - w, top + 30 * s], [x + w, top + 30 * s], [x, top]], i === 2 ? '#2e7d46' : green);
        if (it.kind === 'snowPine') poly(ctx, [[x - w * 0.55, top + 16 * s], [x + w * 0.55, top + 16 * s], [x, top]], '#f4f9fc', false);
      }
      break;
    }
    case 'palm': {
      shadow(ctx, x, y, 26 * s, 8 * s, sun);
      ctx.strokeStyle = '#8a6b48'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8 * s, y - 34 * s, x + 18 * s, y - 58 * s); ctx.stroke();
      ctx.strokeStyle = '#2e9a4e'; ctx.lineWidth = 5 * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.28 + it.v;
        ctx.beginPath(); ctx.moveTo(x + 18 * s, y - 58 * s);
        ctx.quadraticCurveTo(x + 18 * s + Math.cos(a) * 26 * s, y - 58 * s + Math.sin(a) * 12 * s - 12 * s,
          x + 18 * s + Math.cos(a) * 42 * s, y - 58 * s + Math.sin(a) * 20 * s + 8 * s);
        ctx.stroke();
      }
      break;
    }
    case 'ashTree': {
      shadow(ctx, x, y, 22 * s, 7 * s, sun);
      ctx.strokeStyle = '#3a3236'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3 * s, y - 44 * s); ctx.stroke();
      ctx.lineWidth = 3.5 * s;
      for (const [dx, dy] of [[-26, -66], [24, -72], [-8, -84], [14, -56]]) {
        ctx.beginPath(); ctx.moveTo(x + 3 * s, y - 40 * s);
        ctx.quadraticCurveTo(x + dx * 0.6 * s, y + dy * 0.75 * s, x + dx * s, y + dy * s); ctx.stroke();
      }
      break;
    }
    case 'cactus': {
      shadow(ctx, x, y, 16 * s, 6 * s, sun);
      ctx.fillStyle = '#2e8b57'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      const r = 8 * s;
      ctx.beginPath(); ctx.roundRect(x - r, y - 52 * s, r * 2, 54 * s, r); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(x - r - 13 * s, y - 38 * s, 11 * s, 24 * s, 5 * s); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(x + r + 2 * s, y - 46 * s, 11 * s, 28 * s, 5 * s); ctx.fill(); ctx.stroke();
      circle(ctx, x, y - 54 * s, 4 * s, '#ff8fab');
      break;
    }
    case 'rock': case 'iceRock': case 'lavaRock': case 'mesaRock': {
      shadow(ctx, x, y, 22 * s, 7 * s, sun);
      const c = it.kind === 'iceRock' ? ['#bcd9ea', '#e2f1fa'] : it.kind === 'lavaRock' ? ['#3c3236', '#57484d']
        : it.kind === 'mesaRock' ? ['#b56c44', '#d18a58'] : ['#8d9299', '#aab0b6'];
      poly(ctx, [[x - 20 * s, y], [x - 12 * s, y - 22 * s], [x + 4 * s, y - 30 * s], [x + 20 * s, y - 12 * s], [x + 16 * s, y]], c[0]);
      poly(ctx, [[x - 12 * s, y - 22 * s], [x + 4 * s, y - 30 * s], [x + 8 * s, y - 8 * s], [x - 4 * s, y - 4 * s]], c[1], false);
      if (it.kind === 'lavaRock') {
        ctx.strokeStyle = '#ff7b33'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 18 * s); ctx.lineTo(x + 2 * s, y - 8 * s); ctx.lineTo(x + 10 * s, y - 14 * s); ctx.stroke();
      }
      break;
    }
    case 'bush': case 'fern': {
      circle(ctx, x - 10 * s, y - 8 * s, 12 * s, '#3f8a44');
      circle(ctx, x + 10 * s, y - 9 * s, 13 * s, '#4da354');
      circle(ctx, x, y - 16 * s, 13 * s, '#5fb866');
      break;
    }
    case 'flowers': {
      for (let i = 0; i < 7; i++) {
        const fx = x + Math.sin(i * 2.4 + it.v * 9) * 16 * s, fy = y + Math.cos(i * 1.7) * 7 * s;
        circle(ctx, fx, fy - 4 * s, 3.4 * s, ['#ffd166', '#ff8fab', '#c77dff', '#ffffff'][i % 4], false);
      }
      break;
    }
    case 'grassTuft': {
      ctx.strokeStyle = 'rgba(46,110,46,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const sway = Math.sin(time * 1.8 + it.v * 9 + i) * 2;
        ctx.beginPath(); ctx.moveTo(x + i * 4 * s, y);
        ctx.quadraticCurveTo(x + i * 5 * s, y - 9 * s, x + i * 6 * s + sway, y - 15 * s); ctx.stroke();
      }
      break;
    }
    case 'mushroom': {
      box(ctx, x - 3 * s, y - 10 * s, 6 * s, 10 * s, '#f2e6cf');
      ctx.beginPath(); ctx.arc(x, y - 10 * s, 11 * s, 3.14, 0); ctx.closePath();
      ctx.fillStyle = '#d64550'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      circle(ctx, x - 4 * s, y - 15 * s, 2 * s, '#fff', false);
      circle(ctx, x + 4 * s, y - 13 * s, 1.6 * s, '#fff', false);
      break;
    }
    case 'reeds': {
      ctx.strokeStyle = '#4e7d3a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 6 * s, y);
        ctx.quadraticCurveTo(x + i * 7 * s, y - 22 * s, x + i * 8 * s, y - 34 * s); ctx.stroke();
        circle(ctx, x + i * 8 * s, y - 36 * s, 3 * s, '#7a5636', false);
      }
      break;
    }
    case 'bones': {
      ctx.strokeStyle = '#f2ead8'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(x, y, (10 + i * 6) * s, 3.4, 6.0); ctx.stroke();
      }
      break;
    }
    case 'dune': {
      ctx.strokeStyle = 'rgba(190,145,80,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y + 8 * s, 30 * s, 3.5, 5.9); ctx.stroke();
      break;
    }
    case 'shells': {
      circle(ctx, x, y, 4 * s, '#ffb4a2', false);
      circle(ctx, x + 12 * s, y + 3 * s, 3 * s, '#ffcdb2', false);
      break;
    }
    case 'snowman': {
      circle(ctx, x, y - 10 * s, 13 * s, '#ffffff');
      circle(ctx, x, y - 30 * s, 9 * s, '#ffffff');
      circle(ctx, x - 3 * s, y - 32 * s, 1.6 * s, '#222', false);
      circle(ctx, x + 3 * s, y - 32 * s, 1.6 * s, '#222', false);
      poly(ctx, [[x, y - 29 * s], [x + 11 * s, y - 27 * s], [x, y - 26 * s]], '#ff8c42', false);
      break;
    }
    default: break;
  }
}

/** A mountain / volcano / mesa silhouette with shaded faces. */
export function drawPeak(ctx, peak, x, y, time, sun) {
  const r = peak.r, h = peak.h;
  shadow(ctx, x, y, r * 0.95, r * 0.24, sun);
  const rock = peak.volcano ? ['#453a3e', '#5d4c50', '#33292d'] : peak.mesa ? ['#b56c44', '#d18a58', '#96552f'] : ['#7d8a99', '#9fb0c0', '#647484'];
  if (peak.mesa) {
    poly(ctx, [[x - r, y], [x - r * 0.62, y - h], [x + r * 0.62, y - h], [x + r, y]], rock[0]);
    poly(ctx, [[x - r * 0.62, y - h], [x + r * 0.62, y - h], [x + r * 0.45, y - h * 0.72], [x - r * 0.45, y - h * 0.72]], rock[1], false);
    ctx.strokeStyle = 'rgba(90,45,25,0.5)'; ctx.lineWidth = 5;
    for (const f of [0.3, 0.5, 0.68]) {
      ctx.beginPath(); ctx.moveTo(x - r * (1 - f * 0.45), y - h * f); ctx.lineTo(x + r * (1 - f * 0.45), y - h * f); ctx.stroke();
    }
    return;
  }
  poly(ctx, [[x - r, y], [x, y - h], [x + r, y]], rock[0]);
  poly(ctx, [[x, y - h], [x + r, y], [x + r * 0.18, y]], rock[2], false);
  poly(ctx, [[x - r * 0.55, y - h * 0.42], [x, y - h], [x - r * 0.1, y - h * 0.35]], rock[1], false);
  poly(ctx, [[x - r * 0.78, y - h * 0.2], [x - r * 0.34, y - h * 0.52], [x - r * 0.12, y - h * 0.3], [x - r * 0.4, y]], rock[1], false);
  ctx.strokeStyle = 'rgba(40,45,55,0.35)'; ctx.lineWidth = 3;
  for (const f of [0.22, 0.4, 0.58]) {
    ctx.beginPath();
    ctx.moveTo(x - r * (1 - f) * 0.92, y - h * f);
    ctx.lineTo(x - r * 0.1, y - h * (f + 0.08));
    ctx.lineTo(x + r * (1 - f) * 0.8, y - h * f);
    ctx.stroke();
  }
  if (peak.snow) {
    poly(ctx, [[x - r * 0.30, y - h * 0.70], [x, y - h], [x + r * 0.30, y - h * 0.70],
      [x + r * 0.14, y - h * 0.62], [x, y - h * 0.72], [x - r * 0.15, y - h * 0.60]], '#ffffff');
  }
  if (peak.volcano) {
    ctx.beginPath(); ctx.ellipse(x, y - h + 6, r * 0.20, 13, 0, 0, 6.29);
    ctx.fillStyle = '#ff6b2c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y - h + 6, r * 0.11, 7, 0, 0, 6.29);
    ctx.fillStyle = '#ffc53d'; ctx.fill();
    ctx.strokeStyle = '#ff7b33'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 8, y - h + 12);
    ctx.quadraticCurveTo(x + r * 0.22, y - h * 0.55, x + r * 0.34, y - h * 0.18); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,197,61,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 8, y - h + 12);
    ctx.quadraticCurveTo(x + r * 0.22, y - h * 0.55, x + r * 0.34, y - h * 0.18); ctx.stroke();
  }
}

function house(ctx, x, y, w, wall, roof, sun, lit) {
  shadow(ctx, x, y, w * 0.62, 10, sun);
  box(ctx, x - w / 2, y - w * 0.72, w, w * 0.72, wall);
  poly(ctx, [[x - w * 0.62, y - w * 0.72], [x + w * 0.62, y - w * 0.72], [x, y - w * 1.28]], roof);
  box(ctx, x - 9, y - 34, 18, 34, '#6d4a2c');
  circle(ctx, x + 5, y - 17, 2.4, '#ffd166', false);
  box(ctx, x - w / 2 + 12, y - w * 0.55, 17, 17, lit ? '#ffd166' : '#bfe3f2');
  box(ctx, x + w / 2 - 29, y - w * 0.55, 17, 17, lit ? '#ffca5f' : '#bfe3f2');
}

function windmill(ctx, x, y, time, sun, lit) {
  shadow(ctx, x, y, 46, 12, sun);
  poly(ctx, [[x - 34, y], [x - 20, y - 128], [x + 20, y - 128], [x + 34, y]], '#e8dcc4');
  poly(ctx, [[x - 30, y - 128], [x + 30, y - 128], [x, y - 162]], '#a8552f');
  box(ctx, x - 10, y - 40, 20, 40, '#6d4a2c');
  box(ctx, x - 8, y - 92, 16, 16, lit ? '#ffd166' : '#bfe3f2');
  const hubY = y - 138;
  ctx.save(); ctx.translate(x, hubY); ctx.rotate(time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    poly(ctx, [[0, 0], [13, -16], [13, -74], [0, -64]], '#f6efdd');
  }
  ctx.restore();
  circle(ctx, x, hubY, 8, '#7a5636');
}

function lighthouse(ctx, x, y, time, sun, lit, darkness) {
  shadow(ctx, x, y, 42, 11, sun);
  for (let i = 0; i < 5; i++) {
    const w = 54 - i * 5, yy = y - i * 34;
    box(ctx, x - w / 2, yy - 34, w, 34, i % 2 ? '#e63946' : '#f6f1e7');
  }
  box(ctx, x - 19, y - 196, 38, 26, '#2b2d42');
  circle(ctx, x, y - 183, 10, lit ? '#ffe66d' : '#bfe3f2');
  poly(ctx, [[x - 24, y - 196], [x + 24, y - 196], [x, y - 222]], '#2b2d42');
  if (darkness > 0.25) {
    const a = time * 0.7;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(x, y - 183, 6, x, y - 183, 330);
    grad.addColorStop(0, `rgba(255,230,140,${0.5 * darkness})`);
    grad.addColorStop(1, 'rgba(255,230,140,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(x, y - 183);
    ctx.arc(x, y - 183, 330, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

/** The road-shrine itself: broken grey when ruined, gold-lit when repaired. */
export function drawShrine(ctx, x, y, repaired, time, sun) {
  shadow(ctx, x, y, 44, 12, sun);
  ctx.beginPath(); ctx.ellipse(x, y, 46, 15, 0, 0, 6.29);
  ctx.fillStyle = repaired ? '#d9c9a3' : '#9a958c'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  const stone = repaired ? '#e6dcc2' : '#8f8a81';
  box(ctx, x - 30, y - 74, 13, 74, stone);
  box(ctx, x + 17, y - 74, 13, 74, stone);
  if (repaired) {
    box(ctx, x - 38, y - 92, 76, 16, stone);
    poly(ctx, [[x - 42, y - 92], [x + 42, y - 92], [x, y - 118]], '#b8452f');
    const bob = Math.sin(time * 2.4) * 4;
    drawGlow(ctx, x, y - 48 + bob, 62, 0.95);
    poly(ctx, [[x, y - 66 + bob], [x + 11, y - 48 + bob], [x, y - 30 + bob], [x - 11, y - 48 + bob]], '#ffd166');
    circle(ctx, x, y - 48 + bob, 4.5, '#fff3c4', false);
  } else {
    poly(ctx, [[x - 38, y - 78], [x + 6, y - 92], [x + 2, y - 76], [x - 34, y - 64]], stone);
    poly(ctx, [[x + 14, y - 6], [x + 44, y - 2], [x + 36, y + 8], [x + 12, y + 6]], stone);
    circle(ctx, x, y - 42, 9, '#6f6a61');
  }
}

/** Landmark structures around each shrine, one silhouette per place. */
export function drawLandmark(ctx, lm, x, y, state, time, sun) {
  const lit = state.darkness > 0.3;
  switch (lm.kind) {
    case 'village':
      house(ctx, x - 150, y - 40, 96, '#f2e3c6', '#b8452f', sun, lit);
      house(ctx, x + 160, y - 70, 84, '#e9d8b8', '#7a5636', sun, lit);
      house(ctx, x - 60, y + 130, 78, '#f6ecd4', '#c96f2e', sun, lit);
      house(ctx, x + 190, y + 90, 70, '#efe0c0', '#8a4b2a', sun, lit);
      windmill(ctx, x - 235, y - 130, time, sun, lit);
      // Market stalls with striped awnings.
      for (const [dx, dy, c] of [[110, 60, '#e63946'], [-120, 70, '#2a9d8f']]) {
        box(ctx, x + dx - 34, y + dy - 26, 68, 26, '#a87c50');
        for (let i = 0; i < 4; i++) box(ctx, x + dx - 38 + i * 19, y + dy - 46, 19, 20, i % 2 ? '#f6f1e7' : c);
      }
      break;
    case 'cloister':
      house(ctx, x - 120, y - 30, 110, '#cfc4ae', '#3f6d4e', sun, lit);
      house(ctx, x + 130, y - 20, 92, '#d8cdb6', '#35573f', sun, lit);
      box(ctx, x - 24, y - 190, 48, 190, '#c9bda2');
      poly(ctx, [[x - 34, y - 190], [x + 34, y - 190], [x, y - 248]], '#3f6d4e');
      circle(ctx, x, y - 158, 15, lit ? '#ffd166' : '#bfe3f2');
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 15, y - 158); ctx.lineTo(x + 15, y - 158);
      ctx.moveTo(x, y - 173); ctx.lineTo(x, y - 143); ctx.stroke();
      break;
    case 'lakeShrine':
      ctx.beginPath(); ctx.ellipse(x, y + 16, 120, 42, 0, 0, 6.29);
      ctx.fillStyle = '#7fae5c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      for (const dx of [-86, 86]) {
        box(ctx, x + dx - 5, y - 66, 10, 66, '#8a6b48');
        circle(ctx, x + dx, y - 74, 9, lit ? '#ffd166' : '#ffe9a8');
      }
      break;
    case 'canyonBridge':
      box(ctx, x - 150, y - 12, 300, 20, '#966e45');
      for (let i = -140; i <= 140; i += 28) box(ctx, x + i, y - 12, 18, 20, '#7a5636');
      ctx.strokeStyle = '#5d4026'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 150, y - 44); ctx.quadraticCurveTo(x, y - 16, x + 150, y - 44); ctx.stroke();
      for (const dx of [-150, -75, 0, 75, 150]) box(ctx, x + dx - 4, y - 46 + Math.abs(dx) * 0.09, 8, 36, '#5d4026');
      break;
    case 'forge':
      house(ctx, x - 140, y - 20, 104, '#5d4c50', '#2b2d42', sun, true);
      box(ctx, x + 96, y - 150, 34, 150, '#6b585d');
      box(ctx, x + 90, y - 164, 46, 16, '#4a3f42');
      for (let i = 0; i < 4; i++) {
        const t = (time * 0.24 + i * 0.25) % 1;
        ctx.fillStyle = `rgba(200,200,205,${0.5 - t * 0.4})`;
        ctx.beginPath(); ctx.arc(x + 113 + Math.sin(t * 9 + i) * 12 + t * 34, y - 172 - t * 86, 11 + t * 20, 0, 6.29); ctx.fill();
      }
      circle(ctx, x + 40, y - 26, 17, '#ff7b33');
      circle(ctx, x + 40, y - 26, 9, '#ffc53d', false);
      break;
    case 'summit':
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.ellipse(x, y - i * 17, 52 - i * 8, 14 - i, 0, 0, 6.29);
        ctx.fillStyle = i % 2 ? '#9fb0c0' : '#b9c9d8'; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      }
      box(ctx, x - 3, y - 128, 6, 52, '#5d4026');
      for (const [dx, c] of [[-34, '#e63946'], [-12, '#ffd166'], [12, '#2a9d8f'], [34, '#4361ee']]) {
        ctx.strokeStyle = 'rgba(60,50,40,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y - 126); ctx.quadraticCurveTo(x + dx * 0.6, y - 104, x + dx * 1.7, y - 88); ctx.stroke();
        poly(ctx, [[x + dx * 1.7, y - 88], [x + dx * 1.7 + 15, y - 82], [x + dx * 1.7, y - 74]], c, false);
      }
      break;
    case 'dial':
      ctx.beginPath(); ctx.ellipse(x, y + 8, 96, 34, 0, 0, 6.29);
      ctx.fillStyle = '#e0c184'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y + 8, 64, 22, 0, 0, 6.29);
      ctx.strokeStyle = '#a87c50'; ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.28;
        box(ctx, x + Math.cos(a) * 80 - 4, y + 8 + Math.sin(a) * 27 - 12, 8, 14, '#c9a86a');
      }
      poly(ctx, [[x - 8, y + 8], [x + 8, y + 8], [x, y - 96]], '#8a6b48');
      break;
    case 'bogCairn':
      for (const [dx, dy, r] of [[-90, 30, 44], [95, 42, 52], [0, 66, 60]]) {
        ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r, r * 0.34, 0, 0, 6.29);
        ctx.fillStyle = 'rgba(64,110,96,0.75)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(x, y - i * 15, 44 - i * 7, 13 - i, 0, 0, 6.29);
        ctx.fillStyle = i % 2 ? '#7d8a6a' : '#93a37c'; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      }
      break;
    case 'harbor':
      lighthouse(ctx, x + 150, y - 60, time, sun, lit, state.darkness);
      house(ctx, x - 150, y - 30, 92, '#f2e3c6', '#274b73', sun, lit);
      house(ctx, x - 40, y + 110, 76, '#e9d8b8', '#b8452f', sun, lit);
      box(ctx, x + 30, y + 56, 190, 22, '#966e45');
      for (let i = 0; i < 6; i++) box(ctx, x + 44 + i * 32, y + 74, 9, 26, '#5d4026');
      for (const dx of [70, 150]) {
        box(ctx, x + dx, y + 30, 26, 26, '#a87c50');
        circle(ctx, x + dx + 40, y + 44, 13, '#c96f2e');
      }
      break;
    default: break;
  }
  drawShrine(ctx, x, y, !!state.repaired[lm.id], time, sun);
  if (state.repaired[lm.id]) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createLinearGradient(x, y - 300, x, y - 60);
    grad.addColorStop(0, 'rgba(255,209,102,0)');
    grad.addColorStop(1, 'rgba(255,209,102,0.30)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 60); ctx.lineTo(x - 5, y - 300);
    ctx.lineTo(x + 5, y - 300); ctx.lineTo(x + 13, y - 60);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const rise = ((time * 0.35 + i / 3 + lm.x * 0.001) % 1);
      drawGlow(ctx, x + Math.sin(time * 2 + i * 2.1) * 16, y - 70 - rise * 150, 13, 0.75 * (1 - rise));
    }
  }
}

/** A person: cloak, hat, bobbing walk cycle, name plate when close. */
export function drawPerson(ctx, x, y, opts, time, sun) {
  const { coat, hat, dir = 1, moving = 0, scale = 1, scarf = null } = opts;
  const s = scale;
  shadow(ctx, x, y, 17 * s, 6 * s, sun);
  const bob = moving ? Math.abs(Math.sin(time * 11)) * 3.4 * s : Math.sin(time * 2 + x) * 0.8;
  const legSwing = moving ? Math.sin(time * 11) * 9 * s : 0;
  ctx.strokeStyle = '#3a2e28'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4 * s, y - 16 * s - bob); ctx.lineTo(x - 4 * s + legSwing, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4 * s, y - 16 * s - bob); ctx.lineTo(x + 4 * s - legSwing, y); ctx.stroke();
  poly(ctx, [[x - 13 * s, y - 14 * s - bob], [x + 13 * s, y - 14 * s - bob],
    [x + 9 * s, y - 44 * s - bob], [x - 9 * s, y - 44 * s - bob]], coat);
  ctx.strokeStyle = coat; ctx.lineWidth = 6.5 * s;
  const armSwing = moving ? Math.sin(time * 11) * 7 * s : 0;
  ctx.beginPath(); ctx.moveTo(x - 9 * s, y - 40 * s - bob); ctx.lineTo(x - 15 * s - armSwing, y - 20 * s - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 9 * s, y - 40 * s - bob); ctx.lineTo(x + 15 * s + armSwing, y - 20 * s - bob); ctx.stroke();
  if (scarf) {
    const wave = Math.sin(time * 6) * 4 * s;
    poly(ctx, [[x, y - 46 * s - bob], [x - dir * 26 * s, y - 40 * s - bob + wave],
      [x - dir * 30 * s, y - 30 * s - bob + wave], [x, y - 38 * s - bob]], scarf);
  }
  circle(ctx, x, y - 54 * s - bob, 10.5 * s, '#f2c094');
  ctx.beginPath(); ctx.ellipse(x, y - 60 * s - bob, 16 * s, 5 * s, 0, 0, 6.29);
  ctx.fillStyle = hat; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  poly(ctx, [[x - 9 * s, y - 60 * s - bob], [x + 9 * s, y - 60 * s - bob], [x + 4 * s, y - 76 * s - bob], [x - 5 * s, y - 76 * s - bob]], hat);
  circle(ctx, x + dir * 4 * s, y - 54 * s - bob, 1.7 * s, '#26221f', false);
}

/** Bramble the horse, gallop cycle and dust-ready hooves. */
export function drawHorse(ctx, x, y, dir, speed, time, sun, rider) {
  shadow(ctx, x, y, 44, 11, sun);
  const gallop = speed > 30 ? Math.sin(time * (speed > 380 ? 13 : 9)) : 0;
  const lift = Math.abs(gallop) * (speed > 380 ? 7 : 3);
  const bodyY = y - 44 - lift;
  ctx.strokeStyle = '#6d4a2c'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  const legPhase = speed > 30 ? time * (speed > 380 ? 13 : 9) : 0;
  for (const [lx, ph] of [[-30, 0], [-20, 0.6], [26, 3.1], [36, 3.7]]) {
    const swing = speed > 30 ? Math.sin(legPhase + ph) * 20 : 0;
    ctx.beginPath(); ctx.moveTo(x + dir * lx, bodyY + 12);
    ctx.lineTo(x + dir * (lx + swing * 0.7), y - Math.max(0, Math.cos(legPhase + ph)) * (speed > 380 ? 12 : 5));
    ctx.stroke();
  }
  ctx.strokeStyle = '#4a2f1c'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x - dir * 44, bodyY - 6);
  ctx.quadraticCurveTo(x - dir * 62, bodyY + 8 + gallop * 5, x - dir * 56, bodyY + 34); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, bodyY, 48, 21, dir * -0.04, 0, 6.29);
  ctx.fillStyle = '#8a5a34'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + dir * 8, bodyY + 6, 34, 13, 0, 0, 6.29);
  ctx.fillStyle = '#a06a3e'; ctx.fill();
  // Neck and head.
  poly(ctx, [[x + dir * 34, bodyY - 12], [x + dir * 58, bodyY - 44], [x + dir * 74, bodyY - 34], [x + dir * 48, bodyY + 6]], '#8a5a34');
  poly(ctx, [[x + dir * 58, bodyY - 46], [x + dir * 86, bodyY - 30], [x + dir * 84, bodyY - 16], [x + dir * 60, bodyY - 26]], '#96653c');
  poly(ctx, [[x + dir * 56, bodyY - 46], [x + dir * 62, bodyY - 62], [x + dir * 68, bodyY - 46]], '#6d4a2c');
  circle(ctx, x + dir * 68, bodyY - 34, 3, '#1d1712', false);
  ctx.strokeStyle = '#4a2f1c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x + dir * 52, bodyY - 48);
  ctx.quadraticCurveTo(x + dir * 34, bodyY - 30, x + dir * 30, bodyY - 8); ctx.stroke();
  // Saddle blanket in wayfarer red.
  poly(ctx, [[x - 20, bodyY - 14], [x + 18, bodyY - 14], [x + 22, bodyY + 12], [x - 24, bodyY + 12]], '#c0392b');
  poly(ctx, [[x - 14, bodyY - 18], [x + 12, bodyY - 18], [x + 14, bodyY - 6], [x - 16, bodyY - 6]], '#7a5636');
  if (rider) {
    drawPerson(ctx, x - dir * 2, bodyY - 8, {
      coat: '#d64550', hat: '#7a4a21', dir, moving: 0, scale: 0.96, scarf: '#ffd166',
    }, time, sun);
  }
}

/** The lake skiff with a striped sail. */
export function drawBoat(ctx, x, y, dir, speed, time, sun, rider) {
  const bob = Math.sin(time * 2.1 + x * 0.01) * 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(x - dir * (34 + i * 22), y + 12 + bob, 16 + i * 9, 4.5, 0, 0.3, 2.8); ctx.stroke();
  }
  poly(ctx, [[x - 52, y - 6 + bob], [x + 56, y - 6 + bob], [x + 38, y + 16 + bob], [x - 36, y + 16 + bob]], '#7a5636');
  poly(ctx, [[x - 52, y - 6 + bob], [x + 56, y - 6 + bob], [x + 48, y + 2 + bob], [x - 44, y + 2 + bob]], '#966e45', false);
  box(ctx, x - 3, y - 88 + bob, 6, 84, '#5d4026');
  const billow = 8 + Math.sin(time * 3) * 3 + speed * 0.02;
  poly(ctx, [[x + 4, y - 86 + bob], [x + 4, y - 14 + bob], [x + dir * (44 + billow), y - 20 + bob]], '#f6f1e7');
  poly(ctx, [[x + 4, y - 86 + bob], [x + 4, y - 52 + bob], [x + dir * (30 + billow * 0.7), y - 34 + bob]], '#e63946', false);
  poly(ctx, [[x - 4, y - 80 + bob], [x - 4, y - 16 + bob], [x - dir * 30, y - 22 + bob]], '#ffd166');
  if (rider) drawPerson(ctx, x - dir * 22, y - 2 + bob, {
    coat: '#d64550', hat: '#7a4a21', dir, moving: 0, scale: 0.92, scarf: '#ffd166',
  }, time, sun);
}

/** Wind-wings: the player under a teal glider, shadow far below. */
export function drawGlider(ctx, x, y, dir, altitude, time, sun) {
  ctx.fillStyle = 'rgba(20,30,20,0.30)';
  ctx.beginPath(); ctx.ellipse(x + altitude * 0.35, y + altitude, 52, 13, 0, 0, 6.29); ctx.fill();
  const flap = Math.sin(time * 5) * 5;
  poly(ctx, [[x, y - 34], [x - 92, y - 52 - flap], [x - 104, y - 30 - flap], [x - 30, y - 22]], '#12a5a0');
  poly(ctx, [[x, y - 34], [x + 92, y - 52 - flap], [x + 104, y - 30 - flap], [x + 30, y - 22]], '#17c3bd');
  poly(ctx, [[x - 30, y - 22], [x + 30, y - 22], [x, y - 44]], '#0d7d7a');
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 60, y - 40 - flap); ctx.lineTo(x - 8, y - 16);
  ctx.moveTo(x + 60, y - 40 - flap); ctx.lineTo(x + 8, y - 16); ctx.stroke();
  drawPerson(ctx, x, y + 16, {
    coat: '#d64550', hat: '#7a4a21', dir, moving: 0, scale: 1.18, scarf: '#ffd166',
  }, time, sun);
}

/** A night wolf: grey, low, eyes lit. */
export function drawWolf(ctx, x, y, dir, speed, time, sun) {
  shadow(ctx, x, y, 30, 8, sun);
  const run = speed > 20 ? Math.sin(time * 14) : 0;
  const bodyY = y - 26 - Math.abs(run) * 3;
  ctx.strokeStyle = '#4c5158'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [lx, ph] of [[-18, 0], [-10, 0.8], [16, 3.2], [24, 4.0]]) {
    const swing = speed > 20 ? Math.sin(time * 14 + ph) * 13 : 0;
    ctx.beginPath(); ctx.moveTo(x + dir * lx, bodyY + 8); ctx.lineTo(x + dir * (lx + swing * 0.6), y); ctx.stroke();
  }
  ctx.strokeStyle = '#3c4046'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x - dir * 30, bodyY - 4);
  ctx.quadraticCurveTo(x - dir * 46, bodyY + 2, x - dir * 44, bodyY + 16); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, bodyY, 34, 15, 0, 0, 6.29);
  ctx.fillStyle = '#5d646e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  poly(ctx, [[x + dir * 26, bodyY - 12], [x + dir * 52, bodyY - 4], [x + dir * 50, bodyY + 6], [x + dir * 28, bodyY + 8]], '#525963');
  poly(ctx, [[x + dir * 28, bodyY - 12], [x + dir * 32, bodyY - 24], [x + dir * 38, bodyY - 12]], '#454b53');
  circle(ctx, x + dir * 40, bodyY - 6, 2.6, '#ffd166', false);
  ctx.fillStyle = '#fff';
  poly(ctx, [[x + dir * 46, bodyY + 4], [x + dir * 50, bodyY + 4], [x + dir * 48, bodyY + 10]], '#ffffff', false);
}

/** Nyxmaw, the Star-Eater: a wolf the size of a cart, pelt full of stars. */
export function drawBoss(ctx, boss, x, y, time, sun) {
  const dir = boss.dir, speed = boss.speed;
  shadow(ctx, x, y, 62, 15, sun);
  const run = speed > 20 ? Math.sin(time * 11) : 0;
  const crouch = boss.phase === 'telegraph' ? 10 : 0;
  const bodyY = y - 58 - Math.abs(run) * 5 + crouch;
  const flash = boss.hurtFlash > 0.4;
  const fur = flash ? '#a06a80' : '#454a5e', dark = flash ? '#7d5266' : '#2e3242';
  ctx.strokeStyle = dark; ctx.lineWidth = 11; ctx.lineCap = 'round';
  for (const [lx, ph] of [[-38, 0], [-20, 0.8], [32, 3.2], [48, 4.0]]) {
    const swing = speed > 20 ? Math.sin(time * 11 + ph) * 24 : 0;
    ctx.beginPath(); ctx.moveTo(x + dir * lx, bodyY + 16);
    ctx.lineTo(x + dir * (lx + swing * 0.6), y); ctx.stroke();
  }
  ctx.strokeStyle = dark; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x - dir * 62, bodyY - 8);
  ctx.quadraticCurveTo(x - dir * 96, bodyY + 4, x - dir * 92, bodyY + 34); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, bodyY, 68, 30, 0, 0, 6.29);
  ctx.fillStyle = fur; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  // The stolen stars, glittering in its pelt.
  for (let i = 0; i < 16; i++) {
    const sx = x + ((i * 47) % 110) - 55, sy = bodyY + ((i * 29) % 36) - 18;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 3 + i * 1.7));
    ctx.globalAlpha = tw;
    circle(ctx, sx, sy, 2.6, '#ffd166', false);
  }
  ctx.globalAlpha = 1;
  // Mane spikes and the great head.
  for (let i = 0; i < 5; i++)
    poly(ctx, [[x + dir * (18 + i * 12), bodyY - 24], [x + dir * (26 + i * 12), bodyY - 48 - (i % 2) * 8],
      [x + dir * (36 + i * 12), bodyY - 22]], dark);
  poly(ctx, [[x + dir * 52, bodyY - 24], [x + dir * 108, bodyY - 8], [x + dir * 104, bodyY + 12],
    [x + dir * 56, bodyY + 16]], fur);
  poly(ctx, [[x + dir * 56, bodyY - 24], [x + dir * 64, bodyY - 50], [x + dir * 76, bodyY - 24]], dark);
  poly(ctx, [[x + dir * 74, bodyY - 26], [x + dir * 84, bodyY - 48], [x + dir * 92, bodyY - 22]], dark);
  const eyeGlow = boss.phase === 'telegraph' ? 5.5 : 4;
  drawGlow(ctx, x + dir * 82, bodyY - 12, boss.phase === 'telegraph' ? 30 : 16, 0.8);
  circle(ctx, x + dir * 82, bodyY - 12, eyeGlow, '#ff5964', false);
  ctx.fillStyle = '#fff';
  for (const tx of [88, 97])
    poly(ctx, [[x + dir * tx, bodyY + 8], [x + dir * (tx + 7), bodyY + 8], [x + dir * (tx + 3), bodyY + 20]], '#ffffff', false);
  if (boss.phase === 'telegraph') {
    ctx.strokeStyle = 'rgba(255,89,100,0.65)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(x + dir * 110, bodyY + 6);
    ctx.lineTo(x + (boss.lungeDx || dir) * 330, y + (boss.lungeDy || 0) * 330); ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** A Lost Atlas Page: a glowing parchment leaf pinned by starlight. */
export function drawAtlasPage(ctx, x, y, time, id) {
  const bob = Math.sin(time * 2.6 + id) * 5;
  drawGlow(ctx, x, y - 22 + bob, 34, 0.7);
  ctx.save(); ctx.translate(x, y - 22 + bob); ctx.rotate(Math.sin(time * 1.8 + id) * 0.16);
  box(ctx, -13, -17, 26, 34, '#f3e5c3');
  ctx.strokeStyle = '#8a6b48'; ctx.lineWidth = 2; ctx.strokeRect(-13, -17, 26, 34);
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(-8, 10); ctx.quadraticCurveTo(0, -6, 8, -11); ctx.stroke();
  ctx.setLineDash([]);
  circle(ctx, 8, -11, 3, '#e63946', false);
  ctx.restore();
}

/** Star-shard pickup: a spinning gold star with a soft halo. */
export function drawShard(ctx, x, y, time, phase) {
  const bob = Math.sin(time * 3 + phase) * 4;
  drawGlow(ctx, x, y - 14 + bob, 27, 0.75);
  ctx.save(); ctx.translate(x, y - 14 + bob); ctx.rotate(time * 2.4 + phase);
  poly(ctx, [[0, -13], [3.6, -3.6], [13, 0], [3.6, 3.6], [0, 13], [-3.6, 3.6], [-13, 0], [-3.6, -3.6]], '#ffd166');
  ctx.restore();
  circle(ctx, x, y - 14 + bob, 3.4, '#fff3c4', false);
}

/** Road lamp; glows when its shrine is repaired. */
export function drawLamp(ctx, x, y, lit, time) {
  box(ctx, x - 3, y - 52, 6, 52, '#4a3a2a');
  box(ctx, x - 9, y - 68, 18, 18, lit ? '#ffd166' : '#8f8a81');
  poly(ctx, [[x - 12, y - 68], [x + 12, y - 68], [x, y - 80]], '#3a2e28');
  if (lit) {
    const flicker = 0.85 + Math.sin(time * 9 + x) * 0.15;
    drawGlow(ctx, x, y - 59, 76, 0.62 * flicker);
  }
}

/** Floating name plate for landmarks and people. */
export function drawLabel(ctx, x, y, text, accent = '#ffd166') {
  ctx.font = '700 17px Georgia, serif';
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = 'rgba(24,20,16,0.72)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 16, w, 30, 9); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#fdf6e3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

/** Objective beacon: light pillar + bouncing diamond, visible across the map. */
export function drawObjectiveBeacon(ctx, x, y, time) {
  const bob = Math.sin(time * 3.2) * 8;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createLinearGradient(x, y - 340, x, y);
  grad.addColorStop(0, 'rgba(255,209,102,0)');
  grad.addColorStop(1, 'rgba(255,209,102,0.4)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 15, y); ctx.lineTo(x - 6, y - 340); ctx.lineTo(x + 6, y - 340); ctx.lineTo(x + 15, y);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  poly(ctx, [[x, y - 128 + bob], [x + 17, y - 104 + bob], [x, y - 80 + bob], [x - 17, y - 104 + bob]], '#ffd166');
  circle(ctx, x, y - 104 + bob, 5, '#fff3c4', false);
  ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3;
  const ring = 26 + (time * 40) % 34;
  ctx.beginPath(); ctx.ellipse(x, y + 4, ring, ring * 0.34, 0, 0, 6.29);
  ctx.globalAlpha = 1 - (ring - 26) / 34; ctx.stroke(); ctx.globalAlpha = 1;
}

export { LANDMARKS, PEAKS };
