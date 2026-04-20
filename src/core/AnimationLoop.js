/**
 * core/AnimationLoop.js
 *
 * The single requestAnimationFrame loop.  It knows nothing about
 * interactions, UI, or asset loading.  It only:
 *   1. Advances the clock
 *   2. Calls each registered tick subscriber (in insertion order)
 *   3. Renders the frame
 *
 * Managers that need per-frame work register a tick callback via
 * `loop.addTickable(fn)`.  This keeps the render loop a pure scheduler
 * and isolates all logic in the relevant manager.
 *
 * Architecture note:
 *   render loop ─► tick callbacks ─► managers update themselves
 *   (no direct coupling between managers inside the loop)
 */

import * as THREE from 'three';

export class AnimationLoop {
  #clock     = new THREE.Clock();
  #tickables = [];         // () => void, called each frame with delta
  #rafId     = null;
  #renderer;
  #scene;
  #camera;

  /**
   * @param {import('./Renderer').Renderer}  rendererWrapper
   * @param {THREE.Scene}                    scene
   * @param {THREE.PerspectiveCamera}        camera
   */
  constructor(rendererWrapper, scene, camera) {
    this.#renderer = rendererWrapper;
    this.#scene    = scene;
    this.#camera   = camera;
  }

  /**
   * Register a per-frame callback.
   * @param {(delta: number) => void} fn
   */
  addTickable(fn) {
    this.#tickables.push(fn);
  }

  /**
   * Unregister a per-frame callback.
   * @param {(delta: number) => void} fn
   */
  removeTickable(fn) {
    this.#tickables = this.#tickables.filter((t) => t !== fn);
  }

  /** Start the loop. */
  start() {
    this.#clock.start();
    this.#tick();
  }

  /** Stop the loop and cancel the pending animation frame. */
  stop() {
    if (this.#rafId !== null) cancelAnimationFrame(this.#rafId);
    this.#rafId = null;
    this.#clock.stop();
  }

  // ── Private ──────────────────────────────────────────────────────────

  #tick = () => {
    this.#rafId = requestAnimationFrame(this.#tick);

    const delta = this.#clock.getDelta();

    // Run all registered tick handlers (managers, controls, etc.)
    for (let i = 0; i < this.#tickables.length; i++) {
      this.#tickables[i](delta);
    }

    // Render
    this.#renderer.render(this.#scene, this.#camera);
  };
}
