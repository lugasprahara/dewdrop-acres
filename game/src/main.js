// main.js — Dewdrop Acres: boot, game state, and the actions of play.
//
// Tend twelve beds through a 28-day year of four seasons. Plant seeds from
// the seed box, keep the soil wet with the watering can (refill it at the
// well), pick ripe crops into the harvest store and sell them at the
// market. Crops ripen on different schedules and yield double in their
// favourite season; soil left dry for three days withers its crop. Reach
// 300 coins before winter ends to win the year.

import { cropById, isRipe, lovesSeason } from './crops.js';
import { YEAR_DAYS, isLastDay, seasonOf } from './calendar.js';
import {
  advanceDay,
  clearBed,
  createGarden,
  harvestBed,
  plantBed,
  refillCan,
  waterBed,
} from './garden.js';
import {
  addHarvest,
  buySeedPacket,
  createInventory,
  gardenerTitle,
  goalReached,
  sellHarvest,
  takeSeed,
} from './inventory.js';
import { drawScene } from './render.js';
import { attachInput } from './input.js';
import { applyShotScene } from './shots.js';
import { sound } from './sound.js';

function createState() {
  return {
    day: 1,
    garden: createGarden(),
    inventory: createInventory(),
    tool: { kind: 'seed', cropId: 'radish' },
    pointer: { x: 0, y: 0, inside: false },
    message: 'Spring is here. Pick a seed packet, click a bed to plant it.',
    messageKind: 'good',
    yearOver: false,
    endTitle: '',
    goalCelebrated: false,
  };
}

const state = createState();
applyShotScene(state);
if (goalReached(state.inventory)) state.goalCelebrated = true;

function say(message, kind = 'good') {
  state.message = message;
  state.messageKind = kind;
}

function checkGoal() {
  if (!state.goalCelebrated && goalReached(state.inventory)) {
    state.goalCelebrated = true;
    say(`Goal reached — ${state.inventory.coins} coins! The year is yours; keep growing for glory.`);
    sound.coin();
  }
}

const actions = {
  clickBed(index) {
    const bed = state.garden.beds[index];
    const season = seasonOf(state.day);
    if (state.tool.kind === 'can') {
      if (bed.withered) {
        say('That crop has withered. Clear it with the basket first.', 'bad');
        sound.error();
      } else if (waterBed(state.garden, index)) {
        say(`Watered. The can has ${state.garden.canCharges} pours left.`);
        sound.water();
      } else if (state.garden.canCharges <= 0) {
        say('The can is empty — click the well to refill it.', 'bad');
        sound.error();
      } else {
        say('That soil is already soaked.');
      }
      return;
    }
    if (state.tool.kind === 'basket') {
      if (bed.withered) {
        clearBed(state.garden, index);
        say('Cleared the withered crop. The bed is ready again.');
        sound.harvest();
      } else if (bed.cropId !== null && isRipe(cropById(bed.cropId), bed.growth)) {
        const crop = cropById(bed.cropId);
        const yielded = harvestBed(state.garden, index, season.name);
        addHarvest(state.inventory, bed.cropId, yielded);
        say(
          yielded > 1
            ? `${crop.name} loves ${season.name} — a bumper pick of ${yielded}!`
            : `Picked ${yielded} ${crop.name}. It waits in the harvest store.`,
        );
        sound.harvest();
      } else if (bed.cropId !== null) {
        say('Not ripe yet — give it water and days.', 'bad');
        sound.error();
      } else {
        say('Nothing to pick from an empty bed.');
      }
      return;
    }
    // The seed tool.
    const cropId = state.tool.cropId;
    const crop = cropById(cropId);
    if (bed.withered) {
      say('That bed holds a withered crop. Clear it with the basket first.', 'bad');
      sound.error();
    } else if (bed.cropId !== null) {
      say('That bed is taken. Pick an empty one.');
    } else if (!takeSeed(state.inventory, cropId)) {
      say(`Out of ${crop.name} seeds — buy a packet from the seed box.`, 'bad');
      sound.error();
    } else if (plantBed(state.garden, index, cropId)) {
      say(
        lovesSeason(crop, season.name)
          ? `${crop.name} planted — it loves ${season.name}, expect a bumper crop.`
          : `${crop.name} planted. Ripe in ${crop.growDays} watered days.`,
      );
      sound.plant();
    }
  },

  clickWell() {
    refillCan(state.garden);
    say('Can refilled at the well — 8 pours ready.');
    sound.water();
  },

  selectTool(kind) {
    state.tool.kind = kind;
    if (kind === 'can') say('Watering can in hand. Click a bed to pour.');
    if (kind === 'basket') say('Harvest basket in hand. Click a ripe crop to pick it.');
    if (kind === 'seed') {
      const crop = cropById(state.tool.cropId);
      say(`${crop.name} seeds in hand. Click an empty bed to plant.`);
    }
  },

  holdSeed(cropId) {
    state.tool = { kind: 'seed', cropId };
    const crop = cropById(cropId);
    say(`${crop.name} seeds in hand (${state.inventory.seeds[cropId]} left). Click an empty bed to plant.`);
  },

  buySeed(cropId) {
    const crop = cropById(cropId);
    if (buySeedPacket(state.inventory, cropId)) {
      say(`Bought a packet of ${crop.name} seeds — ${state.inventory.seeds[cropId]} in the box.`);
      sound.buy();
    } else {
      say(`Not enough coins for ${crop.name} seeds (${crop.packetPrice}c a packet).`, 'bad');
      sound.error();
    }
  },

  sellHarvest() {
    const gained = sellHarvest(state.inventory);
    if (gained > 0) {
      say(`Sold the harvest store for ${gained} coins!`);
      sound.coin();
      checkGoal();
    } else {
      say('The harvest store is empty — pick some ripe crops first.', 'bad');
      sound.error();
    }
  },

  endDay() {
    if (state.yearOver) return;
    const endingDay = state.day;
    const withered = advanceDay(state.garden, endingDay);
    sound.dayEnd();
    if (isLastDay(endingDay)) {
      state.yearOver = true;
      state.endTitle = gardenerTitle(state.inventory.coins);
      return;
    }
    state.day += 1;
    const season = seasonOf(state.day);
    if (withered > 0) {
      say(
        `Day ${state.day} of ${YEAR_DAYS} — ${season.name}. ${withered} crop${withered > 1 ? 's' : ''} withered from thirst overnight. Water daily!`,
        'bad',
      );
      return;
    }
    const ripe = state.garden.beds.filter(
      (bed) => bed.cropId !== null && !bed.withered && isRipe(cropById(bed.cropId), bed.growth),
    ).length;
    if (ripe > 0) {
      say(`Day ${state.day} of ${YEAR_DAYS} — ${season.name}. ${ripe} crop${ripe > 1 ? 's are' : ' is'} ripe and waiting!`);
    } else {
      say(`Day ${state.day} of ${YEAR_DAYS} — ${season.name}. The can is full again; the soil remembers yesterday's water.`);
    }
  },

  restart() {
    // Reset in place: the input listeners hold this same state object, so
    // the fresh fields land where they already look.
    Object.assign(state, createState());
    say('A new year begins. Spring is here — plant something good.');
  },
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
attachInput(canvas, state, actions);

function frame() {
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
