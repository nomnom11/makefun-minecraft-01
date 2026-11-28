// Entry point: builds the world once, wires the title screen, HUD, input and the
// game loop together, and owns the two player verbs (break and place) plus the
// simple goal. Screenshot scenes are staged through ?shot=title|world|build.

import * as THREE from '../vendor/three.min.js';
import { BLOCK, GOAL_BLOCKS, HOTBAR, PLAYER, SEED } from './config.js';
import { World } from './world.js';
import { WorldRenderer } from './renderer.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { raycastVoxel } from './raycast.js';

const canvas = document.getElementById('scene');
const titleScreen = document.getElementById('title-screen');
const pauseScreen = document.getElementById('pause-screen');
const playButton = document.getElementById('play-button');
const resumeButton = document.getElementById('resume-button');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const shotMode = Boolean(shot);

const world = new World(SEED);
world.generate();

const view = new WorldRenderer(canvas);
view.buildAll(world);

const hud = new Hud();
const player = new Player();
player.setSpawn(world.spawn.x, world.spawn.y, world.spawn.z);
player.reset();

let state = 'title';
let selected = 0;
let placedCount = 0;
let frozen = shotMode;
let frames = 0;
let lastTime = 0;

const input = new Input(canvas, {
  onLook,
  onBreak,
  onPlace,
  onSlot,
  onLockChange,
  onCanvasPress,
});

function eye() {
  return { x: player.position.x, y: player.eyeY, z: player.position.z };
}

function lookDirection() {
  const cosPitch = Math.cos(player.pitch);
  return {
    x: -Math.sin(player.yaw) * cosPitch,
    y: Math.sin(player.pitch),
    z: -Math.cos(player.yaw) * cosPitch,
  };
}

function lookAtPoint(point) {
  const from = eye();
  const dx = point.x - from.x;
  const dy = point.y - from.y;
  const dz = point.z - from.z;
  player.yaw = Math.atan2(-dx, -dz);
  player.pitch = Math.atan2(dy, Math.hypot(dx, dz));
}

function onLook(movementX, movementY) {
  if (state !== 'playing') return;
  player.yaw -= movementX * 0.0022;
  player.pitch -= movementY * 0.0022;
  player.pitch = Math.max(-1.52, Math.min(1.52, player.pitch));
}

function onSlot(index) {
  if (state !== 'playing') return;
  selected = Math.max(0, Math.min(HOTBAR.length - 1, index));
  hud.setSelected(selected);
}

function onBreak() {
  if (state !== 'playing') return;
  const hit = raycastVoxel(world, eye(), lookDirection(), PLAYER.reach);
  if (!hit) return;
  if (!world.set(hit.x, hit.y, hit.z, BLOCK.AIR)) return;
  view.updateBlock(world, hit.x, hit.y, hit.z);
}

function playerOverlapsBlock(x, y, z) {
  const half = PLAYER.width / 2;
  const minX = player.position.x - half;
  const maxX = player.position.x + half;
  const minY = player.position.y;
  const maxY = player.position.y + PLAYER.height;
  const minZ = player.position.z - half;
  const maxZ = player.position.z + half;
  return x + 1 > minX && x < maxX && y + 1 > minY && y < maxY && z + 1 > minZ && z < maxZ;
}

function placeBlockAt(x, y, z) {
  if (!world.inBounds(x, y, z)) return false;
  if (world.get(x, y, z) !== BLOCK.AIR) return false;
  if (playerOverlapsBlock(x, y, z)) return false;
  if (!world.set(x, y, z, HOTBAR[selected])) return false;

  view.updateBlock(world, x, y, z);
  placedCount += 1;
  hud.setGoal(placedCount);
  if (placedCount === GOAL_BLOCKS) hud.toast('Goal complete — the sky has a bridge now.');
  return true;
}

function onPlace() {
  if (state !== 'playing') return;
  const hit = raycastVoxel(world, eye(), lookDirection(), PLAYER.reach);
  if (!hit) return;
  placeBlockAt(hit.x + hit.normal.x, hit.y + hit.normal.y, hit.z + hit.normal.z);
}

function onCanvasPress() {
  if (state === 'playing' && !shotMode && !input.isLocked()) input.requestLock();
}

function onLockChange(locked) {
  if (!locked && state === 'playing' && !shotMode) {
    state = 'paused';
    pauseScreen.hidden = false;
  } else if (locked && state === 'paused') {
    state = 'playing';
    pauseScreen.hidden = true;
  }
}

