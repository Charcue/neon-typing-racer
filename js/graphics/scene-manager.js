import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, EdgeDetectionMode, SSAOEffect, VignetteEffect, ChromaticAberrationEffect } from 'postprocessing';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

import { TrackBuilder } from './track-builder.js';
import { CarController } from './car-controller.js';
import { CameraManager } from './camera-manager.js';
import { ParticleSystem } from './effects.js';
import { SkyboxBuilder } from './skybox.js';
import { CyberpunkCar } from './cyberpunk-car.js';

export class SceneManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.clock = new THREE.Clock();

        // Create scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x101419); // Deep Blue
        this.scene.fog = new THREE.FogExp2(0x101419, 0.012); // Matches background

        // Create renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: false, // Turned off since we use SMAA in post-processing
            alpha: false,
            powerPreference: "high-performance",
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;

        // Create camera
        this.cameraManager = new CameraManager(this.scene);
        this.camera = this.cameraManager.camera;

        // Loaders
        this.gltfLoader = new GLTFLoader();
        this.rgbeLoader = new RGBELoader();

        // Setup Draco Decoder
        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
        this.gltfLoader.setDRACOLoader(dracoLoader);

        // Setup post-processing
        this.setupPostProcessing();

        // Setup lighting
        this.setupLighting();

        // Load Environment HDRI (Async)
        this.loadEnvironment();

        // Create skybox (Legacy or helper)
        this.skybox = new SkyboxBuilder(this.scene);

        // Create track
        this.trackBuilder = new TrackBuilder(this.scene);

        // Create particle system
        this.particleSystem = new ParticleSystem(this.scene);

        // Initial Cars (with basic geometry as fallback)
        this.playerCar = new CarController(this.scene, 'player');
        this.aiCar = new CarController(this.scene, 'ai');

        try {
            // Load High-Quality Models (Async)
            this.loadCars();
        } catch (e) {
            console.error('Error during SceneManager initialization:', e);
        }
    }

    loadCars() {
        console.log('Generating procedural cyberpunk cars...');

        // Player Car
        const playerCar = new CyberpunkCar();
        const playerModel = playerCar.getModel();
        // Adjust rotation: Face away from camera (if camera is behind)

        // Rotation handled internally by CyberpunkCar class now
        this.playerCar.updateModel(playerModel);

        // AI Car (Different Color)
        const aiCar = new CyberpunkCar();
        const aiModel = aiCar.getModel();
        // Give AI a different glow color (Red)
        aiModel.traverse((child) => {
            if (child.isMesh && child.material.toneMapped === false) { // Identify glow material
                child.material = child.material.clone();
                child.material.color.setHex(0xff0000);
            }
        });

        // Rotation handled internally
        this.aiCar.updateModel(aiModel);

        console.log('Cars generated successfully.');
    }

    setupPostProcessing() {
        try {
            this.composer = new EffectComposer(this.renderer);

            // Render pass
            const renderPass = new RenderPass(this.scene, this.camera);
            this.composer.addPass(renderPass);

            // SMAA Anti-aliasing (Reduced to HIGH/MEDIUM for performance)
            const smaaEffect = new SMAAEffect({
                preset: SMAAPreset.MEDIUM,
                edgeDetectionMode: EdgeDetectionMode.COLOR
            });

            // Bloom effect for neon glow
            const bloomEffect = new BloomEffect({
                intensity: 3.0, // Increased for cyberpunk feel
                luminanceThreshold: 0.15,
                luminanceSmoothing: 0.6,
                height: 480
            });

            // SSAO disabled for performance - The 'wet' reflections provide enough depth
            const ssaoEffect = null;

            // Cinematic effects - Simplified
            const vignetteEffect = new VignetteEffect({
                offset: 0.3,
                darkness: 0.5
            });

            // Chromatic aberration removed for performance
            const effects = [smaaEffect, bloomEffect, vignetteEffect];
            if (ssaoEffect) effects.splice(1, 0, ssaoEffect);

            const effectPass = new EffectPass(this.camera, ...effects);
            this.composer.addPass(effectPass);
        } catch (e) {
            console.error('Post-processing setup failed:', e);
            // Fallback: simple rendering with no post-processing
            this.composer = null;
        }
    }

    loadEnvironment() {
        // Use a more vibrant 'shanghai' style HDRI for neon reflections
        const hdriUrl = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/shanghai_bund_1k.hdr';

        console.log('Starting HDRI load...');
        this.rgbeLoader.load(hdriUrl,
            (texture) => {
                console.log('HDRI load successful');
                texture.mapping = THREE.EquirectangularReflectionMapping;
                this.scene.environment = texture;
                // Keep the deep dark background for contrast
                this.scene.background = new THREE.Color(0x101419);
            },
            undefined,
            (error) => {
                console.error('Error loading HDRI:', error);
            }
        );
    }

    setupLighting() {
        // Ambient light (low intensity for dark atmosphere)
        const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
        this.scene.add(ambientLight);

        // Directional light (main light source)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.camera.left = -50;
        directionalLight.shadow.camera.right = 50;
        directionalLight.shadow.camera.top = 50;
        directionalLight.shadow.camera.bottom = -50;
        directionalLight.shadow.mapSize.width = 512;
        directionalLight.shadow.mapSize.height = 512;
        this.scene.add(directionalLight);

        // Cyan neon accent lights
        const cyanLight1 = new THREE.PointLight(0x00ffff, 1.5, 30);
        cyanLight1.position.set(-10, 2, -50);
        this.scene.add(cyanLight1);

        const cyanLight2 = new THREE.PointLight(0x00ffff, 1.5, 30);
        cyanLight2.position.set(10, 2, -50);
        this.scene.add(cyanLight2);

        // Magenta accent lights
        const magentaLight = new THREE.PointLight(0xff00ff, 1.2, 25);
        magentaLight.position.set(0, 5, -100);
        this.scene.add(magentaLight);
    }

    getDeltaTime() {
        return this.clock.getDelta();
    }

    onResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);

        if (this.composer) {
            this.composer.setSize(width, height);
        }

        if (this.trackBuilder && this.trackBuilder.onResize) {
            this.trackBuilder.onResize(width, height);
        }
    }

    update(deltaTime) {
        // Update particle system
        this.particleSystem.update(deltaTime);

        // Update skybox (flying vehicles)
        if (this.skybox && this.skybox.update) {
            this.skybox.update(deltaTime);
        }

        // Add trail particles behind moving cars
        if (this.playerCar.velocity > 0) {
            this.particleSystem.addTrailParticle(this.playerCar.position, 0x00ffff);
        }

        if (this.aiCar.velocity > 0) {
            this.particleSystem.addTrailParticle(this.aiCar.position, 0xff00ff);
        }
    }

    render() {
        // Update camera to follow player
        const cameraTarget = this.playerCar.position.clone();

        // Cinematic Finish: Stop camera before finish line so car drives away
        const finishLineCameraStop = -460;
        if (cameraTarget.z < finishLineCameraStop) {
            cameraTarget.z = finishLineCameraStop;
        }

        this.cameraManager.update(cameraTarget);

        // Render with post-processing (fallback to standard if composer failed)
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
    }

    // Getters for game engine
    getPlayerCar() {
        return this.playerCar;
    }

    getAICar() {
        return this.aiCar;
    }

    getParticleSystem() {
        return this.particleSystem;
    }

    shakeCamera(intensity) {
        if (this.cameraManager) {
            this.cameraManager.shake(intensity);
        }
    }
}
