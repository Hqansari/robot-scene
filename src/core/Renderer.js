/**
 * core/Renderer.js
 *
 * Owns the WebGLRenderer instance and the resize observer.
 * Exposes a single `renderer` reference and a `dispose()` method.
 *
 * DPR is capped at 2 to prevent GPU overhead on high-DPI screens.
 */

import * as THREE from 'three';

export class Renderer {
  /** @type {THREE.WebGLRenderer} */
  renderer;

  /** @type {HTMLElement} */
  #container;

  /** @type {ResizeObserver} */
  #resizeObserver;

  /** @type {THREE.PerspectiveCamera} */
  #camera;

  /**
   * @param {HTMLElement}              container  Mount point element
   * @param {THREE.PerspectiveCamera}  camera
   */
  constructor(container, camera) {
    this.#container = container;
    this.#camera    = camera;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // ← cap DPR
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping       = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace  = THREE.SRGBColorSpace;

    container.appendChild(this.renderer.domElement);

    // Use ResizeObserver (more reliable than 'resize' on window for panels / iframes)
    this.#resizeObserver = new ResizeObserver(() => this.#onResize());
    this.#resizeObserver.observe(container);
  }

  #onResize() {
    const w = this.#container.clientWidth;
    const h = this.#container.clientHeight;

    this.#camera.aspect = w / h;
    this.#camera.updateProjectionMatrix();

    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  /** @param {THREE.Scene} scene @param {THREE.Camera} camera */
  render(scene, camera) {
    this.renderer.render(scene, camera);
  }

  dispose() {
    this.#resizeObserver.disconnect();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
