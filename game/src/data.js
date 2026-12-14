// Lantern Tide — the day's tables: twelve original species, three spots that fish
// differently, six times of day that re-light the water, and the gear the shop sells.
// A species carries everything the renderer and the ledger need: body shape, colours,
// weight range, price per kilo, how hard it fights, and where / when it likes to bite.

export const TIMES = [
  { id: 'dawn',   name: 'Dawn',   clock: '05:40', sky: ['#2b3a67', '#c96f4a', '#f2b879'], sun: [0.78, 0.34], sunCol: '#ffd9a0', water: ['#274b6d', '#12314e'], glow: 0.9 },
  { id: 'morning',name: 'Morning',clock: '08:10', sky: ['#7fb2d9', '#cfe8f2', '#fdf3d8'], sun: [0.72, 0.18], sunCol: '#fff3c4', water: ['#2e7fa8', '#17557c'], glow: 0.35 },
  { id: 'noon',   name: 'Noon',   clock: '12:20', sky: ['#5ea9dd', '#a8d8ee', '#eaf7ff'], sun: [0.55, 0.10], sunCol: '#ffffff', water: ['#2a93b8', '#14607f'], glow: 0.15 },
  { id: 'golden', name: 'Golden hour', clock: '17:30', sky: ['#5a4a7a', '#d97b4f', '#f7c873'], sun: [0.24, 0.36], sunCol: '#ffcf87', water: ['#3a5f7d', '#1b3a56'], glow: 0.8 },
  { id: 'dusk',   name: 'Dusk',   clock: '19:10', sky: ['#232a52', '#7a4a72', '#e08a5a'], sun: [0.16, 0.44], sunCol: '#ff9e6b', water: ['#243d5e', '#10243e'], glow: 1.0 },
  { id: 'night',  name: 'Lantern night', clock: '21:00', sky: ['#060d24', '#12264a', '#1d3a5f'], sun: [0.84, 0.14], sunCol: '#e8eef7', water: ['#122c49', '#071a30'], glow: 1.0 },
];

export const SPOTS = [
  { id: 'pier', name: 'Old Lantern Pier', short: 'Pier', unlock: 0,
    blurb: 'Shallow, kind water. Small fish, quick bites, the day starts here.',
    depth: 0.55, bite: [1.2, 3.2], rareBoost: 0 },
  { id: 'cove', name: 'Reedshadow Cove', short: 'Cove', unlock: 120,
    blurb: 'Reeds and still pools. Patient fish, better prices, slower bites.',
    depth: 0.75, bite: [1.8, 4.6], rareBoost: 0.6 },
  { id: 'reef', name: 'Deep Lantern Reef', short: 'Reef', unlock: 380,
    blurb: 'Cold deep water past the lanterns. Heavy fighters, rare gold.',
    depth: 1.0, bite: [2.4, 6.0], rareBoost: 1.4 },
];