function startGame(lockPointer) {
  state = 'playing';
  titleScreen.hidden = true;
  pauseScreen.hidden = true;
  hud.show();
  input.clearJump();
  if (lockPointer) input.requestLock();
}

function resumeGame() {
  pauseScreen.hidden = true;
  state = 'playing';
  input.clearJump();
  input.requestLock();
}

function respawn() {
  player.reset();
  input.clearJump();
  hud.toast('You fell into the sky — back on the island.');
}

function updateCamera() {
  view.camera.position.set(player.position.x, player.eyeY, player.position.z);
  view.camera.rotation.set(player.pitch, player.yaw, 0);
}

function updateHighlight() {
  const hit = raycastVoxel(world, eye(), lookDirection(), PLAYER.reach);
  view.setHighlight(hit);
}

function resize() {
  view.resize(window.innerWidth, window.innerHeight);
}

function stageScreenshot() {
  if (!shotMode) return;
  frozen = true;
  titleScreen.hidden = shot !== 'title';

  if (shot === 'title') {
    hud.hide();
    player.position = { x: 48.5, y: 31, z: 66 };
    lookAtPoint({ x: 54, y: 27, z: 26 });
  } else if (shot === 'world') {
    hud.show();
    player.position = { x: 48.5, y: 28, z: 70 };
    lookAtPoint({ x: 46, y: 23, z: 26 });
    hud.setSelected(selected);
    hud.setGoal(placedCount);
  } else if (shot === 'build') {
    hud.show();
    buildDemoBridge();
  }
  updateCamera();
}

// For the "build" screenshot: a stone-and-wood walkway out of the home island's
// east rim, with short rail posts. Placed through the same world grid a player
// edits, then the frames are rebuilt once.
function buildDemoBridge() {
  const deckY = world.surfaceY(48, 48) + 1;
  const z = 48;
  let edge = 60;
  for (let x = 48; x < 90; x += 1) {
    if (world.surfaceY(x, z) < 0) {
      edge = x;
      break;
    }
  }

  const deckStart = edge - 2;
  const gapStart = deckStart + 11;
  for (let x = deckStart; x < edge + 15; x += 1) {
    const gap = x >= gapStart && x < gapStart + 2;
    if (!gap) {
      for (let dz = -1; dz <= 1; dz += 1) {
        if (world.get(x, deckY, z + dz) === BLOCK.AIR) {
          world.set(x, deckY, z + dz, BLOCK.STONE);
          placedCount += 1;
        }
      }
    }
    if (!gap && x % 4 === 0 && x > deckStart + 2) {
      for (const dz of [-1, 1]) {
        if (world.get(x, deckY + 1, z + dz) === BLOCK.AIR) {
          world.set(x, deckY + 1, z + dz, BLOCK.WOOD);
          placedCount += 1;
        }
      }
    }
  }

  view.buildAll(world);
  selected = 3;
  player.position = { x: deckStart + 7.5, y: deckY + 3.6, z: z - 9 };
  lookAtPoint({ x: deckStart + 7, y: deckY + 0.4, z: z });
  hud.setSelected(selected);
  hud.setGoal(placedCount);
}

function frame(time) {
  const dt = lastTime === 0 ? 0 : Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;

  if (state === 'playing' && !frozen) {
    player.update(dt, input.readMove(), world);
    if (player.position.y < -16) respawn();
    updateHighlight();
  }

  updateCamera();
  view.render();

  frames += 1;
  if (shotMode && frames >= 5) window.__shotReady = true;
  requestAnimationFrame(frame);
}

playButton.addEventListener('click', () => startGame(true));
resumeButton.addEventListener('click', resumeGame);
window.addEventListener('resize', resize);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && state === 'title') startGame(true);
});

resize();
stageScreenshot();
hud.setSelected(selected);
hud.setGoal(placedCount);
requestAnimationFrame(frame);

// Small read-only hook for local verification and the screenshot script.
window.__langit = {
  world,
  player,
  view,
  state: () => state,
  placed: () => placedCount,
  selected: () => HOTBAR[selected],
  eye,
  lookAt: (x, y, z) => lookAtPoint({ x, y, z }),
  surfaceY: (x, z) => world.surfaceY(x, z),
  THREE,
};
