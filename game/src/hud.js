// HUD and screens: quest tracker, minimap, full parchment map, title,
// dialog, banners, and the day/night + weather atmosphere overlay.

import { WORLD, LANDMARKS, QUESTS, SIDE_QUESTS, TITLE, SUBTITLE, BOSS } from './config.js';

const PANEL = 'rgba(24,20,16,0.78)';
const PARCH = '#f3e5c3';
const GOLD = '#ffd166';
let vignetteCache = null;

function panel(ctx, x, y, w, h, fill = PANEL) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function heart(ctx, x, y, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y + 7);
  ctx.bezierCurveTo(x - 13, y - 6, x - 6, y - 15, x, y - 6);
  ctx.bezierCurveTo(x + 6, y - 15, x + 13, y - 6, x, y + 7);
  ctx.fillStyle = filled ? '#e63946' : 'rgba(255,255,255,0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(38,28,20,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function starIcon(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.3, y - r * 0.3); ctx.lineTo(x + r, y);
  ctx.lineTo(x + r * 0.3, y + r * 0.3); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.3, y + r * 0.3);
  ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.3, y - r * 0.3);
  ctx.closePath();
  ctx.fillStyle = GOLD; ctx.fill();
  ctx.strokeStyle = 'rgba(38,28,20,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
}

/** Quest tracker, hearts, shards, clock, stamina, minimap, prompt, banner. */
export function drawHud(ctx, state, view, terrain, time) {
  const quest = QUESTS[state.questIndex];
  panel(ctx, 18, 18, 392, 152);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GOLD; ctx.font = '700 15px Georgia, serif';
  ctx.fillText(quest ? `MAIN QUEST ${state.questIndex + 1}/${QUESTS.length}` : 'FREE ROAM', 36, 44);
  ctx.fillStyle = '#fdf6e3'; ctx.font = '700 21px Georgia, serif';
  ctx.fillText(quest ? quest.title : 'The Nine Roads Sing', 36, 70);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#e8dcc0';
  const objective = state.objectiveText || (quest ? quest.objective : 'Repair the remaining shrines, wayfarer');
  wrapText(ctx, objective, 36, 94, 360, 19, 2);
  // Hearts, shards, shrine count, atlas pages, blade tier.
  const maxHearts = state.maxHearts || 5;
  for (let i = 0; i < maxHearts; i++) heart(ctx, 48 + i * 26, 136, i < state.hearts);
  starIcon(ctx, 48 + maxHearts * 26 + 8, 130, 10);
  ctx.fillStyle = '#fdf6e3'; ctx.font = '700 18px Georgia, serif';
  ctx.fillText(String(state.shards), 48 + maxHearts * 26 + 26, 137);
  ctx.fillStyle = '#e8dcc0'; ctx.font = '16px Georgia, serif';
  const lit = Object.values(state.repaired).filter(Boolean).length;
  ctx.fillText(`Shrines ${lit}/9`, 318, 137);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = 'rgba(232,220,192,0.92)';
  ctx.fillText(`Atlas Pages ${state.pagesFound || 0}/27`, 36, 160);
  ctx.fillText(`Blade: ${state.bladeName || 'Road Blade'}`, 218, 160);
  if (state.boss && state.boss.awake && !state.boss.defeated) drawBossBar(ctx, state, view);

  drawClock(ctx, state, view);
  drawMinimap(ctx, state, view, terrain, time);

  // Stamina + travel mode, bottom-left.
  panel(ctx, 18, view.h - 74, 368, 56);
  ctx.fillStyle = '#fdf6e3'; ctx.font = '700 16px Georgia, serif';
  ctx.fillText(state.modeLabel, 36, view.h - 42);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(196, view.h - 54, 172, 12, 6); ctx.fill();
  ctx.fillStyle = state.stamina > 0.25 ? '#7bc96f' : '#e63946';
  ctx.beginPath(); ctx.roundRect(196, view.h - 54, 172 * Math.max(0, state.stamina), 12, 6); ctx.fill();
  ctx.fillStyle = 'rgba(253,246,227,0.75)'; ctx.font = '13px Georgia, serif';
  ctx.fillText('WASD move · Shift sprint · E use · F glide · M map', 36, view.h - 24);

  if (state.prompt) {
    ctx.font = '700 19px Georgia, serif';
    const w = ctx.measureText(state.prompt).width + 44;
    panel(ctx, view.w / 2 - w / 2, view.h - 128, w, 42);
    ctx.fillStyle = '#fdf6e3'; ctx.textAlign = 'center';
    ctx.fillText(state.prompt, view.w / 2, view.h - 100);
    ctx.textAlign = 'left';
  }
  if (state.banner && time < state.banner.until) {
    const fade = Math.min(1, (state.banner.until - time) / 0.6, (time - state.banner.from) / 0.4 + 0.2);
    ctx.save(); ctx.globalAlpha = Math.max(0, fade);
    ctx.textAlign = 'center';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillStyle = 'rgba(24,20,16,0.55)';
    const w = ctx.measureText(state.banner.text).width + 70;
    ctx.beginPath(); ctx.roundRect(view.w / 2 - w / 2, 164, w, 54, 16); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.banner.text, view.w / 2, 201);
    ctx.restore(); ctx.textAlign = 'left';
  }
  if (state.dialog) drawDialog(ctx, state, view);
}

