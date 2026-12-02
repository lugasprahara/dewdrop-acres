// render.js — everything Dewdrop Acres draws, on one 1280x800 canvas.
//
// Layout: a header with the purse and the goal, the season calendar strip
// under it (all 28 days, grouped by season, today ringed), the twelve beds
// as the hero on the left, and a side panel on the right with the tool in
// hand, the seed box and the harvest store. Crops are drawn procedurally —
// each crop recognisable at every stage, from seed dots to ripe fruit — and
// soil darkens as it gets wetter, so the garden reads at a glance.

import { CROPS, CROP_ORDER, STAGE_NAMES, cropById, stageOf } from './crops.js';
import { DAYS_PER_SEASON, SEASONS, YEAR_DAYS, dayWithinSeason, seasonIndexOf, seasonOf } from './calendar.js';
import { BED_COLUMNS, BED_COUNT, CAN_CAPACITY } from './garden.js';
import { GOAL_COINS, harvestStoreValue } from './inventory.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// ---- layout ---------------------------------------------------------------

const HEADER_H = 58;
const CALENDAR_Y = HEADER_H;
const CALENDAR_H = 48;

const GARDEN_X = 20;
const GARDEN_Y = 128;
const BED_W = 202;
const BED_H = 148;
const BED_GAP = 14;

const PANEL_X = 892;
const PANEL_W = 368;

export function bedRect(index) {
  const col = index % BED_COLUMNS;
  const row = Math.floor(index / BED_COLUMNS);
  return {
    x: GARDEN_X + col * (BED_W + BED_GAP),
    y: GARDEN_Y + row * (BED_H + BED_GAP),
    w: BED_W,
    h: BED_H,
  };
}

export function wellRect() {
  return { x: GARDEN_X, y: 648, w: 150, h: 122 };
}

export function endDayRect() {
  return { x: 664, y: 664, w: 206, h: 76 };
}

export function toolSlotRect(kind) {
  const slots = { seed: 0, can: 1, basket: 2 };
  const i = slots[kind] ?? 0;
  return { x: PANEL_X + 12 + i * 116, y: 158, w: 108, h: 62 };
}

export function seedRowRect(cropId) {
  const i = CROP_ORDER.indexOf(cropId);
  return { x: PANEL_X + 12, y: 268 + i * 52, w: PANEL_W - 24, h: 46 };
}

export function buyButtonRect(cropId) {
  const row = seedRowRect(cropId);
  return { x: row.x + row.w - 74, y: row.y + 8, w: 66, h: 30 };
}

export function sellButtonRect() {
  return { x: PANEL_X + 12, y: 690, w: PANEL_W - 24, h: 42 };
}

export function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// ---- small drawing helpers --------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Deterministic 0..1 jitter from an integer seed, for leaf placement that
// never changes between frames (the garden must not shimmer).
function jitter(seed) {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

// ---- the scene --------------------------------------------------------------

export function drawScene(ctx, state) {
  const season = seasonOf(state.day);
  drawBackground(ctx, season);
  drawHeader(ctx, state, season);
  drawCalendar(ctx, state);
  for (let i = 0; i < BED_COUNT; i++) drawBed(ctx, state, i);
  drawGardenFooter(ctx, state, season);
  drawPanel(ctx, state);
  drawPointerTool(ctx, state);
  if (state.yearOver) drawYearEnd(ctx, state);
}

function drawBackground(ctx, season) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(0.16, season.ground);
  grad.addColorStop(1, lerpColor(season.ground, '#000000', 0.12));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown stripes on the lawn below the beds, kept subtle.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 6; i++) {
    if (i % 2 === 0) ctx.fillRect(0, 620 + i * 30, 884, 30);
  }
}

