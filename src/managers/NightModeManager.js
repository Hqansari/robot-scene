/**
 * managers/NightModeManager.js
 */

import EventBus from "../core/EventBus.js";
import Pool from "../math/Pool.js";

// Lerp factor per frame (larger = snappier, smaller = lazier)
const LIGHT_LERP = 0.07;

// World-space clamp ranges for the night light
const LIGHT_CLAMP = {
  xMin: -5,
  xMax: 5,
  yMin: 0.3,
  yMax: 5,
  zMin: 0.5,
  zMax: 4.5,
};

export class NightModeManager {
  /** @type {import('../core/SceneSetup').SceneSetup} */
  #setup;

  /** @type {THREE.PerspectiveCamera} */
  #camera;

  /** @type {THREE.Texture|null} */
  #envMap = null;

  #isNight = false;

  /**
   * @param {import('../core/SceneSetup').SceneSetup} sceneSetup
   * @param {THREE.PerspectiveCamera}                 camera
   */
  constructor(sceneSetup, camera) {
    this.#setup = sceneSetup;
    this.#camera = camera;

    // Seed the lerp target at the light's starting position
    Pool.vec3D.copy(sceneSetup.nightPoint.position);

    EventBus.on("envmap:ready", this.#onEnvMap);
    EventBus.on("night:on", this.#onNightOn);
    EventBus.on("night:off", this.#onNightOff);
  }

  // ── Per-frame tick (registered with AnimationLoop) ───────────────────
  /** @param {number} _delta */
  tick = (_delta) => {
    if (!this.#isNight) return;

    // Project mouse NDC through camera onto a frontal plane at z = 0
    Pool.ray.setFromCamera(Pool.vec2A, this.#camera);
    Pool.plane.normal.set(0, 0, 1);
    Pool.plane.constant = 0;

    if (Pool.ray.ray.intersectPlane(Pool.plane, Pool.vec3A)) {
      Pool.vec3D.set(
        Math.max(LIGHT_CLAMP.xMin, Math.min(LIGHT_CLAMP.xMax, Pool.vec3A.x)),
        Math.max(
          LIGHT_CLAMP.yMin,
          Math.min(LIGHT_CLAMP.yMax, Pool.vec3A.y > 0.1 ? Pool.vec3A.y : 2.5),
        ),
        Math.max(
          LIGHT_CLAMP.zMin,
          Math.min(LIGHT_CLAMP.zMax, Pool.vec3A.z + 2.8),
        ),
      );
    }

    this.#setup.nightPoint.position.lerp(Pool.vec3D, LIGHT_LERP);
  };

  // ── EventBus handlers ────────────────────────────────────────────────

  #onEnvMap = ({ texture }) => {
    this.#envMap = texture;
  };

  #onNightOn = () => {
    this.#isNight = true;
    this.#setup.applyLightingMode(true, null);
  };

  #onNightOff = () => {
    this.#isNight = false;
    this.#setup.applyLightingMode(false, this.#envMap);
  };

  dispose() {
    EventBus.off("envmap:ready", this.#onEnvMap);
    EventBus.off("night:on", this.#onNightOn);
    EventBus.off("night:off", this.#onNightOff);
  }
}
