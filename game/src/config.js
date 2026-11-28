// Shared tunables for LANGIT RUNTUH. Everything here is fixed at load time so the
// world, its colours and the physics are identical on every run.

export const SEED = 0x5eed1a7;

export const WORLD = {
  SX: 96,
  SY: 48,
  SZ: 96,
  CHUNK: 16,
};

export const BLOCK = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  WOOD: 4,
  LEAF: 5,
};

// Procedural colours: no textures are loaded. Each block kind gets a top, side and
// bottom colour, and the mesher jitters every block slightly by its coordinates.
export const BLOCKS = [
  null,
  { name: 'Grass', top: 0x83b654, side: 0x5f8a3a, bottom: 0x8a5f3a },
  { name: 'Dirt', top: 0x8a5a34, side: 0x7a4d2b, bottom: 0x6b4225 },
  { name: 'Stone', top: 0xa0a2a8, side: 0x8a8c92, bottom: 0x74767d },
  { name: 'Wood', top: 0xc39a5a, side: 0x7d5a32, bottom: 0xa67f45 },
  { name: 'Leaf', top: 0x559a3d, side: 0x478535, bottom: 0x3d7330 },
];

export const HOTBAR = [BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE, BLOCK.WOOD, BLOCK.LEAF];

export const PLAYER = {
  width: 0.6,
  height: 1.8,
  eye: 1.62,
  walk: 5.4,
  accel: 14,
  airAccel: 5,
  gravity: 28,
  jump: 8.6,
  reach: 6,
  terminal: 42,
};

export const GOAL_BLOCKS = 25;