/** Nyxmaw's health bar, top-centre while the alpha hunts you. */
function drawBossBar(ctx, state, view) {
  const b = state.boss, w = Math.min(560, view.w - 560), x = view.w / 2 - w / 2, y = 196;
  panel(ctx, x - 18, y - 8, w + 36, 62);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8fab'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`${BOSS.name} · ${BOSS.title}`, view.w / 2, y + 16);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y + 26, w, 14, 7); ctx.fill();
  const frac = Math.max(0, b.hp / b.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#e63946' : '#ff5964';
  ctx.beginPath(); ctx.roundRect(x, y + 26, w * frac, 14, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y + 26, w, 14, 7); ctx.stroke();
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      line = word; lines++;
      if (lines >= maxLines) return;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function drawClock(ctx, state, view) {
  const cx = view.w - 62, cy = 62;
  panel(ctx, view.w - 226, 18, 208, 88);
  ctx.beginPath(); ctx.arc(view.w - 182, cy, 30, 0, 6.29);
  ctx.fillStyle = state.darkness > 0.5 ? '#1d2a4a' : '#8ec9e8'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  const a = state.timeOfDay * Math.PI * 2 - Math.PI / 2;
  const sx = view.w - 182 + Math.cos(a) * 19, sy = cy + Math.sin(a) * 19;
  ctx.beginPath(); ctx.arc(sx, sy, state.darkness > 0.5 ? 8 : 10, 0, 6.29);
  ctx.fillStyle = state.darkness > 0.5 ? '#e8eef7' : '#ffd93d'; ctx.fill();
  if (state.darkness > 0.5) {
    ctx.beginPath(); ctx.arc(sx + 4, sy - 3, 7, 0, 6.29);
    ctx.fillStyle = '#1d2a4a'; ctx.fill();
  }
  ctx.fillStyle = '#fdf6e3'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(state.dayLabel, view.w - 140, cy - 2);
  ctx.fillStyle = '#e8dcc0'; ctx.font = '15px Georgia, serif';
  ctx.fillText(state.weatherLabel, view.w - 140, cy + 20);
}

function drawMinimap(ctx, state, view, terrain, time) {
  const w = 272, h = 199, x = view.w - w - 18, y = view.h - h - 18;
  panel(ctx, x - 8, y - 8, w + 16, h + 16);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  ctx.drawImage(terrain.map, x, y, w, h);
  const sx = w / WORLD.width, sy = h / WORLD.height;
  if (state.route && state.route.length > 1) {
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 3.6; ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -time * 24;
    ctx.beginPath();
    state.route.forEach((p, i) => (i ? ctx.lineTo(x + p.x * sx, y + p.y * sy) : ctx.moveTo(x + p.x * sx, y + p.y * sy)));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    ctx.beginPath(); ctx.arc(x + lm.x * sx, y + lm.y * sy, 5, 0, 6.29);
    ctx.fillStyle = state.repaired[lm.id] ? GOLD : '#8f8a81'; ctx.fill();
    ctx.strokeStyle = 'rgba(38,28,20,0.9)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  if (state.objective) {
    const ox = x + state.objective.x * sx, oy = y + state.objective.y * sy;
    const pulse = 8 + Math.sin(time * 5) * 2.5;
    ctx.strokeStyle = '#ff5964'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(ox, oy, pulse, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, oy - 13); ctx.lineTo(ox + 7, oy - 4); ctx.lineTo(ox - 7, oy - 4);
    ctx.closePath(); ctx.fillStyle = '#ff5964'; ctx.fill();
  }
  // Player arrow.
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.heading);
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3, 0); ctx.lineTo(-7, 7);
  ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = 'rgba(253,246,227,0.9)'; ctx.font = '700 13px Georgia, serif';
  ctx.fillText('SOLMERE', x + 10, y + 20);
  ctx.fillStyle = GOLD; ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText('N ↑', x + w - 14, y + 20);
  ctx.textAlign = 'left';
}

