/**
 * managers/ControlsManager.js
 */

import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import * as THREE from "three";

export class ControlsManager {
  /** @type {OrbitControls} */
  controls;

  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {HTMLCanvasElement}       domElement
   */
  constructor(camera, domElement) {
    this.controls = new OrbitControls(camera, domElement);
    this.controls.target.set(0, 1, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 11;
    this.controls.maxPolarAngle = Math.PI * 0.54;
    this.controls.update();
  }

  /** Registered with AnimationLoop.addTickable() */
  tick = (_delta) => {
    this.controls.update();
  };

  dispose() {
    this.controls.dispose();
  }
}
