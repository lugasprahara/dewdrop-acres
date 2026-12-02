// shots.js — arranged scenes for the entry's screenshots.
//
// With ?shot=<name> in the address, the game opens on a garden that has
// already been played to a chosen day: beds at several growth stages, a
// stocked harvest store, the watering can in hand. The scenes are built
// through the same garden and inventory functions a player uses, so a
// screenshot always shows the real game, never a mock-up. Without ?shot=
// the game starts fresh on day 1.

import { plantBed } from './garden.js';

// Plant one bed and set how far it has grown, with a believable
// mid-morning soil wetness. (Ending real days here would dry and wither
// the beds planted first, so a scene sets the resulting state directly —
// it is still the game's own state, drawn by the game's own renderer.)
function growBedTo(state, index, cropId, growthDays) {
  plantBed(state.garden, index, cropId);
  const bed = state.garden.beds[index];
  bed.growth = growthDays;
  bed.moisture = 62 + (index % 4) * 9;
  bed.dryDays = 0;
}

function setScene(state, day, coins, seeds, harvest) {
  state.day = day;
  state.inventory.coins = coins;
  Object.assign(state.inventory.seeds, seeds);
  Object.assign(state.inventory.harvest, harvest);
  state.inventory.totalHarvested = Object.values(harvest).reduce((a, b) => a + b, 0) + 6;
  state.inventory.totalEarned = coins - 40 + 60;
}

const SCENES = {
  // The cover: high summer, every stage on show, ripe sunmelons in front.
  cover(state) {
    setScene(state, 11, 186, { radish: 2, moonbean: 3, pepper: 1, sunmelon: 1 }, { radish: 2, moonbean: 1, pepper: 0, sunmelon: 1 });
    growBedTo(state, 0, 'sunmelon', 8);
    growBedTo(state, 1, 'pepper', 6);
    growBedTo(state, 2, 'moonbean', 5);
    growBedTo(state, 3, 'radish', 3);
    growBedTo(state, 4, 'sunmelon', 5);
    growBedTo(state, 5, 'moonbean', 2);
    growBedTo(state, 6, 'pepper', 3);
    growBedTo(state, 7, 'radish', 1);
    growBedTo(state, 8, 'moonbean', 4);
    growBedTo(state, 9, 'pepper', 0);
    growBedTo(state, 10, 'sunmelon', 2);
    state.tool = { kind: 'can', cropId: 'radish' };
    state.garden.canCharges = 6;
    state.pointer = { x: 420, y: 330, inside: true };
    state.message = 'Summer sun: the sunmelons are ripe — basket time!';
    state.messageKind = 'good';
  },
  // Spring planting: young sprouts, seeds just in, can in hand.
  spring(state) {
    setScene(state, 3, 58, { radish: 1, moonbean: 2, pepper: 2, sunmelon: 1 }, { radish: 0, moonbean: 0, pepper: 0, sunmelon: 0 });
    state.inventory.totalHarvested = 0;
    state.inventory.totalEarned = 0;
    growBedTo(state, 0, 'radish', 2);
    growBedTo(state, 1, 'moonbean', 1);
    growBedTo(state, 2, 'radish', 3);
    growBedTo(state, 4, 'moonbean', 0);
    growBedTo(state, 5, 'pepper', 0);
    growBedTo(state, 8, 'radish', 1);
    state.tool = { kind: 'can', cropId: 'radish' };
    state.garden.canCharges = 5;
    state.pointer = { x: 300, y: 250, inside: true };
    state.message = 'Spring, day 3: sprouts up, soil watered, year ahead of us.';
    state.messageKind = 'good';
  },
  // Autumn harvest: ripe peppers and moonbeans, a full store to sell.
  autumn(state) {
    setScene(state, 17, 243, { radish: 3, moonbean: 0, pepper: 1, sunmelon: 0 }, { radish: 1, moonbean: 3, pepper: 4, sunmelon: 1 });
    growBedTo(state, 0, 'pepper', 6);
    growBedTo(state, 1, 'moonbean', 5);
    growBedTo(state, 2, 'pepper', 6);
    growBedTo(state, 3, 'moonbean', 3);
    growBedTo(state, 4, 'radish', 3);
    growBedTo(state, 5, 'pepper', 4);
    growBedTo(state, 6, 'moonbean', 5);
    growBedTo(state, 9, 'pepper', 1);
    growBedTo(state, 10, 'radish', 0);
    state.tool = { kind: 'basket', cropId: 'radish' };
    state.pointer = { x: 350, y: 210, inside: true };
    state.message = 'Autumn bounty: peppers yielded double in season!';
    state.messageKind = 'good';
  },
  // Winter: hardy radishes carry the garden while the goal closes in.
  winter(state) {
    setScene(state, 24, 285, { radish: 2, moonbean: 1, pepper: 0, sunmelon: 0 }, { radish: 3, moonbean: 1, pepper: 0, sunmelon: 0 });
    growBedTo(state, 0, 'radish', 3);
    growBedTo(state, 1, 'radish', 2);
    growBedTo(state, 2, 'moonbean', 4);
    growBedTo(state, 4, 'radish', 1);
    growBedTo(state, 5, 'radish', 3);
    growBedTo(state, 8, 'radish', 0);
    // One bed was forgotten in the frost and withered.
    const lost = state.garden.beds[6];
    lost.cropId = 'pepper';
    lost.growth = 2;
    lost.moisture = 4;
    lost.dryDays = 3;
    lost.withered = true;
    state.tool = { kind: 'seed', cropId: 'radish' };
    state.pointer = { x: 640, y: 480, inside: true };
    state.message = 'Day 24: 15 coins from the goal — radishes to the rescue.';
    state.messageKind = 'good';
  },
};

export function applyShotScene(state) {
  const params = new URLSearchParams(window.location.search);
  const name = params.get('shot');
  if (name && SCENES[name]) {
    SCENES[name](state);
    return name;
  }
  return null;
}
