// Three.js presentation layer: sky, sun, camera, one mesh per 16^3 chunk, and the
// wireframe box that outlines whichever block the crosshair is aimed at. Meshes are
// rebuilt lazily per chunk when a block changes, so edits never re-mesh the world.

import * as THREE from '../vendor/three.min.js';
import { WORLD } from './config.js';
import { buildChunkGeometry } from './mesher.js';

export class WorldRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9dc6e6);
    this.scene.fog = new THREE.Fog(0xbcd9ee, 72, 200);

    this.camera = new THREE.PerspectiveCamera(75, 1, 0.05, 400);
    this.camera.rotation.order = 'YXZ';

    const skyLight = new THREE.HemisphereLight(0xeaf6ff, 0x8b8674, 1.15);
    const sun = new THREE.DirectionalLight(0xfff1d0, 1.9);
    sun.position.set(60, 120, 40);
    const fill = new THREE.AmbientLight(0xdfeaf2, 0.5);
    this.scene.add(skyLight, sun, fill);

    this.material = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.chunks = new Map();

    const outline = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004));
    this.highlight = new THREE.LineSegments(
      outline,
      new THREE.LineBasicMaterial({ color: 0x0d1620, transparent: true, opacity: 0.7 }),
    );
    this.highlight.visible = false;
    this.scene.add(this.highlight);
  }

  resize(width, height) {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  chunkKey(cx, cy, cz) {
    return `${cx},${cy},${cz}`;
  }

  buildAll(world) {
    const chunk = WORLD.CHUNK;
    for (let cy = 0; cy < Math.ceil(world.sy / chunk); cy += 1) {
      for (let cz = 0; cz < Math.ceil(world.sz / chunk); cz += 1) {
        for (let cx = 0; cx < Math.ceil(world.sx / chunk); cx += 1) {
          this.rebuildChunk(world, cx, cy, cz);
        }
      }
    }
  }

  rebuildChunk(world, cx, cy, cz) {
    const key = this.chunkKey(cx, cy, cz);
    const previous = this.chunks.get(key);
    if (previous) {
      this.group.remove(previous);
      previous.geometry.dispose();
      this.chunks.delete(key);
    }

    const data = buildChunkGeometry(world, cx, cy, cz);
    if (!data) return;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
    geometry.computeBoundingSphere();

    const mesh = new THREE.Mesh(geometry, this.material);
    this.group.add(mesh);
    this.chunks.set(key, mesh);
  }

  // Rebuild the edited chunk and any neighbour whose culled faces it changed.
  updateBlock(world, x, y, z) {
    const chunk = WORLD.CHUNK;
    const keys = new Set();
    const mark = (bx, by, bz) => {
      if (!world.inBounds(bx, by, bz)) return;
      keys.add(`${Math.floor(bx / chunk)},${Math.floor(by / chunk)},${Math.floor(bz / chunk)}`);
    };

    mark(x, y, z);
    if (x % chunk === 0) mark(x - 1, y, z);
    if (x % chunk === chunk - 1) mark(x + 1, y, z);
    if (y % chunk === 0) mark(x, y - 1, z);
    if (y % chunk === chunk - 1) mark(x, y + 1, z);
    if (z % chunk === 0) mark(x, y, z - 1);
    if (z % chunk === chunk - 1) mark(x, y, z + 1);

    for (const key of keys) {
      const [cx, cy, cz] = key.split(',').map(Number);
      this.rebuildChunk(world, cx, cy, cz);
    }
  }

  setHighlight(hit) {
    if (!hit) {
      this.highlight.visible = false;
      return;
    }
    this.highlight.visible = true;
    this.highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
