import * as THREE from 'three';

export class CarController {
    constructor(scene, type = 'player', model = null) {
        this.scene = scene;
        this.type = type;
        this.velocity = 0;
        this.model = model;

        // Persistent car group
        this.car = new THREE.Group();
        this.scene.add(this.car);

        // For emissive glow effect
        this.glowIntensity = 0.3;
        this.targetGlowIntensity = 0.3;

        this.init();
    }

    init() {
        if (this.model) {
            this.setupCustomModel();
        } else {
            this.createCar();
        }
    }

    updateModel(newModel) {
        this.model = newModel;
        this.setupCustomModel();
    }

    setupCustomModel() {
        console.log('Setting up custom model for:', this.type);

        // Clear children for the swap
        while (this.car.children.length > 0) {
            this.car.remove(this.car.children[0]);
        }

        // FIX: Reste rotation, as createCar() might have rotated the container by 90 degrees
        this.car.rotation.set(0, 0, 0);

        const emissiveColor = this.type === 'player' ? 0x00ffff : 0xff00ff;

        // Auto-scale (increased to 2.0 to ensure visibility)
        this.model.scale.set(2.0, 2.0, 2.0);

        // Rotation removed (handled by model)

        // Traverse model to setup materials
        this.model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;

                if (child.material) {
                    const oldMat = child.material;

                    const newMat = new THREE.MeshPhysicalMaterial({
                        color: oldMat.color,
                        map: oldMat.map || null,
                        normalMap: oldMat.normalMap || null,
                        roughness: 0.1, // Smoother for better reflections
                        metalness: 1.0, // Fully metallic
                        envMapIntensity: 2.5,
                        clearcoat: 1.0,
                        clearcoatRoughness: 0.05
                    });

                    const name = child.name.toLowerCase();
                    if (name.includes('light') || name.includes('emissive') || name.includes('glow')) {
                        newMat.emissive.setHex(emissiveColor);
                        newMat.emissiveIntensity = 5.0;
                    } else if (name.includes('body') || name.includes('car')) {
                        newMat.emissive.setHex(emissiveColor);
                        newMat.emissiveIntensity = 0.1;
                    }

                    child.material = newMat;

                    if (!this.bodyMaterial || name.includes('body') || name.includes('car')) {
                        this.bodyMaterial = child.material;
                    }
                }
            }
        });

        this.car.add(this.model);
        this.setupLights();
    }

    setupLights() {
        // Spotlight for headlights
        this.spotLight = new THREE.SpotLight(0xffffff, 40, 40, Math.PI / 6, 0.5, 1);
        this.spotLight.position.set(0, 0.5, 2);
        this.spotLight.target.position.set(0, 0.5, 10);
        this.car.add(this.spotLight);
        this.car.add(this.spotLight.target);
    }

    createCar() {
        // Clear children
        while (this.car.children.length > 0) {
            this.car.remove(this.car.children[0]);
        }

        const mainColor = this.type === 'player' ? 0x00ffff : 0xff00ff;

        // --- MATERIALS ---
        const bodyMat = new THREE.MeshPhysicalMaterial({
            color: 0x050505, // Black metallic body
            metalness: 1.0,
            roughness: 0.2,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1
        });

        const neonMat = new THREE.MeshStandardMaterial({
            color: mainColor,
            emissive: mainColor,
            emissiveIntensity: 2.0
        });

        const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0x111111,
            metalness: 0.9,
            roughness: 0.0,
            transparent: true,
            opacity: 0.8,
            transmission: 0.2
        });

        // --- BODY GEOMETRY (WEDGE SHAPE) ---
        // Using BufferGeometry for custom vertices
        // A simple low-poly wedge
        const carShape = new THREE.Shape();
        carShape.moveTo(0, 0);
        carShape.lineTo(2.5, 0); // Front bottom
        carShape.lineTo(2.5, 0.4); // Front nose
        carShape.lineTo(0.5, 0.9); // Hood to windshield
        carShape.lineTo(-0.5, 0.9); // Roof
        carShape.lineTo(-1.8, 0.6); // Rear deck
        carShape.lineTo(-2.2, 0); // Rear bottom
        carShape.lineTo(0, 0);

        const extrudeSettings = {
            steps: 1,
            depth: 1.8,
            bevelEnabled: true,
            bevelThickness: 0.1,
            bevelSize: 0.1,
            bevelSegments: 2
        };

        const bodyGeo = new THREE.ExtrudeGeometry(carShape, extrudeSettings);
        // Center the geometry
        bodyGeo.center();

        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.castShadow = true;
        this.car.add(body);

        // --- NEON STRIPS ---
        // Side strips
        const stripGeo = new THREE.BoxGeometry(4.6, 0.05, 0.05);

        const leftStrip = new THREE.Mesh(stripGeo, neonMat);
        leftStrip.position.set(0, -0.3, 0.95);
        this.car.add(leftStrip);

        const rightStrip = new THREE.Mesh(stripGeo, neonMat);
        rightStrip.position.set(0, -0.3, -0.95);
        this.car.add(rightStrip);

        // Rear light bar (wide)
        const rearLightGeo = new THREE.BoxGeometry(0.1, 0.1, 1.8);
        const rearLight = new THREE.Mesh(rearLightGeo, neonMat);
        rearLight.position.set(-2.2, 0.3, 0);
        this.car.add(rearLight);

        // --- COCKPIT ---
        // Already part of the shape, but let's add a "glass" canopy overlay
        // or just rely on the shape's metallic look.
        // Let's add a smaller inset wedge for the "glass" area
        const glassGeo = new THREE.BoxGeometry(1.5, 0.1, 1.4);
        const glass = new THREE.Mesh(glassGeo, glassMat);
        glass.position.set(-0.2, 0.45, 0);
        this.car.add(glass);

        // --- WHEELS (TRON STYLE) ---
        this.createWheels(mainColor);

        // --- GLOW UNDERBODY ---
        const glowGeo = new THREE.BoxGeometry(4, 0.1, 1.6);
        this.glowMaterial = new THREE.MeshBasicMaterial({
            color: mainColor,
            transparent: true,
            opacity: 0.4
        });
        this.glow = new THREE.Mesh(glowGeo, this.glowMaterial);
        this.glow.position.y = -0.4;
        this.car.add(this.glow);

        // --- HEADLIGHTS ---
        this.spotLight = new THREE.SpotLight(0xffffff, 40, 50, Math.PI / 6, 0.5, 1);
        this.spotLight.position.set(2, 0.5, 0);
        this.spotLight.target.position.set(10, 0, 0);
        this.car.add(this.spotLight);
        this.car.add(this.spotLight.target);

        // Correct Rotation (Front is +X in my shape, but game expects -Z or similar? 
        // Existing car: "move(deltaZ) => car.position.z += deltaZ". 
        // Camera looks down -Z? usually.
        // Let's check rotation. existing model: "this.model.rotation.y = Math.PI;"
        // The car moves along Z.
        // If I built it along X, I should rotate it.
        this.car.rotation.y = -Math.PI / 2; // Point towards -Z
    }

    createWheels(color) {
        // Hubless Neon Wheels
        const wheelRadius = 0.45;
        const wheelTube = 0.08;

        // Torus for the glowing rim
        const rimGeo = new THREE.TorusGeometry(wheelRadius, wheelTube, 8, 32);
        const rimMat = new THREE.MeshStandardMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 3.0
        });

        // Inner black void
        const innerGeo = new THREE.CylinderGeometry(wheelRadius * 0.9, wheelRadius * 0.9, 0.3, 32);
        const innerMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

        const positions = [
            [-1.5, -0.4, 0.9],   // Rear Left
            [1.5, -0.4, 0.9],    // Front Left
            [-1.5, -0.4, -0.9],  // Rear Right
            [1.5, -0.4, -0.9]    // Front Right
        ];

        positions.forEach(pos => {
            const wheelGroup = new THREE.Group();

            const rim = new THREE.Mesh(rimGeo, rimMat);
            // Torus is XY. Wheel needs to face Side (Z axis normal).
            // Rotate 90 deg around Y.
            rim.rotation.y = Math.PI / 2;
            wheelGroup.add(rim);

            const inner = new THREE.Mesh(innerGeo, innerMat);
            inner.rotation.x = Math.PI / 2; // Cylinder is Y-up. Rotate to Z.
            wheelGroup.add(inner);

            wheelGroup.position.set(pos[0], pos[1], pos[2]); // Using X-axis alignment
            this.car.add(wheelGroup);
        });
    }



    setPosition(x, y, z) {
        this.car.position.set(x, y, z);
    }

    move(deltaZ) {
        this.car.position.z += deltaZ;
    }

    // Getter for position that always returns current car position
    get position() {
        return this.car.position;
    }

    update(deltaTime) {
        // Update position based on velocity
        if (this.velocity > 0) {
            this.move(-this.velocity * deltaTime);
        }

        // Smooth glow intensity transition
        if (this.glowIntensity !== this.targetGlowIntensity) {
            this.glowIntensity += (this.targetGlowIntensity - this.glowIntensity) * 0.1;

            if (this.bodyMaterial) {
                this.bodyMaterial.emissiveIntensity = this.glowIntensity;
            }

            if (this.glowMaterial) {
                this.glowMaterial.opacity = this.glowIntensity * 0.6;
            }
        }
    }

    setVelocity(speed) {
        this.velocity = speed;
    }

    // Visual feedback methods
    flashGlow() {
        this.targetGlowIntensity = 1.5;
        setTimeout(() => {
            this.targetGlowIntensity = 0.3;
        }, 300);
    }
}