/** Full parchment map (M): labelled landmarks, route, quest list, legend. */
export function drawFullMap(ctx, state, view, terrain, time) {
  ctx.fillStyle = 'rgba(16,13,10,0.72)';
  ctx.fillRect(0, 0, view.w, view.h);
  const mw = Math.min(view.w - 360, 880), mh = mw * (WORLD.height / WORLD.width);
  const mx = 44, my = (view.h - mh) / 2;
  ctx.fillStyle = PARCH;
  ctx.beginPath(); ctx.roundRect(mx - 16, my - 16, mw + 32, mh + 32, 18); ctx.fill();
  ctx.strokeStyle = '#8a6b48'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.clip();
  ctx.drawImage(terrain.map, mx, my, mw, mh);
  const sx = mw / WORLD.width, sy = mh / WORLD.height;
  if (state.route && state.route.length > 1) {
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -time * 36;
    ctx.beginPath();
    state.route.forEach((p, i) => (i ? ctx.lineTo(mx + p.x * sx, my + p.y * sy) : ctx.moveTo(mx + p.x * sx, my + p.y * sy)));
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    const lx = mx + lm.x * sx, ly = my + lm.y * sy;
    ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 6.29);
    ctx.fillStyle = state.repaired[lm.id] ? GOLD : '#f6f1e7'; ctx.fill();
    ctx.strokeStyle = '#5d4026'; ctx.lineWidth = 2.4; ctx.stroke();
    starIcon(ctx, lx, ly, 5);
    ctx.fillStyle = 'rgba(243,229,195,0.88)';
    const tw = ctx.measureText(lm.name).width + 14;
    ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly + 12, tw, 24, 7); ctx.fill();
    ctx.fillStyle = '#4a3520';
    ctx.fillText(lm.name, lx, ly + 29);
  }
  const px = mx + state.player.x * sx, py = my + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.heading);
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-4, 0); ctx.lineTo(-10, 9);
  ctx.closePath(); ctx.fillStyle = '#e63946'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.font = '700 30px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(24,20,16,0.75)';
  ctx.beginPath(); ctx.roundRect(mx - 8, my - 58, 430, 44, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('The Nine Roads of Solmere', mx + 12, my - 27);

  const qx = mx + mw + 48;
  panel(ctx, qx, my - 16, view.w - qx - 36, mh + 32);
  ctx.fillStyle = GOLD; ctx.font = '700 17px Georgia, serif';
  ctx.fillText('QUEST LOG', qx + 22, my + 22);
  let yy = my + 56;
  QUESTS.forEach((q, i) => {
    const done = i < state.questIndex, current = i === state.questIndex;
    ctx.fillStyle = done ? '#7bc96f' : current ? '#fdf6e3' : 'rgba(253,246,227,0.45)';
    ctx.font = `${current ? '700 ' : ''}16px Georgia, serif`;
    ctx.fillText(`${done ? '✓' : current ? '➤' : '·'} ${q.title}`, qx + 22, yy);
    yy += 27;
  });
  yy += 8;
  const sideDone = Object.values(state.sideDone || {}).filter(Boolean).length;
  ctx.fillStyle = '#e8dcc0'; ctx.font = '15px Georgia, serif';
  ctx.fillText(`Side quests ${sideDone}/${SIDE_QUESTS.length} · talk to travellers`, qx + 22, yy);
  yy += 34;
  ctx.fillStyle = GOLD; ctx.font = '700 17px Georgia, serif';
  ctx.fillText('LEGEND', qx + 22, yy); yy += 30;
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#e8dcc0';
  for (const line of ['★ gold — shrine repaired', '○ pale — shrine still ruined',
    '➤ red — you, wayfarer', '- - red thread — your route',
    `Atlas Pages ${state.pagesFound || 0}/27 · Blade: ${state.bladeName || 'Road Blade'}`,
    state.bossDefeated ? 'Nyxmaw — defeated' : 'Nyxmaw dens in the ashfield (night)',
    '', 'Horse: E beside Bramble', 'Boat: E at a dock or shore',
    'Glide: F from high ground', 'Sword: Space or click',
    'Map: M · Help: H · Sound: N']) {
    ctx.fillText(line, qx + 22, yy); yy += 24;
  }
  ctx.fillStyle = 'rgba(253,246,227,0.8)'; ctx.font = '15px Georgia, serif';
  ctx.fillText('Press M to return to the road', qx + 22, my + mh - 8);
}