function drawHeader(ctx, state, season) {
  ctx.fillStyle = '#2f5d33';
  ctx.fillRect(0, 0, VIEW_W, HEADER_H);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(34, HEADER_H / 2, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5d33';
  ctx.beginPath();
  ctx.arc(34, HEADER_H / 2, 8, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'DEWDROP ACRES', 58, HEADER_H / 2 - 1, 25, '#fdf6d8');
  text(
    ctx,
    `Day ${state.day} of ${YEAR_DAYS} — ${season.name}, day ${dayWithinSeason(state.day)} of ${DAYS_PER_SEASON}`,
    330,
    HEADER_H / 2,
    18,
    '#cfe8c9',
  );
  // The purse and the goal progress bar.
  const coins = state.inventory.coins;
  text(ctx, `${coins} coins`, 1032, HEADER_H / 2 - 10, 19, '#ffd94d', 'right');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 1052, HEADER_H / 2 - 16, 208, 13, 6);
  ctx.fill();
  ctx.fillStyle = coins >= GOAL_COINS ? '#8be04e' : '#ffd94d';
  const fill = Math.min(1, coins / GOAL_COINS);
  if (fill > 0) {
    roundRect(ctx, 1052, HEADER_H / 2 - 16, Math.max(13, 208 * fill), 13, 6);
    ctx.fill();
  }
  text(ctx, `Goal ${GOAL_COINS}`, 1156, HEADER_H / 2 + 13, 12, '#cfe8c9', 'center', 'normal');
  if (state.goalCelebrated) {
    text(ctx, 'GOAL REACHED!', 880, HEADER_H / 2 + 12, 14, '#8be04e', 'right');
  }
}

// The season calendar: 28 day cells in four season groups, today ringed.
function drawCalendar(ctx, state) {
  const groupW = (VIEW_W - 40) / SEASONS.length;
  for (let s = 0; s < SEASONS.length; s++) {
    const gx = 20 + s * groupW;
    const season = SEASONS[s];
    ctx.fillStyle = season.sky;
    ctx.globalAlpha = 0.55;
    roundRect(ctx, gx, CALENDAR_Y + 4, groupW - 8, CALENDAR_H - 6, 8);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, season.name.toUpperCase(), gx + 10, CALENDAR_Y + 15, 11, '#33512f');
    const cellW = (groupW - 24) / DAYS_PER_SEASON;
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const cx = gx + 10 + d * cellW;
      const cy = CALENDAR_Y + 24;
      const isToday = day === state.day && !state.yearOver;
      const isPast = day < state.day || state.yearOver;
      ctx.fillStyle = isToday ? '#2f5d33' : isPast ? 'rgba(47,93,51,0.35)' : 'rgba(255,255,255,0.75)';
      roundRect(ctx, cx, cy, cellW - 4, 17, 4);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 2;
        roundRect(ctx, cx, cy, cellW - 4, 17, 4);
        ctx.stroke();
      }
      text(ctx, String(day), cx + (cellW - 4) / 2, cy + 9, 11, isToday ? '#ffd94d' : '#33512f', 'center');
    }
  }
  void seasonIndexOf;
}

// ---- beds and crops -----------------------------------------------------------

