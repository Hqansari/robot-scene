/**
 * ui/HUD.js
 *
 * Manages all on-screen UI elements that appear after loading:
 *   - Night Mode toggle button (emits 'night:on' / 'night:off')
 *   - Toast notification system
 *
 * Subscribes to EventBus for semantic feedback messages:
 *   'robot:ready'    → show first hint toast
 *   'anim:jump'      → toast "Jump!"
 *   'anim:walk:on'   → toast "Walking"
 *   'anim:walk:off'  → toast "Idle"
 *   'night:on'       → toast night hint
 *   'night:off'      → toast day hint
 */

import EventBus from '../core/EventBus.js';

const TOAST_DURATION_MS = 2400;

export class HUD {
  /** @type {HTMLElement} */ #nightBtn;
  /** @type {HTMLElement} */ #toastEl;
  /** @type {number|null}  */ #toastTimer = null;

  #isNight = false;

  constructor() {
    this.#nightBtn = document.getElementById('night-toggle');
    this.#toastEl  = document.getElementById('toast');

    // Night toggle — emit event, let NightModeManager handle scene changes
    this.#nightBtn.addEventListener('click',    this.#onNightClick);
    this.#nightBtn.addEventListener('keydown',  this.#onNightKey);

    EventBus.on('robot:ready',   this.#onRobotReady);
    EventBus.on('anim:jump',     () => this.#showToast('🦾 Jump!'));
    EventBus.on('anim:walk:on',  () => this.#showToast('🚶 Walking'));
    EventBus.on('anim:walk:off', () => this.#showToast('🧍 Idle'));
    EventBus.on('night:on',      () => this.#showToast('Night Mode — move mouse to guide light'));
    EventBus.on('night:off',     () => this.#showToast('Day Mode'));
  }

  // ── Toast ─────────────────────────────────────────────────────────────

  /** @param {string} message */
  #showToast(message) {
    this.#toastEl.textContent = message;
    this.#toastEl.classList.add('show');
    clearTimeout(this.#toastTimer);
    this.#toastTimer = setTimeout(
      () => this.#toastEl.classList.remove('show'),
      TOAST_DURATION_MS,
    );
  }

  // ── Night toggle ──────────────────────────────────────────────────────

  #onNightClick = () => {
    this.#isNight = !this.#isNight;
    this.#nightBtn.classList.toggle('on', this.#isNight);
    this.#nightBtn.setAttribute('aria-pressed', String(this.#isNight));
    EventBus.emit(this.#isNight ? 'night:on' : 'night:off');
  };

  #onNightKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.#onNightClick();
    }
  };

  // ── EventBus ─────────────────────────────────────────────────────────

  #onRobotReady = () => {
    this.#showToast('Click Head → Jump  ·  Click Torso → Walk');
  };

  dispose() {
    this.#nightBtn.removeEventListener('click',   this.#onNightClick);
    this.#nightBtn.removeEventListener('keydown', this.#onNightKey);
    EventBus.off('robot:ready', this.#onRobotReady);
    clearTimeout(this.#toastTimer);
  }
}
