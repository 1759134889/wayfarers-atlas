// Wayfarer's Atlas — world data: biomes, landmarks, roads, quests, people.
// Everything the game knows about Solmere lives here as plain data; the
// systems in the other files read it and never hard-code names of their own.

export const WORLD = { width: 5200, height: 3800 };
export const TITLE = "WAYFARER'S ATLAS";
export const SUBTITLE = 'The Nine Roads of Solmere';

// Biome seeds: the nearest seed (warped by noise) paints each patch of ground.
export const BIOME_SEEDS = [
  { biome: 'grass', x: 800, y: 2500 }, { biome: 'grass', x: 1900, y: 2700 },
  { biome: 'forest', x: 1400, y: 1400 }, { biome: 'forest', x: 2200, y: 900 },
  { biome: 'snow', x: 650, y: 550 }, { biome: 'snow', x: 1500, y: 350 },
  { biome: 'desert', x: 4300, y: 650 }, { biome: 'desert', x: 3600, y: 450 },
  { biome: 'canyon', x: 3400, y: 1250 }, { biome: 'canyon', x: 4100, y: 1350 },
  { biome: 'volcano', x: 4650, y: 1850 }, { biome: 'ash', x: 4200, y: 2150 },
  { biome: 'swamp', x: 2550, y: 3250 }, { biome: 'swamp', x: 1750, y: 3350 },
  { biome: 'coast', x: 4450, y: 2950 }, { biome: 'grass', x: 3300, y: 2650 },
  { biome: 'forest', x: 900, y: 1750 }, { biome: 'grass', x: 2750, y: 1500 },
];

export const BIOME_COLORS = {
  grass:  { base: '#69b455', dark: '#4e9440', light: '#8fce72', speck: '#57a047' },
  forest: { base: '#3f7d44', dark: '#2f6336', light: '#57995c', speck: '#356e3b' },
  snow:   { base: '#f2f7fb', dark: '#d3e2ee', light: '#ffffff', speck: '#e0ebf4' },
  desert: { base: '#e8c47c', dark: '#d3a95c', light: '#f6dc9f', speck: '#dbb56a' },
  canyon: { base: '#c97e52', dark: '#a85f3a', light: '#e09a68', speck: '#b56c44' },
  volcano:{ base: '#4a3f42', dark: '#352c2f', light: '#615257', speck: '#57484d' },
  ash:    { base: '#8a7f7a', dark: '#6f635e', light: '#a29891', speck: '#7a6f6a' },
  swamp:  { base: '#5d7d4e', dark: '#46603a', light: '#77995f', speck: '#4e6d41' },
  coast:  { base: '#eed9a0', dark: '#dec184', light: '#f9ecc0', speck: '#e3cb8d' },
};

// The nine road-shrines. Each is a landmark with its own silhouette; repairing
// one lights the road around it and pushes back the night wolves.
export const LANDMARKS = [
  { id: 'meadowfast', name: 'Meadowfast', shrine: 'Meadowfast Road-Shrine', biome: 'grass',
    x: 900, y: 2620, kind: 'village', cost: 5, flavor: 'Tall grasses remember every traveler.' },
  { id: 'mosswright', name: 'Mosswright Cloister', shrine: 'Mosswright Cloister', biome: 'forest',
    x: 1520, y: 1460, kind: 'cloister', cost: 8, flavor: 'Pine shadows guard old carvings.' },
  { id: 'mirror', name: 'Mirror Meridian', shrine: 'Mirror Meridian Shrine', biome: 'lake',
    x: 2620, y: 1980, kind: 'lakeShrine', cost: 10, flavor: 'Still water maps nine roads.' },
  { id: 'echo', name: 'Echo Span', shrine: 'Echo Span Shrine', biome: 'canyon',
    x: 3420, y: 1240, kind: 'canyonBridge', cost: 12, flavor: 'Red walls repeat lone hoofbeats.' },
  { id: 'cinderforge', name: 'Cinderforge', shrine: 'Cinderforge Road-Shrine', biome: 'volcano',
    x: 4620, y: 1900, kind: 'forge', cost: 15, flavor: 'Black stone glows beneath crust.' },
  { id: 'pilgrim', name: 'White Pilgrim Cairn', shrine: 'White Pilgrim Cairn', biome: 'snow',
    x: 680, y: 560, kind: 'summit', cost: 18, flavor: 'Thin air rings frozen bells.' },
  { id: 'dial', name: 'Sunken Dial', shrine: 'Sunken Dial Shrine', biome: 'desert',
    x: 4320, y: 680, kind: 'dial', cost: 14, flavor: 'Wind writes routes in sand.' },
  { id: 'bogwhisper', name: 'Bog-Whisper Cairn', shrine: 'Bog-Whisper Cairn', biome: 'swamp',
    x: 2560, y: 3260, kind: 'bogCairn', cost: 11, flavor: 'Frog song masks safe footing.' },
  { id: 'tidegate', name: 'Tidegate Pier', shrine: 'Tidegate Compass Pier', biome: 'coast',
    x: 4480, y: 2980, kind: 'harbor', cost: 13, flavor: 'Salt winds turn worn compasses.' },
];

