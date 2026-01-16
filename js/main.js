import * as THREE from 'three';
import { SceneManager } from './graphics/scene-manager.js';
import { GameEngine } from './core/game-engine.js';

import Stats from 'stats.js';

class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.sceneManager = new SceneManager(this.canvas);
        this.gameEngine = new GameEngine(this.sceneManager);

        // Setup Stats
        this.stats = new Stats();
        this.stats.showPanel(0); // 0: fps, 1: ms, 2: mb, 3+: custom
        document.body.appendChild(this.stats.dom);
        this.stats.dom.style.cssText = 'position:absolute;top:0px;left:0px;z-index:10000;';

        this.init();
    }

    init() {
        // Setup resize handler
        window.addEventListener('resize', () => this.onResize());

        // Start animation loop
        this.animate();

        // Initialize game engine
        this.gameEngine.init();
    }

    onResize() {
        this.sceneManager.onResize();
    }

    animate() {
        this.stats.begin();

        requestAnimationFrame(() => this.animate());

        const deltaTime = this.sceneManager.getDeltaTime();

        // Update scene (particles, effects)
        this.sceneManager.update(deltaTime);

        // Update game logic
        this.gameEngine.update(deltaTime);

        // Render scene
        this.sceneManager.render();

        this.stats.end();
    }
}

// Start game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new Game();
});
