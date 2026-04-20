/**
 * managers/LoadingManager.js
 */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import EventBus from "../core/EventBus.js";
import Pool from "../math/Pool.js";

const MODEL_URL =
  "https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb";
const HDR_URL =
  "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr";

export class LoadingManager {
  /** @type {THREE.LoadingManager} */
  #lm;

  /** @type {THREE.Scene} */
  #scene;

  constructor(scene) {
    this.#scene = scene;

    this.#lm = new THREE.LoadingManager(this.#onLoad, this.#onProgress);
  }

  load() {
    this.#loadHDR();
    this.#loadModel();
  }

  // ── Loaders ──────────────────────────────────────────────────────────

  #loadHDR() {
    new RGBELoader(this.#lm).load(HDR_URL, (texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      this.#scene.environment = texture;
      EventBus.emit("envmap:ready", { texture });
    });
  }

  #loadModel() {
    new GLTFLoader(this.#lm).load(MODEL_URL, (gltf) => {
      const model = gltf.scene;
      this.#scene.add(model);

      // ── Classify meshes by body part ──────────────────────────────
      const meshes = [];
      const headMeshes = [];
      const torsoMeshes = [];
      const partMap = new Map();

      model.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        meshes.push(child);

        const n = child.name.toLowerCase();
        let part = "other";
        if (
          n.includes("head") ||
          n.includes("eye") ||
          n.includes("face") ||
          n.includes("visor")
        ) {
          part = "head";
        } else if (
          n.includes("body") ||
          n.includes("torso") ||
          n.includes("chest") ||
          n.includes("spine") ||
          n.includes("hip") ||
          n.includes("pelvis")
        ) {
          part = "torso";
        }
        partMap.set(child.uuid, part);
      });

      // Fallback: classify by vertical bounding-box position
      Pool.box3.setFromObject(model);
      const totalH = Pool.box3.max.y - Pool.box3.min.y;
      const minY = Pool.box3.min.y;

      meshes.forEach((m) => {
        if (partMap.get(m.uuid) !== "other") return;
        Pool.box3.setFromObject(m);
        Pool.box3.getCenter(Pool.vec3B);
        const rel = (Pool.vec3B.y - minY) / totalH;
        partMap.set(
          m.uuid,
          rel > 0.68 ? "head" : rel > 0.35 ? "torso" : "other",
        );
      });

      meshes.forEach((m) => {
        const p = partMap.get(m.uuid);
        if (p === "head") headMeshes.push(m);
        if (p === "torso") torsoMeshes.push(m);
      });

      // ── Build animation mixer ─────────────────────────────────────
      const mixer = new THREE.AnimationMixer(model);
      const animations = {};
      gltf.animations.forEach((clip) => {
        animations[clip.name] = mixer.clipAction(clip);
      });

      EventBus.emit("robot:ready", {
        model,
        mixer,
        animations,
        partMap,
        meshes,
        headMeshes,
        torsoMeshes,
      });
    });
  }

  // ── LoadingManager callbacks ─────────────────────────────────────────

  #onProgress = (url, loaded, total) => {
    const pct = Math.round((loaded / total) * 100);
    EventBus.emit("load:progress", { url, pct });
  };

  #onLoad = () => {
    EventBus.emit("load:complete", {});
  };
}
