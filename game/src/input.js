// input.js — mouse and keyboard, translated into game actions.
//
// A click lands on a bed, the well, a tool slot, a seed row, a Buy button,
// the market button or the End Day button; the keys mirror the tools
// (1-4 seeds, W the watering can, H the harvest basket, N ends the day,
// R starts a new year once this one is over). This file only hit-tests and
// forwards — main.js owns what each action does.

import { CROP_ORDER } from './crops.js';
import { BED_COUNT } from './garden.js';
import {
  bedRect,
  buyButtonRect,
  endDayRect,
  pointInRect,
  seedRowRect,
  sellButtonRect,
  toolSlotRect,
  wellRect,
} from './render.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

export function attachInput(canvas, state, actions) {
  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(canvas, event);
    state.pointer.x = p.x;
    state.pointer.y = p.y;
    state.pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    state.pointer.inside = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(canvas, event);
    state.pointer.x = p.x;
    state.pointer.y = p.y;
    state.pointer.inside = true;
    if (state.yearOver) return;

    for (let i = 0; i < BED_COUNT; i++) {
      if (pointInRect(p.x, p.y, bedRect(i))) {
        actions.clickBed(i);
        return;
      }
    }
    if (pointInRect(p.x, p.y, wellRect())) {
      actions.clickWell();
      return;
    }
    if (pointInRect(p.x, p.y, endDayRect())) {
      actions.endDay();
      return;
    }
    for (const kind of ['seed', 'can', 'basket']) {
      if (pointInRect(p.x, p.y, toolSlotRect(kind))) {
        actions.selectTool(kind);
        return;
      }
    }
    for (const id of CROP_ORDER) {
      if (pointInRect(p.x, p.y, buyButtonRect(id))) {
        actions.buySeed(id);
        return;
      }
      if (pointInRect(p.x, p.y, seedRowRect(id))) {
        actions.holdSeed(id);
        return;
      }
    }
    if (pointInRect(p.x, p.y, sellButtonRect())) {
      actions.sellHarvest();
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (state.yearOver) {
      if (key === 'r') actions.restart();
      return;
    }
    if (key >= '1' && key <= '4') {
      actions.holdSeed(CROP_ORDER[Number(key) - 1]);
    } else if (key === 'w') {
      actions.selectTool('can');
    } else if (key === 'h') {
      actions.selectTool('basket');
    } else if (key === 'n' || key === ' ') {
      event.preventDefault();
      actions.endDay();
    }
  });
}
