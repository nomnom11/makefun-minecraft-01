// The HUD: the five-slot block hotbar, the held-block line, the goal line and a
// short toast for events. Pure DOM, no game state of its own.

import { BLOCKS, GOAL_BLOCKS, HOTBAR } from './config.js';

function cssColor(hex) {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

export class Hud {
  constructor() {
    this.root = document.getElementById('hud');
    this.goalLine = document.getElementById('goal-line');
    this.blockLine = document.getElementById('block-line');
    this.hotbar = document.getElementById('hotbar');
    this.toastEl = document.getElementById('toast');
    this.slots = [];
    this.toastTimer = 0;
    this.buildHotbar();
  }

  buildHotbar() {
    HOTBAR.forEach((blockId, index) => {
      const def = BLOCKS[blockId];
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.innerHTML = `
        <span class="key">${index + 1}</span>
        <span class="swatch" style="background:${cssColor(def.top)}"></span>
        <span class="name">${def.name}</span>
      `;
      this.hotbar.appendChild(slot);
      this.slots.push(slot);
    });
  }

  show() {
    this.root.hidden = false;
  }

  hide() {
    this.root.hidden = true;
  }

  setSelected(index) {
    this.slots.forEach((slot, i) => slot.classList.toggle('active', i === index));
    this.blockLine.textContent = `Holding ${BLOCKS[HOTBAR[index]].name}`;
  }

  setGoal(placed, total = GOAL_BLOCKS) {
    this.goalLine.textContent =
      placed >= total
        ? `Goal complete · ${total}/${total} blocks placed`
        : `Goal: place ${total} blocks · ${placed}/${total}`;
  }

  toast(message) {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 2600);
  }
}
