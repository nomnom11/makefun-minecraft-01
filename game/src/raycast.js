// Voxel raycast (Amanatides & Woo grid traversal). Walks the block grid from the
// camera along its view direction and reports the first solid block plus the face
// it entered through, which is exactly what breaking and placing need.

export function raycastVoxel(world, origin, direction, maxDistance) {
  const length = Math.hypot(direction.x, direction.y, direction.z) || 1;
  const dx = direction.x / length;
  const dy = direction.y / length;
  const dz = direction.z / length;

  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);

  const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
  const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
  const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

  const invX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const invY = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  const invZ = dz !== 0 ? Math.abs(1 / dz) : Infinity;

  let tMaxX = dx > 0 ? (x + 1 - origin.x) * invX : dx < 0 ? (origin.x - x) * invX : Infinity;
  let tMaxY = dy > 0 ? (y + 1 - origin.y) * invY : dy < 0 ? (origin.y - y) * invY : Infinity;
  let tMaxZ = dz > 0 ? (z + 1 - origin.z) * invZ : dz < 0 ? (origin.z - z) * invZ : Infinity;

  let normal = { x: 0, y: 0, z: 0 };
  let travelled = 0;

  for (let guard = 0; guard < 256 && travelled <= maxDistance; guard += 1) {
    const block = world.get(x, y, z);
    if (block !== 0) {
      return { x, y, z, block, normal: { ...normal }, distance: travelled };
    }

    if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
      x += stepX;
      travelled = tMaxX;
      tMaxX += invX;
      normal = { x: -stepX, y: 0, z: 0 };
    } else if (tMaxY <= tMaxZ) {
      y += stepY;
      travelled = tMaxY;
      tMaxY += invY;
      normal = { x: 0, y: -stepY, z: 0 };
    } else {
      z += stepZ;
      travelled = tMaxZ;
      tMaxZ += invZ;
      normal = { x: 0, y: 0, z: -stepZ };
    }
  }

  return null;
}
