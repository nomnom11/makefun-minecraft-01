// Turns one 16^3 chunk of voxels into a triangle soup: only faces touching air are
// emitted, each carries its block's procedural colour, a per-face shade and a small
// coordinate-hashed tint so large surfaces read as real blockwork, not flat paint.

import { BLOCK, BLOCKS, WORLD } from './config.js';
import { hash3 } from './rng.js';

const FACES = [
  { dir: [1, 0, 0], corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], shade: 0.86, part: 'side' },
  { dir: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: 0.78, part: 'side' },
  { dir: [0, 1, 0], corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], shade: 1, part: 'top' },
  { dir: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.55, part: 'bottom' },
  { dir: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.92, part: 'side' },
  { dir: [0, 0, -1], corners: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], shade: 0.72, part: 'side' },
];

function toLinear(channel) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

// Renderer output is sRGB, so vertex colours are stored linear.
function unpack(hex) {
  return [
    toLinear(((hex >> 16) & 255) / 255),
    toLinear(((hex >> 8) & 255) / 255),
    toLinear((hex & 255) / 255),
  ];
}

export function buildChunkGeometry(world, cx, cy, cz) {
  const chunk = WORLD.CHUNK;
  const x0 = cx * chunk;
  const y0 = cy * chunk;
  const z0 = cz * chunk;
  const x1 = Math.min(x0 + chunk, world.sx);
  const y1 = Math.min(y0 + chunk, world.sy);
  const z1 = Math.min(z0 + chunk, world.sz);

  const positions = [];
  const normals = [];
  const colors = [];

  for (let y = y0; y < y1; y += 1) {
    for (let z = z0; z < z1; z += 1) {
      for (let x = x0; x < x1; x += 1) {
        const id = world.get(x, y, z);
        if (id === BLOCK.AIR) continue;
        const tint = 0.9 + 0.2 * hash3(world.seed, x, y, z);

        for (const face of FACES) {
          const [nx, ny, nz] = face.dir;
          if (world.get(x + nx, y + ny, z + nz) !== BLOCK.AIR) continue;

          const base = BLOCKS[id][face.part];
          const [r, g, b] = unpack(base);
          const light = face.shade * tint;
          const cr = Math.min(1, r * light);
          const cg = Math.min(1, g * light);
          const cb = Math.min(1, b * light);

          // Two triangles per quad, non-indexed: a,b,c and a,c,d.
          for (const cornerIndex of [0, 1, 2, 0, 2, 3]) {
            const corner = face.corners[cornerIndex];
            positions.push(x + corner[0], y + corner[1], z + corner[2]);
            normals.push(nx, ny, nz);
            colors.push(cr, cg, cb);
          }
        }
      }
    }
  }

  if (positions.length === 0) return null;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
  };
}
