# RobotExpressive — Interactive 3D Scene

A modular, production-grade Three.js scene featuring the RobotExpressive GLTF model with interactive animations, raycasting, night mode, and smooth crossfades.

---

## Quick Start (VS Code)

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or later
- [VS Code](https://code.visualstudio.com/)

### 1. Install dependencies
```bash
npm install
```

### 2. Start the dev server
```bash
npm run dev
```
Opens automatically at **http://localhost:3000**

### 3. Build for production
```bash
npm run build
npm run preview   # preview the production build locally
```

---

## Project Structure

```
robot-scene/
├── index.html                   Entry point (HTML shell only)
├── package.json
├── vite.config.js
└── src/
    ├── main.js                  Composition root — wires all modules
    ├── styles/
    │   └── main.css             All CSS (tokens, loader, HUD, toast)
    ├── math/
    │   └── Pool.js              Pre-allocated math objects (never new in RAF)
    ├── core/
    │   ├── EventBus.js          Typed pub/sub — decouples all modules
    │   ├── Renderer.js          WebGLRenderer + ResizeObserver
    │   ├── SceneSetup.js        Scene, camera, lights, floor
    │   └── AnimationLoop.js     Single RAF loop with tickable subscribers
    ├── managers/
    │   ├── LoadingManager.js    THREE.LoadingManager + GLTFLoader + RGBELoader
    │   ├── AnimationController.js  State machine (Idle / Walk / Jump)
    │   ├── HitZoneManager.js    Blue wireframe bounding boxes (hover feedback)
    │   ├── InteractionManager.js   Raycasting, hover, click → EventBus events
    │   ├── NightModeManager.js  Night lighting + smooth cursor-follow PointLight
    │   └── ControlsManager.js   OrbitControls wrapper
    └── ui/
        ├── LoaderUI.js          DOM progress bar (driven by EventBus)
        └── HUD.js               Night toggle button + toast notifications
```

---

## Architecture Highlights

### 1. Render Loop Decoupling
The `AnimationLoop` knows **nothing** about interactions, assets, or UI.
It exposes `addTickable(fn)` — managers register their own `tick()` methods.

```
RAF loop → [controls.tick, animController.tick, nightMode.tick] → render
```

No manager ever directly calls another manager. All communication goes through `EventBus`.

### 2. EventBus — Zero Coupling Between Modules
```
InteractionManager  →  EventBus.emit('anim:jump')
                    ↓
AnimationController ←  EventBus.on('anim:jump', handler)
HUD                 ←  EventBus.on('anim:jump', () => toast('Jump!'))
```

Each module can be replaced or tested in isolation.

### 3. Math Pool — Zero Allocations in RAF
`src/math/Pool.js` pre-allocates all `Vector2`, `Vector3`, `Box3`, `Raycaster`, and `Plane` instances once. These are reused every frame.

```js
// ✅ Correct — reuse pool object
Pool.ray.setFromCamera(Pool.vec2A, camera);

// ❌ Never — allocates garbage every frame
const ray = new THREE.Raycaster();
```

### 4. Smooth Animation Crossfades
`AnimationController` uses calibrated `crossFadeTo()` durations to eliminate snapping:

| Transition    | Duration |
|---------------|----------|
| → Jump        | 0.20 s   |
| Jump → Idle   | 0.45 s   |
| Idle ↔ Walk   | 0.35 s   |

### 5. Asset Disposal
All managers expose a `dispose()` method that:
- Removes EventBus listeners
- Removes DOM event listeners
- Calls `.dispose()` on all Three.js geometries and materials

---

## Interaction Guide

| Target | Action | Result |
|--------|--------|--------|
| Robot **Head** | Click | Jump once → blend back to Idle |
| Robot **Torso** | Click | Toggle Walking loop |
| **Night Mode** toggle | Click | Switch to cursor-following PointLight |
| **Anywhere** | Drag | Orbit camera |

---

## Performance Notes

- **DPR capped at 2** — `Math.min(window.devicePixelRatio, 2)` in `Renderer.js`
- **Shadow map sizes** — 1024² (key light), 512² (night point light)
- **ResizeObserver** used instead of `window.resize` for accuracy
- **`{ passive: true }`** on `pointermove` / `pointerdown` listeners
