/**
 * core/EventBus.js
 *
 * Lightweight typed event bus.  Managers publish events here;
 * other managers (or the render loop) subscribe.  This is the
 * primary mechanism that decouples interaction logic from rendering.
 *
 * Usage:
 *   EventBus.on('anim:jump', handler)
 *   EventBus.emit('anim:jump', { source: 'head-click' })
 *   EventBus.off('anim:jump', handler)
 *
 * Event catalogue (all keys used across modules):
 *   'load:progress'   { url, pct }
 *   'load:complete'   {}
 *   'robot:ready'     { mixer, actions, meshes, headMeshes, torsoMeshes }
 *   'anim:jump'       {}
 *   'anim:walk:on'    {}
 *   'anim:walk:off'   {}
 *   'night:on'        {}
 *   'night:off'       {}
 *   'hover:head'      {}
 *   'hover:torso'     {}
 *   'hover:none'      {}
 */

const _listeners = new Map();

const EventBus = {
  /**
   * Subscribe to an event.
   * @param {string}   event
   * @param {Function} handler
   */
  on(event, handler) {
    if (!_listeners.has(event)) _listeners.set(event, new Set());
    _listeners.get(event).add(handler);
  },

  /**
   * Unsubscribe from an event.
   * @param {string}   event
   * @param {Function} handler
   */
  off(event, handler) {
    _listeners.get(event)?.delete(handler);
  },

  /**
   * Emit an event with optional payload.
   * @param {string} event
   * @param {*}      [payload]
   */
  emit(event, payload) {
    _listeners.get(event)?.forEach((fn) => fn(payload));
  },

  /** Remove all listeners (useful for cleanup / hot-reload). */
  clear() {
    _listeners.clear();
  },
};

export default EventBus;