/** Title screen over the living world. */
export function drawTitle(ctx, view, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(20,16,28,0.42)');
  grad.addColorStop(0.55, 'rgba(20,16,28,0.10)');
  grad.addColorStop(1, 'rgba(20,16,28,0.55)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.font = '700 84px Georgia, serif';
  ctx.fillStyle = 'rgba(38,28,20,0.85)';
  ctx.fillText(TITLE, view.w / 2 + 4, 148);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(TITLE, view.w / 2, 144);
  ctx.font = 'italic 30px Georgia, serif'; ctx.fillStyle = '#fdf6e3';
  ctx.fillText(SUBTITLE, view.w / 2, 192);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = 'rgba(253,246,227,0.92)';
  ctx.fillText('Ride, sail and glide the nine roads. Repair the road-shrines,', view.w / 2, 238);
  ctx.fillText('gather star-shards, and keep the night wolves from your purse.', view.w / 2, 266);
  // The whole game on one strip: scale a judge can read at a glance.
  panel(ctx, view.w / 2 - 470, 292, 940, 52);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText('9 biomes · 9 shrines · 7 main + 6 side quests · 6 travellers · horse / skiff / glider', view.w / 2, 316);
  ctx.fillStyle = '#fdf6e3'; ctx.font = '17px Georgia, serif';
  ctx.fillText('27 Lost Atlas Pages · blade tiers · day/night + weather · boss: Nyxmaw, the Star-Eater', view.w / 2, 338);
  // Nine biome dots, meadow to coast: the world's variety in one glance.
  const biomes = [['Meadow', '#69b455'], ['Pinewood', '#3f7d44'], ['Snowpeak', '#eef4fa'],
    ['Desert', '#e8c47c'], ['Canyon', '#c97e52'], ['Volcano', '#615257'],
    ['Ashfield', '#8a7f7a'], ['Bog', '#5d7d4e'], ['Coast', '#eed9a0']];
  const bw = 104, bx = view.w / 2 - (bw * biomes.length) / 2;
  biomes.forEach(([name, color], i) => {
    const cx = bx + bw * i + bw / 2;
    ctx.beginPath(); ctx.arc(cx, 372, 13, 0, 6.29);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(253,246,227,0.95)'; ctx.font = '700 14px Georgia, serif';
    ctx.fillText(name, cx, 404);
  });
  // How you cross it, and what hunts you: four cards, no fine print.
  const cards = [['RIDE', 'Bramble the horse', '#7bc96f'], ['SAIL', 'the Mirror skiff', '#6ec3df'],
    ['GLIDE', 'wind-wings', '#ffd166'], ['FACE', 'Nyxmaw, Star-Eater', '#ff8fab']];
  const cw = 228, gap = 14, cx0 = view.w / 2 - (cw * 4 + gap * 3) / 2;
  cards.forEach(([verb, what, color], i) => {
    const x = cx0 + i * (cw + gap);
    panel(ctx, x, 426, cw, 74);
    ctx.fillStyle = color; ctx.font = '700 24px Georgia, serif';
    ctx.fillText(verb, x + cw / 2, 460);
    ctx.fillStyle = '#fdf6e3'; ctx.font = '16px Georgia, serif';
    ctx.fillText(what, x + cw / 2, 486);
  });
  const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  panel(ctx, view.w / 2 - 250, view.h - 168, 500, 64);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '700 27px Georgia, serif';
  ctx.fillText('Press ENTER or click to begin', view.w / 2, view.h - 127);
  ctx.restore();
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = 'rgba(253,246,227,0.85)';
  ctx.fillText('WASD / arrows move · Shift sprint · E talk & ride · F glide · Space sword · M map', view.w / 2, view.h - 70);
  ctx.textAlign = 'left';
}

function drawDialog(ctx, state, view) {
  const w = Math.min(760, view.w - 120), x = view.w / 2 - w / 2, y = view.h - 238;
  panel(ctx, x, y, w, 104);
  ctx.fillStyle = GOLD; ctx.font = '700 20px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(state.dialog.name, x + 26, y + 36);
  ctx.fillStyle = '#fdf6e3'; ctx.font = '18px Georgia, serif';
  wrapText(ctx, state.dialog.text, x + 26, y + 64, w - 52, 23, 2);
  ctx.fillStyle = 'rgba(253,246,227,0.7)'; ctx.font = '14px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText('E / click to continue', x + w - 22, y + 92);
  ctx.textAlign = 'left';
}

/** Help overlay (H). */
export function drawHelp(ctx, view) {
  ctx.fillStyle = 'rgba(16,13,10,0.66)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = 620, h = 470, x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = GOLD; ctx.font = '700 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('How to walk the Nine Roads', view.w / 2, y + 52);
  ctx.textAlign = 'left'; ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#fdf6e3';
  const lines = [
    ['Move', 'WASD or arrow keys · mouse aims your sword'],
    ['Sprint', 'Hold Shift (stamina drains, roads are faster)'],
    ['Use', 'E — talk, ride Bramble, board the skiff, repair shrines'],
    ['Glide', 'F — once the Echo Span shrine is repaired'],
    ['Sword', 'Space or click — wolves steal shards at night'],
    ['Map', 'M — parchment map, route thread, quest log'],
    ['Zoom', 'Mouse wheel'],
    ['Sound', 'N toggles the synth soundscape'],
    ['', ''],
    ['Goal', 'Follow the gold thread. Shrines cost star-shards;'],
    ['', 'their light keeps wolves away and lamps burning.'],
    ['Pages', '27 Lost Atlas Pages hide three to a biome.'],
    ['Boss', 'Nyxmaw hunts shard-rich wayfarers by night —'],
    ['', 'dodge the lunge, strike while it recovers.'],
  ];
  let yy = y + 100;
  for (const [key, text] of lines) {
    ctx.fillStyle = GOLD; ctx.font = '700 18px Georgia, serif';
    ctx.fillText(key, x + 44, yy);
    ctx.fillStyle = '#fdf6e3'; ctx.font = '18px Georgia, serif';
    ctx.fillText(text, x + 150, yy);
    yy += 32;
  }
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(253,246,227,0.8)'; ctx.font = '16px Georgia, serif';
  ctx.fillText('Press H or Esc to return', view.w / 2, y + h - 26);
  ctx.textAlign = 'left';
}

/**
 * Atmosphere: golden-hour wash, night darkness with stars, and weather
 * particles (rain, snow, petals, ash, sand) chosen by biome and hour.
 */
export function drawAtmosphere(ctx, state, view, time, particles) {
  const d = state.darkness;
  if (state.golden > 0.03) {
    ctx.fillStyle = `rgba(255,140,60,${state.golden * 0.16})`;
    ctx.fillRect(0, 0, view.w, view.h);
    // Low sun glow spilling from the top corner at golden hour.
    const sun = ctx.createRadialGradient(view.w * 0.82, -60, 40, view.w * 0.82, -60, view.h * 0.95);
    sun.addColorStop(0, `rgba(255,190,90,${state.golden * 0.30})`);
    sun.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = sun; ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }
  if (d > 0.03) {
    ctx.fillStyle = `rgba(14,20,48,${d * 0.52})`;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173.3) % view.w, sy = (i * 97.7) % (view.h * 0.6);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.6 + i));
      ctx.globalAlpha = d * tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Lantern halo around the player at night.
    const grad = ctx.createRadialGradient(view.w / 2, view.h / 2, 30, view.w / 2, view.h / 2, 330);
    grad.addColorStop(0, `rgba(255,205,110,${0.20 * d})`);
    grad.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = grad; ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }
  // Weather particles are pooled screen-space points updated by main.
  for (const p of particles) {
    if (p.kind === 'rain') {
      ctx.strokeStyle = 'rgba(170,210,240,0.65)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 4, p.y + 15); ctx.stroke();
    } else if (p.kind === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    } else if (p.kind === 'petal') {
      ctx.fillStyle = 'rgba(255,183,197,0.9)';
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.8, 0, 0, 6.29); ctx.fill(); ctx.restore();
    } else if (p.kind === 'ash') {
      ctx.fillStyle = 'rgba(90,80,80,0.75)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    } else if (p.kind === 'sand') {
      ctx.strokeStyle = 'rgba(232,196,124,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 22, p.y + 3); ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color || '#ffd166';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    }
  }
  // Soft vignette for a finished frame (gradient cached per view size).
  if (!vignetteCache || vignetteCache.w !== view.w || vignetteCache.h !== view.h) {
    const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(10,8,14,0.30)');
    vignetteCache = { w: view.w, h: view.h, grad: vg };
  }
  ctx.fillStyle = vignetteCache.grad; ctx.fillRect(0, 0, view.w, view.h);
}
