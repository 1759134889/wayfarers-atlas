// Screenshot staging behind ?shot=cover|map|night|summit. Each scene sets
// the real game state (position, hour, quest, repairs, vehicle) and lets
// the normal renderer draw it, so every frame is the game as played.

export function stageShot(state, name) {
  state.screen = 'play';
  state.shards = 24;
  state.hearts = 5;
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
  } else if (name === 'night') {
    state.questIndex = 2;
    repair('meadowfast');
    state.player.x = 1180; state.player.y = 2400;
    state.player.mode = 'horse';
    state.player.heading = 0.65; state.player.dir = 1;
    state.player.speed = 520;
    state.horse.x = state.player.x; state.horse.y = state.player.y;
    state.timeOfDay = 0.92;
    state.zoom = 0.92;
    state.modeLabel = 'Riding Bramble';
    state.wolves = [
      { x: 1045, y: 2495, dir: 1, speed: 240, flee: 0, hitCd: 0 },
      { x: 1310, y: 2260, dir: -1, speed: 225, flee: 0, hitCd: 0 },
    ];
  } else if (name === 'summit') {
    state.questIndex = 7;
    repair('meadowfast', 'mosswright', 'mirror', 'echo', 'cinderforge', 'pilgrim', 'dial', 'bogwhisper', 'tidegate');
    state.player.x = 905; state.player.y = 665;
    state.player.heading = -2.2; state.player.dir = -1;
    state.timeOfDay = 0.30;
    state.zoom = 0.88;
    state.banner = { text: 'The nine roads sing — Solmere is whole again', from: 0, until: 1e9 };
    state.fireworks = true;
  } else {
    // Cover: gliding at golden hour over Meadowfast — windmill, red roofs,
    // the road and its gold route thread below, quest tracker live.
    state.questIndex = 2;
    repair('meadowfast');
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
