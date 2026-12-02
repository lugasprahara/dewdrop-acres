// inventory.js — the player's purse and stores: coins, seed packets in the
// seed box, and harvested produce in the harvest basket store.
//
// Planting spends a seed, harvesting fills the store, and the market button
// sells the whole store at once for each crop's sell price. The score is
// the coin purse: reach GOAL_COINS before the year ends to win the year.

import { CROPS, CROP_ORDER, PACKET_SIZE } from './crops.js';

export const START_COINS = 40;
export const GOAL_COINS = 300;

export function createInventory() {
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = 0;
    harvest[id] = 0;
  }
  // A starter seed box: enough to fill the garden once, cheap crops first.
  seeds.radish = 3;
  seeds.moonbean = 3;
  seeds.pepper = 2;
  seeds.sunmelon = 1;
  return { coins: START_COINS, seeds, harvest, totalHarvested: 0, totalEarned: 0 };
}

// Buy one packet of a crop's seeds. Returns false when the purse is short.
export function buySeedPacket(inventory, cropId) {
  const crop = CROPS[cropId];
  if (!crop || inventory.coins < crop.packetPrice) return false;
  inventory.coins -= crop.packetPrice;
  inventory.seeds[cropId] += PACKET_SIZE;
  return true;
}

export function takeSeed(inventory, cropId) {
  if ((inventory.seeds[cropId] ?? 0) <= 0) return false;
  inventory.seeds[cropId] -= 1;
  return true;
}

export function addHarvest(inventory, cropId, count) {
  inventory.harvest[cropId] = (inventory.harvest[cropId] ?? 0) + count;
  inventory.totalHarvested += count;
}

// What the whole harvest store would sell for right now.
export function harvestStoreValue(inventory) {
  let total = 0;
  for (const id of CROP_ORDER) {
    total += (inventory.harvest[id] ?? 0) * CROPS[id].sellPrice;
  }
  return total;
}

// Sell everything in the harvest store. Returns the coins gained.
export function sellHarvest(inventory) {
  const gained = harvestStoreValue(inventory);
  if (gained <= 0) return 0;
  for (const id of CROP_ORDER) inventory.harvest[id] = 0;
  inventory.coins += gained;
  inventory.totalEarned += gained;
  return gained;
}

export function goalReached(inventory) {
  return inventory.coins >= GOAL_COINS;
}

// A gardener's title for a final coin count, shown on the year-end screen.
export function gardenerTitle(coins) {
  if (coins >= GOAL_COINS) return 'Master Gardener';
  if (coins >= 220) return 'So Close — One More Season';
  if (coins >= 140) return 'Promising Patch';
  if (coins >= 70) return 'Sleepy Soil';
  return 'First Shoots';
}
