/**
 * managers/HitZoneManager.js
 */

import * as THREE from "three";
import EventBus from "../core/EventBus.js";
import Pool from "../math/Pool.js";

export class HitZoneManager {
  /** @type {THREE.Mesh} */ headBox;
  /** @type {THREE.Mesh} */ torsoBox;

  /** @type {THREE.Scene} */
  #scene;

  constructor(scene) {
    this.#scene = scene;
    this.headBox = this.#makeBox(0.44, 0.44, 0.44);
    this.torsoBox = this.#makeBox(0.64, 0.66, 0.4);

    EventBus.on("robot:ready", this.#onRobotReady);
    EventBus.on("hover:head", this.#onHoverHead);
    EventBus.on("hover:torso", this.#onHoverTorso);
    EventBus.on("hover:none", this.#onHoverNone);
  }

  // ── Private ──────────────────────────────────────────────────────────

  #makeBox(w, h, d) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const face = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.9,
      }),
    );
    face.add(edges);
    face.visible = false;
    this.#scene.add(face);
    return face;
  }

  /**
   * Reposition a hit-zone box to wrap a set of meshes.
   * Uses Pool.box3 / Pool.vec3B / Pool.vec3C (no allocations).
   * @param {THREE.Mesh}   box
   * @param {THREE.Mesh[]} meshes
   * @param {number}       padding  World-space padding on all sides
   */
  #positionBox(box, meshes, padding) {
    if (!meshes.length) return;
    Pool.box3.makeEmpty();
    meshes.forEach((m) => Pool.box3.expandByObject(m));
    Pool.box3.getCenter(Pool.vec3B);
    Pool.box3.getSize(Pool.vec3C);

    box.position.copy(Pool.vec3B);
    box.scale.set(
      (Pool.vec3C.x + padding * 2) / box.geometry.parameters.width,
      (Pool.vec3C.y + padding * 2) / box.geometry.parameters.height,
      (Pool.vec3C.z + padding * 2) / box.geometry.parameters.depth,
    );
  }

  // ── EventBus handlers ────────────────────────────────────────────────

  #onRobotReady = ({ headMeshes, torsoMeshes, meshes }) => {
    this.#positionBox(
      this.headBox,
      headMeshes.length ? headMeshes : meshes,
      0.06,
    );
    this.#positionBox(
      this.torsoBox,
      torsoMeshes.length ? torsoMeshes : meshes,
      0.04,
    );
  };

  #onHoverHead = () => {
    this.headBox.visible = true;
    this.torsoBox.visible = false;
  };
  #onHoverTorso = () => {
    this.headBox.visible = false;
    this.torsoBox.visible = true;
  };
  #onHoverNone = () => {
    this.headBox.visible = false;
    this.torsoBox.visible = false;
  };

  dispose() {
    EventBus.off("robot:ready", this.#onRobotReady);
    EventBus.off("hover:head", this.#onHoverHead);
    EventBus.off("hover:torso", this.#onHoverTorso);
    EventBus.off("hover:none", this.#onHoverNone);

    [this.headBox, this.torsoBox].forEach((box) => {
      box.geometry.dispose();
      box.material.dispose();
      const edges = box.children[0];
      if (edges) {
        edges.geometry.dispose();
        edges.material.dispose();
      }
      this.#scene.remove(box);
    });
  }
}
