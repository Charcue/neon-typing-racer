# Changelog

All notable changes to the Type Racer 3D project.

## [Unreleased]

### Added - Phase 1: Foundation
- **Three.js Integration** - Complete 3D rendering engine setup with WebGL
  - Scene manager with renderer, camera, and lighting system
  - Third-person chase camera with smooth lerp follow
  - PBR lighting (ambient, directional, point lights)
  - Post-processing with bloom effect for neon glow
  - ACES Filmic tone mapping

- **3D Racing Environment**
  - Futuristic racing track with PBR materials
  - Neon cyan lane markers with emissive materials
  - Side barriers with magenta accent strips
  - Gradient shader skybox (purple to black)
  - 1000 star particle field
  - Neon cityscape buildings with random accent lights

- **Car Models**
  - Player car (cyan) and AI car (magenta)
  - Metallic materials with emissive glow
  - Simple box geometry with wheels
  - Dynamic glow intensity for visual feedback

- **CSS Design System**
  - Sleek & futuristic aesthetic
  - HSL-based color palette (cyan, magenta, electric blue)
  - Glassmorphism UI with backdrop blur
  - Google Fonts (IBM Plex Sans, Orbitron)
  - Smooth animations (pulse, glow, shake)
  - Responsive design

### Added - Phase 2: Typing Mode
- **Core Typing Mechanics**
  - Real-time word validation
  - Three difficulty tiers (easy, medium, hard words)
  - Character-by-character accuracy tracking
  - Input error detection with visual shake

- **Metrics System**
  - Words Per Minute (WPM) calculation
  - Accuracy percentage tracking
  - Word completion counter
  - Real-time HUD updates

- **Game Progression**
  - Dynamic level system (levels 1+)
  - AI speed scaling with difficulty
  - Score system with level bonuses
  - Level-up on every 10 words

- **Car Movement**
  - Player base speed (12 units/sec)
  - Speed boost on word completion (+8 for 2 seconds)
  - AI progressive speed (starts at 10, +1.5 per level)
  - Distance-based win/lose conditions

### Added - Phase 3: Visual Effects
- **Particle Systems**
  - Speed trail particles behind cars
  - Cyan trails for player, magenta for AI
  - Confetti burst on word completion
  - Gravity-affected particles
  - Additive blending for glow

- **Post-Processing**
  - UnrealBloom effect (intensity 1.5)
  - Luminance threshold 0.4
  - Enhanced neon glow on all emissive materials

### Fixed
- **Game Balance** (2024-12-24)
  - Reduced AI starting speed (17 → 10 units/sec)
  - Reduced AI speed scaling (+2 → +1.5 per level)
  - Added player base constant speed (12 units/sec)
  - Increased win threshold (100 → 150 units ahead)
  - Increased lose threshold (50 → 100 units behind)
  - Added temporary speed boost mechanic

- **Particle Trail Position** (2024-12-24)
  - Fixed trail spawning behind cars (Z+3 instead of Z+2)
  - Corrected particle velocity direction (positive Z)
  - Added downward velocity for realistic fall
  - Increased spawn rate (30% → 50%)
  - Fixed position tracking using car group getter
  - Removed redundant position Vector3

### Technical
- **Dependencies**
  - three@^0.159.0
  - postprocessing (for bloom effects)
  - vite@^5.0.0 (dev server)
  - vitest@^1.0.0 (testing framework)

- **Project Structure**
  ```
  js/
  ├── main.js              # Entry point
  ├── core/
  │   ├── game-engine.js   # Game state & logic
  │   └── typing-mode.js   # Word validation
  ├── graphics/
  │   ├── scene-manager.js # Three.js setup
  │   ├── camera-manager.js
  │   ├── track-builder.js
  │   ├── car-controller.js
  │   ├── effects.js       # Particle system
  │   └── skybox.js        # Environment
  ├── data/
  │   └── vocabulary.js    # Word lists
  └── utils/
      └── metrics.js       # WPM/accuracy
  ```

## Roadmap

### Phase 4: Guessing Mode (Planned)
- Letter-by-letter word guessing
- Hangman-style reveal
- Speed penalties for errors
- 3D obstacles on wrong guesses
- Mode toggle UI

### Phase 5: Educational Features (Planned)
- Vocabulary definitions pop-ups
- localStorage progress tracking
- Post-race statistics charts
- Word mastery tracking

### Phase 6: Performance & Polish (Planned)
- LOD optimization
- Mobile responsiveness
- WCAG AA accessibility
- Keyboard navigation
- 60fps performance target
