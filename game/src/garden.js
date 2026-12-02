// garden.js — the beds themselves: what is planted where, how wet the soil
// is, and what happens when a day ends.
//
// A bed is { cropId, growth, moisture, dryDays }:
//   cropId   — null for an empty bed, else a key from crops.js
//   growth   — watered days the crop has grown (see crops.stageOf)
//   moisture — 0..100; a crop only grows on a day it ends with moisture >= 30
//   dryDays  — consecutive days ended too dry; at 3 the crop withers
// Soil moisture carries between days and dries by the season's dry rate.

import { cropById, isRipe, lovesSeason } from './crops.js';
import { cropGrowsInSeason, seasonOf } from './calendar.js';

export const BED_COLUMNS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLUMNS * BED_ROWS;

export const WATERED_THRESHOLD = 30; // moisture a crop needs to grow that day
export const WITHER_AFTER_DRY_DAYS = 3;
export const CAN_CAPACITY = 8; // watering-can charges; refill at the well

export function emptyBed() {
  return { cropId: null, growth: 0, moisture: 55, dryDays: 0, withered: false };
}

export function createGarden() {
  return {
    beds: Array.from({ length: BED_COUNT }, emptyBed),
    canCharges: CAN_CAPACITY,
  };
}

// Plant a seed in an empty bed. Returns true when the seed went in.
export function plantBed(garden, index, cropId) {
  const bed = garden.beds[index];
  if (!bed || bed.cropId !== null || bed.withered) return false;
  bed.cropId = cropId;
  bed.growth = 0;
  bed.dryDays = 0;
  return true;
}

// Pour the watering can over a bed: soil to full moisture, one charge spent.
// Watering bare soil is allowed — it keeps the bed ready for a seed.
export function waterBed(garden, index) {
  const bed = garden.beds[index];
  if (!bed || bed.withered) return false;
  if (garden.canCharges <= 0) return false;
  if (bed.moisture >= 100) return false;
  bed.moisture = 100;
  garden.canCharges -= 1;
  return true;
}

export function refillCan(garden) {
  garden.canCharges = CAN_CAPACITY;
}

// Take a ripe crop off a bed. Returns the yield (2 in a favourite season,
// else 1), or 0 when there was nothing ripe to take.
export function harvestBed(garden, index, seasonName) {
  const bed = garden.beds[index];
  if (!bed || bed.cropId === null || bed.withered) return 0;
  const crop = cropById(bed.cropId);
  if (!crop || !isRipe(crop, bed.growth)) return 0;
  const yielded = lovesSeason(crop, seasonName) ? 2 : 1;
  garden.beds[index] = { ...emptyBed(), moisture: bed.moisture };
  return yielded;
}

// Clear a withered bed so it can be planted again.
export function clearBed(garden, index) {
  const bed = garden.beds[index];
  if (!bed || !bed.withered) return false;
  garden.beds[index] = emptyBed();
  return true;
}

// End the day on `day` (1-based) and move the garden into the next morning:
// crops that ended the day watered grow, dry crops edge toward withering,
// every bed's soil dries by the season's rate, and the can refills. A ripe
// crop is done growing and simply waits to be picked — it never withers.
// Returns how many crops withered overnight, so the game can warn the
// player at breakfast.
export function advanceDay(garden, day) {
  const season = seasonOf(day);
  let witheredOvernight = 0;
  for (let i = 0; i < garden.beds.length; i++) {
    const bed = garden.beds[i];
    if (bed.cropId !== null && !bed.withered) {
      const crop = cropById(bed.cropId);
      const ripe = crop !== null && isRipe(crop, bed.growth);
      const watered = bed.moisture >= WATERED_THRESHOLD;
      if (watered) {
        bed.dryDays = 0;
        if (!ripe && cropGrowsInSeason(bed.cropId, season.name)) bed.growth += 1;
      } else if (!ripe) {
        bed.dryDays += 1;
        if (bed.dryDays >= WITHER_AFTER_DRY_DAYS) {
          bed.withered = true;
          witheredOvernight += 1;
        }
      }
    }
    bed.moisture = Math.max(0, bed.moisture - season.dryRate);
  }
  garden.canCharges = CAN_CAPACITY;
  return witheredOvernight;
}