// Roads: polylines of waypoints joining the shrines into one traversable web.
export const ROADS = [
  [[900,2620],[1250,2350],[1500,2050],[1520,1460]],
  [[1520,1460],[1100,1050],[680,560]],
  [[1520,1460],[2050,1600],[2380,1850]],
  [[2380,1850],[2620,1980]],
  [[2620,1980],[3000,1750],[3420,1240]],
  [[3420,1240],[3900,1000],[4320,680]],
  [[3420,1240],[4050,1500],[4620,1900]],
  [[4620,1900],[4650,2450],[4480,2980]],
  [[4480,2980],[3850,3150],[3300,3000],[2560,3260]],
  [[2560,3260],[1900,3100],[1300,2850],[900,2620]],
  [[900,2620],[1750,2750],[2560,3260]],
  [[2380,1850],[2250,2450],[2560,3260]],
  [[3300,3000],[3550,2400],[4050,1500]],
];

// Water: the Mirror lake, the south-east sea, and the river joining them.
export const LAKE = { x: 2620, y: 1980, rx: 430, ry: 300 };
export const SEA = { x: 5050, y: 3350, rx: 1050, ry: 820 };
export const RIVER = [[2900,2200],[3300,2550],[3750,2850],[4250,3100],[4650,3250]];

// Peaks you can glide from (and that block walking at their core).
export const PEAKS = [
  { x: 680, y: 560, r: 300, h: 260, snow: true },
  { x: 4620, y: 1900, r: 330, h: 290, volcano: true },
  { x: 3420, y: 1240, r: 240, h: 170, mesa: true },
  { x: 1150, y: 800, r: 210, h: 180, snow: true },
  { x: 3950, y: 800, r: 200, h: 150, mesa: true },
  { x: 2050, y: 650, r: 190, h: 160, snow: true },
];

export const PEOPLE = [
  { id: 'mara', name: 'Mara Widestep', x: 980, y: 2540, coat: '#b8452f', hat: '#7a4a21',
    line: 'A steady horse remembers kindness. Take Bramble — the roads need you more than I do.' },
  { id: 'fenwick', name: 'Fenwick Root', x: 1580, y: 1540, coat: '#3f6d4e', hat: '#2c4a34',
    line: 'The green road hides its turns. Follow the gold thread on your map, wayfarer.' },
  { id: 'idra', name: 'Captain Idra Sol', x: 4410, y: 2890, coat: '#274b73', hat: '#16283d',
    line: 'Tide charts outlast royal decrees. The skiff is yours once the lake shrine shines.' },
  { id: 'nunuk', name: 'Nunuk Frost', x: 760, y: 700, coat: '#5b7fa6', hat: '#e8eef4',
    line: 'Walk softly where snow remembers. Wolves hunt the dark — shrine-light keeps them off.' },
  { id: 'pell', name: 'Pell Marlow', x: 2700, y: 2060, coat: '#7d5ba6', hat: '#4a3566',
    line: 'Blank spaces invite careful courage. I charted every road but the last one.' },
  { id: 'oren', name: 'Sister Oren', x: 3350, y: 1330, coat: '#c2a15a', hat: '#8a6f35',
    line: 'Restored stones reopen closed paths. Glide from the Span when the wind sings.' },
];

// Main quest chain. `at` is a landmark id or a person id; rewards unlock travel.
export const QUESTS = [
  { title: 'The Cartographer\u2019s Errand', objective: 'Talk to Mara Widestep in Meadowfast',
    at: 'mara', kind: 'talk', reward: 'horse', banner: 'Bramble the horse is yours — press E beside him to ride' },
  { title: 'First Light', objective: 'Repair the Meadowfast Road-Shrine (5 star-shards)',
    at: 'meadowfast', kind: 'shrine', banner: 'The first road shines again' },
  { title: 'Into the Green', objective: 'Ride north and repair Mosswright Cloister (8 star-shards)',
    at: 'mosswright', kind: 'shrine', reward: 'boat', banner: 'Pine shadows retreat — a skiff waits at the lake dock' },
  { title: 'Still Water', objective: 'Sail to Mirror Meridian and repair its shrine (10 star-shards)',
    at: 'mirror', kind: 'shrine', banner: 'Still water, bright road' },
  { title: 'Where Walls Repeat', objective: 'Repair the Echo Span Shrine (12 star-shards)',
    at: 'echo', kind: 'shrine', reward: 'glider', banner: 'Wind-wings fitted — press F to glide from high ground' },
  { title: 'Black Stone, Bright Road', objective: 'Repair the Cinderforge Road-Shrine (15 star-shards)',
    at: 'cinderforge', kind: 'shrine', banner: 'Even the ash road glows' },
  { title: 'The Last Bell', objective: 'Climb to the White Pilgrim Cairn and repair it (18 star-shards)',
    at: 'pilgrim', kind: 'shrine', banner: 'The nine roads sing — Solmere is whole again' },
];