function drawBed(ctx, state, index) {
  const r = bedRect(index);
  const bed = state.garden.beds[index];
  // Wooden frame, then soil whose colour follows its moisture.
  ctx.fillStyle = '#8a6844';
  roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
  ctx.fill();
  ctx.fillStyle = lerpColor('#c49a63', '#5f4126', bed.moisture / 100);
  roundRect(ctx, r.x, r.y, r.w, r.h, 7);
  ctx.fill();
  // Furrow lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.13)';
  ctx.lineWidth = 3;
  for (let f = 1; f <= 3; f++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + (r.h / 4) * f);
    ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * f);
    ctx.stroke();
  }

  // A ripe crop rings its bed in gold: the harvest moment, readable across
  // the garden (and across a screenshot) at a glance.
  if (bed.cropId !== null && !bed.withered) {
    const cropNow = cropById(bed.cropId);
    if (cropNow && stageOf(cropNow, bed.growth) === 4) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 4;
      roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 11);
      ctx.stroke();
    }
  }

  const cx = r.x + r.w / 2;
  const groundY = r.y + r.h - 34;
  if (bed.withered) {
    drawWitheredPlant(ctx, cx, groundY, index);
    text(ctx, 'WITHERED — clear with basket', cx, r.y + 16, 11, '#f3d9a4', 'center');
  } else if (bed.cropId !== null) {
    const crop = cropById(bed.cropId);
    const stage = stageOf(crop, bed.growth);
    drawCropPlant(ctx, crop, stage, cx, groundY, index);
    text(ctx, crop.name, cx, r.y + 15, 12, '#fdf6d8', 'center');
    text(
      ctx,
      stage === 4 ? 'RIPE — harvest me!' : `${STAGE_NAMES[stage]} · day ${bed.growth}/${crop.growDays}`,
      cx,
      r.y + 31,
      11,
      stage === 4 ? '#ffd94d' : 'rgba(253,246,216,0.85)',
      'center',
      stage === 4 ? 'bold' : 'normal',
    );
    if (bed.dryDays >= 2 && stage < 4) {
      text(ctx, 'THIRSTY!', r.x + r.w - 34, r.y + 15, 11, '#ff9d5c', 'center');
    }
  } else {
    text(ctx, 'empty bed', cx, r.y + 20, 12, 'rgba(253,246,216,0.6)', 'center', 'normal');
  }

  // Moisture gauge along the bed's foot.
  const gw = r.w - 20;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, r.x + 10, r.y + r.h - 16, gw, 7, 3);
  ctx.fill();
  ctx.fillStyle = bed.moisture >= 30 ? '#57b6e8' : '#e8574d';
  if (bed.moisture > 0) {
    roundRect(ctx, r.x + 10, r.y + r.h - 16, Math.max(7, (gw * bed.moisture) / 100), 7, 3);
    ctx.fill();
  }
  text(ctx, `soil ${Math.round(bed.moisture)}%`, r.x + r.w - 12, r.y + r.h - 26, 10, 'rgba(253,246,216,0.85)', 'right', 'normal');
}

