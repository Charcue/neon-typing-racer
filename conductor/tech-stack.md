# Tech Stack

## Core Technologies
*   **HTML5:** Structure of the game and UI overlays.
*   **CSS3:** Styling, layout, and "Sleek & Futuristic" animations for 2D HUD.
*   **JavaScript (Vanilla ES6+):** Game logic, state management, typing mechanics, and racing engine.
*   **Three.js (r159+):** 3D rendering engine using WebGL for immersive 3D racing environment.

## Key Libraries & APIs
*   **Three.js Core:** Scene graph, PerspectiveCamera, WebGLRenderer, lighting system.
*   **Three.js Materials:** PBR materials (MeshStandardMaterial) for realistic car and track rendering.
*   **Three.js Effects:** Particle systems, post-processing (bloom, motion blur).
*   **Web Storage API (localStorage):** For saving high scores, settings, and progress.
*   **Tween.js (optional):** Smooth camera movements and car animations.

## Architecture
*   **Client-Side Monolith:** A pure frontend application that runs entirely in the browser, ensuring low latency and high performance for the typing mechanics.
*   **Three.js Scene Graph:** Hierarchical 3D world structure with cameras, lights, meshes, and effects.
*   **2D/3D Hybrid:** WebGL canvas for 3D racing environment, DOM overlay for HUD and input.

## Rendering Pipeline
*   **WebGL Canvas:** Full-screen Three.js renderer
*   **DOM Overlay:** Positioned absolutely over canvas for HUD, typing input, and screens
*   **60fps Target:** Optimized rendering with frustum culling, LOD, and texture compression

---

**Note:** Updated 2024-12-24 to incorporate Three.js for true 3D racing experience while maintaining all original product requirements (dual modes, educational features, performance-driven design).
