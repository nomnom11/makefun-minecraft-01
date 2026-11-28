// First-person body: a 0.6 x 1.8 x 0.6 box with gravity, jump impulse and
// axis-separated AABB collision against the voxel grid. Physics is its own module
// so it can be reasoned about (and tested) without a renderer.

import { PLAYER } from './config.js';

const EPS = 1e-4;

export class Player {
  constructor() {
    this.position = { x: 0, y: 0, z: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.spawn = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.pitch = 0;
    this.onGround = false;
  }

  setSpawn(x, y, z) {
    this.spawn = { x, y, z };
  }

  reset() {
    this.position = { ...this.spawn };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.onGround = false;
  }

  get eyeY() {
    return this.position.y + PLAYER.eye;
  }

  collides(world, x = this.position.x, y = this.position.y, z = this.position.z) {
    const half = PLAYER.width / 2;
    const minX = Math.floor(x - half + EPS);
    const maxX = Math.floor(x + half - EPS);
    const minY = Math.floor(y + EPS);
    const maxY = Math.floor(y + PLAYER.height - EPS);
    const minZ = Math.floor(z - half + EPS);
    const maxZ = Math.floor(z + half - EPS);

    for (let by = minY; by <= maxY; by += 1) {
      for (let bz = minZ; bz <= maxZ; bz += 1) {
        for (let bx = minX; bx <= maxX; bx += 1) {
          if (world.isSolid(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  update(dt, move, world) {
    if (dt <= 0) return;
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i += 1) this.step(h, move, world);
  }

  step(dt, move, world) {
    const half = PLAYER.width / 2;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);

    let wishX = -move.forward * sin + move.strafe * cos;
    let wishZ = -move.forward * cos - move.strafe * sin;
    const wishLength = Math.hypot(wishX, wishZ);
    if (wishLength > 1e-6) {
      wishX /= wishLength;
      wishZ /= wishLength;
    }

    const accel = this.onGround ? PLAYER.accel : PLAYER.airAccel;
    const blend = Math.min(1, accel * dt);
    this.velocity.x += (wishX * PLAYER.walk - this.velocity.x) * blend;
    this.velocity.z += (wishZ * PLAYER.walk - this.velocity.z) * blend;

    if (move.jump && this.onGround) {
      this.velocity.y = PLAYER.jump;
      this.onGround = false;
    }
    this.velocity.y = Math.max(-PLAYER.terminal, this.velocity.y - PLAYER.gravity * dt);
    this.onGround = false;

    this.position.x += this.velocity.x * dt;
    if (this.collides(world)) {
      if (this.velocity.x > 0) this.position.x = Math.floor(this.position.x + half) - half - EPS;
      else this.position.x = Math.floor(this.position.x - half) + 1 + half + EPS;
      this.velocity.x = 0;
    }

    this.position.z += this.velocity.z * dt;
    if (this.collides(world)) {
      if (this.velocity.z > 0) this.position.z = Math.floor(this.position.z + half) - half - EPS;
      else this.position.z = Math.floor(this.position.z - half) + 1 + half + EPS;
      this.velocity.z = 0;
    }

    this.position.y += this.velocity.y * dt;
    if (this.collides(world)) {
      if (this.velocity.y > 0) {
        this.position.y = Math.floor(this.position.y + PLAYER.height) - PLAYER.height - EPS;
      } else {
        this.position.y = Math.floor(this.position.y) + 1 + EPS;
        this.onGround = true;
      }
      this.velocity.y = 0;
    }
  }
}
