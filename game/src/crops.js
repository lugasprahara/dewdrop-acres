// crops.js — the Dewdrop Acres crop catalogue.
//
// Every crop the player can grow is described here and nowhere else: what a
// packet of its seeds costs, what one harvested crop sells for, how many
// watered days it needs to ripen, which seasons it loves, and the colours
// the renderer draws it with. Crops pay off on different schedules — the
// radish is quick and cheap, the sunmelon is slow and dear — and a crop
// harvested in one of its favourite seasons yields two instead of one.

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young plant', 'Flowering', 'Ripe'];

export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Quickroot Radish',
    packetPrice: 6, // coins for a packet of PACKET_SIZE seeds
    sellPrice: 9, // coins for one harvested radish
    growDays: 3, // watered days from seed to ripe
    favouriteSeasons: ['Spring', 'Winter'],
    leaf: '#3f9e4d',
    leafDark: '#2c7038',
    fruit: '#e5484d',
    fruitDark: '#b02a30',
    flower: '#f6f0ff',
  },
  moonbean: {
    id: 'moonbean',
    name: 'Moonbean',
    packetPrice: 10,
    sellPrice: 16,
    growDays: 5,
    favouriteSeasons: ['Spring', 'Autumn'],
    leaf: '#57a773',
    leafDark: '#3a7d54',
    fruit: '#7fb069',
    fruitDark: '#588157',
    flower: '#a8c5ff',
  },
  pepper: {
    id: 'pepper',
    name: 'Ember Pepper',
    packetPrice: 14,
    sellPrice: 22,
    growDays: 6,
    favouriteSeasons: ['Summer', 'Autumn'],
    leaf: '#2e8b57',
    leafDark: '#1f6b41',
    fruit: '#ff7b33',
    fruitDark: '#d14d12',
    flower: '#fff3b0',
  },
  sunmelon: {
    id: 'sunmelon',
    name: 'Sunmelon',
    packetPrice: 18,
    sellPrice: 34,
    growDays: 8,
    favouriteSeasons: ['Summer'],
    leaf: '#6ab04c',
    leafDark: '#48802f',
    fruit: '#f4d35e',
    fruitDark: '#d9a441',
    flower: '#ffe66d',
  },
};

// Seeds come in packets; buying one packet adds this many seeds.
export const PACKET_SIZE = 3;

// The order seed packets are listed in the inventory panel.
export const CROP_ORDER = ['radish', 'moonbean', 'pepper', 'sunmelon'];

export function cropById(id) {
  return CROPS[id] ?? null;
}

// Growth stage 0..4 for a crop that has grown `growth` watered days.
// Stage 4 means ripe and ready to harvest.
export function stageOf(crop, growth) {
  if (growth <= 0) return 0;
  if (growth >= crop.growDays) return 4;
  return 1 + Math.floor((growth / crop.growDays) * 3);
}

export function isRipe(crop, growth) {
  return growth >= crop.growDays;
}

export function lovesSeason(crop, seasonName) {
  return crop.favouriteSeasons.includes(seasonName);
}
