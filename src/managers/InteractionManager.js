/**
 * managers/InteractionManager.js
 */

import EventBus from "../core/EventBus.js";
import Pool from "../math/Pool.js";

const DRAG_THRESHOLD_PX = 7;

export class InteractionManager {
  /** @type {THREE.PerspectiveCamera} */
  #camera;

  /** @type {HTMLElement} */
  #domElement;

  /** @type {Map<string, string>} uuid → 'head'|'torso'|'other' */
  #partMap = new Map();

  /** @type {THREE.Mesh[]} */
  #robotMeshes = [];

  /** @type {string|null} */
  #hoverPart = null;

  /** @type {boolean} */
  #isWalking = false;

  /** @type {boolean} */
  #ready = false;

  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {HTMLCanvasElement}       domElement
   */
  constructor(camera, domElement) {
    this.#camera = camera;
    this.#domElement = domElement;

    EventBus.on("robot:ready", this.#onRobotReady);

    domElement.addEventListener("pointermove", this.#onPointerMove, {
      passive: true,
    });
    domElement.addEventListener("pointerdown", this.#onPointerDown, {
      passive: true,
    });
    domElement.addEventListener("pointerup", this.#onPointerUp);
  }

  // ── EventBus handlers ────────────────────────────────────────────────

  #onRobotReady = ({ meshes, partMap }) => {
    this.#robotMeshes = meshes;
    this.#partMap = partMap;
    this.#ready = true;
  };

  // ── Pointer handlers ─────────────────────────────────────────────────

  #onPointerMove = (e) => {
    this.#updateNDC(e, Pool.vec2A); // shared with NightModeManager
    if (!this.#ready) return;

    const part = this.#raycastPart(Pool.vec2A);

    if (part !== this.#hoverPart) {
      this.#hoverPart = part;
      if (part === "head") EventBus.emit("hover:head");
      else if (part === "torso") EventBus.emit("hover:torso");
      else EventBus.emit("hover:none");
      this.#domElement.style.cursor = part ? "pointer" : "default";
    }
  };

  #onPointerDown = (e) => {
    Pool.vec2B.set(e.clientX, e.clientY);
  };

  #onPointerUp = (e) => {
    // Guard: reject drags
    const dx = e.clientX - Pool.vec2B.x;
    const dy = e.clientY - Pool.vec2B.y;
    if (Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) return;
    if (!this.#ready) return;

    // Re-cast at click position (may differ from last pointermove)
    const ndcClick = this.#tempNDC(e);
    const part = this.#raycastPart(ndcClick);

    if (part === "head") {
      EventBus.emit("anim:jump");
    } else if (part === "torso") {
      this.#isWalking = !this.#isWalking;
      EventBus.emit(this.#isWalking ? "anim:walk:on" : "anim:walk:off");
    }
  };

  // ── Helpers ──────────────────────────────────────────────────────────

  /**
   * Update an existing Vector2 with current NDC coords.
   * @param {PointerEvent}  e
   * @param {THREE.Vector2} out
   */
  #updateNDC(e, out) {
    const rect = this.#domElement.getBoundingClientRect();
    out.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    out.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  /**
   * Compute NDC for a pointer event without touching Pool (used for
   * the click-position cast which may differ from last move position).
   * Returns a temporary object — do NOT store this reference.
   */
  #tempNDC(e) {
    // We reuse vec2B here — it was the click-start and is no longer needed
    this.#updateNDC(e, Pool.vec2B);
    return Pool.vec2B;
  }

  /**
   * Raycast against robot meshes and return the body-part string.
   * @param {THREE.Vector2} ndc
   * @returns {'head'|'torso'|'other'|null}
   */
  #raycastPart(ndc) {
    Pool.ray.setFromCamera(ndc, this.#camera);
    const hits = Pool.ray.intersectObjects(this.#robotMeshes, false);
    if (!hits.length) return null;
    return this.#partMap.get(hits[0].object.uuid) || null;
  }

  dispose() {
    EventBus.off("robot:ready", this.#onRobotReady);
    this.#domElement.removeEventListener("pointermove", this.#onPointerMove);
    this.#domElement.removeEventListener("pointerdown", this.#onPointerDown);
    this.#domElement.removeEventListener("pointerup", this.#onPointerUp);
  }
}