// Fetch-and-carry side quests, offered by talking to their giver.
export const SIDE_QUESTS = [
  { id: 'bell', giver: 'mara', title: 'The Shepherd\u2019s Bell',
    offer: 'Wolves scattered my flock and the lead bell rolled east. Bring it back?',
    item: { x: 1450, y: 2450, label: 'Shepherd\u2019s Bell' }, reward: 12,
    done: 'That chime! The flock will find its way home now.' },
  { id: 'moss', giver: 'fenwick', title: 'Silver Moss',
    offer: 'Silver moss grows by the bog pools. Three tufts would mend my ferrykeeper.',
    item: { x: 2400, y: 3380, label: 'Silver Moss', count: 3, spread: 260 }, reward: 14,
    done: 'Cool as river water. He will mend, thanks to you.' },
  { id: 'case', giver: 'oren', title: 'The Sealed Map Case',
    offer: 'Carry this map case to Captain Idra at Tidegate before the storm wipes the trail.',
    deliver: 'idra', reward: 16,
    done: 'Sealed and dry. Pell\u2019s last chart is safe with me.' },
  { id: 'fleet', giver: 'pell', title: 'Pell\u2019s Paper Fleet',
    offer: 'Three paper boats escaped down the river. Fish them out before the sea reads my wishes.',
    item: { x: 3400, y: 2620, label: 'Paper Boat', count: 3, spread: 340 }, reward: 18,
    done: 'Every wish accounted for. The river keeps its secrets another year.' },
  { id: 'harvest', giver: 'nunuk', title: 'Bitter Harvest',
    offer: 'Frost-herbs grow on the white slope. Three bundles will keep the cairn lamps fed.',
    item: { x: 1050, y: 820, label: 'Frost-Herb', count: 3, spread: 300 }, reward: 18,
    done: 'Bitter, bright, and enough. The long night will not find us dark.' },
  { id: 'constellation', giver: 'idra', title: 'The Ninth Constellation',
    offer: 'My star-chart fell on the coast road. Bring it back and I will teach you the ninth road.',
    item: { x: 3950, y: 3050, label: 'Star-Chart' }, reward: 20,
    done: 'There — nine roads, nine stars. You sail by both now, wayfarer.' },
];

// Nyxmaw, the Star-Eater: the alpha behind every stolen star-shard. It
// dens in the ashfield and hunts whoever carries light after dark.
export const BOSS = {
  name: 'Nyxmaw, the Star-Eater', title: 'Alpha of the Gloam Pack',
  den: { x: 4250, y: 2280 }, hp: 12, reward: 30,
  intro: 'Nyxmaw, the Star-Eater, has your scent',
  victory: 'Nyxmaw falls — the stolen stars rain home (+30 star-shards, +1 heart)',
};

// 27 Lost Atlas Pages, three hidden in each biome. Every six pages
// mend a heart; the full set is the cartographer's true atlas.
export const ATLAS_PAGES = [
  [700, 2400], [1150, 2750], [2050, 2550],           // meadow
  [1350, 1250], [1750, 1650], [2300, 1050],          // pine forest
  [520, 720], [980, 420], [1620, 520],               // snowpeak
  [4150, 520], [4520, 850], [3750, 620],             // desert
  [3250, 1080], [3650, 1420], [4050, 1180],          // canyon
  [4480, 1720], [4820, 2050], [4380, 2050],          // volcano
  [4050, 2320], [4450, 2380], [4180, 1980],          // ashfield
  [2350, 3120], [2750, 3420], [1950, 3220],          // bog
  [4250, 2820], [4650, 3150], [4050, 2980],          // coast
].map(([x, y], i) => ({ x, y, id: i }));

// Blade tiers earned by relighting shrines: longer reach, brighter steel.
export const BLADE_TIERS = [
  { shrines: 0, name: 'Road Blade', reach: 118, color: '#dfe6ee' },
  { shrines: 2, name: 'Lampsteel', reach: 138, color: '#ffe9a8' },
  { shrines: 5, name: 'Shrinefire Edge', reach: 158, color: '#ffb35c' },
  { shrines: 8, name: 'Dawnbreaker', reach: 182, color: '#fff3c4' },
];

export const TUNING = {
  walkSpeed: 215, sprintSpeed: 330, horseSpeed: 520, boatSpeed: 380, glideSpeed: 560,
  dayLength: 300, // seconds for a full day-night cycle
  startTime: 0.36, // morning
  wolfNightCount: 5,
};
