import { MetricsTracker } from '../utils/metrics.js';
import { TypingMode } from './typing-mode.js';
import { GuessingMode } from './guessing-mode.js';
import { AudioManager } from './audio-manager.js';

export class GameEngine {
    constructor(sceneManager) {
        this.sceneManager = sceneManager;
        this.isPlaying = false;
        this.score = 0;
        this.level = 1;

        // Audio
        this.audioManager = new AudioManager();

        // Metrics
        this.metrics = new MetricsTracker();

        // Modes
        this.typingMode = new TypingMode(this);
        this.guessingMode = new GuessingMode(this);
        this.currentMode = 'race'; // 'race' or 'guess'

        // Get DOM elements
        this.startScreen = document.getElementById('start-screen');
        this.endScreen = document.getElementById('end-screen');
        this.startBtn = document.getElementById('start-btn');
        this.restartBtn = document.getElementById('restart-btn');
        this.wordInput = document.getElementById('word-input');
        this.currentWordDisplay = document.getElementById('current-word');
        this.wpmDisplay = document.getElementById('wpm');
        this.accuracyDisplay = document.getElementById('accuracy');
        this.levelDisplay = document.getElementById('level');

        // Setup event listeners
        this.setupEventListeners();
    }

    init() {
        // Initial state - waiting for start
        this.wordInput.disabled = true;
    }

