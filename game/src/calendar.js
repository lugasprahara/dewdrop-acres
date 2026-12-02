// calendar.js — the Dewdrop Acres year: four seasons of seven days each.
//
// The calendar is always on screen (the renderer draws it from this data),
// and the season drives the farming: summer sun dries the soil fastest,
// winter is gentle on water but a sunmelon will not grow in it at all.
// Water and soil carry between days — nothing resets overnight except the
// watering can, which the new morning refills.

export const DAYS_PER_SEASON = 7;

export const SEASONS = [
  {
    name: 'Spring',
    dryRate: 34, // soil moisture lost per day
    sky: '#bfe8ff',
    ground: '#8fce62',
    note: 'Gentle sun. Moonbeans and radishes thrive.',
  },
  {
    name: 'Summer',
    dryRate: 55,
    sky: '#aee3ff',
    ground: '#a5d66a',
    note: 'Hot sun dries soil fast. Sunmelons and peppers thrive.',
  },
  {
    name: 'Autumn',
    dryRate: 34,
    sky: '#ffd9a0',
    ground: '#c9b458',
    note: 'Cool days. Peppers and moonbeans thrive.',
  },
  {
    name: 'Winter',
    dryRate: 22,
    sky: '#dfe9f5',
    ground: '#b9c8b2',
    note: 'Frosty and slow. Radishes thrive; sunmelons will not grow.',
  },
];

export const YEAR_DAYS = DAYS_PER_SEASON * SEASONS.length; // 28

// Day numbers run 1..YEAR_DAYS. Day 1 is the first day of Spring.
export function seasonIndexOf(day) {
  const clamped = Math.min(Math.max(day, 1), YEAR_DAYS);
  return Math.floor((clamped - 1) / DAYS_PER_SEASON);
}

export function seasonOf(day) {
  return SEASONS[seasonIndexOf(day)];
}

export function dayWithinSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isLastDay(day) {
  return day >= YEAR_DAYS;
}

// In winter the sunmelon sleeps: it never grows, whatever the watering.
export function cropGrowsInSeason(cropId, seasonName) {
  if (seasonName === 'Winter' && cropId === 'sunmelon') return false;
  return true;
}
