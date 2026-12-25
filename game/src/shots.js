// Screenshot staging behind ?shot=cover|map|boss|summit. Each scene sets
// the real game state (position, hour, quest, repairs, vehicle, boss)
// and lets the normal renderer draw it, so every frame is the game as
// played: cover glide, parchment map, the Nyxmaw boss fight, finale.

export function stageShot(state, name) {
  state.screen = 'play';
  state.shards = 24;
  state.hearts = 5;
  state.maxHearts = 6;
  state.pagesFound = 14;
  state.pages.forEach((pg, i) => { pg.taken = i < 14; });
  state.unlocks = { horse: true, boat: true, glider: true };
  const repair = (...ids) => ids.forEach((id) => { state.repaired[id] = true; });

  if (name === 'map') {
    state.questIndex = 3;
    repair('meadowfast', 'mosswright');
    state.player.x = 1180; state.player.y = 2380;
    state.player.heading = -0.5; state.player.dir = 1;
    state.timeOfDay = 0.42;
    state.screen = 'map';
    state.zoom = 0.9;
  } else if (name === 'boss') {
    // Night in the ashfield: Nyxmaw mid-hunt, gloam pack called,
    // Cinderforge lit behind, boss bar live.
    state.questIndex = 5;
    repair('meadowfast', 'mosswright', 'mirror', 'echo');
    state.shards = 31;
    state.hearts = 4;
    state.player.x = 4380; state.player.y = 2220;
    state.player.heading = 0.4; state.player.dir = 1;
    state.player.swing = 0.75;
    state.timeOfDay = 0.815;
    state.zoom = 0.86;
    state.modeLabel = 'Boss fight';
    state.boss.x = 4620; state.boss.y = 2140;
    state.boss.dir = -1; state.boss.speed = 268;
    state.boss.awake = true; state.boss.hp = 7; state.boss.phase = 'stalk';
    state.wolves = [
      { x: 4180, y: 2380, dir: 1, speed: 240, flee: 0, hitCd: 0 },
      { x: 4520, y: 2400, dir: -1, speed: 225, flee: 0, hitCd: 0 },
      { x: 4720, y: 2280, dir: -1, speed: 235, flee: 0, hitCd: 0 },
    ];
    state.horse.x = 4200; state.horse.y = 2100; state.horse.dir = 1;
  } else if (name === 'summit') {
    state.questIndex = 7;
    repair('meadowfast', 'mosswright', 'mirror', 'echo', 'cinderforge', 'pilgrim', 'dial', 'bogwhisper', 'tidegate');
    state.pagesFound = 27;
    state.pages.forEach((pg) => { pg.taken = true; });
    state.bossDefeated = true;
    state.boss.defeated = true;
    state.player.x = 905; state.player.y = 665;
    state.player.heading = -2.2; state.player.dir = -1;
    state.timeOfDay = 0.30;
    state.zoom = 0.88;
    state.banner = { text: 'The nine roads sing — Solmere is whole again', from: 0, until: 1e9 };
    state.fireworks = true;
  } else {
    // Cover: gliding at golden hour over Meadowfast — windmill, red
    // roofs, lit shrine, horse and traveller below, quest tracker,
    // minimap route and collection counters all live.
    state.questIndex = 4;
    repair('meadowfast', 'mosswright', 'mirror');
    state.player.x = 1260; state.player.y = 2330;
    state.player.mode = 'glide';
    state.player.altitude = 175;
    state.player.heading = 2.55; state.player.dir = -1;
    state.player.speed = 560;
    state.timeOfDay = 0.715;
    state.zoom = 0.8;
    state.modeLabel = 'Gliding · altitude 175m';
    state.horse.x = 1130; state.horse.y = 2530; state.horse.dir = 1;
  }
  state.routeDirty = true;
}