// One crop plant, drawn for its growth stage: 0 seed, 1 sprout, 2 young,
// 3 flowering, 4 ripe with fruit. Every crop keeps its own silhouette.
function drawCropPlant(ctx, crop, stage, cx, groundY, seed) {
  if (stage === 0) {
    // A low mound with seed specks.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 4, 44, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    for (let i = 0; i < 5; i++) {
      const dx = (jitter(seed * 10 + i) - 0.5) * 56;
      ctx.beginPath();
      ctx.ellipse(cx + dx, groundY + 2 - jitter(seed * 20 + i) * 4, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const height = [0, 26, 52, 74, 84][stage];
  // Stem.
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, groundY + 4);
  ctx.quadraticCurveTo(cx + 4, groundY - height / 2, cx, groundY - height);
  ctx.stroke();
  // Leaves, more and bigger as the plant grows.
  const leafCount = [0, 2, 4, 6, 6][stage];
  for (let i = 0; i < leafCount; i++) {
    const t = (i + 1) / (leafCount + 1);
    const ly = groundY - height * t;
    const side = i % 2 === 0 ? -1 : 1;
    const len = 14 + stage * 5 + jitter(seed * 30 + i) * 8;
    ctx.fillStyle = i % 2 === 0 ? crop.leaf : crop.leafDark;
    ctx.beginPath();
    ctx.ellipse(cx + side * len * 0.55, ly, len * 0.62, len * 0.26, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) {
    // Flower buds in the crop's flower colour.
    ctx.fillStyle = crop.flower;
    for (let i = 0; i < 4; i++) {
      const dx = (jitter(seed * 40 + i) - 0.5) * 52;
      const dy = groundY - height + jitter(seed * 50 + i) * 22;
      ctx.beginPath();
      ctx.arc(cx + dx, dy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) drawFruit(ctx, crop, cx, groundY, seed);
}

// The ripe crop's payoff, drawn big and unmistakable.
function drawFruit(ctx, crop, cx, groundY, seed) {
  if (crop.id === 'radish') {
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * 30;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(x, groundY - 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruitDark;
      ctx.beginPath();
      ctx.arc(x - 4, groundY + 3, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'moonbean') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 4; i++) {
      const x = cx - 30 + i * 20 + jitter(seed * 60 + i) * 6;
      const y = groundY - 62 + (i % 2) * 18;
      roundRect(ctx, x, y, 9, 30, 4);
      ctx.fill();
    }
  } else if (crop.id === 'pepper') {
    for (let i = 0; i < 3; i++) {
      const x = cx - 26 + i * 26;
      const y = groundY - 48 + (i % 2) * 16;
      ctx.fillStyle = i === 1 ? crop.fruitDark : crop.fruit;
      ctx.beginPath();
      ctx.ellipse(x, y, 10, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'sunmelon') {
    // One big striped melon resting on the soil, vine curling to it.
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, groundY - 40);
    ctx.quadraticCurveTo(cx + 26, groundY - 18, cx + 30, groundY - 6);
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx + 34, groundY - 8, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruitDark;
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + 34, groundY - 8, 30 - Math.abs(i) * 9, 20, 0, -0.9, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx + 34, groundY - 8, 30 - Math.abs(i) * 9, 20, 0, Math.PI - 0.9, Math.PI + 0.9);
      ctx.stroke();
    }
  }
}

function drawWitheredPlant(ctx, cx, groundY, seed) {
  ctx.strokeStyle = '#8d8378';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * 18;
    ctx.beginPath();
    ctx.moveTo(cx + dx, groundY + 4);
    ctx.quadraticCurveTo(cx + dx + 8, groundY - 22, cx + dx + 16, groundY - 30 - jitter(seed * 70 + i) * 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#a89a83';
  ctx.beginPath();
  ctx.ellipse(cx - 12, groundY - 12, 12, 5, 0.6, 0, Math.PI * 2);
  ctx.ellipse(cx + 14, groundY - 8, 12, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

// ---- garden footer: the well, the word, and the day's end ---------------------

function drawGardenFooter(ctx, state, season) {
  // The well: click it to refill the watering can.
  const w = wellRect();
  ctx.fillStyle = '#9aa3a8';
  roundRect(ctx, w.x, w.y + 34, w.w, w.h - 34, 8);
  ctx.fill();
  ctx.fillStyle = '#7c868c';
  for (let i = 0; i < 3; i++) ctx.fillRect(w.x + 8, w.y + 52 + i * 24, w.w - 16, 3);
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(w.x + 8, w.y, 10, 44);
  ctx.fillRect(w.x + w.w - 18, w.y, 10, 44);
  ctx.fillRect(w.x, w.y - 6, w.w, 12);
  ctx.fillStyle = '#3f7fbf';
  ctx.beginPath();
  ctx.ellipse(w.x + w.w / 2, w.y + 62, 44, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'THE WELL', w.x + w.w / 2, w.y + 96, 13, '#fdf6d8', 'center');
  text(ctx, 'click to refill the can', w.x + w.w / 2, w.y + 112, 10, '#e8e2cc', 'center', 'normal');

  // The season's word and the game's latest message.
  text(ctx, season.note, 400, 668, 14, '#2c4a2a', 'center');
  if (state.message) {
    text(ctx, state.message, 400, 696, 15, state.messageKind === 'bad' ? '#a33327' : '#2f5d33', 'center');
  }
  text(ctx, 'Keys: 1-4 seeds · W can · H basket · N end day', 400, 726, 12, '#46603f', 'center', 'normal');

  // The End Day button.
  const b = endDayRect();
  ctx.fillStyle = state.yearOver ? '#7c868c' : '#2f5d33';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  text(ctx, state.yearOver ? 'YEAR OVER' : 'END DAY ▸', b.x + b.w / 2, b.y + 28, 21, '#fdf6d8', 'center');
  text(ctx, state.yearOver ? 'press R for a new year' : 'crops grow overnight', b.x + b.w / 2, b.y + 54, 12, '#cfe8c9', 'center', 'normal');
}

// ---- the side panel ------------------------------------------------------------

function drawPanel(ctx, state) {
  ctx.fillStyle = 'rgba(253,246,216,0.92)';
  roundRect(ctx, PANEL_X, 128, PANEL_W, 642, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6844';
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL_X, 128, PANEL_W, 642, 12);
  ctx.stroke();

  drawToolSlots(ctx, state);
  drawSeedBox(ctx, state);
  drawHarvestStore(ctx, state);
}

// Three tool slots: the selected seed packet, the watering can, the basket.
function drawToolSlots(ctx, state) {
  text(ctx, 'IN HAND', PANEL_X + 14, 144, 13, '#6d4c2f');
  const kinds = ['seed', 'can', 'basket'];
  for (const kind of kinds) {
    const r = toolSlotRect(kind);
    const selected = state.tool.kind === kind;
    ctx.fillStyle = selected ? '#ffe9a8' : 'rgba(255,255,255,0.65)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#d9a441' : '#b8a888';
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    const cx = r.x + r.w / 2;
    if (kind === 'seed') {
      const crop = cropById(state.tool.cropId) ?? CROPS.radish;
      drawSeedPacket(ctx, crop, cx, r.y + 24, 0.8);
      text(ctx, `${crop.name.split(' ').pop()} ×${state.inventory.seeds[crop.id]}`, cx, r.y + 50, 11, '#4a3820', 'center');
    } else if (kind === 'can') {
      drawWateringCan(ctx, cx - 16, r.y + 10, 0.75);
      text(ctx, `Can ${state.garden.canCharges}/${CAN_CAPACITY}`, cx, r.y + 50, 11, '#4a3820', 'center');
    } else {
      drawBasket(ctx, cx, r.y + 22, 0.8);
      const total = CROP_ORDER.reduce((sum, id) => sum + state.inventory.harvest[id], 0);
      text(ctx, `Basket ×${total}`, cx, r.y + 50, 11, '#4a3820', 'center');
    }
  }
}

// The seed box: one row per crop — packet, name, count, and a Buy button.
function drawSeedBox(ctx, state) {
  text(ctx, 'SEED BOX — click a row to hold it, buy packets anytime', PANEL_X + 14, 244, 12, '#6d4c2f');
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const r = seedRowRect(id);
    const selected = state.tool.kind === 'seed' && state.tool.cropId === id;
    ctx.fillStyle = selected ? '#ffe9a8' : 'rgba(255,255,255,0.55)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    drawSeedPacket(ctx, crop, r.x + 24, r.y + 23, 0.7);
    text(ctx, crop.name, r.x + 48, r.y + 16, 13, '#3c2c14');
    text(
      ctx,
      `ripe in ${crop.growDays}d · sells ${crop.sellPrice} · loves ${crop.favouriteSeasons.join('/')}`,
      r.x + 48,
      r.y + 33,
      10,
      '#7a6742',
      'left',
      'normal',
    );
    text(ctx, `×${state.inventory.seeds[id]}`, r.x + 196, r.y + 23, 15, '#3c2c14', 'center');
    const b = buyButtonRect(id);
    const afford = state.inventory.coins >= crop.packetPrice;
    ctx.fillStyle = afford ? '#2f5d33' : '#9aa3a8';
    roundRect(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    text(ctx, `BUY ${crop.packetPrice}c`, b.x + b.w / 2, b.y + b.h / 2 + 1, 11, '#fdf6d8', 'center');
  }
}

// The harvest store: what has been picked, and the market button.
function drawHarvestStore(ctx, state) {
  text(ctx, 'HARVEST STORE', PANEL_X + 14, 502, 13, '#6d4c2f');
  let y = 522;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const count = state.inventory.harvest[id];
    ctx.fillStyle = count > 0 ? crop.fruit : '#cbbfa5';
    ctx.beginPath();
    ctx.arc(PANEL_X + 26, y + 8, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, PANEL_X + 44, y + 8, 13, '#3c2c14');
    text(ctx, `×${count}`, PANEL_X + 220, y + 8, 14, '#3c2c14', 'center');
    text(ctx, `${crop.sellPrice}c each`, PANEL_X + PANEL_W - 16, y + 8, 11, '#7a6742', 'right', 'normal');
    y += 30;
  }
  text(
    ctx,
    `Picked this year: ${state.inventory.totalHarvested} · Earned: ${state.inventory.totalEarned} coins`,
    PANEL_X + 14,
    y + 8,
    11,
    '#7a6742',
    'left',
    'normal',
  );
  const b = sellButtonRect();
  const value = harvestStoreValue(state.inventory);
  ctx.fillStyle = value > 0 ? '#b7791f' : '#9aa3a8';
  roundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  text(ctx, value > 0 ? `SELL HARVEST — ${value} coins` : 'SELL HARVEST — store is empty', b.x + b.w / 2, b.y + b.h / 2 + 1, 15, '#fdf6d8', 'center');
}

// ---- tool glyphs -----------------------------------------------------------------

export function drawSeedPacket(ctx, crop, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#f3e5c3';
  roundRect(ctx, -14, -17, 28, 34, 3);
  ctx.fill();
  ctx.strokeStyle = '#b8a888';
  ctx.lineWidth = 1.5;
  roundRect(ctx, -14, -17, 28, 34, 3);
  ctx.stroke();
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(0, -3, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(-5, 8, 6, 3, 0.5, 0, Math.PI * 2);
  ctx.ellipse(5, 8, 6, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Body, spout with a rose head, and a handle: a can you can spot at once.
  ctx.fillStyle = '#3f7fbf';
  roundRect(ctx, 0, 10, 34, 24, 5);
  ctx.fill();
  ctx.strokeStyle = '#2c5c8f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(2, 26);
  ctx.lineTo(-14, 34);
  ctx.stroke();
  ctx.fillStyle = '#2c5c8f';
  ctx.beginPath();
  ctx.ellipse(-17, 36, 7, 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c5c8f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(30, 12, 9, -0.6, 2.2);
  ctx.stroke();
  ctx.fillStyle = '#9fd0ff';
  ctx.fillRect(5, 14, 24, 5);
  ctx.restore();
}

export function drawBasket(ctx, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#b07f3f';
  ctx.beginPath();
  ctx.moveTo(-20, -6);
  ctx.lineTo(20, -6);
  ctx.lineTo(14, 16);
  ctx.lineTo(-14, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5f27';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -6, 14, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#e5484d';
  ctx.beginPath();
  ctx.arc(-7, -10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.arc(7, -10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The tool in hand follows the pointer over the garden, so a screenshot
// shows the watering can (or packet, or basket) literally in hand.
function drawPointerTool(ctx, state) {
  const p = state.pointer;
  if (!p.inside || state.yearOver) return;
  if (p.x > PANEL_X - 10 || p.y < CALENDAR_Y + CALENDAR_H) return;
  const label = { seed: 'plant', can: 'water', basket: 'harvest' }[state.tool.kind];
  ctx.save();
  ctx.globalAlpha = 0.95;
  if (state.tool.kind === 'can') drawWateringCan(ctx, p.x - 6, p.y - 26, 0.9);
  else if (state.tool.kind === 'seed') drawSeedPacket(ctx, cropById(state.tool.cropId) ?? CROPS.radish, p.x + 8, p.y - 12, 0.9);
  else drawBasket(ctx, p.x + 10, p.y - 10, 0.9);
  ctx.restore();
  text(ctx, label, p.x + 26, p.y + 16, 11, '#2c4a2a', 'left');
}

// ---- the year-end screen -----------------------------------------------------------

function drawYearEnd(ctx, state) {
  ctx.fillStyle = 'rgba(24,38,22,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 330;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#fdf6d8';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a6844';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  const won = state.inventory.coins >= GOAL_COINS;
  text(ctx, won ? 'THE YEAR IS WON!' : 'THE YEAR IS DONE', x + w / 2, y + 52, 30, '#2f5d33', 'center');
  text(ctx, `“${state.endTitle}”`, x + w / 2, y + 92, 20, '#b7791f', 'center');
  text(ctx, `Coins in the purse: ${state.inventory.coins} of the ${GOAL_COINS} goal`, x + w / 2, y + 140, 17, '#3c2c14', 'center', 'normal');
  text(ctx, `Crops picked: ${state.inventory.totalHarvested} · Coins earned selling: ${state.inventory.totalEarned}`, x + w / 2, y + 172, 15, '#3c2c14', 'center', 'normal');
  text(ctx, won ? 'The garden fed the village and filled the purse.' : 'Next year: plant early, water daily, sell in season.', x + w / 2, y + 214, 14, '#7a6742', 'center', 'normal');
  ctx.fillStyle = '#2f5d33';
  roundRect(ctx, x + w / 2 - 110, y + 246, 220, 48, 10);
  ctx.fill();
  text(ctx, 'PRESS R — NEW YEAR', x + w / 2, y + 271, 16, '#fdf6d8', 'center');
}
