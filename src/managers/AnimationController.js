/**
 * managers/AnimationController.js
 */

import * as THREE from "three";
import EventBus from "../core/EventBus.js";

// Crossfade durations (seconds)
const FADE = {
  TO_JUMP: 0.2,
  FROM_JUMP: 0.45,
  TO_WALK: 0.35,
  TO_IDLE: 0.35,
};

export class AnimationController {
  /** @type {THREE.AnimationMixer|null} */
  #mixer = null;

  /** @type {Record<string, THREE.AnimationAction>} */
  #actions = {};

  /** @type {THREE.AnimationAction|null} */
  #current = null;

  #isWalking = false;
  #isJumping = false;

  constructor() {
    EventBus.on("robot:ready", this.#onRobotReady);
    EventBus.on("anim:jump", this.#onJump);
    EventBus.on("anim:walk:on", this.#onWalkOn);
    EventBus.on("anim:walk:off", this.#onWalkOff);
  }

  // ── Public tick (registered with AnimationLoop) ──────────────────────
  /** @param {number} delta */
  tick = (delta) => {
    this.#mixer?.update(delta);
  };

  // ── EventBus handlers ────────────────────────────────────────────────

  #onRobotReady = ({ mixer, animations }) => {
    this.#mixer = mixer;
    this.#actions = animations;

    // Listen for animation-finished events (Jump → return)
    this.#mixer.addEventListener("finished", this.#onMixerFinished);

    // Boot into Idle
    this.#crossfadeTo("Idle", false, 0);
  };

  #onMixerFinished = (event) => {
    if (event.action !== this.#actions["Jump"]) return;
    this.#isJumping = false;
    // Blend back: Walking if toggled, else Idle
    this.#crossfadeTo(
      this.#isWalking ? "Walking" : "Idle",
      false,
      FADE.FROM_JUMP,
    );
  };

  #onJump = () => {
    if (this.#isJumping || !this.#mixer) return;
    this.#isJumping = true;
    this.#crossfadeTo("Jump", true, FADE.TO_JUMP);
  };

  #onWalkOn = () => {
    if (!this.#mixer) return;
    this.#isWalking = true;
    if (!this.#isJumping) this.#crossfadeTo("Walking", false, FADE.TO_WALK);
  };

  #onWalkOff = () => {
    if (!this.#mixer) return;
    this.#isWalking = false;
    if (!this.#isJumping) this.#crossfadeTo("Idle", false, FADE.TO_IDLE);
  };

  // ── Core crossfade logic ─────────────────────────────────────────────

  /**
   * Crossfade to a named animation clip.
   * @param {string}  name        Clip name (must exist in this.#actions)
   * @param {boolean} once        If true, play LoopOnce (clamp on finish)
   * @param {number}  fadeDuration  Seconds
   */
  #crossfadeTo(name, once, fadeDuration) {
    const next = this.#actions[name];
    if (!next) {
      console.warn(`[AnimationController] clip not found: "${name}"`);
      return;
    }

    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = once;

    if (this.#current && this.#current !== next) {
      if (fadeDuration > 0) {
        this.#current.crossFadeTo(next, fadeDuration, true);
      } else {
        this.#current.stop();
      }
    }

    next.reset().play();
    this.#current = next;
  }

  dispose() {
    EventBus.off("robot:ready", this.#onRobotReady);
    EventBus.off("anim:jump", this.#onJump);
    EventBus.off("anim:walk:on", this.#onWalkOn);
    EventBus.off("anim:walk:off", this.#onWalkOff);
    this.#mixer?.stopAllAction();
  }
}
