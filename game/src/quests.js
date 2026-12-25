// Quest logic: main chain, side fetch-quests, shrine repair costs and
// travel unlocks. Pure state transitions — main.js owns rendering and sound.

import { LANDMARKS, PEOPLE, QUESTS, SIDE_QUESTS } from './config.js';

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);
export const personById = (id) => PEOPLE.find((p) => p.id === id);

/** Where the gold thread points right now, and what the tracker should say. */
export function currentObjective(state) {
  const side = state.sideActive;
  if (side) {
    const q = SIDE_QUESTS.find((s) => s.id === side.id);
    if (side.stage === 'fetch') {
      return { x: q.item.x, y: q.item.y, label: q.item.label,
        text: `${q.title}: find the ${q.item.label}${q.item.count ? ` (${side.got}/${q.item.count})` : ''}` };
    }
    const target = personById(q.deliver || q.giver);
    return { x: target.x, y: target.y, label: target.name,
      text: `${q.title}: return to ${target.name}` };
  }
  const quest = QUESTS[state.questIndex];
  if (!quest) return null;
  if (quest.kind === 'talk') {
    const p = personById(quest.at);
    return { x: p.x, y: p.y, label: p.name, text: quest.objective };
  }
  const lm = landmarkById(quest.at);
  return { x: lm.x, y: lm.y, label: lm.name, text: quest.objective };
}

/**
 * The single most relevant thing E would do here: talk, repair, mount,
 * board, or pick up a quest item. Returns null when nothing is in reach.
 */
export function nearestInteraction(state) {
  const p = state.player;
  const near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
  if (p.mode === 'horse') return { kind: 'dismount', prompt: 'E — dismount Bramble' };
  if (p.mode === 'boat') return { kind: 'leaveBoat', prompt: 'E — step ashore' };
  if (p.mode === 'glide') return null;

  for (const person of PEOPLE) {
    if (near(person.x, person.y, 86))
      return { kind: 'talk', person, prompt: `E — talk to ${person.name}` };
  }
  for (const lm of LANDMARKS) {
    if (!state.repaired[lm.id] && near(lm.x, lm.y, 120)) {
      const afford = state.shards >= lm.cost;
      return { kind: 'repair', landmark: lm,
        prompt: afford ? `E — repair ${lm.shrine} (${lm.cost} star-shards)`
                       : `${lm.shrine} needs ${lm.cost} star-shards — you hold ${state.shards}` };
    }
  }
  if (state.unlocks.horse && near(state.horse.x, state.horse.y, 92))
    return { kind: 'mount', prompt: 'E — ride Bramble' };
  if (state.unlocks.boat && near(state.boat.x, state.boat.y, 110))
    return { kind: 'board', prompt: 'E — board the skiff' };
  if (state.sideActive && state.sideActive.stage === 'fetch') {
    const q = SIDE_QUESTS.find((s) => s.id === state.sideActive.id);
    for (const item of state.sideItems) {
      if (!item.taken && near(item.x, item.y, 70))
        return { kind: 'pickup', item, quest: q, prompt: `E — take the ${q.item.label}` };
    }
  }
  return null;
}

/**
 * Apply a shrine repair: spend shards, light the road, advance the main
 * chain when this shrine was its target, grant travel unlocks.
 * Returns a result describing banners/sound for main to present.
 */
export function repairShrine(state, landmark) {
  if (state.shards < landmark.cost) return { ok: false };
  state.shards -= landmark.cost;
  state.repaired[landmark.id] = true;
  const result = { ok: true, banner: `${landmark.name} shines again`, advanced: false, finale: false };
  const quest = QUESTS[state.questIndex];
  if (quest && quest.kind === 'shrine' && quest.at === landmark.id) {
    result.advanced = true;
    result.banner = quest.banner;
    if (quest.reward) state.unlocks[quest.reward] = true;
    state.questIndex++;
    if (state.questIndex >= QUESTS.length) result.finale = true;
  }
  // The skiff also answers once the lake shrine is lit, quest order or not.
  if (landmark.id === 'mirror') state.unlocks.boat = true;
  if (landmark.id === 'echo') state.unlocks.glider = true;
  return result;
}

/** Talking to Mara completes the first quest and grants the horse. */
export function talkToPerson(state, person) {
  const quest = QUESTS[state.questIndex];
  if (quest && quest.kind === 'talk' && quest.at === person.id) {
    state.unlocks.horse = true;
    state.questIndex++;
    return { banner: quest.banner, advanced: true };
  }
  return { advanced: false };
}

/** Offer / progress / finish a side quest through its giver. */
export function sideQuestTalk(state, person) {
  if (state.sideActive) {
    const q = SIDE_QUESTS.find((s) => s.id === state.sideActive.id);
    const targetId = q.deliver || q.giver;
    if (state.sideActive.stage === 'return' && person.id === targetId) {
      state.sideActive = null;
      state.sideDone[q.id] = true;
      state.shards += q.reward;
      return { text: `${q.done} (+${q.reward} star-shards)`, banner: `${q.title} complete` };
    }
    return null;
  }
  const offer = SIDE_QUESTS.find((s) => s.giver === person.id && !state.sideDone[s.id]);
  if (!offer) return null;
  state.sideActive = { id: offer.id, stage: offer.item ? 'fetch' : 'return', got: 0 };
  state.sideItems = [];
  if (offer.item) {
    const count = offer.item.count || 1;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 6.28 + 0.7;
      const r = count > 1 ? (offer.item.spread || 200) * (0.4 + i * 0.3) : 0;
      state.sideItems.push({
        x: offer.item.x + Math.cos(a) * r,
        y: offer.item.y + Math.sin(a) * r * 0.7,
        taken: false,
      });
    }
  }
  return { text: offer.offer, banner: `Side quest: ${offer.title}` };
}

/** Pick up one fetch item; flips the quest to its return leg when complete. */
export function pickupSideItem(state, item) {
  item.taken = true;
  const q = SIDE_QUESTS.find((s) => s.id === state.sideActive.id);
  state.sideActive.got++;
  const need = q.item.count || 1;
  if (state.sideActive.got >= need) {
    state.sideActive.stage = 'return';
    const target = personById(q.deliver || q.giver);
    return { banner: `${q.item.label} secured — return to ${target.name}` };
  }
  return { banner: `${q.item.label} ${state.sideActive.got}/${need}` };
}