// shape: 0 round, 1 long, 2 flat/deep-bodied, 3 eel-like. spots/times are weights.
export const SPECIES = [
  { id: 'minnow',  name: 'Ember Minnow',     shape: 0, body: '#e88a4a', belly: '#f7d9ae', fin: '#c95f2e', kg: [0.08, 0.35], price: 18,  fight: 0.35, rarity: 0, spots: [5, 3, 1], times: [4, 4, 3, 4, 3, 1], note: 'Glows faintly at first light.' },
  { id: 'perch',   name: 'Harbour Perch', shape: 2, body: '#7fae6a', belly: '#e6efc8', fin: '#4a7a44', kg: [0.3, 1.1], price: 26, fight: 0.55, rarity: 0, spots: [5, 4, 2], times: [3, 5, 5, 3, 2, 1], note: 'Bold stripes, bolder appetite.' },
  { id: 'carp',    name: 'Amber Reed Carp',  shape: 0, body: '#c99a3f', belly: '#f2dfae', fin: '#9a7226', kg: [0.8, 3.2], price: 30, fight: 0.7, rarity: 0, spots: [3, 6, 2], times: [4, 4, 3, 5, 4, 2], note: 'Lives slow among the reeds.' },
  { id: 'trout',   name: 'Glassfin Trout',   shape: 1, body: '#8fc3d9', belly: '#eef7fa', fin: '#5a93ad', kg: [0.5, 2.0], price: 44, fight: 0.85, rarity: 1, spots: [3, 5, 3], times: [6, 4, 2, 4, 3, 1], note: 'Fins clear as harbour glass.' },
  { id: 'catfish', name: 'Mudwhisker',       shape: 1, body: '#6b6a7d', belly: '#c9c4b8', fin: '#47465a', kg: [1.2, 5.5], price: 36, fight: 0.95, rarity: 1, spots: [2, 5, 4], times: [2, 2, 1, 3, 5, 6], note: 'Whiskers taste the dark.' },
  { id: 'pike',    name: 'Longjaw Pike',     shape: 1, body: '#5d8a5a', belly: '#dfe8c0', fin: '#3c5f3a', kg: [1.0, 4.5], price: 48, fight: 1.05, rarity: 1, spots: [2, 5, 3], times: [5, 4, 3, 5, 3, 1], note: 'An ambush with teeth.' },
  { id: 'eel',     name: 'Lantern Eel',      shape: 3, body: '#3f6d8a', belly: '#bfe0ea', fin: '#2a4d63', kg: [0.6, 2.8], price: 62, fight: 1.1, rarity: 2, spots: [1, 3, 6], times: [1, 1, 0, 2, 5, 7], note: 'A ribbon of blue lantern-light.' },
  { id: 'koi',     name: 'Paper Koi',        shape: 0, body: '#f2ede2', belly: '#ffffff', fin: '#e0684a', kg: [0.9, 3.6], price: 85, fight: 0.8, rarity: 2, spots: [1, 6, 2], times: [5, 4, 3, 6, 3, 1], note: 'Red brush-strokes on white paper.' },
  { id: 'sturgeon',name: 'Ironback Sturgeon',shape: 1, body: '#7d8894', belly: '#d8dee2', fin: '#525d68', kg: [3.0, 11.0], price: 70, fight: 1.45, rarity: 2, spots: [0, 2, 7], times: [3, 3, 2, 3, 4, 4], note: 'Armoured, ancient, unimpressed.' },
  { id: 'moon',    name: 'Moon Moth Fish',   shape: 2, body: '#cfd6f2', belly: '#f4f6ff', fin: '#93a3d9', kg: [0.4, 1.6], price: 120, fight: 0.9, rarity: 3, spots: [0, 2, 6], times: [0, 0, 0, 1, 4, 8], note: 'Only surfaces under a lit moon.' },
  { id: 'gold',    name: 'Gilded Sunfish',   shape: 2, body: '#f2c14e', belly: '#ffe9a8', fin: '#d98a2b', kg: [0.7, 2.6], price: 160, fight: 1.0, rarity: 3, spots: [1, 3, 5], times: [7, 3, 2, 7, 2, 0], note: 'Worth its weight in mornings.' },
  { id: 'levi',    name: 'Little Leviathan', shape: 1, body: '#2e5f6e', belly: '#a8d8d0', fin: '#1c404c', kg: [6.0, 18.0], price: 110, fight: 1.9, rarity: 4, spots: [0, 0, 8], times: [2, 1, 1, 2, 4, 5], note: 'The reef keeps one legend fed.' },
];

export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COL = ['#b8c4cc', '#8fd18a', '#6ab8e8', '#c99af2', '#f2c14e'];

// Shop gear: three ladders. Each rung changes a number the fight actually uses.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣', tiers: [
    { name: 'Bamboo Rod', cost: 0, power: 1.0, blurb: 'Reels at a walking pace.' },
    { name: 'Harbour Rod', cost: 90, power: 1.3, blurb: 'Reel 30% faster.' },
    { name: 'Carbon Tide Rod', cost: 260, power: 1.65, blurb: 'Reel 65% faster.' },
    { name: 'Lanternmaster Rod', cost: 620, power: 2.1, blurb: 'Reel twice as fast.' },
  ] },
  { id: 'line', name: 'Line', icon: '🧵', tiers: [
    { name: 'Twine Line', cost: 0, power: 1.0, blurb: 'Snaps if you bully it.' },
    { name: 'Braided Line', cost: 80, power: 1.35, blurb: 'Tension limit +35%.' },
    { name: 'Silksteel Line', cost: 240, power: 1.7, blurb: 'Tension limit +70%.' },
    { name: 'Moonwire Line', cost: 560, power: 2.2, blurb: 'Tension limit +120%.' },
  ] },
  { id: 'lure', name: 'Lure', icon: '✨', tiers: [
    { name: 'Bread Crumb', cost: 0, power: 1.0, blurb: 'Honest. Mostly ignored.' },
    { name: 'Brass Spoon', cost: 70, power: 1.5, blurb: 'Bites sooner, rarer fish.' },
    { name: 'Glow Shrimp', cost: 220, power: 2.2, blurb: 'Much rarer fish visit.' },
    { name: 'Lantern Moth', cost: 520, power: 3.2, blurb: 'Legends lean closer.' },
  ] },
];

export const QUESTS = [
  { id: 'q5', text: 'Land 5 fish today', goal: 5, reward: 40, metric: 'caught' },
  { id: 'qrare', text: 'Land a Rare or better fish', goal: 1, reward: 60, metric: 'rare' },
  { id: 'qheavy', text: 'Land a fish over 3 kg', goal: 1, reward: 80, metric: 'heavy' },
  { id: 'qworth', text: "Day's catch worth 500 coins", goal: 500, reward: 120, metric: 'worth' },
];

export const CASTS_PER_DAY = 24;
