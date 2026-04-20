/**
 * core/SceneSetup.js
 *
 * Creates and owns:
 *   - THREE.Scene  (background, fog)
 *   - THREE.PerspectiveCamera
 *   - Day lights  (ambient + directional key + directional fill)
 *   - Night light (PointLight that follows cursor in NightModeManager)
 *   - Floor mesh
 *
 * No interaction logic lives here.
 */

import * as THREE from 'three';

export class SceneSetup {
  /** @type {THREE.Scene} */
  scene;

  /** @type {THREE.PerspectiveCamera} */
  camera;

  // ── Day lights ──────────────────────────────────────────────────────
  /** @type {THREE.AmbientLight} */    ambDay;
  /** @type {THREE.DirectionalLight} */ keyLight;
  /** @type {THREE.DirectionalLight} */ fillLight;

  // ── Night light ─────────────────────────────────────────────────────
  /** @type {THREE.PointLight} */      nightPoint;
  /** @type {THREE.AmbientLight} */    ambNight;

  /** @type {THREE.Mesh} */
  floor;

  constructor() {
    this.#buildScene();
    this.#buildCamera();
    this.#buildLights();
    this.#buildFloor();
  }

  #buildScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1c1c22);
    this.scene.fog = new THREE.FogExp2(0x1c1c22, 0.032);
  }

  #buildCamera() {
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100); // aspect corrected by Renderer
    this.camera.position.set(0, 1.5, 5.5);
  }

  #buildLights() {
    // ── Ambient (day) ──────────────────────────────────────────────
    this.ambDay = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(this.ambDay);

    // ── Key light (day) ────────────────────────────────────────────
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    this.keyLight.position.set(3.5, 8, 5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left   = -4;
    this.keyLight.shadow.camera.right  =  4;
    this.keyLight.shadow.camera.top    =  8;
    this.keyLight.shadow.camera.bottom = -2;
    this.keyLight.shadow.camera.near   =  0.5;
    this.keyLight.shadow.camera.far    =  26;
    this.keyLight.shadow.bias          = -0.0004;
    this.scene.add(this.keyLight);

    // ── Fill light (day, cool rim) ─────────────────────────────────
    this.fillLight = new THREE.DirectionalLight(0x8ab4f8, 0.3);
    this.fillLight.position.set(-4, 2, -3);
    this.scene.add(this.fillLight);

    // ── Night point light (warm amber, starts off) ─────────────────
    this.nightPoint = new THREE.PointLight(0xd97706, 0, 20, 1.8);
    this.nightPoint.castShadow = true;
    this.nightPoint.shadow.mapSize.set(512, 512);
    this.nightPoint.shadow.bias = -0.001;
    this.nightPoint.position.set(0, 2.5, 3);
    this.scene.add(this.nightPoint);

    // ── Ambient (night, very dark warm fill) ──────────────────────
    this.ambNight = new THREE.AmbientLight(0x120800, 0);
    this.scene.add(this.ambNight);
  }

  #buildFloor() {
    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({
        color:     0x14141a,
        roughness: 0.95,
        metalness: 0.05,
      }),
    );
    this.floor.rotation.x  = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
  }

  /**
   * Switch between day and night environment.
   * Called by NightModeManager via EventBus — no DOM logic here.
   * @param {boolean}          isNight
   * @param {THREE.Texture|null} envMap   HDR env texture (day only)
   */
  applyLightingMode(isNight, envMap) {
    if (isNight) {
      this.scene.environment = null;
      this.scene.background  = new THREE.Color(0x0f0f14);
      this.scene.fog         = new THREE.FogExp2(0x0f0f14, 0.04);
      this.ambDay.intensity   = 0.05;
      this.keyLight.intensity  = 0;
      this.fillLight.intensity = 0;
      this.nightPoint.intensity = 4.8;
      this.ambNight.intensity   = 0.5;
    } else {
      this.scene.environment = envMap;
      this.scene.background  = new THREE.Color(0x1c1c22);
      this.scene.fog         = new THREE.FogExp2(0x1c1c22, 0.032);
      this.ambDay.intensity   = 0.4;
      this.keyLight.intensity  = 1.5;
      this.fillLight.intensity = 0.3;
      this.nightPoint.intensity = 0;
      this.ambNight.intensity   = 0;
    }
  }

  dispose() {
    this.floor.geometry.dispose();
    this.floor.material.dispose();
  }
}
