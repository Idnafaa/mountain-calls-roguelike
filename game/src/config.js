// config.js — the pass itself: nine regions, the gear that opens it,
// the things that live in it, and the three quests a seed can set.
// Nothing here is copied from another roguelike; the names are our own.
export const MAP_W = 56;
export const MAP_H = 20;
export const PACK_SLOTS = 4;
export const PLAYER_MAX_HP = 20;
export const HERB_HEAL = 6;
export const MAX_HERBS = 3;

export const REGIONS = [
  { name: 'Trailhead',        desc: 'foothills pines',      light: 12, foes: ['bat'] },
  { name: 'Pinewood',         desc: 'tall resin pines',     light: 12, foes: ['goat', 'bat'] },
  { name: 'Old Quarry',       desc: 'cut stone and dust',   light: 11, foes: ['bandit', 'goat'] },
  { name: 'Mist Hollow',      desc: 'cold white mist',      light: 6, foes: ['wraith', 'bat'] },
  { name: 'Frozen Stair',     desc: 'ice over black rock',  light: 11, foes: ['wolf', 'goat'] },
  { name: 'Wind Gap',         desc: 'a howling cut',        light: 12, foes: ['bandit', 'goat'] },
  { name: 'Shrine of Echoes', desc: 'a bell that answers',  light: 6, foes: ['wraith', 'bandit'] },
  { name: 'Cursed Switchbacks', desc: 'switchbacks in miasma', light: 9, foes: ['troll', 'wraith'] },
  { name: 'The Summit',       desc: 'wind and thin air',    light: 12, foes: ['troll', 'wolf'] },
];

export const QUEST_KINDS = ['relic', 'curse', 'beast'];

export const QUEST_TEXT = {
  relic: {
    title: 'Recover the Sunken Bell',
    goal: 'Carry the bell from the Shrine of Echoes back to the Trailhead.',
    clue: 'The bell sleeps where echoes answer — the Shrine of Echoes.',
  },
  curse: {
    title: 'Break the Mountain Curse',
    goal: 'Gather 3 ward shards, then break the curse at the shrine.',
    clue: 'Three shards, cold as river stones, wait in the Mist Hollow, the Wind Gap and the Cursed Switchbacks. Break the curse at the Shrine of Echoes.',
  },
  beast: {
    title: 'Drive Out the Summit Warden',
    goal: 'Slay the Warden on the Summit, then walk back down alive.',
    clue: 'The Warden nests on the Summit and answers no call but a blade.',
  },
};

// Gear: id, glyph, name, what it opens, and a one-line use note.
export const GEAR = {
  rope:     { glyph: 'R', name: 'Climbing rope',  use: 'lets you cross chasm (~)' },
  lantern:  { glyph: 'L', name: 'Storm lantern',  use: 'lights dark rooms; wraiths cannot drain in its light' },
  crampons: { glyph: 'C', name: 'Crampons',       use: 'lets you cross ice (=) without slipping' },
  charm:    { glyph: 'W', name: 'Ward charm',     use: 'lets you walk miasma (%) unharmed' },
  pick:     { glyph: 'P', name: 'Rock pick',      use: 'clears rockfall (X) after the mountain stirs' },
  torch:    { glyph: 'T', name: 'Pine torch',     use: 'wave it (u) to scare wolves away' },
  shield:   { glyph: 'S', name: 'Buckler',        use: 'blocks 1 damage from every hit' },
};

export const GEAR_ORDER = ['rope', 'lantern', 'crampons', 'charm', 'pick', 'torch', 'shield'];

// Where each piece of gear is stashed, so every gate can be opened:
// the gear always lies on the near side of the danger it opens.
export const GEAR_STASH = {
  torch: 1, lantern: 4, pick: 2, charm: 3, crampons: 5, rope: 6, shield: 3,
};

export const FOES = {
  bat:    { glyph: 'b', name: 'Cave bat',      hp: 3,  atk: 1, style: 'flutter' },
  goat:   { glyph: 'g', name: 'Mountain goat', hp: 5,  atk: 2, style: 'charge' },
  bandit: { glyph: 'B', name: 'Stone bandit',  hp: 6,  atk: 2, style: 'windup', heavy: 4 },
  wraith: { glyph: 'w', name: 'Mist wraith',   hp: 5,  atk: 2, style: 'drain' },
  wolf:   { glyph: 'W', name: 'Ice wolf',      hp: 4,  atk: 2, style: 'stalk' },
  troll:  { glyph: 'T', name: 'Rock troll',    hp: 10, atk: 3, style: 'windup', heavy: 5 },
  warden: { glyph: 'M', name: 'Summit Warden', hp: 16, atk: 3, style: 'windup', heavy: 6 },
};

export const TILES = {
  wall: '#', floor: '.', grass: ',', tree: 'T', rock: '#',
  chasm: '~', ice: '=', miasma: '%', spikes: '^',
  up: '<', down: '>', chest: 'C', stone: 'W', shrine: 'S',
  relic: '*', shard: '♦', rockfall: 'X', chute: '»', cairn: 'A',
};
