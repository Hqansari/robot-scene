/**
 * main.js
 */

import { SceneSetup } from "./core/SceneSetup.js";
import { Renderer } from "./core/Renderer.js";
import { AnimationLoop } from "./core/AnimationLoop.js";
import { LoadingManager } from "./managers/LoadingManager.js";
import { AnimationController } from "./managers/AnimationController.js";
import { HitZoneManager } from "./managers/HitZoneManager.js";
import { InteractionManager } from "./managers/InteractionManager.js";
import { NightModeManager } from "./managers/NightModeManager.js";
import { ControlsManager } from "./managers/ControlsManager.js";
import { LoaderUI } from "./ui/LoaderUI.js";
import { HUD } from "./ui/HUD.js";

// ── 1. Scene foundation ──────────────────────────────────────────────────
const setup = new SceneSetup();
const renderer = new Renderer(
  document.getElementById("canvas-container"),
  setup.camera,
);
const loop = new AnimationLoop(renderer, setup.scene, setup.camera);

// ── 2. Camera controls ───────────────────────────────────────────────────
const controls = new ControlsManager(
  setup.camera,
  renderer.renderer.domElement,
);
loop.addTickable(controls.tick);

// ── 3. Animation state machine ───────────────────────────────────────────
const animController = new AnimationController();
loop.addTickable(animController.tick);

// ── 4. Night-mode lighting + cursor-follow light ─────────────────────────
const nightMode = new NightModeManager(setup, setup.camera);
loop.addTickable(nightMode.tick);

// ── 5. Hit-zone wireframe boxes ──────────────────────────────────────────
new HitZoneManager(setup.scene);

// ── 6. Pointer interaction (hover + click → EventBus) ────────────────────
new InteractionManager(setup.camera, renderer.renderer.domElement);

// ── 7. UI ────────────────────────────────────────────────────────────────
new LoaderUI();
new HUD();

// ── 8. Asset loading (kicks off HDR + GLB fetches) ───────────────────────
new LoadingManager(setup.scene).load();

// ── 9. Start render loop ─────────────────────────────────────────────────
loop.start();
