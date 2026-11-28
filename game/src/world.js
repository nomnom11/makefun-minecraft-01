// The voxel world: one flat byte grid holding every block of the floating
// archipelago, plus the deterministic generator that carves it out of the void.

import { BLOCK, WORLD } from './config.js';
import { mulberry32, noise2 } from './rng.js';

// Hand-picked island anchors. The first is the home island; the rest hang around
// it at different heights so there is always something to build toward.
const ISLANDS = [
  { cx: 48, cz: 48, top: 22, rx: 15, rz: 14, depth: 13, trees: 4 },
  { cx: 20, cz: 24, top: 31, rx: 7, rz: 6, depth: 9, trees: 2 },
  { cx: 76, cz: 28, top: 27, rx: 6, rz: 7, depth: 8, trees: 1 },
  { cx: 72, cz: 74, top: 34, rx: 8, rz: 7, depth: 9, trees: 2 },
  { cx: 23, cz: 72, top: 13, rx: 6, rz: 6, depth: 8, trees: 1 },
];

export class World {
  constructor(seed) {
    this.seed = seed;
    this.sx = WORLD.SX;
    this.sy = WORLD.SY;
    this.sz = WORLD.SZ;
    this.data = new Uint8Array(this.sx * this.sy * this.sz);
    this.spawn = { x: this.sx / 2, y: 24, z: this.sz / 2 };
    this.islands = ISLANDS;
  }

  index(x, y, z) {
    return (y * this.sz + z) * this.sx + x;
  }

  inBounds(x, y, z) {
    return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz;
  }

  get(x, y, z) {
    if (!this.inBounds(x, y, z)) return BLOCK.AIR;
    return this.data[this.index(x, y, z)];
  }

  isSolid(x, y, z) {
    return this.get(x, y, z) !== BLOCK.AIR;
  }

  set(x, y, z, block) {
    if (!this.inBounds(x, y, z)) return false;
    this.data[this.index(x, y, z)] = block;
    return true;
  }

  surfaceY(x, z) {
    for (let y = this.sy - 1; y >= 0; y -= 1) {
      if (this.get(x, y, z) !== BLOCK.AIR) return y;
    }
    return -1;
  }

  generate() {
    this.data.fill(BLOCK.AIR);

    for (let i = 0; i < ISLANDS.length; i += 1) {
      this.buildIsland(ISLANDS[i], i);
    }
    for (let i = 0; i < ISLANDS.length; i += 1) {
      this.plantTrees(ISLANDS[i], i);
    }

    const spawnX = 48;
    const spawnZ = 52;
    const ground = this.surfaceY(spawnX, spawnZ);
    this.spawn = {
      x: spawnX + 0.5,
      y: (ground < 0 ? 23 : ground + 1) + 0.02,
      z: spawnZ + 0.5,
    };
  }

  buildIsland(island, index) {
    const { cx, cz, top, rx, rz, depth } = island;
    const edgeSeed = this.seed + index * 7919 + 17;
    for (let dx = -rx; dx <= rx; dx += 1) {
      for (let dz = -rz; dz <= rz; dz += 1) {
        const nx = dx / rx;
        const nz = dz / rz;
        if (Math.hypot(nx, nz) > 1.2) continue;

        const x = cx + dx;
        const z = cz + dz;
        if (!this.inBounds(x, top, z)) continue;

        // Irregular coastline: the radius swells and narrows with smooth noise.
        const coast = 0.74 + 0.26 * noise2(edgeSeed, x * 0.16, z * 0.16);
        const d = Math.hypot(nx, nz) / coast;
        if (d >= 1) continue;

        const wobble = (noise2(edgeSeed + 3, x * 0.22, z * 0.22) - 0.5) * 2.6 * (1 - d);
        const topY = Math.round(top + wobble);
        const thickness = Math.max(
          3,
          Math.round((1 - d * d) * depth + 1.5 + (noise2(edgeSeed + 11, x * 0.3, z * 0.3) - 0.5) * 1.5),
        );
        const bottomY = topY - thickness + 1;

        for (let y = Math.max(0, bottomY); y <= topY; y += 1) {
          if (y === topY) this.set(x, y, z, BLOCK.GRASS);
          else if (y >= topY - 2) this.set(x, y, z, BLOCK.DIRT);
          else this.set(x, y, z, BLOCK.STONE);
        }
      }
    }
  }

  plantTrees(island, index) {
    if (island.trees === 0) return;
    const rng = mulberry32(this.seed + index * 104729 + 4517);
    for (let t = 0; t < island.trees; t += 1) {
      const angle = rng() * Math.PI * 2;
      const spread = Math.sqrt(rng()) * 0.5;
      const tx = Math.round(island.cx + Math.cos(angle) * spread * island.rx);
      const tz = Math.round(island.cz + Math.sin(angle) * spread * island.rz);
      if (index === 0 && Math.hypot(tx - 48, tz - 52) < 4) continue;

      const ground = this.surfaceY(tx, tz);
      if (ground < 2) continue;

      const trunk = 3 + Math.floor(rng() * 3);
      for (let k = 1; k <= trunk; k += 1) {
        if (this.get(tx, ground + k, tz) === BLOCK.AIR) this.set(tx, ground + k, tz, BLOCK.WOOD);
      }

      const crownY = ground + trunk;
      for (let lx = -2; lx <= 2; lx += 1) {
        for (let ly = -1; ly <= 2; ly += 1) {
          for (let lz = -2; lz <= 2; lz += 1) {
            const shape = lx * lx + ly * 1.4 * ly * 1.4 + lz * lz;
            if (shape > 4.2) continue;
            if (this.get(tx + lx, crownY + ly, tz + lz) === BLOCK.AIR) {
              this.set(tx + lx, crownY + ly, tz + lz, BLOCK.LEAF);
            }
          }
        }
      }
    }
  }
}