    setupEventListeners() {
        this.startBtn.addEventListener('click', () => this.startGame());
        this.restartBtn.addEventListener('click', () => this.restartGame());
        this.wordInput.addEventListener('input', (e) => this.handleInput(e.target.value));

        // Mode selector
        const modeRaceBtn = document.getElementById('mode-race');
        const modeGuessBtn = document.getElementById('mode-guess');

        modeRaceBtn.addEventListener('click', () => this.switchMode('race'));
        modeGuessBtn.addEventListener('click', () => this.switchMode('guess'));

        // Spacebar shortcut for restart/start
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                if (!this.isPlaying) {
                    if (!this.endScreen.classList.contains('hidden')) {
                        this.restartGame();
                    } else if (!this.startScreen.classList.contains('hidden')) {
                        this.startGame();
                    }
                }
            }
        });

        // Keep input focused even on clicks
        window.addEventListener('click', () => {
            if (this.isPlaying) this.wordInput.focus();
        });
    }

    startGame() {
        // Initialize/Resume Audio Context on user interaction
        this.audioManager.init();
        this.audioManager.resume();

        this.isPlaying = true;
        this.score = 0;
        this.level = 1;

        // Reset metrics
        this.metrics.reset();
        this.metrics.start();

        // Hide start screen
        this.startScreen.classList.add('hidden');
        this.endScreen.classList.add('hidden');

        // Enable input
        this.wordInput.disabled = false;
        this.wordInput.value = '';
        this.wordInput.focus();

        // Reset car positions to start line
        const playerCar = this.sceneManager.getPlayerCar();
        const aiCar = this.sceneManager.getAICar();

        playerCar.setPosition(-3, 0, 0);  // Left lane, start
        aiCar.setPosition(3, 0, -20);     // Right lane, slightly ahead

        // Start current mode
        if (this.currentMode === 'race') {
            this.typingMode.start();
        } else {
            this.guessingMode.start();
        }

        // Set player base speed (slower than AI - MUST type to win)
        playerCar.setVelocity(8); // Base speed slower than AI

        // Set AI car speed (faster than player base)
        aiCar.setVelocity(12 + (this.level * 1.5));

        // Update HUD
        this.updateHUD();
    }

    restartGame() {
        this.startGame();
    }

    switchMode(mode) {
        if (this.currentMode === mode) return;

        this.currentMode = mode;

        // Update UI buttons
        document.getElementById('mode-race').classList.toggle('active', mode === 'race');
        document.getElementById('mode-guess').classList.toggle('active', mode === 'guess');

        // If playing, restart the current word for the new mode
        if (this.isPlaying) {
            this.clearInput();
            if (mode === 'race') {
                this.typingMode.start();
            } else {
                this.guessingMode.start();
            }
        }
    }

    handleInput(value) {
        if (!this.isPlaying) return;
        if (this.currentMode === 'race') {
            this.typingMode.handleInput(value);
        } else {
            this.guessingMode.handleInput(value);
        }
    }

    update(deltaTime) {
        if (!this.isPlaying) return;

        // Get cars
        const playerCar = this.sceneManager.getPlayerCar();
        const aiCar = this.sceneManager.getAICar();

        // Update car positions
        playerCar.update(deltaTime);
        aiCar.update(deltaTime);

        // Update Audio Engine Pitch based on player speed
        this.audioManager.updateEnginePitch(playerCar.velocity);

        // Update HUD metrics
        this.updateHUD();

        // Check win/lose conditions
        this.checkGameOver(playerCar, aiCar);
    }

    updateHUD() {
        this.wpmDisplay.textContent = this.metrics.getWPM();
        this.accuracyDisplay.textContent = this.metrics.getAccuracy() + '%';
        this.levelDisplay.textContent = this.level;
    }

    spawnObstacle() {
        const playerCar = this.sceneManager.getPlayerCar();

        // Visual penalty on the track
        this.sceneManager.trackBuilder.spawnDigitalBarrier(
            playerCar.position.x,
            playerCar.position.z
        );

        // Physics penalty: Speed drop
        const currentVel = playerCar.velocity;
        playerCar.setVelocity(currentVel * 0.5); // Drop speed by 50%

        // Shake camera for impact
        // (Assuming CameraManager has a shake method, if not we skip or add later)
    }

    updateWordDisplay(word, typedLength) {
        this.currentWordDisplay.innerHTML = '';

        for (let i = 0; i < word.length; i++) {
            const span = document.createElement('span');
            span.textContent = word[i];

            // In Race mode, typedLength is > 0.
            // In Guess mode, word itself contains underscores/letters.
            if (this.currentMode === 'race') {
                if (i < typedLength) {
                    span.classList.add('typed');
                } else {
                    span.classList.add('remaining');
                }
            } else {
                // Guess mode: revealed letters are not underscores
                if (word[i] !== '_') {
                    span.classList.add('typed');
                } else {
                    span.classList.add('remaining');
                }
            }

            this.currentWordDisplay.appendChild(span);
        }
    }

    clearInput(value = '') {
        this.wordInput.value = value;
    }

    setInputError(hasError) {
        if (hasError) {
            this.currentWordDisplay.classList.add('error');
            // Remove error class after animation completes
            setTimeout(() => {
                this.currentWordDisplay.classList.remove('error');
            }, 400);
        }
    }

    boostPlayer() {
        const playerCar = this.sceneManager.getPlayerCar();

        // Give temporary speed boost on word completion
        const baseSpeed = 8; // Updated to match new base
        const boost = 15; // Increased boost
        const levelBonus = this.level * 2;
        playerCar.setVelocity(baseSpeed + boost + levelBonus);

        // Boost decays back to base speed after 3 seconds (longer boost)
        setTimeout(() => {
            playerCar.setVelocity(baseSpeed + levelBonus);
        }, 3000);

        // Shake camera for boost
        this.sceneManager.shakeCamera(0.3);

        // Add score
        this.score += 10 + (this.level * 5);
    }

    showSuccessFeedback() {
        // Flash the word display (temporary visual feedback)
        this.currentWordDisplay.style.color = 'hsl(150, 80%, 50%)';
        setTimeout(() => {
            this.currentWordDisplay.style.color = '';
        }, 200);

        // Flash player car glow
        const playerCar = this.sceneManager.getPlayerCar();
        playerCar.flashGlow();
    }

    levelUp() {
        this.level++;

        // Increase AI speed gradually
        const aiCar = this.sceneManager.getAICar();
        aiCar.setVelocity(12 + (this.level * 1.5));

        // Increase player base speed slightly (but still slower than AI)
        const playerCar = this.sceneManager.getPlayerCar();
        playerCar.setVelocity(8 + (this.level * 1.2));

        // Show feedback
        this.currentWordDisplay.textContent = 'LEVEL UP!';
        setTimeout(() => {
            this.typingMode.nextWord();
        }, 1000);
    }

    checkGameOver(playerCar, aiCar) {
        // Track ends at Z = -500
        const finishLine = -480;

        // Check if either car has crossed finish line
        if (playerCar.position.z <= finishLine || aiCar.position.z <= finishLine) {
            // Race finished! Determine winner by who's ahead
            const playerAhead = playerCar.position.z < aiCar.position.z;
            this.endGame(playerAhead);
        } else {
            // Mid-race lose condition: AI gets too far ahead
            const distance = aiCar.position.z - playerCar.position.z;
            if (distance < -120) {
                // AI is WAY too far ahead - early loss
                this.endGame(false);
            }
        }
    }

    endGame(playerWon) {
        this.isRaceFinished = true;
        this.wordInput.disabled = true;

        // Don't stop engine immediately, let it fade out
        this.audioManager.stopEngine();

        if (playerWon) {
            this.currentWordDisplay.textContent = 'VICTORY!';
            this.currentWordDisplay.style.color = 'hsl(150, 80%, 50%)';

            // Victory Roman Candles from Finish Line Posts
            const ps = this.sceneManager.getParticleSystem();

            // Multiple bursts for a "show"
            const launchFireworks = (delay) => {
                setTimeout(() => {
                    ps.createRomanCandle({ x: -10, y: 0, z: -490 });
                    ps.createRomanCandle({ x: 10, y: 0, z: -490 });
                }, delay);
            };

            launchFireworks(0);
            launchFireworks(400);
            launchFireworks(800);
            launchFireworks(1200);
        } else {
            this.currentWordDisplay.textContent = 'FAILURE';
            this.currentWordDisplay.style.color = 'hsl(340, 100%, 60%)';
        }

        // Delay showing the results screen so player sees the celebration
        setTimeout(() => {
            this.isPlaying = false; // Stop physics now

            // Update end screen
            const resultTitle = document.getElementById('result-title');
            const finalWpm = document.getElementById('final-wpm');
            const finalAccuracy = document.getElementById('final-accuracy');
            const finalLevel = document.getElementById('final-level');

            if (playerWon) {
                resultTitle.textContent = 'OBJECTIVE ACCOMPLISHED';
                resultTitle.style.color = 'hsl(150, 80%, 50%)';
            } else {
                resultTitle.textContent = 'SYSTEM FAILURE';
                resultTitle.style.color = 'hsl(340, 100%, 60%)';
            }

            const restartBtn = document.getElementById('restart-btn');
            restartBtn.textContent = 'RESTART SYSTEM (SPACEBAR)';

            finalWpm.textContent = this.metrics.getWPM();
            finalAccuracy.textContent = this.metrics.getAccuracy() + '%';
            finalLevel.textContent = this.level;

            // Show end screen
            this.endScreen.classList.remove('hidden');
        }, 3000);
    }
}
