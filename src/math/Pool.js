/**
 * math/Pool.js
 */

import * as THREE from "three";

const Pool = Object.freeze({
  // --- Vector2 ---
  vec2A: new THREE.Vector2(), // mouse NDC (updated in pointermove)
  vec2B: new THREE.Vector2(), // click-start position (drag detection)

  // --- Vector3 ---
  vec3A: new THREE.Vector3(), // general scratch / world intersection
  vec3B: new THREE.Vector3(), // bounding-box centre
  vec3C: new THREE.Vector3(), // bounding-box size
  vec3D: new THREE.Vector3(), // night-light lerp target

  // --- Box3 ---
  box3: new THREE.Box3(), // bounding-box calculations

  // --- Raycaster ---
  ray: new THREE.Raycaster(),

  // --- Plane (for night-light cursor projection) ---
  plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
});

export default Pool;
