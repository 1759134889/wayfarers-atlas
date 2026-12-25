// Nyxmaw, the Star-Eater — the boss fight, plus the Lost Atlas Pages
// collectible hunt. The alpha dens in the ashfield, wakes when a
// shard-rich wayfarer crosses its ground after dark (or strays close),
// lunges in telegraphed charges, calls gloam-wolves at half health,
// and pays out the stars it stole. Sword hits land through hitBoss().

import { BOSS, ATLAS_PAGES, BLADE_TIERS } from './config.js';

export function createBoss() {
  return {
    x: BOSS.den.x, y: BOSS.den.y, dir: -1, speed: 0,
    hp: BOSS.hp, maxHp: BOSS.hp, awake: false, defeated: false,
    phase: 'stalk', phaseTimer: 0, hitCd: 0, hurtFlash: 0, summoned: false,
  };
}

export function createAtlasPages() {
  return ATLAS_PAGES.map((p) => ({ ...p, taken: false }));
}

/** Current blade tier from shrines relit (growth you can see). */
export function bladeTier(state) {
  const lit = Object.values(state.repaired).filter(Boolean).length;
  let tier = BLADE_TIERS[0];
  for (const t of BLADE_TIERS) if (lit >= t.shrines) tier = t;
  return tier;
}

/**
 * Advance the boss one tick. Returns events main.js presents:
 * { woke, lunged, summoned, hitPlayer } — damage itself is applied
 * here so the fight rules live in one place.
 */
export function updateBoss(state, dt, hooks) {
  const b = state.boss, p = state.player;
  const events = {};
  if (b.defeated || state.screen !== 'play') return events;
  b.hitCd = Math.max(0, b.hitCd - dt);
  b.hurtFlash = Math.max(0, b.hurtFlash - dt * 4);
  const dx = p.x - b.x, dy = p.y - b.y, dist = Math.hypot(dx, dy) || 1;

  if (!b.awake) {
    const nightHunt = state.darkness > 0.45 && dist < 760 && state.shards >= 8;
    if (nightHunt || dist < 300) {
      b.awake = true; b.phase = 'stalk'; b.phaseTimer = 1.6;
      events.woke = true;
    }
    return events;
  }
  if (dist > 1500) { // lost the scent: back to the den, wounds kept
    b.awake = false; b.x = BOSS.den.x; b.y = BOSS.den.y; b.speed = 0;
    return events;
  }
  b.dir = dx >= 0 ? 1 : -1;
  b.phaseTimer -= dt;
  const enraged = b.hp <= b.maxHp / 2;
  if (!b.summoned && enraged) {
    b.summoned = true; events.summoned = true;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.28;
      state.wolves.push({ x: b.x + Math.cos(a) * 190, y: b.y + Math.sin(a) * 150,
        dir: 1, speed: 0, flee: 0, hitCd: 0 });
    }
  }

  if (b.phase === 'stalk') {
    const sp = enraged ? 315 : 268;
    b.speed = sp;
    if (dist > 150) { b.x += (dx / dist) * sp * dt; b.y += (dy / dist) * sp * dt; }
    else { // circle the prey, looking for the opening
      b.x += (-dy / dist) * sp * 0.7 * dt; b.y += (dx / dist) * sp * 0.7 * dt;
    }
    if (b.phaseTimer <= 0 && dist < 560 && p.mode !== 'glide' && p.mode !== 'boat') {
      b.phase = 'telegraph'; b.phaseTimer = 0.65;
      b.lungeDx = dx / dist; b.lungeDy = dy / dist;
    }
  } else if (b.phase === 'telegraph') {
    b.speed = 0; // crouched, eyes lit — dodge now
    b.lungeDx = dx / dist; b.lungeDy = dy / dist;
    if (b.phaseTimer <= 0) {
      b.phase = 'lunge'; b.phaseTimer = 0.42; events.lunged = true;
    }
  } else if (b.phase === 'lunge') {
    const sp = enraged ? 880 : 760;
    b.speed = sp;
    b.x += b.lungeDx * sp * dt; b.y += b.lungeDy * sp * dt;
    if (dist < 74 && b.hitCd <= 0 && p.hurtCd <= 0 && p.mode !== 'glide') {
      b.hitCd = 1.8; p.hurtCd = 1.2;
      const stolen = Math.min(6, state.shards);
      state.shards -= stolen;
      state.hearts = Math.max(0, state.hearts - 1);
      events.hitPlayer = { stolen };
      hooks.knockback(b.lungeDx, b.lungeDy);
      if (state.hearts <= 0) hooks.faint();
    }
    if (b.phaseTimer <= 0) { b.phase = 'recover'; b.phaseTimer = enraged ? 0.9 : 1.3; }
  } else { // recover: panting, wide open to the blade
    b.speed = 0;
    if (b.phaseTimer <= 0) { b.phase = 'stalk'; b.phaseTimer = enraged ? 1.1 : 1.7; }
  }
  return events;
}

/** A sword swing connects: 1 damage, 2 while Nyxmaw recovers. */
export function hitBoss(state) {
  const b = state.boss;
  if (!b.awake || b.defeated) return null;
  const damage = b.phase === 'recover' ? 2 : 1;
  b.hp -= damage;
  b.hurtFlash = 1;
  if (b.hp <= 0) {
    b.defeated = true; b.awake = false; b.speed = 0;
    state.shards += BOSS.reward;
    state.maxHearts = Math.min(8, state.maxHearts + 1);
    state.hearts = state.maxHearts;
    return { defeated: true, damage };
  }
  if (b.phase === 'stalk') { b.phase = 'telegraph'; b.phaseTimer = 0.8; }
  return { defeated: false, damage, hp: b.hp };
}

/** Pick up any Lost Atlas Page underfoot; every six mend a heart. */
export function collectAtlasPages(state) {
  const p = state.player;
  if (p.mode === 'glide' && p.altitude > 60) return null;
  for (const page of state.pages) {
    if (page.taken) continue;
    if (Math.hypot(page.x - p.x, page.y - p.y) < 52) {
      page.taken = true;
      state.pagesFound++;
      const milestone = state.pagesFound % 6 === 0;
      if (milestone) state.hearts = Math.min(state.maxHearts, state.hearts + 1);
      return { page, found: state.pagesFound, total: state.pages.length, milestone };
    }
  }
  return null;
}
